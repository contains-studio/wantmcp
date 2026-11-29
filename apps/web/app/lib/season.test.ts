import assert from "node:assert/strict";
import { test } from "node:test";
import { SEASON, seasonActive, seasonTiles, occasionPassed, occasionsByDate, outsideBandFirst, passedOccasionsLast, SEASON_PAGES } from "./season.ts";

const at = (iso: string) => Date.parse(iso);

test("each occasion leaves the band at midnight Pacific after its last day", () => {
  assert.deepEqual(seasonTiles(SEASON, at("2026-11-27T23:59:59-08:00")), ["black-friday", "cyber-monday", "chanukah", "christmas", "kwanzaa"]);
  assert.deepEqual(seasonTiles(SEASON, at("2026-11-28T00:00:00-08:00")), ["cyber-monday", "chanukah", "christmas", "kwanzaa"]);
  assert.deepEqual(seasonTiles(SEASON, at("2026-12-12T23:59:59-08:00")), ["chanukah", "christmas", "kwanzaa"]);
  assert.deepEqual(seasonTiles(SEASON, at("2026-12-13T00:00:00-08:00")), ["christmas", "kwanzaa"]);
  assert.deepEqual(seasonTiles(SEASON, at("2026-12-26T00:00:00-08:00")), ["kwanzaa"]);
  assert.deepEqual(seasonTiles(SEASON, at("2027-01-02T00:00:00-08:00")), []);
  assert.equal(seasonActive(SEASON, at("2027-01-02T00:00:00-08:00")), false);
});

test("in UTC terms, Black Friday's tile stays until 08:00 on Saturday", () => {
  assert.ok(seasonTiles(SEASON, at("2026-11-28T07:59:59Z")).includes("black-friday"));
  assert.ok(!seasonTiles(SEASON, at("2026-11-28T08:00:00Z")).includes("black-friday"));
});

test("endsAt switches the whole band off early", () => {
  const early = { ...SEASON, endsAt: "2026-12-01T00:00:00-08:00" };
  assert.equal(seasonTiles(early, at("2026-11-30T12:00:00-08:00")).length, 4);
  assert.deepEqual(seasonTiles(early, at("2026-12-01T00:00:00-08:00")), []);
  assert.equal(seasonActive(early, at("2026-12-05T00:00:00-08:00")), false);
});

test("every occasion in the band has a last day", () => {
  for (const slug of SEASON.occasions) assert.ok(SEASON.over[slug], slug);
});

test("a /for page about an occasion that is over goes after the rest, on the band's own dates", () => {
  const pages = ["black-friday-shopping-list", "wait-for-the-right-price", "christmas-hosting-checklist", "chanukah-gift-planner", "wish-list-to-share"].map((slug) => ({ slug }));
  const at = (iso: string) => passedOccasionsLast(pages, SEASON, Date.parse(iso)).map((p) => p.slug);
  // Through Black Friday itself, nothing moves.
  assert.deepEqual(at("2026-11-27T23:59:00-08:00"), pages.map((p) => p.slug));
  assert.equal(occasionPassed(SEASON, "black-friday-shopping-list", Date.parse("2026-11-27T23:59:00-08:00")), false);
  // The day after: Black Friday goes last; the others keep their order.
  assert.deepEqual(at("2026-11-28T00:00:00-08:00"), ["wait-for-the-right-price", "christmas-hosting-checklist", "chanukah-gift-planner", "wish-list-to-share", "black-friday-shopping-list"]);
  // After Chanukah, before Christmas; then after both, in their first order.
  assert.deepEqual(at("2026-12-13T00:00:00-08:00"), ["wait-for-the-right-price", "christmas-hosting-checklist", "wish-list-to-share", "black-friday-shopping-list", "chanukah-gift-planner"]);
  assert.deepEqual(at("2026-12-26T00:00:00-08:00"), ["wait-for-the-right-price", "wish-list-to-share", "black-friday-shopping-list", "christmas-hosting-checklist", "chanukah-gift-planner"]);
  // A page that is not about an occasion never counts as passed.
  assert.equal(occasionPassed(SEASON, "wish-list-to-share", Date.parse("2030-01-01T00:00:00Z")), false);
});

test("every page named for an occasion exists, and its occasion has a last day", async () => {
  const { readdirSync } = await import("node:fs");
  const files = new Set(readdirSync(new URL("../../content/personas", import.meta.url)).map((f) => f.replace(/\.ts$/, "")));
  for (const [page, occasion] of Object.entries(SEASON_PAGES)) {
    assert.ok(files.has(page), `${page} is a /for page`);
    assert.ok(SEASON.over[occasion], `${occasion} has a last day`);
  }
});

test("the occasions in the order they come: still to come by date, then undated, then passed (none dropped)", () => {
  // The offered occasions, in the catalogue's order.
  const offered = ["black-friday", "cyber-monday", "chanukah", "christmas", "kwanzaa", "new-year", "birthday"];
  const order = (iso: string) => occasionsByDate(offered, (s) => s, SEASON, at(iso));
  assert.deepEqual(order("2026-11-27T12:00:00-08:00"), offered);
  assert.deepEqual(order("2026-11-28T00:00:00-08:00"), ["cyber-monday", "chanukah", "christmas", "kwanzaa", "new-year", "birthday", "black-friday"]);
  assert.deepEqual(order("2026-12-13T00:00:00-08:00"), ["christmas", "kwanzaa", "new-year", "birthday", "black-friday", "cyber-monday", "chanukah"]);
  // New Year is dated (through 1 Jan, as Kwanzaa) and comes after it, in the catalogue's order for the same day.
  assert.deepEqual(order("2026-12-26T00:00:00-08:00"), ["kwanzaa", "new-year", "birthday", "black-friday", "cyber-monday", "chanukah", "christmas"]);
  assert.deepEqual(order("2027-01-02T00:00:00-08:00"), ["birthday", "black-friday", "cyber-monday", "chanukah", "christmas", "kwanzaa", "new-year"]);
  // By date, not by the order given.
  assert.deepEqual(occasionsByDate(["kwanzaa", "birthday", "christmas"], (s) => s, SEASON, at("2026-12-01T00:00:00-08:00")), ["christmas", "kwanzaa", "birthday"]);
});

test("the home page's themes row leads with what the band does not show, then the band's own by date, then what is over", () => {
  // The row's own order: the two the band never shows first.
  const row = ["birthday", "new-year", "black-friday", "cyber-monday", "chanukah", "christmas", "kwanzaa"];
  const order = (iso: string) => outsideBandFirst(row, (s) => s, SEASON, at(iso));
  assert.deepEqual(order("2026-11-27T12:00:00-08:00"), row);
  assert.deepEqual(order("2026-11-28T00:00:00-08:00"), ["birthday", "new-year", "cyber-monday", "chanukah", "christmas", "kwanzaa", "black-friday"]);
  assert.deepEqual(order("2026-12-13T00:00:00-08:00"), ["birthday", "new-year", "christmas", "kwanzaa", "black-friday", "cyber-monday", "chanukah"]);
  // Once New Year's own day is over it goes last too; a birthday has no day, so it always leads.
  assert.deepEqual(order("2027-01-02T00:00:00-08:00"), ["birthday", "new-year", "black-friday", "cyber-monday", "chanukah", "christmas", "kwanzaa"]);
  // The band's own come by date, whatever order they are given in; the others keep theirs.
  assert.deepEqual(outsideBandFirst(["kwanzaa", "new-year", "christmas", "birthday"], (s) => s, SEASON, at("2026-12-01T00:00:00-08:00")), ["new-year", "birthday", "christmas", "kwanzaa"]);
  // While the band shows an occasion, the row never leads with it.
  for (const iso of ["2026-11-27T12:00:00-08:00", "2026-12-05T12:00:00-08:00", "2026-12-30T12:00:00-08:00"]) assert.ok(!seasonTiles(SEASON, at(iso)).includes(order(iso)[0]!), iso);
});

test("New Year has a date but is not in the band: the band is the gift-season row", () => {
  assert.ok(SEASON.over["new-year"]);
  assert.ok(!SEASON.occasions.includes("new-year"));
  for (const iso of ["2026-11-27T12:00:00-08:00", "2026-12-28T12:00:00-08:00", "2027-01-01T12:00:00-08:00"]) assert.ok(!seasonTiles(SEASON, at(iso)).includes("new-year"), iso);
  // On New Year's Day the band shows Kwanzaa's last day alone.
  assert.deepEqual(seasonTiles(SEASON, at("2027-01-01T12:00:00-08:00")), ["kwanzaa"]);
});
