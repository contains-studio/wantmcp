import { localTzOffset } from "./due.ts";
import { fieldName } from "./fields.ts";
import { dueInputParts, hasDueTime } from "./format.ts";
import type { Field, FieldValue, Item } from "./types.ts";

const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;
const DAY_RE = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

const pad2 = (n: number) => String(n).padStart(2, "0");

export type CalendarItemLike = Pick<Item, "id" | "text" | "due_at" | "fields" | "status" | "purchase"> & {
  pending_review?: boolean;
};

export type CalendarEntry = {
  /** Unique key per occurrence (an item can have both due_at and a date custom field). */
  id: string;
  itemId: string;
  text: string;
  /** "YYYY-MM-DD" */
  dayKey: string;
  /** ISO 8601 timestamp when sourced from item.due_at; null for date custom fields. */
  dueAt: string | null;
  hasTime: boolean;
  sortMs: number;
  overdue: boolean;
  done: boolean;
  /** Custom date field key when sourced from a date field; null for due_at. */
  fieldKey: string | null;
  /** Custom date field display name when sourced from a date field; null for due_at. */
  fieldLabel: string | null;
  /** Up to 2 quiet choice-field labels on the item. */
  otherLabels: string[];
  /** Outsider item awaiting writer review. */
  pendingReview: boolean;
};

export type CalendarCell = {
  dayKey: string;
  dayNum: number;
  inMonth: boolean;
  weekday: number; // 0 = Sun .. 6 = Sat
};

/** Format a Date or epoch ms as "YYYY-MM-DD" (UTC by default, local when opts.local is true). */
export function toDayKey(ms: number, opts: { local?: boolean } = {}): string {
  const d = new Date(ms);
  if (opts.local) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

function isValidDateString(v: FieldValue | undefined): v is string {
  if (typeof v !== "string") return false;
  const trimmed = v.trim();
  const m = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const da = Number(m[3]);
  const d = new Date(Date.UTC(y, mo - 1, da));
  return d.getUTCFullYear() === y && d.getUTCMonth() === mo - 1 && d.getUTCDate() === da;
}

/** Whether a list has at least one active (non-archived) item with a due_at or a populated date custom field. */
export function hasDatedItems(items: CalendarItemLike[], fields?: Field[], opts: { includeArchived?: boolean } = {}): boolean {
  const dateFields = (fields ?? []).filter((f) => f.type === "date");
  for (const item of items) {
    if (!opts.includeArchived && item.status === "archived") continue;
    if (item.due_at && !Number.isNaN(Date.parse(item.due_at))) return true;
    if (dateFields.length && item.fields) {
      for (const f of dateFields) {
        if (isValidDateString(item.fields[f.key])) return true;
      }
    }
  }
  return false;
}

/** Extract calendar entries from non-archived items (due_at + populated date custom fields), undated items, and overdue entries. */
export function extractCalendarEntries<T extends CalendarItemLike>(
  items: T[],
  fields: Field[] | undefined,
  opts: { now: number; isDone: (item: T) => boolean; local?: boolean; includeArchived?: boolean },
): { entries: CalendarEntry[]; undatedCount: number; undatedItems: T[]; overdueEntries: CalendarEntry[] } {
  const allFields = fields ?? [];
  const dateFields = allFields.filter((f) => f.type === "date");
  const choiceFields = allFields.filter((f) => f.type === "choice");
  const todayKey = toDayKey(opts.now, { local: opts.local });

  const entries: CalendarEntry[] = [];
  const undatedItems: T[] = [];
  const overdueEntries: CalendarEntry[] = [];

  for (const item of items) {
    if (!opts.includeArchived && item.status === "archived") continue;
    const done = opts.isDone(item);
    const pendingReview = Boolean(item.pending_review);
    const otherLabels: string[] = [];
    if (choiceFields.length && item.fields) {
      for (const cf of choiceFields) {
        const val = item.fields[cf.key];
        if (typeof val === "string" && val.trim()) {
          otherLabels.push(val.trim());
          if (otherLabels.length >= 2) break;
        }
      }
    }

    let countForItem = 0;

    if (item.due_at && !Number.isNaN(Date.parse(item.due_at))) {
      const ms = Date.parse(item.due_at);
      const timed = hasDueTime(item.due_at);
      const dayKey = timed && opts.local ? toDayKey(ms, { local: true }) : item.due_at.slice(0, 10);
      const entry: CalendarEntry = {
        id: `${item.id}:due`,
        itemId: item.id,
        text: item.text,
        dayKey,
        dueAt: item.due_at,
        hasTime: timed,
        sortMs: timed ? ms : Number.POSITIVE_INFINITY,
        overdue: !done && ms < opts.now,
        done,
        fieldKey: null,
        fieldLabel: null,
        otherLabels,
        pendingReview,
      };
      entries.push(entry);
      if (!done && dayKey < todayKey) overdueEntries.push(entry);
      countForItem++;
    }

    if (dateFields.length && item.fields) {
      for (const df of dateFields) {
        const val = item.fields[df.key];
        if (isValidDateString(val)) {
          entries.push({
            id: `${item.id}:field:${df.key}`,
            itemId: item.id,
            text: item.text,
            dayKey: val.trim().slice(0, 10),
            dueAt: null,
            hasTime: false,
            sortMs: Number.POSITIVE_INFINITY,
            overdue: false,
            done,
            fieldKey: df.key,
            fieldLabel: fieldName(df.key),
            otherLabels,
            pendingReview,
          });
          countForItem++;
        }
      }
    }

    if (countForItem === 0) undatedItems.push(item);
  }

  // Sort overdue entries oldest day first, then sortDayEntries within each day.
  const sortedOverdue = [...new Set(overdueEntries.map((e) => e.dayKey))]
    .sort()
    .flatMap((d) => sortDayEntries(overdueEntries.filter((e) => e.dayKey === d)));

  return { entries, undatedCount: undatedItems.length, undatedItems, overdueEntries: sortedOverdue };
}

/** Sort calendar entries within a day: timed chronologically first, then all-day due_at, then date custom fields. */
export function sortDayEntries(entries: CalendarEntry[]): CalendarEntry[] {
  return [...entries].sort((a, b) => {
    if (a.hasTime !== b.hasTime) return a.hasTime ? -1 : 1;
    if (a.hasTime && b.hasTime && a.sortMs !== b.sortMs) return a.sortMs - b.sortMs;
    const aField = a.fieldLabel !== null;
    const bField = b.fieldLabel !== null;
    if (aField !== bField) return aField ? 1 : -1;
    return a.text.localeCompare(b.text);
  });
}

/**
 * Smart default month ("YYYY-MM") when ?month= is omitted:
 * 1. Current month if it has at least one dated entry;
 * 2. Else the month of the earliest upcoming open dated entry;
 * 3. Else the month of the most recent dated entry;
 * 4. Else current month.
 */
export function defaultCalendarMonth(entries: CalendarEntry[], now: number, opts: { local?: boolean } = {}): string {
  const todayKey = toDayKey(now, opts);
  const currentMonth = todayKey.slice(0, 7);
  if (!entries.length) return currentMonth;

  if (entries.some((e) => e.dayKey.slice(0, 7) === currentMonth)) {
    return currentMonth;
  }

  const upcomingOpen = entries
    .filter((e) => !e.done && e.dayKey >= todayKey)
    .sort((a, b) => a.dayKey.localeCompare(b.dayKey));
  if (upcomingOpen.length > 0) {
    return upcomingOpen[0]!.dayKey.slice(0, 7);
  }

  const recent = [...entries].sort((a, b) => b.dayKey.localeCompare(a.dayKey));
  if (recent.length > 0) {
    return recent[0]!.dayKey.slice(0, 7);
  }

  return currentMonth;
}

/** Validate a ?month=YYYY-MM query param; returns null if invalid. */
export function parseMonthParam(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  return MONTH_RE.test(trimmed) ? trimmed : null;
}

/** Validate a ?day=YYYY-MM-DD query param; returns null if invalid. */
export function parseDayParam(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!DAY_RE.test(trimmed)) return null;
  const [y, m, d] = trimmed.split("-").map(Number);
  const check = new Date(Date.UTC(y!, m! - 1, d!));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m! - 1 || check.getUTCDate() !== d) return null;
  return trimmed;
}

/** Shift a "YYYY-MM" string by `delta` months. */
export function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y!, m! - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}`;
}

/** Human-readable month heading, e.g. "December 2026". SSR-safe and ICU-independent. */
export function monthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return `${MONTHS_LONG[m! - 1]} ${y}`;
}

/** Month name for compact headings, e.g. "December". */
export function monthShortName(ym: string): string {
  const [, m] = ym.split("-").map(Number);
  return MONTHS_LONG[m! - 1]!;
}

/** Human-readable day label from "YYYY-MM-DD", e.g. "Tue 15 Dec". SSR-safe and ICU-independent. */
export function dayHeading(dayKey: string): string {
  const [y, m, d] = dayKey.split("-").map(Number);
  const dow = new Date(Date.UTC(y!, m! - 1, d!, 12)).getUTCDay();
  return `${WEEKDAYS_SHORT[dow]} ${d} ${MONTHS_SHORT[m! - 1]}`;
}

/** Full accessible day label from "YYYY-MM-DD", e.g. "Tuesday, 15 December 2026". */
export function dayAccessibleLabel(dayKey: string): string {
  const [y, m, d] = dayKey.split("-").map(Number);
  const dow = new Date(Date.UTC(y!, m! - 1, d!, 12)).getUTCDay();
  return `${WEEKDAYS_LONG[dow]}, ${d} ${MONTHS_LONG[m! - 1]} ${y}`;
}

/** Build the Sunday-to-Saturday month grid (35 or 42 cells) for "YYYY-MM". */
export function buildMonthGrid(ym: string): CalendarCell[] {
  const [y, m] = ym.split("-").map(Number);
  const firstDow = new Date(Date.UTC(y!, m! - 1, 1)).getUTCDay(); // 0 = Sun
  const daysInMonth = new Date(Date.UTC(y!, m!, 0)).getUTCDate();
  const totalCells = firstDow + daysInMonth <= 35 ? 35 : 42;
  const startMs = Date.UTC(y!, m! - 1, 1 - firstDow);

  const cells: CalendarCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const d = new Date(startMs + i * 86_400_000);
    const cy = d.getUTCFullYear();
    const cm = d.getUTCMonth() + 1;
    const cd = d.getUTCDate();
    const dayKey = `${cy}-${pad2(cm)}-${pad2(cd)}`;
    cells.push({
      dayKey,
      dayNum: cd,
      inMonth: cy === y && cm === m,
      weekday: i % 7,
    });
  }
  return cells;
}

/** Shift a "YYYY-MM-DD" day string by `deltaDays` using pure UTC date math. */
export function shiftDay(dayKey: string, deltaDays: number): string {
  const [y, m, d] = dayKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y!, m! - 1, d! + deltaDays));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

/**
 * Default selected day ("YYYY-MM-DD") for first-class Calendar layout when ?day= is omitted:
 * 1. Today when viewing the current month;
 * 2. Else the earliest open entry's day in `activeMonth`;
 * 3. Else the earliest entry's day in `activeMonth`;
 * 4. Else the 1st of `activeMonth`.
 */
export function defaultSelectedDay(entries: CalendarEntry[], activeMonth: string, todayKey: string): string {
  if (todayKey.slice(0, 7) === activeMonth) return todayKey;
  const inMonth = entries.filter((e) => e.dayKey.slice(0, 7) === activeMonth).sort((a, b) => a.dayKey.localeCompare(b.dayKey));
  const open = inMonth.find((e) => !e.done);
  if (open) return open.dayKey;
  if (inMonth.length > 0) return inMonth[0]!.dayKey;
  return `${activeMonth}-01`;
}

/** Heading pair for a chosen day in Calendar layout ("Today" / "Sun 6 Dec", "Tomorrow", "Yesterday", or weekday + date). */
export function relativeDayHeading(dayKey: string, todayKey: string): { primary: string; secondary: string } {
  const toUtcDayMs = (k: string) => {
    const [y, m, d] = k.split("-").map(Number);
    return Date.UTC(y!, m! - 1, d!);
  };
  const diff = Math.round((toUtcDayMs(dayKey) - toUtcDayMs(todayKey)) / 86_400_000);
  if (diff === 0) return { primary: "Today", secondary: dayHeading(dayKey) };
  if (diff === 1) return { primary: "Tomorrow", secondary: dayHeading(dayKey) };
  if (diff === -1) return { primary: "Yesterday", secondary: dayHeading(dayKey) };
  const [y, m, d] = dayKey.split("-").map(Number);
  const dow = new Date(Date.UTC(y!, m! - 1, d!, 12)).getUTCDay();
  const primary = WEEKDAYS_LONG[dow]!;
  const sameYear = dayKey.slice(0, 4) === todayKey.slice(0, 4);
  const secondary = sameYear ? `${d} ${MONTHS_SHORT[m! - 1]}` : `${d} ${MONTHS_SHORT[m! - 1]} ${y}`;
  return { primary, secondary };
}

/**
 * Build form fields (`due_at`, `due_time`, `due_tz_offset`) to move an item's `due_at` to `targetDayKey`
 * (keeping any existing time of day) or clear it when `targetDayKey` is null.
 */
export function rescheduleDueAt(
  existingDueAt: string | null | undefined,
  targetDayKey: string | null,
  opts: { local?: boolean } = {},
): { due_at: string; due_time: string; due_tz_offset: string } {
  if (!targetDayKey) return { due_at: "", due_time: "", due_tz_offset: "" };
  if (existingDueAt && hasDueTime(existingDueAt)) {
    const time = dueInputParts(existingDueAt, { local: opts.local }).time;
    const tz = opts.local ? String(localTzOffset(targetDayKey, time)) : "0";
    return { due_at: targetDayKey, due_time: time, due_tz_offset: tz };
  }
  return { due_at: targetDayKey, due_time: "", due_tz_offset: "" };
}

const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
] as const;
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
const WEEKDAYS_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
export const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
export const WEEKDAYS_NARROW = ["S", "M", "T", "W", "T", "F", "S"] as const;
