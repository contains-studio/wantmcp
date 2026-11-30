import assert from "node:assert/strict";
import { test } from "node:test";
import { FORMATS, formatInfo } from "./formats.ts";

/**
 * The words a format gives the page. The Checklist's tick is named with `done` ("Mark “…” answered"), and its folded
 * group with the same word ("Show 1 more answered"); the end-to-end suite ticks a shopping and a tasks list, and a
 * research list differs from a tasks list only in these words.
 */
test("a finished item is bought, done or answered, and its group is named to match", () => {
  assert.deepEqual(
    Object.values(FORMATS).map((f) => [f.format, f.done, f.doneGroup]),
    [
      ["shopping", "bought", "Bought"],
      ["tasks", "done", "Done"],
      ["research", "answered", "Answered"],
    ],
  );
});

test("each format names its own items and entries", () => {
  assert.deepEqual(
    Object.values(FORMATS).map((f) => [f.item, f.items, f.entry, f.entries]),
    [
      ["want", "wants", "product", "products"],
      ["task", "tasks", "update", "updates"],
      ["question", "questions", "answer", "answers"],
    ],
  );
});

test("a list with no format, or one this build doesn't know, reads as a shopping list", () => {
  assert.equal(formatInfo(null).format, "shopping");
  assert.equal(formatInfo({ format: "no-such-format" as never }).format, "shopping");
  assert.equal(formatInfo({ format: "research" }).done, "answered");
});

test("shopping lists start private by default", () => {
  assert.equal(FORMATS.shopping.defaultVisibility, "private");
  assert.equal(FORMATS.tasks.defaultVisibility, "private");
  assert.equal(FORMATS.research.defaultVisibility, "private");
});
