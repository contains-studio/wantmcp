import { dayDiff, itemDueDayKey } from "./agenda.ts";
import { toDayKey } from "./calendar.ts";
import { compareAgendaPriority } from "./reorder.ts";
import type { Field, Item } from "./types.ts";

export type PlannerSmartView =
  | "inbox"
  | "today"
  | "week"
  | "all"
  | "high_priority"
  | "waiting"
  | "someday"
  | "completed"
  | "archived"
  | "calendar";

export type PlannerNavSelection =
  | { kind: "smart"; view: PlannerSmartView }
  | { kind: "label"; value: string };

export type PlannerSort = "manual" | "due" | "priority" | "added";
export type PlannerGroupBy = "label" | "due" | "priority" | "status" | "none";
export type PlannerFilterMode = "all_open" | "overdue" | "waiting" | "has_due";

export type PlannerItemLike = Pick<
  Item,
  "id" | "text" | "details" | "due_at" | "fields" | "status" | "purchase" | "completion" | "position" | "created_at" | "open_question"
>;

export interface PlannerGroup<T> {
  key: string;
  label: string;
  items: T[];
}

export interface PlannerCounts {
  inbox: number;
  today: number;
  week: number;
  all: number;
  high_priority: number;
  waiting: number;
  someday: number;
  completed: number;
  archived: number;
  byLabel: Record<string, number>;
}

/** Deterministic tone index (0..5) for a planner label, matching `.pl-tone-0`..`.pl-tone-5`. */
export function plannerLabelTone(label: string): number {
  const s = label.trim().toLowerCase();
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 6;
}

/** Find the Priority choice field if the list has one. */
export function findPriorityField(fields: Field[] | undefined): Field | null {
  const choices = (fields ?? []).filter((f) => f.type === "choice");
  return choices.find((f) => /^(priority|urgency)$/i.test(f.key)) ?? null;
}

/** Determine which option(s) represent "High Priority" on a priority field. */
export function highPriorityOption(priorityField: Field | null): string | null {
  if (!priorityField || !priorityField.options.length) return null;
  const match = priorityField.options.find((o) => /^(high|urgent|critical|p0|p1)$/i.test(o.trim()));
  return match ?? priorityField.options[0] ?? null;
}

export function isHighPriorityValue(val: unknown, priorityField: Field | null): boolean {
  if (typeof val !== "string" || !val.trim()) return false;
  const v = val.trim().toLowerCase();
  if (/^(high|urgent|critical|p0|p1)$/.test(v)) return true;
  const hi = highPriorityOption(priorityField);
  return hi !== null && v === hi.trim().toLowerCase();
}

export function isWaitingItem(item: Pick<PlannerItemLike, "status" | "open_question">): boolean {
  return item.status === "waiting_on_owner" || item.open_question != null;
}

export function itemFieldString(item: Pick<PlannerItemLike, "fields">, key: string | null | undefined): string {
  if (!key || !item.fields) return "";
  const v = item.fields[key];
  return typeof v === "string" ? v.trim() : "";
}

/** Compute live sidebar counts across all Smart Views and Labels. */
export function computePlannerCounts<T extends PlannerItemLike>(
  items: T[],
  archivedItems: T[],
  opts: {
    now: number;
    local?: boolean;
    isDone: (item: T) => boolean;
    groupByField: Field | null;
    priorityField: Field | null;
  },
): PlannerCounts {
  const todayKey = toDayKey(opts.now, { local: opts.local });
  const counts: PlannerCounts = {
    inbox: 0,
    today: 0,
    week: 0,
    all: 0,
    high_priority: 0,
    waiting: 0,
    someday: 0,
    completed: 0,
    archived: archivedItems.length,
    byLabel: {},
  };

  if (opts.groupByField) {
    for (const o of opts.groupByField.options) counts.byLabel[o] = 0;
  }

  for (const item of items) {
    if (item.status === "archived") continue;
    const done = opts.isDone(item);
    if (done) {
      counts.completed++;
      continue;
    }
    counts.all++;
    const lbl = itemFieldString(item, opts.groupByField?.key);
    if (!lbl) {
      counts.inbox++;
    } else {
      counts.byLabel[lbl] = (counts.byLabel[lbl] ?? 0) + 1;
    }

    const dueKey = itemDueDayKey(item.due_at, { local: opts.local });
    if (!dueKey) {
      counts.someday++;
    } else {
      const diff = dayDiff(dueKey, todayKey);
      if (diff === 0) counts.today++;
      if (diff >= 0 && diff <= 6) counts.week++;
    }

    if (opts.priorityField && isHighPriorityValue(item.fields?.[opts.priorityField.key], opts.priorityField)) {
      counts.high_priority++;
    }
    if (isWaitingItem(item)) {
      counts.waiting++;
    }
  }

  return counts;
}

/** Contextual date range string for Today / This Week headers. */
export function plannerDateRange(
  view: PlannerSmartView,
  now: number,
  opts: { local?: boolean } = {},
): string | null {
  const tz = opts.local ? undefined : "UTC";
  if (view === "today") {
    return new Date(now).toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
      ...(tz ? { timeZone: tz } : {}),
    });
  }
  if (view === "week") {
    const start = new Date(now);
    const end = new Date(now + 6 * 86_400_000);
    const fmt = (d: Date) =>
      d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        ...(tz ? { timeZone: tz } : {}),
      });
    return `${fmt(start)} – ${fmt(end)}`;
  }
  return null;
}

function priorityRank(item: PlannerItemLike, priorityField: Field | null): number {
  if (!priorityField) return 999;
  const val = itemFieldString(item, priorityField.key);
  if (!val) return 999;
  const idx = priorityField.options.findIndex((o) => o.toLowerCase() === val.toLowerCase());
  if (idx >= 0) return idx;
  if (/^(high|urgent|critical|p0|p1)$/i.test(val)) return 0;
  if (/^(medium|med|normal|p2)$/i.test(val)) return 1;
  if (/^(low|minor|p3)$/i.test(val)) return 2;
  return 50;
}

function dueMs(dueAt: string | null | undefined): number {
  if (!dueAt) return Number.POSITIVE_INFINITY;
  const ms = Date.parse(dueAt);
  return Number.isNaN(ms) ? Number.POSITIVE_INFINITY : ms;
}

/** Filter, sort, and group items for the active Planner view. */
export function selectPlannerGroups<T extends PlannerItemLike>(
  items: T[],
  archivedItems: T[],
  opts: {
    selection: PlannerNavSelection;
    now: number;
    local?: boolean;
    isDone: (item: T) => boolean;
    groupByField: Field | null;
    priorityField: Field | null;
    query: string;
    filterMode: PlannerFilterMode;
    showAll: boolean;
    sort: PlannerSort;
    groupBy: PlannerGroupBy;
  },
): { visible: T[]; groups: PlannerGroup<T>[]; completedInScope: number; totalInScope: number } {
  const todayKey = toDayKey(opts.now, { local: opts.local });
  const needle = opts.query.trim().toLowerCase();

  // 1. Scope by sidebar selection
  let scoped: T[];
  if (opts.selection.kind === "smart" && opts.selection.view === "archived") {
    scoped = [...archivedItems];
  } else {
    const active = items.filter((i) => i.status !== "archived");
    if (opts.selection.kind === "label") {
      const target = opts.selection.value;
      scoped = active.filter((i) => itemFieldString(i, opts.groupByField?.key) === target);
    } else {
      switch (opts.selection.view) {
        case "completed":
          scoped = active.filter((i) => opts.isDone(i));
          break;
        case "inbox":
          scoped = active.filter((i) => !itemFieldString(i, opts.groupByField?.key));
          break;
        case "today":
          scoped = active.filter((i) => {
            const dk = itemDueDayKey(i.due_at, { local: opts.local });
            return dk !== null && dayDiff(dk, todayKey) === 0;
          });
          break;
        case "week":
          scoped = active.filter((i) => {
            const dk = itemDueDayKey(i.due_at, { local: opts.local });
            if (dk === null) return false;
            const diff = dayDiff(dk, todayKey);
            return diff >= 0 && diff <= 6;
          });
          break;
        case "high_priority":
          scoped = active.filter((i) => isHighPriorityValue(i.fields?.[opts.priorityField?.key ?? ""], opts.priorityField));
          break;
        case "waiting":
          scoped = active.filter((i) => isWaitingItem(i));
          break;
        case "someday":
          scoped = active.filter((i) => !itemDueDayKey(i.due_at, { local: opts.local }));
          break;
        case "all":
        case "calendar":
        default:
          scoped = active;
          break;
      }
    }
  }

  const isCompletedView = opts.selection.kind === "smart" && opts.selection.view === "completed";
  const isArchivedView = opts.selection.kind === "smart" && opts.selection.view === "archived";

  const totalInScope = scoped.length;
  const completedInScope = isArchivedView ? 0 : scoped.filter((i) => opts.isDone(i)).length;

  // 2. Apply showAll / open filter, filterMode, and search query
  const filtered = scoped.filter((item) => {
    const done = opts.isDone(item);
    if (!isCompletedView && !isArchivedView && !opts.showAll && done) return false;

    if (opts.filterMode === "overdue") {
      const dk = itemDueDayKey(item.due_at, { local: opts.local });
      if (!dk || dayDiff(dk, todayKey) >= 0 || done) return false;
    } else if (opts.filterMode === "waiting") {
      if (!isWaitingItem(item)) return false;
    } else if (opts.filterMode === "has_due") {
      if (!item.due_at) return false;
    }

    if (needle) {
      const inText = item.text.toLowerCase().includes(needle);
      const inDetails = (item.details ?? "").toLowerCase().includes(needle);
      const inFields = item.fields
        ? Object.values(item.fields).some((v) => v != null && String(v).toLowerCase().includes(needle))
        : false;
      if (!inText && !inDetails && !inFields) return false;
    }
    return true;
  });

  // 3. Sort
  const compareDue = (a: T, b: T) => dueMs(a.due_at) - dueMs(b.due_at);
  const sorted = [...filtered].sort((a, b) => {
    if (opts.sort === "due") {
      const d = compareDue(a, b);
      if (d !== 0) return d;
      return compareAgendaPriority(a, b, compareDue);
    }
    if (opts.sort === "priority") {
      const d = priorityRank(a, opts.priorityField) - priorityRank(b, opts.priorityField);
      if (d !== 0) return d;
      return compareDue(a, b);
    }
    if (opts.sort === "added") {
      return b.created_at.localeCompare(a.created_at);
    }
    return compareAgendaPriority(a, b, compareDue);
  });

  // 4. Group
  if (opts.groupBy === "none" || isArchivedView || isCompletedView) {
    const label = isArchivedView ? "Archived" : isCompletedView ? "Completed" : "Tasks";
    return {
      visible: sorted,
      groups: sorted.length ? [{ key: "all", label, items: sorted }] : [],
      completedInScope,
      totalInScope,
    };
  }

  const map = new Map<string, { label: string; items: T[]; order: number }>();
  const push = (key: string, label: string, order: number, item: T) => {
    const existing = map.get(key);
    if (existing) existing.items.push(item);
    else map.set(key, { label, items: [item], order });
  };

  for (const item of sorted) {
    if (opts.groupBy === "label") {
      const lbl = itemFieldString(item, opts.groupByField?.key);
      if (lbl) {
        const idx = opts.groupByField ? opts.groupByField.options.indexOf(lbl) : -1;
        push(`label:${lbl}`, lbl, idx >= 0 ? idx : 500, item);
      } else {
        push("label:__none__", "No label", 999, item);
      }
    } else if (opts.groupBy === "due") {
      if (opts.isDone(item)) {
        push("due:done", "Completed", 900, item);
      } else {
        const dk = itemDueDayKey(item.due_at, { local: opts.local });
        if (!dk) push("due:none", "No date", 500, item);
        else {
          const diff = dayDiff(dk, todayKey);
          if (diff < 0) push("due:overdue", "Overdue", 0, item);
          else if (diff === 0) push("due:today", "Today", 1, item);
          else if (diff === 1) push("due:tomorrow", "Tomorrow", 2, item);
          else if (diff <= 6) push("due:week", "This Week", 3, item);
          else push("due:later", "Later", 4, item);
        }
      }
    } else if (opts.groupBy === "priority") {
      const val = itemFieldString(item, opts.priorityField?.key);
      if (val) {
        push(`prio:${val}`, val, priorityRank(item, opts.priorityField), item);
      } else {
        push("prio:__none__", "No priority", 999, item);
      }
    } else if (opts.groupBy === "status") {
      const st = item.status ?? (opts.isDone(item) ? "done" : "open");
      const meta: Record<string, [string, number]> = {
        waiting_on_owner: ["Waiting on you", 0],
        in_progress: ["In progress", 1],
        open: ["Open", 2],
        done: ["Done", 3],
        archived: ["Archived", 4],
      };
      const [label, order] = meta[st] ?? [st, 10];
      push(`status:${st}`, label, order, item);
    }
  }

  const groups = [...map.entries()]
    .sort((a, b) => a[1].order - b[1].order)
    .map(([key, g]) => ({ key, label: g.label, items: g.items }));

  return { visible: sorted, groups, completedInScope, totalInScope };
}
