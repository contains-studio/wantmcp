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

test("Routines: after Share a list, in its pattern, with the product's own sentences @phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const order = await page.locator("main section[aria-labelledby]").evaluateAll((ss) => ss.map((el) => el.getAttribute("aria-labelledby")).filter((id) => /^[a-z]+-h$/.test(id ?? "")));
  // Share a list, then Routines, then the looks, then the themes.
  expect(order.slice(order.indexOf("share-h"), order.indexOf("share-h") + 4)).toEqual(["share-h", "routines-h", "looks-h", "themes-h"]);
  const section = page.locator("section[aria-labelledby=routines-h]");
  await expect(section.getByRole("heading", { level: 2 })).toHaveText("Set a routine.");
  // The same parts as "Share a list.": the display heading, two tiles with a heading each, rows of mark, name and one line.
  const share = page.locator("section[aria-labelledby=share-h]");
  for (const sel of ["h2", ".share-tile", ".share-tile-h", ".access-row", ".link-more"]) {
    const [a, b] = await Promise.all([share.locator(sel).first().evaluate((el) => getComputedStyle(el).font + getComputedStyle(el).borderRadius), section.locator(sel).first().evaluate((el) => getComputedStyle(el).font + getComputedStyle(el).borderRadius)]);
    expect(b, sel).toBe(a);
  }
  await expect(section.locator(".share-tile-h")).toHaveText(["It tells you.", "It keeps things moving."]);
  // The second tile's line covers its three rows: a search, an agent's check and a want brought back.
  await expect(section.locator(".share-tile").nth(1).locator("> p").nth(1)).toHaveText("Searches the web on your own Exa key, asks an agent to check again, and brings a want back after you buy it. You decide what stays.");
  // Each row is a routine as the server names it, with one sentence the server writes about it.
  await expect(section.locator(".access-name")).toHaveText(['Tell me when "A stand mixer that can handle…" is at my price', "Remind me before things are due", "Countdown to Christmas", "Search the web for these wants", "Ask Claude to check every Friday", 'Bring back "Coffee beans" after I buy it']);
  const lines = await section.locator(".access-row p:not(.access-name)").allInnerTexts();
  expect(lines).toEqual([
    // Trust stays in the sample: who saw the price, when, and that it was checked on the store's page.
    'At your price: $279 at Copperline Kitchen for "A stand mixer that can handle bread dough", seen 3 hr. ago by Claude, checked on the store\'s page',
    'Due tomorrow: "Reserve a parking spot for the moving truck"',
    'Order by Fri 18 Dec so it arrives in time: "A 65-inch TV for the living room, under $900"',
    "Last ran Sat 21 Nov at 9:00: searched 3 wants, 4 suggestions",
    "Claude looked Fri 27 Nov at 10:02: re-checked 2 of 3 prices",
    "Bought · Brings it back: Sat 26 Dec, about 9:00",
  ]);
  // Three rows in each tile, so on a desktop neither ends in empty space.
  expect(await section.locator(".share-tile").evaluateAll((ts) => ts.map((t) => t.querySelectorAll(".access-row").length))).toEqual([3, 3]);
  // The wants named are the ones this page's samples show.
  const page_ = (await page.locator("main").innerText()).replace(/\s+/g, " ");
  for (const want of ["A stand mixer that can handle bread dough", "A 65-inch TV for the living room, under $900"]) expect(page_.split(want).length).toBeGreaterThan(2);
  // One link, the way the page's other calls go for someone signed out; nothing else to press.
  await expect(section.locator("a, button")).toHaveCount(1);
  await expect(section.getByRole("link", { name: /^Routines are in each list's settings/ })).toHaveAttribute("href", "/login?next=/app/new");
  // At most 90 words of prose (the sample rows aside).
  const prose = await section.evaluate((el) => {
    const copy = el.cloneNode(true) as HTMLElement;
    copy.querySelectorAll(".access-row").forEach((r) => r.remove());
    return (copy.textContent ?? "").replace(/›/g, " ").trim().split(/\s+/).length;
  });
  expect(prose).toBeLessThanOrEqual(90);
  expect(await sideways(page)).toBeLessThanOrEqual(0);
});

test("Themes: directly after the looks, leading with what the season band does not show, each on a different layout @phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const order = () => page.locator("section[aria-labelledby=themes-h] .look-tile a.stretched-link").evaluateAll((as) => as.map((a) => a.getAttribute("href")!.split("--")[1]));
  const band = () => page.locator("section[aria-labelledby=season-h] .look-tile a.stretched-link").evaluateAll((as) => as.map((a) => a.getAttribute("href")!.split("--")[1]));
  // The day after Cyber Monday. The band, a few screens above, shows Chanukah, Christmas and Kwanzaa: the row leads
  // with the two it never shows, then those three in the order the days come, then the days that are over.
  await atTime(page, "2026-12-01T09:00:00-08:00");
  await page.goto("/");
  expect(await band()).toEqual(["chanukah", "christmas", "kwanzaa"]);
  expect(await order()).toEqual(["birthday", "new-year", "chanukah", "christmas", "kwanzaa", "black-friday", "cyber-monday"]);
  // /themes keeps plain date order: what comes next leads there.
  await page.goto("/themes");
  expect(await page.locator("#occ-h").locator("xpath=ancestor::section[1]").locator("a[href*='occasion=']").first().getAttribute("href")).toContain("occasion=chanukah");
  // On Black Friday itself the band has all five, and the row still opens with the other two.
  await atTime(page, "2026-11-27T09:00:00-08:00");
  await page.goto("/");
  const row = page.locator("section[aria-labelledby=themes-h]");
  await expect(row.getByRole("heading", { level: 2 })).toHaveText("Add a theme");
  await expect(row.getByRole("link", { name: "All themes" })).toHaveAttribute("href", "/themes#occ-h");
  for (const o of (await order()).slice(0, 2)) expect(await band()).not.toContain(o);
  const tiles = row.locator(".look-tile a.stretched-link");
  const hrefs = await tiles.evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  expect(hrefs).toEqual(["/themes/gallery--birthday", "/themes/today--new-year", "/themes/heat--black-friday", "/themes/tracker--cyber-monday", "/themes/sections--chanukah", "/themes/board--christmas", "/themes/doc--kwanzaa"]);
  await expect(tiles.first()).toHaveText("Birthdayon Gallery");
  // A theme is shown on some look, never on Sheet: the season's band under the hero is the Sheet gift lists.
  const bandHrefs = await page.locator("section[aria-labelledby=season-h] .look-tile a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  for (const h of bandHrefs) expect(hrefs).not.toContain(h);
  expect(hrefs.some((h) => h!.includes("/sheet--"))).toBe(false);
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
