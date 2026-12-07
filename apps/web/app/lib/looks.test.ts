import assert from "node:assert/strict";
import { test } from "node:test";
import { externalLayoutOf, getThemeView, lookSlug, occasionViews, OFFERED_OCCASIONS, preserveLookSlug, resolveLook, TEMPLATES } from "../themes/catalogue.server.ts";

test("Cards is no longer offered", () => {
  assert.deepEqual(
    TEMPLATES.map((t) => t.slug),
    ["sheet", "today", "agenda", "calendar", "planner", "doc", "board", "sections", "heat", "tracker", "gallery"],
  );
});

test("a retired, missing or unknown layout falls back to the format's layout, keeping the occasion", () => {
  const cases: Array<[string | null, "shopping" | "tasks" | "research", string]> = [
    ["default", "shopping", "sheet"],
    ["default", "tasks", "today"],
    ["default", "research", "doc"],
    [null, "tasks", "today"],
    ["no-such-look", "research", "doc"],
    ["default--christmas", "shopping", "sheet--christmas"],
    ["default--chanukah", "tasks", "today--chanukah"],
    ["christmas", "research", "doc--christmas"],
    ["board--kwanzaa", "tasks", "board--kwanzaa"],
  ];
  for (const [stored, format, slug] of cases) assert.equal(resolveLook(stored, format).slug, slug, `${stored} on ${format}`);
});

test("the rendered view uses the fallback layout", () => {
  const v = getThemeView("default--christmas", "shopping");
  assert.equal(v.template, "sheet");
  assert.equal(v.occasion, "christmas");
  assert.match(v.className, /\btpl-sheet\b/);
  assert.doesNotMatch(v.className, /tpl-default/);
});

test("slugs always name a layout", () => {
  assert.equal(lookSlug("sheet", "christmas"), "sheet--christmas");
  assert.equal(lookSlug("default", null, "tasks"), "today");
});

test("Valentine's Day and Halloween are not offered, but still render where used", () => {
  assert.deepEqual(
    OFFERED_OCCASIONS.map((o) => o.slug),
    ["black-friday", "cyber-monday", "chanukah", "christmas", "kwanzaa", "new-year", "birthday"],
  );
  assert.equal(occasionViews().length, 7);
  const v = getThemeView("sheet--valentines", "shopping");
  assert.equal(v.occasion, "valentines");
});

test("calendar resolves as a first-class layout with presets, custom seeds, and occasions", () => {
  assert.equal(resolveLook("calendar", "tasks").slug, "calendar");
  assert.equal(resolveLook("calendar--ocean", "tasks").slug, "calendar--ocean");
  assert.equal(resolveLook("calendar--c-12a594-s", "tasks").slug, "calendar--c-12a594-s");
  const view = getThemeView("calendar--ocean", "tasks");
  assert.equal(view.layout, "calendar");
  assert.equal(view.template, "calendar");
  assert.match(view.className, /\btpl-calendar\b/);
});

test("externalLayoutOf and preserveLookSlug keep iOS/unrecognized layout slugs across settings saves", () => {
  for (const slug of ["groceries", "orders", "renewals", "compare", "map", "shelf"]) {
    assert.equal(externalLayoutOf(slug), slug);
    assert.equal(externalLayoutOf(`${slug}--ocean`), slug);
    assert.equal(externalLayoutOf(`${slug}--c-12a594-s`), slug);
  }
  assert.equal(externalLayoutOf("custom-ios-view"), "custom-ios-view");
  for (const nonExt of ["calendar", "sheet", "today", "checklist", "agenda--ocean", "default", "default--christmas", "ocean", "christmas", "c-12a594-s", "", null]) {
    assert.equal(externalLayoutOf(nonExt), null, String(nonExt));
  }

  assert.equal(preserveLookSlug("map", "shopping"), "map");
  assert.equal(preserveLookSlug("map--ocean", "shopping", "map"), "map--ocean");
  assert.equal(preserveLookSlug("map--c-12a594-s", "shopping", "map"), "map--c-12a594-s");
  assert.equal(preserveLookSlug("map", "shopping", "map--ocean"), "map");
  assert.equal(preserveLookSlug("future-ios", "shopping", "future-ios"), "future-ios");
  assert.equal(preserveLookSlug("future-ios--forest", "shopping", "future-ios"), "future-ios--forest");
  assert.equal(preserveLookSlug("calendar", "tasks", "map"), "calendar");
  assert.equal(preserveLookSlug("board--ocean", "tasks", "map"), "board--ocean");
});
