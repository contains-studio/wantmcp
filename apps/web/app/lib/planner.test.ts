import assert from "node:assert/strict";
import { test } from "node:test";
import {
  PLANNER_TIME_OPTIONS,
  compareQuickTasks,
  computePlannerCounts,
  findTimeField,
  fitsInMinutes,
  highPriorityOption,
  isHighPriorityValue,
  itemDurationMinutes,
  itemTimeLabel,
  parseDurationMinutes,
  selectPlannerGroups,
  type PlannerItemLike,
} from "./planner.ts";
import type { Field } from "./types.ts";

// Fixed reference instant: Wednesday, December 2, 2026 at 12:00:00 UTC.
const NOW = Date.parse("2026-12-02T12:00:00Z");

function makeField(key: string, options: string[]): Field {
  return { key, type: "choice", options, key_by: "person" };
}

function makeItem(id: string, text: string, extra: Partial<PlannerItemLike> = {}): PlannerItemLike {
  return {
    id,
    text,
    details: "",
    due_at: null,
    fields: undefined,
    status: "open",
    purchase: null,
    completion: null,
    position: null,
    created_at: "2026-12-01T00:00:00Z",
    open_question: null,
    ...extra,
  };
}

const isDone = (item: PlannerItemLike) => item.status === "done" || item.completion != null;

test("highPriorityOption matches High, Urgent, Critical, P0, P1 (case-insensitive / trimmed) and returns null when none match", () => {
  assert.equal(highPriorityOption(makeField("priority", ["Low", "High"])), "High");
  assert.equal(highPriorityOption(makeField("priority", ["Normal", " urgent "])), "urgent");
  assert.equal(highPriorityOption(makeField("priority", ["CRITICAL", "Minor"])), "CRITICAL");
  assert.equal(highPriorityOption(makeField("priority", [" p0 ", "p2"])), "p0");
  assert.equal(highPriorityOption(makeField("priority", ["P2", "P1", "P3"])), "P1");

  assert.equal(highPriorityOption(makeField("priority", ["Low", "Normal"])), null);
  assert.equal(highPriorityOption(makeField("priority", ["Later", "Someday"])), null);
  assert.equal(highPriorityOption(makeField("priority", [])), null);
  assert.equal(highPriorityOption(null), null);
});

test("isHighPriorityValue checks high-priority values strictly without treating options[0] as high priority", () => {
  const lowNormalField = makeField("priority", ["Low", "Normal"]);

  assert.equal(isHighPriorityValue("Low", lowNormalField), false);
  assert.equal(isHighPriorityValue("Normal", lowNormalField), false);
  assert.equal(isHighPriorityValue("Later", makeField("priority", ["Later", "Someday"])), false);

  for (const val of ["High", "high", "  Urgent ", "CRITICAL", "p0", "P1"]) {
    assert.equal(isHighPriorityValue(val, lowNormalField), true);
    assert.equal(isHighPriorityValue(val), true);
  }

  for (const val of ["", "  ", null, undefined, 1, "P2", "Medium", "Low priority"]) {
    assert.equal(isHighPriorityValue(val, lowNormalField), false);
  }
});

test("computePlannerCounts excludes overdue items from Today and This Week, respects high-priority rule, and handles archived items", () => {
  const categoryField = makeField("category", ["Work", "Personal"]);
  const lowNormalPriority = makeField("priority", ["Low", "Normal"]);

  const items: PlannerItemLike[] = [
    makeItem("overdue", "Overdue task", { due_at: "2026-12-01T23:59:59Z", fields: { category: "Work", priority: "Low" } }),
    makeItem("today", "Today task", { due_at: "2026-12-02T23:59:59Z", fields: { category: "Work", priority: "Normal" } }),
    makeItem("week_end", "Day +6 task", { due_at: "2026-12-08T23:59:59Z", fields: { category: "Personal" } }),
    makeItem("later", "Day +7 task", { due_at: "2026-12-09T23:59:59Z" }),
    makeItem("someday", "Undated task"),
    makeItem("done", "Completed today", { due_at: "2026-12-02T23:59:59Z", status: "done" }),
    makeItem("archived_inline", "Archived in active array", { due_at: "2026-12-02T23:59:59Z", status: "archived" }),
  ];
  const archivedItems: PlannerItemLike[] = [
    makeItem("arch_1", "Archived item 1", { status: "archived", due_at: "2026-12-02T23:59:59Z" }),
    makeItem("arch_2", "Archived item 2", { status: "archived" }),
  ];

  const counts = computePlannerCounts(items, archivedItems, {
    now: NOW,
    isDone,
    groupByField: categoryField,
    priorityField: lowNormalPriority,
  });

  assert.equal(counts.today, 1);
  assert.equal(counts.week, 2);
  assert.equal(counts.all, 5);
  assert.equal(counts.inbox, 2);
  assert.equal(counts.someday, 1);
  assert.equal(counts.completed, 1);
  assert.equal(counts.archived, 2);
  assert.equal(counts.high_priority, 0);
  assert.deepEqual(counts.byLabel, { Work: 2, Personal: 1 });
});

test("selectPlannerGroups excludes overdue items from Today and This Week and handles archived items cleanly", () => {
  const categoryField = makeField("category", ["Work", "Personal"]);
  const lowNormalPriority = makeField("priority", ["Low", "Normal"]);

  const items: PlannerItemLike[] = [
    makeItem("overdue", "Overdue task", { due_at: "2026-12-01T23:59:59Z", fields: { priority: "Low" } }),
    makeItem("today", "Today task", { due_at: "2026-12-02T23:59:59Z", fields: { priority: "Normal" } }),
    makeItem("week_end", "Day +6 task", { due_at: "2026-12-08T23:59:59Z" }),
    makeItem("later", "Day +7 task", { due_at: "2026-12-09T23:59:59Z" }),
    makeItem("archived_inline", "Archived inline", { due_at: "2026-12-02T23:59:59Z", status: "archived" }),
  ];
  const archivedItems: PlannerItemLike[] = [
    makeItem("arch_1", "Archived 1", { status: "archived" }),
    makeItem("arch_2", "Archived 2", { status: "archived" }),
  ];

  const baseOpts = {
    now: NOW,
    isDone,
    groupByField: categoryField,
    priorityField: lowNormalPriority,
    query: "",
    filterMode: "all_open" as const,
    showAll: false,
    sort: "manual" as const,
    groupBy: "due" as const,
  };

  const todayRes = selectPlannerGroups(items, archivedItems, {
    ...baseOpts,
    selection: { kind: "smart", view: "today" },
  });
  assert.deepEqual(
    todayRes.visible.map((i) => i.id),
    ["today"],
  );

  const weekRes = selectPlannerGroups(items, archivedItems, {
    ...baseOpts,
    selection: { kind: "smart", view: "week" },
  });
  assert.deepEqual(
    weekRes.visible.map((i) => i.id),
    ["today", "week_end"],
  );

  const highPrioRes = selectPlannerGroups(items, archivedItems, {
    ...baseOpts,
    selection: { kind: "smart", view: "high_priority" },
  });
  assert.deepEqual(highPrioRes.visible, []);

  const archivedRes = selectPlannerGroups(items, archivedItems, {
    ...baseOpts,
    selection: { kind: "smart", view: "archived" },
  });
  assert.deepEqual(
    archivedRes.visible.map((i) => i.id),
    ["arch_1", "arch_2"],
  );
  assert.equal(archivedRes.completedInScope, 0);
  assert.equal(archivedRes.totalInScope, 2);
  assert.deepEqual(
    archivedRes.groups.map((g) => ({ key: g.key, label: g.label, ids: g.items.map((i) => i.id) })),
    [{ key: "all", label: "Archived", ids: ["arch_1", "arch_2"] }],
  );
});

test("findTimeField, parseDurationMinutes, and SPEC 50 task duration rules match word for word", () => {
  assert.deepEqual(PLANNER_TIME_OPTIONS, ["5 min", "15 min", "30 min", "1 hr", "Longer"]);

  const multiTime = { key: "time", type: "choice", options: ["5 min", "15 min"], key_by: "person" } as unknown as Field;
  assert.equal(findTimeField([makeField("category", ["Work"]), { ...multiTime, type: "number" }]), null);
  assert.equal(findTimeField([makeField("duration", ["Quick", "Long"])])?.key, "duration");
  assert.equal(findTimeField([makeField("takes", ["5 min"]), makeField("time", ["15 min"])])?.key, "takes");

  assert.equal(parseDurationMinutes("5 min"), 5);
  assert.equal(parseDurationMinutes("  15 mins "), 15);
  assert.equal(parseDurationMinutes("1 hr"), 60);
  assert.equal(parseDurationMinutes("1.5 hours"), 90);
  assert.equal(parseDurationMinutes("Half an hour"), 30);
  assert.equal(parseDurationMinutes("half hour"), 30);
  assert.equal(parseDurationMinutes("Quick"), 5);
  assert.equal(parseDurationMinutes("Longer"), Number.POSITIVE_INFINITY);
  assert.equal(parseDurationMinutes("0 min"), null);
  assert.equal(parseDurationMinutes("TBD"), null);
  assert.equal(parseDurationMinutes(""), null);
  assert.equal(parseDurationMinutes(null), null);
  assert.equal(parseDurationMinutes(5), null);

  const timeField = makeField("time", ["Wait", ...PLANNER_TIME_OPTIONS]);
  // Never treats options[0] as 5 min.
  const unrecognized = makeItem("u", "Untimed", { fields: { time: "Wait" } });
  assert.equal(itemDurationMinutes(unrecognized, [timeField]), null);
  assert.equal(itemTimeLabel(unrecognized, [timeField]), null);
  assert.equal(fitsInMinutes(unrecognized, 15, { isDone, fields: [timeField] }), false);

  // Explicit Longer overrides Quick tag in multi tags.
  const longerWithQuickTag = makeItem("lq", "Slow task", {
    fields: { time: "Longer", tags: ["Quick"] as unknown as never },
  });
  assert.equal(itemDurationMinutes(longerWithQuickTag, [timeField]), Number.POSITIVE_INFINITY);
  assert.equal(itemTimeLabel(longerWithQuickTag, [timeField]), "Longer");
  assert.equal(fitsInMinutes(longerWithQuickTag, 15, { isDone, fields: [timeField] }), false);

  // Conflicting multi tags pick the maximum parsed duration.
  const conflictingTags = makeItem("ct", "Tagged task", {
    fields: { tags: ["5 min", "30 min"] as unknown as never },
  });
  assert.equal(itemDurationMinutes(conflictingTags, []), 30);
  assert.equal(itemTimeLabel(conflictingTags, []), "30 min");
  assert.equal(fitsInMinutes(conflictingTags, 5, { isDone, fields: [] }), false);
  assert.equal(fitsInMinutes(conflictingTags, 15, { isDone, fields: [] }), false);

  // Waiting on you fits 5 min unless explicitly timed longer.
  const waitingUntimed = makeItem("w1", "Answer owner question", { status: "waiting_on_owner" });
  assert.equal(fitsInMinutes(waitingUntimed, 5, { isDone, fields: [timeField] }), true);
  assert.equal(fitsInMinutes(waitingUntimed, 15, { isDone, fields: [timeField] }), true);

  const waitingLong = makeItem("w2", "Timed waiting item", { status: "waiting_on_owner", fields: { time: "30 min" } });
  assert.equal(fitsInMinutes(waitingLong, 5, { isDone, fields: [timeField] }), false);
  assert.equal(fitsInMinutes(waitingLong, 15, { isDone, fields: [timeField] }), false);

  // Done & archived excluded even when tagged 5 min.
  assert.equal(fitsInMinutes(makeItem("d", "Done", { status: "done", fields: { time: "5 min" } }), 15, { isDone, fields: [timeField] }), false);
  assert.equal(fitsInMinutes(makeItem("a", "Arch", { status: "archived", fields: { time: "5 min" } }), 15, { isDone, fields: [timeField] }), false);
});

test("selectPlannerGroups quick_5 and quick_15 filters fit and rank due soonest -> High priority -> waiting -> oldest", () => {
  const categoryField = makeField("category", ["Work"]);
  const priorityField = makeField("priority", ["High", "Medium", "Low"]);
  const timeField = makeField("time", [...PLANNER_TIME_OPTIONS]);
  const fields = [categoryField, priorityField, timeField];

  const items: PlannerItemLike[] = [
    makeItem("older_undated", "Older undated 5m", { created_at: "2026-12-01T00:00:00Z", fields: { time: "5 min" } }),
    makeItem("waiting_undated", "Waiting question", { created_at: "2026-12-02T00:00:00Z", status: "waiting_on_owner" }),
    makeItem("high_undated", "High priority 5m", { created_at: "2026-12-03T00:00:00Z", fields: { priority: "High", time: "5 min" } }),
    makeItem("due_soon", "Due tomorrow 15m", { due_at: "2026-12-03T12:00:00Z", created_at: "2026-12-04T00:00:00Z", fields: { time: "15 min" } }),
    makeItem("too_long", "Big task 30m", { due_at: "2026-12-02T12:00:00Z", fields: { time: "30 min" } }),
  ];

  // Verify direct comparator ordering as well.
  const ranked = [items[0], items[1], items[2], items[3]].sort((a, b) => compareQuickTasks(a, b, { priorityField }));
  assert.deepEqual(ranked.map((i) => i.id), ["due_soon", "high_undated", "waiting_undated", "older_undated"]);

  const base = {
    selection: { kind: "smart" as const, view: "all" as const },
    now: NOW,
    isDone,
    fields,
    groupByField: categoryField,
    priorityField,
    query: "",
    showAll: false,
    sort: "manual" as const,
    groupBy: "none" as const,
  };

  const quick5 = selectPlannerGroups(items, [], { ...base, filterMode: "quick_5" });
  assert.deepEqual(quick5.visible.map((i) => i.id), ["high_undated", "waiting_undated", "older_undated"]);

  const quick15 = selectPlannerGroups(items, [], { ...base, filterMode: "quick_15" });
  assert.deepEqual(quick15.visible.map((i) => i.id), ["due_soon", "high_undated", "waiting_undated", "older_undated"]);
});
