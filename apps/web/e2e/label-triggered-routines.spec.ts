import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { resetMock, signIn } from "./helpers";

const FIELDWATCH = "routines-fieldwatch@example.com";
const BLUEPRINTS = "blueprints@example.com";
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function openNewRoutine(page: Page, listId: string) {
  const url = `/app/lists/${listId}/settings?new=1#routines`;
  if (page.url().endsWith(url)) await page.reload();
  else await page.goto(url);
  await expect(page.getByRole("group", { name: "What should it do?" })).toBeVisible();
}

test.describe("Label-triggered routines & flexible due reminder lead days", () => {
  test.beforeEach(resetMock);

  test("create label-scoped due_reminders with [7, 2] days, create a second one after unfiltered hint, and edit settings", async ({ page }) => {
    await signIn(page, FIELDWATCH);
    await openNewRoutine(page, "lst_rt_fw_apts");
    const section = page.locator('[data-section="routines"]');

    // 1) Create a label-scoped due_reminders routine with 7 & 2 days lead time ([7, 2])
    await section.getByRole("radio", { name: /^Get reminders/ }).check();

    // Quick-pick chips include 2 days; default is [7, 1], switch 1 -> 2
    await expect(section.locator('input[name="lead_days"][value="7"]')).toBeChecked();
    await expect(section.locator('input[name="lead_days"][value="1"]')).toBeChecked();
    await section.locator('input[name="lead_days"][value="1"]').uncheck();
    await section.locator('input[name="lead_days"][value="2"]').check();

    // Enable optional label/field filter: stage is Touring
    await section.getByRole("checkbox", { name: "Only for items matching a label or field" }).check();
    await section.locator('select[name="dr_ft_field_0"]').selectOption("stage");
    await section.locator('select[name="dr_ft_op_0"]').selectOption("is");
    await section.locator('select[name="dr_ft_value_0"]').selectOption("Touring");

    await section.getByRole("radio", { name: "In the app, under For you" }).check();
    await section.getByRole("button", { name: "Make this routine" }).click();

    const touringCard = section.locator("article").filter({ hasText: "stage is Touring" }).filter({ hasText: "Get reminders" });
    await expect(touringCard).toBeVisible();
    await expect(touringCard).toContainText("Only when: stage is Touring");
    await expect(touringCard).toContainText("Reminds 7 days before, 2 days before · Overdue: once");

    // 2) Create an unfiltered due_reminders routine on the same list (still allowed because no unfiltered one exists yet)
    await openNewRoutine(page, "lst_rt_fw_apts");
    const countBeforeUnfiltered = await section.locator("article").count();
    await section.getByRole("radio", { name: /^Get reminders/ }).check();
    await expect(section.getByText("This list already has an all-items reminder")).toHaveCount(0);
    await section.getByRole("radio", { name: "In the app, under For you" }).check();
    await section.getByRole("button", { name: "Make this routine" }).click();
    await expect(section.locator("article")).toHaveCount(countBeforeUnfiltered + 1);

    // 3) Now open New routine again: unfiltered due_reminders exists -> filter is auto-checked & required with hint
    await openNewRoutine(page, "lst_rt_fw_apts");
    const newForm = section.locator("form").filter({ has: page.locator('input[name="intent"][value="routine-create"]') });
    await newForm.getByRole("radio", { name: /^Get reminders/ }).check();
    await expect(newForm.getByText("This list already has an all-items reminder; pick a label or field rule for this one.")).toBeVisible();
    const filterCheckbox = newForm.getByRole("checkbox", { name: "Only for items matching a label or field" });
    await expect(filterCheckbox).toBeChecked();
    await expect(filterCheckbox).toBeDisabled();

    // Configure second label-scoped due_reminders: stage is Shortlist, custom day 5 + chip 2
    await newForm.locator('input[name="lead_days"][value="7"]').uncheck();
    await newForm.locator('input[name="lead_days"][value="1"]').uncheck();
    await newForm.locator('input[name="lead_days"][value="2"]').check();
    await newForm.locator("summary", { hasText: "Other days before" }).click();
    await newForm.locator('input[name="lead_days_custom"]').fill("5");
    await newForm.locator('select[name="dr_ft_field_0"]').selectOption("stage");
    await newForm.locator('select[name="dr_ft_op_0"]').selectOption("is");
    await newForm.locator('select[name="dr_ft_value_0"]').selectOption("Shortlist");
    await newForm.getByRole("radio", { name: "In the app, under For you" }).check();
    await newForm.getByRole("button", { name: "Make this routine" }).click();

    const shortlistCard = section.locator("article").filter({ hasText: "stage is Shortlist" }).filter({ hasText: "Get reminders" });
    await expect(shortlistCard).toBeVisible();
    await expect(shortlistCard).toContainText("Only when: stage is Shortlist");
    await expect(shortlistCard).toContainText("Reminds 5 days before, 2 days before · Overdue: once");

    // 4) Edit settings on the first label-scoped card: add custom day 21 and update label to Applied
    await touringCard.locator("summary", { hasText: "Change settings" }).click();
    await touringCard.locator("summary", { hasText: "Other days before" }).click();
    await touringCard.locator('input[name="lead_days_custom"]').fill("21");
    await touringCard.locator('select[name="dr_ft_value_0"]').selectOption("Applied");
    await touringCard.getByRole("button", { name: "Save settings" }).click();

    const appliedCard = section.locator("article").filter({ hasText: "stage is Applied" }).filter({ hasText: "Get reminders" });
    await expect(appliedCard).toBeVisible();
    await expect(appliedCard).toContainText("Only when: stage is Applied");
    await expect(appliedCard).toContainText("Reminds 21 days before, 7 days before, 2 days before · Overdue: once");

    // Axe WCAG 2.2 AA check (light & dark)
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    const lightAxe = await new AxeBuilder({ page }).include('[data-section="routines"]').withTags(AXE_TAGS).analyze();
    expect(lightAxe.violations).toEqual([]);

    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    const darkAxe = await new AxeBuilder({ page }).include('[data-section="routines"]').withTags(AXE_TAGS).analyze();
    expect(darkAxe.violations).toEqual([]);
  });

  test("curated appointments blueprint installs due_reminders [7, 2] scoped to type is Appointment", async ({ page }) => {
    await signIn(page, BLUEPRINTS);
    await page.goto("/templates/appointments");
    await expect(page.getByRole("heading", { name: "Appointments", level: 1 })).toBeVisible();

    await page.getByRole("link", { name: /Use this template/i }).click();
    await expect(page).toHaveURL(/\/app\/new\?blueprint=appointments/);

    await page.getByRole("radio", { name: "In the app, under For you" }).check();
    await page.getByRole("button", { name: "Create Appointments list" }).click();
    await expect(page).toHaveURL(/\/l\/lst_/);
    const listId = new URL(page.url()).pathname.split("/").pop()!;

    await page.goto(`/app/lists/${listId}/settings#routines`);
    const section = page.locator('[data-section="routines"]');
    const card = section.locator("article").filter({ hasText: "Remind me before appointments" });
    await expect(card).toBeVisible();
    await expect(card).toContainText("Only when: type is Appointment");
    await expect(card).toContainText("Reminds 7 days before, 2 days before · Overdue: once");
  });

  test("@phone-only 390px layout: 44px touch targets, zero horizontal overflow, and axe light/dark", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await signIn(page, FIELDWATCH);
    await openNewRoutine(page, "lst_rt_fw_apts");

    const section = page.locator('[data-section="routines"]');
    await section.getByRole("radio", { name: /^Get reminders/ }).check();
    await section.getByRole("checkbox", { name: "Only for items matching a label or field" }).check();

    // Check 44px touch targets on all 6 lead-day chip labels
    const chipLabels = section.locator('label.swatch-option.rt-day:has(input[name="lead_days"])');
    const chipCount = await chipLabels.count();
    expect(chipCount).toBe(6);
    for (let i = 0; i < chipCount; i++) {
      const box = await chipLabels.nth(i).boundingBox();
      expect(box, `chip ${i} bounding box`).not.toBeNull();
      expect(box!.height, `chip ${i} height >= 44px`).toBeGreaterThanOrEqual(44);
    }

    // Check 44px touch target on custom days disclosure, input, field select, and submit button
    const customSummary = section.locator("summary", { hasText: "Other days before" });
    const summaryBox = await customSummary.boundingBox();
    expect(summaryBox).not.toBeNull();
    expect(summaryBox!.height).toBeGreaterThanOrEqual(44);
    await customSummary.click();
    for (const loc of [
      section.locator('input[name="lead_days_custom"]'),
      section.locator('select[name="dr_ft_field_0"]'),
      section.getByRole("button", { name: "Make this routine" }),
    ]) {
      const box = await loc.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }

    // Zero horizontal overflow at 390px
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);

    // Axe WCAG 2.2 AA in light and dark mode at 390px
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    const lightAxe = await new AxeBuilder({ page }).include('[data-section="routines"]').withTags(AXE_TAGS).analyze();
    expect(lightAxe.violations).toEqual([]);

    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    const darkAxe = await new AxeBuilder({ page }).include('[data-section="routines"]').withTags(AXE_TAGS).analyze();
    expect(darkAxe.violations).toEqual([]);
  });
});
