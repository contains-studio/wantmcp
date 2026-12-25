import AxeBuilder from "@axe-core/playwright";
import { expect, test, webkit, type Page } from "@playwright/test";
import { DEMO, resetMock, signIn } from "./helpers";

// Each test starts from the mock's seed.
test.beforeEach(resetMock);

/**
 * The list's own bar (owner, 29 Nov 2026: "scrolling a list ... the title of the list gets fixed to the top with share
 * and settings and not our sharelist and lists accounts connect"). On a list page the site header scrolls away; once the
 * list's title is above the screen a compact bar is fixed to the top: the title (a way back to the top) and the
 * actions the list's header gives that viewer. Elsewhere the site header stays as it was.
 */
const PHONE = { width: 390, height: 844 };
const LONG = "Presents for the whole extended family this Christmas, sorted by who is hosting which evening, with a budget per household and one idea each";

test.use({ hasTouch: true, viewport: PHONE });

/** A private list of 40 things, made through the site's own forms. */
async function longList(page: Page, baseURL: string, format: "shopping" | "tasks", title: string) {
  const headers = { origin: new URL(baseURL).origin };
  const made = await page.request.post("/app/new", { form: { format, title, visibility: "private" }, headers, maxRedirects: 0 });
  const id = made.headers()["location"]!.match(/\/l\/([^/?#]+)/)![1];
  for (let i = 1; i <= 40; i++) await page.request.post(`/l/${id}`, { form: { intent: "add-item", list_id: id, text: `Thing ${i}: something to find before the holidays` }, headers, maxRedirects: 0 });
  return id;
}

async function useLook(page: Page, baseURL: string, id: string, template: string, occasion = "") {
  const r = await page.request.post(`/app/lists/${id}/settings`, { form: { intent: "theme", template, occasion }, headers: { origin: new URL(baseURL).origin }, maxRedirects: 0 });
  expect(r.status()).toBeLessThan(400);
}

const bar = (page: Page) => page.locator(".list-bar");
const siteHeader = (page: Page) => page.locator("body > header, header.z-30").first();

async function scrollHalfway(page: Page) {
  await page.evaluate(() => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 2));
  await expect(bar(page)).toBeVisible();
}

/** A toolbar's visible actions, by name, in order (a closed menu's items aren't on screen). */
async function names(toolbar: ReturnType<Page["locator"]>) {
  return toolbar.locator("a, button").evaluateAll((els) =>
    els.filter((e) => (e as HTMLElement).offsetParent && !e.closest("[popover]")).map((e) => (e.getAttribute("aria-label") || e.textContent || "").trim()),
  );
}
const actions = (page: Page) => names(bar(page).getByRole("toolbar", { name: "List" }));
const headerActions = (page: Page) => names(page.locator(".list-titlebar").getByRole("toolbar", { name: "List" }));

test("the owner: the site header scrolls away and the bar shows the title, Share and Settings; the title goes back to the top", async ({ page, baseURL }) => {
  await signIn(page, DEMO);
  const id = await longList(page, baseURL!, "tasks", "Moving house: everything before the 12th");
  await page.goto(`/l/${id}`);
  // At the top: the site header and the list's own header; no bar.
  await expect(siteHeader(page)).toBeVisible();
  await expect(bar(page)).toBeHidden();
  expect(await siteHeader(page).evaluate((h) => getComputedStyle(h).position)).not.toBe("sticky");
  await scrollHalfway(page);
  expect((await siteHeader(page).boundingBox())!.y + (await siteHeader(page).boundingBox())!.height).toBeLessThanOrEqual(0);
  await expect(bar(page).locator(".list-bar-title-text")).toHaveText("Moving house: everything before the 12th");
  const box = (await bar(page).boundingBox())!;
  expect(box.y).toBe(0);
  expect(await actions(page)).toEqual(["Share list", "Settings"]);
  for (const b of await bar(page).locator("a:visible, button:visible").all()) expect((await b.boundingBox())!.height, await b.innerText()).toBeGreaterThanOrEqual(44);
  // Not a second heading; one h1 on the page.
  await expect(bar(page).getByRole("heading")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  // Settings from the bar.
  await bar(page).getByRole("link", { name: "Settings" }).click();
  await expect(page).toHaveURL(new RegExp(`/app/lists/${id}/settings`));
  await page.goBack();
  await scrollHalfway(page);
  // Share from the bar opens the same menu.
  await bar(page).getByRole("button", { name: /^Share/ }).click();
  await expect(page.getByRole("button", { name: "Copy link" }).filter({ visible: true }).first()).toBeVisible();
  await page.keyboard.press("Escape");
  // The title: back to the top, where the site header is again.
  await bar(page).getByRole("button", { name: /back to the top/ }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(bar(page)).toBeHidden();
  await expect(siteHeader(page)).toBeInViewport();
});

test("a member: the same actions as their header (Share and Settings)", async ({ page }) => {
  await signIn(page, "heron@example.com");
  await page.goto("/l/lst_desk2026");
  const header = await headerActions(page);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(bar(page)).toBeVisible();
  expect(await actions(page)).toEqual(header);
  expect(header).toContain("Settings");
});

test("a signed-out visitor on a public list: Share and Report, never Settings", async ({ page }) => {
  await page.goto("/l/lst_desk2026");
  const header = await headerActions(page);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(bar(page)).toBeVisible();
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  const inBar = await actions(page);
  expect(inBar).toEqual(header);
  expect(inBar[0]).toMatch(/^Share/);
  expect(inBar.some((n) => /^Report/.test(n))).toBe(true);
  expect(inBar).not.toContain("Settings");
});

test("an item's link lands with its first line under the bar", async ({ page, baseURL }) => {
  await signIn(page, DEMO);
  const id = await longList(page, baseURL!, "tasks", "Anchors");
  const items = await page.request.get(`/l/${id}`).then((r) => r.text());
  const itemId = [...items.matchAll(/id="(itm_[a-z0-9]+)"/g)].map((m) => m[1])[25];
  await page.goto(`/l/${id}#${itemId}`);
  await expect(bar(page)).toBeVisible();
  await page.waitForTimeout(600);
  const barBottom = (await bar(page).boundingBox())!.y + (await bar(page).boundingBox())!.height;
  const top = (await page.locator(`[id="${itemId}"]`).boundingBox())!.y;
  expect(top).toBeGreaterThanOrEqual(barBottom);
  expect(top).toBeLessThan(barBottom + 80);
});

test("a 140-character title: one line, cut with an ellipsis; nothing wider than the screen", async ({ page, baseURL }) => {
  await signIn(page, DEMO);
  const id = await longList(page, baseURL!, "shopping", LONG);
  await page.goto(`/l/${id}`);
  await scrollHalfway(page);
  const t = bar(page).locator(".list-bar-title-text");
  expect(await t.evaluate((e) => ({ over: e.scrollWidth > e.clientWidth, ellipsis: getComputedStyle(e).textOverflow, lines: Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)) }))).toEqual({ over: true, ellipsis: "ellipsis", lines: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(PHONE.width);
});

test("every look: the bar shows, in the look, with nothing wider than the screen", async ({ page, baseURL }) => {
  await signIn(page, DEMO);
  const tasks = await longList(page, baseURL!, "tasks", "Every look");
  const shopping = await longList(page, baseURL!, "shopping", "Every look, dressed");
  for (const [tpl, occ] of [["sheet", ""], ["today", ""], ["doc", ""], ["board", ""], ["sections", ""], ["heat", ""], ["tracker", ""], ["gallery", ""], ["sheet", "christmas"]]) {
    const id = occ ? shopping : tasks;
    await useLook(page, baseURL!, id, tpl, occ);
    await page.goto(`/l/${id}`);
    await scrollHalfway(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), tpl).toBeLessThanOrEqual(PHONE.width);
    // The bar's colours are the look's own.
    const [barBg, paper] = await page.evaluate(() => [getComputedStyle(document.querySelector(".list-bar")!).backgroundColor, getComputedStyle(document.querySelector(".themed")!).getPropertyValue("--paper")]);
    expect(barBg, `${tpl} ${occ}`).not.toBe("rgba(0, 0, 0, 0)");
    expect(paper.trim().length, tpl).toBeGreaterThan(0);
  }
});

test("other pages keep the sticky site header; there is no list bar", async ({ page }) => {
  await signIn(page, DEMO);
  for (const path of ["/app", "/app/account", "/themes", "/connect", "/"]) {
    await page.goto(path);
    expect(await siteHeader(page).evaluate((h) => getComputedStyle(h).position), path).toBe("sticky");
    await expect(page.locator(".list-bar")).toHaveCount(0);
  }
});

test("axe with the bar showing, dark and light", async ({ page, baseURL }) => {
  await signIn(page, DEMO);
  const id = await longList(page, baseURL!, "tasks", "Axe");
  for (const scheme of ["dark", "light"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto(`/l/${id}`);
    await scrollHalfway(page);
    const r = await new AxeBuilder({ page }).include(".list-bar").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(r.violations.map((v) => `${scheme} ${v.id}: ${v.help}`)).toEqual([]);
  }
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the site header scrolls away, the list reads normally, and no bar or second title shows", async ({ page }) => {
    await page.goto("/l/lst_desk2026");
    expect(await siteHeader(page).evaluate((h) => getComputedStyle(h).position)).not.toBe("sticky");
    await expect(page.locator(".list-bar")).toBeHidden();
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await expect(page.locator(".list-bar")).toBeHidden();
    // The list reads normally: its one title, and its items.
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    expect(await page.locator(".themed [id^='itm_']").count()).toBeGreaterThan(0);
  });
});

test("the header's Sign in on a list's address comes back to it", async ({ page }) => {
  await page.goto("/l/lst_desk2026");
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login?next=%2Fl%2Flst_desk2026");
  await page.goto("/connect");
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login");
});

test("the list bar the same in WebKit, as on an iPhone (touch, Reduce Motion): there or not, never half", async ({}, info) => {
  let why = "";
  const engine = await webkit.launch({ channel: "" }).catch((e: Error) => ((why = e.message.split("\n")[0]), null));
  if (!engine && !/Executable doesn't exist|playwright install/i.test(why)) throw new Error(`WebKit did not start: ${why}`);
  if (!engine && process.env.E2E_REQUIRE_WEBKIT) throw new Error(`WebKit is required here and did not start: ${why}`);
  test.skip(!engine, "Playwright's WebKit is not installed here");
  const ctx = await engine!.newContext({ baseURL: info.project.use.baseURL, viewport: PHONE, isMobile: true, hasTouch: true, colorScheme: "dark", reducedMotion: "reduce", extraHTTPHeaders: { "x-sharelist-check": "1" } });
  const page = await ctx.newPage();
  await signIn(page, DEMO);
  const id = await longList(page, info.project.use.baseURL!, "tasks", "In WebKit");
  await page.goto(`/l/${id}`);
  await expect(bar(page)).toBeHidden();
  await page.evaluate(() => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 2));
  await expect(bar(page)).toBeVisible();
  // Reduce Motion: fully there at once, no animation running.
  expect(await bar(page).evaluate((b) => ({ opacity: getComputedStyle(b).opacity, animation: getComputedStyle(b).animationName }))).toEqual({ opacity: "1", animation: "none" });
  expect(await actions(page)).toEqual(["Share list", "Settings"]);
  expect((await bar(page).boundingBox())!.y).toBe(0);
  await bar(page).getByRole("button", { name: /back to the top/ }).tap();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(bar(page)).toBeHidden();
  await engine!.close();
});
