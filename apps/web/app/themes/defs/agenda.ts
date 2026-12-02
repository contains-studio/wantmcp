import type { Theme } from "../types.ts";

/**
 * Six AA-verified pastel category/label pill pairs (light and dark), matched by
 * `.ag-pill-0`..`.ag-pill-5` in `public/theme-css/agenda.css` and verified by `pnpm check:contrast`.
 */
export const AGENDA_PILL_TONES = {
  light: [
    { name: "amber", bg: "#fef3c7", fg: "#7c4708" },
    { name: "sky", bg: "#e0f2fe", fg: "#0c5686" },
    { name: "lavender", bg: "#f3e8ff", fg: "#6b21a8" },
    { name: "sage", bg: "#e6f4ea", fg: "#1e5d32" },
    { name: "rose", bg: "#fce7f3", fg: "#9b1c5a" },
    { name: "sand", bg: "#efeae0", fg: "#4e4940" },
  ],
  dark: [
    { name: "amber", bg: "#342713", fg: "#f7c96e" },
    { name: "sky", bg: "#162b3b", fg: "#7cc8f8" },
    { name: "lavender", bg: "#2d1e3b", fg: "#d8b4fe" },
    { name: "sage", bg: "#182e20", fg: "#84d99e" },
    { name: "rose", bg: "#381c2b", fg: "#f79ac4" },
    { name: "sand", bg: "#2c2924", fg: "#cfc8bc" },
  ],
} as const;

/** A warm editorial daily agenda: today's date in bold serif, To Do / Calendar tabs, and time-bucketed task cards. */
export const agenda: Theme = {
  slug: "agenda",
  name: "Agenda",
  caption: "Daily to-do",
  group: "workspace",
  natural: "tasks",
  stylesheet: true,
  ownPalette: true,
  idea: "A warm editorial daily agenda: today's date up top, To Do and Calendar tabs, and time-bucketed task cards.",
  light: {
    paper: "#f8f6f0",
    card: "#ffffff",
    sunk: "#f0ede5",
    ink: "#1a1917",
    ink2: "#524e47",
    ink3: "#676259",
    line: "#e8e4da",
    lineStrong: "#cfc9bc",
    want: "#1c1b18",
    wantInk: "#ffffff",
    wantSoft: "#edeae2",
    deal: "#25663a",
    dealSoft: "#e7f4eb",
    warn: "#b53d22",
    warnSoft: "#fbeae5",
    danger: "#b92b27",
  },
  dark: {
    paper: "#141311",
    card: "#1d1c19",
    sunk: "#272521",
    ink: "#f5f2eb",
    ink2: "#c5bfb4",
    ink3: "#a0998d",
    line: "#2f2c27",
    lineStrong: "#4b463e",
    want: "#f2eee5",
    wantInk: "#171614",
    wantSoft: "#2c2924",
    deal: "#7dd89c",
    dealSoft: "#192d20",
    warn: "#f59b82",
    warnSoft: "#38211b",
    danger: "#f4837d",
  },
  fonts: { display: "serif", body: "sans" },
  radius: { card: "14px", image: "10px" },
  card: "flat",
  traits: ["common", "checklist"],
  layout: "agenda",
  contrast: (_p, _a, mode) =>
    AGENDA_PILL_TONES[mode].map((tone) => ({
      label: `agenda ${tone.name} pill`,
      fg: tone.fg,
      bg: tone.bg,
      need: 4.5,
    })),
};
