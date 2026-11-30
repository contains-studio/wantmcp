/**
 * MOCK (custom-themes, phase 1): a person's own colour theme, derived from a few choices so every pair passes AA in
 * light and dark by construction. One function, `derive`, serves all three proposals: presets are named seeds, the
 * accent picker is a seed, and "My theme" is a seed with more fields.
 */
import type { Accents, FontKey, Palette } from "./types.ts";

export interface Seed {
  /** Any hex colour the person picked; the app moves its lightness, never its hue, until it passes. */
  accent: string;
  /** How much of the accent's hue the page and cards take: none (neutral grey), soft, or rich. */
  tint: "none" | "soft" | "rich";
  card?: "raised" | "flat" | "outline";
  font?: "modern" | "classic" | "rounded" | "editorial";
}

export const FONT_PAIRS: Record<NonNullable<Seed["font"]>, { name: string; display: FontKey; body: FontKey }> = {
  modern: { name: "Modern", display: "sans", body: "sans" },
  classic: { name: "Classic", display: "serif", body: "sans" },
  rounded: { name: "Rounded", display: "rounded", body: "rounded" },
  editorial: { name: "Editorial", display: "didone", body: "serif" },
};

// ---- colour math (sRGB, HSL, WCAG 2.x) ----
const hex2rgb = (h: string) => [0, 2, 4].map((i) => parseInt(h.replace("#", "").slice(i, i + 2), 16) / 255);
const rgb2hex = (c: number[]) => `#${c.map((x) => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, "0")).join("")}`;
function toHsl(hex: string): [number, number, number] {
  const [r, g, b] = hex2rgb(hex);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function hsl(h: number, s: number, l: number): string {
  const k = (n: number) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  return rgb2hex([0, 8, 4].map((n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
}
const lum = (hex: string) => {
  const [r, g, b] = hex2rgb(hex).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

/** The colour of hue h and saturation s nearest to lightness `from` that reaches `need` against every background. */
function reach(h: number, s: number, from: number, against: string[], need: number, dir: -1 | 1): string {
  for (let l = from; l >= 0 && l <= 1; l += dir * 0.005) {
    const c = hsl(h, s, l);
    if (against.every((bg) => ratio(c, bg) >= need + 0.05)) return c;
  }
  return dir < 0 ? "#000000" : "#ffffff";
}

export const isHex = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);

/** A full palette and accents for each mode, every pair the contrast check tests passing. */
export function derive(seed: Seed): { light: Palette; dark: Palette; accents: { light: Accents; dark: Accents } } {
  const [h, s0, l0] = toHsl(isHex(seed.accent) ? seed.accent : "#0a6fe0");
  const s = Math.max(s0, 0.08);
  const t = { none: 0, soft: 1, rich: 2 }[seed.tint];
  const ts = [0, 0.35, 0.6][t]; // saturation of the tinted neutrals
  const lightPaper = hsl(h, ts, [0.985, 0.965, 0.93][t]);
  const lightCard = hsl(h, ts, [1, 0.99, 0.975][t]);
  const darkPaper = hsl(h, ts * 0.8, [0, 0.06, 0.09][t]);
  const darkCard = hsl(h, ts * 0.6, [0.11, 0.13, 0.16][t]);

  const mode = (dark: boolean): { palette: Palette; accents: Accents } => {
    const paper = dark ? darkPaper : lightPaper, card = dark ? darkCard : lightCard;
    const sunk = hsl(h, ts * (dark ? 0.6 : 1), dark ? [0.07, 0.09, 0.12][t] : [0.96, 0.94, 0.9][t]);
    const bgs = [paper, card, sunk];
    const dir = dark ? 1 : -1;
    const ink = reach(h, ts * 0.5, dark ? 0.95 : 0.12, bgs, 12, dir);
    const ink2 = reach(h, ts * 0.4, dark ? 0.78 : 0.27, bgs, 7, dir);
    const ink3 = reach(h, ts * 0.3, dark ? 0.55 : 0.45, bgs, 4.5, dir);
    // The accent keeps its hue; its lightness moves only as far as it must to read as text on every surface.
    const want = reach(h, s, l0, bgs, 4.5, dir);
    const wantInk = ratio("#ffffff", want) >= 4.55 ? "#ffffff" : reach(h, s, dark ? 0.1 : 0.15, [want], 4.5, -1);
    const wantSoft = hsl(h, Math.min(s, 0.7), dark ? 0.16 : 0.94);
    const greenH = 145, amberH = 38;
    const dealSoft = hsl(greenH, 0.45, dark ? 0.14 : 0.94);
    const warnSoft = hsl(amberH, 0.7, dark ? 0.14 : 0.94);
    const deal = reach(greenH, 0.6, dark ? 0.6 : 0.3, [card, dealSoft], 4.5, dir);
    const warn = reach(amberH, 0.9, dark ? 0.65 : 0.3, [warnSoft], 4.5, dir);
    const danger = reach(355, 0.85, dark ? 0.65 : 0.42, [card], 4.5, dir);
    const line = hsl(h, ts * 0.5, dark ? 0.22 : 0.89);
    const lineStrong = reach(h, ts * 0.4, dark ? 0.4 : 0.6, [card], 3, dir);
    // Board's header band and Heat's bars: the accent, deepened until white text reads on it.
    const band = reach(h, Math.min(s, 0.75), dark ? 0.3 : 0.32, ["#ffffff"], 7, -1);
    const cool = reach((h + 200) % 360, 0.65, 0.4, ["#ffffff"], 4.5, -1);
    const hot = reach(h, Math.min(s, 0.8), 0.45, ["#ffffff"], 4.5, -1);
    return {
      palette: { paper, card, sunk, ink, ink2, ink3, line, lineStrong, want, wantInk, wantSoft, deal, dealSoft, warn, warnSoft, danger },
      accents: { band, bandAlt: band, bandInk: "#ffffff", hot, cool, barInk: "#ffffff" },
    };
  };
  const L = mode(false), D = mode(true);
  return { light: L.palette, dark: D.palette, accents: { light: L.accents, dark: D.accents } };
}

/** Approach A: a dozen everyday themes, each a named seed (so they pass the same way). */
export const PRESETS: Array<{ slug: string; name: string; seed: Seed }> = [
  { slug: "ocean", name: "Ocean", seed: { accent: "#0077b6", tint: "rich", card: "raised" } },
  { slug: "forest", name: "Forest", seed: { accent: "#2d6a4f", tint: "rich", card: "flat", font: "classic" } },
  { slug: "clay", name: "Clay", seed: { accent: "#c0582b", tint: "rich", card: "flat", font: "classic" } },
  { slug: "mono", name: "Mono", seed: { accent: "#3a3a3c", tint: "none", card: "outline" } },
  { slug: "citrus", name: "Citrus", seed: { accent: "#e0a100", tint: "soft", card: "raised", font: "rounded" } },
  { slug: "plum", name: "Plum", seed: { accent: "#7b2cbf", tint: "rich", card: "raised", font: "editorial" } },
  { slug: "rose", name: "Rose", seed: { accent: "#d6336c", tint: "soft", card: "raised", font: "rounded" } },
  { slug: "slate", name: "Slate", seed: { accent: "#4a6fa5", tint: "soft", card: "outline" } },
  { slug: "sand", name: "Sand", seed: { accent: "#a07a3c", tint: "rich", card: "flat", font: "editorial" } },
  { slug: "mint", name: "Mint", seed: { accent: "#12a594", tint: "soft", card: "raised", font: "rounded" } },
  { slug: "ember", name: "Ember", seed: { accent: "#e5383b", tint: "none", card: "outline" } },
  { slug: "lagoon", name: "Lagoon", seed: { accent: "#00a6c7", tint: "rich", card: "flat" } },
];

/** Approach B: the swatches offered before the colour wheel. */
export const SWATCHES = ["#0a6fe0", "#00a6c7", "#12a594", "#2d6a4f", "#e0a100", "#c0582b", "#e5383b", "#d6336c", "#7b2cbf", "#3a3a3c"];

import { FONTS } from "./types.ts";
import type { ThemeView } from "./view.ts";

const CSS_KEYS: Record<keyof Palette, string> = {
  paper: "paper", card: "card", sunk: "sunk", ink: "ink", ink2: "ink-2", ink3: "ink-3", line: "line", lineStrong: "line-strong",
  want: "want", wantInk: "want-ink", wantSoft: "want-soft", deal: "deal", dealSoft: "deal-soft", warn: "warn", warnSoft: "warn-soft", danger: "danger", shadow: "shadow",
};

/** A layout's view, re-coloured (and for "My theme", re-typed and re-carded) by a seed. */
export function customView(base: ThemeView, seed: Seed, name: string): ThemeView {
  const d = derive(seed);
  const style = { ...base.style };
  for (const [mode, prefix] of [["light", "tl"], ["dark", "td"]] as const) {
    for (const [k, css] of Object.entries(CSS_KEYS)) {
      const v = d[mode][k as keyof Palette];
      if (v) style[`--${prefix}-${css}`] = v;
    }
    const a = d.accents[mode];
    style[`--${prefix}-occ-band`] = a.band;
    style[`--${prefix}-occ-band-alt`] = a.bandAlt;
    style[`--${prefix}-occ-band-ink`] = a.bandInk;
    style[`--${prefix}-occ-hot`] = a.hot;
    style[`--${prefix}-occ-cool`] = a.cool;
    if (seed.card === "flat" || seed.card === "outline") style[`--${prefix}-shadow`] = "none";
  }
  if (seed.card === "outline") style["--card-border-w"] = "1.5px";
  if (seed.font) {
    const f = FONT_PAIRS[seed.font];
    style["--font-display"] = FONTS[f.display];
    style["--font-occ-display"] = FONTS[f.display];
    style["--font-sans"] = FONTS[f.body];
  }
  return {
    ...base,
    name: `${base.name} · ${name}`,
    style,
    swatch: { paper: d.light.paper, card: d.light.card, ink: d.light.ink, want: d.light.want, darkPaper: d.dark.paper, darkWant: d.dark.want },
  };
}
