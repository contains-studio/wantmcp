import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { freshEmail, resetMock, signIn } from "./helpers";

const pair = "/share/codex-and-grok-build";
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
  await page.getByRole("button", { name: "Accept all" }).click();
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
  await expect(page.getByRole("button", { name: "Essentials only" })).toBeVisible();
  expect(frames).toEqual([]);
  expect(thirdParty).toEqual([]);
  expect(issues).toEqual([]);
});

test("expired sessions preserve the selected guide without counting a creation", async ({ page, context }) => {
  const { hits, issues } = await watch(page);
  await signIn(page, freshEmail("guide-expired"));
  const next = pair + "?swap=1&mode=friends";
  await page.goto(next);
  await page.getByRole("button", { name: "Accept all" }).click();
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
  await page.goto(pair + "?mode=friends");
  const prompt = page.locator("#guide-analytics");
  await expect(prompt).toBeVisible();
  await expect(prompt).toContainText("Help us improve the site by saving cookies.");
  await expect(prompt).not.toContainText("Google");
  await expect(prompt).toHaveCSS("position", "fixed");
  await expect(prompt.getByRole("button", { name: "Cookie preferences" })).toHaveAttribute("aria-haspopup", "dialog");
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
  await prompt.getByRole("button", { name: "Essentials only" }).click();
  await expect(prompt).toHaveCount(0);
  expect(await page.evaluate((key) => localStorage.getItem(key), pref)).toBe("decline");
  expect(await page.locator("main").evaluate((el) => el.getBoundingClientRect().top + window.scrollY)).toBe(start);
  await page.goto("/share/pairs");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(prompt).toHaveCount(0);
  // Seed the earlier choice in the new, protected document. Changing it on the current
  // unprotected page first would create a real opt-in until the next navigation.
  await page.addInitScript((key) => {
    Object.defineProperty(navigator, "globalPrivacyControl", { value: true });
    localStorage.setItem(key, "allow");
  }, pref);
  await page.goto(pair + "?mode=friends");
  await expect(page.getByRole("button", { name: "Copy steps for a friend" })).toBeVisible();
  await expect(prompt).toHaveCount(0);
  await page.goto("/privacy#guide-analytics");
  await expect(prompt).toContainText("privacy settings keep analytics cookies off");
  expect(result).toEqual({ hits: [], thirdParty: [], frames: [], issues: [] });
});

test("the breakdown starts with essentials only, and Cancel, Escape and close discard edits @phone", async ({ page }) => {
  const result = await watch(page);
  await page.goto("/?ref=front-page");
  const prompt = page.locator("#guide-analytics");
  const open = prompt.getByRole("button", { name: "Cookie preferences" });
  const dialog = page.getByRole("dialog", { name: "Cookie preferences" });
  const essential = dialog.getByRole("switch", { name: "Essential cookies" });
  const analytics = dialog.getByRole("switch", { name: "Analytics cookies" });
  await open.click();
  await expect(dialog).toBeVisible();
  await expect(dialog).not.toContainText("Google");
  await expect(essential).toBeDisabled();
  await expect(essential).toHaveAttribute("aria-checked", "true");
  await expect(dialog).toContainText("Always on");
  await expect(dialog.getByRole("link", { name: "Privacy policy" })).toHaveAttribute("href", "/privacy#cookies");
  await expect(analytics).toHaveAttribute("aria-checked", "false");
  expect((await new AxeBuilder({ page }).include(".cookie-dialog").analyze()).violations).toEqual([]);
  await analytics.press("Space");
  await expect(analytics).toHaveAttribute("aria-checked", "true");
  expect(await page.evaluate((key) => localStorage.getItem(key), pref)).toBeNull();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(open).toBeFocused();
  for (const action of ["Escape", "Close", "Outside"]) {
    await open.click();
    await expect(analytics).toHaveAttribute("aria-checked", "false");
    await analytics.click();
    if (action === "Escape") await page.keyboard.press("Escape");
    else if (action === "Close") await dialog.getByRole("button", { name: "Close cookie preferences" }).click();
    else await page.mouse.click(4, 4);
    await expect(dialog).toHaveCount(0);
    await expect(open).toBeVisible();
    expect(await page.evaluate((key) => localStorage.getItem(key), pref)).toBeNull();
  }
  expect(await page.evaluate(() => sessionStorage.getItem("wm_ref"))).toBeNull();
  expect((await page.context().cookies()).some((c) => c.name === "wm_src")).toBe(false);
  await open.click();
  await dialog.getByRole("button", { name: "Save preferences" }).click();
  await expect(prompt).toHaveCount(0);
  expect(await page.evaluate((key) => localStorage.getItem(key), pref)).toBe("decline");
  expect(result).toEqual({ hits: [], thirdParty: [], frames: [], issues: [] });
});

test("save, reopen from the footer and withdraw removes optional cookies and keeps sign-in @phone", async ({ page, context }) => {
  const { frames, hits, issues } = await watch(page);
  await signIn(page, freshEmail("cookie-settings"));
  await page.goto("/share/pairs?ref=guide-link");
  const prompt = page.locator("#guide-analytics");
  const dialog = page.getByRole("dialog", { name: "Cookie preferences" });
  const analytics = dialog.getByRole("switch", { name: "Analytics cookies" });
  const footer = page.getByRole("navigation", { name: "Footer" }).getByRole("button", { name: "Cookie preferences" });
  const save = dialog.getByRole("button", { name: "Save preferences" });
  await prompt.getByRole("button", { name: "Essentials only" }).click();
  await expect(prompt).toHaveCount(0);
  await page.reload();
  await expect(footer).toBeVisible();
  await expect(prompt).toHaveCount(0);
  await footer.click();
  await expect(analytics).toHaveAttribute("aria-checked", "false");
  await analytics.click();
  expect(frames).toHaveLength(0);
  await save.click();
  await expect(dialog).toHaveCount(0);
  await expect.poll(() => hits.length).toBe(1);
  const hasSource = async () => (await context.cookies()).some((c) => c.name === "wm_src" && c.value === "guide-link" && c.httpOnly);
  await expect.poll(hasSource).toBe(true);
  expect(await page.evaluate(() => sessionStorage.getItem("wm_ref"))).toBe("guide-link");
  expect(await page.evaluate((key) => localStorage.getItem(key), pref)).toBe("allow");
  await page.reload();
  await expect.poll(() => hits.length).toBe(2);
  // The mock tag does not write actual cookies. Supply the two analytics cookies at their real host and path.
  const host = new URL(page.url()).hostname;
  await context.addCookies(["slguide_ga", "slguide_ga_TEST123ABC"].map((name) =>
    ({ name, value: "fixture", domain: host, secure: true, path: "/telemetry/guides", sameSite: "Strict" as const })));
  const measured = async () => (await context.cookies()).filter((c) => c.name.startsWith("slguide_ga")).length;
  expect(await measured()).toBe(2);
  await footer.click();
  await expect(analytics).toHaveAttribute("aria-checked", "true");
  await analytics.click();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(page.locator(frame)).toHaveCount(1);
  await footer.click();
  await expect(analytics).toHaveAttribute("aria-checked", "true");
  await analytics.click();
  await save.click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator(frame)).toHaveCount(0);
  await expect.poll(measured).toBe(0);
  await expect.poll(hasSource).toBe(false);
  expect(await page.evaluate(() => sessionStorage.getItem("wm_ref"))).toBeNull();
  expect((await context.cookies()).some((c) => c.name === "wm_session")).toBe(true);
  await page.goto("/app");
  await expect(page).toHaveURL(/\/app$/);
  await footer.click();
  await expect(analytics).toHaveAttribute("aria-checked", "false");
  expect(frames).toHaveLength(2);
  expect(issues).toEqual([]);
});

test("a saved cookie choice updates other tabs and an open dialog without needing a reload", async ({ page, context }) => {
  const { hits, frames, issues } = await watch(page);
  await page.goto("/?ref=sharedguide");
  const privacy = await context.newPage();
  await privacy.goto("/privacy#guide-analytics");
  const settings = privacy.locator("#guide-analytics");
  await expect(settings).toContainText("Analytics cookies are off");
  await page.getByRole("button", { name: "Accept all" }).click();
  await expect(settings).toContainText("Analytics cookies are on");
  await expect.poll(() => hits.length).toBe(1);
  expect(await page.evaluate(() => sessionStorage.getItem("wm_ref"))).toBe("sharedguide");
  await page.getByRole("navigation", { name: "Footer" }).getByRole("button", { name: "Cookie preferences" }).click();
  const toggle = page.getByRole("switch", { name: "Analytics cookies" });
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await settings.getByRole("button", { name: "Turn off" }).click();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await expect(page.locator(frame)).toHaveCount(0);
  expect(await page.evaluate(() => sessionStorage.getItem("wm_ref"))).toBeNull();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator("#guide-analytics")).toHaveCount(0);
  expect(issues).toEqual([]);
  expect(frames).toHaveLength(1);
  await privacy.close();
});

test("Do Not Track keeps the optional switch off even with a saved opt-in", async ({ page }) => {
  const result = await watch(page);
  await page.addInitScript((key) => {
    Object.defineProperty(navigator, "doNotTrack", { value: "1" });
    localStorage.setItem(key, "allow");
  }, pref);
  await page.goto("/share/pairs?ref=optout");
  const footer = page.getByRole("navigation", { name: "Footer" });
  await footer.getByRole("button", { name: "Cookie preferences" }).click();
  const opt = page.getByRole("switch", { name: "Analytics cookies" });
  await expect(opt).toHaveAttribute("aria-checked", "false");
  await expect(opt).toBeDisabled();
  await expect(page.getByRole("dialog")).toContainText("privacy settings keep analytics cookies off");
  expect(await page.evaluate(() => sessionStorage.getItem("wm_ref"))).toBeNull();
  expect(result).toEqual({ hits: [], thirdParty: [], frames: [], issues: [] });
});

test("swapping, copying, opening setup, revoking consent and going back keep private data out @phone", async ({ page, context }) => {
  const { hits, thirdParty, frames, issues } = await watch(page);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(pair + "?swap=1&mode=friends&token=wk_secret&list=lst_private#friends", { referer: "https://chatgpt.com/c/hidden-search" });
  await page.getByRole("button", { name: "Accept all" }).click();
  await expect.poll(() => hits.length).toBe(1);
  expect(hits[0]).toEqual({
    name: "page_view", params: {
      send_to: fixture, page_location: "https://sharelist.app" + pair, page_title: "Connect Codex and Grok Build",
      page_referrer: "https://chatgpt.com/", content_group: "pair", first_app: "cursor", second_app: "codex", guide_view: "owner",
    },
  });
  await page.getByRole("button", { name: "Copy steps for a friend" }).click();
  await page.locator("#friends").getByRole("button", { name: /Copy (prompt|question)/ }).first().click();
  await page.locator("#friends").getByRole("link", { name: "Swap apps" }).click();
  await expect(page).toHaveURL(/grok-build\?mode=friends$/);
  // The address changes a moment before the swapped page is drawn; a link touched in between is replaced under the click.
  await expect(page.locator("#friends").getByRole("link", { name: "Swap apps" })).toHaveAttribute("href", /swap=1/);
  const setup = page.locator("a[data-guide-event='guide_setup'][data-setup-app='codex']").first();
  await setup.evaluate((link) => link.addEventListener("click", (event) => event.preventDefault(), { once: true }));
  await setup.click();
  await expect.poll(() => hits.map((h) => h.name)).toEqual(["page_view", "guide_steps_copy", "guide_prompt_copy", "guide_swap", "guide_setup"]);
  expect(hits[2].params).toMatchObject({ guide_mode: "friends", first_app: "cursor", second_app: "codex" });
  expect(hits[2].params).not.toHaveProperty("setup_app");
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

test("the public guide counts a completed private list once and never treats login as completion", async ({ page }) => {
  const { hits, frames, issues } = await watch(page);
  await page.goto(pair + "?mode=friends");
  await page.getByRole("button", { name: "Accept all" }).click();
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
  await page.getByRole("button", { name: "Accept all" }).click();
  await expect.poll(() => hits.length).toBe(2);
  expect(hits[0].params).toMatchObject({ campaign_source: "chatgpt.com", campaign_medium: "referral", page_referrer: "" });
  expect(hits[1].name).toBe("guide_friend_open");
  expect(hits[1].params).toMatchObject({ guide_view: "friend", guide_mode: "friends" });
  await page.getByRole("link", { name: "App pairs", exact: true }).first().click();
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
  await page.getByRole("button", { name: "Accept all" }).click();
  await page.locator("#mine form[data-guide-start] button").click();
  await expect(page).toHaveURL(/\/l\/lst_/);
  await expect(page.locator(frame)).toHaveCount(0);
});

test("an old link keeps the campaign after navigation only when the visitor accepts", async ({ page, context }) => {
  const { hits, frames, issues } = await watch(page);
  const tag = "legacy-guide";
  const query = "?ref=" + tag + "&utm_source=chatgpt.com&token=wk_private&list=lst_private";
  await page.goto("/share/codex-and-cursor" + query);
  await expect(page).toHaveURL(/codex-and-grok-build\?ref=legacy-guide&utm_source=chatgpt\.com$/);
  await page.getByRole("link", { name: "With a friend", exact: true }).click();
  await expect(page).toHaveURL(/grok-build\?mode=friends$/);
  expect(await page.evaluate(() => sessionStorage.getItem("wm_ref"))).toBeNull();
  expect((await context.cookies()).some((c) => c.name === "wm_src")).toBe(false);
  expect(frames).toHaveLength(0);
  await page.getByRole("button", { name: "Accept all" }).click();
  await expect.poll(() => hits.length).toBe(1);
  expect(hits[0].params).toMatchObject({ campaign_source: "chatgpt.com", page_location: "https://sharelist.app" + pair });
  expect(JSON.stringify(hits)).not.toMatch(/legacy-guide|wk_private|lst_private/);
  await expect.poll(async () => (await context.cookies()).find((c) => c.name === "wm_src")?.value).toBe(tag);
  expect(await page.evaluate(() => sessionStorage.getItem("wm_ref"))).toBe(tag);
  await expect(page.locator('form[data-guide-start] input[name="ref"]')).toHaveValue(tag);
  await expect(page.getByRole("link", { name: "See your friend’s steps" })).toHaveAttribute("href", pair + "?view=friend");
  expect(issues).toEqual([]);
});

test("a slow opt-in cannot restore a referral after another tab turns analytics off", async ({ page, context }) => {
  test.setTimeout(90000);
  const { issues } = await watch(page);
  let release!: () => void;
  const held = new Promise<void>((resolve) => { release = resolve; });
  const actions: string[] = [];
  await context.route("**/cookie-preferences", async (route) => {
    const action = route.request().headers()["x-sharelist-cookies"];
    actions.push(action);
    if (action === "remember") await held;
    await route.continue();
  });
  await page.goto(pair + "?ref=slow-request");
  const privacy = await context.newPage();
  await privacy.goto("/privacy#guide-analytics");
  const cleared = privacy.waitForResponse("**/cookie-preferences", { timeout: 60000 });
  try {
    await page.getByRole("button", { name: "Accept all" }).click();
    await expect.poll(() => actions).toEqual(["remember"]);
    await privacy.getByRole("button", { name: "Turn off" }).click();
    await expect(page.locator(frame)).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem("wm_ref"))).toBeNull();
    expect(actions).toEqual(["remember"]);
  } finally {
    release();
  }
  expect((await cleared).status()).toBe(204);
  expect(actions).toEqual(["remember", "clear"]);
  await expect.poll(async () => (await context.cookies()).some((c) => c.name === "wm_src")).toBe(false);
  expect(await page.evaluate((key) => localStorage.getItem(key), pref)).toBe("decline");
  expect(issues).toEqual([]);
});
