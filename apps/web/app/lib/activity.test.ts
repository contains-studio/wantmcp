import assert from "node:assert/strict";
import { test } from "node:test";
import { claimWords, groupEvents, reactionWords, routineBurst, routineChange, SHOWN, type Activity } from "./activity.ts";

const me: Activity["actor"] = { kind: "person", name: "bright-wren-2207", handle: "bright-wren-2207" };
const claude: Activity["actor"] = { kind: "agent", name: "Claude", handle: "bright-wren-2207" };
const kitchen = { id: "lst_k", title: "Kitchen" };
const at = (min: number) => new Date(Date.parse("2026-11-28T20:00:00Z") - min * 60_000).toISOString();
const ev = (type: string, min: number, actor = me, text: Activity["text"] = {}, list = kitchen): Activity => ({ id: `${type}-${min}`, type, at: at(min), list, item: null, actor, by: "you", text });
const change = (min: number, c: Activity["text"]["change"], name = "Search the web for these wants", id = "rtn_k", actor = me) =>
  ev("routine.changed", min, actor, { routine: { id, name, name_by: "server" }, change: c });

test("routine changes minutes apart by one person on one list are one row; a find in between breaks the run", () => {
  const nine = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((m) => change(m, "run_now"));
  assert.deepEqual(groupEvents(nine).map((g) => g.length), [9]);
  const broken = [change(0, "paused"), ev("entry.listed", 1, claude, { entry_title: "A kettle" }), change(2, "resumed")];
  assert.deepEqual(groupEvents(broken).map((g) => g.length), [1, 1, 1]);
});

test("a gap of half an hour between two changes, another person, or another list starts a new row", () => {
  assert.deepEqual(groupEvents([change(0, "paused"), change(31, "resumed")]).map((g) => g.length), [1, 1]);
  // Each change within half an hour of the one before it: the run goes on (an evening of setting up is one row).
  assert.deepEqual(groupEvents([change(0, "paused"), change(20, "resumed"), change(40, "created")]).map((g) => g.length), [3]);
  assert.deepEqual(groupEvents([change(0, "paused"), change(1, "resumed", undefined, undefined, claude)]).map((g) => g.length), [1, 1]);
  const garden = ev("routine.changed", 1, me, { change: "paused" }, { id: "lst_g", title: "Garden" });
  assert.deepEqual(groupEvents([change(0, "paused"), garden]).map((g) => g.length), [1, 1]);
});

test("a type the page doesn't know shows no row, and doesn't break a run either", () => {
  assert.equal(SHOWN.has("routine.check_requested"), false);
  assert.deepEqual(groupEvents([ev("list.renamed", 0), ev("routine.check_requested", 1), ev("access.removed", 2)]), []);
  assert.deepEqual(groupEvents([change(0, "paused"), ev("list.renamed", 1), change(2, "resumed")]).map((g) => g.length), [2]);
});

test("each change says what happened, with the routine's name after a colon; a person's or agent's name is quoted", () => {
  const words = (c: Activity["text"]["change"]) => routineChange({ change: c, routine: { id: "r", name: "Countdown to Sat 5 Dec", name_by: "server" } });
  assert.deepEqual(words("created"), { did: "made a routine", name: "Countdown to Sat 5 Dec" });
  assert.equal(words("renamed").did, "renamed a routine");
  assert.equal(words("rescheduled").did, "changed when a routine runs");
  assert.equal(words("paused").did, "paused a routine");
  assert.equal(words("resumed").did, "resumed a routine");
  assert.equal(words("deleted").did, "deleted a routine");
  assert.equal(words("restored").did, "brought back a routine");
  assert.equal(words("run_now").did, "ran a routine now");
  assert.equal(words("settings").did, "changed a routine's settings");
  assert.deepEqual(routineChange({ change: "paused", routine: { id: "r", name: "hedge, every other Monday", name_by: "agent" } }), { did: "paused a routine", name: "“hedge, every other Monday”" });
  assert.equal(routineChange({ change: "created", routine: { id: "r", name: "Mum's list", name_by: "person" } }).name, "“Mum's list”");
  // Without the server's fields: a plain true sentence, no name.
  assert.deepEqual(routineChange({}), { did: "changed a routine", name: null });
});

test("a folded run says how many changes, and the routine's name when they were all to one", () => {
  assert.equal(routineBurst([change(0, "paused"), change(1, "run_now", "Ask Claude to check every Friday", "rtn_c")]), "made 2 changes to routines");
  assert.equal(routineBurst([change(0, "paused"), change(1, "resumed")]), "made 2 changes to Search the web for these wants");
  assert.equal(routineBurst([ev("routine.changed", 0), ev("routine.changed", 1)]), "made 2 changes to routines");
});

test("the known types are exactly the ones the feed returns (server 20fc40b; member.left, SPEC 33)", () => {
  assert.deepEqual([...SHOWN].sort(), ["comment.created", "entry.listed", "entry.reacted", "entry.suggested", "item.created", "item.purchased", "item.reacted", "item.status_changed", "list.claimed", "member.left", "price.posted", "question.answered", "question.asked", "routine.changed"]);
});

test("a kept list says how it was kept", () => {
  assert.equal(claimWords({ claim: "unclaimed" }), "kept this list");
  assert.equal(claimWords({ claim: "handover" }), "took over this list");
  assert.equal(claimWords({}), "kept this list");
});

test("a reaction says what was marked and with which label, or that it was cleared", () => {
  assert.deepEqual(reactionWords({ reaction: { choice: "Keep", previous: null }, entry_title: "Brightline 65-inch QLED" }, "A TV"), { did: "marked", on: "Brightline 65-inch QLED", label: "Keep" });
  assert.deepEqual(reactionWords({ reaction: { choice: null, previous: "Keep" } }, "Book the van"), { did: "cleared their reaction on", on: "Book the van", label: null });
});
