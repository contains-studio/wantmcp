import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { freshEmail, resetMock, signIn } from "./helpers";

const pair = "/share/codex-and-cursor";
const frame = 'iframe[title="Public guide analytics"]';
const pref = "sl_guide_measurement_v1";
const fixture = "G-TEST123ABC";
type Hit = { name: string; params: Record<string, string> };

// The fixture only works on a loopback Worker with the mock API. No real tag or collector is contacted.
async function watch(page: Page) {
  const hits: Hit[] = [];
  const thirdParty: string[] = [];
  const frames: string[] = [];
  const issues: string[] = [];
  await page.exposeFunction("reportGuideTest", (name: string, params: Hit["params"]) => hits.push({ name, params }));
  page.on("pageerror", (error) => issues.push(error.message));
  page.on("request", (req) => {
    if (new URL(req.url()).pathname === "/telemetry/guides") frames.push(req.url());
  });
  await page.context().route("**/*", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.hostname === "localhost" || url.hostname === "127.0.0.1") return route.continue();
    thirdParty.push(url.href);
    if (url.href === "https://www.googletagmanager.com/gtag/js?id=" + fixture) {
      if (request.headers().referer) issues.push("Referrer sent to tag");
      return route.fulfill({ contentType: "application/javascript", body: `
        const observe = args => {
          const [command, name, params] = args;
          if (command === 'event') parent.reportGuideTest(name, params);
        };
        window.dataLayer.forEach(observe);
        const original = window.dataLayer.push.bind(window.dataLayer);
        window.dataLayer.push = function(args) { observe(args); return original(args); };
      ` });
    }
    return route.abort();
  });
  return { hits, thirdParty, frames, issues };
}

test.beforeAll(resetMock);
test.use({ extraHTTPHeaders: { "x-sharelist-check": "1", "x-guide-fixture": "1" } });

test("a failed storage write explains the problem and keeps the tag off @phone", async ({ page }) => {
  const { frames, thirdParty, issues } = await watch(page);
  await page.addInitScript((key) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key) throw new DOMException("Storage full", "QuotaExceededError");
      original.call(this, name, value);
    };
  }, pref);
  await page.goto(pair);
  await page.getByRole("button", { name: "Allow analytics" }).click();
  const message = page.locator("#guide-analytics [role=status]");
  await expect(message).toContainText("Analytics cookies are off");
  await page.locator("#guide-analytics").getByRole("button", { name: "Close" }).click();
  await expect(message).toHaveCount(0);
  // Quota failures must not silently preserve an earlier opt-in on withdrawal.
  await page.evaluate((key) => { localStorage[key] = "allow"; }, pref);
  await page.goto("/privacy#guide-analytics");
  await page.getByRole("button", { name: "Turn off" }).click();
  await expect(message).toContainText("couldn’t save");
  expect(await page.evaluate((key) => localStorage.getItem(key), pref)).toBeNull();
  await page.goto(pair);
  await expect(page.getByRole("button", { name: "No thanks" })).toBeVisible();
  expect(frames).toEqual([]);
  expect(thirdParty).toEqual([]);
  expect(issues).toEqual([]);
});

test("expired sessions preserve the selected example without counting a creation", async ({ page, context }) => {
  const { hits, issues } = await watch(page);
  await signIn(page, freshEmail("guide-expired"));
  const next = pair + "?swap=1#friends";
  await page.goto(next);
  await page.getByRole("button", { name: "Allow analytics" }).click();
  await expect.poll(() => hits.length).toBe(1);
  const expired = { name: "wm_session", value: "expired-token", domain: new URL(page.url()).hostname, path: "/" };
  await context.addCookies([expired]);
  await page.locator("#friends form[data-guide-start] button").click();
  await expect(page).toHaveURL(/\/login\?next=/);
  expect(new URL(page.url()).searchParams.get("next")).toBe(next);
  expect((await context.cookies()).some((cookie) => cookie.name === "wm_session")).toBe(false);
  const sample = "/for/shared-grocery-list?list=tasks#start-tasks";
  await signIn(page, freshEmail("sample-expired"));
  await page.goto(sample);
  await expect.poll(() => hits.length).toBe(3);
  await context.addCookies([expired]);
  await page.getByRole("button", { name: "Start with this list" }).click();
  await expect(page).toHaveURL(/\/login\?next=/);
  expect(new URL(page.url()).searchParams.get("next")).toBe(sample);
  expect(hits.map((h) => h.name)).toEqual(["page_view", "guide_list_start", "page_view", "guide_list_start"]);
  expect(issues).toEqual([]);
});

test("no analytics before consent, after declining or when the browser opts out @phone", async ({ page }) => {
  const result = await watch(page);
  await page.goto(pair);
  const prompt = page.locator("#guide-analytics");
  await expect(prompt).toBeVisible();
  await expect(prompt).toContainText("Help us improve the site by saving cookies.");
  await expect(prompt).not.toContainText("Google");
  await expect(prompt).toHaveCSS("position", "fixed");
  await expect(prompt.getByRole("link", { name: "Privacy choices" })).toHaveAttribute("href", "/privacy#guide-analytics");
  const start = await page.locator("main").evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  const checkPosition = async () => {
    const box = await prompt.boundingBox();
    expect(box).not.toBeNull();
    const gap = page.viewportSize()!.height - (box!.y + box!.height);
    expect(gap).toBeGreaterThanOrEqual(0);
    expect(gap).toBeLessThanOrEqual(32);
  };
  await checkPosition();
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await checkPosition();
  const footer = page.getByRole("navigation", { name: "Footer" });
  await expect.poll(async () => (await footer.boundingBox())!.y + (await footer.boundingBox())!.height).toBeLessThan((await prompt.boundingBox())!.y);
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.getByRole("button", { name: "Copy steps for a friend" })).toBeVisible();
  await expect(page.locator(frame)).toHaveCount(0);
  expect((await new AxeBuilder({ page }).include("#guide-analytics").analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await prompt.getByRole("button", { name: "No thanks" }).click();
  await expect(prompt).toHaveCount(0);
  expect(await page.locator("main").evaluate((el) => el.getBoundingClientRect().top + window.scrollY)).toBe(start);
  await page.goto("/share/pairs");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(prompt).toHaveCount(0);
  await page.evaluate((key) => localStorage.setItem(key, "allow"), pref);
  await page.addInitScript(() => Object.defineProperty(navigator, "globalPrivacyControl", { value: true }));
  await page.goto(pair);
  await expect(page.getByRole("button", { name: "Copy steps for a friend" })).toBeVisible();
  await expect(prompt).toHaveCount(0);
  await page.goto("/privacy#guide-analytics");
  await expect(prompt).toContainText("privacy settings keep analytics cookies off");
  expect(result).toEqual({ hits: [], thirdParty: [], frames: [], issues: [] });
});

test("swapping, copying, opening setup, revoking consent and going back keep private data out @phone", async ({ page, context }) => {
  const { hits, thirdParty, frames, issues } = await watch(page);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(pair + "?swap=1&token=wk_secret&list=lst_private#friends", { referer: "https://chatgpt.com/c/hidden-search" });
  await page.getByRole("button", { name: "Allow analytics" }).click();
  await expect.poll(() => hits.length).toBe(1);
  expect(hits[0]).toEqual({
    name: "page_view", params: {
      send_to: fixture, page_location: "https://sharelist.app" + pair, page_title: "Share a list with Codex and Cursor",
      page_referrer: "https://chatgpt.com/", content_group: "pair", first_app: "cursor", second_app: "codex", guide_view: "owner",
    },
  });
  await page.getByRole("button", { name: "Copy steps for a friend" }).click();
  await page.locator("#friends").getByRole("button", { name: /Copy (prompt|question)/ }).first().click();
  await page.locator("#friends").getByRole("link", { name: "Swap apps" }).click();
  await expect(page).toHaveURL(/cursor#friends$/);
  const setup = page.locator("a[data-guide-event='guide_setup'][data-setup-app='codex']").first();
  await setup.evaluate((link) => link.addEventListener("click", (event) => event.preventDefault(), { once: true }));
  await setup.click();
  await expect.poll(() => hits.map((h) => h.name)).toEqual(["page_view", "guide_steps_copy", "guide_prompt_copy", "guide_swap", "guide_setup"]);
  expect(hits[2].params).toMatchObject({ guide_mode: "friends", setup_app: "cursor" });
  expect(hits.at(-1)?.params).toMatchObject({ first_app: "codex", second_app: "cursor", setup_app: "codex" });
  expect(JSON.stringify(hits)).not.toMatch(/wk_secret|lst_private|swap=|#friends|hidden-search|pottery class|last seat|booking emails/i);
  await page.goto("/privacy#guide-analytics");
  await expect(page.locator(frame)).toHaveCount(0);
  await page.getByRole("button", { name: "Turn off" }).click();
  await expect(page.locator("#guide-analytics")).toContainText("Analytics cookies are off in this browser.");
  await page.goBack();
  await expect(page.getByRole("button", { name: "Copy steps for a friend" })).toBeVisible();
  await expect(page.locator(frame)).toHaveCount(0);
  expect(frames).toHaveLength(1);
  expect(thirdParty).toEqual(["https://www.googletagmanager.com/gtag/js?id=" + fixture]);
  expect(issues).toEqual([]);
});

test("the public guide counts a completed private copy once and never treats login as completion", async ({ page }) => {
  const { hits, frames, issues } = await watch(page);
  await page.goto(pair);
  await page.getByRole("button", { name: "Allow analytics" }).click();
  await expect.poll(() => hits.length).toBe(1);
  await page.locator("#friends form[data-guide-start] button").click();
  await expect(page).toHaveURL(/\/login/);
  await expect(page.locator(frame)).toHaveCount(0);
  await expect.poll(() => hits.map((h) => h.name)).toEqual(["page_view", "guide_list_start"]);
  await signIn(page, freshEmail("guide-analytics"));
  await page.goto("/share/two-claude-agents#mine");
  await expect.poll(() => hits.length).toBe(3);
  await page.locator("#mine form[data-guide-start] button").click();
  await expect(page).toHaveURL(/\/l\/lst_[^?]+\?new=1/);
  await expect(page.locator(frame)).toHaveCount(0);
  await expect.poll(() => hits.length).toBe(5);
  expect(hits.slice(3).map((h) => h.name)).toEqual(["guide_list_start", "guide_list_created"]);
  expect(hits[4].params).toMatchObject({ guide_mode: "mine", first_app: "claude", second_app: "claude", content_group: "same_app" });
  for (const path of ["/app", "/app/account", "/connect", "/connect/key", "/l/lst_desk2026", "/claim/test-only", "/invite/test-only"]) {
    await page.goto(path);
    await expect(page.locator(frame)).toHaveCount(0);
    await expect(page.locator("#guide-analytics")).toHaveCount(0);
  }
  expect(frames).toHaveLength(2);
  expect(hits).toHaveLength(5);
  expect(JSON.stringify(hits)).not.toMatch(/lst_|new=|example\.com|\/login|\/invite|\/claim/);
  expect(issues).toEqual([]);
});

test("a friend view and client-side navigation count the correct pages even when there is a query string", async ({ page }) => {
  const { hits, frames } = await watch(page);
  await page.goto(pair + "?view=friend&utm_source=chatgpt.com&ignored=wk_secret#friends");
  await page.getByRole("button", { name: "Allow analytics" }).click();
  await expect.poll(() => hits.length).toBe(2);
  expect(hits[0].params).toMatchObject({ campaign_source: "chatgpt.com", campaign_medium: "referral", page_referrer: "" });
  expect(hits[1].name).toBe("guide_friend_open");
  expect(hits[1].params).toMatchObject({ guide_view: "friend", guide_mode: "friends" });
  await page.getByRole("link", { name: "Agent pairs", exact: true }).first().click();
  await expect(page).toHaveURL(/\/share\/pairs$/);
  await expect.poll(() => hits.length).toBe(3);
  expect(hits[2]).toMatchObject({ name: "page_view", params: {
    page_location: "https://sharelist.app/share/pairs", content_group: "directory", page_referrer: "https://sharelist.app" + pair,
  } });
  expect(frames).toHaveLength(1);
  expect(JSON.stringify(hits)).not.toContain("wk_secret");
});

test("blocking Google does not interrupt a private copy", async ({ page }) => {
  await page.context().route("https://**", (route) => route.abort());
  await signIn(page, freshEmail("guide-blocked"));
  await page.goto(pair);
  await page.getByRole("button", { name: "Allow analytics" }).click();
  await page.locator("#mine form[data-guide-start] button").click();
  await expect(page).toHaveURL(/\/l\/lst_/);
  await expect(page.locator(frame)).toHaveCount(0);
});
