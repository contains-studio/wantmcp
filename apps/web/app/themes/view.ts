import { FONTS, type Accents, type Layout, type Palette, type Theme } from "./types.ts";
import { SITE } from "./site.ts";

/** What a page needs to render a look: serialisable, no theme code on the client. */
export interface ThemeView {
  /** The look's slug as stored on a list: `board`, `christmas`, `board--christmas`. */
  slug: string;
  name: string;
  /** Three words or fewer, for thumbnails. */
  caption: string;
  template: string;
  occasion: string | null;
  group: Theme["group"];
  idea: string;
  layout: Layout;
  checklist: boolean;
  scheme: "light" | "dark" | null;
  natural: "shopping" | "tasks" | "research";
  /** The stylesheets this look needs (template, then occasion), each loaded only where used. */
  stylesheets: string[];
  /** Class names for the themed wrapper. */
  className: string;
  /** Custom properties for the themed wrapper's style attribute. */
  style: Record<string, string>;
  /** A few colours for swatches. */
  swatch: { paper: string; card: string; ink: string; want: string; darkPaper: string; darkWant: string };
}

const KEYS: Array<[keyof Palette, string]> = [
  ["paper", "paper"],
  ["card", "card"],
  ["sunk", "sunk"],
  ["ink", "ink"],
  ["ink2", "ink-2"],
  ["ink3", "ink-3"],
  ["line", "line"],
  ["lineStrong", "line-strong"],
  ["want", "want"],
  ["wantInk", "want-ink"],
  ["wantSoft", "want-soft"],
  ["deal", "deal"],
  ["dealSoft", "deal-soft"],
  ["warn", "warn"],
  ["warnSoft", "warn-soft"],
  ["danger", "danger"],
];

const ACCENT_KEYS: Array<[keyof Accents, string]> = [
  ["band", "band"],
  ["bandAlt", "band-alt"],
  ["bandInk", "band-ink"],
  ["hot", "hot"],
  ["cool", "cool"],
  ["barInk", "bar-ink"],
];

/** An sRGB mix of two hex colours, as CSS color-mix(in srgb, a, b t%) draws it (for contrast pairs over a tint). */
export const mix = (a: string, b: string, t: number) => {
  const h = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(h(a, i) * (1 - t) + h(b, i) * t).toString(16).padStart(2, "0")).join("")}`;
};

export const HEAT_HOT = "#c4122f";
export const HEAT_COOL = "#3a3fc4";

/** The palette and accents a look uses in one mode. */
export function lookColors(template: Theme, occasion: Theme | null, mode: "light" | "dark"): { palette: Palette; accents: Accents } {
  // If either half is always dark, the look is always dark and uses the dark palette in both modes.
  const fixedDark = template.scheme === "dark" || occasion?.scheme === "dark";
  const m = fixedDark ? "dark" : mode;
  // Layouts take the site's neutrals and accent unless they bring their own palette; occasions, presets, and custom seeds always override.
  const palette = occasion ? occasion[m] : template.ownPalette ? template[m] : SITE[m];
  const accents: Accents = {
    band: palette.ink,
    bandAlt: palette.ink2,
    bandInk: palette.paper,
    hot: HEAT_HOT,
    cool: HEAT_COOL,
    barInk: "#ffffff",
    ...template.accents?.[m],
    ...occasion?.accents?.[m],
  };
  return { palette, accents };
}

/** Combines a template and an optional occasion, preset or custom seed into what a page needs. */
export function lookView(template: Theme, occasion: Theme | null, slug: string): ThemeView {
  // The layout sets the shape; an occasion, preset or custom seed dresses it.
  const dressed = template;
  const isDerived = occasion?.group === "preset" || occasion?.group === "custom";
  const card = isDerived && occasion?.card ? occasion.card : dressed.card;
  const style: Record<string, string> = {};
  for (const [mode, prefix] of [["light", "tl"], ["dark", "td"]] as const) {
    const { palette: p, accents: a } = lookColors(template, occasion, mode);
    for (const [k, css] of KEYS) style[`--${prefix}-${css}`] = p[k] as string;
    for (const [k, css] of ACCENT_KEYS) style[`--${prefix}-occ-${css}`] = a[k];
    style[`--${prefix}-motif`] = "none"; // header art now comes from occasion stylesheets
    const flat = card === "flat" || card === "outline";
    style[`--${prefix}-shadow`] = flat
      ? "none"
      : p.shadow ?? (mode === "dark" ? "0 1px 0 rgb(0 0 0 / 0.3), 0 10px 30px -14px rgb(0 0 0 / 0.7)" : "0 1px 0 rgb(0 0 0 / 0.04), 0 8px 24px -12px rgb(0 0 0 / 0.18)");
  }
  if (dressed.fonts?.display) style["--font-display"] = FONTS[dressed.fonts.display];
  if (dressed.fonts?.body) style["--font-sans"] = FONTS[dressed.fonts.body];
  if (dressed.fonts?.price) style["--font-price"] = FONTS[dressed.fonts.price];
  // On other templates the occasion lends its display face to the list title only; derived themes can also set body type.
  if (occasion && dressed !== occasion && occasion.fonts?.display) style["--font-occ-display"] = FONTS[occasion.fonts.display];
  if (isDerived && occasion?.fonts?.display) style["--font-display"] = FONTS[occasion.fonts.display];
  if (isDerived && occasion?.fonts?.body) style["--font-sans"] = FONTS[occasion.fonts.body];
  if (dressed.radius?.card) style["--r-card"] = dressed.radius.card;
  // Control radius is not a look's to change (docs/design-standards.md, "Actions"): buttons stay rectangles everywhere.
  if (dressed.radius?.image) style["--r-image"] = dressed.radius.image;
  if (card === "outline") style["--card-border-w"] = "1.5px";

  const layout = template.layout ?? "grid";
  const traits = dressed.traits ?? [];
  const scheme = template.scheme === "dark" || occasion?.scheme === "dark" ? "dark" : (template.scheme ?? occasion?.scheme ?? null);
  const light = lookColors(template, occasion, "light").palette;
  const dark = lookColors(template, occasion, "dark").palette;
  // The shared rules first (for the layouts that take them), then the layout's own, then the occasion's.
  const stylesheets = [
    ...(traits.includes("common") ? ["/theme-css/common.css"] : []),
    ...[template, occasion].filter((t): t is Theme => !!t?.stylesheet).map((t) => `/theme-css/${t.slug}.css`),
  ];
  const hasOccArt = !isDerived && !!occasion?.stylesheet;
  return {
    slug,
    name: occasion ? `${template.name} · ${occasion.name}` : template.name,
    caption: occasion ? occasion.caption : template.caption,
    template: template.slug,
    occasion: occasion?.slug ?? null,
    group: occasion ? occasion.group : template.group,
    idea: occasion ? (isDerived ? `${template.idea} ${occasion.idea}` : `${template.idea} Dressed for ${occasion.name}.`) : template.idea,
    layout,
    checklist: traits.includes("checklist") || !!template.traits?.includes("checklist"),
    scheme,
    natural: template.natural ?? "shopping",
    stylesheets,
    className: [
      "themed",
      `theme-${slug}`,
      `tpl-${template.slug}`,
      occasion ? `occ-${occasion.slug} has-occ${hasOccArt ? " has-occ-art" : ""}` : "no-occ",
      `layout-${layout}`,
      scheme ? `scheme-${scheme}` : "",
      ...traits.map((x) => `t-${x}`),
    ]
      .filter(Boolean)
      .join(" "),
    style,
    swatch: { paper: light.paper, card: light.card, ink: light.ink, want: light.want, darkPaper: dark.paper, darkWant: dark.want },
  };
}
