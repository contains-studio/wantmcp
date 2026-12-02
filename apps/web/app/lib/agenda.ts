import { toDayKey } from "./calendar.ts";
import { hasDueTime } from "./format.ts";
import { compareAgendaPriority } from "./reorder.ts";
import type { Field, FieldValue, Item } from "./types.ts";

export type AgendaBucketKey = "overdue" | "today" | "tomorrow" | "this_week" | "later" | "no_date" | "done";
export type AgendaFilter = "all" | "today" | "upcoming" | "done";

export type AgendaItemLike = Pick<Item, "id" | "text" | "details" | "due_at" | "fields" | "status" | "purchase" | "completion" | "position">;

export interface AgendaGroup<T> {
  key: AgendaBucketKey;
  label: string;
  items: T[];
}

export interface AgendaCounts {
  all: number;
  today: number;
  upcoming: number;
  done: number;
}

const BUCKET_LABELS: Record<AgendaBucketKey, string> = {
  overdue: "OVERDUE",
  today: "TODAY",
  tomorrow: "TOMORROW",
  this_week: "THIS WEEK",
  later: "LATER",
  no_date: "NO DATE",
  done: "DONE",
};

const OPEN_ORDER: AgendaBucketKey[] = ["overdue", "today", "tomorrow", "this_week", "later", "no_date"];

const MS_PER_DAY = 86_400_000;

/** Bold editorial date headline, e.g. "Wednesday, December 2". SSR-safe (UTC before hydration, local after). */
export function agendaDateHeading(now: number, opts: { local?: boolean } = {}): string {
  return new Date(now).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    ...(opts.local ? {} : { timeZone: "UTC" }),
  });
}

/** Extract the "YYYY-MM-DD" day key for an item's due_at (matching CalendarView's UTC/local convention). */
export function itemDueDayKey(dueAt: string | null | undefined, opts: { local?: boolean } = {}): string | null {
  if (!dueAt) return null;
  const ms = Date.parse(dueAt);
  if (Number.isNaN(ms)) return null;
  const timed = hasDueTime(dueAt);
  return timed && opts.local ? toDayKey(ms, { local: true }) : dueAt.slice(0, 10);
}

/** Signed whole-day difference between two "YYYY-MM-DD" keys: positive when `a` is after `b`. */
export function dayDiff(aKey: string, bKey: string): number {
  const [ay, am, ad] = aKey.split("-").map(Number);
  const [by, bm, bd] = bKey.split("-").map(Number);
  const aMs = Date.UTC(ay!, am! - 1, ad!);
  const bMs = Date.UTC(by!, bm! - 1, bd!);
  return Math.round((aMs - bMs) / MS_PER_DAY);
}

/** Classify an item into its Agenda time bucket. */
export function bucketOfItem(
  item: Pick<AgendaItemLike, "due_at">,
  opts: { now: number; done: boolean; local?: boolean },
): AgendaBucketKey {
  if (opts.done) return "done";
  const dueKey = itemDueDayKey(item.due_at, { local: opts.local });
  if (!dueKey) return "no_date";
  const todayKey = toDayKey(opts.now, { local: opts.local });
  const diff = dayDiff(dueKey, todayKey);
  if (diff < 0) return "overdue";
  if (diff === 0) return "today";
  if (diff === 1) return "tomorrow";
  if (diff <= 6) return "this_week";
  return "later";
}

/** Format a due date pill label and urgency flag for an Agenda row. */
export function formatAgendaDuePill(
  dueAt: string,
  opts: { now: number; done: boolean; local?: boolean },
): { label: string; urgent: boolean } | null {
  const dueKey = itemDueDayKey(dueAt, { local: opts.local });
  if (!dueKey) return null;
  const todayKey = toDayKey(opts.now, { local: opts.local });
  const diff = dayDiff(dueKey, todayKey);

  let dayText: string;
  if (diff < 0) {
    dayText = "Overdue";
  } else if (diff === 0) {
    dayText = "Today";
  } else if (diff === 1) {
    dayText = "Tomorrow";
  } else {
    const [y, m, d] = dueKey.split("-").map(Number);
    dayText = new Date(Date.UTC(y!, m! - 1, d!, 12)).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
  }

  let label = dayText;
  if (hasDueTime(dueAt)) {
    const timeStr = new Date(dueAt).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      ...(opts.local ? {} : { timeZone: "UTC" }),
    });
    label = `${dayText} · ${timeStr}`;
  }

  return {
    label,
    urgent: !opts.done && diff <= 0,
  };
}

/** Choose the primary choice field for the category dropdown: group_by choice field, else category/type/label, else first choice field. */
export function pickCategoryField(fields: Field[] | undefined, groupByKey?: string | null): Field | null {
  const choices = (fields ?? []).filter((f) => f.type === "choice");
  if (!choices.length) return null;
  if (groupByKey) {
    const grouped = choices.find((f) => f.key === groupByKey);
    if (grouped) return grouped;
  }
  for (const preferred of ["category", "type", "label"]) {
    const match = choices.find((f) => f.key.toLowerCase() === preferred);
    if (match) return match;
  }
  return choices[0]!;
}

/** Deterministic pastel tone index (0..5) for a category/label pill. */
export function agendaPillTone(label: string): number {
  const s = label.trim().toLowerCase();
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 6;
}

/** Extract up to `max` choice-field labels for an item, with the primary category field first. */
export function itemChoiceLabels(item: Pick<AgendaItemLike, "fields">, fields: Field[] | undefined, primaryKey?: string | null, max = 3): string[] {
  if (!item.fields || !fields?.length) return [];
  const choices = fields.filter((f) => f.type === "choice");
  const ordered = primaryKey
    ? [...choices.filter((f) => f.key === primaryKey), ...choices.filter((f) => f.key !== primaryKey)]
    : choices;
  const out: string[] = [];
  for (const f of ordered) {
    const v = item.fields[f.key];
    if (typeof v === "string" && v.trim()) {
      out.push(v.trim());
      if (out.length >= max) break;
    }
  }
  return out;
}

function fieldValueMatches(values: Record<string, FieldValue> | undefined, needle: string): boolean {
  if (!values) return false;
  for (const v of Object.values(values)) {
    if (v !== null && v !== undefined && String(v).toLowerCase().includes(needle)) return true;
  }
  return false;
}

function dueSortMs(dueAt: string | null | undefined): number {
  if (!dueAt) return Number.POSITIVE_INFINITY;
  const ms = Date.parse(dueAt);
  return Number.isNaN(ms) ? Number.POSITIVE_INFINITY : ms;
}

function compareDue<T extends Pick<AgendaItemLike, "due_at">>(a: T, b: T): number {
  const am = dueSortMs(a.due_at);
  const bm = dueSortMs(b.due_at);
  if (am === bm) return 0;
  return am - bm;
}

function doneAtIso(item: Pick<AgendaItemLike, "purchase" | "completion">): string {
  return item.purchase?.purchased_at ?? item.completion?.completed_at ?? "";
}

/** Compute filter pill counts and filtered, time-bucketed groups for AgendaView. */
export function filterAndGroupAgenda<T extends AgendaItemLike>(
  items: T[],
  opts: {
    now: number;
    isDone: (item: T) => boolean;
    filter: AgendaFilter;
    query?: string;
    categoryField?: Field | null;
    categoryValue?: string;
    local?: boolean;
  },
): { counts: AgendaCounts; groups: AgendaGroup<T>[] } {
  const counts: AgendaCounts = { all: 0, today: 0, upcoming: 0, done: 0 };
  const buckets = new Map<AgendaBucketKey, T[]>();

  const needle = (opts.query ?? "").trim().toLowerCase();
  const catKey = opts.categoryField?.key ?? null;
  const catVal = (opts.categoryValue ?? "").trim();

  for (const item of items) {
    const done = opts.isDone(item);
    const bucket = bucketOfItem(item, { now: opts.now, done, local: opts.local });

    // Stable counts for the filter pills (independent of the active filter tab).
    if (!done) {
      counts.all++;
      if (bucket === "today") counts.today++;
      if (bucket === "tomorrow" || bucket === "this_week" || bucket === "later") counts.upcoming++;
    } else {
      counts.done++;
    }

    // Apply search + category filters
    if (needle) {
      const inText = item.text.toLowerCase().includes(needle);
      const inDetails = (item.details ?? "").toLowerCase().includes(needle);
      const inFields = fieldValueMatches(item.fields, needle);
      if (!inText && !inDetails && !inFields) continue;
    }
    if (catKey && catVal) {
      const raw = item.fields?.[catKey];
      if (raw === undefined || raw === null || String(raw).trim() !== catVal) continue;
    }

    // Apply active filter pill
    if (opts.filter === "today" && bucket !== "today") continue;
    if (opts.filter === "upcoming" && bucket !== "tomorrow" && bucket !== "this_week" && bucket !== "later") continue;
    if (opts.filter === "done" && bucket !== "done") continue;

    const list = buckets.get(bucket);
    if (list) list.push(item);
    else buckets.set(bucket, [item]);
  }

  const order: AgendaBucketKey[] = opts.filter === "done" ? ["done"] : [...OPEN_ORDER, "done"];
  const groups: AgendaGroup<T>[] = [];
  for (const key of order) {
    const list = buckets.get(key);
    if (!list?.length) continue;
    const sorted =
      key === "done"
        ? [...list].sort((a, b) => doneAtIso(b).localeCompare(doneAtIso(a)))
        : [...list].sort((a, b) => compareAgendaPriority(a, b, compareDue));
    groups.push({ key, label: BUCKET_LABELS[key], items: sorted });
  }

  return { counts, groups };
}
