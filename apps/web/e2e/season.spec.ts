import { expect, test } from "@playwright/test";
import { atTime, resetMock } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

/**
 * The season (app/lib/season.ts). The home page no longer has a band of gift lists under the hero (owner, 28 Nov 2026):
 * on no date does it show one, and what was behind the band still works. The clock is set per test (helpers.ts:
 * atTime), so nothing here depends on today's date.
 */
const HEADING = "Have your agents help you get the right gifts this season.";

for (const [when, at] of [
  ["Black Friday", "2026-11-27T23:59:00-08:00"],
  ["1 December", "2026-12-01T09:00:00-08:00"],
  ["2 January 2027", "2027-01-02T00:00:00-08:00"],
] as const) {
  test(`the home page has no season band on ${when}: the logo row, then the three kinds of list`, async ({ page }) => {
    await atTime(page, at);
    await page.goto("/");
    await expect(page.locator("section[aria-labelledby=season-h]")).toHaveCount(0);
    await expect(page.getByText(HEADING)).toHaveCount(0);
    // Nothing on the page starts a gift list by itself any more, and no occasion is drawn on Sheet (the band's layout).
    await expect(page.locator("main a[href^='/themes/sheet--'], main form[action='/start']")).toHaveCount(0);
    const kinds = page.locator("section[aria-labelledby=kinds-h]");
    expect(await kinds.evaluate((el) => el.previousElementSibling?.getAttribute("aria-label"))).toBe("Works with");
  });
}

test("a gift list still starts from an occasion's Sheet preview, reached from /themes", async ({ page }) => {
  await atTime(page, "2026-12-01T09:00:00-08:00");
  await page.goto("/themes?layout=sheet&occasion=christmas");
  await page.getByRole("link", { name: "Full preview" }).click();
  await expect(page).toHaveURL(/\/themes\/sheet--christmas$/);
  await expect(page.getByRole("link", { name: "Start a Christmas list" })).toHaveAttribute("href", `/login?next=${encodeURIComponent("/start?occasion=christmas")}`);
});

test("a passed occasion keeps its preview, and a list can still start in its look", async ({ page }) => {
  await atTime(page, "2026-12-01T09:00:00-08:00");
  await page.goto("/themes/sheet--black-friday");
  await expect(page.getByRole("link", { name: "Start a Black Friday list" })).toBeVisible();
  await page.goto("/for/black-friday-shopping-list");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("A Black Friday list with the price before the sale");
});

// "Lists for every kind of job" follows the same clock: a page about an occasion that is over does not lead the row.
test("the home page's row of jobs never leads with an occasion that is over", async ({ page }) => {
  const chips = page.locator("section[aria-labelledby=jobs-h] li a");
  await atTime(page, "2026-11-27T23:59:00-08:00");
  await page.goto("/");
  await expect(chips.first()).toHaveText("Black Friday buying");
  await atTime(page, "2026-11-28T00:00:00-08:00");
  await page.goto("/");
  await expect(chips.first()).toHaveText("Waiting for a target price");
  await expect(page.locator("section[aria-labelledby=jobs-h]").getByRole("link", { name: "Black Friday buying" })).toHaveCount(0);
  // Occasions still to come keep their places, and the row is as long as before (eight, then "See all").
  await expect(page.locator("section[aria-labelledby=jobs-h]").getByRole("link", { name: "Hosting Christmas" })).toHaveCount(1);
  await expect(chips).toHaveCount(9);
  // The page itself stays, and is still in the full list.
  await page.goto("/for");
  await expect(page.getByRole("link", { name: "Black Friday buying" }).first()).toBeVisible();
  expect((await page.request.get("/for/black-friday-shopping-list")).status()).toBe(200);
});
