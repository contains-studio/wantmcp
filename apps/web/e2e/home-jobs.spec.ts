import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { readdirSync, readFileSync } from "node:fs";

/**
 * "Lists for every kind of job" (owner, 29 Nov 2026, with a reference: "make it a carousel that moves with all the
 * lists so we dont have to have a see all button"): every /for page in the index as a labeled sticker with an accessible description in a row that moves on its own.
 */
const section = (page: import("@playwright/test").Page) => page.locator("section[aria-labelledby=jobs-h]");
// The pages in the /for index, from their own files.
const DIR = new URL("../content/personas/", import.meta.url);
const INDEXED = readdirSync(DIR)
  .filter((file) => /^[a-z0-9]+(-[a-z0-9]+)*\.ts$/.test(file))
  .map((f) => readFileSync(new URL(f, DIR), "utf8"))
  .filter((s) => /index: true/.test(s))
  .map((s) => ({ label: /label: "([^"]+)"/.exec(s)![1]!, card: /card: "([^"]+)"/.exec(s)![1]! }));

test("every page in the index is a card, once in the accessible tree, with its line; no See all", async ({ page }) => {
  await page.goto("/");
  const s = section(page);
  const links = s.getByRole("link");
  await expect(links).toHaveCount(INDEXED.length);
  const names = await links.evaluateAll((as) => as.map((a) => (a as HTMLElement).innerText.replace(/\s+/g, " ").trim()));
  for (const p of INDEXED) expect(names, p.label).toContain(`${p.label} ${p.card}`);
  await expect(s.getByRole("link", { name: "See all" })).toHaveCount(0);
  const wrapped = await s.locator(".jobs-row:not([aria-hidden]) .job-card-title").evaluateAll((titles) =>
    titles.filter((title) => {
      const text = document.createRange();
      text.selectNodeContents(title);
      return text.getClientRects().length !== 1;
    }).map((title) => title.textContent)
  );
  expect(wrapped).toEqual([]);
  // The moving copy is hidden and can't be tabbed to.
  const copy = s.locator(".jobs-row[aria-hidden=true]");
  await expect(copy).toHaveCount(1);
  expect(await copy.evaluate((el) => (el as HTMLElement).inert)).toBe(true);
  // Cards are 44px and more to tap; the /for index stays, in the footer.
  expect((await s.locator(".jobs-row:not([aria-hidden]) .job-card").first().boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await expect(page.locator("footer").getByRole("link", { name: "Ideas" })).toHaveAttribute("href", "/for");
});

test("it moves on its own, stops under the pointer, and the page never scrolls sideways", async ({ page }) => {
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${width}`).toBeLessThanOrEqual(0);
  }
  const track = section(page).locator(".jobs-track");
  // (A moving element is never "stable": scroll to its heading.)
  await page.locator("#jobs-h").scrollIntoViewIfNeeded();
  const x = () => track.evaluate((t) => new DOMMatrix(getComputedStyle(t).transform).m41);
  const a = await x();
  await page.waitForTimeout(1200);
  expect(await x()).toBeLessThan(a);
  await section(page).locator(".jobs-marquee").hover();
  const b = await x();
  await page.waitForTimeout(800);
  expect(await x()).toBe(b);
  // A card with keyboard focus stops it where the browser can show the card.
  await page.keyboard.press("Tab");
  await section(page).locator(".job-card").first().focus();
  await page.mouse.move(0, 0);
  expect(await track.evaluate((t) => getComputedStyle(t).animationName)).toBe("none");
});

test.describe("with Reduce Motion", () => {
  test.use({ reducedMotion: "reduce", viewport: { width: 390, height: 844 } });
  test("still: one row to scroll by hand, snapping to each card", async ({ page }) => {
    await page.goto("/");
    const s = section(page);
    await expect(s.locator(".jobs-track")).toHaveCSS("animation-name", "none");
    await expect(s.locator(".jobs-row[aria-hidden=true]")).toBeHidden();
    await expect(s.locator(".jobs-marquee")).toHaveCSS("scroll-snap-type", "x mandatory");
    const before = await s.locator(".job-card").first().boundingBox();
    await page.waitForTimeout(800);
    expect(await s.locator(".job-card").first().boundingBox()).toEqual(before);
  });
});

test("without JavaScript the cards are there and move", async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await page.goto("/");
  await expect(section(page).getByRole("link")).toHaveCount(INDEXED.length);
  await expect(section(page).locator(".jobs-track")).toHaveCSS("animation-name", "jobs-run");
});

test("axe on the row, light and dark", async ({ page }) => {
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await page.goto("/");
    const r = await new AxeBuilder({ page }).include("section[aria-labelledby=jobs-h]").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.help}`), scheme).toEqual([]);
  }
});
