import AxeBuilder from "@axe-core/playwright";
import { existsSync } from "node:fs";
import { devices, expect, test, webkit } from "@playwright/test";
import { enterCode, freshEmail, MOCK_CODE, resetMock, signIn } from "./helpers";

test.beforeAll(resetMock);

const pair = "/share/codex-and-openclaw";
const same = "/share/two-claude-agents";

test("the first button and example follow the intro, and guest links put the friend's steps first @phone", async ({ page }) => {
  for (const [path, mode] of [[pair, "mine"], [pair + "?swap=1", "mine"], [pair + "?view=friend", "friends"], ["/share/codex-and-cursor", "friends"]]) {
    await page.goto(path);
    const first = page.locator('[data-guide-event="guide_example"]').first();
    await expect(first).toHaveAttribute("data-guide-mode", mode);
    await expect(first).toHaveAttribute("href", path + "#" + mode);
    await expect(page.locator("#mine, #friends").first()).toHaveAttribute("id", mode);
  }
});

test.describe("pair pages work without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the sitemap, directory, app guide and canonical destinations agree", async ({ request, page }) => {
    await page.goto("/share");
    await page.getByRole("link", { name: "Browse agent pairs" }).click();
    await expect(page).toHaveURL(/\/share\/pairs$/);
    const xml = await (await request.get("/sitemap.xml")).text();
    const listed = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url))
      .filter(({ pathname }) => /^\/share\/(?:two-[a-z-]+-agents|[a-z-]+-and-[a-z-]+)$/.test(pathname));
    expect(listed).toHaveLength(325);
    expect(listed.some((u) => u.search || u.hash)).toBe(false);
    const links = await page.locator("#pairs li a").evaluateAll((els) => els.map((a) => a.getAttribute("href")!));
    expect(new Set(links).size).toBe(325);
    expect(links.sort()).toEqual(listed.map((u) => u.pathname).sort());
    expect(links).toContain(same);
    await page.goto("/share/codex");
    const related = page.locator("#pairs li a");
    await expect(related).toHaveCount(25);
    await page.locator(`#pairs a[href="${pair}"]`).click();
    await expect(page.locator("main h1")).toContainText("Codex and OpenClaw");
    const reverse = await request.get("/share/openclaw-and-codex?email=fake&list=lst_private", { maxRedirects: 0 });
    expect(reverse.status()).toBe(301);
    expect(reverse.headers().location).toBe(pair + "?swap=1");
    for (const slug of ["other-and-claude", "codex-and-missing", "muse-and-hark-and-claude", "two-constructor-agents"]) {
      expect((await request.get("/share/" + slug)).status()).toBe(404);
    }
  });

  test("the first choice owns the list, including a reverse or same-app selection @phone", async ({ page }) => {
    await page.goto("/share/pairs");
    await page.selectOption('[name="app"]', "openclaw");
    await page.getByRole("button", { name: "Find sharing guides" }).click();
    await expect(page.locator("#pairs li a")).toHaveCount(25);
    await expect(page.locator('#pairs a[href="/share/codex-and-openclaw?swap=1"]')).toHaveCount(1);
    await page.selectOption('[name="with"]', "codex");
    await page.getByRole("button", { name: "Find sharing guides" }).click();
    await expect(page).toHaveURL(/\/share\/codex-and-openclaw\?swap=1$/);
    await expect(page.locator("#friends li").first()).toContainText("OpenClaw");
    await expect(page.locator("#mine li").last()).toContainText("Codex");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/share\/codex-and-openclaw$/);
    await page.getByRole("link", { name: "Swap apps" }).click();
    await expect(page.locator("#friends li").first()).toContainText("Codex");
    await page.getByRole("link", { name: "Link to your friend’s steps" }).click();
    await expect(page.locator("#friends button")).toHaveCount(0);
    await expect(page.locator("#friends")).toContainText("Open my lists");
    await page.goto("/share/pairs?app=claude&with=claude");
    await expect(page).toHaveURL(/\/share\/two-claude-agents$/);
    await expect(page.locator("#setup article")).toHaveCount(1);
    await expect(page.locator("#friends li")).toHaveCount(2);
    await expect(page.locator("#mine li")).toHaveCount(2);
    await expect(page.locator("main")).toContainText("Friends use separate accounts");
    await expect(page.getByText("Swap apps")).toHaveCount(0);
  });

  test("starting a personal example preserves the chosen role order across sign-in", async ({ page }) => {
    await page.goto(pair + "?swap=1#mine");
    const sample = page.locator("#mine");
    const title = (await sample.locator("h2").innerText()).trim();
    await sample.locator("form button").click();
    await page.getByLabel("Email", { exact: true }).fill(freshEmail("pair-login"));
    await page.getByRole("button", { name: "Email me a code" }).click();
    await enterCode(page, MOCK_CODE);
    await expect(page).toHaveURL(/\/share\/codex-and-openclaw\?swap=1#mine$/);
    await expect(sample.locator("li").first()).toContainText("OpenClaw");
    await sample.locator("form button").click();
    await expect(page).toHaveURL(/\/l\/lst_/);
    await expect(page.locator("h1")).toContainText(title);
    await expect(page.locator(".list-meta")).toContainText("Private");
  });
});

test("the directory filters on either list title without putting search text in the URL @phone", async ({ page }) => {
  await page.goto(pair);
  const titles = await page.locator("#mine h2, #friends h2").allTextContents();
  expect(titles).toHaveLength(2);
  await page.goto("/share/pairs");
  const input = page.getByRole("searchbox", { name: "Filter by app or list title" });
  const rows = page.locator("#pairs li a");
  for (const text of [...titles, "openclaw CODEX"]) {
    await input.fill(text);
    await expect(rows).toHaveCount(1);
    await expect(rows).toHaveAttribute("href", pair);
    await expect(page).toHaveURL(/\/share\/pairs$/);
  }
  await input.fill("no-such-pair");
  await expect(page.getByText("No matches.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Clear filter" }).click();
  await expect(rows).toHaveCount(325);
});

test("a guide only starts public examples and rejects invalid submissions", async ({ page }) => {
  await signIn(page, freshEmail("pair-form"));
  for (const mode of ["email@sample.com", "", "toString", "tasks", "constructor"]) {
    expect((await page.request.post(pair, { form: { mode } })).status()).toBe(400);
  }
  // React Router rejects a foreign origin before the action (400) or the app's guard rejects it (403).
  const foreign = await page.request.post(pair, { form: { mode: "mine" }, headers: { origin: "https://other.example" }, maxRedirects: 0 });
  expect([400, 403]).toContain(foreign.status());
  expect(foreign.headers().location).toBeUndefined();
  const visitor = await page.request.post(pair + "?view=friend", { form: { mode: "friends" }, maxRedirects: 0 });
  expect(visitor.headers().location).toBe("/app");
  const result = await page.request.post(pair, {
    form: { mode: "friends", visibility: "public", title: "Forged title", details: "Forged details", email: "someone@example.com" },
    maxRedirects: 0,
  });
  expect(result.status()).toBe(303);
  await page.goto(result.headers().location);
  await expect(page.locator(".list-meta")).toContainText("Private");
  await expect(page.locator("main")).not.toContainText("Forged");
  await expect(page.locator(".text-entry")).toHaveCount(0);
});

test("a copied prompt includes the specific job, and a manual app only gets the public question", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/share/instinct-and-kiro");
  const reading = page.locator("#mine li");
  for (const [i, label] of ["Copy question", "Copy prompt"].entries()) {
    const row = reading.nth(i);
    await row.locator("details summary").click();
    const shown = await row.locator("blockquote").innerText();
    await row.getByRole("button", { name: new RegExp(label) }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(shown);
    expect(shown.includes("In ShareList, open")).toBe(i === 1);
  }
  const manual = page.locator('#setup [data-provider="instinct"]');
  await expect(manual.locator("code")).toHaveCount(0);
  await expect(manual.locator(".app-links a").first()).toHaveAttribute("href", "https://app.instinct.com/workspace");
  await expect(page.locator('#setup [data-provider="kiro"]').getByRole("link", { name: "Add to Kiro", exact: true })).toHaveAttribute("href", /^https:\/\/kiro.dev\/launch\/mcp\/add\//);
});

test("instructions and private access stay separate for the friend receiving the link", async ({ context, browser, baseURL, page }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const other = await browser.newContext({ baseURL, extraHTTPHeaders: { "x-sharelist-check": "1" } });
  try {
    const friend = await other.newPage();
    const email = freshEmail("pair-friend");
    await signIn(page, freshEmail("pair-owner"));
    await signIn(friend, email);
    await page.goto("/share/codex-and-cursor?swap=1&token=x&list=lst_private#friends");
    const sample = page.locator("#friends");
    const title = (await sample.locator("h2").innerText()).trim();
    await sample.getByRole("button", { name: "Copy steps for a friend" }).click();
    const steps = new URL(await page.evaluate(() => navigator.clipboard.readText()));
    const path = steps.pathname + steps.search + steps.hash;
    expect(path).toBe("/share/codex-and-cursor?swap=1&view=friend#friends");
    await sample.locator("form button").click();
    await expect(page).toHaveURL(/\/l\/lst_/);
    await expect(page.locator("h1")).toContainText(title);
    await expect(page.locator(".list-meta")).toContainText("Private");
    const list = new URL(page.url()).pathname;
    const id = list.split("/").at(-1)!;
    expect((await friend.request.get(list)).status()).toBe(404);
    await friend.goto(path);
    await expect(friend.locator("#friends form")).toHaveCount(0);
    await expect(friend.locator("#friends li").last()).toContainText("Codex");
    await page.goto(`/app/lists/${id}/settings#sharing-h`);
    await page.getByLabel("Invite by email").fill(email);
    await page.getByRole("button", { name: "Send invite" }).click();
    await expect(page.locator("summary", { hasText: "Cancel invite" })).toBeVisible();
    await friend.getByRole("link", { name: "Open my lists" }).click();
    await friend.getByRole("button", { name: /Accept/ }).click();
    await expect(friend).toHaveURL(new RegExp(list));
    await expect(friend.locator("h1")).toContainText(title);
    await friend.goto(path);
    await friend.getByRole("link", { name: "ShareList setup for Codex" }).click();
    const lists = friend.getByRole("combobox", { name: "Your list" });
    await expect(lists).toHaveValue(id);
    await expect(lists.locator("option:checked")).toContainText(title + " (shared)");
  } finally {
    await other.close();
  }
});

test("manual, same-app, reversed and friend guides fit and pass accessibility checks @phone", async ({ page }, info) => {
  test.setTimeout(180000);
  const mobile = info.project.name === "phone";
  await page.setViewportSize(mobile ? { width: 320, height: 780 } : { width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: mobile ? "dark" : "light", reducedMotion: "reduce" });
  for (const path of ["/share/pairs?app=codex", same, "/share/github-copilot-and-jetbrains", "/share/hark-and-muse", pair + "?swap=1&view=friend#friends"]) {
    await page.goto(path);
    const prompt = page.locator("#friends li details").first();
    if (await prompt.count()) await prompt.locator("summary").click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
    const result = await new AxeBuilder({ page }).analyze();
    expect(result.violations.map((v) => [v.id, v.nodes[0]?.target]), path).toEqual([]);
  }
});

test("iPhone WebKit follows the provider, order and setup anchors", async ({ baseURL }) => {
  test.skip(!process.env.E2E_REQUIRE_WEBKIT && !existsSync(webkit.executablePath()), "WebKit unavailable");
  const browser = await webkit.launch({ channel: "" });
  try {
    const page = await browser.newPage({ ...devices["iPhone 13"], baseURL, reducedMotion: "reduce", extraHTTPHeaders: { "x-sharelist-check": "1" } });
    await page.goto("/share/openclaw");
    await page.locator('#pairs a[href="/share/codex-and-openclaw?swap=1"]').click();
    await expect(page.locator("#mine li").first()).toContainText("OpenClaw");
    await page.getByRole("link", { name: "On my own", exact: true }).click();
    await expect(page.locator("#mine-title")).toBeInViewport();
    await page.getByRole("link", { name: "Reverse app order" }).click();
    await expect(page.locator("#mine li").first()).toContainText("Codex");
    await page.getByRole("link", { name: "Setup steps", exact: true }).click();
    await expect(page.locator("#setup-h")).toBeInViewport();
    await expect(page.locator('[data-provider="openclaw"] .app-links a').first()).toHaveAttribute("href", /#add-a-server-from-settings$/);
  } finally {
    await browser.close();
  }
});
