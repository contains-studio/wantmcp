import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { DEMO, resetMock, signIn } from "./helpers";

// Each test starts from the mock's seed.
test.beforeEach(resetMock);

/**
 * SPEC 30, custom fields on the web (phase 1). Seed (SPEC 30.15): the demo owner's "Kitchen remodel: contractors"
 * (tasks, Board look) with quote, stage, trade, visit and website; Ridgeline Builders has all five and three updates
 * (the latest "Sent the revised quote", 2h ago) and is related to Brightwire Electric.
 */
const REMODEL = "/l/lst_remodel";
const card = (page: import("@playwright/test").Page, text: string) => page.locator(".ix-card").filter({ hasText: text });

test("a Board card: two values at most, then the latest update and when", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto(REMODEL);
  const ridgeline = card(page, "Ridgeline Builders");
  await expect(ridgeline.locator(".ix-fields")).toHaveText("Quote 48,500 · Quote in +3");
  await expect(ridgeline.locator(".ix-latest")).toHaveText("Sent the revised quote · 2 hr. ago");
  // One that has only labels: no names before them.
  await expect(card(page, "Clearflow Plumbing").locator(".ix-fields")).toHaveText("Reached out · Plumber");
});

test("the opened item: every value, its related items, its updates newest first", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto(REMODEL);
  await card(page, "Ridgeline Builders").click();
  const panel = page.locator("#itm_rm_ridgeline");
  await expect(panel.locator(".field-line .field-value")).toHaveText([/^Quote 48,500/, /Quote in/, /General contractor/, /Visit 12 Dec/, /ridgelinebuilders\.com$/]);
  await expect(panel.locator(".field-line").getByRole("link", { name: "ridgelinebuilders.com" })).toHaveAttribute("href", "https://ridgelinebuilders.com");
  await expect(panel).toContainText("Dana Ortiz, 555-0142. Did the Hendersons' kitchen. Prefers texts.");
  const titles = panel.locator(".item-text-entries > *").locator("h3, h4, strong").first();
  await expect(titles).toContainText("Sent the revised quote");
  const order = await panel.locator(".item-text-entries").innerText();
  expect(order.indexOf("Sent the revised quote")).toBeLessThan(order.indexOf("Called Dana"));
  // Related: opens the electrician.
  await panel.locator(".field-related").getByRole("link", { name: "Brightwire Electric" }).click();
  await expect(page).toHaveURL(/#itm_rm_brightwire$/);
  await expect(page.locator("#itm_rm_brightwire .field-related")).toContainText("Related: Ridgeline Builders");
});

test("a list without fields shows nothing of them", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/l/lst_react_tasks");
  await expect(page.locator(".item-section").first()).toBeVisible();
  await expect(page.locator(".field-line, .ix-fields, .field-related")).toHaveCount(0);
  await page.goto("/app/lists/lst_react_tasks/settings");
  await expect(page.locator("#fields-h")).toHaveCount(0);
});

test("on a look without a panel the line is one line, and +N opens the rest", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/app/lists/lst_remodel/settings");
  const res = await page.request.post("/app/lists/lst_remodel/settings", { form: { intent: "theme", theme: "checklist" }, headers: { origin: new URL(page.url()).origin } });
  expect(res.ok()).toBe(true);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(REMODEL);
  const fold = page.locator("#itm_rm_ridgeline details.field-fold");
  await expect(fold.locator("summary")).toBeVisible();
  // One line, and 44px to tap.
  const h = (await fold.locator("summary").boundingBox())!.height;
  expect(h).toBeGreaterThanOrEqual(44);
  expect(h).toBeLessThan(52);
  await expect(fold.locator(".field-more")).toContainText("+2");
  await fold.locator("summary").click();
  await expect(fold).toContainText("ridgelinebuilders.com");
  await expect(fold.locator(".field-more")).toBeHidden();
});

test("settings › Fields: who added each, how many have a value before Remove, and Bring back", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/app/lists/lst_remodel/settings#fields-h");
  const section = page.locator('[data-section="fields-h"]');
  await expect(section.locator("summary").first()).toContainText("Quote, Stage, Trade, Visit, Website");
  const quote = section.locator(".access-row").filter({ hasText: "Quote" }).first();
  // On a wide screen the section opens once the page is live; on a narrow one, the fold is tapped (as reactions.spec).
  await quote.waitFor({ state: "visible", timeout: 3000 }).catch(() => section.locator("summary").first().click());
  await expect(quote).toBeVisible();
  await expect(quote).toContainText("Added by Claude · Number");
  await expect(section.locator(".access-row").filter({ hasText: "Stage" })).toContainText("Added by Claude · Labels: Reached out, Quote requested, Quote in, Visit booked, Hired, Passed");
  await quote.locator("summary").click();
  await expect(quote).toContainText("2 items have a value. Remove Quote? You can bring it back for 30 days.");
  await quote.getByRole("button", { name: "Yes, remove" }).click();
  const removed = section.locator(".access-row").filter({ hasText: "Values kept until" });
  await expect(removed).toContainText("Quote");
  await expect(removed).toContainText("2 items");
  await page.goto(REMODEL);
  await expect(card(page, "Ridgeline Builders").locator(".ix-fields")).toHaveText("Quote in · General contractor +2");
  await page.goto("/app/lists/lst_remodel/settings#fields-h");
  await page.locator('[data-section="fields-h"]').getByRole("button", { name: "Bring back Quote" }).click();
  await expect(page.locator('[data-section="fields-h"] .access-row').filter({ hasText: "Values kept until" })).toHaveCount(0);
  await page.goto(REMODEL);
  await expect(card(page, "Ridgeline Builders").locator(".ix-fields")).toHaveText("Quote 48,500 · Quote in +3");
});

test("axe on the board and the opened item, dark", async ({ page }) => {
  await signIn(page, DEMO);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(`${REMODEL}#itm_rm_ridgeline`);
  await expect(page.locator("#itm_rm_ridgeline .field-line")).toBeVisible();
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});
