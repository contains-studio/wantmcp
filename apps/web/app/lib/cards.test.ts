import assert from "node:assert/strict";
import { test } from "node:test";
import { adderMark, oneAdder } from "./cards.ts";
import type { ActorRef } from "./types.ts";

const sunny: ActorRef = { kind: "user", handle: "sunny-lemur-3636" };
const owner: ActorRef = { kind: "user", handle: "witty-walrus-1117" };
const claude = { kind: "agent", agent_id: "agt_1", name: "Claude", owner_handle: "witty-walrus-1117" } as ActorRef;

test("the owner's board, set up by another account: one person added every item, so no card shows their mark", () => {
  const one = oneAdder([sunny, sunny, sunny]);
  assert.equal(one, true);
  assert.equal(adderMark(sunny, { ownerHandle: "witty-walrus-1117", onList: true, oneAdder: one }), null);
});

test("the owner's own items carry no mark for people on the list; a visitor is told whose they are", () => {
  assert.equal(adderMark(owner, { ownerHandle: "witty-walrus-1117", onList: true, oneAdder: false }), null);
  assert.deepEqual(adderMark(owner, { ownerHandle: "witty-walrus-1117", onList: false, oneAdder: false }), owner);
  // Another person among several adders keeps their mark.
  assert.deepEqual(adderMark(sunny, { ownerHandle: "witty-walrus-1117", onList: true, oneAdder: oneAdder([sunny, owner]) }), sunny);
});

test("an agent's mark always stays: it says an agent added it", () => {
  assert.deepEqual(adderMark(claude, { ownerHandle: "witty-walrus-1117", onList: true, oneAdder: oneAdder([claude, claude]) }), claude);
});
