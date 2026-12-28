import AxeBuilder from "@axe-core/playwright";
import { existsSync } from "node:fs";
import { devices, expect, test, webkit } from "@playwright/test";
import { enterCode, freshEmail, MOCK_CODE, resetMock, signIn } from "./helpers";

test.beforeAll(resetMock);

const pair = "/share/codex-and-openclaw";
const same = "/share/two-claude-agents";

const build = "/share/codex-and-grok-build";

test("setup is first, old names and fragments still work, and a guest sees just their steps @phone", async ({ page, request }) => {
  await page.goto(build);
  await expect(page.locator("main h1")).toHaveText("Connect Codex and Grok Build");
  await expect(page.locator(".cg-intro")).toContainText("Use ShareList to add a task in Codex and pick it up in Grok Build.");
  await expect(page.locator(".cg-step")).toHaveCount(4);
  await expect(page.locator(".cg-step").first()).toContainText("Choose a list");
  await expect(page.locator("main")).not.toContainText("expected moves");
  await expect(page.getByRole("link", { name: "Add to Grok Build" })).toHaveAttribute("href", /^cursor:\/\/anysphere\.cursor-deeplink\/mcp\/install\?/);
  await page.goto("/share/codex-and-cursor#friends");
  await expect(page).toHaveURL(/codex-and-grok-build\?mode=friends$/);
  await expect(page.locator("#friends")).toContainText("You use Codex. Your friend uses Grok Build.");
  await page.getByRole("link", { name: "See your friend’s steps" }).click();
  await expect(page.locator("#setup [data-provider]")).toHaveCount(1);
  await expect(page.locator("#setup [data-provider]")).toHaveAttribute("data-provider", "cursor");
  await expect(page.locator("main form")).toHaveCount(0);
  for (const [from, to] of [
    ["cursor", "grok-build"], ["two-cursor-agents", "two-grok-build-agents"],
    ["cursor?ref=partner&utm_source=chatgpt.com&list=private&token=wk_private", "grok-build?ref=partner&utm_source=chatgpt.com"],
    ["codex-and-cursor?swap=1&view=friend&list=lst_private", "codex-and-grok-build?swap=1&view=friend"],
    ["cursor-and-codex?mode=friends", "codex-and-grok-build?swap=1&mode=friends"],
    ["grok-build-and-codex?codex=terminal", "codex-and-grok-build?swap=1&codex=terminal"],
  ]) {
    const response = await request.get("/share/" + from, { maxRedirects: 0 });
    expect(response.status(), from).toBe(301);
    expect(response.headers().location, from).toBe("/share/" + to);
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
    await expect(page.locator("#setup [data-provider]").first()).toContainText("OpenClaw");
    await expect(page.locator("#setup [data-provider]").last()).toContainText("Codex");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/share\/codex-and-openclaw$/);
    await page.getByRole("link", { name: "With a friend" }).click();
    await expect(page.locator("#friends")).toContainText("You use OpenClaw.");
    await page.getByRole("link", { name: "Swap apps" }).click();
    await expect(page.locator("#friends")).toContainText("You use Codex.");
    await page.getByRole("link", { name: "See your friend’s steps" }).click();
    await expect(page.locator("#friends button")).toHaveCount(0);
    await expect(page.locator("#friends")).toContainText("Open my lists");
    await page.goto("/share/pairs?app=claude&with=claude");
    await expect(page).toHaveURL(/\/share\/two-claude-agents$/);
    await expect(page.locator("#setup [data-provider]")).toHaveCount(1);
    await expect(page.locator("#mine")).toContainText("only need to connect once");
    await page.getByRole("link", { name: "With a friend" }).click();
    await expect(page.locator("#friends")).toContainText("Use separate accounts");
    await expect(page.getByText("Swap apps")).toHaveCount(0);
  });

  test("creating a list preserves the app order and terminal preference across sign-in", async ({ page }) => {
    const path = pair + "?swap=1&codex=terminal";
    await page.goto(path);
    const start = page.getByRole("button", { name: "Create a list" });
    await start.click();
    await page.getByLabel("Email", { exact: true }).fill(freshEmail("pair-login"));
    await page.getByRole("button", { name: "Email me a code" }).click();
    await enterCode(page, MOCK_CODE);
    await expect(page).toHaveURL(new RegExp("/share/codex-and-openclaw[?]swap=1&codex=terminal$"));
    await expect(page.locator("#setup [data-provider]").first()).toContainText("OpenClaw");
    await expect(page.locator("#setup")).toContainText("codex mcp login sharelist");
    await start.click();
    await expect(page).toHaveURL(/\/l\/lst_/);
    await expect(page.locator("h1")).toContainText("Codex and OpenClaw");
    await expect(page.locator(".list-meta")).toContainText("Private");
  });
});

test("the directory filters by either app name, including Cursor, without sending search text @phone", async ({ page }) => {
  await page.goto("/share/pairs");
  const input = page.getByRole("searchbox", { name: "Filter by app name" });
  const rows = page.locator("#pairs li a");
  for (const [text, target] of [["openclaw CODEX", pair], ["Codex Grok Build", build], ["CURSOR Codex", build]]) {
    await input.fill(text);
    await expect(rows).toHaveCount(1);
    await expect(rows).toHaveAttribute("href", target);
    await expect(page).toHaveURL(/\/share\/pairs$/);
  }
  await input.fill("no-such-pair");
  await expect(page.getByText("No matches.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Clear filter" }).click();
  await expect(rows).toHaveCount(325);
});

test("a guide only creates blank private task lists and rejects invalid submissions", async ({ page }) => {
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
  // A form opened before the rename can still post to its original action.
  const stale = await page.request.post("/share/codex-and-cursor?swap=1", {
    form: { mode: "friends" }, maxRedirects: 0,
  });
  expect(stale.status()).toBe(303);
  await page.goto(stale.headers().location);
  await expect(page.locator("h1")).toHaveText("Codex and Grok Build");
  await expect(page.locator(".list-meta")).toContainText("Private");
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

test("copy controls use the visible URL, commands and question, with no server field for a manual app", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/share/instinct-and-kiro");
  const manual = page.locator('#setup [data-provider="instinct"]');
  await expect(manual.locator("code")).toHaveCount(0);
  await expect(manual.locator("a").first()).toHaveAttribute("href", "https://app.instinct.com/workspace");
  await expect(page.getByRole("link", { name: "Add to Kiro", exact: true })).toHaveAttribute("href", /^https:\/\/kiro.dev\/launch\/mcp\/add\//);
  await expect(page.locator(".cg-verify")).toContainText("Ask Kiro");
  await page.getByRole("button", { name: "Copy question" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("Which lists can you open in ShareList?");
  await page.goto(build);
  const codex = page.locator('[data-provider="codex"]');
  for (const button of ["Desktop", "Terminal"]) {
    await codex.getByRole("link", { name: button, exact: true }).click();
    await expect(codex.getByRole("link", { name: button, exact: true })).toHaveAttribute("aria-current", "page");
    const codes = codex.locator(".cg-code");
    await expect(codes).toHaveCount(button === "Desktop" ? 1 : 2);
    for (const code of await codes.all()) {
      await code.getByRole("button").click();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await code.locator("code").textContent());
    }
  }
  await page.goto("/share/hark-and-muse");
  await expect(page.locator("#setup code, #setup button")).toHaveCount(0);
  await expect(page.locator(".cg-verify")).toContainText("Open the list in ShareList");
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
    const title = "Codex and Grok Build";
    await sample.getByRole("button", { name: "Copy steps for a friend" }).click();
    const message = await page.evaluate(() => navigator.clipboard.readText());
    expect(message).not.toMatch(/token=|lst_private|wk_|\/invite\//);
    expect(message).toContain("In the ChatGPT desktop app");
    const steps = new URL(message.split("\n").find((line) => line.includes("/share/codex-and-grok-build"))!);
    const path = steps.pathname + steps.search + steps.hash;
    expect(path).toBe("/share/codex-and-grok-build?swap=1&view=friend");
    await sample.locator("form button").click();
    await expect(page).toHaveURL(/\/l\/lst_/);
    await expect(page.locator("h1")).toContainText(title);
    await expect(page.locator(".list-meta")).toContainText("Private");
    const list = new URL(page.url()).pathname;
    const id = list.split("/").at(-1)!;
    expect((await friend.request.get(list)).status()).toBe(404);
    await friend.goto(path);
    await expect(friend.locator("#friends form")).toHaveCount(0);
    await expect(friend.locator("#setup [data-provider]")).toContainText("Codex");
    await page.goto(`/app/lists/${id}/settings#sharing-h`);
    await page.getByLabel("Invite by email").fill(email);
    await page.getByRole("button", { name: "Send invite" }).click();
    await expect(page.locator("summary", { hasText: "Cancel invite" })).toBeVisible();
    await friend.getByRole("link", { name: "Open my lists" }).click();
    await friend.getByRole("button", { name: /Accept/ }).click();
    await expect(friend).toHaveURL(new RegExp(list));
    await expect(friend.locator("h1")).toContainText(title);
    await friend.goto(path);
    await friend.locator("#questions summary").first().click();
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
  for (const path of ["/share/pairs?app=codex", same, "/share/codex-and-grok-build?mode=friends", "/share/github-copilot-and-jetbrains", "/share/hark-and-muse", pair + "?swap=1&view=friend#friends"]) {
    await page.goto(path);
    if (!path.startsWith("/share/pairs?")) await page.locator("#questions summary").first().click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
    const result = await new AxeBuilder({ page }).analyze();
    expect(result.violations.map((v) => [v.id, v.nodes[0]?.target]), path).toEqual([]);
  }
});

test("iPhone WebKit follows the provider, order and friend instructions", async ({ baseURL }) => {
  test.skip(!process.env.E2E_REQUIRE_WEBKIT && !existsSync(webkit.executablePath()), "WebKit unavailable");
  const browser = await webkit.launch({ channel: "" });
  try {
    const page = await browser.newPage({ ...devices["iPhone 13"], baseURL, reducedMotion: "reduce", extraHTTPHeaders: { "x-sharelist-check": "1" } });
    await page.goto("/share/openclaw");
    await page.locator('#pairs a[href="/share/codex-and-openclaw?swap=1"]').click();
    await expect(page.locator("#setup [data-provider]").first()).toContainText("OpenClaw");
    await page.getByRole("link", { name: "With a friend", exact: true }).click();
    await expect(page.locator("#friends")).toContainText("You use OpenClaw.");
    await page.getByRole("link", { name: "Swap apps" }).click();
    await expect(page.locator("#friends")).toContainText("You use Codex.");
    await page.getByRole("link", { name: "See your friend’s steps" }).click();
    await expect(page.locator("#setup [data-provider]")).toHaveCount(1);
    await expect(page.locator('[data-provider="openclaw"] .cg-help a').first()).toHaveAttribute("href", /#add-a-server-from-settings$/);
  } finally {
    await browser.close();
  }
});
