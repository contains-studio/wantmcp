import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { DEMO, freshEmail, resetMock, signIn } from "./helpers";

// Each test starts from the mock's seed.
test.beforeEach(resetMock);

/**
 * Needs you (owner, 29 Nov 2026: "i want to be able to quickly answer without having to scroll. answering shows the
 * next card"; SPEC 32). Seed for the demo owner, in the server's order: the monitor question (3 screenshots, 6
 * answers), the movers question (2 videos, no options), then outside suggestions (the chair's, the monitor's).
 */
const NEEDS = "/app/needs-you";
const card = (page: Page) => page.locator(".ny-card");
const title = (page: Page) => card(page).locator(".ny-title");

test("the tab carries its count without a duplicate banner; an empty queue says so", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/app");
  const tabs = page.getByRole("navigation", { name: "View" }).getByRole("link");
  await expect(tabs).toHaveText(["Lists", /^Needs you\s*4/, "Activity"]);
  // Waiting on you folded into Needs you: no inline section or duplicate banner on /app.
  await expect(page.getByRole("heading", { name: /^Waiting on you/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /4 things need you/ })).toHaveCount(0);
  await tabs.nth(1).click();
  await expect(page).toHaveURL(/\/app\/needs-you$/);
  const other = await page.context().browser()!.newContext();
  const fresh = await other.newPage();
  await signIn(fresh, freshEmail("needs"));
  await fresh.goto(NEEDS);
  await expect(fresh.getByText("Nothing needs you.")).toBeVisible();
});

test("on a phone the whole card and its answers fit the screen, the most answers drawn smaller", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, DEMO);
  await page.goto(NEEDS);
  await expect(title(page)).toHaveText(/27" 4K monitor/);
  await expect(card(page).locator(".ny-top")).toContainText("1 of 4");
  await expect(card(page).locator(".ny-top")).toContainText("Home office refresh");
  await expect(card(page).locator(".ny-actions")).toHaveClass(/is-many/);
  const bottom = await card(page).locator(".ny-actions").evaluate((a) => a.getBoundingClientRect().bottom);
  expect(bottom).toBeLessThanOrEqual(844);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  // Everything attached, "+N" for the rest; the title opens the item in its list.
  await expect(card(page).locator(".ny-slide")).toHaveCount(3);
  await expect(card(page).locator(".ny-more-count")).toHaveText("+2");
  await expect(title(page).getByRole("link")).toHaveAttribute("href", "/l/lst_desk2026#itm_monitor");
});

test("an answer brings the next card at once, Undo brings it back, and it is sent after 5 seconds", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto(NEEDS);
  await card(page).getByRole("button", { name: "4K panel", exact: true }).click();
  await expect(title(page)).toHaveText("Get three quotes from movers");
  await expect(card(page).locator(".ny-top")).toContainText("2 of 4");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(title(page)).toHaveText(/27" 4K monitor/);
  // Answered for real this time: after the hold it is gone for good.
  await card(page).getByRole("button", { name: "90W charging", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Answered “90W charging”" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Undo" })).toHaveCount(0, { timeout: 8000 });
  await page.reload();
  await expect(title(page)).toHaveText("Get three quotes from movers");
  await expect(card(page).locator(".ny-top")).toContainText("1 of 3");
});

test("navigating away via SPA link within the 5s Undo window flushes the held answer instead of dropping it", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto(NEEDS);
  await expect(title(page)).toHaveText(/27" 4K monitor/);
  await card(page).getByRole("button", { name: "4K panel", exact: true }).click();
  await expect(page.getByRole("button", { name: "Undo" })).toBeVisible();

  const flushRes = page.waitForResponse((res) => res.request().method() === "POST" && new URL(res.url()).pathname === "/app/needs-you");
  await page.getByRole("navigation", { name: "View" }).getByRole("link", { name: "Lists" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await flushRes;

  await page.goto(NEEDS);
  await expect(title(page)).toHaveText("Get three quotes from movers");
  await expect(card(page).locator(".ny-top")).toContainText("1 of 3");
});

test("Open follows a pre-move notice to the same item on this site and marks it seen @phone", async ({ page }) => {
  await signIn(page, "routines-fieldwatch@example.com");
  await page.goto(NEEDS);
  await expect(card(page).locator(".ny-top")).toContainText("1 of 2");
  await card(page).locator(".ny-skip").click();
  await expect(title(page)).toHaveText("Cedar Court garden flat");

  const openLink = card(page).getByRole("link", { name: "Open", exact: true });
  await expect(openLink).toHaveAttribute("href", "/app/notices/ntc_fw_match/open?to=%2Fl%2Flst_rt_fw_apts%23itm_rt_fw_cedar");
  await openLink.click();
  await expect(page).toHaveURL(/\/l\/lst_rt_fw_apts#itm_rt_fw_cedar$/);

  await page.goto(NEEDS);
  await expect(card(page).locator(".ny-top")).toContainText("1 of 1");
  await expect(title(page)).not.toHaveText("Cedar Court garden flat");
  await expect(card(page).locator(".ny-skip")).toHaveCount(0);
});

test("a question without choices takes a written answer; a suggestion is added, or rejected with a second tap", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto(`${NEEDS}`);
  await card(page).locator(".ny-skip").click();
  await expect(title(page)).toHaveText("Get three quotes from movers");
  await card(page).getByRole("textbox", { name: "Your answer" }).fill("Yes, book the $1,180 one.");
  await card(page).getByRole("button", { name: "Send" }).click();
  // A suggestion from outside: its words are shown as theirs.
  await expect(card(page)).toContainText("From outside");
  await card(page).getByText("Reject", { exact: true }).click();
  await card(page).getByRole("button", { name: "Reject it" }).click();
  await expect(page.getByRole("status")).toContainText("Rejected");
});

test("a video is a placeholder until tapped, then plays in place without YouTube's cookies", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto(NEEDS);
  await card(page).locator(".ny-skip").click();
  await expect(card(page).locator("iframe, video")).toHaveCount(0);
  await card(page).getByRole("link", { name: /walkthrough/ }).click();
  await expect(card(page).locator("iframe")).toHaveAttribute("src", /^https:\/\/www\.youtube-nocookie\.com\/embed\/aqz-KE-bpKQ/);
});

test("20 pictures and videos stay light: two pictures load, the rest wait, no video loads", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, "needs-media@example.com");
  const loaded: string[] = [];
  let bytes = 0;
  page.on("requestfinished", async (r) => {
    if (/mock-images|youtube|vimeo|loom|\.mp4/.test(r.url())) loaded.push(r.url());
    bytes += (await r.sizes().catch(() => ({ responseBodySize: 0, responseHeadersSize: 0 }))).responseBodySize;
  });
  await page.goto(NEEDS);
  await page.waitForLoadState("networkidle");
  await expect(card(page).locator(".ny-slide")).toHaveCount(20);
  await expect(card(page).locator(".ny-more-count")).toHaveText("+19");
  // The first two pictures, and at most the one coming into the strip; never all sixteen, no video.
  expect(loaded.filter((u) => u.includes("mock-images")).length).toBeLessThanOrEqual(3);
  expect(loaded.filter((u) => /youtube|vimeo|loom|\.mp4/.test(u))).toEqual([]);
  test.info().annotations.push({ type: "bytes before any tap", description: String(bytes) });
  console.log(`needs-you 20-media bytes before any tap: ${bytes}; pictures loaded: ${loaded.length}`);
});

test("axe on a card, dark", async ({ page }) => {
  await signIn(page, DEMO);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(NEEDS);
  const r = await new AxeBuilder({ page }).include(".needs-page").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("one card per page: an answer is a form post that comes back to the next; Skip is a link", async ({ page }) => {
    await signIn(page, DEMO);
    await page.goto(NEEDS);
    await expect(title(page)).toHaveText(/27" 4K monitor/);
    await card(page).getByRole("link", { name: "Skip" }).click();
    await expect(page).toHaveURL(/\?at=1$/);
    await expect(title(page)).toHaveText("Get three quotes from movers");
    await page.goto(NEEDS);
    await card(page).getByRole("button", { name: "4K panel", exact: true }).click();
    await expect(page).toHaveURL(/\/app\/needs-you$/);
    await expect(title(page)).toHaveText("Get three quotes from movers");
  });

  test("kind filter pills and Skip preserve ?kind= without JavaScript", async ({ page }) => {
    await signIn(page, DEMO);
    await page.goto(NEEDS);
    const filters = page.getByRole("navigation", { name: "Filter by kind" });
    await filters.getByRole("link", { name: /Suggestions/ }).click();
    await expect(page).toHaveURL(/\?kind=suggestion$/);
    await expect(card(page)).toContainText("From outside");
    await expect(title(page)).toHaveText(/ergonomic office chair/i);

    await card(page).getByRole("link", { name: "Skip" }).click();
    await expect(page).toHaveURL(/\?kind=suggestion&at=1$/);
    await expect(title(page)).toHaveText(/27" 4K monitor/);

    await card(page).getByRole("button", { name: "Add to the list", exact: true }).click();
    await expect(page).toHaveURL(/\?kind=suggestion/);
    await expect(title(page)).toHaveText(/ergonomic office chair/i);
  });
});

test("desktop keyboard triage: 1–6, u/z undo, s skip, two-step r reject, a accept, d dismiss, o open, and ? legend", async ({ page }) => {
  await signIn(page, DEMO);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(NEEDS);
  await expect(title(page)).toHaveText(/27" 4K monitor/);

  // Desktop shortcut hints render visually via CSS ::before without altering button textContent.
  const firstOpt = card(page).getByRole("button", { name: "4K panel", exact: true });
  await expect(firstOpt).toHaveText("4K panel");
  await expect(firstOpt.locator(".ny-kbd")).toBeVisible();
  expect(await firstOpt.locator(".ny-kbd").evaluate((el) => getComputedStyle(el, "::before").content)).toBe('"1"');

  // ? toggles the shortcut legend; Escape closes it; axe passes with legend open in dark mode.
  await page.keyboard.press("?");
  const legend = page.getByRole("region", { name: "Keyboard shortcuts" });
  await expect(legend).toBeVisible();
  const axe = await new AxeBuilder({ page })
    .include(".needs-page")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
    .analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(legend).toHaveCount(0);

  // 1 picks option 1; z undoes it; 2 picks option 2; u undoes it.
  await page.keyboard.press("1");
  await expect(title(page)).toHaveText("Get three quotes from movers");
  await expect(page.getByRole("status")).toContainText("Answered “4K panel”");
  await page.keyboard.press("z");
  await expect(title(page)).toHaveText(/27" 4K monitor/);

  await page.keyboard.press("2");
  await expect(page.getByRole("status")).toContainText("Answered “90W charging”");
  await page.keyboard.press("u");
  await expect(title(page)).toHaveText(/27" 4K monitor/);

  // s skips to movers, then to the chair suggestion.
  await page.keyboard.press("s");
  await expect(title(page)).toHaveText("Get three quotes from movers");
  await page.keyboard.press("s");
  await expect(title(page)).toHaveText(/ergonomic office chair/i);

  // r is two-step safe: first press opens confirm, key auto-repeat never confirms, Escape disarms, two presses reject.
  await page.keyboard.press("r");
  await expect(card(page).getByRole("button", { name: "Reject it", exact: true })).toBeVisible();
  await page.evaluate(() => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "r", repeat: true, bubbles: true, cancelable: true }));
  });
  await expect(card(page).getByRole("button", { name: "Reject it", exact: true })).toBeVisible();
  await expect(page.getByRole("status")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(card(page).getByRole("button", { name: "Reject it", exact: true })).toBeHidden();
  await page.keyboard.press("r");
  await expect(card(page).getByRole("button", { name: "Reject it", exact: true })).toBeVisible();
  await page.keyboard.press("r");
  await expect(page.getByRole("status")).toContainText("Rejected");

  // a accepts the next suggestion (monitor suggestion).
  await expect(title(page)).toHaveText(/27" 4K monitor/);
  await page.keyboard.press("a");
  await expect(page.getByRole("status")).toContainText("Added to the list");

  // o opens the underlying item in its list.
  await expect(title(page)).toHaveText(/27" 4K monitor/);
  await page.keyboard.press("o");
  await expect(page).toHaveURL(/\/l\/lst_desk2026#itm_monitor$/);
});

test("keyboard triage on notices: d dismisses, z undoes, and o opens the item", async ({ page }) => {
  await signIn(page, "routines-fieldwatch@example.com");
  await page.goto(NEEDS);
  await expect(card(page).locator(".ny-top")).toContainText("1 of 2");
  await page.keyboard.press("s");
  await expect(title(page)).toHaveText("Cedar Court garden flat");

  await page.keyboard.press("d");
  await expect(page.getByRole("status")).toContainText("Dismissed");
  await page.keyboard.press("z");
  await expect(title(page)).toHaveText("Cedar Court garden flat");

  await page.keyboard.press("o");
  await expect(page).toHaveURL(/\/l\/lst_rt_fw_apts#itm_rt_fw_cedar$/);
});

test("w focuses free-text answer without inserting w, and typing in textarea never triggers shortcuts", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto(NEEDS);
  await expect(title(page)).toHaveText(/27" 4K monitor/);

  await page.keyboard.press("w");
  const textarea = card(page).getByRole("textbox", { name: "Your answer" });
  await expect(textarea).toBeFocused();
  await expect(textarea).toHaveValue("");

  await page.keyboard.type("1a r d s u z o ?");
  await expect(textarea).toHaveValue("1a r d s u z o ?");
  await expect(title(page)).toHaveText(/27" 4K monitor/);
  await expect(page.getByRole("region", { name: "Keyboard shortcuts" })).toHaveCount(0);

  await card(page).getByRole("button", { name: "Send" }).click();
  await expect(title(page)).toHaveText("Get three quotes from movers");
});

test("kind filter pills use page.counts, hide zero-count kinds, update live, and recover when a kind drains", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto(NEEDS);

  const filters = page.getByRole("navigation", { name: "Filter by kind" });
  await expect(filters.getByRole("link")).toHaveText([/^All\s*4$/, /^Questions\s*2$/, /^Suggestions\s*2$/]);
  await expect(filters.getByRole("link", { name: /Held|Notices/ })).toHaveCount(0);

  await filters.getByRole("link", { name: /Suggestions/ }).click();
  await expect(page).toHaveURL(/\?kind=suggestion$/);
  await expect(filters.getByRole("link", { name: /Suggestions/ })).toHaveAttribute("aria-current", "page");
  await expect(card(page).locator(".ny-top")).toContainText("1 of 2");
  await expect(title(page)).toHaveText(/ergonomic office chair/i);

  // Accept both suggestions via keyboard -> live counts update and empty filter offers Show all.
  await page.keyboard.press("a");
  await expect(filters.getByRole("link", { name: /Suggestions/ })).toHaveText(/^Suggestions\s*1$/);
  await expect(filters.getByRole("link", { name: /All/ })).toHaveText(/^All\s*3$/);
  await expect(card(page).locator(".ny-top")).toContainText("2 of 2");

  await page.keyboard.press("a");
  await expect(page.getByText("No suggestions left.")).toBeVisible();
  await page.getByRole("link", { name: "Show all (2)" }).click();
  await expect(page).toHaveURL(/\/app\/needs-you$/);
  await expect(title(page)).toHaveText(/27" 4K monitor/);
});

test("eagerly prefetches full media for left[at + 1] before card #4 appears with zero duplicate fetch", async ({ page }) => {
  await signIn(page, DEMO);
  const cardFetches: string[] = [];
  page.on("request", (req) => {
    const u = new URL(req.url());
    if (u.pathname.startsWith("/app/needs-you/card/")) cardFetches.push(decodeURIComponent(u.pathname));
  });

  await page.goto(NEEDS);
  await expect(title(page)).toHaveText(/27" 4K monitor/);
  expect(cardFetches).toEqual([]);

  // Skip to card #2 (movers): card #4 is still two away.
  await page.keyboard.press("s");
  await expect(title(page)).toHaveText("Get three quotes from movers");
  expect(cardFetches).toEqual([]);

  // Skip to card #3 (chair): left[at + 1] is now card #4 (media_count=2, media.length=1) -> prefetched immediately.
  const prefetched = page.waitForResponse(
    (res) => decodeURIComponent(new URL(res.url()).pathname) === "/app/needs-you/card/suggestion:ent_sugg2" && res.status() === 200,
  );
  await page.keyboard.press("s");
  await expect(title(page)).toHaveText(/ergonomic office chair/i);
  await prefetched;
  expect(cardFetches).toEqual(["/app/needs-you/card/suggestion:ent_sugg2"]);

  // Advancing to card #4 renders both media slides immediately with zero duplicate fetch.
  await page.keyboard.press("s");
  await expect(title(page)).toHaveText(/27" 4K monitor/);
  await expect(card(page).locator(".ny-slide")).toHaveCount(2);
  await expect(card(page).locator(".ny-more-count")).toHaveText("+1");
  expect(cardFetches).toEqual(["/app/needs-you/card/suggestion:ent_sugg2"]);
});

test("on a 390×844 phone in dark mode, filter pills + full card + answers fit without scrolling and keyboard chrome stays hidden @phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  await signIn(page, DEMO);
  await page.goto(NEEDS);

  await expect(page.getByRole("navigation", { name: "Filter by kind" })).toBeVisible();
  await expect(title(page)).toHaveText(/27" 4K monitor/);
  const bottom = await card(page).locator(".ny-actions").evaluate((a) => a.getBoundingClientRect().bottom);
  expect(bottom).toBeLessThanOrEqual(844);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await expect(page.locator(".ny-keys-wrap")).toBeHidden();
  await expect(page.locator(".ny-kbd").first()).toBeHidden();

  const axe = await new AxeBuilder({ page })
    .include(".needs-page")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
    .analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});
