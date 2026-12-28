import assert from "node:assert/strict";
import { test } from "node:test";
import { keepAnswer } from "./shown-once.ts";

const link = { url: "first" };
const at = { address: "/app/lists/lst_1/settings", answer: link };

test("an answer stays when it is dropped, or given again", () => {
  assert.equal(keepAnswer(at, at.address, undefined), at);
  assert.equal(keepAnswer(at, at.address, link), at);
});

test("a new answer replaces it", () => {
  const second = { url: "second" };
  assert.deepEqual(keepAnswer(at, at.address, second), { address: at.address, answer: second });
});

test("another address forgets it, and coming back doesn't bring it back", () => {
  const other = keepAnswer(at, "/app/lists/lst_2/settings", undefined);
  assert.equal(other.answer, undefined);
  assert.equal(keepAnswer(other, at.address, undefined).answer, undefined);
});
