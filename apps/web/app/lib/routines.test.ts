import assert from "node:assert/strict";
import { test } from "node:test";
import { agentWroteName, exaSystemStats, generatedHandle, instructionAuthorChip, runsPer28 } from "./routines.ts";

test("a name is shown as an agent's only when the server says an agent wrote it (the default is the server's)", () => {
  assert.equal(agentWroteName({ name_by: "agent" }), true);
  assert.equal(agentWroteName({ name_by: "server" }), false);
  assert.equal(agentWroteName({ name_by: "person" }), false);
});

test("runs in 28 days, to tell when a schedule runs more often", () => {
  assert.equal(runsPer28({ every: "day" }), 28);
  assert.equal(runsPer28({ every: "week", days: ["mon", "thu"] }), 8);
  assert.ok(runsPer28({ every: "week", interval: 2, days: ["mon"] }) < runsPer28({ every: "week", days: ["mon"] }));
});

test("a handle the server made up (adjective-noun-four digits) is told apart from one a person chose", () => {
  assert.equal(generatedHandle("sunny-lemur-3636"), true);
  assert.equal(generatedHandle("sam"), false);
  assert.equal(generatedHandle("sam-smith"), false);
  assert.equal(generatedHandle("sunny-lemur-36"), false);
});

test("exaSystemStats derives searched count, last searched timestamp, and offered links from searched + offers_count", () => {
  const t1 = Date.parse("2026-11-30T10:00:00.000Z");
  const t2 = Date.parse("2026-11-30T14:30:00.000Z");
  const stats = exaSystemStats({
    searched: {
      itm_1: { at: t1, text: "Tent" },
      itm_2: { at: t2, text: "Stove" },
    },
    offers_count: 7,
    unseen_rounds: 1,
    stopped_items: ["itm_3"],
    searched_count: 99,
    last_searched_at: "2026-01-01T00:00:00.000Z",
    offered_links_count: 99,
  });
  assert.equal(stats.searchedCount, 2);
  assert.equal(stats.lastSearchedAt, "2026-11-30T14:30:00.000Z");
  assert.equal(stats.offeredLinks, 7);
  assert.equal(stats.unseenRounds, 1);
  assert.deepEqual(stats.stoppedItems, ["itm_3"]);

  // Empty searched map does not fall back to legacy searched_count / last_searched_at
  const emptyMap = exaSystemStats({
    searched: {},
    searched_count: 5,
    last_searched_at: "2026-11-30T00:00:00.000Z",
    offers_count: 0,
  });
  assert.equal(emptyMap.searchedCount, 0);
  assert.equal(emptyMap.lastSearchedAt, null);
  assert.equal(emptyMap.offeredLinks, 0);

  // Legacy fallback when searched and offers_count are absent
  const legacy = exaSystemStats({
    searched_count: 4,
    last_searched_at: "2026-11-29T12:00:00.000Z",
    offered_links_count: 6,
  });
  assert.equal(legacy.searchedCount, 4);
  assert.equal(legacy.lastSearchedAt, "2026-11-29T12:00:00.000Z");
  assert.equal(legacy.offeredLinks, 6);

  // Absent system_state returns nulls and empty stopped_items
  const none = exaSystemStats(null);
  assert.equal(none.searchedCount, null);
  assert.equal(none.lastSearchedAt, null);
  assert.equal(none.unseenRounds, null);
  assert.equal(none.offeredLinks, null);
  assert.deepEqual(none.stoppedItems, []);
});

test("instructionAuthorChip labels agent and other_member instructions", () => {
  assert.equal(instructionAuthorChip("person"), null);
  assert.equal(instructionAuthorChip("agent"), "by agent");
  assert.equal(instructionAuthorChip("other_member"), "by another member");
});
