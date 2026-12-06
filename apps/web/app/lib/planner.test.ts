import assert from "node:assert/strict";
import { test } from "node:test";
import {
  computePlannerCounts,
  highPriorityOption,
  isHighPriorityValue,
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
