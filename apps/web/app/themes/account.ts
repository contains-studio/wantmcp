import type { CSSProperties } from "react";
import type { AccountTheme, AppearanceMode } from "../lib/types.ts";
import type { StickerName } from "../components/Sticker.tsx";
import { SITE } from "./site.ts";
import type { Palette } from "./types.ts";

/** The eleven colors an account palette sets. */
export type Surface = Pick<Palette, "paper" | "card" | "sunk" | "ink" | "ink2" | "ink3" | "line" | "lineStrong" | "want" | "wantInk" | "wantSoft">;
interface AccountPalette {
  id: AccountTheme;
  name: string;
  sticker: StickerName;
  light: Surface;
  dark: Surface;
  darkCover?: { paper: string; ink: string; secondary: string; button: string; buttonInk: string };
}

// Screen approximation of PANTONE 14-4812 TCX, Aqua Splash.
const AQUA_SPLASH = "#85ced1";

export const ACCOUNT_PALETTES: AccountPalette[] = [
  { id: "stickerbook", name: "Stickerbook", sticker: "reactions", ...SITE },
  {
    id: "market-pad", name: "Market Pad", sticker: "shopping-lists",
    light: { paper: "#faf3e5", card: "#fffcf3", sunk: "#f0e6d4", ink: "#382e25", ink2: "#57483b", ink3: "#6e5a49", line: "#d9cdb9", lineStrong: "#8d7962", want: "#744525", wantInk: "#fff8eb", wantSoft: "#f3dfbf" },
    dark: { paper: "#201f1c", card: "#2b2925", sunk: "#1b1b18", ink: "#f2eadd", ink2: "#d3cabc", ink3: "#afa696", line: "#403c35", lineStrong: "#8b8274", want: "#d8b383", wantInk: "#2a2116", wantSoft: "#3c3428" },
  },
  {
    id: "project-tabs", name: "Project Tabs", sticker: "task-lists",
    light: { paper: "#eff5ed", card: "#fbfdf7", sunk: "#e2ece1", ink: "#24382d", ink2: "#42574b", ink3: "#566c5e", line: "#c8d7c9", lineStrong: "#718878", want: "#2b5944", wantInk: "#f7fcf4", wantSoft: "#d7e9d9" },
    dark: { paper: "#1b211f", card: "#252d29", sunk: "#171c1a", ink: "#e8eee6", ink2: "#c6d2c7", ink3: "#a8b5aa", line: "#38423c", lineStrong: "#809086", want: "#aec9ad", wantInk: "#17271d", wantSoft: "#303e33" },
  },
  {
    id: "field-journal", name: "Field Journal", sticker: "research-lists",
    light: { paper: "#f8f1ec", card: "#fffaf4", sunk: "#eee3e2", ink: "#3d3038", ink2: "#594951", ink3: "#705c64", line: "#d9cbcc", lineStrong: "#8b7881", want: "#79475b", wantInk: "#fff8f4", wantSoft: "#f0dade" },
    dark: { paper: "#1e2025", card: "#292b31", sunk: "#1a1b20", ink: "#ece9e5", ink2: "#cdc9c9", ink3: "#afaab0", line: "#3d3d46", lineStrong: "#89848e", want: "#d4aeb7", wantInk: "#2c1e24", wantSoft: "#3e323a" },
  },
  {
    id: "aqua-splash", name: "Aqua Splash", sticker: "layouts-themes",
    light: { paper: "#f1f9f7", card: "#fffef7", sunk: "#dfefeb", ink: "#183d41", ink2: "#31575a", ink3: "#49696b", line: "#bfd9d5", lineStrong: "#678788", want: "#18575a", wantInk: "#f7fffc", wantSoft: "#cdeae6" },
    dark: { paper: "#132b2d", card: "#1b383a", sunk: "#0f2425", ink: "#e9f9f4", ink2: "#c5e2df", ink3: "#a5c5c4", line: "#365b5d", lineStrong: "#7da3a3", want: AQUA_SPLASH, wantInk: "#103436", wantSoft: "#264a4c" },
  },
  {
    id: "grape-soda", name: "Grape Soda", sticker: "reactions",
    light: { paper: "#fbf2fd", card: "#fffaff", sunk: "#f1e3f5", ink: "#381542", ink2: "#55305f", ink3: "#75517c", line: "#ddc8e2", lineStrong: "#9b76a2", want: "#622b71", wantInk: "#fff2ff", wantSoft: "#edd4f7" },
    dark: { paper: "#26132d", card: "#3b2242", sunk: "#301a37", ink: "#fff3ff", ink2: "#ead5eb", ink3: "#cfb7d4", line: "#694570", lineStrong: "#a983ae", want: "#efbaff", wantInk: "#361443", wantSoft: "#54295d" },
    darkCover: { paper: "#e5bdff", ink: "#381542", secondary: "#55305f", button: "#50215e", buttonInk: "#fff2ff" },
  },
  {
    id: "cobalt", name: "Cobalt", sticker: "task-progress",
    light: { paper: "#eff5ff", card: "#fbfdff", sunk: "#e0ebfa", ink: "#152954", ink2: "#314974", ink3: "#4d6388", line: "#c3d4ea", lineStrong: "#778eb0", want: "#234d9d", wantInk: "#f7fcff", wantSoft: "#d6e6ff" },
    dark: { paper: "#101a36", card: "#1a2b50", sunk: "#142141", ink: "#f1f7ff", ink2: "#d0e1fc", ink3: "#a7bfdf", line: "#3e5480", lineStrong: "#8ca8d3", want: "#8be4ff", wantInk: "#10294a", wantSoft: "#194465" },
    darkCover: { paper: "#263f97", ink: "#f8fbff", secondary: "#dae7ff", button: "#a2eeff", buttonInk: "#10234b" },
  },
  {
    id: "firefly", name: "Firefly", sticker: "find-options",
    light: { paper: "#f7f8e9", card: "#fffef2", sunk: "#e8eed8", ink: "#263822", ink2: "#425238", ink3: "#59694e", line: "#ccd6b9", lineStrong: "#7c8c6a", want: "#34572b", wantInk: "#fbffe7", wantSoft: "#e4edbf" },
    dark: { paper: "#112920", card: "#203b2e", sunk: "#173124", ink: "#f8fae8", ink2: "#dae8ca", ink3: "#b4c9ad", line: "#456752", lineStrong: "#8dad91", want: "#efdc81", wantInk: "#2d301a", wantSoft: "#3f4d2b" },
    darkCover: { paper: "#f0d16f", ink: "#273822", secondary: "#40512e", button: "#244631", buttonInk: "#fff9db" },
  },
];

export const isAppearanceMode = (v: unknown): v is AppearanceMode => v === "system" || v === "light" || v === "dark";
export const isAccountTheme = (v: unknown): v is AccountTheme => ACCOUNT_PALETTES.some((p) => p.id === v);
export const accountPalette = (id?: AccountTheme) => ACCOUNT_PALETTES.find((p) => p.id === id) ?? ACCOUNT_PALETTES[0];

// Each fan leaf selects both an account palette and its display mode.
export const MARK_PALETTES = [
  { id: "light", name: "Light", theme: "stickerbook", mode: "light", fill: "#fff8df", heart: "#49364e" },
  { id: "aqua-splash", name: "Aqua Splash", theme: "aqua-splash", mode: "light", fill: AQUA_SPLASH, heart: "#183d41" },
  { id: "dark", name: "Dark", theme: "stickerbook", mode: "dark", fill: "#37343f", heart: "#e2d4ec" },
  { id: "grape-soda", name: "Grape Soda", theme: "grape-soda", mode: "dark", fill: "#dba6f1", heart: "#50215e" },
  { id: "cobalt", name: "Cobalt", theme: "cobalt", mode: "dark", fill: "#3254ad", heart: "#a2eeff" },
  { id: "firefly", name: "Firefly", theme: "firefly", mode: "dark", fill: "#efdc81", heart: "#244631" },
] as const satisfies ReadonlyArray<{ id: string; name: string; theme: AccountTheme; mode: AppearanceMode; fill: string; heart: string }>;

export const markPalette = (id: unknown) => MARK_PALETTES.find((p) => p.id === id);

const tokens = {
  paper: "--paper", card: "--card", sunk: "--sunk", ink: "--ink", ink2: "--ink-2", ink3: "--ink-3",
  line: "--line", lineStrong: "--line-strong", want: "--want", wantInk: "--want-ink", wantSoft: "--want-soft",
} satisfies Record<keyof Surface, string>;

function adaptive(p: AccountPalette, key: keyof Surface) {
  return `light-dark(${p.light[key]}, ${p.dark[key]})`;
}

export function accountStyle(p: AccountPalette): CSSProperties | undefined {
  if (p.id === "stickerbook") return undefined;
  const vars: Record<string, string> = { "--book-lilac": adaptive(p, "wantSoft") };
  for (const key of Object.keys(tokens) as Array<keyof Surface>) vars[tokens[key]] = adaptive(p, key);
  if (p.id === "aqua-splash") vars["--cover-paper"] = `light-dark(${AQUA_SPLASH}, ${p.dark.wantSoft})`;
  if (p.darkCover) {
    const cover = p.darkCover;
    vars["--cover-paper"] = `light-dark(${p.light.wantSoft}, ${cover.paper})`;
    vars["--cover-ink"] = `light-dark(${p.light.ink}, ${cover.ink})`;
    vars["--cover-secondary"] = `light-dark(${p.light.ink2}, ${cover.secondary})`;
    vars["--cover-button"] = `light-dark(${p.light.want}, ${cover.button})`;
    vars["--cover-button-ink"] = `light-dark(${p.light.wantInk}, ${cover.buttonInk})`;
  }
  return vars as CSSProperties;
}

export function accountSwatchStyle(p: AccountPalette): CSSProperties {
  return {
    "--sample-paper": adaptive(p, "paper"), "--sample-card": adaptive(p, "card"),
    "--sample-accent": adaptive(p, "want"), "--sample-tint": adaptive(p, "wantSoft"),
  } as CSSProperties;
}
