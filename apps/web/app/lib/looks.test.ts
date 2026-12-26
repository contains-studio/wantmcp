import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { externalLayoutOf, getThemeView, lookSlug, OCCASIONS, occasionViews, OFFERED_OCCASIONS, parseLook, preserveLookSlug, RESERVED_LOOK_SLUGS, resolveLook, TEMPLATES } from "../themes/catalogue.server.ts";

test("Cards is no longer offered", () => {
  assert.deepEqual(
    TEMPLATES.map((t) => t.slug),
    ["sheet", "today", "agenda", "calendar", "map", "planner", "doc", "board", "sections", "heat", "tracker", "gallery"],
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

test("calendar and map resolve as first-class layouts with presets, custom seeds, and occasions", () => {
  for (const slug of ["calendar", "map"] as const) {
    assert.equal(resolveLook(slug, "tasks").slug, slug);
    assert.equal(resolveLook(`${slug}--ocean`, "tasks").slug, `${slug}--ocean`);
    assert.equal(resolveLook(`${slug}--c-12a594-s`, "tasks").slug, `${slug}--c-12a594-s`);
    const view = getThemeView(`${slug}--ocean`, "tasks");
    assert.equal(view.layout, slug);
    assert.equal(view.template, slug);
    assert.match(view.className, new RegExp(`\\btpl-${slug}\\b`));
  }
});

test("externalLayoutOf and preserveLookSlug keep iOS/unrecognized layout slugs across settings saves", () => {
  for (const slug of ["groceries", "orders", "renewals", "compare", "shelf"]) {
    assert.equal(externalLayoutOf(slug), slug);
    assert.equal(externalLayoutOf(`${slug}--ocean`), slug);
    assert.equal(externalLayoutOf(`${slug}--c-12a594-s`), slug);
  }
  assert.equal(externalLayoutOf("custom-ios-view"), "custom-ios-view");
  for (const nonExt of ["calendar", "map", "sheet", "today", "checklist", "agenda--ocean", "map--ocean", "default", "default--christmas", "ocean", "christmas", "c-12a594-s", "", null]) {
    assert.equal(externalLayoutOf(nonExt), null, String(nonExt));
  }

  assert.equal(preserveLookSlug("groceries", "shopping"), "groceries");
  assert.equal(preserveLookSlug("groceries--ocean", "shopping", "groceries"), "groceries--ocean");
  assert.equal(preserveLookSlug("groceries--c-12a594-s", "shopping", "groceries"), "groceries--c-12a594-s");
  assert.equal(preserveLookSlug("groceries", "shopping", "groceries--ocean"), "groceries");
  assert.equal(preserveLookSlug("future-ios", "shopping", "future-ios"), "future-ios");
  assert.equal(preserveLookSlug("future-ios--forest", "shopping", "future-ios"), "future-ios--forest");
  assert.equal(preserveLookSlug("calendar", "tasks", "groceries"), "calendar");
  assert.equal(preserveLookSlug("map", "tasks", "groceries"), "map");
  assert.equal(preserveLookSlug("board--ocean", "tasks", "groceries"), "board--ocean");
});

test("/themes/community is a page of its own: no look can take its address", () => {
  for (const slug of RESERVED_LOOK_SLUGS) {
    assert.equal(parseLook(slug), null);
    assert.equal([...TEMPLATES, ...OCCASIONS].some((x) => x.slug === slug), false);
  }
  const routes = readFileSync(new URL("../routes.ts", import.meta.url), "utf8");
  assert.ok(routes.indexOf('"themes/community"') > 0 && routes.indexOf('"themes/community"') < routes.indexOf('"themes/:slug"'));
});
