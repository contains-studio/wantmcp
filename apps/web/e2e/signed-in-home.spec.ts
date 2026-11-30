import { expect, test } from "@playwright/test";
import { DEMO, freshEmail, resetMock, signIn } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

test("signed in: / redirects to /app (private, no-store) and the header logo points straight to /app @phone", async ({ page }) => {
  await signIn(page, DEMO);

  // Raw GET / returns a 302 to /app with Cache-Control: private, no-store.
  const res = await page.request.get("/", { maxRedirects: 0 });
  expect(res.status()).toBe(302);
  expect(res.headers()["location"]).toBe("/app");
  expect(res.headers()["cache-control"]).toMatch(/private/);
  expect(res.headers()["cache-control"]).toMatch(/no-store/);

  // Navigating to / lands on /app.
  await page.goto("/");
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByRole("heading", { level: 1, name: "Your lists" })).toBeVisible();

  // Signed-in header wordmark links directly to /app (no redirect hop) and keeps the "The Want MCP" prefix.
  const logo = page.locator("header a[aria-label^='The Want MCP']").first();
  await expect(logo).toHaveAttribute("href", "/app");

  // Signed-in /app shows the compact "Working now" strip + quiet "Recent activity" link and the 6+ list search field.
  const working = page.locator("section[aria-labelledby=working-h]");
  await expect(working).toBeVisible();
  await expect(working.getByRole("heading", { level: 2, name: "Working now" })).toBeVisible();
  await expect(working.getByRole("link", { name: /Recent activity/ })).toHaveAttribute("href", "/app/activity");
  await expect(working.getByRole("link", { name: "Move the internet service to the new address" })).toHaveAttribute("href", /\/l\/lst_tasks#/);
  await expect(page.getByPlaceholder("Find a list")).toBeVisible();
});

test("/about renders the public overview while signed in, with noindex + canonical /, and stays out of sitemap.xml", async ({ page }) => {
  await signIn(page, DEMO);

  // Footer small-print row exposes About without adding a 6th link to the 5-link Footer nav.
  await page.goto("/app");
  await expect(page.getByRole("navigation", { name: "Footer" }).getByRole("link")).toHaveCount(5);
  const aboutLink = page.getByRole("contentinfo").getByRole("link", { name: "About", exact: true });
  await expect(aboutLink).toHaveAttribute("href", "/about");
  await aboutLink.click();

  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole("heading", { level: 1, name: "An MCP server for getting what you want." })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/$/);

  const sitemap = await (await page.request.get("/sitemap.xml")).text();
  expect(sitemap).not.toContain("/about");
});

test("phone 390x844: /app/activity chips stay on one scrolling row (>=44px), zero page overflow, and first activity row is above the fold @phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, DEMO);
  await page.goto("/app/activity");

  const chips = page.getByRole("navigation", { name: "Show activity for" }).getByRole("link");
  expect(await chips.count()).toBeGreaterThan(3);

  // Every chip sits on the same single horizontal row and meets the 44px touch target height.
  const boxes = await chips.evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { top: Math.round(r.top), height: Math.round(r.height) };
    }),
  );
  expect(new Set(boxes.map((b) => b.top)).size).toBe(1);
  for (const b of boxes) expect(b.height).toBeGreaterThanOrEqual(44);

  // Zero page-level horizontal overflow.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  // First activity row is visible above the fold on 390x844.
  const firstRow = page.locator("ol.card > li").first();
  await expect(firstRow).toBeVisible();
  const rowBox = (await firstRow.boundingBox())!;
  expect(rowBox.y).toBeLessThan(844);
});

test("/app/activity with 0 lists offers Make a list first alongside Connect an agent", async ({ page }) => {
  await signIn(page, freshEmail("activity-empty"));
  await page.goto("/app/activity");

  await expect(page.getByText("Nothing has happened yet")).toBeVisible();
  const makeList = page.getByRole("main").getByRole("link", { name: "Make a list" });
  const connect = page.getByRole("main").getByRole("link", { name: "Connect an agent" });
  await expect(makeList).toHaveAttribute("href", "/app/new");
  await expect(connect).toHaveAttribute("href", "/connect");
});
