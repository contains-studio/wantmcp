import assert from "node:assert/strict";
import { test } from "node:test";
import { updateBody } from "./updates.ts";

test("the first line is the title, the rest the description", () => {
  assert.deepEqual(updateBody("Called Dana\nShe can start in January."), { title: "Called Dana", description: "She can start in January.", links: [] });
  assert.deepEqual(updateBody("  Just one line  "), { title: "Just one line", description: "", links: [] });
  assert.equal(updateBody("   \n  "), null);
});

test("a first line over 140 is cut at a word with …, and the whole text kept as the description", () => {
  const long = "word ".repeat(40).trim();
  const b = updateBody(long)!;
  assert.ok(b.title.length <= 140, String(b.title.length));
  assert.ok(b.title.endsWith("…"));
  assert.ok(!b.title.includes("wor…"));
  assert.equal(b.description, long);
});

test("https addresses become links, without the sentence's full stop, once each, at most 20", () => {
  assert.deepEqual(updateBody("See https://example.com/a. And (https://example.com/b) and https://example.com/a")!.links, ["https://example.com/a", "https://example.com/b"]);
  assert.deepEqual(updateBody("http://example.com is not https")!.links, []);
  const many = Array.from({ length: 25 }, (_, i) => `https://example.com/${i}`).join(" ");
  assert.equal(updateBody(many)!.links.length, 20);
});
