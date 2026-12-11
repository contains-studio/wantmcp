import type { Theme } from "../types.ts";
import { SITE } from "../site.ts";

/** Interactive map of places to visit beside open spots, unmapped items, and a photo-backed Been there list. */
export const map: Theme = {
  slug: "map",
  name: "Map",
  caption: "Places on a map",
  group: "workspace",
  natural: "tasks",
  stylesheet: true,
  idea: "Places plotted on a map beside a list of spots to visit, with photos for places you have been.",
  light: SITE.light,
  dark: SITE.dark,
  radius: { card: "14px", image: "10px" },
  card: "flat",
  traits: ["common", "checklist"],
  layout: "map",
};
