/**
 * Unified WCAG-AA-by-construction custom color theme engine.
 * One `derive(seed)` function serves named everyday presets and user-picked custom seeds across all
 * eight layouts in both light and dark modes.
 *
 * Canonical dressing slugs (combined with `<layout>--<dressing>`, max 23 chars, matching `^[a-z0-9][a-z0-9-]{0,39}$`):
 * - Named preset: `ocean`, `forest`, `clay`, … -> e.g. `sheet--ocean`
 * - Custom seed:  `c-<rrggbb>-<n|s|r>[-<card><font>]` -> e.g. `sheet--c-12a594-s`, `sections--c-c0582b-r-fc`
 */
import { FONTS, type Accents, type FontKey, type Palette, type Theme } from "./types.ts";
import type { ThemeView } from "./view.ts";

export type Tint = "none" | "soft" | "rich";
export type CardStyle = "raised" | "flat" | "outline";
export type FontPair = "modern" | "classic" | "rounded" | "editorial";

export interface Seed {
  /** Any hex color the person picked; lightness shifts (never hue) only as far as needed for AA contrast. */
  accent: string;
  /** How much of the accent's hue the page and cards take: none (neutral grey), soft, or rich. */
  tint: Tint;
  /** Optional card surface override; omitted keeps the layout's own card style. */
  card?: CardStyle;
  /** Optional typography override; omitted keeps the layout's own type. */
  font?: FontPair;
}

export interface DerivedPalette {
  light: Palette;
  dark: Palette;
  accents: { light: Accents; dark: Accents };
}

export interface Preset {
  slug: string;
  name: string;
  caption: string;
  seed: Seed;
}

export const THEME_SLUG_RE = /^[a-z0-9][a-z0-9-]{0,39}$/;

export const FONT_PAIRS: Record<FontPair, { name: string; display: FontKey; body: FontKey }> = {
  modern: { name: "Modern", display: "sans", body: "sans" },
  classic: { name: "Classic", display: "serif", body: "sans" },
  rounded: { name: "Rounded", display: "rounded", body: "rounded" },
  editorial: { name: "Editorial", display: "didone", body: "serif" },
};

const TINT_TO_CODE: Record<Tint, string> = { none: "n", soft: "s", rich: "r" };
const CODE_TO_TINT: Record<string, Tint> = { n: "none", s: "soft", r: "rich" };
const CARD_TO_CODE: Record<CardStyle, string> = { raised: "r", flat: "f", outline: "o" };
const CODE_TO_CARD: Record<string, CardStyle | undefined> = { r: "raised", f: "flat", o: "outline", d: undefined };
const FONT_TO_CODE: Record<FontPair, string> = { modern: "m", classic: "c", rounded: "r", editorial: "e" };
const CODE_TO_FONT: Record<string, FontPair | undefined> = { m: "modern", c: "classic", r: "rounded", e: "editorial", d: undefined };

const CUSTOM_SEED_RE = /^c-([0-9a-f]{6})-([nsr])(?:-([rfod])([mcred]))?$/;

// ---- color math (sRGB, HSL, WCAG 2.x) ----
const hex2rgb = (h: string) => [0, 2, 4].map((i) => parseInt(h.replace("#", "").slice(i, i + 2), 16) / 255);
const rgb2hex = (c: number[]) => `#${c.map((x) => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, "0")).join("")}`;

export function toHsl(hex: string): [number, number, number] {
  const [r, g, b] = hex2rgb(hex);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

export function hsl(h: number, s: number, l: number): string {
  const k = (n: number) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  return rgb2hex([0, 8, 4].map((n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
}

/** WCAG relative luminance, 0 (black) to 1 (white). */
export const luminance = (hex: string) => {
  const [r, g, b] = hex2rgb(hex).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const ratio = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

/** The color of hue h and saturation s nearest to lightness `from` that reaches `need` against every background. */
export function reach(h: number, s: number, from: number, against: string[], need: number, dir: -1 | 1): string {
  for (let l = from; l >= 0 && l <= 1; l += dir * 0.005) {
    const c = hsl(h, s, l);
    if (against.every((bg) => ratio(c, bg) >= need + 0.05)) return c;
  }
  return dir < 0 ? "#000000" : "#ffffff";
}

/** `a` with `t` (0 to 1) of `b` mixed in, in sRGB as CSS color-mix does. */
export const mix = (a: string, b: string, t: number) => {
  const [x, y] = [hex2rgb(a), hex2rgb(b)];
  return rgb2hex(x.map((v, i) => v + (y[i]! - v) * t));
};

export const isHex = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);

export function normalizeHex(v: unknown, fallback = "#0a6fe0"): string {
  return isHex(v) ? v.toLowerCase() : fallback;
}

/** Encodes a custom seed into its canonical dressing slug (`c-<rrggbb>-<n|s|r>[-<cf>]`). */
export function encodeSeed(seed: Seed): string {
  const hex = normalizeHex(seed.accent).slice(1);
  const tint = TINT_TO_CODE[seed.tint] ?? "s";
  const card = seed.card ? CARD_TO_CODE[seed.card] : "d";
  const font = seed.font ? FONT_TO_CODE[seed.font] : "d";
  if (card === "d" && font === "d") return `c-${hex}-${tint}`;
  return `c-${hex}-${tint}-${card}${font}`;
}

/** Decodes a custom seed dressing slug (`c-<rrggbb>-<n|s|r>[-<cf>]`), or null if invalid. */
export function decodeSeed(part: string): Seed | null {
  const m = CUSTOM_SEED_RE.exec(part.toLowerCase());
  if (!m) return null;
  const [, hex, tintCode, cardCode, fontCode] = m;
  const tint = CODE_TO_TINT[tintCode];
  if (!tint) return null;
  const seed: Seed = { accent: `#${hex}`, tint };
  if (cardCode && CODE_TO_CARD[cardCode]) seed.card = CODE_TO_CARD[cardCode];
  if (fontCode && CODE_TO_FONT[fontCode]) seed.font = CODE_TO_FONT[fontCode];
  return seed;
}

/** A full palette and accents for each mode, every pair the contrast check tests passing by construction. */
export function derive(seed: Seed): DerivedPalette {
  const [h, s0, l0] = toHsl(normalizeHex(seed.accent));
  const s = Math.max(s0, 0.08);
  const t = { none: 0, soft: 1, rich: 2 }[seed.tint] ?? 1;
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
    const warn = reach(amberH, 0.9, dark ? 0.65 : 0.3, [card, warnSoft], 4.5, dir);
    const danger = reach(355, 0.85, dark ? 0.65 : 0.42, [card], 4.5, dir);
    const line = hsl(h, ts * 0.5, dark ? 0.22 : 0.89);
    const lineStrong = reach(h, ts * 0.4, dark ? 0.4 : 0.6, [card], 3, dir);
    // Board's header band and Heat's bars: the accent, deepened until white text (and 16% white chips) read on it.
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

/** Whether derive() shifted the picked accent's lightness in light and/or dark mode to maintain AA readability. */
export function accentAdjusted(seed: Seed, derived: DerivedPalette = derive(seed)): { light: boolean; dark: boolean } {
  const [h, s0, l0] = toHsl(normalizeHex(seed.accent));
  const base = hsl(h, Math.max(s0, 0.08), l0);
  return { light: derived.light.want !== base, dark: derived.dark.want !== base };
}

/** True when derive() shifted the picked accent's lightness to maintain AA readability. */
export function isAccentAdjusted(seed: Seed, derived: DerivedPalette = derive(seed), scheme?: "light" | "dark"): boolean {
  const adj = accentAdjusted(seed, derived);
  return scheme === "light" ? adj.light : scheme === "dark" ? adj.dark : adj.light && adj.dark;
}

/** Twelve everyday color presets, each a named seed derived through the same AA engine. */
export const PRESETS: Preset[] = [
  { slug: "ocean", name: "Ocean", caption: "Deep blue", seed: { accent: "#0077b6", tint: "rich", card: "raised" } },
  { slug: "forest", name: "Forest", caption: "Pine green", seed: { accent: "#2d6a4f", tint: "rich", card: "flat", font: "classic" } },
  { slug: "clay", name: "Clay", caption: "Warm terracotta", seed: { accent: "#c0582b", tint: "rich", card: "flat", font: "classic" } },
  { slug: "mono", name: "Mono", caption: "Neutral ink", seed: { accent: "#3a3a3c", tint: "none", card: "outline" } },
  { slug: "citrus", name: "Citrus", caption: "Golden amber", seed: { accent: "#e0a100", tint: "soft", card: "raised", font: "rounded" } },
  { slug: "plum", name: "Plum", caption: "Rich violet", seed: { accent: "#7b2cbf", tint: "rich", card: "raised", font: "editorial" } },
  { slug: "rose", name: "Rose", caption: "Soft berry", seed: { accent: "#d6336c", tint: "soft", card: "raised", font: "rounded" } },
  { slug: "slate", name: "Slate", caption: "Steel blue", seed: { accent: "#4a6fa5", tint: "soft", card: "outline" } },
  { slug: "sand", name: "Sand", caption: "Warm linen", seed: { accent: "#a07a3c", tint: "rich", card: "flat", font: "editorial" } },
  { slug: "mint", name: "Mint", caption: "Fresh teal", seed: { accent: "#12a594", tint: "soft", card: "raised", font: "rounded" } },
  { slug: "ember", name: "Ember", caption: "Crisp crimson", seed: { accent: "#e5383b", tint: "none", card: "outline" } },
  { slug: "lagoon", name: "Lagoon", caption: "Coastal cyan", seed: { accent: "#00a6c7", tint: "rich", card: "flat" } },
];

export const PRESET_BY_SLUG = new Map<string, Preset>(PRESETS.map((p) => [p.slug, p]));

/** Curated swatches offered alongside the color wheel in the custom theme picker. */
export const SWATCHES = ["#0a6fe0", "#00a6c7", "#12a594", "#2d6a4f", "#e0a100", "#c0582b", "#e5383b", "#d6336c", "#7b2cbf", "#3a3a3c"];

/** Builds a Theme definition from a seed (for presets and custom seeds) so lookView/lookColors treat it uniformly. */
export function seedToTheme(slug: string, name: string, seed: Seed, group: "preset" | "custom" = "custom", caption?: string): Theme {
  const d = derive(seed);
  const f = seed.font ? FONT_PAIRS[seed.font] : undefined;
  return {
    slug,
    name,
    caption: caption ?? (group === "custom" ? "Custom color" : "Color theme"),
    group,
    offered: true,
    idea: group === "custom" ? `Custom color theme (${normalizeHex(seed.accent)}).` : `${name} color theme.`,
    light: d.light,
    dark: d.dark,
    accents: d.accents,
    card: seed.card,
    fonts: f ? { display: f.display, body: f.body } : undefined,
  };
}

const CSS_KEYS: Record<keyof Palette, string> = {
  paper: "paper", card: "card", sunk: "sunk", ink: "ink", ink2: "ink-2", ink3: "ink-3", line: "line", lineStrong: "line-strong",
  want: "want", wantInk: "want-ink", wantSoft: "want-soft", deal: "deal", dealSoft: "deal-soft", warn: "warn", warnSoft: "warn-soft", danger: "danger", shadow: "shadow",
};

const LIGHT_SHADOW = "0 1px 0 rgb(0 0 0 / 0.04), 0 8px 24px -12px rgb(0 0 0 / 0.18)";
const DARK_SHADOW = "0 1px 0 rgb(0 0 0 / 0.3), 0 10px 30px -14px rgb(0 0 0 / 0.7)";

/**
 * Applies a derived seed onto a base layout ThemeView (used on the client for instant live previews
 * without round-tripping to the server). Matches server `lookView(template, seedToTheme(...), slug)`.
 */
export function customView(base: ThemeView, seed: Seed, name: string, slug?: string, preDerived?: DerivedPalette): ThemeView {
  const d = preDerived ?? derive(seed);
  const fixedDark = base.scheme === "dark";
  const style = { ...base.style };
  for (const [mode, prefix] of [["light", "tl"], ["dark", "td"]] as const) {
    const m = fixedDark ? "dark" : mode;
    for (const [k, css] of Object.entries(CSS_KEYS)) {
      const v = d[m][k as keyof Palette];
      if (v) style[`--${prefix}-${css}`] = v;
    }
    const a = d.accents[m];
    style[`--${prefix}-occ-band`] = a.band;
    style[`--${prefix}-occ-band-alt`] = a.bandAlt;
    style[`--${prefix}-occ-band-ink`] = a.bandInk;
    style[`--${prefix}-occ-hot`] = a.hot;
    style[`--${prefix}-occ-cool`] = a.cool;
    style[`--${prefix}-occ-bar-ink`] = a.barInk;
    if (seed.card === "flat" || seed.card === "outline") {
      style[`--${prefix}-shadow`] = "none";
    } else if (seed.card === "raised") {
      style[`--${prefix}-shadow`] = m === "dark" ? DARK_SHADOW : LIGHT_SHADOW;
    }
  }
  if (seed.card === "outline") {
    style["--card-border-w"] = "1.5px";
  } else if (seed.card) {
    delete style["--card-border-w"];
  }
  if (seed.font) {
    const f = FONT_PAIRS[seed.font];
    style["--font-display"] = FONTS[f.display];
    style["--font-occ-display"] = FONTS[f.display];
    style["--font-sans"] = FONTS[f.body];
  }
  const dressingSlug = slug?.includes("--") ? slug.split("--", 2)[1] : encodeSeed(seed);
  const fullSlug = slug ?? `${base.template}--${dressingSlug}`;
  const isPreset = PRESET_BY_SLUG.has(dressingSlug);
  const light = fixedDark ? d.dark : d.light;
  return {
    ...base,
    slug: fullSlug,
    occasion: dressingSlug,
    group: isPreset ? "preset" : "custom",
    name: `${base.name} · ${name}`,
    className: base.className.replace(/\bno-occ\b/, `occ-${dressingSlug} has-occ`).replace(/\btheme-\S+/, `theme-${fullSlug}`),
    style,
    swatch: { paper: light.paper, card: light.card, ink: light.ink, want: light.want, darkPaper: d.dark.paper, darkWant: d.dark.want },
  };
}
