import { expect, test } from "@playwright/test";
import { DEMO, resetMock, signIn } from "./helpers";

const BLUEPRINTS_USER = "blueprints@example.com";
const STANDARD_ROUTINES = "routines@example.com";

test.describe("SPEC 34 Phase 3: Miniapp Blueprints Web UI @phone", () => {
  test.beforeEach(resetMock);

  test("dark isolation: default users see zero templates on /app/new and ?new=blueprint: is ignored on /app/preferences", async ({ page }) => {
    for (const email of [DEMO, STANDARD_ROUTINES]) {
      await signIn(page, email);

      await page.goto("/app/new");
      await expect(page.getByRole("heading", { name: "New list" })).toBeVisible();
      await expect(page.getByText("Start from a template")).toHaveCount(0);
      await expect(page.getByText("Apartment Hunt")).toHaveCount(0);

      // Direct query parameter while dark still renders the standard blank list form
      await page.goto("/app/new?blueprint=apartment-hunt");
      await expect(page.getByRole("heading", { name: "New list" })).toBeVisible();
      await expect(page.getByText("What gets created")).toHaveCount(0);

      // Preference starter deep link is ignored while dark
      await page.goto("/app/preferences?new=blueprint:apartment-hunt");
      await expect(page.getByRole("heading", { name: "New preference" })).toHaveCount(0);
      await expect(page.locator('input[name="title"]')).toHaveCount(0);
    }
  });

  test("preview user sees all 4 templates, requires follow selection, and installs apartment-hunt with starter preference and example items", async ({ page }) => {
    await signIn(page, BLUEPRINTS_USER);
    await page.goto("/app/new");

    const gallery = page.locator('section[aria-labelledby="templates-h"]');
    await expect(gallery).toBeVisible();
    const startBlank = gallery.getByRole("link", { name: /Or start blank/ });
    const startBlankBox = await startBlank.boundingBox();
    expect(startBlankBox).not.toBeNull();
    expect(startBlankBox!.height).toBeGreaterThanOrEqual(44);
    for (const name of ["Apartment Hunt", "Vendor Quotes", "Price Watch", "Job Pipeline"]) {
      await expect(gallery.getByRole("heading", { name })).toBeVisible();
    }
    await expect(gallery).toContainText("Board layout · 6 fields · 2 routines");
    await expect(gallery).toContainText("Sheet layout · 5 fields · 2 routines");
    await expect(gallery).toContainText("Tracker layout · 5 fields · 3 routines");

    // Select Apartment Hunt
    await gallery.getByRole("link", { name: /Apartment Hunt/ }).click();
    await expect(page).toHaveURL(/\/app\/new\?blueprint=apartment-hunt$/);
    const allTemplates = page.getByRole("link", { name: /All templates/ });
    const allTemplatesBox = await allTemplates.boundingBox();
    expect(allTemplatesBox).not.toBeNull();
    expect(allTemplatesBox!.height).toBeGreaterThanOrEqual(44);
    await expect(page.getByRole("heading", { name: "Apartment Hunt" })).toBeVisible();
    await expect(page.getByText("What gets created")).toBeVisible();
    await expect(page.getByText("Board (grouped by stage)")).toBeVisible();
    await expect(page.getByText("Tour · Maybe · Pass")).toBeVisible();
    await expect(page.locator('input[name="title"]')).toHaveValue("Apartment Hunt");

    // Nothing preselected for follow
    const appRadio = page.locator('input[name="follow"][value="app"]');
    const emailRadio = page.locator('input[name="follow"][value="email"]');
    await expect(appRadio).not.toBeChecked();
    await expect(emailRadio).not.toBeChecked();

    // Attempting submit without choosing follow stays on the install page
    await page.getByRole("button", { name: "Create Apartment Hunt list" }).click();
    await expect(page).toHaveURL(/\/app\/new\?blueprint=apartment-hunt$/);

    // Choose follow + optional starter preference + example items
    await appRadio.check();
    await page.locator('input[name="add_starter_skill"]').check();
    await page.locator('input[name="include_seed_items"]').check();
    await page.getByRole("button", { name: "Create Apartment Hunt list" }).click();

    await expect(page).toHaveURL(/\/l\/[^/?]+\?new=1$/);
    const listId = page.url().split("/l/")[1].split("?")[0];

    // Lands on Board layout with stage columns, fields, seed items, and reactions
    await expect(page.getByRole("heading", { name: "Apartment Hunt" })).toBeVisible();
    const board = page.getByRole("navigation", { name: "Board" });
    await expect(board).toBeVisible();
    await expect(board.getByRole("region", { name: "Touring, 1" })).toBeVisible();
    await expect(board.getByRole("region", { name: "New, 1" })).toBeVisible();
    await expect(page.locator(".ix-title", { hasText: "Maple St 2BR corner unit" }).first()).toBeVisible();
    await expect(page.locator(".ix-title", { hasText: "Parkside 1BR + den" }).first()).toBeVisible();
    // Open an item card to verify reactions and fields
    await board.getByRole("link", { name: /Maple St 2BR corner unit/ }).click();
    await expect(page.getByRole("button", { name: "Tour" }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Maybe" }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Pass" }).first()).toBeVisible();

    // Routines created on list settings
    await page.goto(`/app/lists/${listId}/settings#routines`);
    const routinesSec = page.locator('[data-section="routines"]');
    await expect(routinesSec.locator("article")).toHaveCount(2);
    await expect(routinesSec).toContainText("Check apartment listings weekly");
    await expect(routinesSec).toContainText("Remind me before tour and application deadlines");

    // Starter preference created on /app/preferences
    await page.goto("/app/preferences");
    await expect(page.getByText("How I hunt for apartments")).toBeVisible();
  });

  test("installing price-watch without Exa key creates paused web search, field_watch with at_once, and agent_check", async ({ page }) => {
    await signIn(page, BLUEPRINTS_USER);
    await page.goto("/app/new?blueprint=price-watch");

    await expect(page.getByRole("heading", { name: "Price Watch" })).toBeVisible();
    await expect(page.getByText("Starts paused until you save an Exa key in Account settings.")).toBeVisible();

    // Select email follow -> at_once checkbox appears for field_watch
    await page.locator('input[name="follow"][value="email"]').check();
    const atOnce = page.locator('input[name="at_once"]');
    await expect(atOnce).toBeVisible();
    await atOnce.check();

    await page.getByRole("button", { name: "Create Price Watch list" }).click();
    await expect(page).toHaveURL(/\/l\/[^/?]+\?new=1$/);
    const listId = page.url().split("/l/")[1].split("?")[0];

    await page.goto(`/app/lists/${listId}/settings#routines`);
    const routinesSec = page.locator('[data-section="routines"]');
    await expect(routinesSec.locator("article")).toHaveCount(3);
    await expect(routinesSec).toContainText("Recheck watched prices");
    await expect(routinesSec).toContainText("Alert when a watched item drops under $250");
    await expect(routinesSec).toContainText("at once");
    await expect(routinesSec).toContainText("Search the web for better deals");
    await expect(routinesSec).toContainText("Paused");
  });

  test("/app/preferences?new=blueprint:job-pipeline opens editor with starter title, description, and example template", async ({ page }) => {
    await signIn(page, BLUEPRINTS_USER);
    await page.goto("/app/preferences?new=blueprint:job-pipeline");

    await expect(page.getByRole("heading", { name: "New preference" })).toBeVisible();
    await expect(page.locator('input[name="title"]')).toHaveValue("How I evaluate job openings");
    await expect(page.locator('input[name="description"]')).toHaveValue("Whenever you research roles or track job applications for me");
    const body = page.locator('textarea[name="body"]');
    await expect(body).toHaveValue("");
    await expect(body).toHaveAttribute("placeholder", /Senior or Staff Product Engineer/);
    await expect(page.getByRole("button", { name: "Start from the example" })).toBeVisible();

    // Unknown blueprint slug safely ignores without opening editor
    await page.goto("/app/preferences?new=blueprint:unknown-slug");
    await expect(page.getByRole("heading", { name: "New preference" })).toHaveCount(0);
  });
});
