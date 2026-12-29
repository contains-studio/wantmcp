import { Sticker, StickerHeading, type StickerName } from "~/components/Sticker";
import { afterChange } from "~/lib/prg.server";
import { data, Form, Link, redirect, useActionData, useFetcher, useNavigation, useSearchParams } from "react-router";
import { orFallback } from "~/lib/degrade.server";
import type { Route } from "./+types/settings";
import { invitationFor, listNotFound } from "~/lib/invites.server";
import { AgentPrompt } from "~/components/AgentPrompt";
import { CopyButton } from "~/components/CopyButton";
import { Time } from "~/components/Time";
import { fieldName } from "~/lib/fields";
import { formatDate } from "~/lib/format";
import { api, ApiError, apiOptional, formError, toRouteError } from "~/lib/api.server";
import { siteOrigin } from "~/lib/config.server";
import { getListSpam, unmarkCommentSpam, unmarkEntrySpam, unmarkItemSpam } from "~/lib/spam.server";
import { requireUser } from "~/lib/auth.server";
import { moneyPlaceholder, useCurrency, useHydrated, useRootData } from "~/lib/hooks";
import { assertSameOrigin, flashCookie, getSessionToken } from "~/lib/session.server";
import type {
  Occasion,
  RoutineAgentProvider,
  RoutineKind,
  Routine,
  RoutineEndpoint,
  SkillList,
  ActorRef,
  AgentInfo,
  Field,
  FieldDetail,
  FieldEditInput,
  FieldList,
  LeavePreview,
  LeaveResult,
  ListSpam,
  HandoverResult,
  ListAccess,
  ListDetail,
  ListFormat,
  ListSummary,
  ListVisibility,
  Member,
  MiniappBlueprint,
  NotionConnectionStatus,
  NotionExportResult,
  NotionSourceSummary,
  NotionSyncDirection,
  ShareListResult,
  SpamBy,
} from "~/lib/types";
import { LookFrame } from "~/components/LookFrame";
import { LookGlyph } from "~/components/LookGlyph";
import { BUILD_ID } from "~/lib/build";
import { AccessRow, AgentMark, Email, PersonMark, RemoveInTwoSteps } from "~/components/AccessRow";
import { KeyDone, ShareWithAgent } from "~/components/ShareWithAgent";
import { RoutineCard } from "~/components/RoutineCard";
import { NewRoutine } from "~/components/NewRoutine";
import { exportListToNotion, getNotionStatus, listNotionSourcesOptional } from "~/lib/notion.server";
import { kindFlag, routinesOn, type RoutinesSwitch } from "~/lib/routines";
import { myEndpoints, myExaKey, routineAction, ROUTINE_INTENTS } from "~/lib/routines.server";
import { AGENT_PROMPT_WITH_KEY, fillPrompt } from "~/lib/agent-prompt";
import { externalLayoutOf, getThemeView, occasionViews, preserveLookSlug, resolveLook, templateViews } from "~/themes/catalogue.server";
import { accentAdjusted, customView, decodeSeed, derive, encodeSeed, FONT_PAIRS, isHex, PRESET_BY_SLUG, PRESETS, SWATCHES, type CardStyle, type FontPair, type Seed, type Tint } from "~/themes/custom";
import { sampleList } from "~/themes/sample.server";
import type { ThemeView } from "~/themes/view";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { PrivateBadge } from "~/components/ListView";
import { externalLayoutTitle, FORMATS, formatInfo, formatOf, visibilityOf, type FormatInfo } from "~/lib/formats";

export function meta({ loaderData }: Route.MetaArgs) {
  return [{ title: `Settings${loaderData ? ` · ${loaderData.list.title}` : ""} · ShareList` }, { name: "robots", content: "noindex" }];
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const id = encodeURIComponent(params.id);
  // Start /lists/:id and the caller's own Notion status concurrently with /me once a session cookie is present;
  // signed-out callers redirect immediately with zero upstream calls, and non-members still 404/redirect before any
  // list sub-resources are requested or returned.
  const hasSession = Boolean(getSessionToken(request));
  const listResultPromise = hasSession
    ? api<ListDetail>(request, `/lists/${id}`).then(
        (value) => ({ ok: true as const, value }),
        (error) => ({ ok: false as const, error }),
      )
    : null;
  const notionResultPromise = hasSession
    ? getNotionStatus(request).then(
        (value) => ({ ok: true as const, value }),
        (error) => ({ ok: false as const, error }),
      )
    : null;

  const me = await requireUser(request);
  const listResult = await (listResultPromise ??
    api<ListDetail>(request, `/lists/${id}`).then(
      (value) => ({ ok: true as const, value }),
      (error) => ({ ok: false as const, error }),
    ));
  if (!listResult.ok) {
    // Shared with this person and not accepted yet: the list's own address shows the invitation (owner's report, 29 Nov).
    if (listNotFound(listResult.error) && (await invitationFor(request, params.id))) throw redirect(`/l/${id}`);
    toRouteError(listResult.error);
  }
  const list = listResult.value;
  if (!list.my_role) {
    if (await invitationFor(request, params.id)) throw redirect(`/l/${id}`);
    throw new Response("Not found", { status: 404 });
  }
  // SPEC 20.3: the list's routines and the viewer's key, once routines are launched for this person (20.14).
  const sw = routinesOn(me);
  const notionResult = notionResultPromise ??
    getNotionStatus(request).then(
      (value) => ({ ok: true as const, value }),
      (error) => ({ ok: false as const, error }),
    );
  const notionStatusPromise = notionResult.then((r) => {
    if (!r.ok) throw r.error;
    return r.value;
  });
  const notionSourcesPromise = notionResult.then((r) =>
    r.ok && r.value?.connection?.status === "ok"
      ? listNotionSourcesOptional(request)
      : ([] as NotionSourceSummary[]),
  );

  const [
    members,
    agents,
    access,
    spam,
    fieldList,
    leave,
    notionStatus,
    notionSources,
    routines,
    exaKey,
    occasions,
    urls,
    skills,
  ] = await Promise.all([
    api<Member[]>(request, `/lists/${id}/members`).catch(() => [] as Member[]),
    // The owner sees every agent on the list, a member only their own. Older API servers
    // only have /me/agents, which lists the caller's own.
    orFallback(
      apiOptional<AgentInfo[]>(request, `/lists/${id}/agents`).then((all) => all ?? api<AgentInfo[]>(request, "/me/agents", { query: { list_id: params.id } })),
      [] as AgentInfo[],
      "/app/lists/:id/settings",
    ),
    // SPEC 21.5: who sent each pending invitation (an agent sends at once), joined on the invitation's id. Owner only.
    list.my_role === "owner" ? apiOptional<ListAccess>(request, `/lists/${id}/access`).catch(() => null) : Promise.resolve(null),
    // Owner-only hidden spam listing; null for non-owners or older API builds.
    list.my_role === "owner" ? getListSpam(request, params.id).catch(() => null) : Promise.resolve(null),
    // SPEC 30: the list's fields, who added each and how many items have a value. While fields are off the route is
    // "not found": no Fields section.
    apiOptional<FieldList>(request, `/lists/${id}/fields`).catch(() => null),
    apiOptional<LeavePreview>(request, `/lists/${id}/leave`).catch(() => null),
    notionStatusPromise,
    notionSourcesPromise,
    sw ? api<{ data: Routine[] }>(request, `/lists/${id}/routines`).then((r) => r.data).catch(() => [] as Routine[]) : Promise.resolve(null),
    sw ? myExaKey(request, me) : Promise.resolve(null),
    // SPEC 26.7: the days a countdown can start from, only when countdowns are launched for this person.
    sw && kindFlag(sw.kinds_visible, "countdown")
      ? api<{ data: Occasion[] }>(request, "/routine-occasions").then((r) => r.data).catch(() => [] as Occasion[])
      : Promise.resolve([] as Occasion[]),
    // SPEC 26.21.4: the person's own URLs, for "Send this list's changes to a URL" (only while it is launched for them).
    sw && kindFlag(sw.kinds_visible, "list_changes") ? myEndpoints(request) : Promise.resolve([] as RoutineEndpoint[]),
    // Personal skills for stateful agent_check routines (only fetched when stateful is enabled).
    sw && sw.stateful === true
      ? apiOptional<SkillList>(request, "/me/skills")
          .then((res) => (res?.data ?? []).filter((s) => s.enabled).map((s) => ({ id: s.id, title: s.title, description: s.description })))
          .catch(() => [] as Array<{ id: string; title: string; description: string }>)
      : Promise.resolve([] as Array<{ id: string; title: string; description: string }>),
  ]);
  const { items: _items, ...summary } = list;
  // The owner's look gallery: every layout this format offers, each drawn in every offered occasion (plus the list's
  // own occasion if it is no longer offered), so tapping an occasion re-dresses all of them at once. Views are custom
  // properties and stylesheet names only.
  const owner = list.my_role === "owner";
  const format = formatOf(summary);
  const externalLayout = externalLayoutOf(summary.theme);
  const current = resolveLook(summary.theme ?? formatInfo(summary).defaultTheme, format);
  const currentView = owner ? getThemeView(current.slug, format) : null;
  const preservedName = externalLayout ? externalLayoutTitle(externalLayout) : null;
  const preservedLayout =
    externalLayout && preservedName
      ? {
          slug: externalLayout,
          name: preservedName,
          fallbackSlug: current.template.slug,
          fallbackName: current.template.name,
        }
      : null;
  const currentTheme = externalLayout
    ? current.occasion
      ? `${externalLayout}--${current.occasion.slug}`
      : externalLayout
    : current.slug;
  const currentTemplate = externalLayout ?? current.template.slug;
  const looks = owner
    ? (() => {
        // The Sheet compares prices: shopping lists only.
        const baseTemplates = templateViews().filter((t) => format === "shopping" || t.layout !== "sheet");
        const keep = current.occasion && current.occasion.group === "occasion" && current.occasion.offered === false ? [current.occasion.slug] : [];
        const views: Record<string, ThemeView> = {};
        let templates = baseTemplates;
        if (preservedLayout) {
          const fallbackBase = getThemeView(current.template.slug, format);
          const preservedView: ThemeView = {
            ...fallbackBase,
            slug: preservedLayout.slug,
            template: preservedLayout.slug,
            name: preservedLayout.name,
            caption: `Kept from iOS · shown here as ${preservedLayout.fallbackName}`,
          };
          templates = [preservedView, ...baseTemplates];
          views[preservedLayout.slug] = preservedView;
          for (const o of [...occasionViews(current.template.slug), ...(keep.length ? occasionViews(current.template.slug, keep) : [])]) {
            const slug = `${preservedLayout.slug}--${o.occasion!}`;
            views[slug] = {
              ...o,
              slug,
              template: preservedLayout.slug,
              name: `${preservedLayout.name} · ${o.name.split(" · ").pop()!}`,
              caption: preservedView.caption,
            };
          }
        }
        for (const t of baseTemplates) {
          views[t.slug] = t;
          for (const o of [...occasionViews(t.template), ...(keep.length ? occasionViews(t.template, keep) : [])]) views[o.slug] = o;
        }
        if (currentView && !views[currentTheme]) {
          if (preservedLayout) {
            const occLabel = current.occasion ? currentView.name.split(" · ").slice(1).join(" · ") : null;
            views[currentTheme] = {
              ...currentView,
              slug: currentTheme,
              template: preservedLayout.slug,
              name: occLabel ? `${preservedLayout.name} · ${occLabel}` : preservedLayout.name,
              caption: templates[0]!.caption,
            };
          } else {
            views[currentTheme] = currentView;
          }
        }
        const occasions = [...occasionViews("sheet"), ...(keep.length ? occasionViews("sheet", keep) : [])].map((o) => ({
          slug: o.occasion!,
          name: o.name.split(" · ").pop()!,
          swatch: o.swatch,
          offered: !keep.includes(o.occasion!),
        }));
        return { templates, occasions, views };
      })()
    : null;
  // The miniatures show this list's own wants when it has a few (it's the owner's page); otherwise the sample, so the
  // layouts still look different.
  const own = list.items.filter((i) => !i.pending_review);
  const sample = owner
    ? own.length >= 2
      ? // Notes left out: a long agent note would fill every miniature with the same paragraph.
        // Filter entries to status === "listed" so unreviewed outside-agent suggestions never leak into the preview (matches routes/list.tsx).
        {
          list: summary,
          items: own.slice(0, 4).map((i) => ({
            ...i,
            details: "",
            entries: (i.entries ?? []).filter((e) => e.status === "listed"),
          })),
          prices: {},
          comments: [],
        }
      : sampleList(Date.now(), format)
    : null;
  return data(
    {
      list: summary,
      role: list.my_role,
      fieldList,
      leave,
      spam,
      members,
      agents,
      invitedBy: Object.fromEntries((access?.pending_invites ?? []).filter((p) => p.invited_by).map((p) => [p.id, p.invited_by!])) as Record<string, ActorRef>,
      looks,
      sample,
      currentTheme,
      currentTemplate,
      currentOccasion: current.occasion?.slug ?? null,
      preservedLayout: owner ? preservedLayout : null,
      canSaveTemplate: owner && me.routines?.blueprints === true,
      notionStatus,
      notionSources,
      notionSyncVisible: !!sw && kindFlag(sw.kinds_visible, "notion_sync"),
      origin: siteOrigin(request),
      routines: sw
        ? {
            sw,
            list: routines!,
            keyOk: exaKey?.status === "ok",
            notionStatus,
            notionSources,
            country: me.country,
            timeZone: me.time_zone ?? null,
            currency: me.currency ?? null,
            occasions,
            // Due reminders on a list where nothing has a due date yet: the form says when it will start.
            anyDue: list.items.some((i) => !i.pending_review && !!i.due_at),
            // Only URLs that answered the handshake can be sent to.
            urls: urls.filter((u) => u.state === "ok").map((u) => ({ id: u.id, name: u.name, host: u.host })),
            skills,
            // Open wants without a target price yet (one per want, SPEC 26.2 item 13).
            wants: list.items
              .filter((i) => !i.pending_review && !i.purchase && (i.status ?? "open") !== "done" && !routines!.some((r) => r.kind === "target_price" && r.item_id === i.id))
              .map((i) => ({ id: i.id, text: i.text })),
            // All open wants on the list (for optional single-item selectors such as back_in_stock and price_drop).
            openWants: list.items
              .filter((i) => !i.pending_review && !i.purchase && (i.status ?? "open") !== "done")
              .map((i) => ({ id: i.id, text: i.text })),
            // Restock: any want without one yet, bought or not (it acts when the want is bought).
            restockWants: list.items.filter((i) => !i.pending_review && !routines!.some((r) => r.kind === "restock" && r.item_id === i.id)).map((i) => ({ id: i.id, text: i.text })),
          }
        : null,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

/** "3 people · 2 agents · 1 invited": who can write the list, from ListSummary.access (writers only). */
function accessLine(a: ListSummary["access"]): string | null {
  if (!a) return null;
  const parts = [`${a.people} ${a.people === 1 ? "person" : "people"}`, `${a.agents} ${a.agents === 1 ? "agent" : "agents"}`];
  if (a.pending_invites) parts.push(`${a.pending_invites} invited`);
  return parts.join(" · ");
}

type ActionData = {
  ok?: boolean;
  error?: string;
  intent?: string;
  key?: string;
  agent?: AgentInfo;
  devInvite?: string;
  sent?: boolean;
  handover?: HandoverResult;
  savedTemplate?: MiniappBlueprint;
  notionExport?: NotionExportResult;
};

async function act({ request, params }: Route.ActionArgs) {
  assertSameOrigin(request);
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  const id = encodeURIComponent(params.id);
  const s = (k: string) => String(form.get(k) ?? "").trim();
  // SPEC 20: the routine cards and New routine post here (lib/routines.server.ts).
  if (ROUTINE_INTENTS.has(intent)) {
    form.set("list_id", params.id);
    return routineAction(request, form);
  }
  try {
    switch (intent) {
      case "note":
        // SPEC 12.2: what is true of this list only. Writers and their agents see it; never public.
        await api(request, `/lists/${id}`, { method: "PATCH", body: { note: s("note") } });
        return { ok: true, intent } satisfies ActionData;
      case "rename":
        await api(request, `/lists/${id}`, { method: "PATCH", body: { title: s("title"), description: s("description") } });
        return { ok: true, intent } satisfies ActionData;
      case "theme": {
        const current = await api<ListDetail>(request, `/lists/${id}`);
        const format = formatOf(current);
        // With JavaScript the page sends the canonical slug (`theme`); without it, reconstruct from native inputs.
        const explicit = s("theme");
        let rawSlug = explicit;
        if (!rawSlug) {
          const tpl = s("template") || formatInfo(current).defaultTheme;
          const mode = s("theme_mode");
          const preset = s("preset");
          const wasPreset = s("was_preset");
          const occ = s("occasion");
          const wasOcc = s("was_occasion");
          // A checked swatch and the color wheel both send "accent"; whichever moved from "was_accent" wins.
          const picks = form.getAll("accent").map(String).filter(isHex).map((c) => c.toLowerCase());
          const wasAccent = s("was_accent").toLowerCase();
          const pickedAccent = picks.find((c) => c !== wasAccent) ?? picks[0] ?? "#12a594";
          const tintRaw = s("tint");
          const tint: Tint = tintRaw === "none" || tintRaw === "soft" || tintRaw === "rich" ? tintRaw : "soft";
          const cardRaw = s("card");
          const card: CardStyle | undefined = cardRaw === "raised" || cardRaw === "flat" || cardRaw === "outline" ? cardRaw : undefined;
          const fontRaw = s("font");
          const font: FontPair | undefined = fontRaw in FONT_PAIRS ? (fontRaw as FontPair) : undefined;
          let dressing: string | null = null;
          if (mode === "preset") dressing = preset || null;
          else if (mode === "custom") dressing = encodeSeed({ accent: pickedAccent, tint, card, font });
          else if (mode === "occasion") dressing = occ || null;
          else if (occ && occ !== wasOcc) dressing = occ;
          else if (preset && preset !== wasPreset) dressing = preset;
          else if (wasAccent && pickedAccent !== wasAccent) dressing = encodeSeed({ accent: pickedAccent, tint, card, font });
          rawSlug = dressing ? `${tpl}--${dressing}` : tpl;
        }
        const picked = preserveLookSlug(rawSlug, format, current.theme);
        // The format's own default is stored as "no theme" so it follows the format; anything
        // else is stored explicitly.
        await api(request, `/lists/${id}`, { method: "PATCH", body: { theme: picked === resolveLook(formatInfo(current).defaultTheme, format).slug ? null : picked } });
        return { ok: true, intent } satisfies ActionData;
      }
      case "visibility":
        await api(request, `/lists/${id}`, { method: "PATCH", body: { visibility: s("visibility") === "private" ? "private" : "public" } });
        // From the list's own Share menu: back to the list.
        if (s("return") === `/l/${params.id}`) return redirect(`/l/${params.id}`);
        return { ok: true, intent } satisfies ActionData;
      case "format":
        await api(request, `/lists/${id}`, { method: "PATCH", body: { format: s("format") } });
        return { ok: true, intent } satisfies ActionData;
      case "outside":
        await api(request, `/lists/${id}`, { method: "PATCH", body: { allow_outside_suggestions: s("allow") === "true" } });
        return { ok: true, intent } satisfies ActionData;
      case "field-remove": {
        // SPEC 30.6: a person removes a field here; its values are kept for 30 days and it can be brought back.
        await api(request, `/lists/${id}/fields/${encodeURIComponent(s("key"))}`, { method: "DELETE" });
        return { ok: true, intent } satisfies ActionData;
      }
      // SPEC 30.16: a person changes a field with PATCH …/fields/{key}; the server's sentences are shown as sent.
      case "field-rename":
      case "field-move":
      case "label-rename":
      case "label-remove":
      case "label-move":
      case "label-add": {
        let body: FieldEditInput;
        // PATCH options replaces the whole list, so move and add start from the labels as they are now.
        const currentLabels = async () =>
          [...((await api<FieldList>(request, `/lists/${id}/fields`)).fields.find((f) => f.key === s("key"))?.options ?? [])];
        if (intent === "field-rename") {
          body = { rename_to: s("rename_to") };
        } else if (intent === "field-move") {
          body = { position: Number(s("position")) };
        } else if (intent === "label-rename") {
          body = { rename_labels: { [s("from")]: s("to") } };
        } else if (intent === "label-move") {
          const next = await currentLabels();
          const a = next.indexOf(s("label"));
          const b = a + (s("dir") === "up" ? -1 : 1);
          if (a < 0 || b < 0 || b >= next.length) return { ok: true, intent } satisfies ActionData;
          [next[a], next[b]] = [next[b], next[a]];
          body = { options: next };
        } else if (intent === "label-add") {
          const existing = await currentLabels();
          const rawLabel = String(form.get("label") ?? "");
          const label = rawLabel.trim();
          if (!label || label.length > 24 || /[\r\n]/.test(rawLabel)) {
            return data({ error: "a label is one line of 1 to 24 characters", intent } satisfies ActionData, 400);
          }
          if (existing.some((o) => o.toLowerCase() === label.toLowerCase())) {
            return data({ error: `"${label}" is already a label`, intent } satisfies ActionData, 400);
          }
          const next = [...existing, label];
          if (next.length > 12) {
            return data({ error: `${fieldName(s("key"))} can have 12 labels`, intent } satisfies ActionData, 400);
          }
          body = { options: next };
        } else {
          // The labels to keep, in order: the one left out is removed (and cleared on its items).
          body = { options: String(form.get("keep") ?? "").split("\n").map((x) => x.trim()).filter(Boolean) };
        }
        await api(request, `/lists/${id}/fields/${encodeURIComponent(s("key"))}`, { method: "PATCH", body });
        return { ok: true, intent } satisfies ActionData;
      }
      case "group-by": {
        // SPEC 30.16 phase 3: one grouping field a list; "" is by status (the current one stops grouping).
        const pick = s("group_by");
        const current = s("current");
        if (pick) await api(request, `/lists/${id}/fields/${encodeURIComponent(pick)}`, { method: "PATCH", body: { groups: true } });
        else if (current) await api(request, `/lists/${id}/fields/${encodeURIComponent(current)}`, { method: "PATCH", body: { groups: false } });
        return { ok: true, intent } satisfies ActionData;
      }
      case "field-restore":
        await api(request, `/lists/${id}/fields/${encodeURIComponent(s("key"))}/restore`, { method: "POST" });
        return { ok: true, intent } satisfies ActionData;
      case "reactions": {
        // SPEC 28.2: off (null), a preset ("Keep|Test|Skip"), or the owner's own 2 to 5 labels; the server checks them.
        const pick = s("preset");
        const labels =
          pick === "off" ? null : pick === "own" ? form.getAll("label").map((v) => String(v).trim()).filter(Boolean) : pick.split("|").map((v) => v.trim()).filter(Boolean);
        await api(request, `/lists/${id}`, { method: "PATCH", body: { reactions: labels } });
        return { ok: true, intent } satisfies ActionData;
      }
      case "member-role": {
        // SPEC 31.3, 31.4: make an owner, step down, or (the first owner) make another owner a member.
        const role = s("role") === "owner" ? "owner" : "member";
        await api(request, `/lists/${id}/members/${encodeURIComponent(s("member_id"))}`, { method: "PATCH", body: { role } });
        return { ok: true, intent } satisfies ActionData;
      }
      case "invite": {
        let devInvite: string | undefined;
        // A local API server echoes the invite token. Only surfaced in development builds.
        const onHeaders = (h: Headers) => {
          if (import.meta.env.DEV) devInvite = h.get("x-dev-invite-token") ?? undefined;
        };
        // SPEC 31.3: "as an owner" (only offered while owners are visible to this person).
        const body = { email: s("email"), ...(s("note") ? { note: s("note") } : {}), ...(s("as_owner") ? { role: "owner" } : {}) };
        const res = await apiOptional<ShareListResult>(request, `/lists/${id}/invites`, { method: "POST", body, onHeaders });
        // Older API builds only have POST /members (always sends).
        if (!res) await api(request, `/lists/${id}/members`, { method: "POST", body: { email: s("email") }, onHeaders });
        return { ok: true, intent, devInvite, sent: res ? res.sent : true } satisfies ActionData;
      }
      case "handover": {
        // SPEC 13.6: a claim link for the person who should own the list. Shown once, in the page and the clipboard.
        const handover = await api<HandoverResult>(request, `/lists/${id}/handover`, { method: "POST" });
        return data({ ok: true, intent, handover } satisfies ActionData, { headers: { "Cache-Control": "no-store" } });
      }
      case "revoke-member":
        await api(request, `/lists/${id}/members/${encodeURIComponent(s("member_id"))}`, { method: "DELETE" });
        return { ok: true, intent } satisfies ActionData;
      case "create-key": {
        // From the Share step: a typed name (Other) wins over a chip.
        const res = await api<{ agent: AgentInfo; key: string }>(request, `/lists/${id}/keys`, { method: "POST", body: { agent_name: s("agent_name_other") || s("agent_name") } });
        return data({ ok: true, intent, key: res.key, agent: res.agent } satisfies ActionData, { headers: { "Cache-Control": "no-store" } });
      }
      case "revoke-agent":
        // scope=list removes this list from the agent; otherwise the agent is revoked everywhere.
        await api(request, `/agents/${encodeURIComponent(s("agent_id"))}`, {
          method: "DELETE",
          query: s("scope") === "list" ? { list_id: params.id } : undefined,
        });
        return { ok: true, intent } satisfies ActionData;
      case "leave": {
        // SPEC 33: leave the list; back to /app with one line saying so (a cookie, not the URL: titles can be private).
        const list = await api<ListDetail>(request, `/lists/${id}`);
        const res = await api<LeaveResult>(request, `/lists/${id}/leave`, { method: "POST" });
        const names = res.agents_disconnected.map((a) => a.name);
        const agents = names.length ? ` ${joinNames(names)} ${names.length === 1 ? "was" : "were"} disconnected from it.` : "";
        return redirect("/app", { headers: { "Set-Cookie": flashCookie(request, `You left “${list.title}”.${agents}`) } });
      }
      case "unmark-spam-item":
        await unmarkItemSpam(request, s("item_id"));
        return { ok: true, intent } satisfies ActionData;
      case "unmark-spam-entry":
        await unmarkEntrySpam(request, s("entry_id"));
        return { ok: true, intent } satisfies ActionData;
      case "unmark-spam-comment":
        await unmarkCommentSpam(request, s("comment_id"));
        return { ok: true, intent } satisfies ActionData;
      case "save-template": {
        const name = s("name");
        if (!name) return data({ error: "Give the template a name", intent } satisfies ActionData, 400);
        const savedTemplate = await api<MiniappBlueprint>(request, `/lists/${id}/template`, {
          method: "POST",
          body: {
            name,
            tagline: s("tagline") || undefined,
            visibility: s("visibility") === "public" ? "public" : "private",
            include_routines: form.get("include_routines") === "on",
            include_seed_items: form.get("include_seed_items") === "on",
          },
        });
        return { ok: true, intent, savedTemplate } satisfies ActionData;
      }
      case "notion-export": {
        const parentPageId = s("parent_page_id");
        if (!parentPageId) return data({ error: "Choose a Notion parent page.", intent } satisfies ActionData, 400);
        const rawDir = s("sync_direction");
        const syncDirection: NotionSyncDirection =
          rawDir === "pull" || rawDir === "two_way" ? rawDir : "push";
        const createSync = form.get("create_sync_routine") === "on";
        const notionExport = await exportListToNotion(request, id, {
          parent_page_id: parentPageId,
          ...(s("title") ? { title: s("title") } : {}),
          include_archived: form.get("include_archived") === "on",
          ...(createSync
            ? {
                create_sync_routine: true,
                sync_direction: syncDirection,
                write_findings_to_body: form.get("write_findings_to_body") === "on",
              }
            : {}),
        });
        return { ok: true, intent, notionExport } satisfies ActionData;
      }
      case "delete-list": {
        const list = await api<ListDetail>(request, `/lists/${id}`);
        if (s("confirm") !== "yes") return data({ error: "Confirm to delete.", intent } satisfies ActionData, 400);
        await api(request, `/lists/${id}`, { method: "DELETE" });
        // "Deleted '…'" on /app, once (a cookie, not the URL: titles can be private).
        return redirect("/app", { headers: { "Set-Cookie": flashCookie(request, `Deleted “${list.title}”.`) } });
      }
      default:
        return data({ error: "Unknown action" } satisfies ActionData, 400);
    }
  } catch (err) {
    // The key limit is the server's own sentence ("You have too many active agents; revoke some first").
    if (err instanceof ApiError && err.code === "rate_limited" && intent === "create-key") return data({ error: err.message, intent } satisfies ActionData, 429);
    return data({ ...formError(err), intent } satisfies ActionData, 400);
  }
}

const sectionStickers: Partial<Record<string, StickerName>> = {
  "details-h": "task-lists",
  "sharing-h": "share-invite",
  "keys-h": "agent-keys",
  "theme-h": "layouts-themes",
  "fields-h": "custom-fields",
  "reactions-h": "reactions",
  routines: "routines",
  "notion-export-h": "send-changes",
  "save-template-h": "templates",
  "danger-h": "claim-handover",
  "format-h": "layouts-themes",
};

/**
 * One settings section: a collapsed row on a phone (title and what it holds, in a few words), open on desktop. It opens
 * when its own form was just used, when the address points at it, or (desktop) from the start.
 */
function Section({ id, title, desc, open = false, defaultClosed = false, children }: { id: string; title: string; desc?: React.ReactNode; open?: boolean; defaultClosed?: boolean; children: React.ReactNode }) {
  const [isOpen, setOpen] = useState(open);
  useEffect(() => {
    if (open) setOpen(true);
  }, [open]);
  useEffect(() => {
    // Desktop: open from the start unless opt-in collapsed. Any width: open when the address points into this section.
    if (!defaultClosed && window.matchMedia("(min-width: 640px)").matches) setOpen(true);
    const openIfTarget = () => {
      const target = window.location.hash ? document.getElementById(decodeURIComponent(window.location.hash.slice(1))) : null;
      if (target && target.closest(`[data-section="${id}"]`)) {
        setOpen(true);
        requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
      }
    };
    openIfTarget();
    window.addEventListener("hashchange", openIfTarget);
    return () => window.removeEventListener("hashchange", openIfTarget);
  }, [id, defaultClosed]);
  return (
    <details className="settings-section card group" open={isOpen} onToggle={(e) => setOpen(e.currentTarget.open)} data-section={id}>
      <summary className="flex items-center gap-3 p-5 sm:p-6">
        {sectionStickers[id] && <Sticker name={sectionStickers[id]} size={34} />}
        <span className="min-w-0 flex-1">
          <h2 id={id} className="text-xl font-semibold">
            {title}
          </h2>
          {desc && <span className="mt-0.5 block text-[0.9rem] text-ink-3">{desc}</span>}
        </span>
        <span aria-hidden="true" className="text-ink-3 transition group-open:rotate-90">
          ›
        </span>
      </summary>
      <div className="grid gap-4 px-5 pb-5 sm:px-6 sm:pb-6">{children}</div>
    </details>
  );
}

export default function Settings({ loaderData }: Route.ComponentProps) {
  const currency = useCurrency();
  const { list, role, members, agents, invitedBy } = loaderData;
  const isOwner = role === "owner";
  // SPEC 31: more than one owner, while the API marks the first owner (owners.visible).
  const ownersOn = members.some((m) => m.first_owner);
  const owners = members.filter((m) => m.role === "owner" && m.status === "active");
  const { user, origin: rootOrigin, mcpUrl: mcpUrlRoot } = useRootData();
  const me = members.find((m) => m.status === "active" && !!m.handle && m.handle === user?.handle);
  const iAmFirst = !!me?.first_owner;
  // What each may see (the loader asks the API: the owner gets every agent on the list, a member their own): theirs first.
  const listAgents = [...agents.filter((a) => a.owner_handle === user?.handle), ...agents.filter((a) => a.owner_handle !== user?.handle)];
  const keyNames = agents.filter((a) => a.kind === "key").map((a) => a.name);
  const agentsTotal = Math.max(list.access?.agents ?? 0, listAgents.length);
  const rootMcp = mcpUrlRoot;
  const result = useActionData<typeof action>() as ActionData | undefined;
  const nav = useNavigation();
  const busy = (intent: string) => nav.state === "submitting" && nav.formData?.get("intent") === intent;
  const err = (intent: string) => (result?.intent === intent && result.error ? <p className="form-error" role="alert">{result.error}</p> : null);
  const openFor = (intents: string[]) => !!result?.intent && intents.includes(result.intent);
  const [searchParams] = useSearchParams();
  const browsingLooks = false;
  const canChangeFormat = list.item_count === 0;
  // SPEC 30: shown once the list has a field, or had one removed in the last 30 days.
  const fieldList = loaderData.fieldList;
  const hasFields = !!fieldList && (fieldList.fields.length > 0 || (fieldList.removed?.length ?? 0) > 0);
  const fieldsSection = hasFields ? (
    <Section id="fields-h" title="Fields" desc={fieldList!.fields.length ? fieldList!.fields.map((f) => fieldName(f.key)).join(", ") : "None now"} open={openFor(["field-remove", "field-restore", "field-rename", "field-move", "label-rename", "label-remove", "label-move", "label-add", "group-by"])}>
      <FieldsControl
        list={fieldList!}
        me={user?.handle ?? null}
        groupBy={list.group_by ?? null}
        canGroup
        groupNoun={loaderData.currentTemplate === "board" ? "board" : loaderData.currentTemplate === "sections" ? "sections" : null}
      />
      {err("field-remove")}
      {err("field-restore")}
      {err("label-move")}
      {err("label-add")}
    </Section>
  ) : null;
  const currentView = loaderData.looks?.views[loaderData.currentTheme];
  const currentLookName = currentView?.name ?? "";
  // Closed, the row says which look the list has, as its siblings say what they hold: the look's swatch (its layout,
  // in its colours) and its name. (A miniature of the page at this size was a smudge, and made this row half as tall
  // again as the rest.)
  const lookDesc = currentView ? (
    <span className="flex items-center gap-2">
      <LookGlyph view={currentView} className="look-glyph-sm" />
      <span>{currentLookName}</span>
    </span>
  ) : null;

  return (
    <div className="wrap grid max-w-3xl grid-cols-1 gap-6 py-8">
      <div>
        <Link to={`/l/${list.id}`} className="link tap-44 inline-block text-[0.88rem] text-ink-3">
          ← Back to the list
        </Link>
        <p className="eyebrow mt-4">List settings</p>
        <StickerHeading sticker="agent-preferences" className="mt-1 text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[2rem]">{list.title}</StickerHeading>
        {(visibilityOf(list) === "private" || !isOwner) && (
          <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-[0.88rem] text-ink-3">
            {visibilityOf(list) === "private" && <PrivateBadge bare />}
            {visibilityOf(list) === "private" && !isOwner && <span aria-hidden="true">·</span>}
            {!isOwner && <span>You're a member</span>}
          </p>
        )}
      </div>

      {/* The page's own menu (desktop): sections in the order people use them. */}
      <nav aria-label="Settings sections" className="hidden flex-wrap gap-x-5 gap-y-1 text-[0.9rem] sm:flex">
        {isOwner && <a href="#details-h" className="link">Details</a>}
        <a href="#sharing-h" className="link">Sharing</a>
        <a href="#keys-h" className="link">Agents</a>
        {loaderData.routines && <a href="#routines" className="link">Routines</a>}
        {loaderData.notionStatus && <a href="#notion-export-h" className="link">Notion</a>}
        {isOwner && <a href="#theme-h" className="link">Layout and theme</a>}
        {isOwner && <a href="#reactions-h" className="link">Reactions</a>}
        {hasFields && <a href="#fields-h" className="link">Fields</a>}
        {isOwner && canChangeFormat && <a href="#format-h" className="link">Format</a>}
        {loaderData.canSaveTemplate && <a href="#save-template-h" className="link">Save as template</a>}
        {isOwner && <a href="#danger-h" className="link">Give away or delete</a>}
      </nav>

      {isOwner && (
        <Section id="details-h" title="Details" desc="Note for agents" open={openFor(["rename", "note"])}>
        {/* The title and description are changed on the list itself (owner, 29 Nov 2026: this form was superfluous to the
            edit in place). Without JavaScript the list can't do that, so the form is still here for them alone. */}
        <noscript>
        <Form method="post" className="grid gap-3">
            <input type="hidden" name="intent" value="rename" />
            <label className="field">
              <span className="label">Title</span>
              <input name="title" required maxLength={140} defaultValue={list.title} className="input" />
            </label>
            <label className="field">
              <span className="label">Description</span>
              <textarea name="description" maxLength={500} defaultValue={list.description} className="textarea" />
            </label>
            <div aria-live="polite">
              {err("rename")}
              {result?.intent === "rename" && result.ok && <p className="form-ok">Saved.</p>}
            </div>
            <button className="btn w-fit" disabled={busy("rename")}>
              {busy("rename") ? "Saving…" : "Save"}
            </button>
          </Form>
        </noscript>
          <div className="settings-note">
        <Form method="post" className="grid gap-3">
          <input type="hidden" name="intent" value="note" />
          <label className="field">
            <span className="label">Note for agents</span>
            <textarea name="note" maxLength={600} defaultValue={list.note ?? ""} className="textarea min-h-20" placeholder={moneyPlaceholder("Gifts for Dad, about {50} each, ship to Denver", currency)} />
            <span className="hint">Writers and their agents see it. Never public.</span>
          </label>
          <div aria-live="polite">
            {err("note")}
            {result?.intent === "note" && result.ok && <p className="form-ok">Saved.</p>}
          </div>
          <button className="btn w-fit" disabled={busy("note")}>
            {busy("note") ? "Saving…" : "Save"}
          </button>
        </Form>
          </div>
        </Section>
      )}

      <Section id="sharing-h" title="Sharing" desc={accessLine(list.access) ?? "Who can see it, and people"} open={openFor(["visibility", "outside", "invite", "revoke-member"])}>
        {isOwner && (
          <>
            <VisibilityControl visibility={visibilityOf(list)} />
            {visibilityOf(list) === "public" && (
              <div className="grid gap-2 border-t border-line pt-4">
                <p className="label">Outside suggestions</p>
                <p className="hint">Hidden from visitors until a writer promotes one.</p>
                <OutsideToggle allow={list.allow_outside_suggestions} />
              </div>
            )}
          </>
        )}
        <ul className="grid gap-2">
          {members.map((m) => (
            // The same row as an agent's (AccessRow): people and agents read as two kinds of the same thing.
            <AccessRow
              key={m.id}
              mark={<PersonMark />}
              // The owner sees a person by the email they invited, not only a generated handle (review I1); the API gives
              // invited_email to the owner alone.
              name={m.handle && m.handle === user?.handle ? "You" : m.invited_email ? <Email value={m.invited_email} /> : (m.handle ?? "Invited")}
              meta={
                <>
                  {/* SPEC 21.5: an agent's invitation goes out at once; the owner sees which agent sent it, and can cancel it. */}
                  {m.role === "owner" && m.status === "active"
                    ? m.first_owner && owners.length > 1
                      ? "First owner"
                      : "Owner"
                    : m.status === "invited" && m.role === "owner"
                      ? "Invited to own it · pending"
                      : m.status === "invited"
                      ? invitedBy[m.id]?.kind === "agent"
                        ? `${(invitedBy[m.id] as Extract<ActorRef, { kind: "agent" }>).name} invited them · pending`
                        : "Invite sent"
                      : "Member"}
                  {m.invited_email && m.handle && m.handle !== user?.handle ? ` · ${m.handle}` : ""} · <Time ts={m.created_at} />
                </>
              }
              action={<MemberActions m={m} me={me} isOwner={isOwner} ownersOn={ownersOn} iAmFirst={iAmFirst} owners={owners.length} />}
            />
          ))}
        </ul>
        {err("revoke-member")}
        {err("member-role")}
        {isOwner && (
          // With owners, the choice is part of what's sent: email, "Invite as an owner", then the button (one column).
          <Form method="post" className={`grid gap-2 ${ownersOn ? "" : "sm:grid-cols-[1fr_auto] sm:items-end"}`} key={result?.intent === "invite" && result.ok ? "sent" : "form"}>
            <input type="hidden" name="intent" value="invite" />
            <label className="field">
              <span className="label">Invite by email</span>
              <input name="email" type="email" required autoComplete="off" className="input" />
            </label>
            {/* SPEC 31.3: an owner can invite someone to own the list with them. */}
            {ownersOn && (
              <label className="flex min-h-11 items-start gap-3 py-2 text-[0.9rem]">
                <input type="checkbox" name="as_owner" value="1" className="mt-0.5 size-5 shrink-0 accent-[var(--want)]" />
                <span>
                  Invite as an owner <span className="text-ink-3">(they can change settings and invite people too)</span>
                </span>
              </label>
            )}
            <button className={`btn ${ownersOn ? "w-full sm:w-fit" : ""}`} disabled={busy("invite")}>
              {busy("invite") ? "Sending…" : "Send invite"}
            </button>
            <div className={ownersOn ? "" : "sm:col-span-2"} aria-live="polite">
              {err("invite")}
              {result?.intent === "invite" && result.ok && (
                <p className="form-ok">
                  {result.sent === false ? "Already invited today. We didn't send another email." : "Invite sent."}
                  {result.devInvite && (
                    <>
                      {" "}Local dev: <Link to={`/invite/${result.devInvite}`} className="link">/invite/{result.devInvite}</Link>
                    </>
                  )}
                </p>
              )}
            </div>
          </Form>
        )}
      </Section>

      <Section id="keys-h" title="Agents" desc={agentsLine(agentsTotal, isOwner ? null : listAgents.length)} open={openFor(["create-key", "revoke-agent"])}>
        {/* Who is on the list first (the step below them); with nobody yet, the step is the obvious next thing. */}
        {listAgents.length > 0 ? (
          <ul className="grid gap-2">
            {listAgents.map((a) => (
              <AgentRow key={a.id} agent={a} own={a.owner_handle === user?.handle} />
            ))}
          </ul>
        ) : (
          <p className="text-ink-2">Pick your agent, then paste the prompt into it.</p>
        )}
        {/* A member sees only their own agents (the API's rule): say the rest exist, once. */}
        {!isOwner && agentsTotal > listAgents.length && (
          <p className="text-[0.85rem] text-ink-3">
            {agentsTotal - listAgents.length === 1 ? "The other agent belongs to someone else on the list." : `The other ${agentsTotal - listAgents.length} belong to other people on the list.`}
          </p>
        )}
        {err("revoke-agent")}
        {result?.intent === "create-key" && result.key && result.agent ? (
          // Without JavaScript the step posts here: the same done state.
          <KeyDone who={result.agent.name} keyText={result.key} prompt={fillPrompt(AGENT_PROMPT_WITH_KEY, { mcpUrl: rootMcp, listUrl: list.url, key: result.key })} listId={list.id} copied={false} />
        ) : (
          // One element either way, so making the first agent doesn't remount the step (its done state stays put):
          // with agents it is "Add another agent", folded; with none it is open and its summary hidden.
          <>
            {/* SPEC 27.10 item 5: once there is an agent, the next one gets its own key, so posts say who did what. */}
            {listAgents.length > 0 && <p className="text-[0.9rem] text-ink-2">Working with several agents? Make a key for each, so the list shows who did what.</p>}
            <AddAgent open={listAgents.length === 0} hideSummary={listAgents.length === 0}>
              <ShareWithAgent listId={list.id} listUrl={list.url} existing={keyNames} />
            </AddAgent>
          </>
        )}
        {result?.intent === "create-key" && !result.key && err("create-key")}
        {/* Not in the summary: a link inside the row that opens the section would be a control inside a control. */}
        <Link to={`/connect?list=${list.id}`} className="link -my-2.5 inline-flex min-h-11 w-fit items-center text-[0.85rem] text-ink-3">
          How agents connect
        </Link>
      </Section>

      {loaderData.routines && (
        <RoutinesSection
          listId={list.id}
          format={formatOf(list)}
          {...loaderData.routines}
          fields={list.fields ?? fieldList?.fields ?? []}
          myAgents={listAgents
            .filter(
              (a) =>
                a.owner_handle === user?.handle &&
                (loaderData.routines!.sw.stateful === true || !loaderData.routines!.list.some((r) => r.kind === "agent_check" && r.settings.agent_id === a.id)),
            )
            .map((a) => ({ id: a.id, name: a.name, kind: a.kind, provider: a.provider, model: a.model }))}
          agentsUsed={listAgents.some((a) => a.owner_handle === user?.handle)}
          listPrivate={list.visibility === "private"}
          preset={{ kind: (searchParams.get("new") as RoutineKind | null) ?? null, item: searchParams.get("item"), open: !!searchParams.get("new") }}
          open={!!result?.intent?.startsWith("routine-") || !!result?.intent?.startsWith("recipient-") || !!searchParams.get("new")}
        />
      )}

      {loaderData.notionStatus && (
        <Section
          id="notion-export-h"
          title="Export to Notion"
          desc="Create a Notion database from this list"
          open={openFor(["notion-export"])}
          defaultClosed
        >
          <NotionExportControl
            defaultTitle={list.title}
            notionStatus={loaderData.notionStatus}
            notionSources={loaderData.notionSources}
            notionSyncVisible={loaderData.notionSyncVisible}
            result={result?.intent === "notion-export" ? result : undefined}
            busy={busy("notion-export")}
          />
        </Section>
      )}

      {!isOwner && fieldsSection}

      {isOwner && (
        <>
          <Section id="theme-h" title="Layout and theme" desc={lookDesc} open={openFor(["theme"]) || browsingLooks}>
            <ThemePicker
              looks={loaderData.looks!}
              sample={loaderData.sample!}
              current={loaderData.currentTheme}
              currentTemplate={loaderData.currentTemplate}
              currentOccasion={loaderData.currentOccasion}
              preservedLayout={loaderData.preservedLayout}
              format={formatOf(list)}
              listId={list.id}
            />
          </Section>

          {/* SPEC 28.6: reactions, the owner's, under the look. */}
          <Section id="reactions-h" title="Reactions" desc={list.reactions?.length ? list.reactions.join(", ") : "Off: one tap to say what you think of each thing"} open={openFor(["reactions"])}>
            <ReactionsControl current={list.reactions ?? null} format={formatOf(list)} />
            {err("reactions")}
          </Section>

          {fieldsSection}

          {/* The format can only change while the list is empty: hidden afterwards, not explained. */}
          {canChangeFormat && (
            <Section id="format-h" title="Format" desc="Shopping, tasks or research" open={openFor(["format"])}>
            <FormatControl list={list} />
            </Section>
          )}

          {/* Owner-only, dark-gated: save this list's structure as a reusable template. */}
          {loaderData.canSaveTemplate && (
            <Section
              id="save-template-h"
              title="Save as template"
              desc="Reuse this list's layout, fields, and routines"
              open={openFor(["save-template"])}
              defaultClosed
            >
              <SaveTemplateControl
                defaultName={list.title}
                origin={loaderData.origin}
                result={result?.intent === "save-template" ? result : undefined}
                busy={busy("save-template")}
              />
            </Section>
          )}

          {/* Owner-only, collapsed by default: hidden spam items, entries, and comments with "Not spam" restore. */}
          {loaderData.spam && (
            <Section
              id="spam-h"
              title="Hidden spam"
              desc={spamCountLine(loaderData.spam)}
              open={openFor(["unmark-spam-item", "unmark-spam-entry", "unmark-spam-comment"])}
              defaultClosed
            >
              <HiddenSpamList spam={loaderData.spam} />
              {err("unmark-spam-item")}
              {err("unmark-spam-entry")}
              {err("unmark-spam-comment")}
            </Section>
          )}

          {/* The rare, final things together: giving the list away, and deleting it (review I2: hand-over sat with everyday sharing). */}
          <Section id="danger-h" title="Give away or delete" desc="Hand this list to someone, or delete it" open={openFor(["delete-list", "handover"])}>
            {ownersOn && !iAmFirst ? (
              // SPEC 31.2: deleting and handing over are the first owner's; the others step down instead.
              <p className="text-[0.95rem] text-ink-2">
                Only the list's first owner can hand it over or delete it. You can step down instead, under{" "}
                <a href="#sharing-h" className="link">
                  Sharing
                </a>
                .
              </p>
            ) : (
            <>
            <Handover result={result} busy={busy("handover")} />
            <div className="grid gap-2 border-t border-line pt-4">
            <p className="label">Delete this list</p>
            <p className="text-[0.9rem] text-ink-2">Deletes every item, product, price and comment, and disconnects its agents. This can't be undone.</p>
            {/* Two steps, no typing: "Delete list…", then the confirm that names what goes. Works without JavaScript. */}
            <details className="group">
              <summary className="textlink-btn inline-flex min-h-11 w-fit items-center text-[0.95rem] text-danger">Delete list…</summary>
              <Form method="post" className="mt-3 grid gap-2">
                <input type="hidden" name="intent" value="delete-list" />
                <input type="hidden" name="confirm" value="yes" />
                <p className="text-[0.9rem]">
                  Delete “{list.title}” and its {list.item_count} {list.item_count === 1 ? formatInfo(list).item : formatInfo(list).items}?
                </p>
                <button className="btn btn-danger w-fit" disabled={busy("delete-list")}>
                  {busy("delete-list") ? "Deleting…" : "Yes, delete it"}
                </button>
                {err("delete-list")}
              </Form>
            </details>
            </div>
                      </>
            )}
          </Section>
        </>
      )}

      {/* SPEC 33 (owner, 29 Nov 2026: "a user can't leave a list. we should allow for that in settings in RED section"):
          anyone on the list but its only owner. Two steps, the second naming what goes; works without JavaScript. */}
      {loaderData.leave?.can_leave && <LeaveSection title={list.title} preview={loaderData.leave} />}
    </div>
  );
}

function OutsideToggle({ allow }: { allow: boolean }) {
  const fetcher = useFetcher<ActionData>();
  const optimistic = fetcher.formData ? fetcher.formData.get("allow") === "true" : allow;
  return (
    <fetcher.Form method="post" className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="intent" value="outside" />
      <input type="hidden" name="allow" value={String(!optimistic)} />
      <button
        role="switch"
        aria-checked={optimistic}
        aria-label="Accept suggestions from outside agents"
        className={`tap-44 relative h-8 w-14 shrink-0 rounded-full border-2 transition ${optimistic ? "border-ink bg-ink" : "border-line-strong bg-sunk"}`}
      >
        <span className={`absolute top-0.5 h-6 w-6 rounded-full transition-all ${optimistic ? "left-[1.6rem] bg-paper" : "left-0.5 bg-ink-3"}`} />
      </button>
      <span className="font-semibold">{optimistic ? "Accepting outside suggestions" : "Outside suggestions are off"}</span>
      {fetcher.data?.error && <p className="form-error w-full">{fetcher.data.error}</p>}
    </fetcher.Form>
  );
}

/** The step's holder in settings › Agents: open while it was opened (or while the list had no agent), whatever the
 *  page's data does after a key is made. */
function AddAgent({ open, hideSummary, children }: { open: boolean; hideSummary: boolean; children: React.ReactNode }) {
  const [isOpen, setOpen] = useState(open);
  const [summaryHidden] = useState(hideSummary);
  return (
    <details className="add-agent" open={isOpen} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className={`add-link text-[0.95rem] ${summaryHidden ? "hidden" : ""}`}>
        <span aria-hidden="true">+ </span>Add another agent
      </summary>
      <div className={summaryHidden ? "" : "mt-2"}>{children}</div>
    </details>
  );
}

/** "2 agents can work on this list" / "No agent yet": the section's summary, from the list's access counts. */
function agentsLine(n: number, yours: number | null): string {
  const all = n === 0 ? "No agent yet" : n === 1 ? "1 agent can work on this list" : `${n} agents can work on this list`;
  return yours === null || n === 0 ? all : `${all} (${yours} yours)`;
}

/**
 * One agent on the list, shaped like a person's row: its mark, its name, how it is connected and when it last did
 * something, and Remove (two steps). The owner can remove anyone's agent from the list; a member only their own (the
 * API's rule), and the list here is already what each may see.
 */
function AgentRow({ agent: a, own }: { agent: AgentInfo; own: boolean }) {
  const isApiKey = a.kind === "api_key";
  const how =
    isApiKey
      ? own
        ? "Runs on your API key"
        : "Runs on their API key"
      : a.kind === "oauth"
        ? "Signed in through its app"
        : a.kind === "account"
          ? "Its own account"
          : "With a key";
  // SPEC 22: an agent on "all your lists" keeps the others (and lists made later) when it leaves this one.
  const all = a.scope === "all";
  const listOnly = !own || all || a.list_ids.length > 1;
  return (
    <AccessRow
      mark={<AgentMark name={a.name} />}
      name={a.name}
      meta={
        <>
          {how}
          {isApiKey && own && a.model ? (
            <>
              {" "}
              · <span className="font-mono text-[0.82rem]">{a.model}</span>
            </>
          ) : null}
          {all && !isApiKey && <> · All your lists</>}
          {!own && <> · added by {a.owner_handle}</>} · {a.last_used_at ? <>active <Time ts={a.last_used_at} /></> : "never used yet"}
        </>
      }
      action={
        isApiKey && own ? (
          <Link to="/app/account#agent-keys" className="link inline-flex min-h-11 items-center text-[0.88rem]">
            Manage in Account
          </Link>
        ) : (
          <RemoveInTwoSteps
            who={a.name}
            question={!own ? `Remove ${a.name} (added by ${a.owner_handle}) from this list?` : listOnly ? `Remove ${a.name} from this list? It keeps your other lists.` : `Remove ${a.name}? Its key stops working.`}
            fields={{ intent: "revoke-agent", agent_id: a.id, ...(listOnly ? { scope: "list" } : {}) }}
            // The viewer's own all-lists agent: a second, quieter way to disconnect it everywhere.
            also={own && all ? { label: "Disconnect it from all your lists", fields: { intent: "revoke-agent", agent_id: a.id } } : undefined}
          />
        )
      }
    />
  );
}


type LookGallery = NonNullable<Route.ComponentProps["loaderData"]["looks"]>;

/**
 * The look picker. One large picture of this list in the chosen look (LookFrame, at a size you can read), the layouts
 * as a small grid of named swatches under it (each layout's structure in its own colours, wearing the chosen
 * occasion), the occasion as a menu, and Save: everything in one screen on a phone, so the picture changes under your
 * eyes as you tap. A tap only previews; Save commits, so trying looks never changes what everyone else sees, and
 * "Keep …" goes back. Save shows only while there is something to save. Radios and a select underneath: without
 * JavaScript the picture stays on the list's own look, Save is always there, and choosing and saving still work.
 */
type ThemeMode = "default" | "preset" | "custom" | "occasion";

const SWATCH_NAMES: Record<string, string> = {
  "#0a6fe0": "Blue",
  "#00a6c7": "Cyan",
  "#12a594": "Teal",
  "#2d6a4f": "Forest",
  "#e0a100": "Amber",
  "#c0582b": "Terracotta",
  "#e5383b": "Crimson",
  "#d6336c": "Rose",
  "#7b2cbf": "Violet",
  "#3a3a3c": "Graphite",
};

const PRESET_TILES = PRESETS.map((p) => {
  const d = derive(p.seed);
  return {
    slug: p.slug,
    name: p.name,
    font: p.seed.font ?? "modern",
    light: { paper: d.light.paper, card: d.light.card, want: d.light.want },
    dark: { paper: d.dark.paper, card: d.dark.card, want: d.dark.want },
  };
});

function initialThemeState(dressing: string | null) {
  if (!dressing) return { mode: "default" as ThemeMode, preset: PRESETS[0].slug, occasion: null as string | null, seed: { accent: "#12a594", tint: "soft" as Tint } as Seed };
  if (PRESET_BY_SLUG.has(dressing)) return { mode: "preset" as ThemeMode, preset: dressing, occasion: null as string | null, seed: { accent: "#12a594", tint: "soft" as Tint } as Seed };
  const decoded = decodeSeed(dressing);
  if (decoded) return { mode: "custom" as ThemeMode, preset: PRESETS[0].slug, occasion: null as string | null, seed: decoded };
  return { mode: "occasion" as ThemeMode, preset: PRESETS[0].slug, occasion: dressing, seed: { accent: "#12a594", tint: "soft" as Tint } as Seed };
}

function ThemePicker({
  looks,
  sample,
  current,
  currentTemplate,
  currentOccasion,
  preservedLayout,
  format,
  listId,
}: {
  listId: string;
  looks: LookGallery;
  sample: NonNullable<Route.ComponentProps["loaderData"]["sample"]>;
  current: string;
  currentTemplate: string;
  currentOccasion: string | null;
  preservedLayout: Route.ComponentProps["loaderData"]["preservedLayout"];
  format: ListFormat;
}) {
  const fi = FORMATS[format];
  const fetcher = useFetcher<ActionData>();
  const { origin } = useRootData();
  const init = useMemo(() => initialThemeState(currentOccasion), [currentOccasion]);
  const [template, setTemplate] = useState(currentTemplate);
  const [mode, setMode] = useState<ThemeMode>(init.mode);
  const [presetSlug, setPresetSlug] = useState(init.preset);
  const [occasion, setOccasion] = useState<string | null>(init.occasion);
  const [accent, setAccent] = useState(init.seed.accent);
  const [tint, setTint] = useState<Tint>(init.seed.tint);
  const [card, setCard] = useState<CardStyle | "">(init.seed.card ?? "");
  const [font, setFont] = useState<FontPair | "">(init.seed.font ?? "");
  const [styleOpen, setStyleOpen] = useState(Boolean(init.seed.card || init.seed.font));
  // Before JavaScript runs, Save has to be on the page: it is how the choices are saved without it.
  const [live, setLive] = useState(false);
  useEffect(() => setLive(true), []);

  const customSeed = useMemo<Seed>(
    () => ({ accent, tint, ...(card ? { card } : {}), ...(font ? { font } : {}) }),
    [accent, tint, card, font],
  );
  const derivedCustom = useMemo(() => derive(customSeed), [customSeed]);
  const adj = useMemo(() => accentAdjusted(customSeed, derivedCustom), [customSeed, derivedCustom]);

  const dressing: string | null =
    mode === "default"
      ? null
      : mode === "preset"
        ? presetSlug
        : mode === "custom"
          ? encodeSeed(customSeed)
          : occasion;

  const slug = dressing ? `${template}--${dressing}` : template;
  // The control answers the tap at once; the picture follows as deferred work.
  const shownSlug = useDeferredValue(slug);

  const activePreset = mode === "preset" ? PRESET_BY_SLUG.get(presetSlug) : undefined;
  const derivedPreset = useMemo(() => (activePreset ? derive(activePreset.seed) : undefined), [activePreset]);

  const viewFor = (tplSlug: string, dress: string | null): ThemeView => {
    const full = dress ? `${tplSlug}--${dress}` : tplSlug;
    if (looks.views[full]) return looks.views[full];
    const base = looks.views[tplSlug] ?? looks.templates[0];
    if (!dress) return base;
    const p = PRESET_BY_SLUG.get(dress);
    if (p) return customView(base, p.seed, p.name, full, p.slug === activePreset?.slug ? derivedPreset : undefined);
    const s = decodeSeed(dress);
    if (s) {
      const sameAsCurrentCustom = dress === encodeSeed(customSeed);
      return customView(base, s, "Custom", full, sameAsCurrentCustom ? derivedCustom : undefined);
    }
    return base;
  };

  const [shownTpl, shownDress] = shownSlug.includes("--") ? (shownSlug.split("--", 2) as [string, string]) : [shownSlug, null];
  const shown = viewFor(shownTpl, shownDress);
  const layout = looks.templates.find((t) => t.template === shown.template);
  const saving = fetcher.state !== "idle";
  const changed = slug !== current;
  const saved = fetcher.state === "idle" && fetcher.data?.ok && !changed;

  const keep = () => {
    setTemplate(currentTemplate);
    setMode(init.mode);
    setPresetSlug(init.preset);
    setOccasion(init.occasion);
    setAccent(init.seed.accent);
    setTint(init.seed.tint);
    setCard(init.seed.card ?? "");
    setFont(init.seed.font ?? "");
    setStyleOpen(Boolean(init.seed.card || init.seed.font));
  };

  const styleSummary = [card ? card[0].toUpperCase() + card.slice(1) : null, font ? FONT_PAIRS[font].name : null].filter(Boolean).join(" · ") || "Layout default";

  return (
    <fetcher.Form method="post" className="look-picker grid gap-4">
      <input type="hidden" name="intent" value="theme" />
      {live && <input type="hidden" name="theme" value={slug} />}
      <input type="hidden" name="was_preset" value={init.mode === "preset" ? init.preset : ""} />
      <input type="hidden" name="was_occasion" value={init.mode === "occasion" ? (init.occasion ?? "") : ""} />
      <input type="hidden" name="was_accent" value={init.seed.accent} />
      {/* Every layout's stylesheet is ready before its first tap (each is small, and loaded once). Each once here too:
          the six adopted layouts all bring common.css. */}
      {[...new Set(looks.templates.flatMap((t) => t.stylesheets))].map((href) => (
        <link key={href} rel="stylesheet" href={`${href}?v=${BUILD_ID}`} precedence="theme" />
      ))}
      <figure className="look-stage" data-look={shown.template}>
        <LookFrame view={shown} sample={sample} origin={origin} className="look-stage-pic" items={4} />
        {/* What the picture shows, and, while a look is being tried, that it is not the list's yet. */}
        <figcaption className="look-cap" aria-live="polite">
          <span className="look-name">{shown.name}</span>
          <span className="look-note">{layout?.caption}</span>
          {changed && <span className="look-state">Preview, not saved</span>}
        </figcaption>
        {/* A list with fewer than two things on it is drawn with the sample, and says so. */}
        {sample.list.id !== listId && <p className="hint">Shown on a sample list until yours has two {fi.items}.</p>}
        <noscript>
          <p className="hint">The picture changes when you save.</p>
        </noscript>
      </figure>

      <fieldset className="grid min-w-0 gap-2">
        <legend className="label mb-2">Choose a layout</legend>
        <div className="look-opts" style={{ "--n": looks.templates.length } as React.CSSProperties}>
          {looks.templates.map((t) => (
            <label key={t.slug} className="look-opt">
              <input type="radio" name="template" value={t.template} checked={template === t.template} onChange={() => setTemplate(t.template)} className="sr-only" />
              <LookGlyph view={viewFor(t.template, dressing)} />
              <span>{t.name}</span>
            </label>
          ))}
        </div>
        {preservedLayout && template === preservedLayout.slug && (
          <p className="hint">{preservedLayout.name} is an iOS layout. Keeping it selected preserves it on iOS; web displays it as {preservedLayout.fallbackName}.</p>
        )}
      </fieldset>
      <fieldset className="grid min-w-0 gap-2">
        <legend className="label mb-2">Add a theme</legend>
        <div className="theme-mode-row">
          {(
            [
              ["default", "Default"],
              ["preset", "Presets"],
              ["custom", "Custom"],
              ["occasion", "Occasions"],
            ] as const
          ).map(([v, label]) => (
            <label key={v} className={`swatch-option ${mode === v ? "is-on" : ""}`}>
              <input className="swatch-input" type="radio" name="theme_mode" value={v} checked={mode === v} onChange={() => setMode(v)} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="grid min-w-0 gap-2" hidden={live && mode !== "preset"}>
        <legend className="label mb-1">Color presets</legend>
        <div className="theme-tiles">
          {PRESET_TILES.map((p) => (
            <label
              key={p.slug}
              className="theme-tile"
              data-on={(mode === "preset" && presetSlug === p.slug) || undefined}
              style={
                {
                  "--p": p.light.paper,
                  "--c": p.light.card,
                  "--w": p.light.want,
                  "--dp": p.dark.paper,
                  "--dc": p.dark.card,
                  "--dw": p.dark.want,
                } as React.CSSProperties
              }
            >
              <input
                className="swatch-input"
                type="radio"
                name="preset"
                value={p.slug}
                checked={mode === "preset" && presetSlug === p.slug}
                onChange={() => {
                  setMode("preset");
                  setPresetSlug(p.slug);
                }}
              />
              <span className="theme-tile-pic" aria-hidden="true">
                <span className="theme-tile-card" />
                <span className="theme-tile-dot" />
              </span>
              <span className="theme-tile-name" style={{ fontFamily: `var(--theme-font-${p.font})` }}>
                {p.name}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid min-w-0 gap-4" hidden={live && mode !== "custom"}>
        <fieldset className="grid min-w-0 gap-2">
          <legend className="label mb-1">Color</legend>
          <div className="flex flex-wrap gap-2">
            {SWATCHES.map((c) => (
              <label key={c} className="theme-dot" data-on={(mode === "custom" && accent === c) || undefined} style={{ background: c }}>
                <input
                  className="swatch-input"
                  type="radio"
                  name="accent"
                  value={c}
                  checked={accent === c}
                  aria-label={SWATCH_NAMES[c] ?? c}
                  onChange={() => {
                    setMode("custom");
                    setAccent(c);
                  }}
                />
              </label>
            ))}
            <label className="theme-dot theme-wheel" data-on={(mode === "custom" && !SWATCHES.includes(accent)) || undefined} title="Any color">
              <input
                className="swatch-input"
                type="color"
                name="accent"
                value={accent}
                aria-label="Any color"
                onChange={(e) => {
                  setMode("custom");
                  setAccent(e.target.value.toLowerCase());
                }}
              />
            </label>
          </div>
          {(shown.scheme === "dark" ? adj.dark : adj.light || adj.dark) && (
            <p
              className={[
                "theme-adjusted-note mt-1 items-center gap-2 text-[0.85rem] text-ink-3",
                shown.scheme !== "dark" && adj.light && !adj.dark ? "theme-adjusted-light-only" : "",
                shown.scheme !== "dark" && !adj.light && adj.dark ? "theme-adjusted-dark-only" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <span className="h-4 w-4 shrink-0 rounded-full" style={{ background: accent, boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--ink) 20%, transparent)" }} aria-hidden="true" />
              <span aria-hidden="true">→</span>
              <span
                className="theme-adjusted-dot h-4 w-4 shrink-0 rounded-full"
                style={
                  {
                    "--adj-l": shown.scheme === "dark" ? derivedCustom.dark.want : derivedCustom.light.want,
                    "--adj-d": derivedCustom.dark.want,
                  } as React.CSSProperties
                }
                aria-hidden="true"
              />
              <span>Adjusted so text on it stays readable.</span>
            </p>
          )}
        </fieldset>

        <fieldset className="grid min-w-0 gap-2">
          <legend className="label mb-1">Background</legend>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["none", "Plain"],
                ["soft", "Soft"],
                ["rich", "Rich"],
              ] as const
            ).map(([v, label]) => (
              <label key={v} className={`swatch-option ${tint === v ? "is-on" : ""}`} style={{ paddingLeft: "0.85rem" }}>
                <input
                  className="swatch-input"
                  type="radio"
                  name="tint"
                  value={v}
                  checked={tint === v}
                  onChange={() => {
                    setMode("custom");
                    setTint(v);
                  }}
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <details className="theme-style-fold group" open={styleOpen} onToggle={(e) => setStyleOpen(e.currentTarget.open)}>
          <summary>
            <span>
              Style <span className="ml-1.5 font-normal text-ink-3">{styleSummary}</span>
            </span>
            <span aria-hidden="true" className="text-ink-3 transition group-open:rotate-90">
              ›
            </span>
          </summary>
          <div className="mt-3 grid gap-3">
            <fieldset className="grid min-w-0 gap-2">
              <legend className="label mb-1">Cards</legend>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["", "Default"],
                    ["raised", "Raised"],
                    ["flat", "Flat"],
                    ["outline", "Outline"],
                  ] as const
                ).map(([v, label]) => (
                  <label key={v || "default"} className={`swatch-option ${card === v ? "is-on" : ""}`} style={{ paddingLeft: "0.85rem" }}>
                    <input
                      className="swatch-input"
                      type="radio"
                      name="card"
                      value={v}
                      checked={card === v}
                      onChange={() => {
                        setMode("custom");
                        setCard(v);
                      }}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="grid min-w-0 gap-2">
              <legend className="label mb-1">Type</legend>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["", "Default"],
                    ...Object.entries(FONT_PAIRS).map(([k, f]) => [k, f.name] as [FontPair, string]),
                  ] as Array<[FontPair | "", string]>
                ).map(([v, label]) => (
                  <label
                    key={v || "default"}
                    className={`swatch-option ${font === v ? "is-on" : ""}`}
                    style={{ paddingLeft: "0.85rem", fontFamily: v ? `var(--theme-font-${v})` : undefined }}
                  >
                    <input
                      className="swatch-input"
                      type="radio"
                      name="font"
                      value={v}
                      checked={font === v}
                      onChange={() => {
                        setMode("custom");
                        setFont(v);
                      }}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        </details>
      </div>

      <div hidden={live && mode !== "occasion"}>
        <label className="field">
          <span className="label">Occasion</span>
          <select
            name="occasion"
            className="select"
            value={occasion ?? ""}
            onChange={(e) => {
              const v = e.target.value || null;
              setOccasion(v);
              setMode(v ? "occasion" : "default");
            }}
          >
            <option value="">None</option>
            {looks.occasions.map((o) => (
              <option key={o.slug} value={o.slug}>
                {o.offered ? o.name : `${o.name} (not offered right now)`}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Empty while there is nothing to save or say, and then it takes no room (the live region itself stays). */}
      <div className="contents" aria-live="polite">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 empty:hidden">
          {(!live || changed || saving) && (
            <button className="btn btn-want" disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </button>
          )}
          {changed && !saving && (
            <button type="button" className="textlink-btn inline-flex min-h-11 items-center text-[0.9rem] text-ink-2" onClick={keep}>
              Keep {looks.views[current]?.name ?? "what it has"}
            </button>
          )}
          {saved && <span className="text-[0.9rem] text-deal">Saved.</span>}
          {/* Once saved, the next step is the list itself, not a demo of the look (review I5). */}
          {saved && (
            <Link to={`/l/${listId}`} className="link inline-flex min-h-11 items-center text-[0.9rem] font-medium text-ink">
              View your list
            </Link>
          )}
          {fetcher.data?.error && <span className="form-error">{fetcher.data.error}</span>}
        </div>
      </div>
    </fetcher.Form>
  );
}

/** Who can see the list: two plain choices, the current one marked; going public asks once. Works without JavaScript. */
function VisibilityControl({ visibility }: { visibility: ListVisibility }) {
  const fetcher = useFetcher<ActionData>();
  const pending = fetcher.formData?.get("visibility") as ListVisibility | undefined;
  const v = pending ?? visibility;
  return (
    <fetcher.Form method="post" className="grid gap-3">
      <input type="hidden" name="intent" value="visibility" />
      <div role="group" aria-label="Who can see this list" className="view-switch w-fit">
        {(["private", "public"] as const).map((choice) => (
          <button
            key={choice}
            name="visibility"
            value={choice}
            aria-pressed={v === choice}
            className={`view-tab ${v === choice ? "is-on" : ""}`}
            onClick={(e) => {
              if (choice === v) return e.preventDefault();
              if (choice === "public" && !confirm("Make this list public? Anyone with the link will be able to read it, and search engines can find it.")) e.preventDefault();
            }}
          >
            {choice === "private" ? "Private" : "Public"}
          </button>
        ))}
      </div>
      <p className="text-[0.9rem] text-ink-2">
        {v === "private"
          ? "Only you, people you invite and your agents can see it."
          : "Anyone with the link can read it, and search engines can find it. Only invited people can write."}
      </p>
      {fetcher.data?.error && <p className="form-error">{fetcher.data.error}</p>}
    </fetcher.Form>
  );
}

function FormatControl({ list }: { list: Pick<ListSummary, "format" | "item_count"> }) {
  const fetcher = useFetcher<ActionData>();
  const current = formatOf(list);
  if (list.item_count > 0) {
    return (
      <p className="text-[0.9rem] text-ink-2">
        <strong>{FORMATS[current].label}</strong>. Fixed once a list has items.
      </p>
    );
  }
  return (
    <fetcher.Form method="post" className="grid gap-2">
      <input type="hidden" name="intent" value="format" />
      <p className="text-[0.9rem] text-ink-2">You can change the format until the first item is added.</p>
      {(Object.values(FORMATS) as FormatInfo[]).map((f) => (
        <label key={f.format} className={`grid cursor-pointer grid-cols-[auto_1fr] gap-x-3 rounded-md border p-3 ${current === f.format ? "border-ink-3 bg-sunk" : "border-line"}`}>
          <input type="radio" name="format" value={f.format} defaultChecked={current === f.format} className="mt-1 accent-[var(--ink)]" />
          <span>
            <span className="block font-semibold">{f.label}</span>
            <span className="block text-[0.82rem] text-ink-2">{f.blurb}</span>
          </span>
        </label>
      ))}
      <button className="btn btn-sm w-fit" disabled={fetcher.state !== "idle"}>
        {fetcher.state !== "idle" ? "Saving…" : "Save format"}
      </button>
      {fetcher.data?.error && <p className="form-error">{fetcher.data.error}</p>}
    </fetcher.Form>
  );
}

/** "Hand this list to someone": a claim link that makes them the owner; you stay on as a member. */
function Handover({ result, busy }: { result: ActionData | undefined; busy: boolean }) {
  const made = result?.intent === "handover" && result.ok ? result.handover : undefined;
  return (
    <div className="grid gap-2">
      <p className="label">Hand this list to someone</p>
      <p className="hint">They keep it with their own email and become its owner. You stay on the list and your agents keep working.</p>
      {made ? (
        <div className="grid gap-2">
          <code className="input flex items-center break-all font-mono text-[0.8rem]">{made.claim_url}</code>
          <div className="flex flex-wrap items-center gap-3">
            <CopyButton text={made.claim_url} label="Copy link" className="btn btn-sm" />
            <span className="text-[0.85rem] text-ink-3">
              Works until <Time ts={made.expires_at} />. Making a new link stops this one.
            </span>
          </div>
        </div>
      ) : (
        <Form method="post">
          <input type="hidden" name="intent" value="handover" />
          <button className="btn btn-sm" disabled={busy}>
            {busy ? "Making the link…" : "Make a hand-over link"}
          </button>
        </Form>
      )}
      {result?.intent === "handover" && result.error && <p className="form-error">{result.error}</p>}
    </div>
  );
}


/** Without JavaScript, a change that worked is answered with a redirect back here (prg.server.ts), never re-posted. */
export async function action(args: Route.ActionArgs) {
  const result = await act(args);
  // A look saved without JavaScript lands back on the Look row, which names the look the list now has.
  const intent = !!result && typeof result === "object" && "intent" in result ? String(result.intent) : "";
  const anchor = intent === "theme" ? "theme-h" : intent === "notion-export" ? "notion-export-h" : intent.startsWith("unmark-spam-") ? "spam-h" : null;
  return afterChange(args.request, result, anchor);
}

/**
 * SPEC 20.3: the list's routines, the same cards as the Routines tab (plus "Remove pending suggestions"), and New
 * routine. One kind in this step, searching the web for the list's wants; before it is made, what leaves for Exa.
 */
function RoutinesSection({
  listId,
  format,
  sw,
  list: routines,
  keyOk,
  country,
  timeZone,
  currency,
  occasions,
  wants,
  openWants,
  restockWants,
  myAgents,
  agentsUsed,
  listPrivate,
  urls,
  notionStatus = null,
  notionSources = [],
  skills,
  fields,
  anyDue,
  preset,
  open,
}: {
  listId: string;
  format: ListFormat;
  sw: RoutinesSwitch;
  list: Routine[];
  keyOk: boolean;
  country: string | null;
  timeZone: string | null;
  currency: string | null;
  occasions: Occasion[];
  wants: Array<{ id: string; text: string }>;
  openWants: Array<{ id: string; text: string }>;
  restockWants: Array<{ id: string; text: string }>;
  myAgents: Array<{ id: string; name: string; kind?: AgentInfo["kind"]; provider?: RoutineAgentProvider; model?: string }>;
  agentsUsed: boolean;
  listPrivate: boolean;
  urls: Array<{ id: string; name: string; host: string }>;
  notionStatus?: NotionConnectionStatus | null;
  notionSources?: NotionSourceSummary[];
  skills: Array<{ id: string; title: string; description?: string }>;
  fields: Field[];
  anyDue: boolean;
  preset: { kind: RoutineKind | null; item: string | null; open?: boolean };
  open: boolean;
}) {
  // One of these per list when field filtering isn't available; with field_watch + custom fields,
  // multiple label-filtered routines of these kinds are allowed (up to 5 per kind).
  const canFilterByField = sw.field_watch === true && fields.length > 0;
  const hasTrigger = (r: Routine) => Boolean((r.settings as { field_trigger?: unknown } | undefined)?.field_trigger);
  const multiFilterKinds: RoutineKind[] = ["due_reminders", "exa_search", "new_items", "list_watch"];
  const taken: RoutineKind[] = [];
  if (routines.some((r) => r.kind === "countdown")) taken.push("countdown");
  for (const k of multiFilterKinds) {
    const count = routines.filter((r) => r.kind === k).length;
    if (canFilterByField ? count >= 5 : count > 0) taken.push(k);
  }
  const unfilteredTaken: RoutineKind[] = multiFilterKinds.filter((k) =>
    routines.some((r) => r.kind === k && !hasTrigger(r)),
  );
  for (const k of ["price_drop", "back_in_stock"] as const) {
    if (routines.some((r) => r.kind === k && !r.item_id && !hasTrigger(r))) unfilteredTaken.push(k);
  }
  const agentCheckCount = routines.filter((r) => r.kind === "agent_check").length;
  const desc = routines.length ? `${routines.length} routine${routines.length === 1 ? "" : "s"}` : "Things this list does for you";
  return (
    <Section id="routines" title="Routines" desc={desc} open={open}>
      {routines.map((r) => (
        <RoutineCard key={r.id} routine={r} sw={sw} keyOk={keyOk} inSettings listPrivate={listPrivate} fields={fields} />
      ))}
      <NewRoutine
        listId={listId}
        format={format}
        sw={sw}
        keyOk={keyOk}
        country={country}
        timeZone={timeZone}
        currency={currency}
        wants={wants}
        openWants={openWants}
        restockWants={restockWants}
        occasions={occasions}
        taken={taken}
        unfilteredTaken={unfilteredTaken}
        myAgents={myAgents}
        agentsUsed={agentsUsed}
        agentCheckCount={agentCheckCount}
        skills={skills}
        fields={fields}
        urls={urls}
        notionStatus={notionStatus}
        notionSources={notionSources}
        anyDue={anyDue}
        listPrivate={listPrivate}
        preset={preset}
      />
    </Section>
  );
}

/** SPEC 28.6: the presets offered, the format's own first (a tasks list: "Yes, No, Later"). */
function reactionPresets(format: ListFormat): string[][] {
  const spec = [["Keep", "Test", "Skip"], ["Yes", "Maybe", "No"], ["1", "2", "3", "4", "5"]];
  return format === "tasks" ? [["Yes", "No", "Later"], ...spec] : spec;
}

/**
 * Reactions for this list (SPEC 28.2, 28.6): Off, the presets, or "Your own" (2 to 5 labels, each up to 16 characters).
 * People on the list then tap one on each thing (shopping: each option found; tasks and research: each item). A plain
 * form: it works without JavaScript; the server answers in its own words if a label won't do.
 */
function ReactionsControl({ current, format }: { current: string[] | null; format: ListFormat }) {
  const fetcher = useFetcher<ActionData>();
  const presets = reactionPresets(format);
  const key = (l: string[]) => l.join("|");
  const currentKey = current ? key(current) : "off";
  const isPreset = currentKey === "off" || presets.some((p) => key(p) === currentKey);
  const [pick, setPick] = useState(isPreset ? currentKey : "own");
  // Before JavaScript runs every choice's part shows; with it, the label boxes only once "Your own" is picked.
  const [live, setLive] = useState(false);
  useEffect(() => setLive(true), []);
  const own = !isPreset && current ? current : [];
  const busy = fetcher.state !== "idle";
  const saved = fetcher.state === "idle" && fetcher.data?.ok;
  const words = format === "shopping" ? "each option an agent finds" : "each thing on the list";
  return (
    <fetcher.Form method="post" className="grid gap-3">
      <input type="hidden" name="intent" value="reactions" />
      <p className="text-[0.92rem] text-ink-2">People on this list tap one on {words}. Agents read them and never set them.</p>
      <fieldset className="grid gap-1.5">
        <legend className="sr-only">Reactions</legend>
        <label className="check">
          <input type="radio" name="preset" value="off" checked={pick === "off"} onChange={() => setPick("off")} />
          <span>Off</span>
        </label>
        {presets.map((p) => (
          <label key={key(p)} className="check">
            <input type="radio" name="preset" value={key(p)} checked={pick === key(p)} onChange={() => setPick(key(p))} />
            <span>{p.length === 5 && p[0] === "1" ? "1 to 5" : p.join(", ")}</span>
          </label>
        ))}
        <label className="check">
          <input type="radio" name="preset" value="own" checked={pick === "own"} onChange={() => setPick("own")} />
          <span>Your own</span>
        </label>
        <div className="grid gap-1.5 pl-7 sm:grid-cols-5" role="group" aria-label="Your own labels, 2 to 5" hidden={live && pick !== "own"}>
          {[0, 1, 2, 3, 4].map((i) => (
            <input key={i} name="label" className="input" maxLength={16} defaultValue={own[i] ?? ""} aria-label={`Label ${i + 1}`} placeholder={i < 2 ? `Label ${i + 1}` : "(optional)"} onFocus={() => setPick("own")} />
          ))}
        </div>
      </fieldset>
      <div className="flex items-center gap-3">
        <button className="btn btn-sm w-fit" disabled={busy}>
          {busy ? "Saving…" : "Save"}
        </button>
        <span aria-live="polite" className="text-[0.85rem] text-deal">
          {saved ? "Saved." : ""}
        </span>
      </div>
      {/* The server's own words when a label won't do (with JavaScript; without it the section shows the page's). */}
      {fetcher.data?.error && (
        <p className="form-error" role="alert">
          {fetcher.data.error}
        </p>
      )}
    </fetcher.Form>
  );
}

const KIND_NAME: Record<FieldDetail["type"], string> = { number: "Number", date: "Date", choice: "Labels", link: "Link", text: "Text" };

/**
 * A name to change in place. With JavaScript, "Rename" shows only once the name is edited (Enter saves too), so a
 * column of labels isn't a column of buttons; without it, the button is always there.
 */
function RenameInput({ name, value, label, visibleLabel = false, busy }: { name: string; value: string; label: string; visibleLabel?: boolean; busy: boolean }) {
  const hydrated = useHydrated();
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const dirty = text.trim() !== value;
  const input = (
    <input name={name} value={text} onChange={(e) => setText(e.target.value)} maxLength={24} required className="input min-w-0 flex-1" autoComplete="off" {...(visibleLabel ? {} : { "aria-label": label })} />
  );
  return (
    <>
      {visibleLabel ? (
        <label className="grid min-w-0 flex-1 gap-1 text-[0.85rem] font-semibold text-ink-2">
          {label}
          {input}
        </label>
      ) : (
        input
      )}
      {(!hydrated || dirty) && (
        <button className="btn btn-quiet btn-sm" disabled={busy}>
          Rename
        </button>
      )}
    </>
  );
}

/** One small form that posts with a fetcher and says what went wrong beside itself. */
function FieldPost({ fields, children, className = "", saved = false }: { fields: Record<string, string>; children: (busy: boolean) => React.ReactNode; className?: string; saved?: boolean }) {
  const fetcher = useFetcher<{ ok?: boolean; error?: string }>();
  return (
    <fetcher.Form method="post" className={className}>
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {children(fetcher.state !== "idle")}
      {saved && fetcher.state === "idle" && fetcher.data?.ok && <p className="form-ok">Saved.</p>}
      {fetcher.data?.error && (
        <span className="form-error w-full" role="alert">
          {fetcher.data.error}
        </span>
      )}
    </fetcher.Form>
  );
}

/** Add a new label to a choice field; clears the input once the field's labels update. */
function AddLabelForm({ fieldKey, fieldLabel, existing }: { fieldKey: string; fieldLabel: string; existing: string[] }) {
  const [text, setText] = useState("");
  const existingKey = existing.join("\n");
  useEffect(() => setText(""), [existingKey]);
  return (
    <FieldPost fields={{ intent: "label-add", key: fieldKey }} className="flex flex-wrap items-end gap-2">
      {(busy) => (
        <>
          <label className="grid min-w-[11rem] flex-1 gap-1 text-[0.85rem] font-semibold text-ink-2">
            Add label<span className="sr-only"> to {fieldLabel}</span>
            <input name="label" value={text} onChange={(e) => setText(e.target.value)} maxLength={24} required className="input min-w-0 flex-1" autoComplete="off" />
          </label>
          <button className="btn btn-quiet btn-sm min-h-11" disabled={busy}>
            {busy ? "Adding…" : "Add"}
            <span className="sr-only"> label to {fieldLabel}</span>
          </button>
        </>
      )}
    </FieldPost>
  );
}

/**
 * SPEC 30.6, 30.3 and 30.9: the list's fields. Each says who added it and its kind; Remove says how many items have a
 * value first; a removed field can be brought back for 30 days. Phase 2: "Change" renames it, moves it, and renames or
 * removes its labels (a removed label says how many items lose it first). Phase 3: the owner picks what the Board's
 * columns follow.
 */
function FieldsControl({ list, me, groupBy, canGroup, groupNoun }: { list: FieldList; me: string | null; groupBy: string | null; canGroup: boolean; groupNoun: string | null }) {
  const by = (a: ActorRef) => (a.kind === "agent" ? a.name : a.kind === "user" ? (a.handle === me ? "you" : a.handle) : (a.name ?? "an outside agent"));
  const restore = useFetcher<{ ok?: boolean; error?: string }>();
  const choices = list.fields.filter((f) => f.type === "choice");
  const n = list.fields.length;
  const items = (k: number) => (k === 0 ? "No items have" : k === 1 ? "1 item has" : `${k} items have`);
  return (
    <div className="grid gap-5">
      {canGroup && groupNoun && choices.length > 0 && (
        // SPEC 30.9 phase 3: the Board's columns (the Sections look's sections) follow status or a label field.
        <FieldPost fields={{ intent: "group-by", current: groupBy ?? "" }} className="grid gap-2" saved>
          {(busy) => (
            <>
              <fieldset className="grid gap-2">
                <legend className="text-[0.95rem] font-semibold">Group the {groupNoun} by</legend>
                <div className="flex flex-wrap gap-x-5">
                  {[{ key: "", name: "Status" }, ...choices.map((f) => ({ key: f.key, name: fieldName(f.key) }))].map((o) => (
                    <label key={o.key || "status"} className="inline-flex min-h-11 items-center gap-2">
                      <input type="radio" name="group_by" value={o.key} defaultChecked={(groupBy ?? "") === o.key} />
                      {o.name}
                    </label>
                  ))}
                </div>
              </fieldset>
              <button className="btn btn-quiet btn-sm w-fit" disabled={busy}>
                {busy ? "Saving…" : "Save"}
              </button>
            </>
          )}
        </FieldPost>
      )}
      {list.fields.length > 0 && (
        <ul className="grid gap-1">
          {list.fields.map((f, i) => (
            <li key={f.key} className="access-row field-row">
              <span className="access-mark" aria-hidden="true">
                <span className="field-kind-mark">{f.type === "number" ? "#" : f.type === "date" ? "◷" : f.type === "link" ? "URL" : f.type === "text" ? "T" : "≡"}</span>
              </span>
              <div className="min-w-0 flex-1">
                <p className="access-name font-semibold">{fieldName(f.key)}</p>
                <p className="text-[0.8rem] text-ink-3">
                  Added by {by(f.created_by)} · {KIND_NAME[f.type]}
                  {f.type === "choice" && f.options.length ? `: ${f.options.join(", ")}` : ""}
                </p>
              </div>
              <RemoveInTwoSteps
                who={fieldName(f.key)}
                question={`${items(f.items_with_value)} a value. Remove ${fieldName(f.key)}? You can bring it back for 30 days.`}
                fields={{ intent: "field-remove", key: f.key }}
              />
              <details className="field-change w-full">
                <summary className="hit textlink-btn text-[0.85rem]">
                  Change<span className="sr-only"> {fieldName(f.key)}</span>
                </summary>
                <div className="grid gap-4 pt-2">
                  <FieldPost fields={{ intent: "field-rename", key: f.key }} className="flex flex-wrap items-end gap-2">
                    {(busy) => <RenameInput name="rename_to" value={fieldName(f.key)} label="Name" visibleLabel busy={busy} />}
                  </FieldPost>
                  {n > 1 && (
                    <div className="flex flex-wrap gap-x-4">
                      {i > 0 && (
                        <FieldPost fields={{ intent: "field-move", key: f.key, position: String(i) }}>
                          {(busy) => (
                            <button className="hit textlink-btn text-[0.85rem]" disabled={busy}>
                              Move up<span className="sr-only"> {fieldName(f.key)}</span>
                            </button>
                          )}
                        </FieldPost>
                      )}
                      {i < n - 1 && (
                        <FieldPost fields={{ intent: "field-move", key: f.key, position: String(i + 2) }}>
                          {(busy) => (
                            <button className="hit textlink-btn text-[0.85rem]" disabled={busy}>
                              Move down<span className="sr-only"> {fieldName(f.key)}</span>
                            </button>
                          )}
                        </FieldPost>
                      )}
                    </div>
                  )}
                  {f.type === "choice" && (
                    <div className="grid gap-3">
                      <p className="text-[0.85rem] font-semibold text-ink-2">Labels</p>
                      {f.options.length > 0 && (
                        <ul className="grid gap-2">
                          {f.options.map((o, j) => {
                            const k = f.label_counts?.[o];
                            return (
                              <li key={o} className="flex flex-wrap items-center gap-x-4 gap-y-1">
                                <FieldPost fields={{ intent: "label-rename", key: f.key, from: o }} className="flex min-w-0 basis-full items-center gap-2 sm:flex-1 sm:basis-auto">
                                  {(busy) => <RenameInput name="to" value={o} label={`Rename the label ${o}`} busy={busy} />}
                                </FieldPost>
                                {f.options.length > 1 && j > 0 && (
                                  <FieldPost fields={{ intent: "label-move", key: f.key, label: o, dir: "up" }}>
                                    {(busy) => (
                                      <button className="hit textlink-btn inline-flex min-h-11 items-center text-[0.85rem]" disabled={busy}>
                                        Move up<span className="sr-only"> {o}</span>
                                      </button>
                                    )}
                                  </FieldPost>
                                )}
                                {f.options.length > 1 && j < f.options.length - 1 && (
                                  <FieldPost fields={{ intent: "label-move", key: f.key, label: o, dir: "down" }}>
                                    {(busy) => (
                                      <button className="hit textlink-btn inline-flex min-h-11 items-center text-[0.85rem]" disabled={busy}>
                                        Move down<span className="sr-only"> {o}</span>
                                      </button>
                                    )}
                                  </FieldPost>
                                )}
                                <RemoveInTwoSteps
                                  who={`the label ${o}`}
                                  question={k === undefined ? `Remove ${o}? Items with it lose it.` : `${items(k)} ${o}. Remove it? ${k === 0 ? "" : k === 1 ? "That item loses it." : "They lose it."}`.trim()}
                                  fields={{ intent: "label-remove", key: f.key, keep: f.options.filter((x) => x !== o).join("\n") }}
                                />
                              </li>
                            );
                          })}
                        </ul>
                      )}
                      {f.options.length < 12 && <AddLabelForm fieldKey={f.key} fieldLabel={fieldName(f.key)} existing={f.options} />}
                    </div>
                  )}
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
      {(list.removed?.length ?? 0) > 0 && (
        <div className="grid gap-1">
          <h3 className="text-[0.95rem] font-semibold">Removed</h3>
          <ul className="grid gap-1">
            {list.removed!.map((f) => (
              <AccessRow
                key={f.key}
                mark={<span className="field-kind-mark">–</span>}
                name={fieldName(f.key)}
                meta={<>Values kept until {formatDate(f.restore_until)} · {f.items_with_value === 1 ? "1 item" : `${f.items_with_value} items`}</>}
                action={
                  <restore.Form method="post">
                    <input type="hidden" name="intent" value="field-restore" />
                    <input type="hidden" name="key" value={f.key} />
                    <button className="hit textlink-btn text-[0.85rem]" disabled={restore.state !== "idle"}>
                      Bring back<span className="sr-only"> {fieldName(f.key)}</span>
                    </button>
                  </restore.Form>
                }
              />
            ))}
          </ul>
          {restore.data?.error && <p className="form-error" role="alert">{restore.data.error}</p>}
        </div>
      )}
    </div>
  );
}

/** "Claude", "Claude and ChatGPT", "Claude, ChatGPT and Codex". */
function joinNames(names: string[]): string {
  return names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

/**
 * SPEC 33: leave the list. Closed: one line and "Leave this list…". Confirming: only the question that names what goes,
 * then "Leave the list" and Cancel side by side. A fold and a form, so it works without JavaScript (there Cancel reloads
 * the page with the fold closed).
 */
function LeaveSection({ title, preview }: { title: string; preview: LeavePreview }) {
  const nav = useNavigation();
  const busy = nav.state !== "idle" && nav.formData?.get("intent") === "leave";
  const names = preview.agents.map((a) => a.name);
  const fold = useRef<HTMLDetailsElement>(null);
  return (
    <section aria-labelledby="leave-h" className="leave-section card grid gap-3 p-5 sm:p-6">
      <h2 id="leave-h" className="text-xl font-semibold text-danger">
        Leave this list
      </h2>
      <details className="leave-confirm" ref={fold}>
        <summary className="leave-ask">
          <span className="block text-[0.9rem] text-ink-2">You'll lose access to it. What you've added stays.</span>
          <span className="textlink-btn mt-2 inline-flex min-h-11 items-center text-[0.95rem] text-danger">Leave this list…</span>
        </summary>
        <Form method="post" className="grid gap-3">
          <input type="hidden" name="intent" value="leave" />
          <p className="text-[0.95rem]">
            Leave “{title}”? You'll lose access
            {names.length > 0 ? (
              <>
                , and {names.length === 1 ? "this agent of yours" : "these agents of yours"} will be disconnected from it: <strong>{joinNames(names)}</strong>.
              </>
            ) : (
              "."
            )}
            {preview.routines > 0 && <> {preview.routines === 1 ? "Your routine on it stops." : `Your ${preview.routines} routines on it stop.`}</>} What you've added stays.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button className="btn btn-danger min-h-11" disabled={busy}>
              {busy ? "Leaving…" : "Leave the list"}
            </button>
            <a
              href="?#leave-h"
              className="btn btn-quiet min-h-11"
              onClick={(e) => {
                e.preventDefault();
                if (fold.current) fold.current.open = false;
              }}
            >
              Cancel
            </a>
          </div>
        </Form>
      </details>
    </section>
  );
}

/**
 * SPEC 31.2: what an owner can do on a person's row. Any owner: remove a member or cancel an invitation, make an active
 * member an owner, step down themselves (while another owner is left). The first owner also: make another owner a
 * member, or remove them. Only while owners are visible to this person; otherwise today's Remove.
 */
function MemberActions({ m, me, isOwner, ownersOn, iAmFirst, owners }: { m: Member; me: Member | undefined; isOwner: boolean; ownersOn: boolean; iAmFirst: boolean; owners: number }) {
  if (!isOwner) return null;
  const who = m.handle ?? m.invited_email ?? "this person";
  const remove =
    m.role !== "owner" || m.status === "invited" || (ownersOn && iAmFirst && !m.first_owner) ? (
      <RemoveInTwoSteps
        who={who}
        label={m.status === "invited" ? "Cancel invite" : "Remove"}
        confirm={m.status === "invited" ? "Yes, cancel it" : "Yes, remove"}
        question={m.status === "invited" ? "Cancel this invite?" : `Remove ${m.handle ?? "this person"}? Their agents lose access too.`}
        fields={{ intent: "revoke-member", member_id: m.id }}
      />
    ) : null;
  if (!ownersOn) return remove;
  const mine = me?.id === m.id;
  const role = (r: "owner" | "member", label: string, question: string) => (
    <RemoveInTwoSteps who={who} label={label} confirm={`Yes, ${label.toLowerCase()}`} question={question} fields={{ intent: "member-role", member_id: m.id, role: r }} quiet />
  );
  // Keyed by what each does: a fold left open must not reappear as another action's after the row changes.
  const actions = (
    [
      ["make-owner", m.role === "member" && m.status === "active" && role("owner", "Make owner", `Make ${who} an owner? They can change settings and invite people.`)],
      ["step-down", mine && m.role === "owner" && owners > 1 && role("member", "Step down", "Step down to member? You keep writing the list.")],
      ["make-member", !mine && m.role === "owner" && m.status === "active" && iAmFirst && role("member", "Make member", `Make ${who} a member? They keep writing the list.`)],
      ["remove", remove],
    ] as const
  ).filter(([, a]) => a);
  if (actions.length <= 1) return <>{actions.map(([k, a]) => <span key={k}>{a}</span>)}</>;
  return (
    // Two actions take their own line on a phone, so the name keeps its width.
    <span className="flex basis-full flex-wrap items-center justify-end gap-x-4 sm:basis-auto">
      {actions.map(([k, a]) => (
        <span key={k}>{a}</span>
      ))}
    </span>
  );
}

function spamCountLine(spam: ListSpam): string {
  const n = spam.items.length + spam.entries.length + spam.comments.length;
  return n === 0 ? "Nothing hidden" : `${n} hidden`;
}

function spamByLabel(by: SpamBy): string {
  if (by.kind === "user") return `@${by.handle}`;
  return by.kind;
}

function SpamRestoreRow({
  title,
  detail,
  spamBy,
  spamAt,
  intent,
  fieldName: idField,
  idValue,
  srLabel,
}: {
  title: string;
  detail?: string | null;
  spamBy: SpamBy;
  spamAt: string;
  intent: "unmark-spam-item" | "unmark-spam-entry" | "unmark-spam-comment";
  fieldName: "item_id" | "entry_id" | "comment_id";
  idValue: string;
  srLabel: string;
}) {
  const fetcher = useFetcher<ActionData>();
  const busy = fetcher.state !== "idle";
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-t border-line pt-3 first:border-t-0 first:pt-0">
      <div className="min-w-0 flex-1 grid gap-0.5">
        <p className="break-words text-[0.92rem] font-medium text-ink">{title}</p>
        {detail && <p className="break-words text-[0.84rem] text-ink-2">{detail}</p>}
        <p className="text-[0.8rem] text-ink-3">
          Marked by {spamByLabel(spamBy)} · <Time ts={spamAt} />
        </p>
      </div>
      <fetcher.Form method="post" className="shrink-0">
        <input type="hidden" name="intent" value={intent} />
        <input type="hidden" name={idField} value={idValue} />
        <button className="btn btn-ghost btn-sm min-h-11" disabled={busy}>
          {busy ? "Restoring…" : "Not spam"}
          <span className="sr-only"> ({srLabel})</span>
        </button>
      </fetcher.Form>
      {fetcher.data?.error && (
        <p className="form-error w-full" role="alert">
          {fetcher.data.error}
        </p>
      )}
    </li>
  );
}

function HiddenSpamList({ spam }: { spam: ListSpam }) {
  const total = spam.items.length + spam.entries.length + spam.comments.length;
  if (total === 0) {
    return <p className="text-[0.9rem] text-ink-3">Nothing is marked as spam on this list.</p>;
  }
  return (
    <div className="grid gap-5">
      <p className="text-[0.88rem] text-ink-3">Hidden from everyone on this list. Restoring something returns it where it was.</p>
      {spam.items.length > 0 && (
        <div className="grid gap-2">
          <h3 className="text-[0.9rem] font-semibold text-ink-2">Items</h3>
          <ul className="grid gap-3">
            {spam.items.map((it) => (
              <SpamRestoreRow
                key={it.id}
                title={it.text}
                detail={it.pending_review ? "Held from outside" : it.details || null}
                spamBy={it.spam_by}
                spamAt={it.spam_at}
                intent="unmark-spam-item"
                fieldName="item_id"
                idValue={it.id}
                srLabel={it.text.slice(0, 60)}
              />
            ))}
          </ul>
        </div>
      )}
      {spam.entries.length > 0 && (
        <div className="grid gap-2">
          <h3 className="text-[0.9rem] font-semibold text-ink-2">Entries</h3>
          <ul className="grid gap-3">
            {spam.entries.map((e) => (
              <SpamRestoreRow
                key={e.id}
                title={e.title}
                detail={[e.status === "suggested" ? "Suggestion" : null, e.retailer || null].filter(Boolean).join(" · ") || null}
                spamBy={e.spam_by}
                spamAt={e.spam_at}
                intent="unmark-spam-entry"
                fieldName="entry_id"
                idValue={e.id}
                srLabel={e.title.slice(0, 60)}
              />
            ))}
          </ul>
        </div>
      )}
      {spam.comments.length > 0 && (
        <div className="grid gap-2">
          <h3 className="text-[0.9rem] font-semibold text-ink-2">Comments</h3>
          <ul className="grid gap-3">
            {spam.comments.map((cm) => (
              <SpamRestoreRow
                key={cm.id}
                title={cm.body}
                spamBy={cm.spam_by}
                spamAt={cm.spam_at}
                intent="unmark-spam-comment"
                fieldName="comment_id"
                idValue={cm.id}
                srLabel={cm.body.slice(0, 60)}
              />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function SaveTemplateControl({
  defaultName,
  origin,
  result,
  busy,
}: {
  defaultName: string;
  origin: string;
  result?: ActionData;
  busy: boolean;
}) {
  const [vis, setVis] = useState<ListVisibility>("private");
  const saved = result?.ok ? result.savedTemplate : undefined;
  const shareUrl = saved ? `${origin}/templates/${encodeURIComponent(saved.slug)}` : "";

  return (
    <div className="grid gap-4">
      {saved && (
        <div role="status" className="grid gap-2 rounded-md border border-line bg-sunk p-4 text-[0.9rem]">
          <p className="font-semibold text-deal">
            Saved template “{saved.name}”.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link to={`/templates/${encodeURIComponent(saved.slug)}`} className="link font-medium">
              Open template preview →
            </Link>
            {saved.visibility === "public" && (
              <CopyButton text={shareUrl} label="Copy share link" className="btn btn-sm" />
            )}
          </div>
        </div>
      )}

      <Form method="post" className="grid gap-4">
        <input type="hidden" name="intent" value="save-template" />
        <label className="field">
          <span className="label">Template name</span>
          <input name="name" required maxLength={80} defaultValue={defaultName} className="input" />
        </label>
        <label className="field">
          <span className="label">Tagline (optional)</span>
          <input
            name="tagline"
            maxLength={200}
            placeholder="Short description of what this template helps organize"
            className="input"
          />
        </label>
        <fieldset className="grid gap-1.5">
          <legend className="label mb-1">Visibility</legend>
          {(["private", "public"] as const).map((v) => (
            <label key={v} className="flex min-h-11 cursor-pointer items-center gap-3 text-[0.88rem]">
              <input
                type="radio"
                name="visibility"
                value={v}
                checked={vis === v}
                onChange={() => setVis(v)}
                className="h-5 w-5 flex-none accent-[var(--ink)]"
              />
              <span>
                <span className="font-semibold">{v === "public" ? "Public" : "Private"}</span>
                <span className="text-ink-3">
                  {v === "public" ? ": anyone with the link can preview and use it." : ": only visible to you."}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
        <fieldset className="grid gap-1.5">
          <legend className="label mb-1">What to include</legend>
          <label className="check rt-check">
            <input type="checkbox" name="include_routines" defaultChecked />
            <span>
              <span className="block">Include portable routines</span>
              <span className="hint">Webhook URLs, personal skills, recipients, and custom instructions are never copied.</span>
            </span>
          </label>
          <label className="check rt-check">
            <input type="checkbox" name="include_seed_items" />
            <span>
              <span className="block">Include example items</span>
              <span className="hint">Copies up to 5 open items as examples.</span>
            </span>
          </label>
        </fieldset>
        {result?.error && (
          <p className="form-error" role="alert">
            {result.error}
          </p>
        )}
        <button className="btn btn-want w-full sm:w-fit" disabled={busy}>
          {busy ? "Saving…" : "Save as template"}
        </button>
      </Form>
    </div>
  );
}

function NotionExportControl({
  defaultTitle,
  notionStatus,
  notionSources,
  notionSyncVisible,
  result,
  busy,
}: {
  defaultTitle: string;
  notionStatus: NotionConnectionStatus;
  notionSources: NotionSourceSummary[];
  notionSyncVisible: boolean;
  result?: ActionData;
  busy: boolean;
}) {
  const [keepSynced, setKeepSynced] = useState(false);
  const conn = notionStatus.connection;
  const parentPages = notionSources.filter((s) => s.kind === "page");
  const exported = result?.ok ? result.notionExport : undefined;

  if (!conn || conn.status !== "ok") {
    return (
      <div className="grid gap-3">
        <p className="text-[0.9rem] text-ink-2">
          {conn?.status === "refused"
            ? "Notion stopped accepting your connection. Reconnect it on your Account page first."
            : "Connect your Notion account to export this list into a Notion database."}
        </p>
        <Link to="/app/account#notion" className="btn btn-want btn-sm w-full sm:w-fit">
          {conn?.status === "refused" ? "Fix Notion connection" : "Connect Notion"}
        </Link>
      </div>
    );
  }

  if (parentPages.length === 0) {
    return (
      <div className="grid gap-3">
        <p className="text-[0.9rem] text-ink-2">
          No Notion pages are shared with your integration yet. Share at least one parent page in Notion, then check your connection on Account.
        </p>
        <Link to="/app/account#notion" className="btn btn-ghost btn-sm w-full sm:w-fit">
          Account Notion settings
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {exported && (
        <div className="grid gap-2 rounded-[10px] border border-accent bg-sunk p-4 text-[0.9rem]" role="status">
          <p className="font-semibold text-ink">
            Exported {exported.exported} item{exported.exported === 1 ? "" : "s"} to Notion
            {exported.remaining > 0 ? ` (${exported.remaining} remaining)` : ""}.
          </p>
          <a
            href={exported.url}
            target="_blank"
            rel="noopener noreferrer"
            className="link w-fit font-medium"
          >
            Open “{exported.title}” in Notion<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      )}

      <Form method="post" className="grid gap-3">
        <input type="hidden" name="intent" value="notion-export" />
        <label className="field">
          <span className="label">Parent Notion page</span>
          <select
            name="parent_page_id"
            className="select"
            defaultValue={parentPages.length === 1 ? parentPages[0].id : ""}
            required
          >
            {parentPages.length > 1 && (
              <option value="" disabled>
                Choose a page…
              </option>
            )}
            {parentPages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.icon ? `${p.icon} ` : ""}
                {p.title}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="label">Database title</span>
          <input name="title" type="text" defaultValue={defaultTitle} maxLength={120} className="input" required />
        </label>
        <label className="check">
          <input type="checkbox" name="include_archived" />
          <span>Include archived items</span>
        </label>
        {notionSyncVisible && (
          <div className="grid gap-2 rounded-[10px] border border-line bg-sunk p-3.5">
            <label className="check">
              <input
                type="checkbox"
                name="create_sync_routine"
                checked={keepSynced}
                onChange={(e) => setKeepSynced(e.target.checked)}
              />
              <span>Keep synced with Notion automatically</span>
            </label>
            {keepSynced && (
              <div className="grid gap-2 pl-7">
                <label className="field">
                  <span className="label">Sync direction</span>
                  <select name="sync_direction" className="select" defaultValue="push">
                    <option value="push">Push list changes to Notion</option>
                    <option value="two_way">Two-way sync</option>
                    <option value="pull">Pull new Notion rows periodically</option>
                  </select>
                </label>
                <label className="check">
                  <input type="checkbox" name="write_findings_to_body" defaultChecked />
                  <span>Write prices, products &amp; answers into the Notion page body</span>
                </label>
              </div>
            )}
          </div>
        )}
        {result?.error && (
          <p className="form-error" role="alert">
            {result.error}
          </p>
        )}
        <button className="btn btn-want w-full sm:w-fit" disabled={busy}>
          {busy ? "Exporting…" : "Export to Notion"}
        </button>
      </Form>
    </div>
  );
}
