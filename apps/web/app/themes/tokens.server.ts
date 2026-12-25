import type { AccountTheme, AppearanceMode, ListFormat } from "../lib/types.ts";
import { ACCOUNT_PALETTES, accountPalette, isAccountTheme, isAppearanceMode } from "./account.ts";
import { FORMAT_TEMPLATE, OCCASIONS, parseLook, PRESET_THEMES, resolveLook, TEMPLATES } from "./catalogue.server.ts";
import { FONT_PAIRS, PRESETS, THEME_SLUG_RE, type CardStyle, type Seed } from "./custom.ts";
import { AGENDA_PILL_TONES } from "./defs/agenda.ts";
import { PLANNER_LABEL_TONES } from "./defs/planner.ts";
import type { Accents, Layout, Palette, Theme, Trait } from "./types.ts";
import { HEAT_COOL, HEAT_HOT, lookColors, lookView } from "./view.ts";

const DEFAULT_DISPLAY_FONT = '"Bricolage Grotesque Variable", "Inter Variable", system-ui, sans-serif';
const DEFAULT_BODY_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Inter Variable", system-ui, "Segoe UI", sans-serif';
const DEFAULT_CARD_RADIUS = "18px";
const DEFAULT_IMAGE_RADIUS = "0.8rem";
const DEFAULT_CONTROL_RADIUS = "0.6rem";
const CACHE_OK = "public, max-age=300, s-maxage=3600";

const LIST_FORMATS: readonly ListFormat[] = ["shopping", "tasks", "research"];

export interface ThemeColorTokens {
  background: string;
  surface: string;
  surface_recessed: string;
  text: string;
  text_secondary: string;
  text_muted: string;
  border: string;
  border_strong: string;
  accent: string;
  accent_text: string;
  accent_soft: string;
  deal: string;
  deal_soft: string;
  warn: string;
  warn_soft: string;
  danger: string;
  band: string;
  band_alt: string;
  band_text: string;
  hot: string;
  cool: string;
  bar_text: string;
}

export interface ResolvedThemeTokens {
  slug: string;
  name: string;
  caption: string;
  idea: string;
  url: string;
  template: string;
  dressing: string | null;
  group: Theme["group"];
  format: ListFormat;
  layout: Layout;
  mode: AppearanceMode;
  fixed_scheme: "light" | "dark" | null;
  account_palette: AccountTheme | null;
  colors: ThemeColorTokens;
  palettes: {
    light: ThemeColorTokens;
    dark: ThemeColorTokens;
  };
  fonts: {
    display: string;
    body: string;
    price: string | null;
  };
  shape: {
    card_style: CardStyle;
    card_radius: string;
    image_radius: string;
    control_radius: string;
    card_border_width: "1px" | "1.5px";
    shadow: {
      light: string;
      dark: string;
    };
  };
  traits: Trait[];
  agenda_pills?: typeof AGENDA_PILL_TONES;
  planner_labels?: typeof PLANNER_LABEL_TONES;
  cover_image_url: null;
}

export type ThemeTokensResult =
  | { ok: true; tokens: ResolvedThemeTokens }
  | { ok: false; status: 400 | 404; error: string };

function isListFormat(v: unknown): v is ListFormat {
  return typeof v === "string" && (LIST_FORMATS as readonly string[]).includes(v);
}

function toSemanticColors(p: Palette, a: Accents): ThemeColorTokens {
  return {
    background: p.paper,
    surface: p.card,
    surface_recessed: p.sunk,
    text: p.ink,
    text_secondary: p.ink2,
    text_muted: p.ink3,
    border: p.line,
    border_strong: p.lineStrong,
    accent: p.want,
    accent_text: p.wantInk,
    accent_soft: p.wantSoft,
    deal: p.deal,
    deal_soft: p.dealSoft,
    warn: p.warn,
    warn_soft: p.warnSoft,
    danger: p.danger,
    band: a.band,
    band_alt: a.bandAlt,
    band_text: a.bandInk,
    hot: a.hot,
    cool: a.cool,
    bar_text: a.barInk,
  };
}

function withAccountPalette(
  base: { palette: Palette; accents: Accents },
  template: Theme,
  mode: "light" | "dark",
  account: ReturnType<typeof accountPalette> | null,
): { palette: Palette; accents: Accents } {
  if (!account) return base;
  const palette: Palette = { ...base.palette, ...account[mode] };
  const accents: Accents = {
    band: palette.ink,
    bandAlt: palette.ink2,
    bandInk: palette.paper,
    hot: HEAT_HOT,
    cool: HEAT_COOL,
    barInk: "#ffffff",
    ...template.accents?.[mode],
  };
  return { palette, accents };
}

/**
 * Resolves any template, occasion (including out-of-season), preset, legacy alias, or dynamic custom seed
 * (`c-<rrggbb>-...`) into flat machine-readable tokens matching `sharelist.app`.
 */
export function resolveThemeTokens(
  rawSlug: string,
  opts: { origin: string; format?: string | null; palette?: string | null; mode?: string | null },
): ThemeTokensResult {
  let format: ListFormat = "shopping";
  if (opts.format !== undefined && opts.format !== null && opts.format !== "") {
    if (!isListFormat(opts.format)) {
      return { ok: false, status: 400, error: "Invalid format; expected shopping, tasks, or research" };
    }
    format = opts.format;
  }

  let requestedPalette: AccountTheme | null = null;
  if (opts.palette !== undefined && opts.palette !== null && opts.palette !== "") {
    if (!isAccountTheme(opts.palette)) {
      return { ok: false, status: 400, error: "Unknown palette" };
    }
    requestedPalette = opts.palette;
  }

  let requestedMode: AppearanceMode | null = null;
  if (opts.mode !== undefined && opts.mode !== null && opts.mode !== "") {
    if (!isAppearanceMode(opts.mode)) {
      return { ok: false, status: 400, error: "Invalid mode; expected system, light, or dark" };
    }
    requestedMode = opts.mode;
  }

  const slug = rawSlug.toLowerCase();
  if (!THEME_SLUG_RE.test(slug)) {
    return { ok: false, status: 404, error: "Unknown theme" };
  }

  let look: ReturnType<typeof resolveLook> | null = null;
  if (slug === "default") {
    look = resolveLook(null, format);
  } else if (slug.startsWith("default--")) {
    const rest = slug.slice("default--".length);
    if (parseLook(rest)) look = resolveLook(rest, format);
  } else if (parseLook(slug)) {
    look = resolveLook(slug, format);
  }

  if (!look) {
    return { ok: false, status: 404, error: "Unknown theme" };
  }

  const view = lookView(look.template, look.occasion, look.slug);
  const plainAdaptive = !look.occasion && !view.scheme && !look.template.ownPalette;
  const applyAccount = Boolean(plainAdaptive && requestedPalette && requestedPalette !== "stickerbook");
  const appliedPalette: AccountTheme | null = applyAccount ? requestedPalette : null;
  const account = appliedPalette ? accountPalette(appliedPalette) : null;

  const lightResolved = withAccountPalette(lookColors(look.template, look.occasion, "light"), look.template, "light", account);
  const darkResolved = withAccountPalette(lookColors(look.template, look.occasion, "dark"), look.template, "dark", account);
  const lightColors = toSemanticColors(lightResolved.palette, lightResolved.accents);
  const darkColors = toSemanticColors(darkResolved.palette, darkResolved.accents);

  const fixedScheme = view.scheme;
  const mode: AppearanceMode = fixedScheme ?? requestedMode ?? "system";
  const layout: Layout = view.layout === "sheet" && format !== "shopping" ? "list" : view.layout;

  const isDerived = look.occasion?.group === "preset" || look.occasion?.group === "custom";
  const cardStyle: CardStyle = (isDerived && look.occasion?.card ? look.occasion.card : look.template.card) ?? "raised";
  const traits = [...new Set([...(look.template.traits ?? []), ...(look.occasion?.traits ?? [])])];

  const canonicalParams = new URLSearchParams({ format });
  if (appliedPalette) canonicalParams.set("palette", appliedPalette);
  if (!fixedScheme && mode !== "system") canonicalParams.set("mode", mode);
  const origin = opts.origin.replace(/\/$/, "");

  return {
    ok: true,
    tokens: {
      slug: look.slug,
      name: view.name,
      caption: view.caption,
      idea: view.idea,
      url: `${origin}/themes/${encodeURIComponent(look.slug)}.json?${canonicalParams.toString()}`,
      template: look.template.slug,
      dressing: look.occasion?.slug ?? null,
      group: view.group,
      format,
      layout,
      mode,
      fixed_scheme: fixedScheme,
      account_palette: appliedPalette,
      colors: mode === "dark" ? darkColors : lightColors,
      palettes: {
        light: lightColors,
        dark: darkColors,
      },
      fonts: {
        display: view.style["--font-occ-display"] ?? view.style["--font-display"] ?? DEFAULT_DISPLAY_FONT,
        body: view.style["--font-sans"] ?? DEFAULT_BODY_FONT,
        price: view.style["--font-price"] ?? null,
      },
      shape: {
        card_style: cardStyle,
        card_radius: look.template.radius?.card ?? DEFAULT_CARD_RADIUS,
        image_radius: look.template.radius?.image ?? DEFAULT_IMAGE_RADIUS,
        control_radius: DEFAULT_CONTROL_RADIUS,
        card_border_width: cardStyle === "outline" ? "1.5px" : "1px",
        shadow: {
          light: view.style["--tl-shadow"],
          dark: view.style["--td-shadow"],
        },
      },
      traits,
      ...(layout === "agenda" ? { agenda_pills: AGENDA_PILL_TONES } : {}),
      ...(layout === "planner" ? { planner_labels: PLANNER_LABEL_TONES } : {}),
      cover_image_url: null,
    },
  };
}

export function themeTokensResponse(rawSlug: string, request: Request, origin?: string): Response {
  const url = new URL(request.url);
  const res = resolveThemeTokens(rawSlug, {
    origin: origin ?? url.origin,
    format: url.searchParams.get("format"),
    palette: url.searchParams.get("palette"),
    mode: url.searchParams.get("mode"),
  });
  if (!res.ok) {
    return Response.json(
      { error: { code: res.status === 404 ? "not_found" : "invalid", message: res.error } },
      {
        status: res.status,
        headers: {
          "cache-control": "no-store",
          "access-control-allow-origin": "*",
        },
      },
    );
  }
  return Response.json(res.tokens, {
    headers: {
      "cache-control": CACHE_OK,
      "access-control-allow-origin": "*",
    },
  });
}

export interface ThemeCatalogueJson {
  version: 1;
  token_url_template: string;
  format_defaults: Record<ListFormat, string>;
  templates: Array<{
    slug: string;
    name: string;
    caption: string;
    layout: Layout;
    natural: ListFormat;
    fixed_scheme: "light" | "dark" | null;
    own_palette: boolean;
    idea: string;
    token_url: string;
  }>;
  occasions: Array<{
    slug: string;
    name: string;
    caption: string;
    offered: boolean;
    fixed_scheme: "light" | "dark" | null;
    idea: string;
    token_url: string;
  }>;
  presets: Array<{
    slug: string;
    name: string;
    caption: string;
    seed: Seed;
    token_url: string;
  }>;
  account_palettes: Array<{
    id: AccountTheme;
    name: string;
    light: ReturnType<typeof accountPalette>["light"];
    dark: ReturnType<typeof accountPalette>["dark"];
  }>;
  custom_seed: {
    pattern: string;
    tints: Array<"none" | "soft" | "rich">;
    cards: CardStyle[];
    fonts: string[];
    example: string;
  };
}

export function themeCatalogueJson(rawOrigin: string): ThemeCatalogueJson {
  const origin = rawOrigin.replace(/\/$/, "");
  return {
    version: 1,
    token_url_template: `${origin}/themes/{slug}.json{?format,palette,mode}`,
    format_defaults: {
      shopping: FORMAT_TEMPLATE.shopping.slug,
      tasks: FORMAT_TEMPLATE.tasks.slug,
      research: FORMAT_TEMPLATE.research.slug,
    },
    templates: TEMPLATES.map((t) => ({
      slug: t.slug,
      name: t.name,
      caption: t.caption,
      layout: t.layout ?? "grid",
      natural: t.natural ?? "shopping",
      fixed_scheme: t.scheme ?? null,
      own_palette: Boolean(t.ownPalette),
      idea: t.idea,
      token_url: `${origin}/themes/${t.slug}.json?format=${t.natural ?? "shopping"}`,
    })),
    occasions: OCCASIONS.map((o) => ({
      slug: o.slug,
      name: o.name,
      caption: o.caption,
      offered: o.offered !== false,
      fixed_scheme: o.scheme ?? null,
      idea: o.idea,
      token_url: `${origin}/themes/sheet--${o.slug}.json`,
    })),
    presets: PRESET_THEMES.map((p, i) => ({
      slug: p.slug,
      name: p.name,
      caption: p.caption,
      seed: PRESETS[i]!.seed,
      token_url: `${origin}/themes/sheet--${p.slug}.json`,
    })),
    account_palettes: ACCOUNT_PALETTES.map((p) => ({
      id: p.id,
      name: p.name,
      light: p.light,
      dark: p.dark,
    })),
    custom_seed: {
      pattern: "c-<rrggbb>-<n|s|r>[-<card><font>]",
      tints: ["none", "soft", "rich"],
      cards: ["raised", "flat", "outline"],
      fonts: Object.keys(FONT_PAIRS),
      example: `${origin}/themes/sheet--c-12a594-s.json`,
    },
  };
}
