import assert from "node:assert/strict";
import { test } from "node:test";
import {
  agendaDateHeading,
  agendaPillTone,
  bucketOfItem,
  dayDiff,
  filterAndGroupAgenda,
  formatAgendaDuePill,
  itemChoiceLabels,
  pickCategoryField,
  type AgendaItemLike,
} from "./agenda.ts";
import type { Field } from "./types.ts";

// Fixed reference instant: Wednesday, December 2, 2026 at 12:00:00 UTC.
const NOW = Date.parse("2026-12-02T12:00:00Z");

function makeItem(id: string, text: string, extra: Partial<AgendaItemLike> = {}): AgendaItemLike {
  return {
    id,
    text,
    details: "",
    due_at: null,
    status: "open",
    purchase: null,
    completion: null,
    ...extra,
  };
}

const CATEGORY_FIELD: Field = {
  key: "category",
  type: "choice",
  options: ["Errands", "Phone calls", "Gifts"],
  key_by: "person",
};

test("agendaDateHeading formats editorial weekday, month, day in UTC", () => {
  assert.equal(agendaDateHeading(NOW), "Wednesday, December 2");
});

test("dayDiff computes exact signed whole-day differences", () => {
  assert.equal(dayDiff("2026-12-01", "2026-12-02"), -1);
  assert.equal(dayDiff("2026-12-02", "2026-12-02"), 0);
  assert.equal(dayDiff("2026-12-03", "2026-12-02"), 1);
  assert.equal(dayDiff("2026-12-08", "2026-12-02"), 6);
  assert.equal(dayDiff("2026-12-09", "2026-12-02"), 7);
});

test("bucketOfItem classifies overdue, today, tomorrow, this_week, later, no_date, and done", () => {
  assert.equal(bucketOfItem(makeItem("1", "a", { due_at: "2026-12-01T23:59:59Z" }), { now: NOW, done: false }), "overdue");
  assert.equal(bucketOfItem(makeItem("2", "b", { due_at: "2026-12-02T23:59:59Z" }), { now: NOW, done: false }), "today");
  assert.equal(bucketOfItem(makeItem("3", "c", { due_at: "2026-12-03T23:59:59Z" }), { now: NOW, done: false }), "tomorrow");
  assert.equal(bucketOfItem(makeItem("4", "d", { due_at: "2026-12-04T23:59:59Z" }), { now: NOW, done: false }), "this_week");
  assert.equal(bucketOfItem(makeItem("5", "e", { due_at: "2026-12-08T23:59:59Z" }), { now: NOW, done: false }), "this_week");
  assert.equal(bucketOfItem(makeItem("6", "f", { due_at: "2026-12-09T23:59:59Z" }), { now: NOW, done: false }), "later");
  assert.equal(bucketOfItem(makeItem("7", "g", { due_at: null }), { now: NOW, done: false }), "no_date");
  assert.equal(bucketOfItem(makeItem("8", "h", { due_at: "2026-12-02T23:59:59Z" }), { now: NOW, done: true }), "done");
});

test("formatAgendaDuePill formats labels, clock times, and urgent flags", () => {
  assert.deepEqual(formatAgendaDuePill("2026-12-01T23:59:59Z", { now: NOW, done: false }), { label: "Overdue", urgent: true });
  assert.deepEqual(formatAgendaDuePill("2026-12-02T23:59:59Z", { now: NOW, done: false }), { label: "Today", urgent: true });
  assert.deepEqual(formatAgendaDuePill("2026-12-02T23:59:59Z", { now: NOW, done: true }), { label: "Today", urgent: false });
  assert.deepEqual(formatAgendaDuePill("2026-12-03T23:59:59Z", { now: NOW, done: false }), { label: "Tomorrow", urgent: false });
  assert.deepEqual(formatAgendaDuePill("2026-12-04T23:59:59Z", { now: NOW, done: false }), { label: "Fri, Dec 4", urgent: false });
  assert.deepEqual(formatAgendaDuePill("2026-12-04T14:30:00Z", { now: NOW, done: false }), { label: "Fri, Dec 4 · 2:30 PM", urgent: false });
});

test("filterAndGroupAgenda computes filter counts, search, category filter, and bucket ordering", () => {
  const items = [
    makeItem("itm_ov", "Pay utility bill", { due_at: "2026-12-01T23:59:59Z", fields: { category: "Errands" } }),
    makeItem("itm_t1", "Buy rain boots", { due_at: "2026-12-02T23:59:59Z", fields: { category: "Errands" } }),
    makeItem("itm_t2", "Buy winter gloves", { due_at: "2026-12-02T23:59:59Z", fields: { category: "Errands" } }),
    makeItem("itm_tm", "Call vet for dental cleaning", { due_at: "2026-12-03T23:59:59Z", fields: { category: "Phone calls" } }),
    makeItem("itm_wk", "Share gift list", { due_at: "2026-12-06T23:59:59Z", fields: { category: "Gifts" } }),
    makeItem("itm_lt", "Renew passport", { due_at: "2026-12-20T23:59:59Z" }),
    makeItem("itm_nd", "Organize garage"),
    makeItem("itm_dn", "Book flights", { status: "done", completion: { completed_at: "2026-12-02T10:00:00Z", completed_by: { kind: "user", handle: "demo" }, note: null, entry_id: null } }),
  ];

  const isDone = (i: AgendaItemLike) => i.status === "done" || i.status === "archived";

  const all = filterAndGroupAgenda(items, { now: NOW, isDone, filter: "all" });
  assert.deepEqual(all.counts, { all: 7, today: 2, upcoming: 3, done: 1 });
  assert.deepEqual(
    all.groups.map((g) => g.key),
    ["overdue", "today", "tomorrow", "this_week", "later", "no_date", "done"],
  );

  const today = filterAndGroupAgenda(items, { now: NOW, isDone, filter: "today" });
  assert.deepEqual(
    today.groups.map((g) => [g.key, g.items.map((i) => i.id)]),
    [["today", ["itm_t1", "itm_t2"]]],
  );

  const upcoming = filterAndGroupAgenda(items, { now: NOW, isDone, filter: "upcoming" });
  assert.deepEqual(
    upcoming.groups.map((g) => g.key),
    ["tomorrow", "this_week", "later"],
  );

  const done = filterAndGroupAgenda(items, { now: NOW, isDone, filter: "done" });
  assert.deepEqual(
    done.groups.map((g) => [g.key, g.items.map((i) => i.id)]),
    [["done", ["itm_dn"]]],
  );

  const searched = filterAndGroupAgenda(items, { now: NOW, isDone, filter: "all", query: "dental" });
  assert.deepEqual(
    searched.groups.map((g) => [g.key, g.items.map((i) => i.id)]),
    [["tomorrow", ["itm_tm"]]],
  );

  const byCat = filterAndGroupAgenda(items, { now: NOW, isDone, filter: "all", categoryField: CATEGORY_FIELD, categoryValue: "Errands" });
  assert.deepEqual(
    byCat.groups.map((g) => [g.key, g.items.map((i) => i.id)]),
    [
      ["overdue", ["itm_ov"]],
      ["today", ["itm_t1", "itm_t2"]],
    ],
  );
});

test("pickCategoryField prefers group_by, then category/type/label, then first choice field", () => {
  const priority: Field = { key: "priority", type: "choice", options: ["High", "Low"], key_by: "person" };
  const label: Field = { key: "label", type: "choice", options: ["Home", "Work"], key_by: "person" };
  const dateField: Field = { key: "target_date", type: "date", options: [], key_by: "person" };
  assert.equal(pickCategoryField([dateField, priority, label], "priority")?.key, "priority");
  assert.equal(pickCategoryField([dateField, priority, label], null)?.key, "label");
  assert.equal(pickCategoryField([dateField, priority], null)?.key, "priority");
  assert.equal(pickCategoryField([dateField], null), null);
});

test("agendaPillTone is deterministic in 0..5 and itemChoiceLabels puts primary field first", () => {
  const tone1 = agendaPillTone("Errands");
  const tone2 = agendaPillTone(" errands ");
  assert.equal(tone1, tone2);
  assert.ok(tone1 >= 0 && tone1 <= 5);

  const priority: Field = { key: "priority", type: "choice", options: ["High"], key_by: "person" };
  const item = makeItem("x", "Task", { fields: { priority: "High", category: "Errands" } });
  assert.deepEqual(itemChoiceLabels(item, [priority, CATEGORY_FIELD], "category"), ["Errands", "High"]);
});

test("filterAndGroupAgenda honors manual position priority in TODAY and THIS WEEK over due_at", () => {
  const items = [
    makeItem("today_1", "First added today", { due_at: "2026-12-02T23:59:59Z", position: 1 }),
    makeItem("today_2", "Second added today (dragged to top)", { due_at: "2026-12-02T23:59:59Z", position: 0 }),
    makeItem("today_3", "Unpositioned today", { due_at: "2026-12-02T23:59:59Z", position: null }),
    makeItem("week_early", "Earlier in week", { due_at: "2026-12-04T23:59:59Z", position: 3 }),
    makeItem("week_late", "Later in week (dragged above earlier)", { due_at: "2026-12-07T23:59:59Z", position: 2 }),
  ];
  const isDone = (i: AgendaItemLike) => i.status === "done" || i.status === "archived";
  const res = filterAndGroupAgenda(items, { now: NOW, isDone, filter: "all" });
  const byKey = new Map(res.groups.map((g) => [g.key, g.items.map((i) => i.id)]));
  assert.deepEqual(byKey.get("today"), ["today_2", "today_1", "today_3"]);
  assert.deepEqual(byKey.get("this_week"), ["week_late", "week_early"]);
});
