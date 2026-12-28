import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { DEMO, freshEmail, enterCode, resetMock, signIn } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

/** SPEC 23: counting where visitors come from, and the owner's /app/traffic. */

const SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

/** The demo owner's numbers for a tag and a sign-up source, read from the page's table and lists. */
async function counts(page: Page, tag: string) {
  await page.goto("/app/traffic?days=7");
  const row = (title: string, name: string) => page.getByRole("region", { name: title }).locator("li", { hasText: name }).locator("span.tabular-nums");
  const read = async (title: string, name: string) => ((await row(title, name).count()) ? Number((await row(title, name).first().textContent())!.replace(/,/g, "")) : 0);
  return { tag: await read("Tags", tag), signups: await read("Sign-ups by source", tag) };
}

test("the owner's traffic: two numbers, visits per day, and the top sources, tags, pages and sign-ups", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/app/traffic");
  await expect(page.getByRole("heading", { level: 1, name: "Traffic" })).toBeVisible();
  await expect(page.locator(".traffic-bar-slot")).toHaveCount(30);
  await expect(page.getByRole("region", { name: "Sources" })).toContainText("news.ycombinator.com");
  await expect(page.getByRole("region", { name: "Pages" })).toContainText("/for/:slug");
  await page.getByRole("link", { name: "7 days" }).click();
  await expect(page.locator(".traffic-bar-slot")).toHaveCount(7);
  const visitsCard = page.getByRole("region", { name: "Visits per day" });
  await visitsCard.getByText("Show as a table").click();
  await expect(visitsCard.locator("table tbody tr")).toHaveCount(7);
});

test("usage analytics render cleanly across 30-day and 7-day views without JS errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await signIn(page, DEMO);
  await page.goto("/app/traffic");

  const totals = page.getByRole("region", { name: "Totals" });
  await expect(totals).toContainText("Active people");
  await expect(totals).toContainText("Actions");
  await expect(totals).toContainText("Visits");
  await expect(totals).toContainText("Sign-ups");

  await expect(page.locator(".usage-bar-slot")).toHaveCount(30);
  await expect(page.getByRole("region", { name: "Active people per day" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Return frequency" })).toContainText("1 day");
  await expect(page.getByRole("region", { name: "The loop" })).toContainText("Signed up");
  await expect(page.getByRole("region", { name: "The loop" })).toContainText("Person decided");
  await expect(page.getByRole("region", { name: "List kinds" })).toContainText("Shopping");
  await expect(page.getByRole("region", { name: "List kinds" })).toContainText("Tasks");
  await expect(page.getByRole("region", { name: "List kinds" })).toContainText("Research");
  await expect(page.getByRole("region", { name: "Layouts chosen" })).toBeVisible();
  await expect(page.getByRole("region", { name: "What's happening" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Connected agents" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Top MCP tools" })).toContainText("get_list");
  const addresses = page.getByRole("region", { name: "MCP addresses" });
  await expect(addresses).toContainText("mcp.sharelist.app");
  await expect(addresses).toContainText("mcp.wantmcp.com");
  await expect(addresses).toContainText("authenticated");

  await page.getByRole("link", { name: "7 days" }).click();
  await expect(page.locator(".usage-bar-slot")).toHaveCount(7);
  const usageCard = page.getByRole("region", { name: "Active people per day" });
  await usageCard.getByText("Show as a table").click();
  await expect(usageCard.locator("table tbody tr")).toHaveCount(7);

  expect(errors).toEqual([]);
});

test("traffic page passes WCAG 2.2 AA, overflow, and 44px touch targets on 390x844 dark and 1280x900 light @phone-only", async ({ page }) => {
  const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
  await signIn(page, DEMO);

  // 1. Phone 390x844 dark mode
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/app/traffic");
  await expect(page.getByRole("heading", { level: 1, name: "Traffic" })).toBeVisible();

  const phoneOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(phoneOverflow, "no horizontal overflow at 390x844 dark").toBe(false);

  // Touch targets >= 44px on period switcher tabs and both "Show as a table" disclosures
  for (const label of ["7 days", "30 days"]) {
    const box = await page.getByRole("link", { name: label }).boundingBox();
    expect(box, `tab ${label} bounding box`).not.toBeNull();
    expect(box!.height, `tab ${label} height >= 44px`).toBeGreaterThanOrEqual(44);
  }
  const summaries = page.locator("main details > summary");
  const summaryCount = await summaries.count();
  expect(summaryCount).toBe(2);
  for (let i = 0; i < summaryCount; i++) {
    const box = await summaries.nth(i).boundingBox();
    expect(box, `disclosure ${i} bounding box`).not.toBeNull();
    expect(box!.height, `disclosure ${i} height >= 44px`).toBeGreaterThanOrEqual(44);
  }

  // Open both tables on phone and verify still zero horizontal overflow
  for (let i = 0; i < summaryCount; i++) await summaries.nth(i).click();
  const phoneOverflowOpen = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(phoneOverflowOpen, "no horizontal overflow with tables open at 390x844").toBe(false);

  const darkAxe = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  expect(darkAxe.violations, darkAxe.violations.map((v) => `${v.id}: ${v.help}`).join("\n")).toEqual([]);

  // 2. Desktop 1280x900 light mode
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/app/traffic");
  await expect(page.getByRole("heading", { level: 1, name: "Traffic" })).toBeVisible();

  const desktopOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(desktopOverflow, "no horizontal overflow at 1280x900 light").toBe(false);

  const lightAxe = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  expect(lightAxe.violations, lightAxe.violations.map((v) => `${v.id}: ${v.help}`).join("\n")).toEqual([]);
});

test("anyone the server doesn't allow gets the normal not-found page", async ({ page }) => {
  await signIn(page, freshEmail("traffic-no"));
  const res = await page.goto("/app/traffic");
  expect(res?.status()).toBe(404);
});

test.describe("a real visit (not one of our checks)", () => {
  // These two requests must look like a person's: no check header, an ordinary browser.
  test.use({ extraHTTPHeaders: {}, userAgent: SAFARI });

  test("page counts need no cookie and sign-up attribution starts only after accepting analytics", async ({ page, browser }) => {
    const owner = await (await browser.newContext({ extraHTTPHeaders: { "x-sharelist-check": "1" } })).newPage();
    await signIn(owner, DEMO);
    const before = await counts(owner, "hn-launch");

    const res = await page.goto("/?ref=hn-launch");
    expect((await res!.allHeaders())["set-cookie"] ?? "").not.toMatch(/wm_src=/);
    expect(await page.evaluate(() => sessionStorage.getItem("wm_ref"))).toBeNull();

    // Only activate the loopback consent fixture after the page count has been recorded.
    await page.setExtraHTTPHeaders({ "x-sharelist-check": "1", "x-guide-fixture": "1" });
    await page.route("https://**", (route) => route.abort());
    await page.goto("/?ref=hn-launch");
    const saved = page.waitForResponse("**/cookie-preferences");
    await page.getByRole("button", { name: "Accept all" }).click();
    const headers = await (await saved).allHeaders();
    expect(headers["set-cookie"]).toMatch(/wm_src=hn-launch;.*Max-Age=2592000/);
    expect(headers["cache-control"]).toBe("private, no-store");
    // Set only once. A later opted-in visit does not replace the original source.
    const next = page.waitForResponse("**/cookie-preferences");
    await page.goto("/?ref=x-post");
    expect((await (await next).allHeaders())["set-cookie"] ?? "").not.toMatch(/wm_src=/);

    // Signing up carries the source.
    await page.goto("/login?next=/app");
    await page.getByLabel("Email", { exact: true }).fill(freshEmail("traffic-src"));
    await page.getByRole("button", { name: "Email me a code" }).click();
    await enterCode(page, "123456");
    await expect(page).toHaveURL(/\/app/);

    await expect.poll(async () => (await counts(owner, "hn-launch")).tag).toBeGreaterThan(before.tag);
    expect((await counts(owner, "hn-launch")).signups).toBe(before.signups + 1);
  });

  test("a visit to a themes page is sent as its route pattern alone, with no username, theme or asked-for text", async ({ page }) => {
    const themes = { "x-sharelist-themes": "on" };
    const sent = async () => ((await (await page.request.get("/__test/theme")).json()) as { sent: Array<Record<string, unknown>> }).sent;
    // Signed in first, with our own header, so that only the pages below are sent.
    await page.setExtraHTTPHeaders({ ...themes, "x-sharelist-check": "1" });
    await signIn(page, freshEmail("traffic-themes"));
    await page.setExtraHTTPHeaders(themes);
    const before = (await sent()).length;
    const theme = "/u/brave-heron-1207/midnight-garden";
    for (const path of ["/themes/community", "/u/brave-heron-1207", theme, "/app/customize?ask=secret-words"]) expect((await page.goto(path))!.status(), path).toBe(200);
    // A theme's short link only leads to the theme, so it is the theme that is sent.
    await page.goto("/t/thm_midnight_garden");
    await expect(page).toHaveURL(new RegExp(`${theme}$`));
    // The whole of what was sent, so nothing else can be in it.
    const visit = (path: string) => ({ path, ref_host: "direct", signed_in: true });
    await expect.poll(async () => (await sent()).slice(before)).toEqual(["/themes/community", "/u/:handle", "/u/:handle/:slug", "/app/customize", "/u/:handle/:slug"].map(visit));

    // And the mock counts them, as the real API does with its switch on: they are in the owner's report.
    await page.context().clearCookies();
    await page.setExtraHTTPHeaders({ ...themes, "x-sharelist-check": "1" });
    await signIn(page, DEMO);
    await page.goto("/app/traffic?days=7");
    const report = await page.content();
    for (const path of ["/themes/community", "/u/:handle", "/u/:handle/:slug", "/app/customize"]) expect(report).toContain(path);
    expect(report).not.toMatch(/brave-heron-1207|midnight-garden|secret-words/);
  });
});

test("our own checks are never counted", async ({ page, browser }) => {
  const owner = await (await browser.newContext()).newPage();
  await signIn(owner, DEMO);
  const before = await counts(owner, "check-only");
  await page.goto("/?ref=check-only"); // the suite sends x-sharelist-check: 1
  const res = await page.goto("/?ref=check-only");
  expect((await res!.allHeaders())["set-cookie"] ?? "").not.toMatch(/wm_src=/);
  expect((await counts(owner, "check-only")).tag).toBe(before.tag);
});
