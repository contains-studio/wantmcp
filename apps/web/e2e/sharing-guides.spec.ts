import AxeBuilder from "@axe-core/playwright";
import { devices, expect, test, webkit, type Page } from "@playwright/test";
import { existsSync } from "node:fs";
import { freshEmail, resetMock, signIn } from "./helpers";

test.beforeAll(resetMock);

test.describe("public sharing guides with JavaScript off", () => {
  test.use({ javaScriptEnabled: false });

  test("the directory, sitemap, FAQ, headings and official links agree for every app", async ({ page, request }) => {
    test.setTimeout(150_000);
    const xml = await (await request.get("/sitemap.xml")).text();
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname);
    const response = await page.goto("/share");
    expect(response?.status()).toBe(200);
    const apps = await page.locator('#apps ul a[href^="/share/"]').evaluateAll((links) => links.map((a) => ({
      path: a.getAttribute("href")!, name: a.querySelector("strong")!.textContent!,
    })));
    const paths = apps.map((a) => a.path);
    expect(new Set(paths).size).toBe(25);
    await expect(page.locator('#apps ul a[target="_blank"]')).toHaveCount(25);
    const sharingUrls = urls.filter((url) => /^\/share(?:$|\/)/.test(url));
    expect(sharingUrls.slice(0, 27)).toEqual(["/share", ...paths, "/share/pairs"]);
    expect(new Set(sharingUrls).size).toBe(27 + 325);
    expect(xml).not.toContain("/share?");
    const agents = await (await request.get("/llms.txt")).text();
    expect(agents).toContain("/share#apps");
    expect(agents).toContain("/share/pairs");
    expect(agents).toContain("A member’s agent cannot");
    expect(agents).not.toContain("Both need your own account key");
    const directory = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((text) => JSON.parse(text)).find((item) => item["@type"] === "CollectionPage");
    expect(directory.mainEntity.itemListElement.map((item: { url: string }) => new URL(item.url).pathname)).toEqual(paths);
    const direct: Record<string, string> = {
      claude: "https://claude.ai/customize/connectors",
      grok: "https://grok.com/connectors",
      chatgpt: "https://chatgpt.com/plugins",
      mistral: "https://chat.mistral.ai/connections",
      perplexity: "https://www.perplexity.ai/plugins",
      instinct: "https://app.instinct.com/workspace",
      "copilot-studio": "https://copilotstudio.microsoft.com/",
    };
    for (const { path, name } of apps) {
      const id = path.split("/").at(-1)!;
      const res = await page.goto(path);
      expect(res?.status(), id).toBe(200);
      expect(res?.headers()["x-robots-tag"] ?? "", id).not.toMatch(/noindex/);
      const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
      expect(new URL(canonical!).pathname).toBe("/share/" + id);
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", canonical!);
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", new RegExp("/og/share/" + id + "\\.png"));
      await expect(page.locator("main h1")).toHaveCount(1);
      const ld = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((text) => JSON.parse(text));
      const faq = ld.find((item) => item["@type"] === "FAQPage");
      const crumbs = ld.find((item) => item["@type"] === "BreadcrumbList");
      expect(crumbs.itemListElement.at(-1)).toMatchObject({ name: (await page.locator("h1").textContent())!.trim(), item: canonical });
      expect(faq.mainEntity.map((q: { name: string; acceptedAnswer: { text: string } }) => [q.name, q.acceptedAnswer.text])).toEqual(
        await page.locator("#questions > div").evaluateAll((nodes) => nodes.map((n) => [n.querySelector("h2")!.textContent, n.querySelector("p")!.textContent])),
      );
      const setup = page.locator("#connection");
      await expect(setup.getByRole("heading")).toHaveText(name);
      const hrefs = await setup.locator(".app-links a").evaluateAll((nodes) => nodes.map((n) => n.getAttribute("href")!));
      expect(hrefs.length, id).toBeGreaterThan(0);
      for (const href of hrefs) expect(href).toMatch(/^https:\/\//);
      if (direct[id]) expect(hrefs[0]).toBe(direct[id]);
      if (["muse", "hark", "instinct", "jetbrains"].includes(id)) {
        await expect(setup).toContainText("Manual entry");
        await expect(setup.locator("code")).toHaveCount(0);
      }
      await expect(page.getByRole("button", { name: "Copy setup link" })).toHaveCount(0);
    }
    for (const bad of ["not-an-app", "msgblast", "constructor", "toString", "none", "other"]) {
      expect((await request.get("/share/" + bad)).status()).toBe(404);
    }
  });

  test("a real form builds a three-person plan and provider anchors without scripts @phone", async ({ page }) => {
    await page.goto("/share");
    await page.selectOption('[name="you"]', "openclaw");
    await page.selectOption('[name="with"]', "gemini");
    await page.selectOption('[name="third"]', "none");
    await page.selectOption('[name="list"]', "trip");
    await page.getByRole("button", { name: "Show sharing steps" }).click();
    await expect(page).toHaveURL(/&list=trip#plan$/);
    await expect(page.locator("#plan-title")).toBeInViewport();
    await expect(page.locator("article h3")).toHaveText(["OpenClaw", "Gemini CLI", "Use a browser"]);
    const owner = page.locator("article").first();
    await expect(owner.locator("a").first()).toHaveAttribute("href", "https://docs.openclaw.ai/tools/mcp#add-a-server-from-settings");
    await owner.locator("summary").click();
    await expect(owner.getByRole("link", { name: /Separate accounts/ })).toHaveAttribute("href", /#separate-accounts-for-each-person$/);
    await expect(page.getByRole("link", { name: "Link to these steps" })).toHaveAttribute("href", /third=none&view=friend#plan$/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/share$/);
  });
});

test("friends, one account and same-app examples retain distinct roles, with a clean setup URL", async ({ context, page }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/share?you=codex&with=codex&list=seats&key=wk_private&ref=landing#plan");
  await expect(page.locator("article").last()).toContainText("Connect separately");
  await page.getByRole("button", { name: "Copy setup link" }).click();
  const setup = new URL(await page.evaluate(() => navigator.clipboard.readText()));
  expect(setup.pathname + setup.search + setup.hash).toBe("/share?mode=friends&you=codex&with=codex&list=seats&view=friend#plan");
  await page.goto(setup.pathname + setup.search + setup.hash);
  await expect(page.getByRole("link", { name: "Open my lists" })).toHaveAttribute("href", "/app");
  await expect(page.getByRole("button", { name: "Start with this list" })).toHaveCount(0);
  await expect(page.locator("#plan")).toContainText("Apps that can see all your lists may see this one as soon as you join");
  await page.getByRole("link", { name: "I’m the owner" }).click();
  await expect(page.getByRole("button", { name: "Start with this list" })).toBeVisible();
  const owner = page.locator("article").first();
  await owner.getByRole("button", { name: /Copy prompt for list owner/ }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await owner.locator("blockquote").innerText());
  await page.getByRole("link", { name: "Change apps" }).click();
  await expect(page.locator("#picker")).toBeInViewport();
  await page.getByText("My apps only", { exact: true }).click();
  await page.getByLabel("My second app").selectOption("claude-code");
  await page.getByLabel("My third app").selectOption("wabi");
  await page.getByRole("button", { name: "Show sharing steps" }).click();
  await expect(page.locator("#plan")).toContainText("Keep one account");
  await expect(page.locator("article h3")).toHaveText(["Codex", "Claude Code", "Wabi"]);
  await expect(page.locator("article").last().getByRole("button", { name: /prompt/ })).toHaveCount(0);
  await expect(page.locator("#plan")).not.toContainText("Send invite");
  await page.getByRole("link", { name: "Same app", exact: true }).click();
  await expect(page.locator("article h3")).toHaveText(["Claude", "Claude"]);
  await page.getByRole("link", { name: "Preview example" }).click();
  await expect(page.locator(".sample-frame")).toContainText("Maya’s Claude");
  await expect(page.locator(".sample-frame")).toContainText("Leo’s Claude");
  await expect(page.getByRole("link", { name: /Open Claude Connectors/ })).toHaveAttribute("href", "https://claude.ai/customize/connectors");
});

test("starting a plan creates only the chosen private list and its open items", async ({ page }) => {
  await signIn(page, freshEmail("share-guide"));
  await page.goto("/share?you=cursor&with=gemini&list=classes#plan");
  await page.getByRole("button", { name: "Start with this list" }).click();
  await expect(page).toHaveURL(/\/l\/lst_/);
  await expect(page.locator("h1")).toContainText("Free classes filter");
  await expect(page.locator(".list-meta")).toContainText("Private");
  await expect(page.locator(".item-section")).toHaveCount(4);
  await expect(page.locator(".text-entry")).toHaveCount(0);
});

async function testPhoneNavigation(page: Page) {
  await page.goto("/share");
  await page.getByRole("link", { name: "Group trip", exact: true }).click();
  await expect(page.locator("#plan-title")).toBeInViewport();
  await expect(page.locator("article")).toHaveCount(3);
  await page.getByRole("link", { name: "Change apps" }).click();
  await expect(page.locator("#picker")).toBeInViewport();
  await expect(page.locator('[name="third"]')).toHaveValue("codex");
  await page.selectOption('[name="with"]', "kiro");
  await page.getByRole("button", { name: "Show sharing steps" }).click();
  await expect(page.locator("#plan-title")).toBeInViewport();
  const friend = page.locator("article").nth(1);
  await friend.locator("summary").click();
  await expect(friend.getByRole("link", { name: "Add to Kiro", exact: true })).toHaveAttribute("href", /^https:\/\/kiro.dev\/launch\/mcp\/add\//);
  await friend.getByRole("link", { name: "Kiro guide" }).click();
  await expect(page.locator("h1")).toContainText("Kiro");
  await page.locator("#connection").getByRole("link", { name: "ShareList setup for Kiro" }).click();
  await expect(page.locator("#steps-h")).toBeInViewport();
  await expect(page.locator("#steps-h")).toHaveText("Kiro");
  await expect(page.locator("#steps a", { hasText: "Add to Kiro" })).toHaveAttribute("href", /^https:\/\/kiro.dev\/launch\/mcp\/add\//);
  await page.getByRole("navigation", { name: "Pick your app" }).getByRole("link", { name: "Perplexity" }).click();
  await expect(page.locator("#steps-h")).toHaveText("Perplexity");
  await expect(page.locator("#steps .app-links a").first()).toHaveAttribute("href", "https://www.perplexity.ai/plugins");
}

test("picker, sharing plan and precise server anchors in iPhone WebKit", async ({ baseURL }) => {
  test.skip(!process.env.E2E_REQUIRE_WEBKIT && !existsSync(webkit.executablePath()), "WebKit unavailable");
  const browser = await webkit.launch({ channel: "" });
  try {
    await testPhoneNavigation(await browser.newPage({
      ...devices["iPhone 13"], baseURL, reducedMotion: "reduce", extraHTTPHeaders: { "x-sharelist-check": "1" },
    }));
  } finally {
    await browser.close();
  }
});

test("landing, manual, group and provider setup screens stay accessible @phone", async ({ page }) => {
  const phone = test.info().project.name === "phone";
  await page.setViewportSize(phone ? { width: 360, height: 800 } : { width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: phone ? "dark" : "light", reducedMotion: "reduce" });
  for (const path of ["/share", "/share/instinct", "/share/claude", "/share?you=github-copilot&with=jetbrains&third=wabi&list=trip", "/connect?app=openclaw#steps", "/connect?app=perplexity#steps"]) {
    await page.goto(path);
    if (path.startsWith("/share") && path !== "/share/instinct") await page.locator("article summary").first().click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
    const result = await new AxeBuilder({ page }).analyze();
    expect(result.violations.map((v) => [v.id, v.nodes[0]?.target]), path).toEqual([]);
  }
});

test("a friend opens the setup guide, joins by invitation and finds the owner’s list in their own Codex setup", async ({ browser, context, page, baseURL }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await signIn(page, freshEmail("guide-owner"));
  const other = await browser.newContext({ baseURL, extraHTTPHeaders: { "x-sharelist-check": "1" } });
  try {
    const friend = await other.newPage();
    const email = freshEmail("guide-friend");
    await signIn(friend, email);
    await page.goto("/share?you=claude&with=codex&list=brunch#plan");
    await page.getByRole("button", { name: "Copy setup link" }).click();
    const setup = new URL(await page.evaluate(() => navigator.clipboard.readText()));
    await page.getByRole("button", { name: "Start with this list" }).click();
    await expect(page).toHaveURL(/\/l\/lst_/);
    const id = new URL(page.url()).pathname.split("/").at(-1)!;
    await friend.goto(setup.pathname + setup.search + setup.hash);
    await expect(friend.getByRole("link", { name: "Open my lists" })).toBeVisible();
    await expect(friend.getByRole("button", { name: "Start with this list" })).toHaveCount(0);
    const privateList = await friend.request.get("/l/" + id);
    expect(privateList.status()).toBe(404);
    await page.goto(`/app/lists/${id}/settings#sharing-h`);
    await page.getByLabel("Invite by email").fill(email);
    await page.getByRole("button", { name: "Send invite" }).click();
    await expect(page.locator("summary", { hasText: "Cancel invite" })).toBeVisible();
    await friend.getByRole("link", { name: "Open my lists" }).click();
    await friend.getByRole("button", { name: /Accept/ }).click();
    await expect(friend).toHaveURL(new RegExp("/l/" + id));
    await expect(friend.locator("h1")).toContainText("Brunch for six");
    await friend.goto(setup.pathname + setup.search + setup.hash);
    const card = friend.locator("article").nth(1);
    await card.locator("summary").click();
    await card.getByRole("link", { name: "ShareList setup for Codex" }).click();
    const list = friend.getByRole("combobox", { name: "Your list" });
    await expect(list).toHaveValue(id);
    await expect(list.locator("option:checked")).toContainText("Brunch for six (shared)");
    await expect(friend.locator('[aria-label="Prompt for your agent"]')).toContainText("/l/" + id);
  } finally {
    await other.close();
  }
});
