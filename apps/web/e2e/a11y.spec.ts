import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { BLACK_FRIDAY_2026, DEMO, resetMock, signIn } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function audit(page: import("@playwright/test").Page, path: string) {
  await page.goto(path);
  const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const summary = result.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help}`);
  expect(summary, `${path}\n${summary.join("\n")}`).toEqual([]);
}

test("public pages have no accessibility violations @phone", async ({ page }) => {
  for (const path of ["/", "/login", "/connect", "/themes", "/for", "/for/black-friday-shopping-list"]) await audit(page, path);
});

test("a list page in every layout has no accessibility violations, light and dark", async ({ page }) => {
  const layouts: Array<[string, string]> = [
    ["sheet", "shopping"],
    ["today", "tasks"],
    ["sections", "tasks"],
    ["board", "tasks"],
    ["heat", "tasks"],
    ["doc", "research"],
    ["tracker", "tasks"],
    ["gallery", "shopping"],
  ];
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    for (const [slug, format] of layouts) await audit(page, `/themes/${slug}?format=${format}`);
  }
});

test("/app has no accessibility violations", async ({ page }) => {
  await signIn(page, DEMO);
  await audit(page, "/app");
  await audit(page, "/l/lst_desk2026");
});

// A miniature of a list holds links of its own. Wrapped in a link, the HTML parser splits the outer link and
// leaves it empty, so the tile cannot be clicked. Check the server's HTML as the browser parses it, without scripts.
test("look tiles stay whole links in the server HTML", async ({ browser }) => {
  // On Black Friday 2026, when all five of the season's occasions are still to come (helpers.ts: atTime).
  const ctx = await browser.newContext({ javaScriptEnabled: false, extraHTTPHeaders: { "x-wantmcp-check": "1", "x-wantmcp-now": BLACK_FRIDAY_2026 } });
  const page = await ctx.newPage();
  for (const path of ["/", "/themes"]) {
    await page.goto(path);
    const empty = await page.evaluate(
      () => [...document.querySelectorAll("a")].filter((a) => !a.closest("[aria-hidden=true]") && !(a.textContent ?? "").trim() && !a.getAttribute("aria-label")).length,
    );
    expect(empty, `${path}: links with no text`).toBe(0);
  }
  await page.goto("/themes");
  // 8 layouts each link to their previews.
  const layouts = page.locator("section[aria-labelledby=tpl-h] a.stretched-link");
  await expect(layouts).toHaveCount(8);
  await expect(layouts.first()).toHaveAttribute("href", /^\/themes\?layout=/);
  await ctx.close();
});

test("/for swatches adapt to dark and light color schemes", async ({ page }) => {
  const swatch = page.locator('a[href="/compare"] .for-swatch');
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/for");
  const darkBg = await swatch.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(darkBg).not.toBe("rgb(255, 255, 255)");

  await page.emulateMedia({ colorScheme: "light" });
  const lightBg = await swatch.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(lightBg).toBe("rgb(251, 251, 253)");
  expect(darkBg).not.toBe(lightBg);
});

test("phone header and standalone links meet 44px touch targets @phone-only", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  const checkHeaderLinks = async (path: string) => {
    await page.goto(path);
    const heights = await page.locator("header a").evaluateAll((els) =>
      els
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
        })
        .map((el) => ({ text: (el.textContent ?? "").trim() || el.getAttribute("aria-label") || "", height: el.getBoundingClientRect().height })),
    );
    expect(heights.length, `${path}: expected visible header links`).toBeGreaterThan(0);
    for (const h of heights) {
      expect(h.height, `${path} header link "${h.text}"`).toBeGreaterThanOrEqual(44);
    }
  };

  for (const path of ["/for", "/login", "/developers"]) {
    await checkHeaderLinks(path);
  }

  // /developers "How it works" links carry .tap-44 with ::after height >= 44
  await page.goto("/developers");
  const devLinks = page.locator(".dev-ways a.tap-44", { hasText: "How it works" });
  const devCount = await devLinks.count();
  expect(devCount).toBeGreaterThan(0);
  for (let i = 0; i < devCount; i++) {
    const afterH = await devLinks.nth(i).evaluate((el) => parseFloat(getComputedStyle(el, "::after").height));
    expect(afterH, `/developers How it works link #${i}`).toBeGreaterThanOrEqual(44);
  }

  // /explorations essay title link carries .tap-44 with ::after height >= 44
  await page.goto("/explorations");
  const explLink = page.locator(".expl-title a.tap-44");
  await expect(explLink).toHaveCount(1);
  const explAfterH = await explLink.evaluate((el) => parseFloat(getComputedStyle(el, "::after").height));
  expect(explAfterH, "/explorations essay title link").toBeGreaterThanOrEqual(44);

  // Signed-in /app header links
  await signIn(page, DEMO);
  await checkHeaderLinks("/app");
});
