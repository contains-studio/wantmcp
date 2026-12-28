import assert from "node:assert/strict";
import { test } from "node:test";
import { ACCOUNT_PALETTES } from "../themes/account.ts";
import { luminance, ratio } from "../themes/custom.ts";
import { isThemeId, paintTheme, paletteDoc, schemeOf, scopeStyle, themeDoc, themeFromColor, THEME_KEYS, themeTokens, tileStyle } from "../themes/theme-doc.ts";
import type { ThemeDoc } from "./types.ts";

const good = (): ThemeDoc => structuredClone(paletteDoc(ACCOUNT_PALETTES[5]!));
/** Everything a painted theme would put in a style attribute, as one string. */
const css = (doc: ThemeDoc) => [paintTheme(doc, "system"), paintTheme(doc, "light"), paintTheme(doc, "dark")].map((p) => JSON.stringify(p.style)).join();

test("a version 1 document passes, rebuilt rather than handed on", () => {
  const doc = good();
  assert.deepEqual(themeDoc(doc), doc);
  assert.notEqual(themeDoc(doc), doc);
  for (const p of ACCOUNT_PALETTES) assert.ok(themeDoc(paletteDoc(p)), p.id);
});

test("a hostile or malformed color anywhere refuses the whole document", () => {
  const bad: unknown[] = [
    "red", "red;background-image:url(https://x)", "#fff}", "#fff", "#FFFFFF", "#ffffff ", "#ffffff\n", "\n#ffffff", "#ffffff;}", "#fffffff", "#ffffff80",
    "var(--ink)", "url(https://x)", "expression(1)", "", "#".padEnd(10_000, "f"), "x".repeat(10_000), null, undefined, 0, 16777215, true, [], ["#ffffff"], {}, { toString: () => "#ffffff" },
    new String("#ffffff"),
  ];
  for (const mode of ["light", "dark"] as const)
    for (const key of THEME_KEYS)
      for (const v of bad) {
        const doc = good() as any;
        doc.colors[mode][key] = v;
        assert.equal(themeDoc(doc), null, `${mode}.${key} = ${String(v).slice(0, 40)}`);
      }
});

test("missing keys, extra keys, wrong words and other shapes are refused", () => {
  const edits: Array<[string, (d: any) => void]> = [
    ["no paper", (d) => delete d.colors.light.paper],
    ["no dark", (d) => delete d.colors.dark],
    ["no type", (d) => delete d.type],
    ["extra color", (d) => (d.colors.light.danger = "#ff0000")],
    ["extra mode", (d) => (d.colors.sepia = d.colors.light)],
    ["extra top key", (d) => (d.css = "body{}")],
    ["extra shape", (d) => (d.shape.border = "x")],
    ["version", (d) => (d.v = 2)],
    ["version text", (d) => (d.v = "1")],
    ["face", (d) => (d.type.display = "Comic Sans; color: red")],
    ["body face", (d) => (d.type.body = "url(x)")],
    ["inherited word", (d) => (d.type.body = "constructor")],
    ["radius", (d) => (d.shape.radius = "9999px")],
    ["card", (d) => (d.shape.card = "none")],
    ["colors as a list", (d) => (d.colors = [d.colors.light, d.colors.dark])],
    ["prototype key", (d) => (d.colors.light = Object.create(d.colors.light))],
  ];
  for (const [name, edit] of edits) {
    const doc = good();
    edit(doc);
    assert.equal(themeDoc(doc), null, name);
  }
  for (const v of [null, undefined, "", "{}", 1, true, [], {}, () => good(), JSON.stringify(good())]) assert.equal(themeDoc(v), null);
});

test("what is painted is only colors, light-dark(), the two switches, known fonts and lengths", () => {
  const doc = good();
  for (const display of ["default", "serif", "rounded", "mono"] as const)
    for (const card of ["raised", "flat", "outlined"] as const) {
      doc.type = { display, body: display };
      doc.shape = { radius: "round", card };
      for (const mode of ["system", "light", "dark"] as const) {
        const { style } = paintTheme(themeDoc(doc)!, mode);
        for (const [k, v] of Object.entries(style)) {
          assert.match(k, /^--[a-z0-9-]+$/);
          assert.doesNotMatch(String(v), /[;{}<>]|url|@|\/\*/, `${k}: ${v}`);
          if (k === "--display-tracking") assert.match(String(v), /^-?\.\d{1,3}em$/);
          else if (k === "--menu-size" || k === "--menu-pad") assert.match(String(v), /^\.\d{1,4}rem$/);
          else if (!/^--font-|^--r-card$|^--card-border-w$|^--shadow$/.test(k)) assert.match(String(v), /^(#[0-9a-f]{6}|light-dark\(#[0-9a-f]{6}, #[0-9a-f]{6}\)|var\(--dev-light, #[0-9a-f]{6}\) var\(--dev-dark, #[0-9a-f]{6}\))$/, k);
        }
      }
    }
});

test("light or dark chrome follows the paper being drawn, not the mode's name", () => {
  const normal = good();
  assert.equal(paintTheme(normal, "system").scheme, undefined);
  assert.equal(paintTheme(normal, "light").scheme, "light");
  assert.equal(paintTheme(normal, "dark").scheme, "dark");

  const alwaysDark = good();
  alwaysDark.colors.light = { ...alwaysDark.colors.dark };
  for (const mode of ["system", "light", "dark"] as const) assert.equal(paintTheme(alwaysDark, mode).scheme, "dark");
  assert.equal((paintTheme(alwaysDark, "system").style as any)["--paper"], alwaysDark.colors.dark.paper);

  // Two different dark sets: the page is dark either way, and the device still picks between them.
  const twoDarks = good();
  twoDarks.colors.light = { ...paletteDoc(ACCOUNT_PALETTES[6]!).colors.dark };
  const p = paintTheme(twoDarks, "system");
  assert.equal(p.scheme, "dark");
  assert.equal((p.style as any)["--paper"], `var(--dev-light, ${twoDarks.colors.light.paper}) var(--dev-dark, ${twoDarks.colors.dark.paper})`);
  assert.deepEqual(p.bars, { light: twoDarks.colors.light.paper, dark: twoDarks.colors.dark.paper });

  // Modes the wrong way round: each device setting gets the set that suits it.
  const inverted = good();
  inverted.colors = { light: inverted.colors.dark, dark: inverted.colors.light };
  assert.equal(css({ ...inverted }).includes(`light-dark(${normal.colors.light.paper}, ${normal.colors.dark.paper})`), true);
  assert.equal(paintTheme(inverted, "light").scheme, "dark");
  assert.equal((scopeStyle(inverted, "light") as any).colorScheme, "dark");
});

test("schemeOf splits where white and black text read equally well", () => {
  assert.equal(schemeOf("#000000"), "dark");
  assert.equal(schemeOf("#ffffff"), "light");
  for (let v = 0; v < 256; v++) {
    const c = `#${v.toString(16).padStart(2, "0").repeat(3)}`;
    if (Math.abs(luminance(c) - 0.179) > 0.004) assert.equal(schemeOf(c), ratio(c, "#ffffff") > ratio(c, "#000000") ? "dark" : "light", c);
  }
});

test("a theme from one color carries every color, as plain hex", () => {
  const t = themeFromColor("#0a6fe0", "soft");
  for (const mode of ["light", "dark"] as const) {
    assert.deepEqual(Object.keys(t[mode]!).sort(), [...THEME_KEYS].sort());
    for (const v of Object.values(t[mode]!)) assert.match(v, /^#[0-9a-f]{6}$/);
  }
  assert.ok(themeTokens(t.light as never)["--book-lilac"]);
});

test("a theme id is the API's own kind and nothing else", () => {
  assert.ok(isThemeId("thm_abc123"));
  for (const v of ["thm_", "thm_a b", "lst_abc", "thm_a;x=1", "thm_../me", null, 3, "builtin:cobalt"]) assert.equal(isThemeId(v), false, String(v));
});

test("a small picture of a theme works out only what it draws, and draws it the same", () => {
  const doc = good();
  doc.type = { display: "serif", body: "mono" };
  for (const mode of ["light", "dark"] as const) {
    const tile = tileStyle(doc, mode) as Record<string, string>, whole = scopeStyle(doc, mode) as Record<string, string>;
    for (const [k, v] of Object.entries(tile)) assert.equal(v, whole[k], k);
    assert.deepEqual(Object.keys(tile).filter((k) => /agent|book|notebook|danger|warn|deal|cover/.test(k)), []);
    assert.ok(Object.keys(tile).length <= 12);
  }
});
