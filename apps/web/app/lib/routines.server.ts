/**
 * SPEC 20: the writes a routine card makes, in one place for every page that shows one (the Routines tab, a list's
 * settings, the list page). Each page's action hands routine intents here. Answers are the server's words; errors are
 * its sentences (the key rule's "Add it at …" included).
 */
import { data } from "react-router";
import { api, ApiError, apiOptional, formError } from "./api.server";
import { apiBaseUrl } from "./config.server";
import type { EmailPrefs, Routine, RoutineAgent, RoutineAgentProvider, RoutineEndpoint, RoutineEndpointCreated, ScheduleInput, ServiceKey, UserSelf, Weekday } from "./types";
import {
  AGENT_CHECK_EVENT_SET,
  AT_ONCE_KINDS,
  LIST_WATCH_EVENT_SET,
  parsePriceDropSettings,
  routinesOn,
} from "./routines";
import { triggerFromForm } from "./field-triggers";

export const ROUTINE_INTENTS = new Set([
  "routine-create",
  "routine-rename",
  "routine-schedule",
  "routine-settings",
  "routine-pause",
  "routine-resume",
  "routine-delete",
  "routine-run",
  "routine-pending",
  "routine-undo",
  "routine-item-resume",
  "routine-state-unrule",
  "routine-state-reset",
  "routine-follow",
  "routine-unfollow",
  "recipient-add",
  "recipient-remove",
  "notice-seen",
]);

export type RoutineResult = { ok?: boolean; intent: string; routineId?: string; message?: string; error?: string; runId?: string };

const DAYS: Weekday[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

/** The schedule form's fields as the API's ScheduleInput (20.4). The server checks it and answers in its own words. */
export function scheduleFromForm(form: FormData): ScheduleInput {
  const every = String(form.get("every") ?? "week") as ScheduleInput["every"];
  const out: ScheduleInput = { every, interval: Number(form.get("interval") ?? 1) || 1, time: String(form.get("time") ?? "09:00") };
  if (every === "week") out.days = form.getAll("days").map(String).filter((d): d is Weekday => DAYS.includes(d as Weekday));
  if (every === "month") {
    const d = String(form.get("day_of_month") ?? "1");
    out.day_of_month = d === "last" ? "last" : Number(d);
  }
  return out;
}

export async function routineAction(request: Request, form: FormData): Promise<ReturnType<typeof data<RoutineResult>>> {
  const intent = String(form.get("intent"));
  const id = String(form.get("routine_id") ?? "");
  const r = encodeURIComponent(id);
  const done = (message: string | undefined, routineId = id) => data<RoutineResult>({ ok: true, intent, routineId, message });
  try {
    switch (intent) {
      case "notice-seen":
        // ✕ on a notice in "For you" (SPEC 26.3): seen, gone from the list. A folded row sends every notice in it.
        {
          const ids = form.getAll("notice_id").map(String).filter(Boolean);
          if (ids.length > 1) await api(request, "/me/notices/seen", { method: "POST", body: { ids } });
          else await api(request, `/me/notices/${encodeURIComponent(ids[0] ?? "")}/seen`, { method: "POST" });
        }
        return done("Dismissed.");
      case "routine-follow":
        // The card's buttons: follow in the app, add email, at once (for the kinds that have it) or back to the app only.
        // At once stays as it was, unless email goes (it has no meaning without it).
        await api(request, `/routines/${r}/follow`, {
          method: "PUT",
          body: {
            email: form.get("email") === "on",
            ...(form.get("email") === "on" && (form.get("at_once") === "on" || form.get("at_once") === "off") ? { at_once: form.get("at_once") === "on" } : {}),
          },
        });
        return done("You'll see these in the app, under For you.");
      case "recipient-add": {
        // SPEC 26.20 item 4: one ask to the address; nothing else is sent until they say yes.
        const email = String(form.get("email") ?? "").trim();
        if (!email) return data<RoutineResult>({ intent, routineId: id, error: "Type their email address." }, 400);
        await api(request, `/routines/${r}/recipients`, { method: "POST", body: { email, ...(form.get("show_list_name") === "on" ? { show_list_name: true } : {}) } });
        return done("Asked. Nothing more goes to them unless they say yes.");
      }
      case "recipient-remove":
        await api(request, `/routines/${r}/recipients/${encodeURIComponent(String(form.get("recipient_id") ?? ""))}`, { method: "DELETE" });
        return done("Removed. They get nothing more from this routine.");
      case "routine-unfollow":
        await api(request, `/routines/${r}/follow`, { method: "DELETE" });
        return done("You won't see these any more.");
      case "routine-create": {
        const kind = String(form.get("kind") ?? "exa_search");
        if (kind !== "exa_search") {
          // SPEC 26: the kind's own settings, the want for target_price, and the follow choice (required on the web).
          const listId = String(form.get("list_id") ?? "");
          const tz = String(form.get("time_zone") ?? "");
          const follow = String(form.get("follow") ?? "");
          // Restock and list_changes tell nobody anything (26.10, 26.21.4), so they have no follow choice.
          const tells = kind !== "restock" && kind !== "list_changes";
          if (tells && follow !== "app" && follow !== "email") return data<RoutineResult>({ intent, error: "Choose where you'll see it." }, 400);
          // "Email me at once" is for a price reached and for something added (SPEC 29), and only with email.
          const atOnce = AT_ONCE_KINDS.has(kind) && follow === "email" && form.get("at_once") === "on";
          const endpoint = String(form.get("follow_endpoint") ?? "");
          if (kind === "price_drop") {
            const parsed = parsePriceDropSettings(
              String(form.get("pd_drop_percent") ?? ""),
              String(form.get("pd_rise_percent") ?? ""),
              form.get("pd_unverified") === "on",
            );
            if ("error" in parsed) return data<RoutineResult>({ intent, error: parsed.error }, 400);
          }
          if (kind === "list_watch") {
            const events = form.getAll("lw_events").map(String).filter((e) => LIST_WATCH_EVENT_SET.has(e));
            if (events.length === 0) return data<RoutineResult>({ intent, error: "Choose at least one event to watch." }, 400);
          }
          const body: Record<string, unknown> = {
            kind,
            settings: kindSettings(kind, form),
            ...(tells ? { follow: { email: follow === "email", ...(AT_ONCE_KINDS.has(kind) ? { at_once: atOnce } : {}), ...(endpoint ? { endpoint_id: endpoint } : {}) } } : {}),
          };
          // SPEC 26.21.7: in full only with the person's explicit yes; the server refuses it without.
          if (kind === "list_changes" && form.get("content") === "full") body.content_ack = form.get("content_ack") === "on";
          if (kind === "target_price" || kind === "restock") body.item_id = String(form.get(kind === "restock" ? "restock_item_id" : "item_id") ?? "");
          if (kind === "back_in_stock" || kind === "price_drop") {
            const itemId = String(form.get(kind === "back_in_stock" ? "bis_item_id" : "pd_item_id") ?? "").trim();
            if (itemId) body.item_id = itemId;
          }
          // agent_check: scheduled by default, or event-only when on_events are picked without a schedule.
          if (kind === "agent_check") {
            const onEvents = form.getAll("ac_on_events").map(String).filter((e) => AGENT_CHECK_EVENT_SET.has(e));
            const includeSchedule = onEvents.length === 0 ? Boolean(form.get("ac_schedule")) : form.get("ac_use_schedule") === "on";
            // Without JS there are no schedule fields: the box ticked means the default, every Friday at 9:00.
            const schedule: ScheduleInput = form.get("ac_schedule") ? scheduleFromForm(form) : { every: "week", interval: 1, days: ["fri"], time: "09:00" };
            if (includeSchedule) body.schedule = { ...schedule, ...(tz ? { time_zone: tz } : {}) };
          }
          // SPEC 26.12: the weekly summary is the person's own, on no list (POST /me/routines), on its day at its hour.
          if (kind === "weekly_summary") {
            const day = String(form.get("ws_day") ?? "sun") as Weekday;
            const hour = Number(form.get("ws_hour"));
            body.schedule = { every: "week", days: [day], ...(Number.isInteger(hour) ? { time: `${String(hour).padStart(2, "0")}:00` } : {}) };
            const made = await api<Routine>(request, "/me/routines", { method: "POST", body });
            return done(`Made “${made.name}”. ${made.schedule_text}.`, made.id);
          }
          const made = await api<Routine>(request, `/lists/${encodeURIComponent(listId)}/routines`, { method: "POST", body });
          return done(`Made “${made.name}”. ${made.schedule_text}.`, made.id);
        }
        const listId = String(form.get("list_id") ?? "");
        const schedule = form.get("every") ? scheduleFromForm(form) : undefined;
        // The first routine carries the browser's zone when the person has none saved (20.14 item 6).
        const tz = String(form.get("time_zone") ?? "");
        const body = { kind: "exa_search", ...(schedule || tz ? { schedule: { ...(schedule ?? { every: "week" }), ...(tz ? { time_zone: tz } : {}) } } : {}) };
        const made = await api<Routine>(request, `/lists/${encodeURIComponent(listId)}/routines`, { method: "POST", body });
        return done(`Made. ${made.schedule_text}.`, made.id);
      }
      case "routine-rename": {
        const got = await api<Routine>(request, `/routines/${r}`, { method: "PATCH", body: { name: String(form.get("name") ?? "") } });
        return done(`Renamed “${got.name}”.`);
      }
      case "routine-schedule": {
        const got = await api<Routine>(request, `/routines/${r}`, { method: "PATCH", body: { schedule: scheduleFromForm(form) } });
        return done(`${got.schedule_text}.`);
      }
      case "routine-settings": {
        const kind = String(form.get("kind") ?? "");
        let settings: Record<string, unknown>;
        if (kind === "back_in_stock") {
          settings = { unverified: form.get("bis_unverified") === "on" };
        } else if (kind === "price_drop") {
          const parsed = parsePriceDropSettings(
            String(form.get("pd_drop_percent") ?? ""),
            String(form.get("pd_rise_percent") ?? ""),
            form.get("pd_unverified") === "on",
          );
          if ("error" in parsed) return data<RoutineResult>({ intent, routineId: id, error: parsed.error }, 400);
          settings = { ...parsed.settings };
        } else if (kind === "list_watch") {
          const events = [...new Set(form.getAll("lw_events").map(String).filter((e) => LIST_WATCH_EVENT_SET.has(e)))];
          if (events.length === 0) return data<RoutineResult>({ intent, routineId: id, error: "Choose at least one event to watch." }, 400);
          settings = { events };
        } else if (kind === "agent_check") {
          const onEvents = [...new Set(form.getAll("ac_on_events").map(String).filter((e) => AGENT_CHECK_EVENT_SET.has(e)))];
          if (onEvents.length === 0 && !form.get("ac_has_schedule"))
            return data<RoutineResult>({ intent, routineId: id, error: "Choose at least one event: it has no schedule to wake it." }, 400);
          settings = { on_events: onEvents.length > 0 ? onEvents : null };
        } else {
          return data<RoutineResult>({ intent, routineId: id, error: "Settings cannot be changed for this routine." }, 400);
        }
        await api<Routine>(request, `/routines/${r}`, { method: "PATCH", body: { settings } });
        return done("Settings saved.");
      }
      case "routine-pause":
        await api<Routine>(request, `/routines/${r}`, { method: "PATCH", body: { paused: true } });
        return done("Paused.");
      case "routine-resume":
        await api<Routine>(request, `/routines/${r}`, { method: "PATCH", body: { resume: true } });
        return done("Resumed.");
      case "routine-delete":
        await api(request, `/routines/${r}`, { method: "DELETE" });
        return done("Deleted.");
      case "routine-run": {
        // A search: the card follows the run live from here (SPEC 20.14 item 10). Other kinds answer at once; their card's
        // status line, revalidated, says what it found.
        const started = await api<{ queued: boolean; run_id: string }>(request, `/routines/${r}/run`, { method: "POST" });
        return data<RoutineResult>({ ok: true, intent, routineId: id, runId: started.run_id, message: form.get("answers_at_once") ? "Checked." : undefined });
      }
      case "routine-pending": {
        const res = await api<{ rejected: number }>(request, `/routines/${r}/pending`, { method: "DELETE" });
        return done(res.rejected ? `Removed ${res.rejected} pending suggestion${res.rejected === 1 ? "" : "s"}.` : "Nothing was pending.");
      }
      case "routine-undo":
        await api(request, `/routines/${r}/undo`, { method: "POST", body: { change_id: String(form.get("change_id") ?? "") } });
        return done("Undone.");
      case "routine-item-resume":
        await api(request, `/routines/${r}/items/${encodeURIComponent(String(form.get("item_id") ?? ""))}/resume`, { method: "POST" });
        return done("It will look for this again on its next run.");
      case "routine-state-unrule": {
        const key = String(form.get("ruled_out_key") ?? "").trim();
        if (!key) return data<RoutineResult>({ intent, routineId: id, error: "Nothing to remove." }, 400);
        await api(request, `/routines/${r}/state`, { method: "PATCH", body: { ruled_out_remove: [key] } });
        return done("Removed from ruled out.");
      }
      case "routine-state-reset": {
        const includeOffers = form.get("include_offers") === "on";
        await api(request, `/routines/${r}/state`, { method: "DELETE", body: includeOffers ? { include_offers: true } : {} });
        return done("Memory reset. Schedule and settings stayed.");
      }
      default:
        return data<RoutineResult>({ intent, error: "Unknown action" }, 400);
    }
  } catch (err) {
    return data<RoutineResult>({ intent, routineId: id, ...formError(err) }, 400);
  }
}

/** The viewer's Exa key, when routines are on: its status decides whether a change that needs a key can be confirmed. */
export async function myExaKey(request: Request, user: UserSelf | null): Promise<ServiceKey | null> {
  if (!routinesOn(user)) return null;
  const res = await apiOptional<{ data: ServiceKey[] }>(request, "/me/service-keys").catch(() => null);
  return res?.data.find((k) => k.service === "exa") ?? null;
}

/** The viewer's BYOK API-key routine agents, when routines are on. */
export async function myRoutineAgents(request: Request, user: UserSelf | null): Promise<RoutineAgent[]> {
  if (!routinesOn(user)) return [];
  const res = await apiOptional<{ data: RoutineAgent[] }>(request, "/me/routine-agents").catch(() => null);
  return res?.data ?? [];
}

// ---------- the account page (SPEC 20.5, 20.8, 20.14 item 6): keys, notifications, time zone. Web only.

export const ACCOUNT_ROUTINE_INTENTS = new Set([
  "key-save",
  "key-cap",
  "key-check",
  "key-remove",
  "agent-key-add",
  "agent-key-update",
  "agent-key-check",
  "agent-key-remove",
  "email-prefs",
  "email-stop-all",
  "time-zone",
  "url-add",
  "url-verify",
  "url-test",
  "url-rotate",
  "url-remove",
]);

/**
 * `secret`: a URL's signing secret, in the answer to the one action that made it (add, or New secret), shown once and
 * never again; never in an address, a log or storage. `endpointId`: which URL an answer is about. `agentId`: which
 * API-key routine agent an answer is about.
 */
export type AccountRoutineResult = { ok?: boolean; intent: string; message?: string; error?: string; secret?: string; endpointId?: string; agentId?: string };

/**
 * The key is read from the form and passed to the API once; it is never put in an answer, an address or a log. With
 * "Email me if my Exa key stops working" ticked beside it, that choice is saved too.
 */
export async function accountRoutineAction(request: Request, form: FormData) {
  const intent = String(form.get("intent"));
  const done = (message: string) => data<AccountRoutineResult>({ ok: true, intent, message });
  try {
    switch (intent) {
      case "key-save": {
        const key = String(form.get("key") ?? "").trim();
        if (!key) return data<AccountRoutineResult>({ intent, error: "Paste your Exa key first." }, 400);
        const saved = await api<ServiceKey>(request, "/me/service-keys/exa", { method: "PUT", body: { key } });
        if (form.get("email_routine_key") === "on") await api(request, "/me/email-prefs", { method: "PATCH", body: { kinds: { routine_key: true } } });
        return done(saved.status === "ok" ? `Saved. Exa accepted the key ending in ${saved.last4}.` : `Saved the key ending in ${saved.last4}, but Exa says the account has no credit left.`);
      }
      case "key-cap": {
        const cap = Number(form.get("monthly_cap"));
        const saved = await api<ServiceKey>(request, "/me/service-keys/exa", { method: "PATCH", body: { monthly_cap: cap } });
        return done(`Saved. Up to ${saved.monthly_cap} searches a month.`);
      }
      case "key-check": {
        const saved = await api<ServiceKey>(request, "/me/service-keys/exa/check", { method: "POST" });
        return done(saved.status === "ok" ? "Exa accepted it: your stopped routines start again." : "Still no credit on that Exa account.");
      }
      case "key-remove":
        await api(request, "/me/service-keys/exa", { method: "DELETE" });
        return done("Removed. The routines that used it are stopped until someone resumes them with their own key.");
      case "agent-key-add": {
        const provider = String(form.get("provider") ?? "").trim() as RoutineAgentProvider;
        const preset = String(form.get("model_preset") ?? "").trim();
        const custom = String(form.get("model_custom") ?? "").trim();
        const directModel = String(form.get("model") ?? "").trim();
        const model =
          provider === "openai_compatible"
            ? directModel || custom
            : preset && preset !== "__custom__"
              ? preset
              : custom || directModel;
        const key = String(form.get("key") ?? "").trim();
        const name = String(form.get("name") ?? "").trim();
        const baseUrl = String(form.get("base_url") ?? "").trim();
        const capRaw = String(form.get("monthly_cap") ?? "").trim();
        const monthly_cap = capRaw ? Number(capRaw) : undefined;
        if (!key) return data<AccountRoutineResult>({ intent, error: "Paste your API key first." }, 400);
        if (!model) return data<AccountRoutineResult>({ intent, error: "Choose or enter a model ID." }, 400);
        const saved = await api<RoutineAgent>(request, "/me/routine-agents", {
          method: "POST",
          body: {
            provider,
            model,
            key,
            ...(name ? { name } : {}),
            ...(provider === "openai_compatible" && baseUrl ? { base_url: baseUrl } : {}),
            ...(monthly_cap !== undefined && Number.isFinite(monthly_cap) ? { monthly_cap } : {}),
          },
        });
        if (form.get("email_routine_key") === "on") {
          await api(request, "/me/email-prefs", { method: "PATCH", body: { kinds: { routine_key: true } } });
        }
        return data<AccountRoutineResult>({
          ok: true,
          intent,
          agentId: saved.id,
          message:
            saved.status === "ok"
              ? `Saved “${saved.name}” (key ending in ${saved.last4}).`
              : `Saved “${saved.name}” (key ending in ${saved.last4}), but the provider reports no credit left.`,
        });
      }
      case "agent-key-update": {
        const agentId = String(form.get("agent_id") ?? "").trim();
        const name = String(form.get("name") ?? "").trim();
        const model = String(form.get("model") ?? "").trim();
        const baseUrl = String(form.get("base_url") ?? "").trim();
        const capRaw = String(form.get("monthly_cap") ?? "").trim();
        const key = String(form.get("key") ?? "").trim();
        const patch: Record<string, unknown> = {};
        if (name) patch.name = name;
        if (model) patch.model = model;
        if (baseUrl) patch.base_url = baseUrl;
        if (capRaw && Number.isFinite(Number(capRaw))) patch.monthly_cap = Number(capRaw);
        if (key) patch.key = key;
        const saved = await api<RoutineAgent>(request, `/me/routine-agents/${encodeURIComponent(agentId)}`, {
          method: "PATCH",
          body: patch,
        });
        return data<AccountRoutineResult>({
          ok: true,
          intent,
          agentId: saved.id,
          message:
            saved.status === "ok"
              ? `Updated “${saved.name}” (key ending in ${saved.last4}).`
              : `Updated “${saved.name}” (key ending in ${saved.last4}), but the provider reports no credit left.`,
        });
      }
      case "agent-key-check": {
        const agentId = String(form.get("agent_id") ?? "").trim();
        const saved = await api<RoutineAgent>(request, `/me/routine-agents/${encodeURIComponent(agentId)}/check`, {
          method: "POST",
        });
        return data<AccountRoutineResult>({
          ok: true,
          intent,
          agentId: saved.id,
          message: saved.status === "ok" ? `“${saved.name}” is working.` : `“${saved.name}” still isn't accepted (${saved.status.replace(/_/g, " ")}).`,
        });
      }
      case "agent-key-remove": {
        const agentId = String(form.get("agent_id") ?? "").trim();
        await api(request, `/me/routine-agents/${encodeURIComponent(agentId)}`, { method: "DELETE" });
        return data<AccountRoutineResult>({
          ok: true,
          intent,
          agentId,
          message: "Removed. Any routines using it are stopped.",
        });
      }
      case "email-prefs": {
        const on = (k: string) => form.get(k) === "on";
        const kinds = {
          routine_key: on("routine_key"),
          routine_unattended: on("routine_unattended"),
          routine_digest: on("routine_digest"),
          routine_at_once: on("routine_at_once"),
          // SPEC 31: only when the form offered it (owners visible to this person).
          ...(form.has("owner_changes_shown") ? { owner_changes: on("owner_changes") } : {}),
        };
        const hour = Number(form.get("email_hour"));
        await api<EmailPrefs>(request, "/me/email-prefs", { method: "PATCH", body: { kinds, ...(form.has("email_hour") && Number.isInteger(hour) ? { email_hour: hour } : {}) } });
        // Each followed routine's own email choice: only the ones that changed are sent.
        for (const id of form.getAll("follow_id").map(String)) {
          const email = on(`follow_email:${id}`);
          const atOnce = email && on(`follow_at_once:${id}`);
          const was = String(form.get(`follow_was:${id}`) ?? "");
          // SPEC 26.21.3: the URL it also calls, sent only when it changed (left out keeps what it was; null stops).
          const url = form.has(`follow_url:${id}`) ? String(form.get(`follow_url:${id}`) ?? "") : null;
          const urlChanged = url !== null && url !== String(form.get(`follow_url_was:${id}`) ?? "");
          if (was === `${email ? 1 : 0}${atOnce ? 1 : 0}` && !urlChanged) continue;
          await api(request, `/routines/${encodeURIComponent(id)}/follow`, {
            method: "PUT",
            body: { email, ...(AT_ONCE_KINDS.has(String(form.get(`follow_kind:${id}`))) ? { at_once: atOnce } : {}), ...(urlChanged ? { endpoint_id: url || null } : {}) },
          });
        }
        return done("Saved.");
      }
      case "email-stop-all":
        await api<EmailPrefs>(request, "/me/email-prefs", { method: "PATCH", body: { stop_all: true } });
        return done("Stopped. No routine emails; your routines still show in the app.");
      // SPEC 26.21.2: saved URLs. The server checks the address and runs the handshake before answering.
      case "url-add": {
        const made = await api<RoutineEndpointCreated>(request, "/me/endpoints", { method: "POST", body: { name: String(form.get("name") ?? "").trim(), url: String(form.get("url") ?? "").trim() } });
        const ok = made.endpoint.state === "ok";
        return data<AccountRoutineResult>({
          ok: true,
          intent,
          endpointId: made.endpoint.id,
          secret: made.secret,
          message: ok ? `Saved. “${made.endpoint.name}” answered the handshake.` : `Saved, but “${made.endpoint.name}” hasn't answered the handshake yet; nothing else is sent to it until it does.`,
        });
      }
      case "url-verify": {
        const e = await api<RoutineEndpoint>(request, `/me/endpoints/${encodeURIComponent(String(form.get("endpoint_id") ?? ""))}/verify`, { method: "POST" });
        return data<AccountRoutineResult>({ ok: true, intent, endpointId: e.id, message: e.state === "ok" ? "It answered the handshake." : (e.last_problem ?? "It hasn't answered the handshake.") });
      }
      case "url-test": {
        const e = await api<RoutineEndpoint>(request, `/me/endpoints/${encodeURIComponent(String(form.get("endpoint_id") ?? ""))}/test`, { method: "POST" });
        return data<AccountRoutineResult>({ ok: true, intent, endpointId: e.id, message: e.last_problem ?? "Sent a test, and it answered." });
      }
      case "url-rotate": {
        const id = String(form.get("endpoint_id") ?? "");
        const { secret } = await api<{ secret: string }>(request, `/me/endpoints/${encodeURIComponent(id)}/rotate-secret`, { method: "POST" });
        return data<AccountRoutineResult>({ ok: true, intent, endpointId: id, secret, message: "A new secret. The old one keeps working for 24 hours, so you can switch over." });
      }
      case "url-remove":
        await api(request, `/me/endpoints/${encodeURIComponent(String(form.get("endpoint_id") ?? ""))}`, { method: "DELETE" });
        return done("Removed. Whatever used it has stopped.");
      case "time-zone": {
        const tz = String(form.get("time_zone") ?? "");
        await api(request, "/me", { method: "PATCH", body: { time_zone: tz } });
        return done("Saved. New routines use it; the ones you have keep their own.");
      }
      default:
        return data<AccountRoutineResult>({ intent, error: "Unknown action" }, 400);
    }
  } catch (err) {
    const agentId = String(form.get("agent_id") ?? "").trim() || undefined;
    return data<AccountRoutineResult>({ intent, ...(agentId ? { agentId } : {}), ...formError(err) }, 400);
  }
}

/** SPEC 26.21.2: the person's saved URLs (their own; web only). */
export async function myEndpoints(request: Request): Promise<RoutineEndpoint[]> {
  return apiOptional<{ data: RoutineEndpoint[] }>(request, "/me/endpoints")
    .then((r) => r?.data ?? [])
    .catch(() => []);
}

export async function myEmailPrefs(request: Request): Promise<EmailPrefs | null> {
  return apiOptional<EmailPrefs>(request, "/me/email-prefs").catch(() => null);
}

/** A kind's own settings from its form (SPEC 26.6-26.8); the server checks them and answers in its own words. */
export function kindSettings(kind: string, form: FormData): Record<string, unknown> {
  const nums = (k: string) => form.getAll(k).map(Number).filter((n) => Number.isFinite(n));
  if (kind === "target_price") {
    const currency = String(form.get("currency") ?? "").trim();
    return { target: String(form.get("target") ?? "").trim(), ...(currency ? { currency } : {}), unverified: form.get("unverified") === "on" };
  }
  if (kind === "countdown") {
    const occasion = String(form.get("occasion") ?? "");
    const date = String(form.get("date") ?? "");
    const date_end = String(form.get("date_end") ?? "");
    return {
      ...(occasion ? { occasion } : {}),
      ...(date ? { date } : {}),
      ...(date_end ? { date_end } : {}),
      milestones: nums("milestones"),
      order_by: { on: form.get("order_by") === "on", delivery_days: Number(form.get("delivery_days") ?? 5) || 5 },
    };
  }
  if (kind === "restock") {
    const unit = form.get("after_unit") === "month" ? "month" : "week";
    return { after: { unit, count: Number(form.get("after_count") ?? 4) || 4 } };
  }
  if (kind === "list_changes") {
    // "in full" only when chosen (offered while routine.url.full is on, 26.21.7); ids otherwise.
    return { endpoint_id: String(form.get("endpoint_id") ?? ""), types: form.getAll("change_types").map(String), content: form.get("content") === "full" ? "full" : "ids" };
  }
  if (kind === "field_watch") {
    const trigger = triggerFromForm(form, "fw_");
    const asking = form.get("fw_asking") === "on";
    const urgency_hint = form.get("follow") === "email" && form.get("at_once") === "on" ? "at_once" : "daily";
    return {
      ...(trigger ? { trigger } : {}),
      asking,
      urgency_hint,
    };
  }
  if (kind === "back_in_stock") {
    return { unverified: form.get("bis_unverified") === "on" };
  }
  if (kind === "price_drop") {
    const parsed = parsePriceDropSettings(
      String(form.get("pd_drop_percent") ?? ""),
      String(form.get("pd_rise_percent") ?? ""),
      form.get("pd_unverified") === "on",
    );
    return "settings" in parsed ? { ...parsed.settings } : { unverified: form.get("pd_unverified") === "on" };
  }
  if (kind === "list_watch") {
    const events = [...new Set(form.getAll("lw_events").map(String).filter((e) => LIST_WATCH_EVENT_SET.has(e)))];
    return { events };
  }
  if (kind === "agent_check") {
    // Each check is on only with its tick; its days otherwise null (SPEC 26.9).
    const days = (on: string, n: string) => (form.get(on) === "on" ? Number(form.get(n)) : null);
    const skillId = String(form.get("skill_id") ?? "").trim();
    const instruction = String(form.get("instruction") ?? "").trim();
    const useFieldTrigger = form.get("ac_use_field_trigger") === "on";
    const fieldTrigger = useFieldTrigger ? triggerFromForm(form, "ac_ft_") : null;
    const wakeRaw = String(form.get("ac_wake_on") ?? "both");
    const wakeOn = wakeRaw === "field_trigger" || wakeRaw === "schedule" || wakeRaw === "both" ? wakeRaw : "both";
    const onEvents = [...new Set(form.getAll("ac_on_events").map(String).filter((e) => AGENT_CHECK_EVENT_SET.has(e)))];
    return {
      agent_id: String(form.get("agent_id") ?? ""),
      prices_older_than_days: days("check_prices", "prices_days"),
      stuck_after_days: days("check_stuck", "stuck_days"),
      ...(skillId ? { skill_id: skillId } : {}),
      ...(instruction ? { instruction } : {}),
      ...(fieldTrigger ? { field_trigger: fieldTrigger, wake_on: wakeOn } : {}),
      ...(onEvents.length > 0 ? { on_events: onEvents } : {}),
    };
  }
  if (kind === "weekly_summary") {
    const chosen = form.getAll("ws_lists").map(String).filter(Boolean);
    return { lists: form.get("ws_which") === "some" ? chosen : "all" };
  }
  if (kind === "due_reminders") {
    const overdue = String(form.get("overdue") ?? "once");
    return { lead_days: nums("lead_days"), overdue: ["off", "once", "daily"].includes(overdue) ? overdue : "once" };
  }
  return {};
}

let launchedSeen: { at: number; on: boolean } | null = null;
/**
 * SPEC 20.14: whether routines are launched for everyone, for a reader who isn't signed in (a signed-in reader has
 * GET /me's `routines`): GET /v1/health's `routines_launched` (server 8692c9a), which follows the launch switch only.
 * Absent, or the server unreachable: not launched. Remembered for a minute per isolate against the real API (the
 * server caches it a minute too); never against the mock, whose switch tests set per request.
 */
export async function routinesLaunched(request: Request): Promise<boolean> {
  const mock = apiBaseUrl() === "mock";
  if (!mock && launchedSeen && Date.now() - launchedSeen.at < 60_000) return launchedSeen.on;
  const on = await api<{ routines_launched?: boolean }>(request, "/health", { anonymous: true })
    .then((h) => h.routines_launched === true)
    .catch(() => false);
  if (!mock) launchedSeen = { at: Date.now(), on };
  return on;
}
