import { expect, test } from "@playwright/test";
import { resetMock } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

/** The home page's "Share a list" section: right after the three kinds of list, one heading, nothing sideways. */
const section = (page: import("@playwright/test").Page) => page.locator("section", { has: page.locator("#share-h") });

test("Share a list follows Lists for any type of want, with one heading", async ({ page }) => {
  await page.goto("/");
  const kinds = page.locator("section", { has: page.locator("#kinds-h") });
  await expect(section(page)).toBeVisible();
  // The very next section after the kinds.
  const next = await kinds.evaluate((el) => el.nextElementSibling?.querySelector("h2")?.textContent);
  expect(next).toBe("Share a list.");
  await expect(section(page).getByRole("heading")).toHaveCount(1);
  await expect(section(page).getByRole("heading", { level: 2, name: "Share a list." })).toBeVisible();
  // Pictures, not forms: the only controls are two quiet links, and no second blue button.
  await expect(section(page).locator("a, button, input, summary")).toHaveCount(2);
  await expect(section(page).getByRole("link", { name: "How agents connect" })).toHaveAttribute("href", "/connect");
  await expect(section(page).getByRole("link", { name: "ShareList for ChatGPT" })).toHaveAttribute("href", "/chatgpt");
  await expect(section(page).locator(".btn-want")).toHaveCount(0);
});

test.describe("at 390px", () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test("the home page does not scroll sideways @phone", async ({ page }) => {
    await page.goto("/");
    await section(page).scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
});

// Owner, 29 Nov 2026: a sharing tile's line is never more than 2 lines, phone to desktop.
test("each sharing tile's line is at most two lines", async ({ page }) => {
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const lines = page.locator(`section[aria-labelledby="share-h"] .share-tile-text`);
    expect(await lines.count()).toBeGreaterThanOrEqual(2);
    for (const l of await lines.all()) {
      const { h, lh } = await l.evaluate((el) => ({ h: el.getBoundingClientRect().height, lh: parseFloat(getComputedStyle(el).lineHeight) || 24 }));
      expect(h, `${width}px: "${await l.textContent()}"`).toBeLessThan(lh * 2.5);
    }
  }
});
