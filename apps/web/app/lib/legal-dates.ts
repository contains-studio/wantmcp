/**
 * The day /privacy began to cover account themes, in the US, where the owner is. Readers see that part only once
 * ACCOUNT_THEMES is on, so set this to the day it is switched on.
 */
export const THEMES_UPDATED_DATE = "28 December 2026";

/** The later of two dates written like "28 December 2026": a page that says more never looks older. */
export const latestDate = (a: string, b: string): string => (Date.parse(b) > Date.parse(a) ? b : a);
