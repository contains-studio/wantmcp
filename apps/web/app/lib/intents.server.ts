import { updateBody } from "./updates";
import { data } from "react-router";
import { api, ApiError, formError } from "./api.server";
import { detailsPatch } from "./details";
import { dueDate } from "./due";
import { fileError } from "./files";
import { PLACE_ADDRESS_MAX, PLACE_NAME_MAX, parsePlaceCoords } from "./places";
import { assertSameOrigin } from "./session.server";
import type { Place } from "./types";
import { markCommentSpam, markEntrySpam, markItemSpam } from "./spam.server";

export { dueDate };

const str = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" ? v.trim() : "";
};
const optional = (f: FormData, k: string) => str(f, k) || null;

function parsePlaceForm(form: FormData): { present: boolean; value: Place | null; error?: string } {
  if (str(form, "place_clear") === "1") return { present: true, value: null };
  const hasAnyKey = ["place_name", "place_address", "place_lat", "place_lng"].some((k) => form.has(k));
  if (!hasAnyKey) return { present: false, value: null };
  const rawName = str(form, "place_name");
  const rawAddress = str(form, "place_address");
  const { coords, error } = parsePlaceCoords(str(form, "place_lat"), str(form, "place_lng"));
  if (error) return { present: true, value: null, error };
  if (!rawName && !rawAddress && !coords) return { present: false, value: null };
  const name = rawName ? rawName.slice(0, PLACE_NAME_MAX).trim() : "";
  const address = rawAddress ? rawAddress.slice(0, PLACE_ADDRESS_MAX).trim() : "";
  if (!address && !coords) {
    return { present: true, value: null, error: "Give an address or coordinates on the map." };
  }
  return {
    present: true,
    value: {
      name: name || null,
      address: address || null,
      lat: coords?.lat ?? null,
      lng: coords?.lng ?? null,
    },
  };
}

/**
 * Form intents shared by the list page and the signed-in feed. Each one is a thin call
 * to the REST API; the API enforces permissions.
 */
export async function handleWriterIntent(request: Request, form: FormData, listId?: string) {
  assertSameOrigin(request);
  const intent = str(form, "intent");
  try {
    switch (intent) {
      case "add-item": {
        const id = str(form, "list_id") || listId;
        if (!id) return data({ error: "Pick a list first" }, 400);
        const text = str(form, "text");
        if (!text) return data({ error: "Describe what you want" }, 400);
        const extra: Record<string, unknown> = {};
        const details = str(form, "details");
        if (details) extra.details = details;
        const due = dueDate(str(form, "due_at"), str(form, "due_time"), str(form, "due_tz_offset"));
        if (due) extra.due_at = due;
        const fieldValues: Record<string, string | number> = {};
        for (const [name, raw] of form.entries()) {
          if (!name.startsWith("field_") || name.startsWith("field_type_")) continue;
          const key = name.slice("field_".length);
          const typed = typeof raw === "string" ? raw.trim() : "";
          if (!typed) continue;
          const kind = str(form, `field_type_${key}`);
          const label = fieldLabel(key);
          if (kind === "number") {
            const n = Number(typed.replace(/[,\s]/g, "").replace(/^\$/, ""));
            if (!Number.isFinite(n)) return data({ error: `${label} is a number`, intent }, 400);
            fieldValues[key] = n;
          } else if (kind === "link") {
            if (!/^https:\/\//i.test(typed)) return data({ error: `${label}: a link starts with https://`, intent }, 400);
            fieldValues[key] = typed;
          } else {
            fieldValues[key] = typed;
          }
        }
        if (Object.keys(fieldValues).length) extra.fields = fieldValues;
        const place = parsePlaceForm(form);
        if (place.error) return data({ error: place.error, intent }, 400);
        if (place.present && place.value) extra.place = place.value;
        const item = await api<{ id: string }>(request, `/lists/${encodeURIComponent(id)}/items`, { method: "POST", body: { text, ...extra } });
        return { ok: true, intent, itemId: item.id };
      }
      case "clear-done": {
        const id = str(form, "list_id") || listId;
        if (!id) return data({ error: "Pick a list first", intent }, 400);
        const res = await api<{ archived?: number; item_ids?: string[] }>(request, `/lists/${encodeURIComponent(id)}/items/archive-done`, { method: "POST" });
        return { ok: true, intent, archivedCount: res?.archived ?? 0 };
      }
      case "reorder-items": {
        const id = str(form, "list_id") || listId;
        if (!id) return data({ error: "Pick a list first", intent }, 400);
        let parsed: unknown;
        try {
          parsed = JSON.parse(str(form, "item_ids"));
        } catch {
          return data({ error: "Invalid item order", intent }, 400);
        }
        if (!Array.isArray(parsed) || parsed.length < 1 || parsed.length > 500) {
          return data({ error: "Invalid item order", intent }, 400);
        }
        const item_ids: string[] = [];
        const seen = new Set<string>();
        for (const raw of parsed) {
          if (typeof raw !== "string" || !raw.trim() || seen.has(raw)) {
            return data({ error: "Invalid item order", intent }, 400);
          }
          seen.add(raw);
          item_ids.push(raw);
        }
        const res = await api<{ reordered?: number; item_ids?: string[] }>(request, `/lists/${encodeURIComponent(id)}/items/reorder`, {
          method: "POST",
          body: { item_ids },
        });
        return { ok: true, intent, item_ids: res?.item_ids ?? item_ids, asked: item_ids };
      }
      case "comment": {
        const body = str(form, "body");
        if (!body) return data({ error: "Write something first" }, 400);
        await api(request, "/comments", {
          method: "POST",
          body: { target_type: str(form, "target_type"), target_id: str(form, "target_id"), body },
        });
        return { ok: true, intent };
      }
      case "delete-comment":
        await api(request, `/comments/${encodeURIComponent(str(form, "comment_id"))}`, { method: "DELETE" });
        return { ok: true, intent };
      case "purchase":
        await api(request, `/items/${encodeURIComponent(str(form, "item_id"))}/purchase`, {
          method: "POST",
          body: {
            entry_id: optional(form, "entry_id"),
            retailer: optional(form, "retailer"),
            price: optional(form, "price"),
            currency: optional(form, "currency"),
          },
        });
        return { ok: true, intent };
      case "unpurchase":
        await api(request, `/items/${encodeURIComponent(str(form, "item_id"))}/purchase`, { method: "DELETE" });
        return { ok: true, intent };
      case "promote":
        await api(request, `/entries/${encodeURIComponent(str(form, "entry_id"))}/promote`, { method: "POST" });
        return { ok: true, intent };
      case "reject":
        await api(request, `/entries/${encodeURIComponent(str(form, "entry_id"))}/reject`, { method: "POST" });
        return { ok: true, intent };
      case "reject-entries": {
        // Several suggestions in one tap (a want's, or the panel's): the same reject, once each, a few at a time.
        const ids = form.getAll("entry_id").map(String).filter(Boolean).slice(0, 60);
        for (let i = 0; i < ids.length; i += 6) {
          await Promise.all(ids.slice(i, i + 6).map((id) => api(request, `/entries/${encodeURIComponent(id)}/reject`, { method: "POST" })));
        }
        return { ok: true, intent };
      }
      case "add-entry": {
        const price = optional(form, "price");
        const body: Record<string, unknown> = { ...entryFields(form, false) };
        if (price) {
          body.price = price;
          body.original_price = optional(form, "original_price");
          body.currency = (str(form, "currency") || "USD").toUpperCase();
        }
        await api(request, `/items/${encodeURIComponent(str(form, "item_id"))}/entries`, { method: "POST", body });
        return { ok: true, intent };
      }
      case "edit-entry":
        await api(request, `/entries/${encodeURIComponent(str(form, "entry_id"))}`, { method: "PATCH", body: entryFields(form, true) });
        return { ok: true, intent };
      case "delete-entry":
        await api(request, `/entries/${encodeURIComponent(str(form, "entry_id"))}`, { method: "DELETE" });
        return { ok: true, intent };
      case "delete-file":
        try {
          await api(request, `/attachments/${encodeURIComponent(str(form, "file_id"))}`, { method: "DELETE" });
        } catch (err) {
          // Already gone (another tab, another person) is what was asked for.
          if (!(err instanceof ApiError)) throw err;
          if (err.status !== 404) return data({ error: fileError(err), intent }, 400);
        }
        return { ok: true, intent };
      case "react": {
        // SPEC 28.3: one of the list's labels, or empty to clear. The item to come back to without JavaScript.
        const kind = str(form, "target_kind") === "entry" ? "entries" : "items";
        const choice = str(form, "choice") || null;
        await api(request, `/${kind}/${encodeURIComponent(str(form, "target_id"))}/reaction`, { method: "PUT", body: { choice } });
        return { ok: true, intent, itemId: str(form, "item_id") || undefined };
      }
      case "post-price": {
        const price = str(form, "price");
        if (!price) return data({ error: "Enter the price", intent }, 400);
        await api(request, `/entries/${encodeURIComponent(str(form, "entry_id"))}/prices`, {
          method: "POST",
          body: {
            price,
            currency: (str(form, "currency") || "USD").toUpperCase(),
            original_price: optional(form, "original_price"),
            note: optional(form, "note"),
          },
        });
        return { ok: true, intent };
      }
      case "edit-item": {
        // The ⋯ menu's form sends all three; an inline field sends only its own (owner, 29 Nov 2026: edits inline).
        const body: Record<string, unknown> = {};
        if (form.has("text")) {
          const text = str(form, "text");
          if (!text) return data({ error: "Describe what you want", intent }, 400);
          body.text = text;
        }
        if (form.has("details")) body.details = str(form, "details");
        if (form.has("due_at")) body.due_at = dueDate(str(form, "due_at"), str(form, "due_time"), str(form, "due_tz_offset"));
        const place = parsePlaceForm(form);
        if (place.error) return data({ error: place.error, intent }, 400);
        if (place.present) body.place = place.value;
        else if (form.has("place_address") || form.has("place_lat") || form.has("place_lng")) {
          // Empty place fields on edit without explicit place_clear would be ambiguous: only allow if clearing explicitly or editing another field.
          if (!Object.keys(body).length) return data({ error: "Give an address or coordinates, or remove the place.", intent }, 400);
        }
        if (form.has("field_kind")) {
          const kind = str(form, "field_kind");
          if (kind) body.fields = { kind };
        }
        if (!Object.keys(body).length) return data({ error: "Nothing to change", intent }, 400);
        await api(request, `/items/${encodeURIComponent(str(form, "item_id"))}`, { method: "PATCH", body });
        return { ok: true, intent, itemId: str(form, "item_id") };
      }
      case "edit-entry-field": {
        // One part of an update, answer or product, changed in place: only what was sent is patched.
        const body: Record<string, unknown> = {};
        if (form.has("title")) {
          const title = str(form, "title");
          if (!title) return data({ error: "A title can't be empty", intent }, 400);
          body.title = title;
        }
        if (form.has("description")) body.description = str(form, "description");
        if (form.has("links")) {
          const links = str(form, "links").split(/\s+/).filter(Boolean);
          if (links.length > 8) return data({ error: "Up to 8 links, please", intent }, 400);
          const bad = links.find((l) => !/^https:\/\//i.test(l));
          if (bad) return data({ error: `Links must start with https:// (${bad.slice(0, 60)})`, intent }, 400);
          body.links = links;
        }
        if (!Object.keys(body).length) return data({ error: "Nothing to change", intent }, 400);
        await api(request, `/entries/${encodeURIComponent(str(form, "entry_id"))}`, { method: "PATCH", body });
        return { ok: true, intent };
      }
      case "edit-list": {
        // The list's title and description, changed on the list page by its owner (the API allows only the owner).
        const id = listId ?? str(form, "list_id");
        const body: Record<string, unknown> = {};
        if (form.has("title")) {
          const title = str(form, "title");
          if (!title) return data({ error: "A list needs a title", intent }, 400);
          body.title = title;
        }
        if (form.has("description")) body.description = str(form, "description");
        if (!id || !Object.keys(body).length) return data({ error: "Nothing to change", intent }, 400);
        await api(request, `/lists/${encodeURIComponent(id)}`, { method: "PATCH", body });
        return { ok: true, intent };
      }
      case "set-field": {
        // A card moved to a label field's column (lib/board.ts): that label, or "" for "No <field>" (cleared).
        const value = str(form, "value");
        await api(request, `/items/${encodeURIComponent(str(form, "item_id"))}`, { method: "PATCH", body: { fields: { [str(form, "key")]: value || null } } });
        return { ok: true, intent };
      }
      case "planner-set-time": {
        const id = listId ?? str(form, "list_id");
        const itemId = str(form, "item_id");
        const key = str(form, "key") || "time";
        const value = str(form, "value");
        if (!itemId) return data({ error: "Missing task", intent }, 400);
        if (str(form, "create_field") === "1") {
          if (!value) return { ok: true, intent };
          if (!id) return data({ error: "Missing list", intent }, 400);
          await api(request, `/lists/${encodeURIComponent(id)}/fields/${encodeURIComponent(key)}`, {
            method: "PUT",
            body: { type: "choice", options: ["5 min", "15 min", "30 min", "1 hr", "Longer"] },
          });
        }
        await api(request, `/items/${encodeURIComponent(itemId)}`, {
          method: "PATCH",
          body: { fields: { [key]: value || null } },
        });
        return { ok: true, intent };
      }
      case "set-fields": {
        // SPEC 30.2 phase 2: the sheet's rows, one per field ("f:<key>"), with its kind ("t:<key>"). An emptied value
        // is cleared only if the item had one ("had:<key>"); a new label typed in wins over the chips.
        const values: Record<string, string | number | null> = {};
        for (const [name, kind] of form.entries()) {
          if (!name.startsWith("t:")) continue;
          const key = name.slice(2);
          const typed = kind === "choice" ? str(form, `new:${key}`) || str(form, `f:${key}`) : str(form, `f:${key}`);
          const label = fieldLabel(key);
          if (!typed) {
            if (form.has(`had:${key}`)) values[key] = null;
            continue;
          }
          if (kind === "number") {
            const n = Number(typed.replace(/[,\s]/g, "").replace(/^\$/, ""));
            if (!Number.isFinite(n)) return data({ error: `${label} is a number`, intent }, 400);
            values[key] = n;
          } else if (kind === "link") {
            if (!/^https:\/\//i.test(typed)) return data({ error: `${label}: a link starts with https://`, intent }, 400);
            values[key] = typed;
          } else values[key] = typed;
        }
        if (Object.keys(values).length) await api(request, `/items/${encodeURIComponent(str(form, "item_id"))}`, { method: "PATCH", body: { fields: values } });
        return { ok: true, intent };
      }
      case "answer-question": {
        // SPEC 12.1: a writer answers an agent's question; the item goes back to open.
        const text = str(form, "text");
        if (!text) return data({ error: "Write an answer", intent }, 400);
        await api(request, `/questions/${encodeURIComponent(str(form, "question_id"))}/answer`, { method: "POST", body: { text } });
        return { ok: true, intent };
      }
      case "add-details": {
        // The light prompt after adding an item: what an agent would need, stored in details.
        // Empty means "nothing to add": keep any details already saved on the add form.
        const patch = detailsPatch(str(form, "details"));
        if (patch) await api(request, `/items/${encodeURIComponent(str(form, "item_id"))}`, { method: "PATCH", body: patch });
        return { ok: true, intent };
      }
      case "set-status": {
        const status = str(form, "status");
        if (!["open", "in_progress", "done", "archived"].includes(status)) return data({ error: "Unknown status", intent }, 400);
        await api(request, `/items/${encodeURIComponent(str(form, "item_id"))}/status`, {
          method: "POST",
          body: { status, note: optional(form, "note"), entry_id: optional(form, "entry_id") },
        });
        return { ok: true, intent };
      }
      case "post-update":
      case "edit-update": {
        // A task's update in one field (owner, 29 Nov 2026: "its just a comment"), mapped to what the API keeps.
        const body = updateBody(str(form, "text"));
        if (!body) return data({ error: "Write an update", intent }, 400);
        if (intent === "post-update") await api(request, `/items/${encodeURIComponent(str(form, "item_id"))}/entries`, { method: "POST", body });
        else await api(request, `/entries/${encodeURIComponent(str(form, "entry_id"))}`, { method: "PATCH", body });
        return { ok: true, intent };
      }
      case "add-text-entry":
      case "edit-text-entry": {
        const links = str(form, "links")
          .split(/\s+/)
          .map((l) => l.trim())
          .filter(Boolean);
        if (links.length > 8) return data({ error: "Up to 8 links, please", intent }, 400);
        const bad = links.find((l) => !/^https:\/\//i.test(l));
        if (bad) return data({ error: `Links must start with https:// (${bad.slice(0, 60)})`, intent }, 400);
        const body = { title: str(form, "title"), description: str(form, "description"), links };
        if (intent === "add-text-entry") {
          await api(request, `/items/${encodeURIComponent(str(form, "item_id"))}/entries`, { method: "POST", body });
        } else {
          await api(request, `/entries/${encodeURIComponent(str(form, "entry_id"))}`, { method: "PATCH", body });
        }
        return { ok: true, intent };
      }
      case "accept-item":
        // SPEC 16.2: an outsider's item, held for review, becomes an ordinary one (a person writer only).
        await api(request, `/items/${encodeURIComponent(str(form, "item_id"))}/accept`, { method: "POST" });
        return { ok: true, intent };
      case "delete-item":
        await api(request, `/items/${encodeURIComponent(str(form, "item_id"))}`, { method: "DELETE" });
        return { ok: true, intent };
      case "mark-spam-item":
        await markItemSpam(request, str(form, "item_id"));
        return { ok: true, intent };
      case "mark-spam-entry":
        await markEntrySpam(request, str(form, "entry_id"));
        return { ok: true, intent };
      case "mark-spam-comment":
        await markCommentSpam(request, str(form, "comment_id"));
        return { ok: true, intent };
      case "planner-setup-labels": {
        const id = str(form, "list_id") || listId;
        if (!id) return data({ error: "Pick a list first", intent }, 400);
        const key = str(form, "key") || "category";
        const defaults = ["Personal", "Work", "Home", "Health", "Finances"];
        await api(request, `/lists/${encodeURIComponent(id)}/fields/${encodeURIComponent(key)}`, {
          method: "PUT",
          body: { type: "choice", options: defaults },
        });
        await api(request, `/lists/${encodeURIComponent(id)}/fields/${encodeURIComponent(key)}`, {
          method: "PATCH",
          body: { groups: true },
        });
        return { ok: true, intent };
      }
      case "planner-label-add": {
        const id = str(form, "list_id") || listId;
        const key = str(form, "key");
        const rawLabel = String(form.get("label") ?? "");
        const label = rawLabel.trim();
        if (!id || !key) return data({ error: "Missing label field", intent }, 400);
        if (!label || label.length > 24 || /[\r\n]/.test(rawLabel)) {
          return data({ error: "A label is one line of 1 to 24 characters", intent }, 400);
        }
        const fl = await api<{ fields: Array<{ key: string; options?: string[] }> }>(request, `/lists/${encodeURIComponent(id)}/fields`);
        const existing = [...(fl.fields.find((f) => f.key === key)?.options ?? [])];
        if (existing.some((o) => o.toLowerCase() === label.toLowerCase())) {
          return data({ error: `"${label}" is already a label`, intent }, 400);
        }
        const next = [...existing, label];
        if (next.length > 12) {
          return data({ error: `${fieldLabel(key)} can have at most 12 labels`, intent }, 400);
        }
        await api(request, `/lists/${encodeURIComponent(id)}/fields/${encodeURIComponent(key)}`, {
          method: "PATCH",
          body: { options: next },
        });
        return { ok: true, intent, label };
      }
      case "planner-label-rename": {
        const id = str(form, "list_id") || listId;
        const key = str(form, "key");
        const from = str(form, "from");
        const rawTo = String(form.get("to") ?? "");
        const to = rawTo.trim();
        if (!id || !key || !from || !to) return data({ error: "Enter a label name", intent }, 400);
        if (to.length > 24 || /[\r\n]/.test(rawTo)) {
          return data({ error: "A label is one line of 1 to 24 characters", intent }, 400);
        }
        const fl = await api<{ fields: Array<{ key: string; options?: string[] }> }>(request, `/lists/${encodeURIComponent(id)}/fields`);
        const existing = fl.fields.find((f) => f.key === key)?.options ?? [];
        if (existing.some((o) => o !== from && o.toLowerCase() === to.toLowerCase())) {
          return data({ error: `"${to}" is already a label`, intent }, 400);
        }
        await api(request, `/lists/${encodeURIComponent(id)}/fields/${encodeURIComponent(key)}`, {
          method: "PATCH",
          body: { rename_labels: { [from]: to } },
        });
        return { ok: true, intent };
      }
      case "planner-label-move": {
        const id = str(form, "list_id") || listId;
        const key = str(form, "key");
        const label = str(form, "label");
        const dir = str(form, "dir");
        if (!id || !key || !label) return data({ error: "Missing label", intent }, 400);
        const fl = await api<{ fields: Array<{ key: string; options?: string[] }> }>(request, `/lists/${encodeURIComponent(id)}/fields`);
        const next = [...(fl.fields.find((f) => f.key === key)?.options ?? [])];
        const a = next.indexOf(label);
        const b = a + (dir === "up" ? -1 : 1);
        if (a >= 0 && b >= 0 && b < next.length) {
          [next[a], next[b]] = [next[b]!, next[a]!];
          await api(request, `/lists/${encodeURIComponent(id)}/fields/${encodeURIComponent(key)}`, {
            method: "PATCH",
            body: { options: next },
          });
        }
        return { ok: true, intent };
      }
      default:
        return data({ error: "Unknown action" }, 400);
    }
  } catch (err) {
    return data({ ...formError(err), intent }, 400);
  }
}

/** A date input (YYYY-MM-DD) as an ISO timestamp: start of day for a start, end of day for an end. */
function dealDate(value: string, end: boolean): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  return `${value}T${end ? "23:59:59" : "00:00:00"}Z`;
}

/**
 * Entry fields from the add/edit form. When editing, empty optional fields are sent as
 * null so they can be cleared; when adding they are left out.
 */
function entryFields(form: FormData, editing: boolean): Record<string, unknown> {
  const out: Record<string, unknown> = {
    title: str(form, "title"),
    product_url: str(form, "product_url"),
    description: str(form, "description"),
  };
  const opt = (key: string, value: unknown) => {
    if (value !== null && value !== "") out[key] = value;
    else if (editing) out[key] = null;
  };
  opt("buy_url", optional(form, "buy_url"));
  opt("image_url", optional(form, "image_url"));
  opt("coupon_code", optional(form, "coupon_code"));
  opt("deal_starts_at", dealDate(str(form, "deal_starts_at"), false));
  opt("deal_ends_at", dealDate(str(form, "deal_ends_at"), true));
  const retailer = str(form, "retailer");
  if (retailer || editing) out.retailer = retailer;
  return out;
}

/** "launch_date" → "Launch date", for the errors the sheet shows. */
function fieldLabel(key: string): string {
  const w = key.replace(/_/g, " ").trim();
  return w ? w[0].toUpperCase() + w.slice(1) : key;
}

