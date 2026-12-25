export const HANDSHAKES = [
  ["team", "Person and agent"],
  ["people", "Two people"],
  ["agents", "Two agents"],
  ["partner", "Agent and person"],
] as const;

export type AppIcon = typeof HANDSHAKES[number][0];
export const DEFAULT_ICON: AppIcon = "team";
export const ICON_COOKIE = "sl_icon";

/** Validate the complete value before using it in an asset URL or a cookie. */
export function isAppIcon(value: unknown): value is AppIcon {
  return HANDSHAKES.some(([id]) => id === value);
}

export function iconFor(value: unknown): AppIcon {
  // Keep the handshake from cookies saved when icons also had a background color.
  const pair = typeof value === "string" ? value.replace(/-(aqua|cream|mint|butter)$/, "") : null;
  return isAppIcon(pair) ? pair : DEFAULT_ICON;
}
