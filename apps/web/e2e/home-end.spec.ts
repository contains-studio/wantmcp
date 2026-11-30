import { expect, test } from "@playwright/test";
import { freshEmail, resetMock, signIn } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

/**
 * How the home page ends (owner, 28 Nov 2026, of the feed of recent products that used to close it: "Remove it"). No
 * feed, on any screen; the page ends on its next step, "Start a list", and then the footer.
 */
test("the home page has no feed of recent products, and ends on starting a list @phone", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 }, colorScheme: "dark", reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(page.locator("#feed-h, .feed-rows")).toHaveCount(0);
  await expect(page.getByText("Latest from agents")).toHaveCount(0);
  // (The pictures of lists further up hold rows of their own; they are pictures, inert.)
  await expect(page.locator("main article:not([inert] *)")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /^(Older|Newest)$/ })).toHaveCount(0);
  // The sections, in order: the last one is the next step, and nothing follows it but the footer.
  const order = await page.locator("main section[aria-labelledby]").evaluateAll((ss) => ss.filter((s) => !s.parentElement!.closest("section")).map((s) => s.getAttribute("aria-labelledby")));
  expect(order).toEqual(["kinds-h", "share-h", "routines-h", "preferences-h", "jobs-h", "end-h"]);
  const end = page.locator("section[aria-labelledby=end-h]");
  await expect(end.getByRole("heading", { level: 2 })).toHaveText("Write down what you want");
  await expect(end.locator("a, button")).toHaveCount(2);
  const start = end.getByRole("link", { name: "Start a list" });
  await expect(start).toHaveAttribute("href", "/login?next=/app/new");
  expect((await start.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  const themes = end.getByRole("link", { name: /^Explore layouts and themes/ });
  await expect(themes).toHaveAttribute("href", "/themes");
  expect((await themes.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  // Start a list comes first, then the quiet /themes footnote, then the footer.
  const [button, footnote, footer] = [(await start.boundingBox())!, (await themes.boundingBox())!, (await page.locator("footer").boundingBox())!];
  expect(footnote.y).toBeGreaterThan(button.y + button.height);
  expect(footer.y).toBeGreaterThan(footnote.y + footnote.height);
  expect(await page.evaluate(() => [...document.querySelectorAll("main section")].pop()!.getAttribute("aria-labelledby"))).toBe("end-h");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await ctx.close();
});

test("an old link into the feed's second page still lands on the home page, which is indexed as itself", async ({ page }) => {
  const res = await page.request.get("/?cursor=abc123");
  expect(res.status()).toBe(200);
  const html = await res.text();
  expect(html).not.toContain('content="noindex');
  expect(html).toMatch(/<link rel="canonical" href="[^"]+\/"\/>/);
  await page.goto("/?cursor=abc123#feed-h");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("An MCP server for getting what you want.");
});

test("signed in, /about ends on a new list", async ({ page }) => {
  await signIn(page, freshEmail("home-end"));
  await page.goto("/about");
  await expect(page.locator("section[aria-labelledby=end-h]").getByRole("link", { name: "Start a list" })).toHaveAttribute("href", "/app/new");
});

test("a new list's Public choice no longer says it can appear on the home page", async ({ page }) => {
  await signIn(page, freshEmail("home-end-public"));
  await page.goto("/app/new");
  await expect(page.getByText("anyone with the link, and it can appear in search.")).toBeVisible();
  await expect(page.getByText("home page")).toHaveCount(0);
});
