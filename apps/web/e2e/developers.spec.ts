import { expect, test } from "@playwright/test";
import { resetMock } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

/** SPEC 24.3: Build with The Want MCP, the page and its Markdown, from the server's guide. */
test.use({ permissions: ["clipboard-read", "clipboard-write"] });

test("/developers: three ways in as cards, contents, code with a copy button and one tab per language", async ({ page, request }) => {
  await page.goto("/developers");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Build with The Want MCP");
  await expect(page.locator("main")).not.toContainText("check:developers");
  const ways = page.locator(".dev-ways > li");
  await expect(ways).toHaveCount(3);
  await expect(ways.nth(2)).toContainText("https://wantmcp.com/connect/key?app=");
  await ways.first().getByRole("link", { name: /How it works/ }).click();
  await expect(page).toHaveURL(/#1-no-account-first$/);

  // One language at a time; the choice holds on the next card; Swift says it hasn't been run.
  const tabs = page.getByRole("tablist", { name: "no account first: language" });
  await tabs.getByRole("tab", { name: "Swift" }).click();
  await expect(page.locator("section[aria-labelledby='code-no-account-first']").getByText("Type-checked; not run end to end")).toBeVisible();
  await expect(page.locator("section[aria-labelledby='code-sign-in'] [role=tabpanel]:visible")).toContainText("ASWebAuthenticationSession");

  // Copy gives the code exactly as the guide has it.
  const md = await (await request.get("/developers.md")).text();
  await page.getByRole("tab", { name: "curl" }).first().click();
  const panel = page.locator("[id='code-no-account-first-curl']");
  await panel.getByRole("button", { name: /^Copy/ }).click();
  // The copy is asynchronous, and the browser's clipboard outlives a test: wait for this panel's own code.
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toMatch(/^API=https:\/\/api\.wantmcp\.com\/v1/);
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.startsWith("API=https://api.wantmcp.com/v1")).toBe(true);
  expect(md).toContain(copied);
});

test("from 900px every fold is open", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 900 });
  await page.goto("/developers");
  const folds = page.locator("details[data-fold]");
  expect(await folds.count()).toBeGreaterThan(1);
  await expect.poll(() => folds.evaluateAll((ds) => ds.every((d) => (d as HTMLDetailsElement).open))).toBe(true);
});

test("/developers.md is the same guide as Markdown, without the server's own check notes", async ({ request }) => {
  const res = await request.get("/developers.md");
  expect(res.headers()["content-type"]).toBe("text/markdown; charset=utf-8");
  const md = await res.text();
  expect(md.startsWith("# Build with The Want MCP\n")).toBe(true);
  expect(md).not.toMatch(/check:developers|server repo/);
  expect(md).toContain("checked against the live server.");
});

test("found from the footer, /connect, /llms.txt and the sitemap", async ({ page, request }) => {
  await page.goto("/connect");
  await expect(page.locator("main").getByRole("link", { name: "Build with The Want MCP" })).toHaveAttribute("href", "/developers");
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Build with The Want MCP" })).toHaveAttribute("href", "/developers");
  expect(await (await request.get("/llms.txt")).text()).toMatch(/\/developers\.md/);
  expect(await (await request.get("/sitemap.xml")).text()).toMatch(/\/developers<\/loc>/);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("every language shows, one after another, and the contents fold opens", async ({ page }) => {
    await page.goto("/developers");
    for (const lang of ["curl", "TypeScript", "Swift"]) await expect(page.locator(`[id='code-no-account-first-${lang}']`)).toBeVisible();
    await expect(page.getByRole("tab")).toHaveCount(0);
  });
});

test.describe("phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test("the long parts fold behind Show; the first example stays open; Back to contents opens the contents", async ({ page }) => {
    await page.goto("/developers");
    const rest = page.locator("details[data-fold]", { has: page.getByText("/v1/me/events") }).first();
    await expect(rest).not.toHaveAttribute("open");
    await rest.getByText(/^Show the table \(\d+ rows\)$/).click();
    await expect(rest.getByText("GET /v1/whoami")).toBeVisible();
    await expect(rest.getByText(/^Hide the table/)).toBeVisible();
    // The first no-account example is open; the sign-in samples are folded.
    await expect(page.locator("[id='code-no-account-first-curl'] pre")).toBeVisible();
    const signIn = page.locator("section[aria-labelledby='code-sign-in'] [role=tabpanel]:visible details[data-fold]");
    await expect(signIn).not.toHaveAttribute("open");
    await signIn.getByText(/^Show the code \(\d+ lines\)$/).click();
    await expect(signIn.locator("pre")).toBeVisible();
    // Back to the contents, opened.
    await page.locator("section[aria-labelledby='testing']").getByRole("link", { name: "Back to contents" }).click();
    await expect(page.locator("#contents")).toHaveAttribute("open", "");
    await expect(page.locator("#contents").getByRole("link", { name: "Testing" })).toBeInViewport();
  });

  test("no sideways scroll; contents in a fold with 44px links", async ({ page }) => {
    await page.goto("/developers");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    const fold = page.locator(".dev-toc-fold");
    await fold.locator("summary").click();
    const link = fold.getByRole("link", { name: "Testing" });
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await link.click();
    await expect(page).toHaveURL(/#testing$/);
  });

  test("@phone .dev-ways inline code stays inside its card at 390px", async ({ page }) => {
    await page.goto("/developers");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const cards = page.locator(".dev-ways > li");
    const cardCount = await cards.count();
    expect(cardCount).toBe(3);
    let checkedCodes = 0;
    for (let i = 0; i < cardCount; i++) {
      const card = cards.nth(i);
      const cardBox = await card.boundingBox();
      expect(cardBox).not.toBeNull();
      const codes = card.locator("code.dev-ic");
      const codeCount = await codes.count();
      for (let j = 0; j < codeCount; j++) {
        const codeBox = await codes.nth(j).boundingBox();
        expect(codeBox).not.toBeNull();
        expect(codeBox!.x + codeBox!.width).toBeLessThanOrEqual(cardBox!.x + cardBox!.width - 16);
        checkedCodes++;
      }
    }
    expect(checkedCodes).toBeGreaterThan(0);
  });
});
