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
  ["Find options", "Searches the web on a schedule you set."],
  ["Watch prices", "Alerts you at your target price."],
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
  // Share a list, then Routines, then Preferences.
  expect(order.slice(order.indexOf("share-h"), order.indexOf("share-h") + 3)).toEqual(["share-h", "routines-h", "preferences-h"]);
  const section = page.locator("section[aria-labelledby=routines-h]");
  await expect(section.getByRole("heading", { level: 2 })).toHaveText("Set a routine.");
  await expect(section).toContainText("Your list keeps working while you're away.");
  await expect(section).not.toContainText("A routine never changes a list without asking.");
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

const PALETTES = ["stickerbook", "market-pad", "project-tabs", "field-journal", "aqua-splash", "grape-soda", "cobalt", "firefly"];

for (const palette of PALETTES) {
  test(`routine cards and stickers render in ${palette} at both widths and color schemes`, async ({ page, context, baseURL }) => {
    await context.addCookies([
      { name: "wm_palette", value: palette, url: baseURL! },
      { name: "wm_theme", value: "system", url: baseURL! },
    ]);
    const section = page.getByRole("region", { name: "Set a routine." });
    const cards = section.locator(".routine-tile");
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      for (const width of [390, 1280]) {
        await page.setViewportSize({ width, height: 844 });
        await page.goto("/");
        await expect(page.locator("html")).toHaveAttribute("data-account-theme", palette);
        const cardColor = await page.evaluate(() => {
          const sample = document.createElement("span");
          sample.style.backgroundColor = "var(--card)";
          document.body.append(sample);
          const color = getComputedStyle(sample).backgroundColor;
          sample.remove();
          return color;
        });
        await expect(cards.first()).toHaveCSS("background-color", cardColor);
        await expect.poll(() => cards.locator("svg use").evaluateAll((icons) =>
          icons.filter((icon) => (icon as SVGUseElement).getBBox().width > 0).length,
        )).toBe(8);

        const placements = await cards.evaluateAll((tiles) => tiles.map((tile) => {
          const card = tile.getBoundingClientRect();
          const sticker = tile.querySelector("svg")!.getBoundingClientRect();
          const title = tile.querySelector("h3")!.getBoundingClientRect();
          return {
            width: sticker.width,
            centered: Math.abs(card.left + card.width / 2 - (sticker.left + sticker.width / 2)) < 1,
            overlaps: sticker.top < card.top && sticker.bottom > card.top && sticker.bottom <= title.top,
          };
        }));
        expect(placements).toEqual(Array(8).fill({ width: width === 390 ? 76 : 100, centered: true, overlaps: true }));
        const scan = await new AxeBuilder({ page }).include("section[aria-labelledby=routines-h]").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
        expect(scan.violations.map((violation) => violation.id), `${scheme} at ${width}px`).toEqual([]);
      }
    }
  });
}

test("Layouts and themes are linked from a quiet footnote on home and shown in full on /themes @phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator("section[aria-labelledby=themes-h]")).toHaveCount(0);
  await expect(page.locator("section[aria-labelledby=looks-h]")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Choose a layout" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Add a theme" })).toHaveCount(0);
  const end = page.locator("section[aria-labelledby=end-h]");
  const themesLink = end.getByRole("link", { name: /^Explore layouts and themes/ });
  await expect(themesLink).toHaveAttribute("href", "/themes");
  expect((await themesLink.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  expect(await sideways(page)).toBeLessThanOrEqual(0);
  await page.setViewportSize({ width: 1280, height: 900 });
  expect(await sideways(page)).toBeLessThanOrEqual(0);

  // Layouts and themes live on /themes, with occasions ordered by date.
  await page.setViewportSize({ width: 390, height: 844 });
  const themesOrder = () => page.locator("#occ-h").locator("xpath=ancestor::section[1]").locator("a[href*='occasion=']").evaluateAll((as) => as.map((a) => new URL((a as HTMLAnchorElement).href).searchParams.get("occasion")));
  await atTime(page, "2026-12-01T09:00:00-08:00");
  await page.goto("/themes");
  await expect(page.locator("#tpl-h")).toHaveText("Choose a layout");
  await expect(page.locator("section[aria-labelledby=tpl-h] a.stretched-link")).toHaveCount(10);
  await expect(page.locator("#occ-h")).toHaveText("Add a theme");
  expect(await themesOrder()).toEqual(["chanukah", "christmas", "kwanzaa", "new-year", "birthday", "black-friday", "cyber-monday"]);
  await atTime(page, "2026-11-27T09:00:00-08:00");
  await page.goto("/themes");
  expect((await themesOrder())[0]).toBe("black-friday");
});

test("the home page has no accessibility violations with the new sections, light and dark", async ({ page }) => {
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/");
    const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(result.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help} (${v.nodes[0]?.target.join(" ")})`), scheme).toEqual([]);
  }
});
