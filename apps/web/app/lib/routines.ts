/**
 * SPEC 20 (routines, step 1) on the web: small helpers shared by the Routines tab, the list's settings and the list
 * page. Every sentence about a routine's schedule and status is the server's (`schedule_text`, `status_text`); nothing
 * here rebuilds them. A routine's name may be an agent's words (`name_by: "agent"`): it is shown as a name, in quotes
 * where it sits in a sentence, never as the site's own words.
 */
import { triggerFromForm } from "./field-triggers.ts";
import type {
  ActorRef,
  AgentCheckEvent,
  AgentCheckSettings,
  BackInStockSettings,
  CountdownSettings,
  DueRemindersSettings,
  ExaSearchSettings,
  FieldTrigger,
  FieldTriggerListKind,
  FieldWatchSettings,
  ListChangesSettings,
  ListWatchEvent,
  ListWatchSettings,
  NewItemsSettings,
  NotionSyncDirection,
  NotionSyncEventType,
  NotionSyncSettings,
  NotionTargetKind,
  PriceDropSettings,
  RestockSettings,
  Routine,
  RoutineKind,
  RoutineRun,
  RoutineRunState,
  RoutineSettingsByKind,
  RoutineStateView,
  RoutineSystemState,
  TargetPriceSettings,
  TypedRoutine,
  TypedRoutineRun,
  UserSelf,
  WeeklySummarySettings,
} from "./types";

export type RoutinesSwitch = NonNullable<UserSelf["routines"]>;

/** The launch switch (20.14): null means routines don't exist for this person, and nothing about them shows. */
export function routinesOn(user: Pick<UserSelf, "routines"> | null | undefined): RoutinesSwitch | null {
  return user?.routines?.visible ? user.routines : null;
}

/** "Routines are paused for everyone for now" applies to this routine (all of them, or its kind). */
export function pausedForEveryone(sw: RoutinesSwitch, r: Pick<Routine, "kind">): boolean {
  return !sw.running || !kindFlag(sw.kinds, r.kind);
}

export const PAUSED_FOR_EVERYONE = "Routines are paused for everyone for now";

/** "your Exa key" / "@sam's Exa key", or "your API key" / "@sam's API key" for API-key routine agents. */
export function whoseKey(r: Pick<Routine, "uses_my_key" | "key_holder"> & { kind?: Routine["kind"] }): string | null {
  if (!r.key_holder) return null;
  const noun = r.kind === "agent_check" ? "API key" : "Exa key";
  return r.uses_my_key ? `your ${noun}` : `@${r.key_holder.handle}'s ${noun}`;
}

/** An actor's name as people read it: @handle, an agent's name, or "someone". */
export function actorName(a: ActorRef | null | undefined): string {
  if (!a) return "someone";
  if (a.kind === "user") return `@${a.handle}`;
  if (a.kind === "agent") return a.name;
  return a.name ?? "someone";
}

/** The agent that wrote a routine's name, for "named by Claude" (the latest agent among its changes or its maker). */
export function namedBy(r: Pick<Routine, "name_by" | "changed" | "created">): string | null {
  if (!agentWroteName(r)) return null;
  const a = r.changed.by.kind === "agent" ? r.changed.by : r.created.by.kind === "agent" ? r.created.by : null;
  return a ? a.name : "an agent";
}

/** The browser's IANA zone, for the first routine and the account page's preselection (20.14 item 6). */
export function browserTimeZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}

export const WEEKDAYS = [
  ["mon", "Mon"],
  ["tue", "Tue"],
  ["wed", "Wed"],
  ["thu", "Thu"],
  ["fri", "Fri"],
  ["sat", "Sat"],
  ["sun", "Sun"],
] as const;

/** 20.6's notice, shown before a search routine is made. */
export const EXA_NOTICE =
  "The text of every open want on this list, including other people's, goes to your Exa account each time it runs. Exa's own terms apply; on its free and Developer plans Exa may use searches to improve its service.";
export const EXA_NOTICE_COUNTRY = "And your country, to find shops near you.";
export const MOVES_TO_YOUR_KEY = "This will run on your Exa key from now on.";

/** Runs in any 28 days, to tell when a new schedule runs more often (20.2: then it moves to the viewer's key). */
export function runsPer28(s: { every: "day" | "week" | "month"; interval?: number; days?: readonly string[] }): number {
  const n = s.interval ?? 1;
  if (s.every === "day") return 28 / n;
  if (s.every === "week") return (Math.max(1, s.days?.length ?? 1) * 4) / n;
  return 1 / n;
}

/** "New York time", from a routine's IANA zone (shown as text; a routine keeps its own zone). */
export function zoneCity(tz: string): string {
  return tz === "UTC" ? "UTC" : `${tz.split("/").pop()!.replace(/_/g, " ")} time`;
}

/** Whether to show a name as an agent's words (in quotes, "named by …"). "server" is the kind's default name. */
export function agentWroteName(r: { name_by: string }): boolean {
  return r.name_by === "agent";
}

/** A run's state in plain words: History and the card's live line say the same. */
export const RUN_STATE: Record<RoutineRunState, string> = {
  queued: "Waiting to run",
  running: "Running",
  ok: "Done",
  partial: "Partly done; it will try the rest again",
  skipped: "Nothing to do",
  blocked: "Stopped",
  failed: "Didn't finish",
};

const count = (k: number, one: string, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;

/**
 * "Done: searched 3 wants, 9 suggestions" (and ", 3 searches used" in History) for a web search. Searching is
 * exa_search's alone: any other kind's run is just its state, and the server's note says what it did.
 */
export function runOutcome(r: RoutineRun, withSearches = false, kind: string = "exa_search"): string {
  const head = RUN_STATE[r.state] ?? "";
  if (kind !== "exa_search" || (r.state !== "ok" && r.state !== "partial")) return head;
  return `${head}: searched ${count(r.wants_searched, "want")}, ${count(r.suggestions_posted, "suggestion")}${withSearches ? `, ${count(r.searches_used, "search", "searches")} used` : ""}`;
}

/** Narrow a routine's settings to a specific RoutineKind without casting Record<string, unknown> at call sites. */
export function routineSettingsOf<K extends RoutineKind>(
  r: Pick<Routine, "kind" | "settings">,
  kind: K,
): Partial<RoutineSettingsByKind[K]> | null {
  if (r.kind !== kind) return null;
  return (r.settings ?? {}) as Partial<RoutineSettingsByKind[K]>;
}

/** Type guard narrowing a Routine to TypedRoutine<K>. */
export function isRoutineKind<K extends RoutineKind>(r: Routine, kind: K): r is TypedRoutine<K> {
  return r.kind === kind;
}

/** View any Routine as the discriminated TypedRoutine union for exhaustive kind switches. */
export function asTypedRoutine(r: Routine): TypedRoutine {
  return r as TypedRoutine;
}

/** Narrow a RoutineRun into its state-machine union (queued -> running -> finished). */
export function narrowRoutineRun(r: RoutineRun): TypedRoutineRun {
  if (r.state === "queued") {
    return {
      ...r,
      state: "queued",
      started_at: null,
      finished_at: null,
      wants_total: null,
      current: null,
    };
  }
  if (r.state === "running") {
    return {
      ...r,
      state: "running",
      started_at: r.started_at ?? r.queued_at,
      finished_at: null,
    };
  }
  return {
    ...r,
    state: r.state,
    finished_at: r.finished_at ?? r.started_at ?? r.queued_at,
    current: null,
  };
}

/** Primary display timestamp of a run: finished_at when finished, started_at when running, queued_at while queued. */
export function runTimestamp(r: RoutineRun): string {
  const typed = narrowRoutineRun(r);
  switch (typed.state) {
    case "queued":
      return typed.queued_at;
    case "running":
      return typed.started_at;
    default:
      return typed.finished_at;
  }
}

/** What started a run, in plain words; an unknown trigger says nothing rather than something wrong. */
export function runTrigger(r: Pick<RoutineRun, "trigger" | "run_by">): string {
  if (r.trigger === "run_now") return `Run now${r.run_by ? ` by ${actorName(r.run_by)}` : ""}`;
  if (r.trigger === "schedule") return "On schedule";
  if (r.trigger === "event") return "After a change";
  if (r.trigger === "field_trigger") return "When a field matched";
  return "";
}

export const runEnded = (r: Pick<RoutineRun, "state">) => r.state !== "queued" && r.state !== "running";

/** The key check's cost, from the server (routines.about), as "$0.007"; null when the server doesn't say. */
export function keyCheckCost(sw: Pick<RoutinesSwitch, "about"> | null): string | null {
  const usd = sw?.about?.exa_search?.key_check_usd;
  return typeof usd === "number" ? `$${usd < 0.01 ? usd.toFixed(3) : usd.toFixed(2)}` : null;
}

/** A shopping want's products, without its guides (SPEC 20.14 item 12): guides never count as products or prices. */
export function productsOf<T extends { kind?: string }>(entries: T[]): T[] {
  return entries.filter((e) => e.kind !== "guide");
}
export function guidesOf<T extends { kind?: string }>(entries: T[]): T[] {
  return entries.filter((e) => e.kind === "guide");
}

const NOTICE_HOSTS = new Set(["sharelist.app", "www.sharelist.app", "wantmcp.com", "www.wantmcp.com"]);

/** A path on this site from the notice's link (absolute on sharelist.app or the old wantmcp.com, or already a path); else the app's home. */
export function noticePath(to: string | null): string {
  if (!to) return "/app";
  try {
    const u = new URL(to, "https://sharelist.app");
    if (!NOTICE_HOSTS.has(u.hostname)) return "/app";
    const path = `${u.pathname}${u.search}${u.hash}`;
    return path.startsWith("/") && !path.startsWith("//") ? path : "/app";
  } catch {
    return "/app";
  }
}

/** A kind's switch in one of GET /me's per-kind records (only offered kinds have one; any other is off). */
export function kindFlag(flags: Partial<Record<string, boolean>> | undefined, kind: string): boolean {
  return !!flags?.[kind];
}

/**
 * SPEC 26.4: what "email me at once" is held to, with the number from the server (routines.about.target_price
 * .at_once_per_week); without it, no number.
 */
export function atOnceHint(sw: RoutinesSwitch | null | undefined): string {
  const n = sw?.about?.target_price?.at_once_per_week;
  return typeof n === "number" ? `Up to ${n} a week. Any more come in your daily email.` : "A few a week. Any more come in your daily email.";
}

/** "about 8:00" for an hour of the day (0-23), as the server writes its own times. */
export function aboutHour(h: number): string {
  return `about ${h}:00`;
}

/**
 * What routines are, in one line true of every kind (SPEC 26): they search, remind, watch prices, summarise, ask an
 * agent, bring wants back and send changes on; none changes a list without the person (suggestions and a restock's
 * want wait for them; a URL routine only sends).
 */
export const ROUTINES_INTRO = "Things your lists do by themselves: watch prices and stock, remind you before due dates, and wake an agent when things change. A routine never changes a list without asking.";

/** A handle the server made for a new account (adjective-noun-four digits, e.g. sunny-lemur-3636): nobody would know it. */
export const generatedHandle = (h: string) => /^[a-z]+-[a-z]+-\d{4}$/.test(h);

/**
 * The kinds whose followers can be emailed at once (SPEC 26.4, 29): a price reached, something added, and field watch.
 * Their at-once emails share one allowance and one switch in Notifications.
 */
export const AT_ONCE_KINDS: ReadonlySet<string> = new Set(["target_price", "new_items", "field_watch", "back_in_stock", "price_drop", "list_watch"]);

/** The at-once choice in each kind's own words. */
export const AT_ONCE_WORDS: Record<string, string> = {
  target_price: "Email me at once when it reaches my price",
  new_items: "Email me at once when something is added",
  field_watch: "Email me at once when a field matches",
  back_in_stock: "Email me at once when it's back in stock",
  price_drop: "Email me at once when a price moves",
  list_watch: "Email me at once when this happens",
};

/** Short at-once labels for the Account Notifications section. */
export const AT_ONCE_SHORT: Record<string, string> = {
  target_price: "At once when it reaches the price",
  new_items: "At once when something is added",
  field_watch: "At once when a field matches",
  back_in_stock: "At once when it's back in stock",
  price_drop: "At once when a price moves",
  list_watch: "At once when watched activity happens",
};

/** Events that can wake an agent_check routine, in display order. */
export const AGENT_CHECK_EVENTS: ReadonlyArray<readonly [AgentCheckEvent, string]> = [
  ["item.created", "New wants"],
  ["question.answered", "Questions answered"],
  ["entry.suggested", "Outside suggestions"],
  ["item.reacted", "Want reactions"],
  ["entry.reacted", "Option reactions"],
  ["comment.created", "Comments"],
];

export const AGENT_CHECK_EVENT_SET: ReadonlySet<string> = new Set(AGENT_CHECK_EVENTS.map(([k]) => k));
const AGENT_CHECK_EVENT_LABELS: Record<string, string> = Object.fromEntries(AGENT_CHECK_EVENTS);

/** Events a list_watch routine can watch for, in display order. */
export const LIST_WATCH_EVENTS: ReadonlyArray<readonly [ListWatchEvent, string]> = [
  ["entry.listed", "New options"],
  ["entry.suggested", "Outside suggestions"],
  ["item.purchased", "Bought or done"],
  ["item.status_changed", "Status changes"],
  ["comment.created", "Comments"],
  ["member.left", "Someone leaves"],
];

export const DEFAULT_LIST_WATCH_EVENTS: readonly ListWatchEvent[] = ["entry.listed", "item.purchased", "item.status_changed"];
export const LIST_WATCH_EVENT_SET: ReadonlySet<string> = new Set(LIST_WATCH_EVENTS.map(([k]) => k));
const LIST_WATCH_EVENT_LABELS: Record<string, string> = Object.fromEntries(LIST_WATCH_EVENTS);

/** Parse and validate price_drop percentage inputs (drop 5..90, rise 5..200, at least one set). */
export function parsePriceDropSettings(
  dropRaw: string,
  riseRaw: string,
  unverified: boolean,
): { settings: PriceDropSettings } | { error: string } {
  const dropTrim = dropRaw.trim();
  const riseTrim = riseRaw.trim();
  let drop_percent: number | null = null;
  let rise_percent: number | null = null;
  if (dropTrim !== "") {
    if (!/^\d+$/.test(dropTrim)) return { error: "Drop percentage must be a whole number from 5 to 90." };
    const n = Number(dropTrim);
    if (!Number.isInteger(n) || n < 5 || n > 90) return { error: "Drop percentage must be a whole number from 5 to 90." };
    drop_percent = n;
  }
  if (riseTrim !== "") {
    if (!/^\d+$/.test(riseTrim)) return { error: "Rise percentage must be a whole number from 5 to 200." };
    const n = Number(riseTrim);
    if (!Number.isInteger(n) || n < 5 || n > 200) return { error: "Rise percentage must be a whole number from 5 to 200." };
    rise_percent = n;
  }
  if (drop_percent === null && rise_percent === null) {
    return { error: "Set a drop percentage, a rise percentage, or both." };
  }
  return { settings: { drop_percent, rise_percent, unverified } };
}

/** Human-readable settings summary for a back_in_stock routine card. */
export function formatBackInStockSummary(settings: Partial<BackInStockSettings> | null | undefined): string {
  return settings?.unverified === false ? "Verified store stock only" : "Includes unverified stock reports";
}

/** Human-readable settings summary for a price_drop routine card. */
export function formatPriceDropSummary(settings: Partial<PriceDropSettings> | null | undefined): string {
  const drop = typeof settings?.drop_percent === "number" ? settings.drop_percent : null;
  const rise = typeof settings?.rise_percent === "number" ? settings.rise_percent : null;
  let move: string;
  if (drop !== null && rise !== null) move = `Drops ${drop}%+ or rises ${rise}%+`;
  else if (drop !== null) move = `Drops ${drop}%+`;
  else if (rise !== null) move = `Rises ${rise}%+`;
  else move = "Drops 10%+";
  const stock = settings?.unverified === false ? "Verified prices only" : "Includes unverified prices";
  return `${move} · ${stock}`;
}

/** Human-readable settings summary for a list_watch routine card. */
export function formatListWatchSummary(settings: Partial<ListWatchSettings> | null | undefined): string {
  const raw = Array.isArray(settings?.events) && settings.events.length > 0 ? settings.events : DEFAULT_LIST_WATCH_EVENTS;
  const labels = raw.map((ev) => LIST_WATCH_EVENT_LABELS[ev] ?? ev);
  return `Watching: ${labels.join(", ")}`;
}

/** Human-readable summary of agent_check on_events, or null when none are configured. */
export function formatAgentCheckEvents(events: readonly string[] | null | undefined): string | null {
  if (!Array.isArray(events) || events.length === 0) return null;
  return events.map((ev) => AGENT_CHECK_EVENT_LABELS[ev] ?? ev).join(", ");
}

/**
 * Derive exa_search memory counters from system_state: prefers the API's `searched` map and `offers_count`,
 * falling back to legacy `searched_count`, `last_searched_at`, and `offered_links_count` only when absent.
 */
export function exaSystemStats(sState: RoutineSystemState | null | undefined): {
  searchedCount: number | null;
  lastSearchedAt: string | null;
  unseenRounds: number | null;
  offeredLinks: number | null;
  stoppedItems: string[];
} {
  const stoppedItems = sState?.stopped_items ?? [];
  const hasSearchedMap =
    sState?.searched !== null &&
    sState?.searched !== undefined &&
    typeof sState.searched === "object" &&
    !Array.isArray(sState.searched);
  let searchedCount: number | null;
  let lastSearchedAt: string | null;
  if (hasSearchedMap) {
    const entries = Object.values(sState.searched!);
    searchedCount = entries.length;
    let maxAt = 0;
    for (const entry of entries) {
      if (entry && typeof entry.at === "number" && Number.isFinite(entry.at) && entry.at > maxAt) {
        maxAt = entry.at;
      }
    }
    lastSearchedAt = maxAt > 0 ? new Date(maxAt).toISOString() : null;
  } else {
    searchedCount = typeof sState?.searched_count === "number" ? sState.searched_count : null;
    lastSearchedAt = typeof sState?.last_searched_at === "string" ? sState.last_searched_at : null;
  }
  const unseenRounds = typeof sState?.unseen_rounds === "number" ? sState.unseen_rounds : null;
  const offeredLinks =
    typeof sState?.offers_count === "number"
      ? sState.offers_count
      : typeof sState?.offered_links_count === "number"
        ? sState.offered_links_count
        : null;
  return { searchedCount, lastSearchedAt, unseenRounds, offeredLinks, stoppedItems };
}

/** Attribution chip text for a routine's standing instruction, or null when written by the viewer themselves. */
export function instructionAuthorChip(by: NonNullable<RoutineStateView["instruction"]>["by"]): string | null {
  if (by === "agent") return "by agent";
  if (by === "other_member") return "by another member";
  return null;
}

/** Quick-pick lead days for due_reminders (0 = on the day, plus 1, 2, 3, 7, 14 days before). */
export const DUE_LEAD_DAY_CHIPS: ReadonlyArray<readonly [number, string]> = [
  [0, "On the day"],
  [1, "1 day"],
  [2, "2 days"],
  [3, "3 days"],
  [7, "7 days"],
  [14, "14 days"],
];

/** The 8 list routine kinds that accept an optional `settings.field_trigger` filter. */
export const FIELD_TRIGGER_LIST_KINDS: ReadonlySet<RoutineKind> = new Set<FieldTriggerListKind>([
  "due_reminders",
  "exa_search",
  "new_items",
  "list_watch",
  "price_drop",
  "back_in_stock",
  "list_changes",
  "notion_sync",
]);

/** Extract the optional field_trigger from a routine whose kind supports one. */
export function routineFieldTrigger(r: Pick<Routine, "kind" | "settings">): FieldTrigger | null {
  switch (r.kind) {
    case "due_reminders":
      return routineSettingsOf(r, "due_reminders")?.field_trigger ?? null;
    case "exa_search":
      return routineSettingsOf(r, "exa_search")?.field_trigger ?? null;
    case "new_items":
      return routineSettingsOf(r, "new_items")?.field_trigger ?? null;
    case "list_watch":
      return routineSettingsOf(r, "list_watch")?.field_trigger ?? null;
    case "price_drop":
      return routineSettingsOf(r, "price_drop")?.field_trigger ?? null;
    case "back_in_stock":
      return routineSettingsOf(r, "back_in_stock")?.field_trigger ?? null;
    case "list_changes":
      return routineSettingsOf(r, "list_changes")?.field_trigger ?? null;
    case "notion_sync":
      return routineSettingsOf(r, "notion_sync")?.field_trigger ?? null;
    default:
      return null;
  }
}

/** Form input prefix for each list routine kind's optional field_trigger controls. */
export const FIELD_TRIGGER_PREFIX: Partial<Record<RoutineKind, string>> = {
  due_reminders: "dr_",
  exa_search: "exa_",
  new_items: "ni_",
  list_watch: "lw_",
  price_drop: "pd_",
  back_in_stock: "bis_",
  list_changes: "lc_",
  notion_sync: "ns_",
};

/** Changes a `notion_sync` routine can push to Notion. */
export const NOTION_SYNC_EVENTS: ReadonlyArray<readonly [NotionSyncEventType, string]> = [
  ["item.created", "New wants"],
  ["entry.listed", "New options"],
  ["price.posted", "Prices"],
  ["item.status_changed", "Status changes"],
  ["item.purchased", "Bought or done"],
  ["question.answered", "Questions answered"],
  ["item.decided", "Picked or decided"],
  ["item.fields_changed", "Field changes"],
];
const NOTION_SYNC_EVENT_SET = new Set<string>(NOTION_SYNC_EVENTS.map(([ev]) => ev));
export const DEFAULT_NOTION_SYNC_EVENTS: NotionSyncEventType[] = NOTION_SYNC_EVENTS.map(([ev]) => ev);

/**
 * Parse and validate `due_reminders` lead_days from quick-pick chips + optional comma/space-separated custom days.
 * Allows 1 to 6 unique whole numbers from 0..30. Returns descending-sorted unique days.
 */
export function parseDueLeadDays(
  chipValues: readonly string[],
  customRaw = "",
): { lead_days: number[] } | { error: string } {
  const days = new Set<number>();
  for (const raw of chipValues) {
    const s = raw.trim();
    if (!s) continue;
    if (!/^\d+$/.test(s)) return { error: "Reminder days must be whole numbers from 0 to 30." };
    const n = Number(s);
    if (!Number.isInteger(n) || n < 0 || n > 30) return { error: "Reminder days must be whole numbers from 0 to 30." };
    days.add(n);
  }
  const trimmed = customRaw.trim();
  if (trimmed) {
    for (const part of trimmed.split(/[\s,]+/).filter(Boolean)) {
      if (!/^\d+$/.test(part)) return { error: "Custom reminder days must be whole numbers from 0 to 30." };
      const n = Number(part);
      if (!Number.isInteger(n) || n < 0 || n > 30) return { error: "Custom reminder days must be whole numbers from 0 to 30." };
      days.add(n);
    }
  }
  if (days.size === 0) return { error: "Pick at least one reminder day (0 to 30)." };
  if (days.size > 6) return { error: "Choose at most 6 reminder days." };
  return { lead_days: [...days].sort((a, b) => b - a) };
}

/** Human-readable lead days + overdue summary for a due_reminders routine card. */
export function formatDueRemindersSummary(settings: Partial<DueRemindersSettings> | null | undefined): string {
  const raw = Array.isArray(settings?.lead_days) && settings.lead_days.length > 0 ? settings.lead_days : [7, 1];
  const sorted = [...new Set(raw)].sort((a, b) => b - a);
  const parts = sorted.map((d) => (d === 0 ? "on the day" : d === 1 ? "1 day before" : `${d} days before`));
  const overdue =
    settings?.overdue === "off"
      ? "Overdue: off"
      : settings?.overdue === "daily"
        ? "Overdue: daily"
        : "Overdue: once";
  return `Reminds ${parts.join(", ")} · ${overdue}`;
}

/** Parse optional `field_trigger` from form data for one of the 7 filterable list routine kinds. */
function optionalFieldTriggerFromForm(kind: string, form: FormData) {
  const prefix = FIELD_TRIGGER_PREFIX[kind as RoutineKind];
  if (!prefix) return null;
  if (form.get(`${prefix}use_field_trigger`) !== "on") return null;
  return triggerFromForm(form, `${prefix}ft_`);
}

/**
 * Parse `field_trigger` for a settings PATCH form when the filter UI was rendered (`${prefix}ft_present`).
 * Returns `{ present: false }` when the UI was absent (so existing filter is left untouched),
 * `{ present: true, field_trigger: FieldTrigger | null }` when present, or `{ error }` when checked with no valid rule.
 */
function patchFieldTriggerFromForm(
  kind: string,
  form: FormData,
): { present: false } | { present: true; field_trigger: ReturnType<typeof triggerFromForm> } | { error: string } {
  const prefix = FIELD_TRIGGER_PREFIX[kind as RoutineKind];
  if (!prefix || !form.has(`${prefix}ft_present`)) return { present: false };
  if (form.get(`${prefix}use_field_trigger`) !== "on") return { present: true, field_trigger: null };
  const ft = triggerFromForm(form, `${prefix}ft_`);
  if (!ft) return { error: "Pick a field rule, or uncheck the label/field filter." };
  return { present: true, field_trigger: ft };
}

/** Parse and validate settings PATCH payload for `routine-settings` across editable routine kinds. */
export function settingsPatchFromForm<K extends RoutineKind>(kind: K, form: FormData): { settings: Partial<RoutineSettingsByKind[K]> } | { error: string };
export function settingsPatchFromForm(kind: string, form: FormData): { settings: Record<string, unknown> } | { error: string };
export function settingsPatchFromForm(kind: string, form: FormData): { settings: Record<string, unknown> } | { error: string } {
  const ftPatch = patchFieldTriggerFromForm(kind, form);
  if ("error" in ftPatch) return ftPatch;
  const ftObj = ftPatch.present ? { field_trigger: ftPatch.field_trigger } : {};

  if (kind === "due_reminders") {
    const parsed = parseDueLeadDays(form.getAll("lead_days").map(String), String(form.get("lead_days_custom") ?? ""));
    if ("error" in parsed) return parsed;
    const overdueRaw = String(form.get("overdue") ?? "once");
    const overdue: DueRemindersSettings["overdue"] = overdueRaw === "off" || overdueRaw === "daily" ? overdueRaw : "once";
    const settings: Partial<DueRemindersSettings> = {
      lead_days: parsed.lead_days,
      overdue,
      ...ftObj,
    };
    return { settings: settings as Record<string, unknown> };
  }
  if (kind === "exa_search" || kind === "new_items" || kind === "list_changes") {
    if (!ftPatch.present) return { error: "Settings cannot be changed for this routine." };
    const settings: Partial<ExaSearchSettings | NewItemsSettings | ListChangesSettings> = { field_trigger: ftPatch.field_trigger };
    return { settings: settings as Record<string, unknown> };
  }
  if (kind === "back_in_stock") {
    const settings: Partial<BackInStockSettings> = { unverified: form.get("bis_unverified") === "on", ...ftObj };
    return { settings: settings as Record<string, unknown> };
  }
  if (kind === "price_drop") {
    const parsed = parsePriceDropSettings(
      String(form.get("pd_drop_percent") ?? ""),
      String(form.get("pd_rise_percent") ?? ""),
      form.get("pd_unverified") === "on",
    );
    if ("error" in parsed) return parsed;
    const settings: Partial<PriceDropSettings> = { ...parsed.settings, ...ftObj };
    return { settings: settings as Record<string, unknown> };
  }
  if (kind === "list_watch") {
    const events = [...new Set(form.getAll("lw_events").map(String).filter((e): e is ListWatchEvent => LIST_WATCH_EVENT_SET.has(e)))];
    if (events.length === 0) return { error: "Choose at least one event to watch." };
    const settings: Partial<ListWatchSettings> = { events, ...ftObj };
    return { settings: settings as Record<string, unknown> };
  }
  if (kind === "notion_sync") {
    const rawDir = String(form.get("ns_direction") ?? form.get("direction") ?? "push");
    const direction: NotionSyncDirection = rawDir === "pull" || rawDir === "two_way" ? rawDir : "push";
    const types = [...new Set(form.getAll("ns_types").map(String).filter((e): e is NotionSyncEventType => NOTION_SYNC_EVENT_SET.has(e)))];
    if (direction !== "pull" && types.length === 0) {
      return { error: "Choose at least one change to send to Notion." };
    }
    const settings: Partial<NotionSyncSettings> = {
      direction,
      ...(types.length > 0 ? { types } : {}),
      write_findings_to_body: form.get("ns_write_findings") === "on",
      ...ftObj,
    };
    return { settings: settings as Record<string, unknown> };
  }
  if (kind === "agent_check") {
    const onEvents = [...new Set(form.getAll("ac_on_events").map(String).filter((e): e is AgentCheckEvent => AGENT_CHECK_EVENT_SET.has(e)))];
    if (onEvents.length === 0 && !form.get("ac_has_schedule")) {
      return { error: "Choose at least one event: it has no schedule to wake it." };
    }
    const settings: Partial<AgentCheckSettings> = { on_events: onEvents.length > 0 ? onEvents : null };
    return { settings: settings as Record<string, unknown> };
  }
  return { error: "Settings cannot be changed for this routine." };
}

/** A kind's own settings from its form (SPEC 26.6-26.8); the server checks them and answers in its own words. */
export function kindSettings<K extends RoutineKind>(kind: K, form: FormData): Partial<RoutineSettingsByKind[K]>;
export function kindSettings(kind: string, form: FormData): Record<string, unknown>;
export function kindSettings(kind: string, form: FormData): Record<string, unknown> {
  const nums = (k: string) => form.getAll(k).map(Number).filter((n) => Number.isFinite(n));
  const fieldTrigger = optionalFieldTriggerFromForm(kind, form);
  const withFt = fieldTrigger ? { field_trigger: fieldTrigger } : {};
  if (kind === "exa_search" || kind === "new_items") {
    const settings: Partial<ExaSearchSettings | NewItemsSettings> = { ...withFt };
    return settings as Record<string, unknown>;
  }
  if (kind === "target_price") {
    const currency = String(form.get("currency") ?? "").trim();
    const settings: Partial<TargetPriceSettings> = {
      target: String(form.get("target") ?? "").trim(),
      ...(currency ? { currency } : {}),
      unverified: form.get("unverified") === "on",
    };
    return settings as Record<string, unknown>;
  }
  if (kind === "countdown") {
    const occasion = String(form.get("occasion") ?? "");
    const date = String(form.get("date") ?? "");
    const date_end = String(form.get("date_end") ?? "");
    const settings: Partial<CountdownSettings> = {
      ...(occasion ? { occasion } : {}),
      ...(date ? { date } : {}),
      ...(date_end ? { date_end } : {}),
      milestones: nums("milestones"),
      order_by: { on: form.get("order_by") === "on", delivery_days: Number(form.get("delivery_days") ?? 5) || 5 },
    };
    return settings as Record<string, unknown>;
  }
  if (kind === "restock") {
    const unit = form.get("after_unit") === "month" ? "month" : "week";
    const settings: RestockSettings = { after: { unit, count: Number(form.get("after_count") ?? 4) || 4 } };
    return settings as unknown as Record<string, unknown>;
  }
  if (kind === "list_changes") {
    // "in full" only when chosen (offered while routine.url.full is on, 26.21.7); ids otherwise.
    const settings: Partial<ListChangesSettings> = {
      endpoint_id: String(form.get("endpoint_id") ?? ""),
      types: form.getAll("change_types").map(String) as ListChangesSettings["types"],
      content: form.get("content") === "full" ? "full" : "ids",
      ...withFt,
    };
    return settings as Record<string, unknown>;
  }
  if (kind === "notion_sync") {
    const packed = String(form.get("notion_target") ?? "");
    const colon = packed.indexOf(":");
    const parsedKind = colon > 0 ? packed.slice(0, colon) : String(form.get("target_kind") ?? "data_source");
    const target_kind: NotionTargetKind = parsedKind === "page" ? "page" : "data_source";
    const target_id = colon > 0 ? packed.slice(colon + 1) : String(form.get("target_id") ?? "");
    const rawDir = String(form.get("ns_direction") ?? form.get("direction") ?? "push");
    const direction: NotionSyncDirection = rawDir === "pull" || rawDir === "two_way" ? rawDir : "push";
    const types = [...new Set(form.getAll("ns_types").map(String).filter((e): e is NotionSyncEventType => NOTION_SYNC_EVENT_SET.has(e)))];
    const settings: Partial<NotionSyncSettings> = {
      target_kind,
      target_id,
      direction,
      ...(direction === "pull" && types.length === 0 ? {} : { types }),
      write_findings_to_body: form.get("ns_write_findings") === "on",
      ...withFt,
    };
    return settings as Record<string, unknown>;
  }
  if (kind === "field_watch") {
    const trigger = triggerFromForm(form, "fw_");
    const asking = form.get("fw_asking") === "on";
    const urgency_hint: FieldWatchSettings["urgency_hint"] = form.get("follow") === "email" && form.get("at_once") === "on" ? "at_once" : "daily";
    const settings: Partial<FieldWatchSettings> = {
      ...(trigger ? { trigger } : {}),
      asking,
      urgency_hint,
    };
    return settings as Record<string, unknown>;
  }
  if (kind === "back_in_stock") {
    const settings: Partial<BackInStockSettings> = { unverified: form.get("bis_unverified") === "on", ...withFt };
    return settings as Record<string, unknown>;
  }
  if (kind === "price_drop") {
    const parsed = parsePriceDropSettings(
      String(form.get("pd_drop_percent") ?? ""),
      String(form.get("pd_rise_percent") ?? ""),
      form.get("pd_unverified") === "on",
    );
    const settings: Partial<PriceDropSettings> = {
      ...("settings" in parsed ? parsed.settings : { unverified: form.get("pd_unverified") === "on" }),
      ...withFt,
    };
    return settings as Record<string, unknown>;
  }
  if (kind === "list_watch") {
    const events = [...new Set(form.getAll("lw_events").map(String).filter((e): e is ListWatchEvent => LIST_WATCH_EVENT_SET.has(e)))];
    const settings: Partial<ListWatchSettings> = { events, ...withFt };
    return settings as Record<string, unknown>;
  }
  if (kind === "agent_check") {
    // Each check is on only with its tick; its days otherwise null (SPEC 26.9).
    const days = (on: string, n: string) => (form.get(on) === "on" ? Number(form.get(n)) : null);
    const skillId = String(form.get("skill_id") ?? "").trim();
    const instruction = String(form.get("instruction") ?? "").trim();
    const useFieldTrigger = form.get("ac_use_field_trigger") === "on";
    const fieldTrigger = useFieldTrigger ? triggerFromForm(form, "ac_ft_") : null;
    const wakeRaw = String(form.get("ac_wake_on") ?? "both");
    const wakeOn: NonNullable<AgentCheckSettings["wake_on"]> =
      wakeRaw === "field_trigger" || wakeRaw === "schedule" || wakeRaw === "both" ? wakeRaw : "both";
    const onEvents = [...new Set(form.getAll("ac_on_events").map(String).filter((e): e is AgentCheckEvent => AGENT_CHECK_EVENT_SET.has(e)))];
    const settings: Partial<AgentCheckSettings> = {
      agent_id: String(form.get("agent_id") ?? ""),
      prices_older_than_days: days("check_prices", "prices_days"),
      stuck_after_days: days("check_stuck", "stuck_days"),
      ...(skillId ? { skill_id: skillId } : {}),
      ...(instruction ? { instruction } : {}),
      ...(fieldTrigger ? { field_trigger: fieldTrigger, wake_on: wakeOn } : {}),
      ...(onEvents.length > 0 ? { on_events: onEvents } : {}),
    };
    return settings as Record<string, unknown>;
  }
  if (kind === "weekly_summary") {
    const chosen = form.getAll("ws_lists").map(String).filter(Boolean);
    const settings: WeeklySummarySettings = { lists: form.get("ws_which") === "some" ? chosen : "all" };
    return settings as unknown as Record<string, unknown>;
  }
  if (kind === "due_reminders") {
    const overdueRaw = String(form.get("overdue") ?? "once");
    const overdue: DueRemindersSettings["overdue"] = overdueRaw === "off" || overdueRaw === "daily" ? overdueRaw : "once";
    const parsed = parseDueLeadDays(form.getAll("lead_days").map(String), String(form.get("lead_days_custom") ?? ""));
    const lead_days = "lead_days" in parsed ? parsed.lead_days : nums("lead_days");
    const settings: Partial<DueRemindersSettings> = {
      lead_days,
      overdue,
      ...withFt,
    };
    return settings as Record<string, unknown>;
  }
  return {};
}
