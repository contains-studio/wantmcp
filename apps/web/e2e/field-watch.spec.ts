import { expect, test } from "@playwright/test";
import { resetMock, signIn } from "./helpers";

const FIELDWATCH = "routines-fieldwatch@example.com";
const STANDARD = "routines@example.com";

test.describe("SPEC 34 Phase 2: field_watch & field triggers @phone", () => {
  test.beforeEach(resetMock);

  test("dark-gated: hidden when field_watch switch is off or list has no custom fields", async ({ page }) => {
    // 1) Standard routines user (field_watch switch off) sees no field_watch or field_trigger UI
    await signIn(page, STANDARD);
    await page.goto("/app/lists/lst_rt_kitchen/settings#routines");
    const section = page.locator('[data-section="routines"]');
    await section.locator("summary", { hasText: "New routine" }).click();
    await expect(section.getByText("Watch a field")).toHaveCount(0);
    await section.getByRole("radio", { name: /Agent checks/ }).check();
    await expect(section.getByText("Also wake on a field rule")).toHaveCount(0);

    // 2) field_watch user on a list with 0 custom fields sees no field_watch or field_trigger UI
    await signIn(page, FIELDWATCH);
    await page.goto("/app/lists/lst_rt_fw_nofields/settings#routines");
    const noFieldsSection = page.locator('[data-section="routines"]');
    await noFieldsSection.locator("summary", { hasText: "New routine" }).click();
    await expect(noFieldsSection.getByText("Watch a field")).toHaveCount(0);
    await noFieldsSection.getByRole("radio", { name: /Agent checks/ }).check();
    await expect(noFieldsSection.getByText("Also wake on a field rule")).toHaveCount(0);
  });

  test("create field_watch with 1 and 2 predicates across number, choice, date, and link fields", async ({ page }) => {
    await signIn(page, FIELDWATCH);
    await page.goto("/app/lists/lst_rt_fw_apts/settings#routines");

    const section = page.locator('[data-section="routines"]');
    // Seeded cards: active field_watch, blocked field_watch, agent_check with field_trigger
    await expect(section.locator("article")).toHaveCount(3);
    await expect(section.locator("#routine-rtn_fw_active")).toContainText("rent <= 2800 · stage is Touring");
    await expect(section.locator("#routine-rtn_fw_active")).toContainText("You get these in the app and by email, at once");

    // Create a 2-predicate field_watch (number + choice `in`) with email + at_once
    await section.locator("summary", { hasText: "New routine" }).click();
    await section.getByRole("radio", { name: /Watch a field/ }).check();

    // First predicate: number field `rent` <= 2500
    const f0 = section.locator('select[name="fw_field_0"]');
    const op0 = section.locator('select[name="fw_op_0"]');
    await expect(f0).toHaveValue("rent");
    await expect(op0.locator("option")).toHaveCount(7);
    await section.locator('input[name="fw_value_0"]').fill("2500");

    // Add second predicate: choice field `stage` `in` ["Touring", "Shortlist"]
    await section.getByRole("button", { name: "+ Add condition" }).click();
    await section.locator('select[name="fw_field_1"]').selectOption("stage");
    await section.locator('select[name="fw_op_1"]').selectOption("in");
    await section.locator('input[name="fw_values_1"][value="New"]').uncheck();
    await section.locator('input[name="fw_values_1"][value="Touring"]').check();
    await section.locator('input[name="fw_values_1"][value="Shortlist"]').check();
    // Max 2 predicates: "+ Add condition" disappears
    await expect(section.getByRole("button", { name: "+ Add condition" })).toHaveCount(0);

    await section.locator('input[name="fw_cooldown_hours"]').fill("12");
    await section.getByRole("radio", { name: /In the app and by email/ }).check();
    await section.getByLabel(/Email me at once when a field matches/).check();
    await section.getByRole("button", { name: "Make this routine" }).click();

    await expect(section.locator("article")).toHaveCount(4);
    const created1 = section.locator("article").last();
    await expect(created1).toContainText("rent <= 2500 · stage in Touring, Shortlist");
    await expect(created1).toContainText("Cooldown 12h");
    await expect(created1).toContainText("at once");

    // Create a 1-predicate field_watch on date field (`within_days`), and verify link field (`present` hides value input)
    const newRoutineFold = section.locator("details.rt-fold").last();
    if (!(await newRoutineFold.evaluate((el) => (el as HTMLDetailsElement).open))) {
      await newRoutineFold.locator("summary").first().click();
    }
    await section.getByRole("radio", { name: /Watch a field/ }).check();

    // Switch to link field -> `present` has no value/days input
    await section.locator('select[name="fw_field_0"]').selectOption("listing");
    await expect(section.locator('select[name="fw_op_0"]')).toHaveValue("present");
    await expect(section.locator('input[name="fw_value_0"]')).toHaveCount(0);
    await expect(section.locator('input[name="fw_days_0"]')).toHaveCount(0);

    // Switch to date field -> `within_days` shows days input
    await section.locator('select[name="fw_field_0"]').selectOption("move_in");
    await expect(section.locator('select[name="fw_op_0"]')).toHaveValue("within_days");
    await section.locator('input[name="fw_days_0"]').fill("14");
    await section.getByRole("radio", { name: "In the app, under For you" }).check();
    await section.getByRole("button", { name: "Make this routine" }).click();

    await expect(section.locator("article")).toHaveCount(5);
    await expect(section.locator("article").last()).toContainText("move_in within 14d");
  });

  test("attach field_trigger to agent_check and display summary on card", async ({ page }) => {
    await signIn(page, FIELDWATCH);
    await page.goto("/app/lists/lst_rt_fw_apts/settings#routines");

    const section = page.locator('[data-section="routines"]');
    // Seeded agent_check shows its attached field_trigger
    await expect(section.locator("#routine-rtn_fw_agent")).toContainText("Wakes on schedule and field match: stage is Touring");

    await section.locator("summary", { hasText: "New routine" }).click();
    await section.getByRole("radio", { name: /Agent checks/ }).check();
    await section.locator('select[name="agent_id"]').selectOption("agt_rt_fw_codex");

    await section.locator("summary", { hasText: "Also wake on a field rule" }).click();
    await section.getByLabel("Wake when an item's field matches").check();
    await section.locator('select[name="ac_wake_on"]').selectOption("field_trigger");
    await section.locator('select[name="ac_ft_field_0"]').selectOption("listing");
    await section.locator('select[name="ac_ft_op_0"]').selectOption("present");

    await section.getByRole("radio", { name: "In the app, under For you" }).check();
    await section.getByRole("button", { name: "Make this routine" }).click();

    await expect(section.locator("article")).toHaveCount(4);
    const card = section.locator("article").last();
    await expect(card).toContainText("Wakes on field match only: listing is present");
  });

  test("field_removed blocked card shows explanation, Fields link, and unblocks on restore", async ({ page }) => {
    await signIn(page, FIELDWATCH);
    await page.goto("/app/lists/lst_rt_fw_apts/settings#routines");

    const blocked = page.locator("#routine-rtn_fw_blocked");
    await expect(blocked).toBeVisible();
    await expect(blocked).toContainText("A field or choice option used by this rule was removed");
    await expect(blocked.getByRole("link", { name: "Restore in Fields" })).toHaveAttribute("href", "#fields-h");

    // Restore the removed `pet_fee` field in Fields settings -> routine unblocks
    const fieldsSec = page.locator('[data-section="fields-h"]');
    const isOpen = await fieldsSec.evaluate((el) => (el as HTMLDetailsElement).open);
    if (!isOpen) await fieldsSec.locator("summary").first().click();
    await fieldsSec.getByRole("button", { name: /Bring back/i }).click();

    await expect(blocked).not.toContainText("A field or choice option used by this rule was removed");
  });

  test("For you renders field_matched notice and Needs you renders compact item.fields above the fold at 390x844", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await signIn(page, FIELDWATCH);

    // For you on /app/activity shows the field_matched notice
    await page.goto("/app/activity");
    const forYou = page.locator('section[aria-labelledby="for-you-h"]');
    await expect(forYou).toBeVisible();
    await expect(forYou).toContainText('Matched "rent <= 2800 · stage is Shortlist": "Cedar Court garden flat"');

    // Needs you shows card 1 (question on Oak St with item.fields) and card 2 (field_matched notice on Cedar Court with item.fields)
    await page.goto("/app/needs-you");
    const card1 = page.locator(".ny-card");
    await expect(card1).toBeVisible();
    await expect(card1.locator(".ny-fields")).toContainText("Rent 2,750");
    await expect(card1.locator(".ny-fields")).toContainText("Touring");

    // Action buttons must be fully visible above the fold (within 844px viewport height) without vertical scroll
    const actionsBox1 = await card1.locator(".ny-actions").boundingBox();
    expect(actionsBox1).not.toBeNull();
    expect(actionsBox1!.y + actionsBox1!.height).toBeLessThanOrEqual(844);

    // Skip to card 2: field_matched notice card
    await card1.getByRole("link", { name: "Skip" }).click();
    await expect(card1).toContainText("Field match");
    await expect(card1).toContainText('Matched "rent <= 2800 · stage is Shortlist": "Cedar Court garden flat"');
    await expect(card1.locator(".ny-fields")).toContainText("Rent 2,600");
    await expect(card1.locator(".ny-fields")).toContainText("Shortlist");

    const actionsBox2 = await card1.locator(".ny-actions").boundingBox();
    expect(actionsBox2).not.toBeNull();
    expect(actionsBox2!.y + actionsBox2!.height).toBeLessThanOrEqual(844);
  });
});
