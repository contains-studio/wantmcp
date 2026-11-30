/**
 * WCAG 2.x contrast check for the unified custom theme engine:
 * - all 12 everyday presets
 * - all 10 curated swatches x 3 tints
 * - 72 hues (every 5 deg) x 4 lightnesses x 3 tints
 * Every seed is checked in light and dark mode across all 14 base palette pairs + band/hot/cool
 * (34 base pairs per seed) AND every layout's extra contrast pairs (`template.contrast`) across
 * all 8 layouts (Sheet, Checklist, Doc, Board, Sections, Heat, Tracker, Gallery).
 */
import { TEMPLATES } from "../app/themes/catalogue.server.ts";
import { derive, PRESETS, ratio, seedToTheme, SWATCHES, type Seed } from "../app/themes/custom.ts";
import { lookColors } from "../app/themes/view.ts";
import type { Palette } from "../app/themes/types.ts";

const BASE_PAIRS: Array<[string, keyof Palette, keyof Palette, number]> = [
  ["ink/paper", "ink", "paper", 4.5],
  ["ink/card", "ink", "card", 4.5],
  ["ink/sunk", "ink", "sunk", 4.5],
  ["ink2/card", "ink2", "card", 4.5],
  ["ink2/paper", "ink2", "paper", 4.5],
  ["ink3/card", "ink3", "card", 4.5],
  ["ink3/paper", "ink3", "paper", 4.5],
  ["wantInk/want", "wantInk", "want", 4.5],
  ["deal/dealSoft", "deal", "dealSoft", 4.5],
  ["deal/card", "deal", "card", 4.5],
  ["warn/warnSoft", "warn", "warnSoft", 4.5],
  ["danger/card", "danger", "card", 4.5],
  ["ink/wantSoft", "ink", "wantSoft", 4.5],
  ["want/card", "want", "card", 3],
];

const seeds: Array<[string, Seed]> = [
  ...PRESETS.map((p) => [`preset:${p.slug}`, p.seed] as [string, Seed]),
  ...SWATCHES.flatMap((s) => (["none", "soft", "rich"] as const).map((tint) => [`swatch:${s} ${tint}`, { accent: s, tint }] as [string, Seed])),
];

for (let h = 0; h < 360; h += 5) {
  for (const l of [0.3, 0.5, 0.75, 0.95]) {
    for (const tint of ["none", "soft", "rich"] as const) {
      const k = (n: number) => (n + h / 30) % 12;
      const a = 0.9 * Math.min(l, 1 - l);
      const hex =
        "#" +
        [0, 8, 4]
          .map((n) => Math.round((l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))) * 255).toString(16).padStart(2, "0"))
          .join("");
      seeds.push([`hsl(${h},90%,${Math.round(l * 100)}%) ${tint}`, { accent: hex, tint }]);
    }
  }
}

let fail = 0;
let pairsChecked = 0;

for (const [name, seed] of seeds) {
  const d = derive(seed);
  for (const m of ["light", "dark"] as const) {
    const p = d[m];
    const a = d.accents[m];
    for (const [label, fg, bg, need] of BASE_PAIRS) {
      pairsChecked++;
      const r = ratio(p[fg] as string, p[bg] as string);
      if (r < need) {
        fail++;
        console.log(`FAIL ${name} ${m} ${label} ${r.toFixed(2)} < ${need}`);
      }
    }
    for (const [label, fg, bg] of [
      ["band", a.bandInk, a.band],
      ["hot", a.barInk, a.hot],
      ["cool", a.barInk, a.cool],
    ] as const) {
      pairsChecked++;
      const r = ratio(fg, bg);
      if (r < 4.5) {
        fail++;
        console.log(`FAIL ${name} ${m} ${label} ${r.toFixed(2)} < 4.5`);
      }
    }
  }
  const theme = seedToTheme("custom", name, seed, "custom");
  for (const template of TEMPLATES) {
    if (!template.contrast) continue;
    const fixedDark = template.scheme === "dark";
    for (const m of fixedDark ? (["dark"] as const) : (["light", "dark"] as const)) {
      const { palette: p, accents: a } = lookColors(template, theme, m);
      for (const x of template.contrast(p, a, m)) {
        pairsChecked++;
        const need = x.need ?? 4.5;
        const r = ratio(x.fg, x.bg);
        if (r < need) {
          fail++;
          console.log(`FAIL ${template.slug}--${name} ${m} ${x.label} ${r.toFixed(2)} < ${need}`);
        }
      }
    }
  }
}

console.log(
  fail
    ? `${fail} failure(s) across ${seeds.length} seeds (${pairsChecked} pairs checked)`
    : `All ${seeds.length} custom seeds (presets, swatches, hue/lightness/tint sweep) pass AA in light and dark across all ${TEMPLATES.length} layouts (${pairsChecked} pairs checked).`,
);
process.exit(fail ? 1 : 0);
