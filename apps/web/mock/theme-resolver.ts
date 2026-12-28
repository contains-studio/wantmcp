/**
 * The mock's stand-in for the server's theme resolver: a ThemeInput in, a complete ThemeDoc that keeps the contrast
 * promise out, with a sentence for each color it had to move. The real server has its own; this one exists so the site
 * can be built and tested against documents of the same kind.
 */
import type { ThemeColors, ThemeDoc, ThemeInput } from "../app/lib/types.ts";
import { hsl, luminance, mix, ratio, reach, toHsl } from "../app/themes/custom.ts";
import { schemeOf, THEME_KEYS } from "../app/themes/theme-doc.ts";

export class ThemeInputError extends Error {}
const fail = (m: string): never => {
  throw new ThemeInputError(m);
};
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
function only(v: unknown, keys: readonly string[], where: string): Record<string, unknown> {
  if (!isObject(v)) return fail(`${where} must be an object`);
  for (const k of Object.keys(v)) if (!keys.includes(k)) fail(`${where}.${k} is not part of a theme (${keys.join(", ")})`);
  return v;
}

function hex(v: unknown, where: string): string {
  const s = typeof v === "string" ? v.toLowerCase() : "";
  if (/^#[0-9a-f]{6}$/.test(s)) return s;
  if (/^#[0-9a-f]{3}$/.test(s)) return `#${[...s.slice(1)].map((c) => c + c).join("")}`;
  return fail(`${where} must be a hex color such as #1a2b3c`);
}

type Given = Partial<ThemeColors> & Pick<ThemeColors, "paper" | "ink" | "accent">;
function given(v: unknown, where: string): Given {
  const o = only(v, THEME_KEYS, where);
  const out: Record<string, string> = {};
  for (const [k, c] of Object.entries(o)) out[k] = hex(c, `${where}.${k}`);
  for (const k of ["paper", "ink", "accent"]) if (!out[k]) fail(`${where}.${k} is required`);
  return out as Given;
}

/** Paper must be light enough or dark enough that some ink can reach 7:1 on it. */
function surface(c: string, dark: boolean): string {
  let [h, s, l] = toHsl(c);
  while (dark ? luminance(hsl(h, s, l)) > 0.09 : luminance(hsl(h, s, l)) < 0.33) l += dark ? -0.01 : 0.01;
  const out = hsl(h, s, l);
  return Math.abs(luminance(out) - luminance(c)) < 0.002 ? c : out;
}

function complete(g: Given, mode: string, adjusted: string[]): ThemeColors {
  const dark = schemeOf(g.paper) === "dark";
  const dir = dark ? 1 : -1;
  const note = (key: string, from: string | undefined, to: string, on: string) => {
    if (from && from !== to) adjusted.push(`${mode}.${key} ${luminance(to) > luminance(from) ? "lightened" : "darkened"} from ${from} to ${to} so it reads on ${on}`);
    return to;
  };
  const paper = note("paper", g.paper, surface(g.paper, dark), "itself with text");
  const card = note("card", g.card, surface(g.card ?? mix(paper, "#ffffff", dark ? 0.06 : 0.6), dark), "the text colors");
  const sunk = note("sunk", g.sunk, surface(g.sunk ?? mix(paper, dark ? "#000000" : g.ink, dark ? 0.25 : 0.06), dark), "the text colors");
  const surfaces = [paper, card, sunk];
  const reads = (key: keyof ThemeColors, from: string | undefined, start: string, on: string[], need: number, where: string) => {
    if (on.every((bg) => ratio(start, bg) >= need)) return note(key, from, start, where);
    const [h, s, l] = toHsl(start);
    return note(key, from, reach(h, s, l, on, need, dir), where);
  };
  const ink = reads("ink", g.ink, g.ink, surfaces, 7, `${mode}.paper`);
  const ink_2 = reads("ink_2", g.ink_2, g.ink_2 ?? mix(ink, paper, 0.2), surfaces, 4.5, `${mode}.paper`);
  const ink_3 = reads("ink_3", g.ink_3, g.ink_3 ?? mix(ink, paper, 0.36), surfaces, 4.5, `${mode}.paper`);
  const accent = reads("accent", g.accent, g.accent, [paper, card], 4.5, `${mode}.paper`);
  let soft = g.accent_soft ?? mix(paper, accent, 0.16);
  for (let t = 0; t <= 1 && ratio(accent, soft) < 4.5; t += 0.05) soft = mix(soft, paper, t);
  if (ratio(accent, soft) < 4.5) soft = paper;
  const best = ratio("#ffffff", accent) >= ratio("#000000", accent) ? "#ffffff" : "#000000";
  const on_accent = g.on_accent && ratio(g.on_accent, accent) >= 4.5 ? g.on_accent : best;
  const line = g.line ?? mix(paper, ink, 0.16);
  const line_strong = reads("line_strong", g.line_strong, g.line_strong ?? mix(paper, ink, 0.45), [paper], 3, `${mode}.paper`);
  return {
    paper, card, sunk, ink, ink_2, ink_3, line, line_strong, accent,
    on_accent: note("on_accent", g.on_accent, on_accent, `${mode}.accent`),
    accent_soft: note("accent_soft", g.accent_soft, soft, `${mode}.accent`),
  };
}

/** The other mode's paper, ink and accent: the same hues, lightness turned over. */
function turned(g: Given): Given {
  const flip = (c: string, s0 = 1) => {
    const [h, s, l] = toHsl(c);
    return hsl(h, s * s0, 1 - l);
  };
  return { paper: flip(g.paper, 0.8), ink: flip(g.ink, 0.8), accent: flip(g.accent) };
}

const FACES = ["default", "serif", "rounded", "mono"];
const word = <T extends string>(v: unknown, words: string[], fallback: T, where: string): T => {
  if (v === undefined) return fallback;
  return words.includes(v as string) ? (v as T) : fail(`${where} must be one of ${words.join(", ")}`);
};

export function resolveTheme(raw: unknown): { doc: ThemeDoc; adjusted: string[] } {
  const o = only(raw, ["light", "dark", "type", "shape"], "theme") as ThemeInput;
  if (!o.light && !o.dark) fail("theme needs light or dark colors");
  const adjusted: string[] = [];
  const light = o.light ? given(o.light, "light") : null, dark = o.dark ? given(o.dark, "dark") : null;
  const type = only(o.type ?? {}, ["display", "body"], "type"), shape = only(o.shape ?? {}, ["radius", "card"], "shape");
  const doc: ThemeDoc = {
    v: 1,
    colors: { light: complete(light ?? turned(dark!), "light", adjusted), dark: complete(dark ?? turned(light!), "dark", adjusted) },
    type: { display: word(type.display, FACES, "default", "type.display"), body: word(type.body, FACES, "default", "type.body") },
    shape: { radius: word(shape.radius, ["sharp", "soft", "round"], "soft", "shape.radius"), card: word(shape.card, ["raised", "flat", "outlined"], "raised", "shape.card") },
  };
  if (!light || !dark) adjusted.push(`The ${light ? "dark" : "light"} colors were worked out from the ${light ? "light" : "dark"} ones.`);
  return { doc, adjusted };
}
