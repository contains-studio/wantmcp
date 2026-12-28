import assert from "node:assert/strict";
import { test } from "node:test";
import { latestDate, THEMES_UPDATED_DATE } from "./legal-dates.ts";

test("the later date wins, whichever comes first, across months and years", () => {
  assert.equal(latestDate("27 December 2026", "3 January 2027"), "3 January 2027");
  assert.equal(latestDate("3 January 2027", "27 December 2026"), "3 January 2027");
  assert.equal(latestDate("9 December 2026", "10 December 2026"), "10 December 2026");
  assert.equal(latestDate("5 December 2026", "5 December 2026"), "5 December 2026");
});

test("the themes date is written the way the page writes dates", () => {
  assert.match(THEMES_UPDATED_DATE, /^[1-9]\d? [A-Z][a-z]+ \d{4}$/);
  assert.ok(!Number.isNaN(Date.parse(THEMES_UPDATED_DATE)));
});
