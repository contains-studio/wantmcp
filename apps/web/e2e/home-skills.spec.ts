import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { freshEmail, resetMock, signIn } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

const section = (page: import("@playwright/test").Page) => page.locator("section[aria-labelledby=preferences-h]");
const sideways = (page: import("@playwright/test").Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test("Preferences follows Routines and precedes Lists for every kind of job, with non-interactive previews", async ({ page }) => {
  await page.goto("/");
  const s = section(page);
  await expect(s).toBeVisible();

  const order = await page
    .locator("main section[aria-labelledby]")
    .evaluateAll((ss) => ss.filter((el) => !el.parentElement!.closest("section")).map((el) => el.getAttribute("aria-labelledby")));
  expect(order).toEqual(["kinds-h", "share-h", "routines-h", "preferences-h", "jobs-h", "end-h"]);

  await expect(s.getByRole("heading", { level: 2 })).toHaveText("Set your preferences.");
  await expect(s).toContainText("Your sizes, stores you trust, and when to ask first.");
  await expect(s).not.toContainText("Only agents you connect read them, on every list.");
  await expect(s.getByRole("heading", { level: 3 })).toHaveText(["How I shop", "How to ask me things", "Gifts for my family"]);

  // Preview cards mirror /app/preferences starters with visual-only on/off switches; nothing inside them is interactive.
  await expect(s.locator(".skill-preview")).toHaveCount(3);
  await expect(s.locator(".skill-preview .skill-preview-switch[aria-hidden=true]")).toHaveCount(3);
  await expect(s.locator(".skill-preview .skill-preview-switch.is-on")).toHaveCount(2);
  await expect(s.locator(".skill-preview.is-off")).toHaveCount(1);
  await expect(s.locator(".skill-preview.is-off")).toContainText("Off: agents don't get it");
  await expect(s.locator(".skill-previews a, .skill-previews button, .skill-previews input, .skill-previews [role=switch]")).toHaveCount(0);

  // One quiet closing link for someone signed out, no second primary button.
  await expect(s.locator("a, button, input, summary")).toHaveCount(1);
  await expect(s.locator(".btn-want")).toHaveCount(0);
  const cta = s.getByRole("link", { name: /^Add a preference/ });
  await expect(cta).toHaveAttribute("href", "/login?next=/app/preferences");
  expect((await cta.boundingBox())!.height).toBeGreaterThanOrEqual(44);
});

test("signed in, the Preferences closing link on /about goes directly to /app/preferences", async ({ page }) => {
  await signIn(page, freshEmail("home-skills"));
  await page.goto("/about");
  await expect(section(page).getByRole("link", { name: /^Add a preference/ })).toHaveAttribute("href", "/app/preferences");
});

test("Preferences stacks on a 390px phone and sits 3 across on a 1280px desktop, with zero overflow from 320px @phone", async ({ page }) => {
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: width >= 1280 ? 900 : 844 });
    await page.goto("/");
    const s = section(page);
    await s.scrollIntoViewIfNeeded();
    const tops = await s.locator(".skill-preview").evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
    expect(new Set(tops).size, `${width}px rows`).toBe(width >= 768 ? 1 : 3);
    expect(await sideways(page), `${width}px overflow`).toBeLessThanOrEqual(0);
  }
});

test("Preferences renders cleanly without JavaScript @phone", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto("/");
  const s = section(page);
  await expect(s.getByRole("heading", { level: 2 })).toHaveText("Set your preferences.");
  await expect(s.locator(".skill-preview")).toHaveCount(3);
  await expect(s.getByRole("link", { name: /^Add a preference/ })).toHaveAttribute("href", "/login?next=/app/preferences");
  expect(await sideways(page)).toBeLessThanOrEqual(0);
  await ctx.close();
});

test("Preferences has no WCAG AA accessibility violations in light or dark mode", async ({ page }) => {
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/");
    const result = await new AxeBuilder({ page })
      .include("section[aria-labelledby=preferences-h]")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      result.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help} (${v.nodes[0]?.target.join(" ")})`),
      scheme,
    ).toEqual([]);
  }
});
