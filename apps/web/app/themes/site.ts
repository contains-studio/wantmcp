import type { Palette } from "./types.ts";

/**
 * The site's palette, mirrored from the tokens in app/app.css (keep the two in step). Every layout
 * without an occasion takes its neutrals and its one accent from here, so a list in Sheet,
 * Checklist or Doc stays the same product; occasions bring their own palettes.
 */
export const SITE: { light: Palette; dark: Palette } = {
  light: {
    paper: "#fcf8ed", card: "#fffdf7", sunk: "#f1eaf3", ink: "#302436", ink2: "#514359", ink3: "#65586a",
    line: "#d4c8d5", lineStrong: "#84748a", want: "#47304f", wantInk: "#fffdf7", wantSoft: "#eee3f8",
    deal: "#18683e", dealSoft: "#e9f6ee", warn: "#8a5300", warnSoft: "#fdf3e1", danger: "#a6293d",
  },
  dark: {
    paper: "#1c1d20", card: "#292a2e", sunk: "#191a1c", ink: "#f0ede5", ink2: "#d3d1c9", ink3: "#b1afa9",
    line: "#3e3f43", lineStrong: "#89898b", want: "#c9bdd8", wantInk: "#2b2432", wantSoft: "#39353f",
    deal: "#92c7a5", dealSoft: "#25382c", warn: "#dbb47d", warnSoft: "#393023", danger: "#ee9994",
  },
};
