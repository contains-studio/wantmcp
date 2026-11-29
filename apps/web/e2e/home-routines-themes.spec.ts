import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { atTime, resetMock } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

/**
 * The home page (owner, 28 Nov 2026): a Routines section after "Share a list." in the same pattern, and the themes
 * directly after the looks.
 */
const sideways = (page: import("@playwright/test").Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

const TILES = [
  ["Find options", "Searches the web for your wants overnight."],
  ["Watch prices", "Alerts you when a price hits your number."],
  ["Count down", "Shows the last day to order each thing."],
  ["Get reminders", "A few days before something is due."],
  ["Restock essentials", "Puts things back after you buy them."],
  ["Agent checks", "Rechecks old prices and stuck wants."],
  ["Get notifications", "When someone adds to the list."],
  ["Send changes", "To your own tools and automations."],
];

test("Routines: after Share a list, a tile per kind: its icon, two words and one short line @phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const order = await page.locator("main section[aria-labelledby]").evaluateAll((ss) => ss.map((el) => el.getAttribute("aria-labelledby")).filter((id) => /^[a-z]+-h$/.test(id ?? "")));
  // Share a list, then Routines, then the looks, then the themes.
  expect(order.slice(order.indexOf("share-h"), order.indexOf("share-h") + 4)).toEqual(["share-h", "routines-h", "looks-h", "themes-h"]);
  const section = page.locator("section[aria-labelledby=routines-h]");
  await expect(section.getByRole("heading", { level: 2 })).toHaveText("Set a routine.");
  // Approach A (owner, 29 Nov 2026: "Keep the headlines to 2 words. i dont like the language of having me").
  await expect(section.getByRole("heading", { level: 3 })).toHaveText(TILES.map((t) => t[0]));
  await expect(section.locator(".routine-tile-line")).toHaveText(TILES.map((t) => t[1]));
  // Two words each (owner, 29 Nov 2026).
  for (const [title] of TILES) expect(title.split(" ").length, title).toBe(2);
  expect((await section.innerText()).toLowerCase()).not.toMatch(/\bme\b/);
  // Each with its kind's icon, decoration only.
  await expect(section.locator(".routine-tile .routine-icon[aria-hidden=true]")).toHaveCount(8);
  // One link, the way the page's other calls go for someone signed out; nothing else to press.
  await expect(section.locator("a, button")).toHaveCount(1);
  await expect(section.getByRole("link", { name: /^Routines are in each list's settings/ })).toHaveAttribute("href", "/login?next=/app/new");
  expect(await sideways(page)).toBeLessThanOrEqual(0);
});

test("Routines: 2 across on a phone, 4 on a desktop; a line is one line where the tile allows, never more than two", async ({ page }) => {
  for (const width of [320, 360, 375, 390, 430, 640, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const section = page.locator("section[aria-labelledby=routines-h]");
    const tiles = await section.locator(".routine-tile").evaluateAll((ts) => ts.map((t) => Math.round(t.getBoundingClientRect().top)));
    expect(new Set(tiles).size, `${width}: rows`).toBe(width >= 1024 ? 2 : width >= 390 ? 4 : 8);
    const lines = await section.locator(".routine-tile-line").evaluateAll((ps) => ps.map((p) => Math.round(p.getBoundingClientRect().height / parseFloat(getComputedStyle(p).lineHeight))));
    expect(Math.max(...lines), `${width}: lines ${lines.join(",")}`).toBeLessThanOrEqual(2);
    // Where a tile is wide enough (four across from 1280), the shorter lines are one line (how many depends on the
    // font the machine draws with: macOS fits 4, CI's Linux 3).
    if (width >= 1280) expect(lines.filter((n) => n === 1).length, `${width}: lines ${lines.join(",")}`).toBeGreaterThanOrEqual(3);
    expect(await sideways(page), `${width}`).toBeLessThanOrEqual(0);
  }
});

test("Themes: directly after the looks, in the order the days come, each occasion on a different layout @phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const order = () => page.locator("section[aria-labelledby=themes-h] .look-tile a.stretched-link").evaluateAll((as) => as.map((a) => a.getAttribute("href")!.split("--")[1]));
  // The day after Cyber Monday: what is next leads, a birthday (no date) follows the dated ones, and the days that are
  // over go last. The order /themes uses, on the same clock. (The page has no band of gift lists to repeat any more.)
  await atTime(page, "2026-12-01T09:00:00-08:00");
  await page.goto("/");
  const shown = await order();
  expect(shown).toEqual(["chanukah", "christmas", "kwanzaa", "new-year", "birthday", "black-friday", "cyber-monday"]);
  await page.goto("/themes");
  const all = await page.locator("#occ-h").locator("xpath=ancestor::section[1]").locator("a[href*='occasion=']").evaluateAll((as) => as.map((a) => new URL((a as HTMLAnchorElement).href).searchParams.get("occasion")));
  expect(all.filter((o) => shown.includes(o!))).toEqual(shown);
  // On Black Friday itself it leads.
  await atTime(page, "2026-11-27T09:00:00-08:00");
  await page.goto("/");
  const row = page.locator("section[aria-labelledby=themes-h]");
  await expect(row.getByRole("heading", { level: 2 })).toHaveText("Add a theme");
  await expect(row.getByRole("link", { name: "All themes" })).toHaveAttribute("href", "/themes#occ-h");
  const tiles = row.locator(".look-tile a.stretched-link");
  const hrefs = await tiles.evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  expect(hrefs).toEqual(["/themes/heat--black-friday", "/themes/tracker--cyber-monday", "/themes/sections--chanukah", "/themes/board--christmas", "/themes/doc--kwanzaa", "/themes/today--new-year", "/themes/gallery--birthday"]);
  // A tile is named for its occasion alone: the picture shows the layout (owner, 28 Nov 2026: "Too much info").
  await expect(tiles).toHaveText(["Black Friday", "Cyber Monday", "Chanukah", "Christmas", "Kwanzaa", "New Year", "Birthday"]);
  await expect(row.locator(".look-note")).toHaveCount(0);
  // The looks row above keeps its one line under each name: there it says what the layout is for.
  expect(await page.locator("section[aria-labelledby=looks-h] .look-note").count()).toBeGreaterThan(0);
  // A theme is shown on some look other than Sheet, each on a different one.
  expect(hrefs.some((h) => h!.includes("/sheet--"))).toBe(false);
  expect(new Set(hrefs.map((h) => h!.split("/")[2]!.split("--")[0])).size).toBe(hrefs.length);
  // The looks row's own pattern: one row that moves sideways inside itself on a phone; the page does not.
  const list = row.locator("ul.looks-row");
  expect(await list.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  expect(await sideways(page)).toBeLessThanOrEqual(0);
  // Each tile draws its occasion (its own class and stylesheet) and opens its preview.
  await expect(row.locator(".themed.occ-birthday.tpl-gallery")).toHaveCount(1);
  for (const h of hrefs) expect((await page.request.get(h!)).status(), h!).toBe(200);
  await page.setViewportSize({ width: 1280, height: 900 });
  expect(await list.evaluate((el) => getComputedStyle(el).display)).toBe("grid");
});

test("the home page has no accessibility violations with the new sections, light and dark", async ({ page }) => {
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/");
    const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(result.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help} (${v.nodes[0]?.target.join(" ")})`), scheme).toEqual([]);
  }
});
