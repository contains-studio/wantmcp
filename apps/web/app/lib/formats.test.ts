import assert from "node:assert/strict";
import { test } from "node:test";
import { externalLayoutTitle, FORMATS, formatInfo, layoutSlugOf, listCountWords, listKind } from "./formats.ts";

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

test("layoutSlugOf and externalLayoutTitle normalize layout prefixes and titles", () => {
  assert.equal(layoutSlugOf("calendar"), "calendar");
  assert.equal(layoutSlugOf("calendar--ocean"), "calendar");
  assert.equal(layoutSlugOf("checklist--christmas"), "today");
  assert.equal(layoutSlugOf("map--ocean"), "map");
  assert.equal(layoutSlugOf("ocean"), null);
  assert.equal(layoutSlugOf("default--christmas"), null);
  assert.equal(layoutSlugOf("c-12a594-s"), null);
  assert.equal(layoutSlugOf(null), null);

  assert.equal(externalLayoutTitle("groceries"), "Groceries");
  assert.equal(externalLayoutTitle("orders"), "Orders and returns");
  assert.equal(externalLayoutTitle("renewals"), "Renewals");
  assert.equal(externalLayoutTitle("compare"), "Compare");
  assert.equal(externalLayoutTitle("map"), "Map");
  assert.equal(externalLayoutTitle("shelf"), "Things I own");
  assert.equal(externalLayoutTitle("future-grid"), "Future Grid");
});

test("listKind and listCountWords match BoardLook metadata for iOS and web layouts", () => {
  assert.equal(listKind({ theme: "groceries" }), "Groceries");
  assert.equal(listKind({ theme: "renewals" }), "Subscriptions");
  assert.equal(listKind({ theme: "orders" }), "Orders");
  assert.equal(listKind({ theme: "compare" }), "Compare");
  assert.equal(listKind({ theme: "shelf" }), "Things I own");
  assert.equal(listKind({ theme: "map" }), "Places");
  assert.equal(listKind({ theme: "map--ocean" }), "Places");
  assert.equal(listKind({ theme: "calendar" }), null);
  assert.equal(listKind({ theme: null }), null);

  assert.deepEqual(listCountWords({ format: "shopping", theme: "map" }), {
    done: "been there",
    doneGroup: "Been there",
    open: "to go",
    one: "place",
    many: "places",
    empty: "No places yet",
  });
  assert.deepEqual(listCountWords({ format: "tasks", theme: "map--ocean" }), {
    done: "been there",
    doneGroup: "Been there",
    open: "to go",
    one: "place",
    many: "places",
    empty: "No places yet",
  });
  assert.deepEqual(listCountWords({ format: "tasks", theme: "calendar" }), {
    done: "done",
    doneGroup: "Done",
    open: "open",
    one: "task",
    many: "tasks",
  });
  assert.deepEqual(listCountWords({ format: "shopping", theme: null }), {
    done: "bought",
    doneGroup: "Bought",
    open: "open",
    one: "want",
    many: "wants",
  });
});
