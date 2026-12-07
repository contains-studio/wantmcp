import assert from "node:assert/strict";
import { test } from "node:test";
import { getThemeView, lookSlug, parseLook, presetViews, resolveLook, TEMPLATES } from "../themes/catalogue.server.ts";
import {
  accentAdjusted,
  customView,
  decodeSeed,
  derive,
  encodeSeed,
  FONT_PAIRS,
  isAccentAdjusted,
  PRESETS,
  THEME_SLUG_RE,
  type CardStyle,
  type FontPair,
  type Seed,
  type Tint,
} from "../themes/custom.ts";

test("encodeSeed and decodeSeed roundtrip every tint, card, and font combination", () => {
  const tints: Tint[] = ["none", "soft", "rich"];
  const cards: Array<CardStyle | undefined> = [undefined, "raised", "flat", "outline"];
  const fonts: Array<FontPair | undefined> = [undefined, ...(Object.keys(FONT_PAIRS) as FontPair[])];

  for (const tint of tints) {
    for (const card of cards) {
      for (const font of fonts) {
        const seed: Seed = { accent: "#12A594", tint, ...(card ? { card } : {}), ...(font ? { font } : {}) };
        const encoded = encodeSeed(seed);
        assert.match(encoded, THEME_SLUG_RE, `encoded ${encoded} must match server regex`);
        const decoded = decodeSeed(encoded);
        assert.deepEqual(decoded, { ...seed, accent: "#12a594" }, `roundtrip failed for ${encoded}`);
      }
    }
  }
});

test("canonical custom seed slugs omit default card/font and normalize -dd", () => {
  assert.equal(encodeSeed({ accent: "#0a6fe0", tint: "soft" }), "c-0a6fe0-s");
  assert.equal(encodeSeed({ accent: "#c0582b", tint: "rich", card: "flat", font: "classic" }), "c-c0582b-r-fc");
  assert.equal(encodeSeed({ accent: "#c0582b", tint: "none", card: "outline" }), "c-c0582b-n-od");
  assert.equal(encodeSeed({ accent: "#c0582b", tint: "none", font: "editorial" }), "c-c0582b-n-de");
  assert.deepEqual(decodeSeed("c-0a6fe0-s-dd"), { accent: "#0a6fe0", tint: "soft" });
  assert.equal(resolveLook("sheet--c-0a6fe0-s-dd").slug, "sheet--c-0a6fe0-s");
});

test("every layout x preset and every layout x custom seed fits wantmcp-server's <=40-char regex", () => {
  const longestCustom = encodeSeed({ accent: "#c0582b", tint: "rich", card: "outline", font: "editorial" });
  for (const tpl of TEMPLATES) {
    for (const preset of PRESETS) {
      const slug = lookSlug(tpl.slug, preset.slug);
      assert.ok(slug.length <= 40, `${slug} exceeds 40 chars (${slug.length})`);
      assert.match(slug, THEME_SLUG_RE, `${slug} fails server regex`);
    }
    const customSlug = lookSlug(tpl.slug, longestCustom);
    assert.ok(customSlug.length <= 40, `${customSlug} exceeds 40 chars (${customSlug.length})`);
    assert.match(customSlug, THEME_SLUG_RE, `${customSlug} fails server regex`);
  }
});

test("invalid custom seed slugs return null from decodeSeed/parseLook and fall back cleanly in resolveLook", () => {
  const invalid = [
    "",
    "c-zzzzzz-s",
    "c-12345-s",
    "c-1234567-s",
    "c-12a594-x",
    "c-12a594-s-xx",
    "c-12a594-s-f",
    "c-12a594-s-fc-extra",
    "not-a-preset",
  ];
  for (const bad of invalid) {
    assert.equal(decodeSeed(bad), null, `decodeSeed(${bad}) should be null`);
    assert.equal(parseLook(`sheet--${bad}`), null, `parseLook(sheet--${bad}) should be null`);
    assert.equal(resolveLook(`board--${bad}`, "tasks").slug, "board", `resolveLook(board--${bad}) should keep layout`);
    assert.equal(resolveLook(bad, "research").slug, "doc", `resolveLook(${bad}) should fall back to format default`);
  }
});

test("presets and custom seeds resolve through resolveLook, parseLook, and getThemeView", () => {
  assert.equal(resolveLook("sheet--ocean").slug, "sheet--ocean");
  assert.equal(resolveLook("ocean", "tasks").slug, "today--ocean");
  assert.equal(resolveLook("default--clay", "shopping").slug, "sheet--clay");
  assert.equal(parseLook("board--c-12a594-s")?.slug, "board--c-12a594-s");
  assert.equal(parseLook("c-12a594-s")?.slug, "sheet--c-12a594-s");

  const v = getThemeView("sections--c-c0582b-r-fc", "tasks");
  assert.equal(v.slug, "sections--c-c0582b-r-fc");
  assert.equal(v.template, "sections");
  assert.equal(v.occasion, "c-c0582b-r-fc");
  assert.equal(v.group, "custom");
  assert.equal(v.style["--tl-shadow"], "none");
  assert.match(v.style["--font-display"], /Iowan Old Style/);

  assert.equal(presetViews("sheet").length, PRESETS.length);
});

test("always-dark templates stay dark with presets and custom seeds in both server and client views", () => {
  const seed: Seed = { accent: "#12a594", tint: "rich", card: "outline", font: "rounded" };
  const slug = `heat--${encodeSeed(seed)}`;
  const serverView = getThemeView(slug, "tasks");
  const clientView = customView(getThemeView("heat", "tasks"), seed, "Custom", slug);
  assert.equal(serverView.scheme, "dark");
  assert.equal(clientView.scheme, "dark");
  assert.equal(serverView.style["--tl-paper"], serverView.style["--td-paper"]);
  assert.equal(clientView.style["--tl-paper"], clientView.style["--td-paper"]);
  assert.equal(clientView.style["--tl-paper"], serverView.style["--tl-paper"]);
  assert.equal(clientView.style["--td-want"], serverView.style["--td-want"]);
  assert.equal(clientView.style["--card-border-w"], "1.5px");
});

test("accentAdjusted and isAccentAdjusted track per-mode lightness shifts for AA contrast", () => {
  const yellow: Seed = { accent: "#f5e642", tint: "soft" };
  const dy = derive(yellow);
  assert.deepEqual(accentAdjusted(yellow, dy), { light: true, dark: false });
  assert.equal(isAccentAdjusted(yellow, dy, "light"), true);
  assert.equal(isAccentAdjusted(yellow, dy, "dark"), false);
  assert.notEqual(dy.light.want, "#f5e642");

  const green: Seed = { accent: "#2d6a4f", tint: "soft" };
  const dg = derive(green);
  assert.deepEqual(accentAdjusted(green, dg), { light: false, dark: true });
  assert.equal(isAccentAdjusted(green, dg, "light"), false);
  assert.equal(isAccentAdjusted(green, dg, "dark"), true);
});

test("presets and custom color seeds carry has-occ without has-occ-art, while occasions carry both", () => {
  const forest = getThemeView("board--forest", "tasks");
  assert.match(forest.className, /\bhas-occ\b/);
  assert.doesNotMatch(forest.className, /\bhas-occ-art\b/);

  const customServer = getThemeView("board--c-12a594-s", "tasks");
  assert.match(customServer.className, /\bhas-occ\b/);
  assert.doesNotMatch(customServer.className, /\bhas-occ-art\b/);

  const customClient = customView(getThemeView("board", "tasks"), { accent: "#12a594", tint: "soft" }, "Custom", "board--c-12a594-s");
  assert.match(customClient.className, /\bhas-occ\b/);
  assert.doesNotMatch(customClient.className, /\bhas-occ-art\b/);

  const xmas = getThemeView("board--christmas", "tasks");
  assert.match(xmas.className, /\bhas-occ\b/);
  assert.match(xmas.className, /\bhas-occ-art\b/);
});
