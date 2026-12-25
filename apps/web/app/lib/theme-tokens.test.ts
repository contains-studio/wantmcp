import assert from "node:assert/strict";
import { test } from "node:test";
import { AGENDA_PILL_TONES } from "../themes/defs/agenda.ts";
import { PLANNER_LABEL_TONES } from "../themes/defs/planner.ts";
import { accountPalette } from "../themes/account.ts";
import { resolveThemeTokens, themeCatalogueJson, themeTokensResponse } from "../themes/tokens.server.ts";

const ORIGIN = "https://sharelist.app";

test("themeCatalogueJson lists all templates, occasions, presets, and account palettes", () => {
  const cat = themeCatalogueJson(ORIGIN);
  assert.equal(cat.version, 1);
  assert.equal(cat.token_url_template, "https://sharelist.app/themes/{slug}.json{?format,palette,mode}");
  assert.deepEqual(cat.format_defaults, { shopping: "sheet", tasks: "today", research: "doc" });
  assert.equal(cat.templates.length, 12);
  assert.equal(cat.occasions.length, 9);
  assert.equal(cat.presets.length, 12);
  assert.equal(cat.account_palettes.length, 8);
  assert.equal(cat.occasions.find((o) => o.slug === "halloween")?.offered, false);
  assert.equal(cat.custom_seed.example, "https://sharelist.app/themes/sheet--c-12a594-s.json");
});

test("resolveThemeTokens resolves defaults, sheet format adaptation, legacy aliases, and retired slugs", () => {
  const def = resolveThemeTokens("default", { origin: ORIGIN, format: "tasks" });
  assert.equal(def.ok, true);
  assert.equal(def.tokens.slug, "today");
  assert.equal(def.tokens.layout, "list");
  assert.equal(def.tokens.mode, "system");
  assert.equal(def.tokens.cover_image_url, null);

  const defChristmas = resolveThemeTokens("default--christmas", { origin: ORIGIN, format: "shopping" });
  assert.equal(defChristmas.ok, true);
  assert.equal(defChristmas.tokens.slug, "sheet--christmas");
  assert.equal(defChristmas.tokens.dressing, "christmas");
  assert.match(defChristmas.tokens.fonts.display, /Iowan Old Style/);

  const sheetTasks = resolveThemeTokens("sheet", { origin: ORIGIN, format: "tasks" });
  assert.equal(sheetTasks.ok, true);
  assert.equal(sheetTasks.tokens.layout, "list");

  const hanukkah = resolveThemeTokens("hanukkah", { origin: ORIGIN, format: "shopping" });
  assert.equal(hanukkah.ok, true);
  assert.equal(hanukkah.tokens.slug, "sheet--chanukah");
  assert.equal(hanukkah.tokens.fixed_scheme, "dark");
  assert.equal(hanukkah.tokens.mode, "dark");

  const checklist = resolveThemeTokens("checklist", { origin: ORIGIN, format: "tasks" });
  assert.equal(checklist.ok, true);
  assert.equal(checklist.tokens.slug, "today");

  const mapOcean = resolveThemeTokens("map--ocean", { origin: ORIGIN, format: "tasks" });
  assert.equal(mapOcean.ok, true);
  assert.equal(mapOcean.tokens.slug, "map--ocean");
  assert.equal(mapOcean.tokens.layout, "map");
});

test("resolveThemeTokens resolves out-of-season occasions, presets, and dynamic custom seeds without redirecting", () => {
  const halloween = resolveThemeTokens("board--halloween", { origin: ORIGIN, format: "tasks" });
  assert.equal(halloween.ok, true);
  assert.equal(halloween.tokens.slug, "board--halloween");
  assert.equal(halloween.tokens.fixed_scheme, "dark");
  assert.equal(halloween.tokens.mode, "dark");
  assert.equal(halloween.tokens.colors.background, halloween.tokens.palettes.dark.background);

  const ocean = resolveThemeTokens("sheet--ocean", { origin: ORIGIN, format: "shopping" });
  assert.equal(ocean.ok, true);
  assert.equal(ocean.tokens.group, "preset");
  assert.equal(ocean.tokens.shape.card_style, "raised");

  const custom = resolveThemeTokens("sections--c-c0582b-r-fc", { origin: ORIGIN, format: "tasks", mode: "dark" });
  assert.equal(custom.ok, true);
  assert.equal(custom.tokens.slug, "sections--c-c0582b-r-fc");
  assert.equal(custom.tokens.group, "custom");
  assert.equal(custom.tokens.mode, "dark");
  assert.equal(custom.tokens.shape.card_style, "flat");
  assert.match(custom.tokens.fonts.display, /Iowan Old Style/);
  assert.equal(custom.tokens.colors.background, custom.tokens.palettes.dark.background);
  assert.notEqual(custom.tokens.palettes.light.background, custom.tokens.palettes.dark.background);
});

test("resolveThemeTokens respects account palette inheritance, fixed-dark lock, and ownPalette agenda", () => {
  const plainFirefly = resolveThemeTokens("sheet", { origin: ORIGIN, format: "shopping", palette: "firefly", mode: "dark" });
  assert.equal(plainFirefly.ok, true);
  assert.equal(plainFirefly.tokens.account_palette, "firefly");
  assert.equal(plainFirefly.tokens.mode, "dark");
  const fireflyDark = accountPalette("firefly").dark;
  assert.equal(plainFirefly.tokens.colors.background, fireflyDark.paper);
  assert.equal(plainFirefly.tokens.colors.accent, fireflyDark.want);
  assert.equal(plainFirefly.tokens.palettes.light.background, accountPalette("firefly").light.paper);
  assert.equal(plainFirefly.tokens.url, "https://sharelist.app/themes/sheet.json?format=shopping&palette=firefly&mode=dark");

  // Default stickerbook/system omits redundant palette/mode in canonical URL.
  const plainStickerbook = resolveThemeTokens("sheet", { origin: ORIGIN, format: "shopping", palette: "stickerbook", mode: "system" });
  assert.equal(plainStickerbook.ok, true);
  assert.equal(plainStickerbook.tokens.account_palette, null);
  assert.equal(plainStickerbook.tokens.url, "https://sharelist.app/themes/sheet.json?format=shopping");

  // Fixed-dark looks ignore requested mode=light and account palette.
  const chanukah = resolveThemeTokens("sheet--chanukah", { origin: ORIGIN, format: "shopping", palette: "firefly", mode: "light" });
  assert.equal(chanukah.ok, true);
  assert.equal(chanukah.tokens.mode, "dark");
  assert.equal(chanukah.tokens.account_palette, null);
  assert.equal(chanukah.tokens.url, "https://sharelist.app/themes/sheet--chanukah.json?format=shopping");

  // Agenda has ownPalette=true, ignores account palette, and carries agenda_pills.
  const agenda = resolveThemeTokens("agenda", { origin: ORIGIN, format: "tasks", palette: "firefly", mode: "dark" });
  assert.equal(agenda.ok, true);
  assert.equal(agenda.tokens.account_palette, null);
  assert.equal(agenda.tokens.mode, "dark");
  assert.deepEqual(agenda.tokens.agenda_pills, AGENDA_PILL_TONES);
  assert.notEqual(agenda.tokens.colors.background, fireflyDark.paper);

  // Planner has ownPalette=true, ignores account palette, and carries planner_labels.
  const planner = resolveThemeTokens("planner", { origin: ORIGIN, format: "tasks", palette: "firefly", mode: "dark" });
  assert.equal(planner.ok, true);
  assert.equal(planner.tokens.account_palette, null);
  assert.equal(planner.tokens.mode, "dark");
  assert.deepEqual(planner.tokens.planner_labels, PLANNER_LABEL_TONES);
  assert.notEqual(planner.tokens.colors.background, fireflyDark.paper);
});

test("resolveThemeTokens and themeTokensResponse reject invalid parameters and unknown slugs", async () => {
  assert.deepEqual(resolveThemeTokens("nope", { origin: ORIGIN }), { ok: false, status: 404, error: "Unknown theme" });
  assert.deepEqual(resolveThemeTokens("INVALID_SLUG", { origin: ORIGIN }), { ok: false, status: 404, error: "Unknown theme" });
  assert.equal(resolveThemeTokens("sheet", { origin: ORIGIN, format: "notes" }).ok, false);
  assert.equal(resolveThemeTokens("sheet", { origin: ORIGIN, palette: "nope" }).ok, false);
  assert.equal(resolveThemeTokens("sheet", { origin: ORIGIN, mode: "sepia" }).ok, false);

  const okRes = themeTokensResponse("sheet--c-12a594-s", new Request("https://sharelist.app/themes/sheet--c-12a594-s.json"));
  assert.equal(okRes.status, 200);
  assert.equal(okRes.headers.get("access-control-allow-origin"), "*");
  assert.match(okRes.headers.get("cache-control") ?? "", /\bpublic\b/);
  const body = (await okRes.json()) as { slug: string };
  assert.equal(body.slug, "sheet--c-12a594-s");

  const badRes = themeTokensResponse("sheet", new Request("https://sharelist.app/themes/sheet.json?mode=nope"));
  assert.equal(badRes.status, 400);
  assert.equal(badRes.headers.get("cache-control"), "no-store");
});
