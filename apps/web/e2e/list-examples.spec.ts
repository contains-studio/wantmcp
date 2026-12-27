import AxeBuilder from "@axe-core/playwright";
import { devices, expect, test, webkit } from "@playwright/test";
import { existsSync } from "node:fs";
import { enterCode, freshEmail, MOCK_CODE, resetMock, signIn } from "./helpers";

test.beforeAll(resetMock);

const examples = [
  ["shared-grocery-list", "This week’s groceries", "shopping", "today"],
  ["potluck-sign-up-sheet", "Chili night for 12", "tasks", "today"],
  ["shared-map-of-places", "A day in Washington, DC", "tasks", "map"],
  ["group-packing-list", "Camping weekend for four", "tasks", "today"],
  ["apartment-comparison-checklist", "Apartment comparison", "research", "doc"],
  ["subscription-renewal-tracker", "Trials and renewals", "tasks", "agenda"],
  ["back-in-stock-alerts", "Trail gear in my size", "shopping", "sheet"],
  ["shared-list-for-chatgpt-and-claude", "Workshop venues", "research", "doc"],
  ["share-a-list-with-friends-and-their-ai-agents", "Brunch for six", "shopping", "sheet"],
  ["use-the-same-ai-app-with-a-friend", "Concert seats", "research", "doc"],
  ["share-a-list-with-someone-without-ai", "Saturday yard sale", "tasks", "today"],
  ["share-a-list-with-multiple-ai-agents", "Movie night", "research", "doc"],
  ["group-trip-with-friends-ai-agents", "Friday train for three", "research", "doc"],
  ["share-a-list-your-ai-agent-started", "Collages for 24", "shopping", "sheet"],
  ["manage-access-to-a-shared-list", "Game swap wrap-up", "tasks", "today"],
  ["share-a-list-between-chat-and-coding-agents", "Free classes filter", "tasks", "today"],
] as const;

test("public examples are linked once in the directory and sitemap, with no held pages", async ({ page, request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname);
  const examplesInSitemap = paths.filter((p) => /^\/(for\/|compare(?:\/|$))/.test(p));
  expect(examplesInSitemap).toHaveLength(69);
  expect(new Set(examplesInSitemap).size).toBe(69);
  expect(paths).not.toContain("/for/gift-registry-from-any-store");
  await page.goto("/for");
  const collection = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  const urls = collection.mainEntity.itemListElement.map((item: { url: string }) => new URL(item.url).pathname);
  expect(urls).toEqual(await page.locator(".idea-group li a").evaluateAll((links) => links.map((link) => link.getAttribute("href"))));
  expect([...urls].sort()).toEqual([...examplesInSitemap].sort());
  for (const [slug] of examples) {
    expect(paths).toContain(`/for/${slug}`);
    await expect(page.locator(`main a[href="/for/${slug}"]`)).toHaveCount(1);
  }
  const instructions = await (await request.get("/llms.txt")).text();
  expect(await (await request.get("/agents.txt")).text()).toEqual(instructions);
  for (const slug of ["shared-grocery-list", "shared-map-of-places", "shared-list-for-chatgpt-and-claude", "share-a-list-with-multiple-ai-agents", "manage-access-to-a-shared-list"]) {
    expect(instructions).toContain(`/for/${slug}`);
  }
});

test.describe("with JavaScript off", () => {
  test.use({ javaScriptEnabled: false });

  test("each canonical page has the same four answers in HTML and structured data", async ({ page }) => {
    for (const [slug, title, format, look] of examples) {
      const path = `/for/${slug}`;
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      expect(response?.headers()["x-robots-tag"] ?? "").not.toMatch(/noindex/i);
      await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
      const canonical = (await page.locator('link[rel="canonical"]').getAttribute("href"))!;
      expect(new URL(canonical).pathname).toBe(path);
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", canonical);
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", new RegExp(`/og/for/${slug}\\.png`));
      const h1 = page.getByRole("heading", { level: 1 });
      await expect(h1).toHaveCount(1);
      const alt = await page.locator('meta[property="og:image:alt"]').getAttribute("content");
      expect(alt).toContain(`${(await h1.textContent())!.trim()}. `);
      await expect(page.locator('meta[name="twitter:image:alt"]')).toHaveAttribute("content", alt!);
      await expect(page.locator(look === "agenda" ? ".sample-frame .ag-list-subtitle" : ".sample-frame .list-title")).toContainText(title);
      await expect(page.locator(".themed")).toHaveAttribute("data-list-format", format);
      await expect(page.locator('.sample-frame a[href^="https://example."]')).toHaveCount(0);
      const json = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((text) => JSON.parse(text));
      const faq = json.find((obj) => obj["@type"] === "FAQPage");
      const trail = json.find((obj) => obj["@type"] === "BreadcrumbList");
      const questions = page.locator("#questions section[aria-labelledby^=q]");
      await expect(questions).toHaveCount(4);
      const visible = await questions.evaluateAll((sections) => sections.map((s) => ({
        "@type": "Question",
        name: s.querySelector("h2")!.innerText,
        acceptedAnswer: { "@type": "Answer", text: s.querySelector("p")!.innerText },
      })));
      expect(faq.mainEntity, path).toEqual(visible);
      expect(trail.itemListElement.at(-1)).toMatchObject({ name: (await h1.innerText()).replace(/\s+/g, " ").trim(), item: canonical });
      await expect(page.locator("#questions blockquote")).toBeVisible();
      await expect(page.getByRole("button", { name: "Copy prompt" })).toHaveCount(0);
      await expect(page.getByRole("navigation", { name: "Related" }).locator("li a")).toHaveCount(3);
    }
  });

  test("the selected sample survives sign-in before creating a private copy @phone", async ({ page }) => {
    await page.goto("/for/shared-grocery-list");
    await page.getByRole("navigation", { name: "Sample lists" }).getByRole("link", { name: "Tasks" }).click();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/for\/shared-grocery-list$/);
    const title = (await page.locator(".sample-frame .list-title").innerText()).trim();
    await page.getByRole("button", { name: "Start with this list" }).click();
    await page.getByLabel("Email", { exact: true }).fill(freshEmail("example"));
    await page.getByRole("button", { name: "Email me a code" }).click();
    await enterCode(page, MOCK_CODE);
    await expect(page).toHaveURL(/\/for\/shared-grocery-list\?list=tasks#start-tasks$/);
    await page.getByRole("button", { name: "Start with this list" }).click();
    await expect(page).toHaveURL(/\/l\/lst_/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(title);
    await expect(page.locator(".list-meta")).toContainText("Private");
    await expect(page.locator(".themed")).toHaveAttribute("data-list-format", "tasks");
    await expect(page.locator(".text-entry")).toHaveCount(0);
  });
});

test("all how-to samples create private, editable lists with no sample results", async ({ page }) => {
  test.setTimeout(160_000);
  await signIn(page, freshEmail("copies"));
  for (const [slug, title, format, look] of examples) {
    await page.goto(`/for/${slug}`);
    await page.getByRole("button", { name: "Start with this list" }).click();
    await expect(page).toHaveURL(/\/l\/lst_/);
    await expect(look === "agenda" ? page.locator(".ag-list-subtitle") : page.getByRole("heading", { level: 1 })).toContainText(title);
    await expect(page.locator(".list-meta")).toContainText("Private");
    await expect(page.locator(".themed")).toHaveAttribute("data-list-format", format);
    await expect(page.locator(".themed")).toHaveAttribute("data-list-theme", look);
    await expect(page.locator(".text-entry, .sheet-row, .entry-card")).toHaveCount(0);
    if (look === "map") {
      await expect(page.locator(".map-row-title")).toHaveCount(5);
      await expect(page.locator(".map-row-title").first()).toHaveText("Washington Monument");
      await expect(page.getByText("Not on the map yet", { exact: false })).toHaveCount(0);
    } else if (slug === "shared-grocery-list") {
      await expect(page.locator(".item-section")).toHaveCount(8);
      await expect(page.locator("main")).toContainText("Two smaller tubs work too.");
    }
  }
});

test("the prompt copies the visible request and the alternate samples stay distinct", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/for/shared-list-for-chatgpt-and-claude");
  await expect(page.getByText("Cedar Loft fits 40 at tables")).toBeVisible();
  await expect(page.getByText("North Hall lists 48 seats")).toBeVisible();
  const text = await page.locator("#questions blockquote").innerText();
  await page.getByRole("button", { name: "Copy prompt" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(text);
  await page.getByRole("navigation", { name: "Sample lists" }).getByRole("link", { name: "Shopping" }).click();
  await expect(page.locator(".themed")).toHaveAttribute("data-list-format", "shopping");
  await expect(page.getByRole("button", { name: "Copy prompt" })).toHaveCount(0);
});

test("iPhone jumps to the answers on successive examples and preserves the selected list", async ({ baseURL }) => {
  test.skip(!process.env.E2E_REQUIRE_WEBKIT && !existsSync(webkit.executablePath()), "Playwright WebKit is not installed");
  const browser = await webkit.launch({ channel: "" });
  try {
    const page = await browser.newPage({
      ...devices["iPhone 13"], baseURL, reducedMotion: "reduce", extraHTTPHeaders: { "x-sharelist-check": "1" },
    });
    for (const slug of ["shared-grocery-list", "potluck-sign-up-sheet"]) {
      await page.goto(`/for/${slug}`);
      await expect(page.getByRole("button", { name: "Copy prompt" })).toBeVisible();
      await page.getByRole("link", { name: "How it works" }).tap();
      await expect(page.locator("#q0")).toBeInViewport();
      await page.getByRole("link", { name: "Back to the list" }).tap();
      await expect(page.getByRole("button", { name: "Start with this list" })).toBeInViewport();
      await page.getByRole("navigation", { name: "Sample lists" }).getByRole("link", { name: "Research" }).tap();
      await expect(page.locator(".themed")).toHaveAttribute("data-list-format", "research");
      await page.getByRole("link", { name: "How it works" }).tap();
      await expect(page.locator("#q0")).toBeInViewport();
      await expect(page).toHaveURL(/\?list=research#questions$/);
    }
  } finally {
    await browser.close();
  }
});

test("answers, prompts and list previews fit small screens and pass axe @phone", async ({ page }) => {
  test.setTimeout(180_000);
  const phone = test.info().project.name === "phone";
  await page.setViewportSize(phone ? { width: 390, height: 844 } : { width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: phone ? "dark" : "light", reducedMotion: "reduce" });
  for (const [slug] of examples) {
    await page.goto(`/for/${slug}`);
    await expect(page.getByRole("button", { name: "Start with this list" })).toBeInViewport();
    await expect(page.getByRole("button", { name: "Copy prompt" })).toBeVisible();
    if (phone) {
      await page.getByRole("link", { name: "How it works" }).click();
      await expect(page.locator("#q0")).toBeInViewport();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), slug).toBeLessThanOrEqual(0);
    if (slug === "shared-map-of-places") {
      const pins = page.locator(".map-svg-bg g:has(.map-svg-pin)");
      await expect(pins).toHaveCount(5);
      expect(await pins.evaluateAll((all) => all.every((p) => {
        const box = p.closest("svg")!.getBoundingClientRect();
        const pin = p.getBoundingClientRect();
        return pin.left >= box.left && pin.right <= box.right && pin.top >= box.top && pin.bottom <= box.bottom;
      }))).toBe(true);
    }
    const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(result.violations.map((v) => [v.id, v.nodes[0]?.target]), slug).toEqual([]);
  }
});
