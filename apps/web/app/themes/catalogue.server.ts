/**
 * Every list theme. To add one: create a file in ./defs exporting a Theme, then add it here.
 * Pages never import this; loaders turn the chosen theme into a ThemeView.
 */
import { agenda } from "./defs/agenda.ts";
import { birthday } from "./defs/birthday.ts";
import { blackFriday } from "./defs/black-friday.ts";
import { board } from "./defs/board.ts";
import { calendar } from "./defs/calendar.ts";
import { chanukah } from "./defs/chanukah.ts";
import { christmas } from "./defs/christmas.ts";
import { cyberMonday } from "./defs/cyber-monday.ts";
import { doc } from "./defs/doc.ts";
import { gallery } from "./defs/gallery.ts";
import { halloween } from "./defs/halloween.ts";
import { heat } from "./defs/heat.ts";
import { kwanzaa } from "./defs/kwanzaa.ts";
import { map } from "./defs/map.ts";
import { newYear } from "./defs/new-year.ts";
import { planner } from "./defs/planner.ts";
import { sections } from "./defs/sections.ts";
import { sheet } from "./defs/sheet.ts";
import { today } from "./defs/today.ts";
import { tracker } from "./defs/tracker.ts";
import { valentines } from "./defs/valentines.ts";
import type { Theme } from "./types.ts";
import { EXTERNAL_LAYOUT_TITLES, layoutSlugOf } from "../lib/formats.ts";
import type { ListFormat } from "../lib/types.ts";
import { decodeSeed, encodeSeed, PRESETS, seedToTheme, THEME_SLUG_RE } from "./custom.ts";
import { lookView, type ThemeView } from "./view.ts";

/** Templates: how a list is laid out. (The old Cards look, slug `default`, is retired: see resolveLook.) */
export const TEMPLATES: Theme[] = [sheet, today, agenda, calendar, map, planner, doc, board, sections, heat, tracker, gallery];

/** Occasions: how a list is dressed, on any template. In calendar order from the end of November. */
export const OCCASIONS: Theme[] = [blackFriday, cyberMonday, chanukah, christmas, kwanzaa, newYear, valentines, halloween, birthday];

/** Named everyday color presets, each derived via derive(seed) for AA contrast in light and dark. */
export const PRESET_THEMES: Theme[] = PRESETS.map((p) => seedToTheme(p.slug, p.name, p.seed, "preset", p.caption));

/** The occasions offered in the picker, the gallery and on the home page. */
export const OFFERED_OCCASIONS: Theme[] = OCCASIONS.filter((o) => o.offered !== false);

/** Whether a look may be offered (its occasion, if any, is in season). */
export function isOffered(look: Look): boolean {
  return !look.occasion || look.occasion.offered !== false;
}

/** Every look. */
export const THEMES: Theme[] = [...TEMPLATES, ...OCCASIONS, ...PRESET_THEMES];

const index = (list: Theme[]) => new Map(list.flatMap((t) => [[t.slug, t] as const, ...(t.aliases ?? []).map((a) => [a, t] as const)]));
const TEMPLATE_BY_SLUG = index(TEMPLATES);
const OCCASION_BY_SLUG = index(OCCASIONS);
const PRESET_BY_SLUG = index(PRESET_THEMES);

function resolveDressing(part: string): Theme | null {
  const raw = part.toLowerCase();
  const occ = OCCASION_BY_SLUG.get(raw) ?? PRESET_BY_SLUG.get(raw);
  if (occ) return occ;
  const seed = decodeSeed(raw);
  if (seed) return seedToTheme(encodeSeed(seed), "Custom", seed, "custom");
  return null;
}

/** The layout a list uses when it has none of its own (or a retired one): by format. */
export const FORMAT_TEMPLATE: Record<ListFormat, Theme> = { shopping: sheet, tasks: today, research: doc };

export interface Look {
  template: Theme;
  occasion: Theme | null;
  /** Canonical slug: `board`, `board--christmas`, `sheet--ocean`, or `sheet--c-12a594-s`. */
  slug: string;
}

/** The slug a list stores for a template and an occasion, preset, or custom seed. */
export function lookSlug(template: string, occasion: string | null, format: ListFormat = "shopping"): string {
  const t = TEMPLATE_BY_SLUG.get(template)?.slug ?? FORMAT_TEMPLATE[format].slug;
  const o = occasion ? (resolveDressing(occasion)?.slug ?? null) : null;
  return o ? `${t}--${o}` : t;
}

/**
 * Reads a stored look. `board`, `board--christmas`, `sheet--ocean`, `sheet--c-12a594-s`, old names
 * (`hanukkah`, `checklist`), a dressing alone (`christmas`, `ocean`), the retired Cards (`default`,
 * `default--christmas`), null and anything unknown: an unknown or retired layout falls back to the
 * format's default layout, keeping the dressing.
 */
export function resolveLook(slug: string | null | undefined, format: ListFormat = "shopping"): Look {
  const raw = (slug ?? "").toLowerCase();
  let template: Theme | undefined;
  let occasion: Theme | null = null;
  if (raw.includes("--")) {
    const [t, o] = raw.split("--", 2);
    template = TEMPLATE_BY_SLUG.get(t);
    occasion = resolveDressing(o);
  } else {
    template = TEMPLATE_BY_SLUG.get(raw);
    if (!template) occasion = resolveDressing(raw);
  }
  const tpl = template ?? FORMAT_TEMPLATE[format];
  return { template: tpl, occasion, slug: lookSlug(tpl.slug, occasion?.slug ?? null, format) };
}

/** Pages of their own under /themes/: never a look's slug (app/routes.ts). */
export const RESERVED_LOOK_SLUGS: ReadonlySet<string> = new Set(["community"]);

/** Like resolveLook, but null when either half is unknown (for URLs, where a typo should 404). */
export function parseLook(slug: string): Look | null {
  const raw = slug.toLowerCase();
  if (RESERVED_LOOK_SLUGS.has(raw)) return null;
  if (raw.includes("--")) {
    const [t, o] = raw.split("--", 2);
    if (!TEMPLATE_BY_SLUG.has(t) || !resolveDressing(o)) return null;
  } else if (!TEMPLATE_BY_SLUG.has(raw) && !resolveDressing(raw)) return null;
  return resolveLook(raw);
}

/**
 * Returns an unrecognized/iOS layout slug (`groceries`, `orders`, `renewals`, `compare`, `shelf`, or any
 * future valid layout slug) stored on a list so Web settings never overwrite it on save. Returns null for known
 * web templates, empty/default slugs, or dressing-only slugs.
 */
export function externalLayoutOf(storedTheme: string | null | undefined): string | null {
  const trimmed = (storedTheme ?? "").trim().toLowerCase();
  if (!trimmed) return null;
  if (!trimmed.includes("--") && resolveDressing(trimmed)) return null;
  const layout = layoutSlugOf(trimmed);
  if (!layout || TEMPLATE_BY_SLUG.has(layout) || layout.startsWith("c-")) return null;
  return layout;
}

/**
 * Preserves an iOS/external layout slug (`groceries`, `shelf`, etc.) when saving theme settings or starting a list
 * from a `?look=` parameter, while combining it with any valid dressing (`groceries--ocean`, `groceries--c-12a594-s`).
 * Known web templates and switching away from an external layout resolve normally via `resolveLook`.
 */
export function preserveLookSlug(rawSlug: string, format: ListFormat = "shopping", currentStoredTheme?: string | null): string {
  const raw = rawSlug.trim().toLowerCase();
  const [first, second] = raw.includes("--") ? raw.split("--", 2) : [raw, ""];
  const storedExt = externalLayoutOf(currentStoredTheme);
  const isPreserved = Boolean(
    first &&
      !TEMPLATE_BY_SLUG.has(first) &&
      (first in EXTERNAL_LAYOUT_TITLES || first === storedExt || externalLayoutOf(first) === first),
  );
  if (isPreserved) {
    const dress = second ? (resolveDressing(second)?.slug ?? null) : null;
    const candidate = dress ? `${first}--${dress}` : first;
    if (candidate.length <= 40 && THEME_SLUG_RE.test(candidate)) return candidate;
  }
  return resolveLook(rawSlug, format).slug;
}

export function getThemeView(slug: string | null | undefined, format: ListFormat = "shopping"): ThemeView {
  const look = resolveLook(slug, format);
  return lookView(look.template, look.occasion, look.slug);
}

export function templateViews(): ThemeView[] {
  return TEMPLATES.map((t) => lookView(t, null, t.slug));
}

/** Every occasion on one layout (Sheet unless another is given). */
export function occasionViews(template = "sheet", only?: readonly string[]): ThemeView[] {
  const tpl = TEMPLATE_BY_SLUG.get(template) ?? sheet;
  const list = only ? OCCASIONS.filter((o) => only.includes(o.slug)) : OFFERED_OCCASIONS;
  return list.map((o) => lookView(tpl, o, lookSlug(tpl.slug, o.slug)));
}

/** Every everyday color preset on one layout (Sheet unless another is given). */
export function presetViews(template = "sheet"): ThemeView[] {
  const tpl = TEMPLATE_BY_SLUG.get(template) ?? sheet;
  return PRESET_THEMES.map((p) => lookView(tpl, p, lookSlug(tpl.slug, p.slug)));
}

export function allThemeViews(): ThemeView[] {
  return [...templateViews(), ...occasionViews(), ...presetViews()];
}
