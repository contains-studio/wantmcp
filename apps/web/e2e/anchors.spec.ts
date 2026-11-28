import { expect, test, webkit, type Page } from "@playwright/test";
import { atTime, resetMock, signIn } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

/**
 * Where a link into a page lands (hourly review, 28 Nov 2026): the heading it points at sits wholly below the sticky
 * top bar, whether the page was loaded at that address or reached by an in-app link. An in-app link scrolls with
 * scrollIntoView after history.pushState, when :target matches nothing, so the room has to come from every [id].
 */
const PHONE = { width: 390, height: 844 };
const RT = "routines@example.com";

/** The page is live: React Router has hydrated it (a click before then is a full page load, which lands differently). */
async function live(page: Page) {
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll("a[href]")].some((a) => Object.keys(a).some((k) => k.startsWith("__reactProps"))))).toBe(true);
}

/** The top of `heading` against the bottom of the top bar, once scrolling has settled. */
async function landing(page: Page, heading: string) {
  // After an in-app link the address changes a moment before the page under it has rendered.
  await expect(page.locator(heading)).toBeVisible();
  await page.waitForTimeout(400);
  return page.evaluate((sel) => {
    const bar = document.querySelector("body > header, header.sticky")!.getBoundingClientRect().bottom;
    const el = document.querySelector(sel);
    if (!el) throw new Error(`no ${sel} on ${location.pathname}`);
    const h = el.getBoundingClientRect();
    return { bar: Math.round(bar), top: Math.round(h.top), bottom: Math.round(h.bottom), scrollY: Math.round(scrollY) };
  }, heading);
}

function expectBelowBar(at: { bar: number; top: number; bottom: number; scrollY: number }, what: string) {
  expect(at.scrollY, `${what}: scrolled to it`).toBeGreaterThan(0);
  expect(at.top, `${what}: heading starts below the top bar`).toBeGreaterThanOrEqual(at.bar);
  expect(at.bottom, `${what}: heading is on screen`).toBeLessThanOrEqual(PHONE.height);
}

test("All themes on the home page lands on the Occasion heading, wholly below the top bar, at 390; so does the address itself", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto("/");
  await live(page);
  await page.getByRole("link", { name: "All themes" }).click();
  await expect(page).toHaveURL(/\/themes#occ-h$/);
  expectBelowBar(await landing(page, "#occ-h"), "home link");
  await page.goto("/themes#occ-h");
  expectBelowBar(await landing(page, "#occ-h"), "address");
});

test("in-page anchors people land on clear the top bar, both as an address and from an in-app link", async ({ page }) => {
  await page.setViewportSize(PHONE);
  // /privacy has its Routines block once Routines are launched.
  await page.setExtraHTTPHeaders({ "x-wantmcp-routines": "launched" });
  // Settings' Routines section opens only for its address, so it is checked as an address alone.
  const targets: Array<[path: string, id: string, heading: string, linked?: false]> = [
    ["/terms", "routines", "#routines"],
    ["/privacy", "routines", "#routines"],
    ["/app/account", "keys", "#keys-h"],
    ["/app/account", "notifications", "#notifications-h"],
    ["/app/account", "urls", "#urls-h"],
    ["/app/account", "time-zone", "#tz-h"],
    ["/app/account", "handle", "#handle"],
    ["/app/lists/lst_rt_garden/settings", "routines", "#routines", false],
  ];
  let signedIn = false;
  for (const [path, id, heading, linked] of targets) {
    if (path.startsWith("/app") && !signedIn) {
      await signIn(page, RT);
      signedIn = true;
    }
    await page.goto(`${path}#${id}`);
    await live(page);
    expectBelowBar(await landing(page, heading), `${path}#${id} as an address`);
    if (linked === false) continue;
    // What React Router does after an in-app link to it: scrollIntoView, with no :target.
    await page.goto(path);
    await live(page);
    await page.evaluate((id) => {
      document.getElementById(id)!.scrollIntoView();
    }, id);
    expectBelowBar(await landing(page, heading), `${path}#${id} from a link`);
  }
});

test("the time zone list is the browser's, filled in once the page is live, so the server's never disagrees with it", async ({ page }) => {
  await signIn(page, RT);
  // The server sends only the saved zone: each engine names a few zones differently (Africa/Asmera, Africa/Asmara), and
  // a list the browser disagreed with made React rebuild the whole page.
  const html = await (await page.request.get("/app/account")).text();
  const select = html.match(/<select name="time_zone"[\s\S]*?<\/select>/)![0];
  expect(select.match(/<option/g)).toHaveLength(1);
  await page.goto("/app/account#time-zone");
  await expect.poll(() => page.locator("select[name=time_zone] option").count()).toBeGreaterThan(100);
});

test("on /themes the occasions come in the order they happen: the day after Black Friday it goes last, and stays choosable", async ({ page }) => {
  const names = async () => (await page.getByRole("region", { name: "Occasion" }).locator("ul > li > a, ul > li > div > a.stretched-link > span:first-child").allInnerTexts()).map((s) => s.trim());
  await atTime(page, "2026-11-27T12:00:00-08:00");
  await page.goto("/themes");
  expect(await names()).toEqual(["None", "Black Friday", "Cyber Monday", "Chanukah", "Christmas", "Kwanzaa", "New Year", "Birthday"]);
  await atTime(page, "2026-11-28T09:00:00-08:00");
  await page.goto("/themes");
  expect(await names()).toEqual(["None", "Cyber Monday", "Chanukah", "Christmas", "Kwanzaa", "New Year", "Birthday", "Black Friday"]);
  await atTime(page, "2026-12-26T09:00:00-08:00");
  await page.goto("/themes");
  expect(await names()).toEqual(["None", "Kwanzaa", "New Year", "Birthday", "Black Friday", "Cyber Monday", "Chanukah", "Christmas"]);
  // New Year is dated (through 1 Jan 2027): once it is over it goes with the passed ones, not with Birthday.
  await atTime(page, "2027-01-02T09:00:00-08:00");
  await page.goto("/themes");
  expect(await names()).toEqual(["None", "Birthday", "Black Friday", "Cyber Monday", "Chanukah", "Christmas", "Kwanzaa", "New Year"]);
  await atTime(page, "2026-12-26T09:00:00-08:00");
  await page.goto("/themes");
  // A passed one is still a look to choose.
  const blackFriday = page.getByRole("region", { name: "Occasion" }).locator("a.stretched-link", { hasText: /^Black Friday/ });
  await blackFriday.click();
  await expect(page).toHaveURL(/occasion=black-friday/);
  await expect(blackFriday).toHaveAttribute("aria-current", "true");
});

test("account anchors land the same in WebKit, as on an iPhone: the page is not rebuilt after it loads", async ({}, info) => {
  let why = "";
  const engine = await webkit.launch({ channel: "" }).catch((e: Error) => ((why = e.message.split("\n")[0]), null));
  if (!engine && !/Executable doesn't exist|playwright install/i.test(why)) throw new Error(`WebKit did not start: ${why}`);
  if (!engine && process.env.E2E_REQUIRE_WEBKIT) throw new Error(`WebKit is required here and did not start: ${why}`);
  test.skip(!engine, "Playwright's WebKit is not installed here");
  const ctx = await engine!.newContext({ baseURL: info.project.use.baseURL, viewport: PHONE, isMobile: true, hasTouch: true, colorScheme: "dark", reducedMotion: "reduce", extraHTTPHeaders: { "x-wantmcp-check": "1" } });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message.split("\n")[0]));
  await signIn(page, RT);
  for (const [id, heading] of [["keys", "#keys-h"], ["urls", "#urls-h"], ["notifications", "#notifications-h"]]) {
    await page.goto(`/app/account#${id}`);
    await page.waitForTimeout(1500);
    expectBelowBar(await landing(page, heading), `WebKit /app/account#${id}`);
  }
  await page.goto("/");
  await live(page);
  await page.getByRole("link", { name: "All themes" }).click();
  await expect(page).toHaveURL(/\/themes#occ-h$/);
  expectBelowBar(await landing(page, "#occ-h"), "WebKit home link");
  expect(errors.filter((e) => /Hydration/.test(e))).toEqual([]);
  await engine!.close();
});
