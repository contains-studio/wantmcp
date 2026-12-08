import { expect, test } from "@playwright/test";
import { createList, DEMO, freshEmail, resetMock, signIn } from "./helpers";

const RT = "routines@example.com";

test.beforeAll(async () => {
  await resetMock();
});

test("account Notion connect, import database to list, export list back, and disconnect", async ({ page }) => {
  const email = freshEmail("notion-flow");
  await signIn(page, email);

  // 1. Account: connect with an internal integration token & check connection.
  await page.goto("/app/account#notion");
  const notionSection = page.locator("#notion");
  await expect(notionSection).toBeVisible();
  await notionSection.getByText("Or connect with an internal integration token").click();
  await notionSection.getByLabel("Internal integration token").fill("ntn_e2e_secret_4321");
  await notionSection.getByRole("button", { name: "Connect Notion" }).click();
  await expect(notionSection).toContainText("Connected");
  await expect(notionSection).toContainText("Personal Studio");
  await expect(notionSection).toContainText("ends in 4321");

  await notionSection.getByRole("button", { name: "Check connection" }).click();
  await expect(notionSection).toContainText("Notion connection looks good.");

  // 2. /app/new offers Import from Notion and navigates to the importer.
  await page.goto("/app/new");
  await expect(page.getByRole("heading", { name: "Or import from Notion" })).toBeVisible();
  await page.getByRole("link", { name: "Import from Notion" }).click();
  await expect(page).toHaveURL(/\/app\/import\/notion/);

  // 3. Pick a Notion database, inspect preview & columns, import into a new list.
  await page.getByRole("link", { name: /Home Setup Wishlist/ }).click();
  await expect(page.getByRole("heading", { name: /Review & import “Home Setup Wishlist”/ })).toBeVisible();
  await expect(page.getByText("Herman Miller Sayl Desk Chair")).toBeVisible();
  await page.locator('input[name="title"]').fill("E2E Notion Hardware List");
  await page.getByRole("button", { name: "Import into Want list" }).click();

  await expect(page).toHaveURL(/\/l\/lst_/);
  await expect(page.getByRole("heading", { name: "E2E Notion Hardware List" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Herman Miller Sayl Desk Chair" })).toBeVisible();

  // 4. List settings: Export this list to Notion under Projects Hub.
  const listId = page.url().split("/l/")[1].split(/[?#]/)[0];
  await page.goto(`/app/lists/${listId}/settings#notion-export-h`);
  const exportSection = page.locator('[data-section="notion-export-h"]');
  await expect(exportSection).toHaveAttribute("open", "");
  await exportSection.locator('select[name="parent_page_id"]').selectOption("pg_projects_hub");
  await exportSection.locator('input[name="title"]').fill("E2E Exported Hardware");
  await exportSection.getByRole("button", { name: "Export to Notion" }).click();
  await expect(exportSection).toContainText("Exported 3 items to Notion");
  await expect(exportSection.getByRole("link", { name: /Open “E2E Exported Hardware” in Notion/ })).toHaveAttribute(
    "href",
    /^https:\/\/www\.notion\.so\//,
  );

  // 5. Account: disconnect cleans up cleanly.
  await page.goto("/app/account#notion");
  await page.locator("#notion summary", { hasText: "Disconnect Notion" }).click();
  await page.locator("#notion").getByRole("button", { name: "Yes, disconnect" }).click();
  await expect(page.locator("#notion")).not.toContainText("ends in 4321");
  await expect(page.locator("#notion").getByRole("button", { name: "Connect with Notion" })).toBeVisible();
});

test("notion_sync routine: create on a list, sync now, and verify dark account stays clean", async ({ page }) => {
  // Routines user creates a notion_sync routine on a list.
  await signIn(page, RT);
  await page.goto("/app/account#notion");
  const notionSection = page.locator("#notion");
  if (!(await notionSection.getByText("Connected", { exact: true }).isVisible())) {
    await notionSection.getByText("Or connect with an internal integration token").click();
    await notionSection.getByLabel("Internal integration token").fill("ntn_e2e_routines_7777");
    await notionSection.getByRole("button", { name: "Connect Notion" }).click();
    await expect(notionSection).toContainText("Connected");
  }

  const listId = await createList(page, { format: "Tasks", title: "Notion Sync Routine E2E" });
  await page.goto(`/app/lists/${listId}/settings#routines`);
  const routinesSection = page.locator('[data-section="routines"]');
  await expect(routinesSection).toHaveAttribute("open", "");
  await routinesSection.locator('summary', { hasText: "New routine" }).click();
  await routinesSection.getByRole("radio", { name: /^Sync with Notion/ }).check();
  await routinesSection.locator('select[name="notion_target"]').selectOption("data_source:ds_home_wishlist");
  await routinesSection.getByRole("radio", { name: /^Two-way sync/ }).check();
  await routinesSection.getByRole("button", { name: "Make this routine" }).click();

  await expect(routinesSection).toContainText("Sync with Notion");
  await expect(routinesSection).toContainText("Home Setup Wishlist");
  await routinesSection.getByRole("button", { name: /^Sync now/ }).click();
  await expect(routinesSection).toContainText(/Synced .* synced with Notion/);

  // Non-routines demo account keeps /app/account free of routine copy even with Notion visible.
  await signIn(page, DEMO);
  await page.goto("/app/account");
  await expect(page.locator("#notion")).toBeVisible();
  await expect(page.locator("main")).not.toContainText(/routine|Exa key|Notifications|Time zone/i);
});
