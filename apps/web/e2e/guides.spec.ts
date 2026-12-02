import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { resetMock } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

/**
 * The five guides: pages that answer a question people search for, name other products and say when each is the better
 * choice. The sources are written out here, apart from app/lib/sources.ts, so a link that goes missing fails a test.
 */
const CLAUDE_CONNECTORS = "https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp";
const TODOIST = {
  ai: "https://www.todoist.com/ai-tools",
  mcp: "https://www.todoist.com/help/articles/connect-todoist-to-an-ai-assistant-xMSzFfHng",
  pricing: "https://www.todoist.com/pricing",
  apps: "https://www.todoist.com/downloads",
  recurring: "https://www.todoist.com/help/articles/introduction-to-recurring-dates-YUYVJJAV",
  reminders: "https://www.todoist.com/help/articles/introduction-to-reminders-9PezfU",
  subtasks: "https://www.todoist.com/help/articles/introduction-to-sub-tasks-kMamDo",
};
const LINEAR_MCP = "https://linear.app/docs/mcp";
const JIRA_MCP = "https://support.atlassian.com/atlassian-rovo-mcp-server/docs/getting-started-with-the-atlassian-remote-mcp-server/";
const HONEY = "https://help.joinhoney.com/article/79-what-is-droplist";
const AMAZON = "https://www.aboutamazon.com/news/retail/alexa-for-shopping-ai-assistant";

const PAGES = [
  {
    path: "/for/to-do-list-for-claude",
    h1: "A to-do list Claude works through",
    title: "A to-do list for Claude: connector and skill · The Want MCP",
    action: ["Connect Claude", "/connect?app=claude"],
    sample: "A sample task list",
    other: "Use Todoist when",
    sources: [CLAUDE_CONNECTORS, "https://support.claude.com/en/articles/12512180-using-skills-in-claude", TODOIST.ai, TODOIST.reminders, TODOIST.recurring, TODOIST.subtasks],
  },
  {
    path: "/for/task-board-for-ai-agents",
    h1: "A task board for your AI agents",
    title: "A task board for AI agents: kanban over MCP · The Want MCP",
    action: ["Start a list", "/login?next=/app/new"],
    sample: "A sample task list",
    other: "Use something else when",
    sources: ["https://code.claude.com/docs/en/agent-teams", "https://github.com/gastownhall/beads", LINEAR_MCP, JIRA_MCP],
  },
  {
    path: "/for/track-prices-with-chatgpt-or-claude",
    h1: "Can ChatGPT or Claude track prices?",
    title: "Can ChatGPT or Claude track prices? · The Want MCP",
    action: ["Start a list", "/login?next=/app/new"],
    sample: "A sample shopping list",
    other: "Use a price watcher when",
    sources: [
      CLAUDE_CONNECTORS,
      "https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt",
      "https://help.openai.com/en/articles/10291617-scheduled-tasks-in-chatgpt",
      "https://support.claude.com/en/articles/13854387-schedule-recurring-tasks-in-cowork",
      HONEY,
      "https://www.joinhoney.com/features/droplist",
      AMAZON,
      "https://support.google.com/googlepay/answer/16421147?hl=en",
    ],
  },
  {
    path: "/compare",
    h1: "Which list for which job?",
    title: "The Want MCP vs to-do apps and project tools",
    action: ["Start a list", "/login?next=/app/new"],
    sample: "A sample task list",
    other: "Use a to-do app when",
    sources: [
      TODOIST.apps,
      TODOIST.reminders,
      TODOIST.mcp,
      "https://help.ticktick.com/articles/7438129581631995904",
      "https://www.any.do/developers",
      "https://linear.app/docs/use-cycles",
      LINEAR_MCP,
      JIRA_MCP,
      "https://developers.asana.com/docs/using-asanas-mcp-server",
      "https://developers.notion.com/docs/mcp",
      "https://support.atlassian.com/trello/docs/connect-trello-to-ai-assistants-with-trello-mcp/",
      HONEY,
      AMAZON,
    ],
  },
  {
    path: "/compare/todoist",
    h1: "Todoist or The Want MCP?",
    title: "The Want MCP vs Todoist: when to use which",
    action: ["Start a list", "/login?next=/app/new"],
    sample: "A sample task list",
    other: "Use Todoist when",
    sources: [TODOIST.recurring, TODOIST.subtasks, TODOIST.apps, TODOIST.reminders, TODOIST.mcp, TODOIST.ai, TODOIST.pricing],
  },
] as const;

for (const p of PAGES) {
  test(`${p.path}: one headline, a title and description of the right length, in the sitemap`, async ({ page, request }) => {
    const res = await page.goto(p.path);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1, name: p.h1, exact: true })).toBeVisible();
    await expect(page).toHaveTitle(p.title);
    expect(p.title.length).toBeLessThanOrEqual(60);
    const description = await page.locator('meta[name="description"]').getAttribute("content");
    expect(description!.length).toBeGreaterThanOrEqual(110);
    expect(description!.length).toBeLessThanOrEqual(155);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${p.path}$`));
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/og\/for\/[a-z-]+\.png/);
    expect(await (await request.get("/sitemap.xml")).text()).toContain(`${p.path}</loc>`);
    // Structured data: only questions the page itself asks, each with the page's own answer.
    const faq = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
    expect(faq["@type"]).toBe("FAQPage");
    for (const q of faq.mainEntity as Array<{ name: string; acceptedAnswer: { text: string } }>) {
      await expect(page.getByRole("heading", { level: 2, name: q.name, exact: true })).toBeVisible();
      expect(q.acceptedAnswer.text.length).toBeGreaterThan(20);
      expect(q.acceptedAnswer.text).not.toMatch(/\]\(|https?:/);
    }
  });

  test(`${p.path}: one action on the first screen, the sample as the picture, the next step last`, async ({ page }) => {
    await page.goto(p.path);
    const main = page.getByRole("main");
    const action = main.locator("header").getByRole("link", { name: p.action[0], exact: true });
    await expect(action).toHaveAttribute("href", p.action[1]);
    await expect(action).toHaveClass(/btn-want/);
    await expect(main.locator("header a.btn")).toHaveCount(1);
    // The sample is one real list, read-only, and says it is a sample. It has no button of its own.
    await expect(page.getByRole("heading", { level: 2, name: p.sample, exact: true })).toBeAttached();
    await expect(page.locator(".sample-frame .themed")).toHaveCount(1);
    await expect(page.locator(".themed .list-meta")).toHaveText("Sample");
    await expect(page.getByRole("button", { name: "Start with this list" })).toHaveCount(0);
    await expect(page.locator(".themed .menu-trigger")).toHaveCount(0);
    // The other two kinds are real links under the picture.
    const kinds = page.getByRole("navigation", { name: "Sample lists" });
    await expect(kinds.getByRole("link")).toHaveCount(3);
    await expect(kinds.locator('[aria-current="page"]')).toHaveCount(1);
    const another = p.sample === "A sample shopping list" ? (["Research", "A sample research list"] as const) : (["Shopping", "A sample shopping list"] as const);
    await kinds.getByRole("link", { name: another[0] }).click();
    await expect(page.getByRole("heading", { level: 2, name: another[1], exact: true })).toBeAttached();
    await expect(page.locator(".sample-frame .themed")).toHaveCount(1);
    // It says when the other tool is the better choice.
    await expect(page.getByRole("heading", { level: 2, name: p.other, exact: true })).toBeVisible();
    // The page ends on the next step: an instruction and the site's two buttons, one of them primary.
    const next = page.locator("section[aria-labelledby=next-h]");
    await expect(next.locator("a.btn")).toHaveCount(2);
    await expect(next.locator("a.btn-want")).toHaveCount(1);
    // The other four guides are one tap away.
    const related = page.getByRole("navigation", { name: "Related" });
    for (const other of PAGES.filter((o) => o.path !== p.path)) await expect(related.locator(`a[href="${other.path}"]`)).toHaveCount(1);
  });

  test(`${p.path}: every fact about another product links to its source, with the day it was checked`, async ({ page }) => {
    await page.goto(p.path);
    const main = page.getByRole("main");
    for (const url of p.sources) {
      const link = main.locator(`a[href="${url}"]`).first();
      await expect(link, url).toBeVisible();
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", /noopener/);
    }
    // Nothing links out that is not a listed source (the sample's own links are example pages).
    const out = await main.locator('a[href^="http"]').evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")!))].filter((h) => !/^https:\/\/example\.(com|org)\//.test(h)));
    expect(out.sort()).toEqual([...new Set(p.sources)].sort());
    await expect(main.getByText("Facts about other products link to their own pages, checked 28 Nov 2026. The Want MCP isn't affiliated with them.")).toBeVisible();
  });

  test(`${p.path}: fits a 390 wide phone, with 44px targets @phone-only`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(p.path);
    const size = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
    expect(size.scroll, "the page scrolls sideways").toBeLessThanOrEqual(size.client);
    // The first screen: the headline, its lines and the one action, before any scrolling.
    const action = page.getByRole("main").locator("header a.btn");
    const box = (await action.boundingBox())!;
    expect(box.y + box.height).toBeLessThan(844);
    // Buttons and the sample switch are 44px to touch; small links carry a 44px tap box; links in a sentence are a line tall.
    const short = await page.getByRole("main").evaluate((main) => {
      const bad: string[] = [];
      for (const a of main.querySelectorAll<HTMLElement>("a.btn, .view-tab")) if (a.getBoundingClientRect().height < 44) bad.push(`${a.textContent}: ${a.getBoundingClientRect().height}`);
      for (const a of main.querySelectorAll<HTMLElement>("a.tap-44")) if (parseFloat(getComputedStyle(a, "::after").height) < 44) bad.push(`${a.textContent}: tap box`);
      for (const a of main.querySelectorAll<HTMLElement>("section[aria-labelledby^=q] a")) if (a.getClientRects()[0].height < 24) bad.push(`${a.textContent}: ${a.getClientRects()[0].height}`);
      return bad;
    });
    expect(short).toEqual([]);
    // No paragraph of ours runs past four lines on a phone.
    const long = await page.getByRole("main").evaluate((main) =>
      [...main.querySelectorAll<HTMLElement>("header p, section[aria-labelledby^=q] p, section[aria-labelledby^=q] dd, section[aria-labelledby=next-h] p")]
        .map((el) => ({ text: el.textContent!.slice(0, 40), lines: Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)) }))
        .filter((l) => l.lines > 4),
    );
    expect(long).toEqual([]);
  });
}

test("the guides have no accessibility violations on a phone, light and dark @phone-only", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const scheme of ["dark", "light"] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    for (const p of PAGES) {
      await page.goto(p.path);
      const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).disableRules(["region"]).analyze();
      const summary = result.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help}`);
      expect(summary, `${p.path} (${scheme})\n${summary.join("\n")}`).toEqual([]);
    }
  }
});

test("the guides work without JavaScript: the words, the picture and its other kinds", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, extraHTTPHeaders: { "x-wantmcp-check": "1" } });
  const page = await ctx.newPage();
  for (const p of PAGES) {
    await page.goto(p.path);
    await expect(page.getByRole("heading", { level: 1, name: p.h1, exact: true })).toBeVisible();
    await expect(page.locator(".sample-frame .themed")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 2, name: p.other, exact: true })).toBeVisible();
  }
  // The switch is a link: it shows another kind of list at an address of its own.
  await page.goto("/compare/todoist");
  await page.getByRole("navigation", { name: "Sample lists" }).getByRole("link", { name: "Shopping" }).click();
  await expect(page).toHaveURL(/\/compare\/todoist\?list=shopping#start-shopping$/);
  await expect(page.getByRole("heading", { level: 2, name: "A sample shopping list", exact: true })).toBeAttached();
  await expect(page.locator(".themed").getByText("Sample list: stores, prices and agents are illustrative.").first()).toBeVisible();
  await ctx.close();
});

test("old and second addresses lead to the page's one address", async ({ request }) => {
  // The task board page's first address, and a compared page asked for under /for.
  for (const [from, to] of [
    ["/for/task-list-for-multiple-coding-agents", "/for/task-board-for-ai-agents"],
    ["/for/the-want-mcp-vs-todoist", "/compare/todoist"],
    ["/for/to-do-app-or-project-tool", "/compare"],
  ]) {
    const res = await request.get(from, { maxRedirects: 0 });
    expect(res.status(), from).toBe(301);
    expect(res.headers().location, from).toBe(to);
  }
  // A /for page is not served under /compare, and an unknown comparison is a 404.
  expect((await request.get("/compare/to-do-list-for-claude", { maxRedirects: 0 })).status()).toBe(404);
  expect((await request.get("/compare/no-such-tool", { maxRedirects: 0 })).status()).toBe(404);
});

test("the /for index lists the five guides at their own addresses @phone", async ({ page }) => {
  await page.goto("/for");
  for (const p of PAGES) await expect(page.getByRole("main").locator(`a[href="${p.path}"]`)).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 2, name: "Compared with other tools" })).toBeVisible();
});

test("/compare omits the stale custom-fields claim", async ({ page }) => {
  await page.goto("/compare");
  const main = page.getByRole("main");
  await expect(main).toContainText("The Want MCP has no sprints, roles or reports.");
  await expect(main).not.toContainText(/custom fields/i);
});
