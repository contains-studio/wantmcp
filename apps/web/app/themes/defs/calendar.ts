import type { Theme } from "../types.ts";
import { SITE } from "../site.ts";

/** Interactive month calendar with chosen day's items, quick reschedule, add onto a day, and due reminders. */
export const calendar: Theme = {
  slug: "calendar",
  name: "Calendar",
  caption: "Month and day",
  group: "workspace",
  natural: "tasks",
  stylesheet: true,
  idea: "A month of days with the chosen day's items underneath, quick rescheduling, and inline due reminders.",
  light: SITE.light,
  dark: SITE.dark,
  radius: { card: "14px", image: "10px" },
  card: "flat",
  traits: ["common", "checklist"],
  layout: "calendar",
};
