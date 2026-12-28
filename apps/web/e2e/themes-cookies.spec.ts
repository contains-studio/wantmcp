import AxeBuilder from "@axe-core/playwright";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { latestDate, THEMES_UPDATED_DATE } from "../app/lib/legal-dates";
import { freshEmail, inTabs, resetMock, signIn, turn } from "./helpers";

/** Account themes beside the cookie choice and Google Analytics. The analytics fixture works on the mock alone. */
test.beforeAll(resetMock);
const BASE = { "x-sharelist-check": "1", "x-guide-fixture": "1" };
const ON = { ...BASE, "x-sharelist-themes": "on" };
test.use({ extraHTTPHeaders: ON });

const HANDLE = "brave-heron-1207";
const GARDEN = `/u/${HANDLE}/midnight-garden`;
const GUIDE = "/share/codex-and-grok-build";
const THEME_COOKIES = ["sl_theme_id", "sl_theme_not_kept"];
const LISBON = { light: { paper: "#eef2f4", ink: "#1d2b36", accent: "#a2542b" }, dark: { paper: "#141c23", ink: "#e6edf2", accent: "#f0a878" }, shape: { radius: "round", card: "flat" } };

const themeCookies = async (c: BrowserContext) => (await c.cookies()).filter((k) => THEME_COOKIES.includes(k.name)).map((k) => k.name);
const overlay = (page: Page) => page.locator(".cookie-choice");
/** The page's own words, not the copy for screen readers. */
const isOn = (page: Page) => page.getByRole("region", { name: "This theme is on" }).getByText("Midnight Garden is on.");
const SCHEMES = ["light", "dark"] as const;
const saved = (page: Page) => page.evaluate(() => localStorage.getItem("sl_guide_measurement_v1"));

/** Everything the page asks of any address but this one, and everything the Google tag is told. Nothing leaves the machine. */
async function watch(page: Page) {
  const outside: string[] = [];
  const told: string[] = [];
  await page.context().exposeFunction("reportGuideTest", (name: string, params: unknown) => told.push(JSON.stringify([name, params])));
  await page.context().route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (["localhost", "127.0.0.1"].includes(url.hostname)) return route.continue();
    outside.push(`${url.href} ${route.request().headers().referer ?? ""} ${route.request().postData() ?? ""}`);
    if (url.hostname !== "www.googletagmanager.com") return route.abort();
    return route.fulfill({ contentType: "application/javascript", body: `
      const observe = ([command, name, params]) => { if (command === "event") parent.reportGuideTest(name, params); };
      window.dataLayer.forEach(observe);
      const push = window.dataLayer.push.bind(window.dataLayer);
      window.dataLayer.push = (args) => { observe(args); return push(args); };` });
  });
  return { outside, told };
}

test("a theme's cookie comes only from asking for the theme, and the analytics choice leaves it alone", async ({ page, context }) => {
  for (const choice of ["Essentials only", "Accept all"]) {
    await context.clearCookies();
    await page.goto(GUIDE);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await overlay(page).getByRole("button", { name: choice }).click();
    await expect(overlay(page)).toHaveCount(0);
    await inTabs(context, ["/themes/community", `/u/${HANDLE}`, GARDEN, "/t/thm_midnight_garden", "/login"], async (tab, path) => {
      await tab.goto(path);
      expect(await themeCookies(context), `${choice}: ${path}`).toEqual([]);
    });
  }
  await page.goto(GARDEN);
  await page.getByRole("button", { name: "Use this theme" }).click();
  await expect(isOn(page)).toBeVisible();
  expect(await themeCookies(context)).toEqual(["sl_theme_id"]);
  // Turning analytics off afterwards takes nothing the person asked for.
  await page.getByRole("button", { name: "Cookie preferences" }).click();
  await page.getByRole("switch", { name: "Analytics cookies" }).click();
  await page.getByRole("button", { name: "Save preferences" }).click();
  await expect.poll(() => saved(page)).toBe("decline");
  expect(await themeCookies(context)).toEqual(["sl_theme_id"]);
  await page.reload();
  await expect(isOn(page)).toBeVisible();
});

test("people are told about a theme's cookies only while themes are on", async ({ page, browser }) => {
  const read = async (p: Page) => {
    await p.goto("/privacy");
    const cookies = await p.locator("main").innerText();
    await p.getByRole("navigation", { name: "Footer" }).getByRole("button", { name: "Cookie preferences" }).click();
    return { cookies, essential: await p.locator("#cookie-essential-info").innerText() };
  };
  const on = await read(page);
  expect(on.cookies).toContain("like your display mode, browser icon and theme.");
  expect(on.cookies).toContain("a cookie remembers it in this browser for up to a year. It goes when you stop using the theme, choose one of our palettes or sign in, or on your next visit if the theme is no longer shared.");
  expect(on.essential).toBe("These keep you signed in, help protect your account and remember settings you choose, like a theme.");
  const ctx = await browser.newContext({ extraHTTPHeaders: BASE });
  const off = await read(await ctx.newPage());
  expect(off.cookies).toContain("like your display mode and browser icon.");
  expect(off.cookies).not.toContain("someone’s theme");
  expect(off.essential).toBe("These keep you signed in and help protect your account.");
  await ctx.close();
});

test("the privacy page that says more about themes is never dated earlier than the one that doesn't", async ({ browser }) => {
  const added = "This page now says how a theme is remembered.";
  const dated = async (headers: Record<string, string>) => {
    const ctx = await browser.newContext({ extraHTTPHeaders: { "x-sharelist-check": "1", ...headers } });
    const page = await ctx.newPage();
    await page.goto("/privacy");
    await expect(page.getByText(added)).toHaveCount("x-sharelist-themes" in headers ? 1 : 0);
    const date = /updated (\d{1,2} \w+ \d{4})/i.exec(await page.locator(".prose-page .eyebrow").innerText())![1].toLowerCase();
    await ctx.close();
    return date;
  };
  // With the analytics choice on the page and without it: each has a date of its own.
  for (const guide of [{ "x-guide-fixture": "1" }, {}] as Record<string, string>[]) {
    const off = await dated(guide);
    const on = await dated({ ...guide, "x-sharelist-themes": "on" });
    expect(on).toBe(latestDate(off, THEMES_UPDATED_DATE).toLowerCase());
  }
});

test("each way the page says a theme's cookie goes is true", async ({ page, context }) => {
  const use = async () => {
    await page.goto(GARDEN);
    await page.getByRole("button", { name: "Use this theme" }).click();
    await expect(isOn(page)).toBeVisible();
    expect(await themeCookies(context)).toEqual(["sl_theme_id"]);
  };
  /** As the browser posts a form. */
  const asForm = () => ({ origin: new URL(page.url()).origin, accept: "text/html" });
  await use();
  await page.request.post("/theme/change", { headers: asForm(), form: { intent: "reset", back: "/" } });
  expect(await themeCookies(context), "stopped using it").toEqual([]);
  await use();
  await page.request.post("/theme", { headers: asForm(), form: { preset: "light" } });
  expect(await themeCookies(context), "chose a palette").toEqual([]);
  // No theme answers to this id any more.
  await context.addCookies([{ name: "sl_theme_id", value: "thm_no_longer_shared", url: new URL(page.url()).origin }]);
  await page.goto("/");
  expect(await themeCookies(context), "no longer shared").toEqual([]);
  await use();
  await signIn(page, freshEmail("cookie-goes"));
  expect(await themeCookies(context), "signed in").toEqual([]);
});

test("switched off again, themes leave no cookie behind, and nobody else's answer changes", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ extraHTTPHeaders: BASE });
  const page = await context.newPage();
  const url = baseURL!;
  for (const value of ["thm_midnight_garden", "not-a-theme"]) {
    await context.addCookies([{ name: "sl_theme_id", value, url }, { name: "wm_theme", value: "dark", url }]);
    const res = await page.goto("/privacy");
    expect((await res!.headerValues("set-cookie")).join("\n")).toBe("sl_theme_id=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0");
    expect((await res!.allHeaders())["cache-control"]).toBe("private, no-store");
    expect((await context.cookies()).map((c) => c.name), value).toEqual(["wm_theme"]);
  }
  await context.clearCookies();
  const plain = await page.goto("/privacy");
  expect(await plain!.headerValues("set-cookie")).toEqual([]);
  expect((await plain!.allHeaders())["cache-control"] ?? "").not.toContain("private");
  await context.close();
});

test("the themes pages send nothing outside, with or without permission, and a guide opened from one doesn't name it", async ({ page }) => {
  const { outside, told } = await watch(page);
  const pages = ["/themes/community", `/u/${HANDLE}`, GARDEN, "/t/thm_midnight_garden", "/app/customize?ask=secret-words"];
  const visit = () => inTabs(page.context(), pages, async (tab, path) => {
    await tab.goto(path);
    await expect(tab.locator("h1")).toBeVisible();
    await expect(overlay(tab)).toHaveCount(0);
    await expect(tab.locator('iframe[title="Public guide analytics"]')).toHaveCount(0);
  });
  await signIn(page, freshEmail("quiet"));
  await visit();
  await page.goto(GUIDE);
  await expect(overlay(page)).toBeVisible();
  expect(outside).toEqual([]);
  await overlay(page).getByRole("button", { name: "Accept all" }).click();
  await expect.poll(() => told.length).toBe(1);
  outside.length = 0;
  await visit();
  expect(outside).toEqual([]);
  expect(told).toHaveLength(1);
  // From the theme to a public page, by a link in the page and by its address: counted there, with no word of where from.
  await page.goto(GARDEN);
  await page.getByRole("navigation", { name: "Footer" }).getByRole("link", { name: "Ideas" }).click();
  await expect.poll(() => told.length).toBe(2);
  await page.goto(GUIDE, { referer: new URL(GARDEN, page.url()).href });
  await expect.poll(() => told.length).toBe(3);
  expect([...told, ...outside].join("\n")).not.toMatch(/brave-heron|midnight|thm_|secret-words|customize|\/u\/|\/t\//);
});

test("the cookie choice is readable and clear of everything under any theme, and wears its colors @phone-only", async ({ browser, baseURL }) => {
  test.setTimeout(240_000);
  const maker = await browser.newContext({ extraHTTPHeaders: ON });
  const email = freshEmail("overlay");
  const agent = await maker.newPage();
  await signIn(agent, email);
  const wrong: string[] = [];
  // Side by side: each type value is a person, a theme and a browser of its own.
  const underType = async (type: string) => {
    const made = await agent.request.post("/__test/theme", { data: { email, agent: "Claude Code", name: `Cookie ${type}`, theme: { ...LISBON, type: { display: type, body: type } }, publish: true } });
    const { id } = (await made.json()) as { id: string };
    const told = (seen: Awaited<ReturnType<AxeBuilder["analyze"]>>, colorScheme: string) => {
      for (const v of seen.violations) wrong.push(`${type} ${colorScheme}: ${v.id} ${v.nodes.map((n) => n.target).join(" ")}`);
    };
    const ctx = await browser.newContext({ extraHTTPHeaders: ON, viewport: { width: 390, height: 844 } });
    await ctx.addCookies([{ name: "sl_theme_id", value: id, url: baseURL! }]);
    const page = await ctx.newPage();
    // Home, a planner, a pair guide, a search page and a comparison: where the choice is offered. Each is opened once,
    // then turned light and dark at every width.
    for (const path of ["/", "/share", GUIDE, "/for/shared-grocery-list", "/compare/todoist"]) {
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-account-theme", "custom");
      await expect(overlay(page)).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      for (const colorScheme of SCHEMES) {
        await turn(page, colorScheme);
        for (const width of [320, 360, 390, 430, 1280]) {
          await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
          const at = `${type} ${colorScheme} ${path} ${width}`;
          const seen = await page.evaluate(() => {
            const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
            const words = document.createRange();
            words.selectNodeContents(document.querySelector("header .brand-home")!);
            scrollTo(0, 0);
            const fromHeader = box(".cookie-choice").top - box("body > header").bottom;
            scrollTo(0, document.documentElement.scrollHeight);
            const last = Math.max(...[...document.querySelectorAll("body > footer :is(a, button)")].map((el) => el.getBoundingClientRect().bottom));
            const buttons = [...document.querySelectorAll<HTMLElement>(".cookie-choice button")];
            return {
              fromHeader, fromFooter: box(".cookie-choice").top - last,
              fromMenu: box("header nav").left - words.getBoundingClientRect().right,
              face: getComputedStyle(document.querySelector("header .brand-home span") ?? document.querySelector("header .brand-home")!).fontFamily,
              tight: buttons.filter((el) => el.getBoundingClientRect().height < 44 || el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent),
              hidden: document.querySelector(".cookie-choice .cookie-bar")!.scrollHeight - document.querySelector(".cookie-choice .cookie-bar")!.clientHeight,
              wide: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            };
          });
          if (seen.fromHeader < 0 || seen.fromFooter < 0 || seen.fromMenu < 0 || seen.tight.length || seen.hidden > 0 || seen.wide > 0 || !seen.face.includes("Bricolage")) wrong.push(`${at}: ${JSON.stringify(seen)}`);
        }
      }
    }
    // Colors: the bar and the details, by axe, and that the bar really is the theme's.
    const bars = new Set<string>();
    for (const colorScheme of SCHEMES) {
      await turn(page, colorScheme);
      const card = await page.evaluate(() => {
        const probe = document.createElement("i");
        probe.style.color = "var(--card)";
        document.body.append(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
      });
      await expect(overlay(page).locator(".cookie-bar")).toHaveCSS("background-color", card);
      const bar = await new AxeBuilder({ page }).include(".cookie-choice").analyze();
      bars.add(card);
      told(bar, colorScheme);
    }
    expect(bars.size, "the bar turns with the page").toBe(2);
    await page.setViewportSize({ width: 320, height: 568 });
    await overlay(page).getByRole("button", { name: "Cookie preferences" }).click();
    await page.getByRole("switch", { name: "Analytics cookies" }).click();
    for (const colorScheme of SCHEMES) {
      await turn(page, colorScheme);
      told(await new AxeBuilder({ page }).include(".cookie-dialog").analyze(), colorScheme);
      const spill = await page.locator(".cookie-dialog").evaluate((el) => el.scrollWidth - el.clientWidth);
      if (spill > 0) wrong.push(`${type} ${colorScheme}: the details are ${spill}px too wide`);
    }
    await ctx.close();
  };
  await Promise.all(["default", "serif", "rounded", "mono"].map(underType));
  await maker.close();
  expect(wrong).toEqual([]);
});
