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
  await expect(ridgeline.locator(".ix-fields")).toHaveText("Quote 48,500 · Sent plans +3");
  await expect(ridgeline.locator(".ix-latest")).toHaveText("Sent the revised quote · 2 hr. ago");
  // One that has only labels: no names before them.
  await expect(card(page, "Clearflow Plumbing").locator(".ix-fields")).toHaveText("Reached out · Plumber");
});

test("the opened item: every value, its related items, its updates newest first", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto(REMODEL);
  await card(page, "Ridgeline Builders").click();
  const panel = page.locator("#itm_rm_ridgeline");
  await expect(panel.locator(".field-line .field-value")).toHaveText([/^Quote 48,500/, /Sent plans/, /General contractor/, /Visit 12 Dec/, /ridgelinebuilders\.com$/]);
  // A writer's line is what they tap to change the values; the sheet's link row opens the link.
  await panel.locator("a.field-tap").click();
  await expect(page.locator("#fields-sheet").getByRole("link", { name: /^Open/ })).toHaveAttribute("href", "https://ridgelinebuilders.com");
  // Escape closes the sheet and leaves the item open.
  await page.keyboard.press("Escape");
  await expect(page.locator("#fields-sheet")).toBeHidden();
  await expect(panel).toBeVisible();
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

test("on a look without a panel a reader's line is one line, and +N opens the rest", async ({ page, browser }) => {
  await signIn(page, DEMO);
  await page.goto("/app/lists/lst_remodel/settings");
  const origin = new URL(page.url()).origin;
  for (const form of [{ intent: "theme", theme: "checklist" }, { intent: "visibility", visibility: "public" }] as Record<string, string>[])
    expect((await page.request.post("/app/lists/lst_remodel/settings", { form, headers: { origin } })).ok()).toBe(true);
  const visitor = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await visitor.goto(`${origin}${REMODEL}`);
  page = visitor;
  const fold = page.locator("#itm_rm_ridgeline details.field-fold");
  await expect(fold.locator("summary")).toBeVisible();
  // One line, and 44px to tap.
  const h = (await fold.locator("summary").boundingBox())!.height;
  expect(h).toBeGreaterThanOrEqual(44);
  expect(h).toBeLessThan(52);
  await expect(fold.locator(".field-more")).toContainText("+3");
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
  await expect(section.locator(".access-row").filter({ hasText: "Stage" })).toContainText("Added by Claude · Labels: Reached out, Visit requested, Call booked, Sent plans, Passed");
  await quote.locator(".row-remove > summary").first().click();
  await expect(quote).toContainText("2 items have a value. Remove Quote? You can bring it back for 30 days.");
  await quote.getByRole("button", { name: "Yes, remove" }).click();
  const removed = section.locator(".access-row").filter({ hasText: "Values kept until" });
  await expect(removed).toContainText("Quote");
  await expect(removed).toContainText("2 items");
  await page.goto(REMODEL);
  await expect(card(page, "Ridgeline Builders").locator(".ix-fields")).toHaveText("Sent plans · General contractor +2");
  await page.goto("/app/lists/lst_remodel/settings#fields-h");
  await page.locator('[data-section="fields-h"]').getByRole("button", { name: "Bring back Quote" }).click();
  await expect(page.locator('[data-section="fields-h"] .access-row').filter({ hasText: "Values kept until" })).toHaveCount(0);
  await page.goto(REMODEL);
  await expect(card(page, "Ridgeline Builders").locator(".ix-fields")).toHaveText("Quote 48,500 · Sent plans +3");
});

test("axe on the board and the opened item, dark", async ({ page }) => {
  await signIn(page, DEMO);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(`${REMODEL}#itm_rm_ridgeline`);
  await expect(page.locator("#itm_rm_ridgeline .field-line")).toBeVisible();
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});

// ---- Phase 2: people change values; rename, reorder, labels.

const sheet = (page: import("@playwright/test").Page) => page.locator("#fields-sheet");

test("tap the value line: one sheet, a row per field; set a number and a label, tap a label again to clear it", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto(`${REMODEL}#itm_rm_ridgeline`);
  await page.locator("#itm_rm_ridgeline a.field-tap").click();
  const s = sheet(page);
  await expect(s).toBeVisible();
  await expect(s.getByLabel("Quote", { exact: true })).toHaveAttribute("inputmode", "decimal");
  await expect(s.getByLabel("Visit", { exact: true })).toHaveAttribute("type", "date");
  await expect(s.getByLabel("Website", { exact: true })).toHaveAttribute("type", "url");
  await s.getByLabel("Quote", { exact: true }).fill("51,000");
  await s.getByRole("group", { name: "Stage" }).getByRole("radio", { name: "Call booked", exact: true }).click();
  // Tapping the chosen trade again clears it.
  await s.getByRole("group", { name: "Trade" }).getByRole("radio", { name: "General contractor", exact: true }).click();
  await expect(s.getByRole("radio", { name: "General contractor" })).not.toBeChecked();
  await s.getByRole("button", { name: "Save" }).click();
  await expect(s).toBeHidden();
  await expect(page.locator("#itm_rm_ridgeline .field-line .field-value")).toHaveText([/^Quote 51,000/, /Call booked/, /Visit 12 Dec/, /ridgelinebuilders\.com$/]);
});

test("a new label from the sheet joins the field; a wrong number says so", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto(`${REMODEL}#itm_rm_ridgeline`);
  await page.locator("#itm_rm_ridgeline a.field-tap").click();
  const s = sheet(page);
  await s.getByLabel("Quote", { exact: true }).fill("about fifty");
  await s.getByRole("button", { name: "Save" }).click();
  await expect(s.getByRole("alert")).toHaveText("Quote is a number");
  await s.getByLabel("Quote", { exact: true }).fill("48500");
  await s.getByLabel("New label for Trade").fill("Kitchen designer");
  await s.getByRole("button", { name: "Save" }).click();
  await expect(s).toBeHidden();
  await expect(page.locator("#itm_rm_ridgeline .field-line")).toContainText("Kitchen designer");
  await page.goto("/app/lists/lst_remodel/settings#fields-h");
  await expect(page.locator('[data-section="fields-h"]')).toContainText("Labels: General contractor, Electrician, Plumber, Kitchen designer");
});

test("settings › Fields › Change: rename a field and a label, move a field, remove a label after its count", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/app/lists/lst_remodel/settings#fields-h");
  const section = page.locator('[data-section="fields-h"]');
  const stage = section.locator(".field-row").filter({ has: page.locator(".access-name", { hasText: /^Stage$/ }) });
  await stage.waitFor({ state: "visible", timeout: 3000 }).catch(() => section.locator("summary").first().click());
  const openChange = async (row: import("@playwright/test").Locator) => {
    if (!(await row.locator(".field-change").evaluate((d) => (d as HTMLDetailsElement).open))) await row.locator(".field-change > summary").click();
  };
  await openChange(stage);
  await stage.getByRole("textbox", { name: "Name", exact: true }).fill("Phase");
  await stage.getByRole("button", { name: "Rename" }).first().click();
  const phase = section.locator(".field-row").filter({ has: page.locator(".access-name", { hasText: /^Phase$/ }) });
  await expect(phase).toBeVisible();
  // The values stay with the field.
  await page.goto(REMODEL);
  await expect(card(page, "Ridgeline Builders").locator(".ix-fields")).toHaveText("Quote 48,500 · Sent plans +3");
  await page.goto("/app/lists/lst_remodel/settings#fields-h");
  await openChange(phase);
  await phase.getByRole("button", { name: "Move up Phase" }).click();
  await expect(section.locator(".field-row .access-name")).toHaveText(["Phase", "Quote", "Trade", "Visit", "Website"]);
  await openChange(phase);
  await phase.getByRole("textbox", { name: "Rename the label Reached out" }).fill("Contacted");
  await phase.locator("li").filter({ has: page.getByRole("textbox", { name: "Rename the label Reached out" }) }).getByRole("button", { name: "Rename" }).click();
  await expect(phase).toContainText("Labels: Contacted, Visit requested");
  const passed = phase.locator("li").filter({ has: page.getByRole("textbox", { name: "Rename the label Passed" }) });
  await passed.locator(".row-remove > summary").click();
  await expect(passed).toContainText("1 item has Passed. Remove it? That item loses it.");
  await passed.getByRole("button", { name: "Yes, remove" }).click();
  await expect(phase.locator("p.text-ink-3")).not.toContainText("Passed");
});

// ---- Phase 3: the Board by a label field.

test("group the board by Stage: a column per label in its order; the cards don't say their column again", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/app/lists/lst_remodel/settings#fields-h");
  const section = page.locator('[data-section="fields-h"]');
  const group = section.getByRole("group", { name: "Group the board by" });
  await group.waitFor({ state: "visible", timeout: 3000 }).catch(() => section.locator("summary").first().click());
  await expect(group.getByRole("radio")).toHaveCount(3);
  await expect(group.getByRole("radio", { name: "Status" })).toBeChecked();
  await group.getByRole("radio", { name: "Stage" }).check();
  await section.getByRole("button", { name: "Save" }).first().click();
  await expect(section.getByText("Saved.", { exact: true })).toBeVisible();
  await page.goto(REMODEL);
  await expect(page.locator(".ix-column .ix-column-head > span:first-child")).toHaveText(["Reached out", "Visit requested", "Call booked", "Sent plans", "Passed"]);
  const ridgeline = card(page, "Ridgeline Builders");
  await expect(ridgeline.locator(".ix-fields")).toHaveText("Quote 48,500 +3");
  await expect(ridgeline.locator(".ix-status")).toHaveText("In progress");
  // An item without a stage goes in a last column, named for what it lacks.
  await ridgeline.click();
  await page.locator("#itm_rm_ridgeline a.field-tap").click();
  await sheet(page).getByRole("group", { name: "Stage" }).getByRole("radio", { name: "Sent plans", exact: true }).click();
  await sheet(page).getByRole("button", { name: "Save" }).click();
  await expect(page.locator(".ix-column-head > span:first-child").last()).toHaveText("No stage");
});

test("settings › Fields: reorder Stage labels with Move up / Move down and see the new Board column order", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/app/lists/lst_remodel/settings#fields-h");
  const origin = new URL(page.url()).origin;
  expect((await page.request.post("/app/lists/lst_remodel/settings", { form: { intent: "group-by", group_by: "stage" }, headers: { origin } })).ok()).toBe(true);
  await page.reload();
  const section = page.locator('[data-section="fields-h"]');
  const stage = section.locator(".field-row").filter({ has: page.locator(".access-name", { hasText: /^Stage$/ }) });
  await stage.waitFor({ state: "visible", timeout: 3000 }).catch(() => section.locator("summary").first().click());
  if (!(await stage.locator(".field-change").evaluate((d) => (d as HTMLDetailsElement).open))) await stage.locator(".field-change > summary").click();
  await stage.getByRole("button", { name: "Move up Visit requested", exact: true }).click();
  await expect(stage).toContainText("Labels: Visit requested, Reached out, Call booked, Sent plans, Passed");
  await stage.getByRole("button", { name: "Move down Call booked", exact: true }).click();
  await expect(stage).toContainText("Labels: Visit requested, Reached out, Sent plans, Call booked, Passed");
  await page.goto(REMODEL);
  await expect(page.locator(".ix-column .ix-column-head > span:first-child")).toHaveText(["Visit requested", "Reached out", "Sent plans", "Call booked", "Passed"]);
});

test("settings › Fields: add a new Stage label and see it in Settings and on the Board", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/app/lists/lst_remodel/settings#fields-h");
  const origin = new URL(page.url()).origin;
  expect((await page.request.post("/app/lists/lst_remodel/settings", { form: { intent: "group-by", group_by: "stage" }, headers: { origin } })).ok()).toBe(true);
  await page.reload();
  const section = page.locator('[data-section="fields-h"]');
  const stage = section.locator(".field-row").filter({ has: page.locator(".access-name", { hasText: /^Stage$/ }) });
  await stage.waitFor({ state: "visible", timeout: 3000 }).catch(() => section.locator("summary").first().click());
  if (!(await stage.locator(".field-change").evaluate((d) => (d as HTMLDetailsElement).open))) await stage.locator(".field-change > summary").click();
  await stage.getByRole("textbox", { name: "Add label to Stage" }).fill("Hired");
  await stage.getByRole("button", { name: "Add label to Stage" }).click();
  await expect(stage).toContainText("Labels: Reached out, Visit requested, Call booked, Sent plans, Passed, Hired");
  await expect(stage.getByRole("textbox", { name: "Rename the label Hired" })).toBeVisible();
  await page.reload();
  await expect(section.locator(".field-row").filter({ has: page.locator(".access-name", { hasText: /^Stage$/ }) })).toContainText("Passed, Hired");
  await page.goto(REMODEL);
  await expect(page.locator(".ix-column .ix-column-head > span:first-child")).toHaveText(["Reached out", "Visit requested", "Call booked", "Sent plans", "Passed", "Hired"]);
  await card(page, "Ridgeline Builders").click();
  await page.locator("#itm_rm_ridgeline a.field-tap").click();
  await expect(sheet(page).getByRole("group", { name: "Stage" }).getByRole("radio", { name: "Hired", exact: true })).toBeVisible();
});

test("axe on Settings › Fields label controls on desktop and 390px phone", async ({ page }) => {
  await signIn(page, DEMO);
  for (const vp of [
    { width: 1280, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(vp);
    await page.goto("/app/lists/lst_remodel/settings#fields-h");
    const section = page.locator('[data-section="fields-h"]');
    const stage = section.locator(".field-row").filter({ has: page.locator(".access-name", { hasText: /^Stage$/ }) });
    await stage.waitFor({ state: "visible", timeout: 3000 }).catch(() => section.locator("summary").first().click());
    if (!(await stage.locator(".field-change").evaluate((d) => (d as HTMLDetailsElement).open))) await stage.locator(".field-change > summary").click();
    await expect(stage.getByRole("textbox", { name: "Add label to Stage" })).toBeVisible();
    const r = await new AxeBuilder({ page }).include('[data-section="fields-h"]').withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    if (vp.width === 390) {
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    }
  }
});

test("on a phone each column is one tap away, in the board's order, without scrolling sideways", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, DEMO);
  await page.goto("/app/lists/lst_remodel/settings");
  await page.request.post("/app/lists/lst_remodel/settings", { form: { intent: "group-by", group_by: "stage" }, headers: { origin: new URL(page.url()).origin } });
  await page.goto(REMODEL);
  const jumps = page.getByRole("list", { name: "Columns" });
  // In the board's order, with their counts.
  await expect(jumps.getByRole("link")).toHaveText([/^Reached out\s*16$/, /^Visit requested\s*2$/, /^Call booked\s*1$/, /^Sent plans\s*1$/, /^Passed\s*1$/]);
  const inCol = page.locator("#col-f3");
  expect((await inCol.boundingBox())!.x).toBeGreaterThan(390);
  await jumps.getByRole("link", { name: /^Sent plans/ }).click();
  await expect.poll(async () => (await inCol.boundingBox())!.x).toBeLessThan(40);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  // From 640px the columns sit side by side and the links go.
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(jumps).toBeHidden();
});

test("readers and visitors get no sheet, no Fields menu and no grouping control", async ({ page, browser }) => {
  await signIn(page, DEMO);
  await page.goto("/app/lists/lst_remodel/settings");
  const origin = new URL(page.url()).origin;
  await page.request.post("/app/lists/lst_remodel/settings", { form: { intent: "visibility", visibility: "public" }, headers: { origin } });
  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(`${origin}${REMODEL}#itm_rm_ridgeline`);
  await expect(visitor.locator("#itm_rm_ridgeline .field-line")).toBeVisible();
  await expect(visitor.locator("a.field-tap, .field-sheet, .field-form")).toHaveCount(0);
  // Not even by the address.
  await visitor.goto(`${origin}${REMODEL}?fields=itm_rm_ridgeline#fields-sheet`);
  await expect(visitor.locator(".field-sheet, .field-form")).toHaveCount(0);
});

test("axe on the sheet and the settings rows, dark", async ({ page }) => {
  await signIn(page, DEMO);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(`${REMODEL}#itm_rm_ridgeline`);
  await page.locator("#itm_rm_ridgeline a.field-tap").click();
  await expect(sheet(page)).toBeVisible();
  const r = await new AxeBuilder({ page }).include("#fields-sheet").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  await page.goto("/app/lists/lst_remodel/settings#fields-h");
  const section = page.locator('[data-section="fields-h"]');
  await section.locator(".field-row").first().waitFor({ state: "visible", timeout: 3000 }).catch(() => section.locator("summary").first().click());
  for (const c of await section.locator(".field-change > summary").all()) await c.click();
  const r2 = await new AxeBuilder({ page }).include('[data-section="fields-h"]').withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  expect(r2.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});

test("the page carries one sheet, not one per item", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto(REMODEL);
  await expect(page.locator(".ix-card").first()).toBeVisible();
  await expect(page.locator(".field-form")).toHaveCount(0);
  await page.locator("#itm_rm_brightwire a.field-tap").evaluate((a) => (a as HTMLAnchorElement).click());
  await expect(page.locator(".field-form")).toHaveCount(1);
  await expect(sheet(page).getByRole("heading")).toHaveText("Brightwire Electric");
});

test("an item with no values yet: its ⋯ menu opens the same sheet", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/l/lst_remodel#itm_rm_summit");
  await page.locator("#itm_rm_summit").getByRole("button", { name: "More actions for “Summit Renovation”", exact: true }).click();
  await page.locator(":popover-open").getByRole("link", { name: "Fields" }).click();
  await expect(sheet(page).getByRole("heading")).toHaveText("Summit Renovation");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the sheet opens and saves as a plain form", async ({ page }) => {
    await signIn(page, DEMO);
    await page.goto(`${REMODEL}#itm_rm_ridgeline`);
    await page.locator("#itm_rm_ridgeline a.field-tap").click();
    await sheet(page).getByLabel("Quote", { exact: true }).fill("50000");
    await sheet(page).getByRole("button", { name: "Save" }).click();
    await page.goto(`${REMODEL}#itm_rm_ridgeline`);
    await expect(page.locator("#itm_rm_ridgeline .field-line .field-value").first()).toHaveText(/^Quote 50,000/);
  });
});

test.describe("privacy page gating (SPEC 30.14)", () => {
  test("before launch, signed-out and ordinary signed-in readers see nothing about custom fields", async ({ page }) => {
    await page.goto("/privacy");
    await expect(page.locator("main")).not.toContainText("Custom fields and links between items");
    await signIn(page, DEMO);
    await page.goto("/privacy");
    await expect(page.locator("main")).not.toContainText("Custom fields and links between items");
  });

  test("preview accounts see the custom fields disclosure on /privacy", async ({ page }) => {
    await signIn(page, "fields-preview@example.com");
    await page.goto("/privacy");
    await expect(page.locator("main")).toContainText("Custom fields and links between items:");
    await expect(page.locator("main")).toContainText("They follow the list's visibility: public on a public list, private on a private list.");
  });

  test.describe("once launched globally", () => {
    test.use({ extraHTTPHeaders: { "x-sharelist-check": "1", "x-wantmcp-fields": "launched" } });

    test("signed-out readers see the custom fields disclosure on /privacy", async ({ page }) => {
      await page.goto("/privacy");
      await expect(page.locator("main")).toContainText("Custom fields and links between items:");
      await expect(page.locator("main")).toContainText("They follow the list's visibility: public on a public list, private on a private list.");
    });
  });
});
