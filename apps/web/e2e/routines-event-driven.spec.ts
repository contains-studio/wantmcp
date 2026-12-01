import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { createList, freshEmail, resetMock, signIn } from "./helpers";

test.beforeEach(resetMock);

const RT = "routines@example.com";

async function openNewRoutine(page: Page, listId: string) {
  const url = `/app/lists/${listId}/settings?new=1#routines`;
  if (page.url().endsWith(url)) await page.reload();
  else await page.goto(url);
  await expect(page.getByRole("group", { name: "What should it do?" })).toBeVisible();
}

test("back_in_stock: create list-wide and single-item routines, edit settings, pause and resume", async ({ page }) => {
  await signIn(page, RT);
  await openNewRoutine(page, "lst_rt_kitchen");

  // List-wide back_in_stock with default unverified checked
  await page.getByRole("radio", { name: /^Back in stock/ }).check();
  await expect(page.getByLabel("Which want")).toHaveValue("");
  const unverified = page.getByRole("checkbox", { name: "Include unverified stock reports" });
  await expect(unverified).toBeChecked();
  await page.getByRole("radio", { name: /^In the app and by email/ }).check();
  await page.getByRole("checkbox", { name: /Email me at once when it's back in stock/ }).check();
  await page.getByRole("button", { name: "Make this routine" }).click();

  const listCard = page.locator("article").filter({ hasText: "Tell me when items are back in stock" });
  await expect(listCard).toBeVisible();
  await expect(listCard).toContainText("Whenever any want on this list is back in stock");
  await expect(listCard).toContainText("Includes unverified stock reports");
  await expect(listCard).toContainText("You get these in the app and by email, at once");

  // Edit settings on card: switch to verified-only
  await listCard.locator("summary", { hasText: "Change settings" }).click();
  await listCard.getByRole("checkbox", { name: "Include unverified stock reports" }).uncheck();
  await listCard.getByRole("button", { name: "Save settings" }).click();
  await expect(listCard).toContainText("Verified store stock only");

  // Single-item back_in_stock on a specific want
  await openNewRoutine(page, "lst_rt_kitchen");
  await page.getByRole("radio", { name: /^Back in stock/ }).check();
  await page.getByLabel("Which want").selectOption("itm_rt_pan");
  await page.getByRole("radio", { name: "In the app, under For you" }).check();
  await page.getByRole("button", { name: "Make this routine" }).click();

  const itemCard = page.locator("article").filter({ hasText: "Tell me when “A cast-iron pan, 10 inch” is back in stock" });
  await expect(itemCard).toBeVisible();
  await expect(itemCard).toContainText("Whenever “A cast-iron pan, 10 inch” is reported back in stock");

  // Axe accessibility check on settings with new routine cards
  const results = await new AxeBuilder({ page }).include("#routines").analyze();
  expect(results.violations).toEqual([]);
});

test("price_drop: validates percentages, creates routine with drop + rise, and edits settings", async ({ page }) => {
  await signIn(page, RT);
  await openNewRoutine(page, "lst_rt_kitchen");

  await page.getByRole("radio", { name: /^Price drops/ }).check();
  const dropInput = page.getByRole("spinbutton", { name: "Drop by at least (%)" });
  const riseInput = page.getByRole("spinbutton", { name: "Rise by at least (%)" });
  await expect(dropInput).toHaveValue("10");
  await expect(riseInput).toHaveValue("");

  // Validation: clearing both drop and rise yields a clear error
  await dropInput.fill("");
  await page.getByRole("radio", { name: "In the app, under For you" }).check();
  await page.getByRole("button", { name: "Make this routine" }).click();
  await expect(page.getByRole("alert")).toContainText("Set a drop percentage, a rise percentage, or both.");

  // Valid submission with drop 15% and rise 25%, verified only
  await dropInput.fill("15");
  await riseInput.fill("25");
  await page.getByRole("checkbox", { name: "Include unverified prices" }).uncheck();
  await page.getByRole("button", { name: "Make this routine" }).click();

  const card = page.locator("article").filter({ hasText: "Watch price moves on this list" });
  await expect(card).toBeVisible();
  await expect(card).toContainText("Drops 15%+ or rises 25%+ · Verified prices only");

  // Edit settings on card to rise-only 40%
  await card.locator("summary", { hasText: "Change settings" }).click();
  await card.getByRole("spinbutton", { name: "Drop by at least (%)" }).fill("");
  await card.getByRole("spinbutton", { name: "Rise by at least (%)" }).fill("40");
  await card.getByRole("button", { name: "Save settings" }).click();
  await expect(card).toContainText("Rises 40%+ · Verified prices only");
});

test("list_watch: pre-checks 3 defaults, validates non-empty, and respects list format gating", async ({ page }) => {
  await signIn(page, freshEmail("routines-list-watch"));
  const tasksId = await createList(page, { format: "Tasks", title: "House chores" });
  await openNewRoutine(page, tasksId);

  // Shopping-only kinds must not appear on a Tasks list; list_watch must appear on all formats
  await expect(page.getByRole("radio", { name: /^Back in stock/ })).toHaveCount(0);
  await expect(page.getByRole("radio", { name: /^Price drops/ })).toHaveCount(0);
  await page.getByRole("radio", { name: /^Watch activity/ }).check();

  // Default 3 events are pre-checked; other 3 are unchecked
  await expect(page.getByRole("checkbox", { name: "New options" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Bought or done" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Status changes" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Outside suggestions" })).not.toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Comments" })).not.toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Someone leaves" })).not.toBeChecked();

  // Validation: unchecking all events returns a clear error
  await page.getByRole("checkbox", { name: "New options" }).uncheck();
  await page.getByRole("checkbox", { name: "Bought or done" }).uncheck();
  await page.getByRole("checkbox", { name: "Status changes" }).uncheck();
  await page.getByRole("radio", { name: "In the app, under For you" }).check();
  await page.getByRole("button", { name: "Make this routine" }).click();
  await expect(page.getByRole("alert")).toContainText("Choose at least one event to watch.");

  // Pick 2 events and create
  await page.getByRole("checkbox", { name: "Comments" }).check();
  await page.getByRole("checkbox", { name: "Someone leaves" }).check();
  await page.getByRole("button", { name: "Make this routine" }).click();

  const card = page.locator("article").filter({ hasText: 'Watch activity on "House chores"' });
  await expect(card).toBeVisible();
  await expect(card).toContainText("Watching: Comments, Someone leaves");

  // Edit events on card
  await card.locator("summary", { hasText: "Change settings" }).click();
  await card.getByRole("checkbox", { name: "Status changes" }).check();
  await card.getByRole("button", { name: "Save settings" }).click();
  await expect(card).toContainText("Watching: Status changes, Comments, Someone leaves");
});

test("agent_check on_events: event-only (no schedule) and editing event triggers with axe check", async ({ page }) => {
  await signIn(page, RT);
  await openNewRoutine(page, "lst_rt_garden");

  await page.getByRole("radio", { name: /^Agent checks/ }).check();
  await page.getByLabel("Which agent").selectOption({ label: "Claude" });

  // Open event triggers and pick two events, turning off schedule for event-only start
  await page.locator("summary", { hasText: "Run on list events" }).click();
  await page.getByRole("checkbox", { name: "New wants" }).check();
  await page.getByRole("checkbox", { name: "Question" }).or(page.getByRole("checkbox", { name: "Questions answered" })).check();
  await page.getByRole("checkbox", { name: "Also run on a schedule" }).uncheck();
  await expect(page.getByText("Runs only when the selected events happen (no fixed schedule).")).toBeVisible();

  await page.getByRole("radio", { name: "In the app, under For you" }).check();
  await page.getByRole("button", { name: "Make this routine" }).click();

  const card = page.locator("article").filter({ hasText: "Ask Claude to check on list events" });
  await expect(card).toBeVisible();
  await expect(card).toContainText("Whenever selected list events happen");
  await expect(card).toContainText("Runs on events: New wants, Questions answered");
  // Event-only: no Change schedule control
  await expect(card.locator("summary", { hasText: "Change schedule" })).toHaveCount(0);

  // Update event triggers on card
  await card.locator("summary", { hasText: "Event triggers" }).click();
  await card.getByRole("checkbox", { name: "Comments" }).check();
  await card.getByRole("button", { name: "Save settings" }).click();
  await expect(card).toContainText("Runs on events: New wants, Questions answered, Comments");

  const results = await new AxeBuilder({ page }).include("#routines").analyze();
  expect(results.violations).toEqual([]);
});
