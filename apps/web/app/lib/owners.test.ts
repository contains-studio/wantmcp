import assert from "node:assert/strict";
import { test } from "node:test";
import { ownersText } from "./owners.ts";

test("one, two, three and more owners", () => {
  assert.equal(ownersText({ owner_handle: "a" }), "a");
  assert.equal(ownersText({ owner_handle: "a", owner_handles: ["a"] }), "a");
  assert.equal(ownersText({ owner_handle: "a", owner_handles: ["a", "b"] }), "a and b");
  assert.equal(ownersText({ owner_handle: "a", owner_handles: ["a", "b", "c"] }), "a, b and 1 other");
  assert.equal(ownersText({ owner_handle: "a", owner_handles: ["a", "b", "c", "d", "e"] }), "a, b and 3 others");
});
