import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { DEMO, resetMock, signIn } from "./helpers";

const BLUEPRINTS_USER = "blueprints@example.com";
const STANDARD_ROUTINES = "routines@example.com";
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const ALL_CURATED = [
  "Apartment Hunt",
  "Vendor Quotes",
  "Price Watch",
  "Job Pipeline",
  "Deep Research",
  "Trip Planner",
  "Gift Guide",
  "Reading List",
];

test.describe("SPEC 34 Phase 3: Miniapp Blueprints & Templates Web UI @phone", () => {
  test.beforeEach(resetMock);

  test("dark isolation: /templates 404s when signed out or off; default users see no Templates nav, gallery, or Save as template", async ({ page }) => {
    // Signed out: /templates and /templates/apartment-hunt return 404 with private, no-store
    for (const path of ["/templates", "/templates/apartment-hunt"]) {
      const res = await page.goto(path);
      expect(res?.status(), `${path} signed out`).toBe(404);
      const cc = res?.headers()["cache-control"] ?? "";
      expect(cc).toContain("private");
      expect(cc).toContain("no-store");
    }

    for (const email of [DEMO, STANDARD_ROUTINES]) {
      await signIn(page, email);

      // /templates and /templates/:slug return 404 when blueprints are off
      for (const path of ["/templates", "/templates/apartment-hunt"]) {
        const res = await page.goto(path);
        expect(res?.status(), `${path} for ${email}`).toBe(404);
        const cc = res?.headers()["cache-control"] ?? "";
        expect(cc).toContain("private");
        expect(cc).toContain("no-store");
      }

      // /app has no Templates link
      await page.goto("/app");
      await expect(page.getByRole("link", { name: "Templates", exact: true })).toHaveCount(0);

      // /app/new has no templates gallery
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

    // Owner settings on a list has no Save as template section when blueprints are off
    await signIn(page, DEMO);
    await page.goto("/app/lists/lst_desk2026/settings");
    await expect(page.getByText("Save as template")).toHaveCount(0);
  });

  test("preview user sees Templates link on /app, all 8 curated templates on /templates with format filters, and live previews", async ({ page }) => {
    await signIn(page, BLUEPRINTS_USER);

    // /app shows quiet Templates link
    await page.goto("/app");
    const templatesLink = page.getByRole("link", { name: "Templates", exact: true });
    await expect(templatesLink).toBeVisible();
    await templatesLink.click();
    await expect(page).toHaveURL(/\/templates$/);

    // All 8 curated templates visible
    const curatedSec = page.locator('section[aria-labelledby="curated-templates-h"]');
    for (const name of ALL_CURATED) {
      await expect(curatedSec.getByRole("heading", { name })).toBeVisible();
    }

    // Filter by Research (?format=research)
    await page.getByRole("navigation", { name: "Filter templates by format" }).getByRole("link", { name: "Research" }).click();
    await expect(page).toHaveURL(/\/templates\?format=research$/);
    await expect(curatedSec.getByRole("heading", { name: "Deep Research" })).toBeVisible();
    await expect(curatedSec.getByRole("heading", { name: "Reading List" })).toBeVisible();
    await expect(curatedSec.getByRole("heading", { name: "Apartment Hunt" })).toHaveCount(0);

    // Live interactive preview on /templates/deep-research
    await curatedSec.getByRole("link", { name: "Deep Research" }).click();
    await expect(page).toHaveURL(/\/templates\/deep-research$/);
    await expect(page.getByRole("heading", { name: "Deep Research", level: 1 })).toBeVisible();
    await expect(page.getByText("Does an air-to-water heat pump pay back faster than air-to-air?")).toBeVisible();
    await expect(page.getByText("What's included")).toBeVisible();
    await expect(page.getByText("Check open research questions")).toBeVisible();

    // Use this template -> /app/new?blueprint=deep-research -> create working research list
    await page.getByRole("link", { name: "Use this template" }).click();
    await expect(page).toHaveURL(/\/app\/new\?blueprint=deep-research$/);
    await page.locator('input[name="follow"][value="app"]').check();
    await page.locator('input[name="include_seed_items"]').check();
    await page.getByRole("button", { name: "Create Deep Research list" }).click();
    await expect(page).toHaveURL(/\/l\/[^/?]+\?new=1$/);
    await expect(page.getByRole("heading", { name: "Deep Research" })).toBeVisible();
    await expect(page.getByText("Does an air-to-water heat pump pay back faster than air-to-air?").first()).toBeVisible();

    // Live interactive preview on /templates/apartment-hunt (Board layout)
    await page.goto("/templates/apartment-hunt");
    await expect(page.getByRole("heading", { name: "Apartment Hunt", level: 1 })).toBeVisible();
    const board = page.getByRole("navigation", { name: "Board" });
    await expect(board).toBeVisible();
    await expect(board.getByRole("region", { name: "Touring, 1" })).toBeVisible();
    await expect(board.getByRole("region", { name: "New, 1" })).toBeVisible();
  });

  test("preview user sees all 8 templates on /app/new, requires follow selection, and installs apartment-hunt with starter preference and example items", async ({ page }) => {
    await signIn(page, BLUEPRINTS_USER);
    await page.goto("/app/new");

    const blank = page.locator('section[aria-labelledby="new-h"]');
    const gallery = page.locator('section[aria-labelledby="templates-h"]');
    await expect(blank).toBeVisible();
    await expect(gallery).toBeVisible();
    await expect(gallery.getByRole("link", { name: /Or start blank/ })).toHaveCount(0);

    const browseTemplates = gallery.getByRole("link", { name: "Browse templates" });
    const browseBox = await browseTemplates.boundingBox();
    expect(browseBox).not.toBeNull();
    expect(browseBox!.height).toBeGreaterThanOrEqual(44);

    const blankBox = await blank.boundingBox();
    const galleryBox = await gallery.boundingBox();
    expect(blankBox).not.toBeNull();
    expect(galleryBox).not.toBeNull();
    const vw = page.viewportSize()!.width;
    const chooseTemplate = blank.getByRole("link", { name: /Or choose a template/ });
    if (vw >= 768) {
      expect(blankBox!.x).toBeLessThan(galleryBox!.x);
      expect(blankBox!.x + blankBox!.width).toBeLessThanOrEqual(galleryBox!.x + 1);
      expect(Math.abs(blankBox!.y - galleryBox!.y)).toBeLessThan(40);
      await expect(chooseTemplate).toBeHidden();
    } else {
      expect(blankBox!.y).toBeLessThan(galleryBox!.y);
      expect(blankBox!.y + blankBox!.height).toBeLessThanOrEqual(galleryBox!.y + 1);
      await expect(chooseTemplate).toBeVisible();
      await expect(chooseTemplate).toHaveAttribute("href", "#templates-h");
      const chooseBox = await chooseTemplate.boundingBox();
      expect(chooseBox).not.toBeNull();
      expect(chooseBox!.height).toBeGreaterThanOrEqual(44);
    }

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
    for (const name of ALL_CURATED) {
      await expect(gallery.getByRole("heading", { name })).toBeVisible();
    }
    await expect(gallery).toContainText("Board layout · 6 fields · 2 routines");
    await expect(gallery).toContainText("Sheet layout · 5 fields · 2 routines");
    await expect(gallery).toContainText("Tracker layout · 5 fields · 3 routines");

    // Select Apartment Hunt
    await gallery.getByRole("link", { name: "Apartment Hunt", exact: true }).click();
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

  test("custom template lifecycle: save from settings, preview, rename & make public, install tpl_..., and delete", async ({ page }) => {
    await signIn(page, BLUEPRINTS_USER);

    // 1. Create a list with fields, routines, and seed items
    await page.goto("/app/new?blueprint=apartment-hunt");
    await page.locator('input[name="follow"][value="app"]').check();
    await page.locator('input[name="include_seed_items"]').check();
    await page.getByRole("button", { name: "Create Apartment Hunt list" }).click();
    await expect(page).toHaveURL(/\/l\/[^/?]+\?new=1$/);
    const listId = page.url().split("/l/")[1].split("?")[0];

    // 2. Open Settings -> Save as template
    await page.goto(`/app/lists/${listId}/settings`);
    const saveSec = page.locator('[data-section="save-template-h"]');
    await expect(saveSec).toBeVisible();
    // The desktop sections expand as the page becomes interactive. Let the layout settle before tapping the summary.
    await expect(page.locator('.look-picker input[type="hidden"][name="theme"]')).toHaveCount(1);
    await saveSec.locator("summary").click();
    await expect(saveSec).toHaveJSProperty("open", true);
    await saveSec.locator('input[name="name"]').fill("My Rental Tracker");
    await saveSec.locator('input[name="tagline"]').fill("Personal rental comparison board.");
    await saveSec.locator('input[name="include_seed_items"]').check();
    await saveSec.getByRole("button", { name: "Save as template" }).click();

    await expect(saveSec.getByText(/Saved template “My Rental Tracker”/)).toBeVisible();
    const previewLink = saveSec.getByRole("link", { name: /Open template preview/ });
    const href = await previewLink.getAttribute("href");
    expect(href).toMatch(/^\/templates\/tpl_[a-z0-9]+$/);
    const tplSlug = href!.replace("/templates/", "");

    // 3. Appears in "Your templates" on /templates
    await page.goto("/templates");
    const yourSec = page.locator('section[aria-labelledby="your-templates-h"]');
    await expect(yourSec).toBeVisible();
    await expect(yourSec.getByRole("heading", { name: "My Rental Tracker" })).toBeVisible();
    await expect(yourSec).toContainText("Private");
    await expect(yourSec).toContainText("0 installs");

    // 4. Preview on /templates/tpl_..., rename, and toggle Public
    await yourSec.getByRole("link", { name: "My Rental Tracker" }).click();
    await expect(page).toHaveURL(new RegExp(`/templates/${tplSlug}$`));
    await expect(page.getByRole("heading", { name: "My Rental Tracker", level: 1 })).toBeVisible();
    await expect(page.locator(".ix-title", { hasText: "Maple St 2BR corner unit" }).first()).toBeVisible();

    const manageSec = page.locator('section[aria-labelledby="manage-template-h"]');
    await manageSec.locator('input[name="name"]').fill("Shared Rental Tracker");
    await manageSec.locator('input[name="visibility"][value="public"]').check();
    await manageSec.getByRole("button", { name: "Save changes" }).click();

    await expect(page.getByRole("heading", { name: "Shared Rental Tracker", level: 1 })).toBeVisible();
    await expect(manageSec.getByText("Shareable link")).toBeVisible();
    await expect(manageSec.locator("code")).toContainText(`/templates/${tplSlug}`);

    // 5. Install a new list from tpl_... via /app/new?blueprint=tpl_...
    await page.getByRole("link", { name: "Use this template" }).click();
    await expect(page).toHaveURL(new RegExp(`/app/new\\?blueprint=${tplSlug}$`));
    // Level 1: the page being left can still be there for a moment, with the name in a second heading too.
    await expect(page.getByRole("heading", { name: "Shared Rental Tracker", level: 1 })).toBeVisible();
    await page.locator('input[name="follow"][value="app"]').check();
    await page.locator('input[name="include_seed_items"]').check();
    await page.getByRole("button", { name: "Create Shared Rental Tracker list" }).click();
    await expect(page).toHaveURL(/\/l\/[^/?]+\?new=1$/);
    await expect(page.getByRole("heading", { name: "Shared Rental Tracker" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Board" })).toBeVisible();

    // 6. Verify install count incremented and delete custom template
    await page.goto(`/templates/${tplSlug}`);
    await expect(page.getByText("1 install")).toBeVisible();
    const manageAfter = page.locator('section[aria-labelledby="manage-template-h"]');
    await manageAfter.getByText("Delete template…").click();
    await manageAfter.getByRole("button", { name: "Yes, delete template" }).click();
    await expect(page).toHaveURL(/\/templates$/);
    await expect(page.getByText("Shared Rental Tracker")).toHaveCount(0);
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

  test("WCAG 2.2 AA axe checks in light and dark mode on /templates, /templates/apartment-hunt, /app/new, and settings", async ({ page }) => {
    await signIn(page, BLUEPRINTS_USER);

    // Create a list so we can audit its settings page with Save as template visible
    await page.goto("/app/new?blueprint=apartment-hunt");
    await page.locator('input[name="follow"][value="app"]').check();
    await page.getByRole("button", { name: "Create Apartment Hunt list" }).click();
    await expect(page).toHaveURL(/\/l\/[^/?]+\?new=1$/);
    const listId = page.url().split("/l/")[1].split("?")[0];

    const paths = ["/templates", "/templates/apartment-hunt", "/app/new", `/app/lists/${listId}/settings`];
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      for (const path of paths) {
        await page.goto(path);
        if (path.endsWith("/settings")) {
          const sec = page.locator('[data-section="save-template-h"]');
          if (!(await sec.getAttribute("open"))) await sec.locator("summary").click();
        }
        const result = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
        const summary = result.violations.map(
          (v) => `${v.id}: ${v.nodes.length} × ${v.help} (${v.nodes[0]?.target.join(" ")})`,
        );
        expect(summary, `${scheme} ${path}\n${summary.join("\n")}`).toEqual([]);
      }
    }
  });
});
