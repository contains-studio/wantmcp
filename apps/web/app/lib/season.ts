/**
 * The seasonal band under the home page hero: one small config, so it can be swapped after the
 * holidays without touching layout code. Each tile starts a shopping list dressed for its occasion.
 */
export interface Season {
  heading: string;
  /** Occasion slugs, in order. */
  occasions: readonly string[];
  /** The title a new list starts with, per occasion (the person can change it). */
  listTitle: Record<string, string>;
  /**
   * When each occasion's last day is over (midnight US Pacific, written with its offset). Its tile leaves the band
   * then, and the band leads with the next occasion; /themes puts it after the occasions still to come. The occasion
   * itself (its look, its /for page, a list already dressed for it) is unaffected. An occasion can have a date here
   * without being in the band: only `occasions` decides what the band shows (New Year is dated, not in the band).
   */
  over: Record<string, string>;
  /** ISO instant; the whole band is hidden from then on (to switch it off early). null keeps it to `over`. */
  endsAt: string | null;
}

export const SEASON: Season = {
  heading: "Have your agents help you get the right gifts this season.",
  occasions: ["black-friday", "cyber-monday", "chanukah", "christmas", "kwanzaa"],
  listTitle: {
    "black-friday": "Black Friday gifts",
    "cyber-monday": "Cyber Monday gifts",
    chanukah: "Chanukah gifts",
    christmas: "Christmas gifts",
    kwanzaa: "Kwanzaa gifts",
  },
  // Pacific time is UTC-8 all of this season (no daylight saving from 1 Nov to 14 Mar).
  over: {
    "black-friday": "2026-11-28T00:00:00-08:00", // through Fri 27 Nov 2026
    "cyber-monday": "2026-12-01T00:00:00-08:00", // through Mon 30 Nov 2026
    chanukah: "2026-12-13T00:00:00-08:00", // through Sat 12 Dec 2026 (25 Kislev to 2 Tevet 5787)
    christmas: "2026-12-26T00:00:00-08:00", // through Fri 25 Dec 2026
    kwanzaa: "2027-01-02T00:00:00-08:00", // through Fri 1 Jan 2027
    // Not in the band (the owner's gift-season row): dated so /themes orders it with the others.
    "new-year": "2027-01-02T00:00:00-08:00", // through Fri 1 Jan 2027
  },
  endsAt: null,
};

/** The occasions the band shows at `now`, in order: those whose last day isn't over yet. */
export function seasonTiles(season: Season, now: number): string[] {
  if (season.endsAt && now >= Date.parse(season.endsAt)) return [];
  return season.occasions.filter((slug) => {
    const over = season.over[slug];
    return !over || now < Date.parse(over);
  });
}

/** Whether the band shows at `now`: not switched off, and some occasion still to come. */
export function seasonActive(season: Season, now: number): boolean {
  return seasonTiles(season, now).length > 0;
}

/**
 * Occasions in the order a person needs them at `now`, by the band's own dates: those still to come first, soonest
 * first; then those with no date in the season (a birthday is any day); then those whose last day is over. None is
 * dropped: a passed occasion is still a look you can choose. Each group keeps the order it came in.
 */
export function occasionsByDate<T>(items: readonly T[], slugOf: (item: T) => string, season: Season, now: number): T[] {
  const over = (item: T) => (season.over[slugOf(item)] ? Date.parse(season.over[slugOf(item)]) : null);
  const coming = items.filter((i) => over(i) !== null && now < over(i)!).sort((a, b) => over(a)! - over(b)!);
  const undated = items.filter((i) => over(i) === null);
  const passed = items.filter((i) => over(i) !== null && now >= over(i)!);
  return [...coming, ...undated, ...passed];
}

/**
 * The home page's "Add a theme" row. The band under the hero already shows the season's own occasions, a few screens
 * above, so the row leads with the ones the band does not have (a birthday, New Year), in the order given; then the
 * band's own that are still to come, soonest first; then those whose last day is over. /themes keeps plain date order.
 */
export function outsideBandFirst<T>(items: readonly T[], slugOf: (item: T) => string, season: Season, now: number): T[] {
  const passed = (item: T) => !!season.over[slugOf(item)] && now >= Date.parse(season.over[slugOf(item)]);
  const inBand = (item: T) => season.occasions.includes(slugOf(item));
  const coming = items.filter((i) => !passed(i));
  return [...coming.filter((i) => !inBand(i)), ...occasionsByDate(coming.filter(inBand), slugOf, season, now), ...items.filter(passed)];
}

/** The /for pages written for one of the season's occasions: page slug to occasion slug. */
export const SEASON_PAGES: Record<string, string> = {
  "black-friday-shopping-list": "black-friday",
  "chanukah-gift-planner": "chanukah",
  "christmas-hosting-checklist": "christmas",
  "kwanzaa-gift-list": "kwanzaa",
};

/** Whether a /for page is about an occasion whose last day is over at `now` (the band's own dates). */
export function occasionPassed(season: Season, pageSlug: string, now: number): boolean {
  const over = season.over[SEASON_PAGES[pageSlug] ?? ""];
  return !!over && now >= Date.parse(over);
}

/**
 * The same pages in the same order, except that those about an occasion that is over come after all the others: the
 * day after Black Friday, "Black Friday buying" no longer leads a row of links. The pages themselves stay.
 */
export function passedOccasionsLast<T extends { slug: string }>(pages: T[], season: Season, now: number): T[] {
  return [...pages.filter((p) => !occasionPassed(season, p.slug, now)), ...pages.filter((p) => occasionPassed(season, p.slug, now))];
}
