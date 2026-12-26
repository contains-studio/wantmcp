import assert from "node:assert/strict";
import { test } from "node:test";
import { answersOrder, applyOptimisticOrder, compareAgendaPriority, moveItemInList } from "./reorder.ts";

test("moveItemInList moves items cleanly and handles no-ops and out-of-range indices", () => {
  const ids = ["a", "b", "c", "d"];
  assert.deepEqual(moveItemInList(ids, "c", 0), ["c", "a", "b", "d"]);
  assert.deepEqual(moveItemInList(ids, "a", 2), ["b", "c", "a", "d"]);
  assert.deepEqual(moveItemInList(ids, "a", 99), ["b", "c", "d", "a"]);
  assert.deepEqual(moveItemInList(ids, "d", -5), ["d", "a", "b", "c"]);
  assert.deepEqual(moveItemInList(ids, "b", 1), ["a", "b", "c", "d"]);
  assert.deepEqual(moveItemInList(ids, "missing", 0), ["a", "b", "c", "d"]);
  // Does not mutate input
  assert.deepEqual(ids, ["a", "b", "c", "d"]);
});

test("applyOptimisticOrder assigns consecutive slots for unpositioned items and orders them first", () => {
  const items = [
    { id: "a", position: null },
    { id: "b", position: null },
    { id: "c", position: null },
  ];
  const next = applyOptimisticOrder(items, ["c", "a", "b"]);
  assert.deepEqual(
    next.map((i) => [i.id, i.position]),
    [
      ["c", 0],
      ["a", 1],
      ["b", 2],
    ],
  );
});

test("applyOptimisticOrder reassigns existing slots in place without disturbing other groups", () => {
  const items = [
    { id: "g1_a", position: 0 },
    { id: "g1_b", position: 1 },
    { id: "g2_a", position: 2 },
    { id: "g2_b", position: 3 },
  ];
  // Reorder only group 2
  const next = applyOptimisticOrder(items, ["g2_b", "g2_a"]);
  assert.deepEqual(
    next.map((i) => [i.id, i.position]),
    [
      ["g1_a", 0],
      ["g1_b", 1],
      ["g2_b", 2],
      ["g2_a", 3],
    ],
  );
});

test("applyOptimisticOrder handles mixed positioned and unpositioned items in a group", () => {
  const items = [
    { id: "a", position: 0 },
    { id: "other", position: 5 },
    { id: "b", position: null },
    { id: "c", position: 2 },
  ];
  // Group is [b, c, a]: existing slots among them are [0, 2], maxPos is 5 -> new slot [6] -> slots [0, 2, 6]
  const next = applyOptimisticOrder(items, ["b", "c", "a"]);
  assert.deepEqual(
    next.map((i) => [i.id, i.position]),
    [
      ["b", 0],
      ["c", 2],
      ["other", 5],
      ["a", 6],
    ],
  );
});

test("compareAgendaPriority orders positioned before unpositioned and falls back to dueSortFn", () => {
  type Row = { id: string; position?: number | null; due: number };
  const byDue = (a: Row, b: Row) => a.due - b.due;

  const rows: Row[] = [
    { id: "unpos_early", position: null, due: 1 },
    { id: "pos_late", position: 0, due: 10 },
    { id: "pos_mid", position: 1, due: 5 },
    { id: "unpos_later", position: undefined, due: 2 },
  ];
  const sorted = [...rows].sort((a, b) => compareAgendaPriority(a, b, byDue));
  assert.deepEqual(
    sorted.map((r) => r.id),
    ["pos_late", "pos_mid", "unpos_early", "unpos_later"],
  );
});

test("answersOrder: only a move's own answer ends it, never the one before", () => {
  const up = ["a", "c", "b"];
  const down = ["a", "b", "c"];
  assert.equal(answersOrder({ ok: true, item_ids: up, asked: up }, down), false);
  assert.equal(answersOrder({ ok: true, item_ids: down, asked: down }, down), true);
  // A refusal, or a server that doesn't echo the order, ends whatever is being saved.
  assert.equal(answersOrder({ error: "Pick a list first" }, down), true);
  assert.equal(answersOrder(undefined, down), true);
});
