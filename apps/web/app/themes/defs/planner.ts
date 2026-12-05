import type { Theme } from "../types.ts";

/**
 * Six AA-verified label pill/icon tones (light and dark), matched by
 * `.pl-tone-0`..`.pl-tone-5` in `public/theme-css/planner.css` and verified by `pnpm check:contrast`.
 */
export const PLANNER_LABEL_TONES = {
  light: [
    { name: "teal", bg: "#dff3f1", fg: "#0f5c59" },
    { name: "amber", bg: "#fef1d2", fg: "#7a4406" },
    { name: "sky", bg: "#e1f0fe", fg: "#0e4f82" },
    { name: "lavender", bg: "#f1e8fe", fg: "#5e2299" },
    { name: "sage", bg: "#e3f3e8", fg: "#1b5930" },
    { name: "rose", bg: "#fce7ef", fg: "#961b50" },
  ],
  dark: [
    { name: "teal", bg: "#153b3b", fg: "#73c7c1" },
    { name: "amber", bg: "#352813", fg: "#f5c86b" },
    { name: "sky", bg: "#172c3d", fg: "#7ec8f8" },
    { name: "lavender", bg: "#2c1e3c", fg: "#d8b4fe" },
    { name: "sage", bg: "#172e20", fg: "#82d99d" },
    { name: "rose", bg: "#381c29", fg: "#f79bc4" },
  ],
} as const;

/** A calm 3-pane task workspace: Smart Views & Labels sidebar, grouped task list, and docked detail inspector. */
export const planner: Theme = {
  slug: "planner",
  name: "Planner",
  caption: "3-pane workspace",
  group: "workspace",
  natural: "tasks",
  stylesheet: true,
  ownPalette: true,
  idea: "A 3-pane task workspace: Smart Views and Labels on the left, grouped tasks in the middle, and a docked detail inspector on the right.",
  light: {
    paper: "#f7f5ef",
    card: "#ffffff",
    sunk: "#eeebe3",
    ink: "#1c1b18",
    ink2: "#4d4a43",
    ink3: "#5e5a51",
    line: "#e4e0d5",
    lineStrong: "#c8c2b4",
    want: "#146c68",
    wantInk: "#ffffff",
    wantSoft: "#dff3f1",
    deal: "#1d6537",
    dealSoft: "#e4f4ea",
    warn: "#a84316",
    warnSoft: "#fcebe2",
    danger: "#b82925",
  },
  dark: {
    paper: "#161614",
    card: "#1e1e1b",
    sunk: "#262622",
    ink: "#f3f1ea",
    ink2: "#c4c1b7",
    ink3: "#9e9b91",
    line: "#2f2f2a",
    lineStrong: "#4e4e46",
    want: "#73c7c1",
    wantInk: "#0e1f1e",
    wantSoft: "#153b3b",
    deal: "#74d498",
    dealSoft: "#162d20",
    warn: "#f4a261",
    warnSoft: "#382515",
    danger: "#f28482",
  },
  fonts: { display: "sans", body: "sans" },
  radius: { card: "12px", image: "10px" },
  card: "flat",
  traits: ["checklist"],
  layout: "planner",
  contrast: (_p, _a, mode) =>
    PLANNER_LABEL_TONES[mode].map((tone) => ({
      label: `planner ${tone.name} label`,
      fg: tone.fg,
      bg: tone.bg,
      need: 4.5,
    })),
};
