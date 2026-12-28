import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { createList, freshEmail, resetMock, signIn } from "./helpers";

test.beforeAll(resetMock);

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

function isoDayOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

async function createPlannerList(page: Page, title: string): Promise<string> {
  const id = await createList(page, { format: "Tasks", title });
  await page.goto(`/app/lists/${id}/settings#theme-h`);
  const look = page.locator("[data-section='theme-h']");
  await look.locator("label.look-opt", { has: page.getByRole("radio", { name: /^Planner\b/ }) }).click();
  await look.getByRole("button", { name: "Save", exact: true }).click();
  await expect(look.getByText("Saved.", { exact: true })).toBeVisible();
  await page.goto(`/l/${id}`);
  await expect(page.locator(".themed.tpl-planner")).toBeVisible();
  return id;
}

test("Planner desktop 1280x900 (dark & light): Smart Views, My Labels setup/+ add, context-aware add, Group by, inspector persistence, Archived restore, axe AA", async ({ browser }) => {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    colorScheme: "dark",
  });
  const page = await ctx.newPage();

  // Sign in with an account that has custom fields enabled
  await signIn(page, freshEmail("planner-fields"));
  const id = await createPlannerList(page, "Weekly Planner");

  // 1. 3-pane layout is visible on desktop
  await expect(page.locator(".pl-rail")).toBeVisible();
  await expect(page.locator(".pl-sidebar")).toBeVisible();
  await expect(page.locator(".pl-main")).toBeVisible();
  await expect(page.locator(".pl-inspector")).toBeVisible();
  expect(await sideways(page)).toBeLessThanOrEqual(0);

  // 2. 1-click "Create Category labels" setup
  const setupBtn = page.getByRole("button", { name: "Create Category labels" });
  await expect(setupBtn).toBeVisible();
  await setupBtn.click();
  await expect(page.locator(".pl-sidebar").getByRole("button", { name: /Personal/ })).toBeVisible();
  await expect(page.locator(".pl-sidebar").getByRole("button", { name: /Work/ })).toBeVisible();

  // 3. Inline "+" add label in My Labels
  await page.locator(".pl-sidebar").getByRole("button", { name: "Add label" }).click();
  await page.locator(".pl-label-add-form input[name='label']").fill("Travel");
  await page.locator(".pl-label-add-form").getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.locator(".pl-sidebar").getByRole("button", { name: /Travel/ })).toBeVisible();

  // 4. Context-aware Add Task under a label ("Work")
  await page.locator(".pl-sidebar").getByRole("button", { name: /^Work/ }).click();
  await expect(page.locator(".pl-view-title")).toHaveText("Work");
  await page.locator(".pl-add-input").fill("Prepare Q4 budget deck");
  await page.locator(".pl-add-btn").click();
  await expect(page.locator(".pl-row-title", { hasText: "Prepare Q4 budget deck" })).toBeVisible();
  await expect(page.locator(".pl-row", { hasText: "Prepare Q4 budget deck" })).toContainText("Work");

  // 5. Context-aware Add Task under "Today" (pre-applies today's due date)
  await page.locator(".pl-sidebar").getByRole("button", { name: /^Today/ }).click();
  await expect(page.locator(".pl-view-title")).toHaveText("Today");
  await page.locator(".pl-add-input").fill("Book dentist appointment");
  await page.locator(".pl-add-btn").click();
  await expect(page.locator(".pl-row-title", { hasText: "Book dentist appointment" })).toBeVisible();
  await expect(page.locator(".pl-row", { hasText: "Book dentist appointment" })).toContainText("Today");

  // 6. Smart Views counts & All Tasks
  await page.locator(".pl-sidebar").getByRole("button", { name: /^All Tasks/ }).click();
  await expect(page.locator(".pl-row-title")).toHaveCount(2);
  await expect(page.locator(".pl-sidebar").getByRole("button", { name: /^Today/ })).toContainText("1");
  await expect(page.locator(".pl-sidebar").getByRole("button", { name: /^Work/ })).toContainText("1");
  await expect(page.locator(".pl-sidebar").getByRole("button", { name: /^Inbox/ })).toContainText("1");

  // 7. Group by switching
  const groupSelect = page.getByRole("combobox", { name: "Group by" });
  await groupSelect.selectOption("due");
  await expect(page.locator(".pl-group-title", { hasText: "Today" })).toBeVisible();
  await expect(page.locator(".pl-group-title", { hasText: "No date" })).toBeVisible();
  await groupSelect.selectOption("label");
  await expect(page.locator(".pl-group-title", { hasText: "Work" })).toBeVisible();

  // 8. Right inspector edits: Notes, Due date, Category, Status — persist across reload
  await page.locator(".pl-row-select", { hasText: "Prepare Q4 budget deck" }).click();
  const insp = page.locator(".pl-inspector");
  await expect(insp.locator(".pl-insp-title-input")).toHaveValue("Prepare Q4 budget deck");

  const notesArea = insp.getByRole("textbox", { name: "Notes" });
  await notesArea.fill("Include regional breakdown and Q3 actuals.");
  await notesArea.blur();
  await expect(insp.locator(".pl-save-status")).toHaveText("All changes saved");

  const tomorrow = isoDayOffset(1);
  await insp.locator('input[type="date"]').fill(tomorrow);
  await expect(insp.locator(".pl-save-status")).toHaveText("All changes saved");

  await insp.getByRole("combobox", { name: "Category" }).selectOption("Travel");
  await expect(insp.locator(".pl-save-status")).toHaveText("All changes saved");

  await insp.getByRole("combobox", { name: "Status" }).selectOption("in_progress");
  await expect(insp.locator(".pl-save-status")).toHaveText("All changes saved");

  await insp.getByRole("combobox", { name: "Time" }).selectOption("5 min");
  await expect(insp.locator(".pl-save-status")).toHaveText("All changes saved");
  await expect(page.locator(".pl-row", { hasText: "Prepare Q4 budget deck" })).toContainText("5 min");

  await page.locator(".pl-row-select", { hasText: "Book dentist appointment" }).click();
  await insp.getByRole("combobox", { name: "Time" }).selectOption("15 min");
  await expect(insp.locator(".pl-save-status")).toHaveText("All changes saved");
  await expect(page.locator(".pl-row", { hasText: "Book dentist appointment" })).toContainText("15 min");

  await page.reload();
  await expect(page.locator(".themed.tpl-planner")).toBeVisible();
  await page.locator(".pl-row-select", { hasText: "Prepare Q4 budget deck" }).click();
  await expect(insp.getByRole("textbox", { name: "Notes" })).toHaveValue("Include regional breakdown and Q3 actuals.");
  await expect(insp.locator('input[type="date"]')).toHaveValue(tomorrow);
  await expect(insp.getByRole("combobox", { name: "Category" })).toHaveValue("Travel");
  await expect(insp.getByRole("combobox", { name: "Status" })).toHaveValue("in_progress");
  await expect(insp.getByRole("combobox", { name: "Time" })).toHaveValue("5 min");

  // 8b. Quick time filters: 5 min (shows only 5-min task) and 15 min (shows both, ordered by due date when flat)
  const filterSelect = page.getByRole("combobox", { name: "Filter" });
  await filterSelect.selectOption("quick_5");
  await expect(page.locator(".pl-row-title")).toHaveText(["Prepare Q4 budget deck"]);
  await filterSelect.selectOption("quick_15");
  await groupSelect.selectOption("none");
  await expect(page.locator(".pl-row-title")).toHaveText(["Book dentist appointment", "Prepare Q4 budget deck"]);
  await groupSelect.selectOption("label");
  await filterSelect.selectOption("all_open");
  await page.locator(".pl-row-select", { hasText: "Prepare Q4 budget deck" }).click();

  // 9. Archive item via Status -> view in Archived -> 1-click Restore back to open
  await insp.getByRole("combobox", { name: "Status" }).selectOption("archived");
  await expect(page.locator(".pl-row-title", { hasText: "Prepare Q4 budget deck" })).toHaveCount(0);

  await page.locator(".pl-sidebar").getByRole("button", { name: /^Archived/ }).click();
  await expect(page.locator(".pl-row-title", { hasText: "Prepare Q4 budget deck" })).toBeVisible();
  await page.getByRole("button", { name: /Restore “Prepare Q4 budget deck”/ }).click();
  await expect(page.locator(".pl-row-title", { hasText: "Prepare Q4 budget deck" })).toHaveCount(0);

  await page.locator(".pl-sidebar").getByRole("button", { name: /^All Tasks/ }).click();
  await expect(page.locator(".pl-row-title", { hasText: "Prepare Q4 budget deck" })).toBeVisible();

  // 10. Axe WCAG 2.2 AA check on desktop dark & light
  const darkAxe = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(darkAxe.violations, JSON.stringify(darkAxe.violations, null, 2)).toEqual([]);

  await page.emulateMedia({ colorScheme: "light" });
  await page.waitForTimeout(200);
  expect(await sideways(page)).toBeLessThanOrEqual(0);
  const lightAxe = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(lightAxe.violations, JSON.stringify(lightAxe.violations, null, 2)).toEqual([]);

  await ctx.close();
});

test("Planner phone 390x844 (dark & light): drawer, inspector sheet, >=44px touch targets, 0 horizontal overflow, axe AA @phone-only", async ({ browser }) => {
  for (const colorScheme of ["dark", "light"] as const) {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      colorScheme,
    });
    const page = await ctx.newPage();
    await signIn(page, freshEmail(`planner-phone-${colorScheme}`));
    const id = await createPlannerList(page, `Mobile Planner ${colorScheme}`);

    await page.locator(".pl-add-input").fill("Pack charger and passport");
    await page.locator(".pl-add-btn").click();
    await expect(page.locator(".pl-row-title", { hasText: "Pack charger and passport" })).toBeVisible();

    // 0 horizontal overflow
    expect(await sideways(page)).toBeLessThanOrEqual(0);

    // Check coarse touch targets >= 44px on primary controls
    const menuBox = await page.locator(".pl-menu-btn").boundingBox();
    expect(menuBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(menuBox?.width ?? 0).toBeGreaterThanOrEqual(44);

    const addBox = await page.locator(".pl-add-btn").boundingBox();
    expect(addBox?.height ?? 0).toBeGreaterThanOrEqual(44);

    // Open mobile sidebar drawer and close it
    await page.locator(".pl-menu-btn").click();
    await expect(page.locator(".pl-shell.is-sidebar-open .pl-sidebar")).toBeVisible();
    await page.locator(".pl-side-close").click();
    await expect(page.locator(".pl-shell.is-sidebar-open")).toHaveCount(0);

    // Open mobile inspector sheet and close it with ×
    await page.locator(".pl-row-select", { hasText: "Pack charger and passport" }).click();
    await expect(page.locator(".pl-shell.is-inspector-open .pl-inspector")).toBeVisible();
    const closeBox = await page.locator(".pl-insp-close").boundingBox();
    expect(closeBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    await page.locator(".pl-insp-close").click();
    await expect(page.locator(".pl-shell.is-inspector-open")).toHaveCount(0);

    // Axe WCAG 2.2 AA clean
    const axe = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(axe.violations, JSON.stringify(axe.violations, null, 2)).toEqual([]);

    await ctx.close();
  }
});

test("Planner keeps its own colors under every account palette, as Agenda does", async ({ page }) => {
  await signIn(page, freshEmail("planner-palette"));
  await createPlannerList(page, "Own palette");
  const paper = () => page.locator(".themed.tpl-planner").evaluate((el) => getComputedStyle(el).getPropertyValue("--paper").trim());
  const own = await paper();
  const saved = await page.request.post("/theme", { form: { preset: "grape-soda" }, maxRedirects: 0 });
  expect(saved.status()).toBeLessThan(400);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-account-theme", "grape-soda");
  // grape-soda is a dark preset: the look's own dark paper, never the palette's.
  expect(await paper()).toBe("#161614");
  await page.request.post("/theme", { form: { preset: "aqua-splash" }, maxRedirects: 0 });
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-account-theme", "aqua-splash");
  expect(await paper()).toBe(own);
});
