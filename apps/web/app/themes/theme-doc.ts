/**
 * Account themes made by people and their agents (a `ThemeDoc` from the API), as this site draws them.
 *
 * A ThemeDoc's values end up in a style attribute, and React writes a custom property's value as it is: a "color" such
 * as `red;background-image:url(…)` would become a declaration of its own. So nothing from the API is trusted here,
 * whatever the server already checked: `themeDoc()` rebuilds the document from values that match a strict hex pattern or
 * a known word, and answers null for anything else. Only its result can be painted.
 */
import type { CSSProperties } from "react";
import type { AppearanceMode, ThemeColors, ThemeDoc, ThemeFace, ThemeInput } from "../lib/types.ts";
import type { Surface } from "./account.ts";
import { derive, luminance, mix, ratio, reach, toHsl, type Tint } from "./custom.ts";
import { FONTS } from "./types.ts";

export const THEME_KEYS = ["paper", "card", "sunk", "ink", "ink_2", "ink_3", "line", "line_strong", "accent", "on_accent", "accent_soft"] as const satisfies ReadonlyArray<keyof ThemeColors>;
export const THEME_LABELS: Record<keyof ThemeColors, string> = {
  paper: "Page", card: "Card", sunk: "Well", ink: "Text", ink_2: "Second text", ink_3: "Quiet text",
  line: "Line", line_strong: "Border", accent: "Accent", on_accent: "On accent", accent_soft: "Soft accent",
};
const HEX = /^#[0-9a-f]{6}$/;
const FACES = ["default", "serif", "rounded", "mono"] as const;
const RADII = ["sharp", "soft", "round"] as const;
const CARDS = ["raised", "flat", "outlined"] as const;

/** A plain object with exactly these keys, or null. */
function exactly(v: unknown, keys: readonly string[]): Record<string, unknown> | null {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return null;
  const own = Object.keys(v);
  return own.length === keys.length && keys.every((k) => Object.hasOwn(v, k)) ? (v as Record<string, unknown>) : null;
}
const oneOf = <T extends string>(v: unknown, words: readonly T[]): T | null => words.find((w) => w === v) ?? null;

function themeColors(v: unknown): ThemeColors | null {
  const o = exactly(v, THEME_KEYS);
  if (!o) return null;
  const out = {} as ThemeColors;
  for (const k of THEME_KEYS) {
    const c = o[k];
    if (typeof c !== "string" || c.length !== 7 || !HEX.test(c)) return null;
    out[k] = c;
  }
  return out;
}

/** The document, rebuilt from checked values, or null when any part of it isn't exactly a version 1 ThemeDoc. */
export function themeDoc(v: unknown): ThemeDoc | null {
  const o = exactly(v, ["v", "colors", "type", "shape"]);
  if (!o || o.v !== 1) return null;
  const colors = exactly(o.colors, ["light", "dark"]);
  const type = exactly(o.type, ["display", "body"]);
  const shape = exactly(o.shape, ["radius", "card"]);
  if (!colors || !type || !shape) return null;
  const light = themeColors(colors.light), dark = themeColors(colors.dark);
  const display = oneOf(type.display, FACES), body = oneOf(type.body, FACES);
  const radius = oneOf(shape.radius, RADII), card = oneOf(shape.card, CARDS);
  if (!light || !dark || !display || !body || !radius || !card) return null;
  return { v: 1, colors: { light, dark }, type: { display, body }, shape: { radius, card } };
}

/** A theme id as the API issues it: the only kind that goes into a cookie or an address. */
export const THEME_ID = /^thm_[A-Za-z0-9_-]{1,64}$/;
export const isThemeId = (v: unknown): v is string => typeof v === "string" && THEME_ID.test(v);
export const THEME_SLUG = /^[a-z0-9][a-z0-9-]{0,39}$/;
export const USERNAME = /^[a-z0-9][a-z0-9-]{2,39}$/;

export type Scheme = "light" | "dark";
/** Whether system chrome over this page color should be light or dark: whichever of white and black text reads better. */
export const schemeOf = (paper: string): Scheme => (luminance(paper) < 0.179 ? "dark" : "light");

// ---- What this site draws besides the eleven colors ----

const DEEP = { light: { danger: "#a6293d", deal: "#18683e", dealSoft: "#e9f6ee", warn: "#8a5300", warnSoft: "#fdf3e1" }, dark: { danger: "#ee9994", deal: "#92c7a5", dealSoft: "#25382c", warn: "#dbb47d", warnSoft: "#393023" } } as const;
const COVERS = { light: { mint: "#c2ead8", amber: "#ffe1a1", rose: "#ffd4df" }, dark: { mint: "#2c4a3e", amber: "#4d4026", rose: "#523641" } } as const;
/** Agent tag hues (app.css, --agent-0 to --agent-7), in their order. */
const AGENTS = {
  light: ["#7c3aed", "#0e7490", "#c2410c", "#15803d", "#be185d", "#1d4ed8", "#a16207", "#4d7c0f"],
  dark: ["#b79cff", "#5fd0e6", "#ff9a62", "#6ee391", "#ff7fb8", "#8fb0ff", "#f0c25a", "#b5e05a"],
} as const;

/** The strongest wash of `color` over `base` on which every one of `texts` still reads. `base` itself always does. */
function wash(color: string, base: string, texts: string[], strength = 1): string {
  for (let t = strength; t > 0.02; t -= 0.05) {
    const c = mix(base, color, t);
    if (texts.every((x) => ratio(x, c) >= 4.5)) return c;
  }
  return base;
}

/** `color` as it is when it reads on every background, else the same hue at the nearest lightness that does. */
function readable(color: string, on: string[], scheme: Scheme, need = 4.5): string {
  if (on.every((bg) => ratio(color, bg) >= need)) return color;
  const [h, s, l] = toHsl(color);
  return reach(h, s, l, on, need, scheme === "dark" ? 1 : -1);
}

/** Error messages and danger buttons are red on a wash of up to 11% of that red (.form-error, .btn-danger), so red needs room. */
function dangerOn(surfaces: string[], base: string, scheme: Scheme): string {
  let red = base;
  for (let need = 4.5; need <= 7; need += 0.25) {
    red = readable(base, surfaces, scheme, need);
    if (surfaces.every((bg) => ratio(red, mix(bg, red, 0.11)) >= 4.5)) break;
  }
  return red;
}

/** Every custom property the site needs for one mode, from the eleven colors: names it uses to hex values. */
export function themeTokens(c: ThemeColors): Record<string, string> {
  const scheme = schemeOf(c.paper);
  const dark = scheme === "dark";
  const surfaces = [c.paper, c.card, c.sunk];
  const texts = [c.ink, c.ink_2, c.ink_3, c.accent];
  const deep = DEEP[scheme], cover = COVERS[scheme];
  const lilac = wash(c.accent_soft, c.paper, texts);
  const danger = dangerOn(surfaces, deep.danger, scheme);
  const deal = readable(deep.deal, surfaces, scheme);
  const warn = readable(deep.warn, surfaces, scheme);
  const edge = dark ? c.line_strong : c.ink_3;
  return {
    "--paper": c.paper, "--card": c.card, "--sunk": c.sunk,
    "--ink": c.ink, "--ink-2": c.ink_2, "--ink-3": c.ink_3,
    "--line": c.line, "--line-strong": c.line_strong,
    "--want": c.accent, "--want-ink": c.on_accent, "--want-soft": c.accent_soft,
    // Status colors aren't part of a theme: they keep their hue and move only as far as this paper makes them.
    "--danger": danger,
    "--deal": deal, "--deal-soft": wash(deep.dealSoft, c.card, [deal]),
    "--warn": warn, "--warn-soft": wash(deep.warnSoft, c.card, [warn]),
    ...Object.fromEntries(AGENTS[scheme].map((hue, i) => [`--agent-${i}`, readable(hue, surfaces, scheme)])),
    // Paper covers: each keeps its own hue, washed over this page.
    "--book-lilac": lilac,
    "--book-mint": wash(cover.mint, c.paper, texts, 0.85),
    "--book-amber": wash(cover.amber, c.paper, texts, 0.85),
    "--book-rose": wash(cover.rose, c.paper, texts, 0.85),
    "--book-edge": edge,
    "--cover-paper": lilac, "--cover-ink": c.ink, "--cover-secondary": c.ink_2,
    "--cover-button": c.accent, "--cover-button-ink": c.on_accent,
    // The home page's notebook: a card of this theme with its own ruling and a spine in the accent.
    "--notebook-paper": c.card, "--notebook-ink": c.ink, "--notebook-rule": c.line,
    "--notebook-edge": edge, "--notebook-spine": mix(c.paper, c.accent, 0.55),
  };
}

const FACE: Record<Exclude<ThemeFace, "default">, string> = {
  serif: `"Newsreader Variable", ${FONTS.serif}`,
  rounded: FONTS.rounded,
  mono: FONTS.mono,
};
const RADIUS = { sharp: "4px", soft: "18px", round: "28px" } as const;

/** Type and shape: the same in both modes. Radius and card style reach cards and panels, never buttons or fields. */
export function themeShape(doc: ThemeDoc): Record<string, string> {
  const out: Record<string, string> = { "--r-card": RADIUS[doc.shape.radius] };
  if (doc.type.display !== "default") out["--font-display"] = FACE[doc.type.display];
  // Large headings are set tight for the standard face; a serif's words run into each other at that.
  if (doc.type.display === "serif") out["--display-tracking"] = "-.015em";
  if (doc.type.body !== "default") out["--font-sans"] = FACE[doc.type.body];
  out["--card-border-w"] = doc.shape.card === "outlined" ? "1.5px" : "1px";
  return out;
}
const shadow = (doc: ThemeDoc, light: string, dark: string) => (doc.shape.card === "raised" ? `0 3px 0 ${light === dark ? light : `light-dark(${light}, ${dark})`}` : "none");
/** A raised card's offset edge, in this page's own ink: faint on light paper, none on dark, as the standard look has it. */
const shade = (c: ThemeColors) => (schemeOf(c.paper) === "dark" ? "#00000000" : `${c.ink}19`);

export interface Painted {
  /** `data-theme` on <html>: undefined follows the device. */
  scheme: Scheme | undefined;
  style: CSSProperties;
  /** The browser's own bars, for each device setting. */
  bars: Record<Scheme, string>;
}

/** One mode's colors as a style of their own: for a preview inside a page (`.theme-scope`). */
export function scopeStyle(doc: ThemeDoc, mode: Scheme): CSSProperties {
  const c = doc.colors[mode];
  return { colorScheme: schemeOf(c.paper), ...themeTokens(c), ...themeShape(doc), "--shadow": shadow(doc, shade(c), shade(c)) } as CSSProperties;
}

/**
 * The same for a small picture of a theme (ThemeTile), with only what it draws: a page can show fifty of them, and
 * everything else in themeTokens() is worked out color by color.
 */
export function tileStyle(doc: ThemeDoc, mode: Scheme): CSSProperties {
  const c = doc.colors[mode];
  const { "--font-sans": _, ...shape } = themeShape(doc);
  return {
    colorScheme: schemeOf(c.paper), "--paper": c.paper, "--card": c.card, "--ink": c.ink, "--ink-3": c.ink_3, "--line": c.line, "--want": c.accent,
    ...shape, "--shadow": shadow(doc, shade(c), shade(c)),
  } as CSSProperties;
}

/**
 * The theme on <html>, for a person's display mode. Light or dark chrome (form controls, scroll bars, status colors)
 * follows the paper being drawn, not the mode's name: an "always dark" theme is dark in light mode too.
 */
export function paintTheme(doc: ThemeDoc, mode: AppearanceMode): Painted {
  if (mode !== "system") {
    const c = doc.colors[mode];
    const scheme = schemeOf(c.paper);
    const { colorScheme: _, ...style } = scopeStyle(doc, mode) as Record<string, string>;
    return { scheme, style: style as CSSProperties, bars: { light: c.paper, dark: c.paper } };
  }
  let { light, dark } = doc.colors;
  const lightScheme = schemeOf(light.paper), darkScheme = schemeOf(dark.paper);
  // Light mode on dark paper and dark mode on light paper: each device setting gets the set that matches it.
  if (lightScheme === "dark" && darkScheme === "light") [light, dark] = [dark, light];
  const same = lightScheme === darkScheme;
  // One scheme for both: `light-dark()` can't tell the device's settings apart any more, so app.css keeps a pair of
  // switches (--dev-light, --dev-dark) of which the device's own setting leaves exactly one color standing.
  const pick = (l: string, d: string) => (l === d ? l : same ? `var(--dev-light, ${l}) var(--dev-dark, ${d})` : `light-dark(${l}, ${d})`);
  const a = themeTokens(light), b = themeTokens(dark);
  const style: Record<string, string> = {};
  for (const k of Object.keys(a)) style[k] = pick(a[k]!, b[k]!);
  Object.assign(style, themeShape(doc));
  // The widest face: on the narrowest phones the menu gives up a little room, or it runs into the name beside it.
  if (doc.type.body === "mono") Object.assign(style, { "--menu-size": ".8125rem", "--menu-pad": ".25rem" });
  style["--shadow"] = doc.shape.card === "raised" ? `0 3px 0 ${pick(shade(light), shade(dark))}` : "none";
  return { scheme: same ? lightScheme : undefined, style: style as CSSProperties, bars: { light: light.paper, dark: dark.paper } };
}

// ---- Starting a theme from one color ----

const toColors = (p: Surface): ThemeColors => ({
  paper: p.paper, card: p.card, sunk: p.sunk, ink: p.ink, ink_2: p.ink2, ink_3: p.ink3,
  line: p.line, line_strong: p.lineStrong, accent: p.want, on_accent: p.wantInk, accent_soft: p.wantSoft,
});

/** What the "Start from a color" form posts: both modes, every color, from the engine the custom list looks use. */
export function themeFromColor(accent: string, tint: Tint, type?: ThemeInput["type"], shape?: ThemeInput["shape"]): ThemeInput {
  const d = derive({ accent, tint });
  return { light: toColors(d.light), dark: toColors(d.dark), ...(type ? { type } : {}), ...(shape ? { shape } : {}) };
}

/** A built-in account palette as a ThemeDoc, with the standard type and shape. */
export const paletteDoc = (p: { light: Surface; dark: Surface }): ThemeDoc => ({
  v: 1, colors: { light: toColors(p.light), dark: toColors(p.dark) }, type: { display: "default", body: "default" }, shape: { radius: "soft", card: "raised" },
});

/** A number from a username, for a generated avatar: the same name always gives the same one. */
export function nameSeed(name: string): number {
  let h = 2166136261;
  for (const ch of name) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619) >>> 0;
  return h;
}
