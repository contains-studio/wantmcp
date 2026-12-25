export const HANDSHAKES = [
  ["team", "Person and agent"],
  ["people", "Two people"],
  ["agents", "Two agents"],
  ["partner", "Agent and person"],
] as const;

export const ICON_BACKGROUNDS = [
  ["aqua", "Aqua", "#85ced1"],
  ["cream", "Cream", "#fcf8ed"],
  ["mint", "Mint", "#c2ead8"],
  ["butter", "Butter", "#ffe1a1"],
] as const;

export type Handshake = typeof HANDSHAKES[number][0];
export type IconBackground = typeof ICON_BACKGROUNDS[number][0];
export type AppIcon = `${Handshake}-${IconBackground}`;
export const DEFAULT_ICON: AppIcon = "team-aqua";
export const ICON_COOKIE = "sl_icon";

const names = new Set<string>(HANDSHAKES.flatMap(([pair]) => ICON_BACKGROUNDS.map(([color]) => `${pair}-${color}`)));

/** Validate the complete value before using it in an asset URL or a cookie. */
export function isAppIcon(value: unknown): value is AppIcon {
  return typeof value === "string" && names.has(value);
}

export function iconFor(value: unknown): AppIcon {
  return isAppIcon(value) ? value : DEFAULT_ICON;
}
