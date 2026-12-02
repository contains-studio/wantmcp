import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { createList, freshEmail, resetMock, signIn } from "./helpers";

test.beforeAll(resetMock);

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

function isoDayOffset(days: number): string {
  const d = new Date(Date.now() + days * 86_400_000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

async function createAgendaList(page: Page, title: string): Promise<string> {
  const id = await createList(page, { format: "Tasks", title });
  // Switch list look to Agenda in settings
  await page.goto(`/app/lists/${id}/settings#theme-h`);
  const look = page.locator("[data-section='theme-h']");
  await look.locator("label.look-opt", { has: page.getByRole("radio", { name: /^Agenda\b/ }) }).click();
  await look.getByRole("button", { name: "Save", exact: true }).click();
  await expect(look.getByText("Saved.", { exact: true })).toBeVisible();
  await page.goto(`/l/${id}`);
  await expect(page.locator(".themed.tpl-agenda")).toBeVisible();
  return id;
}

async function addAgendaTask(page: Page, text: string, opts: { due?: string; category?: string; notes?: string } = {}) {
  const form = page.locator("#add-item form");
  if (opts.due || opts.category || opts.notes) {
    const details = form.locator("details.ag-add-disclosure");
    if (!(await details.evaluate((el) => (el as HTMLDetailsElement).open))) {
      await details.locator("> summary").click();
    }
    if (opts.due) await form.locator('input[name="due_at"]').fill(opts.due);
    if (opts.category) await form.locator('select[name="field_category"]').selectOption(opts.category);
    if (opts.notes) await form.locator('textarea[name="details"]').fill(opts.notes);
  }
  await form.locator('input[name="text"]').fill(text);
  await form.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.locator(".ag-row-title", { hasText: text })).toBeVisible();
}

test("Agenda layout: date headline, zero progress/%, only To Do & Calendar tabs, buckets, filters, panel, and non-destructive Clear done", async ({ page }) => {
  await signIn(page, freshEmail("agenda-full"));
  const id = await createAgendaList(page, "Daily Agenda");

  // 1. Date headline present & zero progress bar / zero % completion text.
  const h1 = page.locator(".themed.tpl-agenda h1.list-title");
  await expect(h1).toBeVisible();
  await expect(h1).toHaveText(/^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), [A-Z][a-z]+ \d{1,2}$/);
  await expect(page.locator(".themed.tpl-agenda .list-title-mark")).toHaveCount(0);
  await expect(page.locator(".themed.tpl-agenda")).not.toContainText("%");

  // 2. Only two tabs visible: To Do and Calendar (switch to Calendar and back).
  const tabs = page.locator('.themed.tpl-agenda nav[aria-label="List view"] .view-tab');
  await expect(tabs).toHaveText(["To Do", "Calendar"]);
  await tabs.filter({ hasText: "Calendar" }).click();
  await expect(page).toHaveURL(/\?view=calendar/);
  await expect(page.locator(".cal-view")).toBeVisible();
  await tabs.filter({ hasText: "To Do" }).click();
  await expect(page).toHaveURL(new RegExp(`/l/${id}$`));

  // 3. Add a choice field ("category") via settings so category pills & dropdown appear.
  await page.goto(`/app/lists/${id}/settings#fields-h`);
  const fieldsSection = page.locator("[data-section='fields-h']");
  if (await fieldsSection.count()) {
    if (!(await fieldsSection.evaluate((d) => (d as HTMLDetailsElement).open))) {
      await fieldsSection.locator("> summary").click();
    }
    const nameInput = fieldsSection.locator('input[name="key"], input[name="name"]').first();
    if (await nameInput.isVisible()) {
      await nameInput.fill("category");
      const optsInput = fieldsSection.locator('input[name="options"]');
      if (await optsInput.isVisible()) await optsInput.fill("Errands, Phone calls, Gifts");
      await fieldsSection.getByRole("button", { name: /Add/i }).click();
      await expect(fieldsSection).toContainText(/Category/i);
    }
  }
  await page.goto(`/l/${id}`);

  const hasCatField = (await page.locator('select[name="field_category"]').count()) > 0;
  const todayStr = isoDayOffset(0);
  const tomorrowStr = isoDayOffset(1);
  const weekStr = isoDayOffset(3);

  // 4. Quick-add tasks across TODAY, TOMORROW, THIS WEEK.
  await addAgendaTask(page, "Buy rain boots for Nico", { due: todayStr, ...(hasCatField ? { category: "Errands" } : {}) });
  await addAgendaTask(page, "Call vet for dental cleaning", { due: tomorrowStr, ...(hasCatField ? { category: "Phone calls" } : {}) });
  await addAgendaTask(page, "Share Christmas gift list", { due: weekStr, ...(hasCatField ? { category: "Gifts" } : {}) });

  await expect(page.locator(".ag-group-head", { hasText: /^TODAY/ })).toBeVisible();
  await expect(page.locator(".ag-group-head", { hasText: /^TOMORROW/ })).toBeVisible();
  await expect(page.locator(".ag-group-head", { hasText: /^THIS WEEK/ })).toBeVisible();

  // 5. Filter pills: All, Today (1), Upcoming, Done.
  await page.getByRole("button", { name: "Today (1)" }).click();
  await expect(page.locator(".ag-row-title")).toHaveText(["Buy rain boots for Nico"]);

  await page.getByRole("button", { name: "Upcoming" }).click();
  await expect(page.locator(".ag-row-title")).toHaveText(["Call vet for dental cleaning", "Share Christmas gift list"]);

  await page.getByRole("button", { name: "All" }).click();
  await expect(page.locator(".ag-row-title")).toHaveCount(3);

  // 6. Live search & category dropdown.
  const search = page.getByRole("searchbox", { name: /Search tasks/i });
  await search.fill("dental");
  await expect(page.locator(".ag-row-title")).toHaveText(["Call vet for dental cleaning"]);
  await search.fill("");
  await expect(page.locator(".ag-row-title")).toHaveCount(3);

  if (hasCatField) {
    const catSelect = page.getByRole("combobox", { name: /Filter by Category/i });
    await catSelect.selectOption("Gifts");
    await expect(page.locator(".ag-row-title")).toHaveText(["Share Christmas gift list"]);
    await catSelect.selectOption("");
    await expect(page.locator(".ag-row-title")).toHaveCount(3);
  }

  // 7. Open an item detail panel via › chevron link and close it.
  await page.locator(".ag-row-link", { hasText: "Buy rain boots for Nico" }).click();
  await expect(page.locator(".ix-panel .item-section:target")).toBeVisible();
  await expect(page.locator(".ix-panel .item-section:target .item-title")).toContainText("Buy rain boots for Nico");
  await page.locator(".ix-panel .item-section:target .ix-close").click();

  // 8. Check off a task -> Clear done (1) archives non-destructively (not deleted!).
  await page.getByRole("checkbox", { name: /Mark “Buy rain boots for Nico” done/ }).click();
  const clearBtn = page.getByRole("button", { name: "Clear done (1)" });
  await expect(clearBtn).toBeVisible();
  await clearBtn.click();

  // Removed from default To Do view, status note confirms archive without deletion.
  await expect(page.locator(".ag-row-title", { hasText: "Buy rain boots for Nico" })).toHaveCount(0);
  await expect(page.locator(".ag-status-note")).toContainText("Archived 1 done task");

  // Preserved when queried under ?status=archived!
  await page.goto(`/l/${id}?status=archived`);
  await expect(page.locator(".ag-archived-banner")).toContainText("Showing archived tasks");
  await expect(page.locator(".ag-row-title", { hasText: "Buy rain boots for Nico" })).toBeVisible();
  await expect(page.locator(".ag-row", { hasText: "Buy rain boots for Nico" })).toContainText("Archived");
});

test("Agenda at 390px phone: >=44px coarse targets, zero horizontal overflow, and axe AA light & dark @phone-only", async ({ browser }) => {
  for (const colorScheme of ["light", "dark"] as const) {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      colorScheme,
    });
    const page = await ctx.newPage();
    await signIn(page, freshEmail(`agenda-phone-${colorScheme}`));
    const id = await createAgendaList(page, `Phone Agenda ${colorScheme}`);
    await addAgendaTask(page, "Buy Kamik Stomp rain boots for Nico — big kid size 5", { due: isoDayOffset(0) });
    await addAgendaTask(page, "Call SFSPCA for Taco — dental cleaning", { due: isoDayOffset(1) });
    await addAgendaTask(page, "Create and share Christmas gift list", { due: isoDayOffset(3) });

    // Zero horizontal overflow
    expect(await sideways(page), `${colorScheme} sideways scroll`).toBeLessThanOrEqual(0);

    // 44px touch targets on tabs, add button, filter pills
    for (const loc of [
      page.locator(".themed.tpl-agenda .view-tab").first(),
      page.locator(".themed.tpl-agenda .view-tab").nth(1),
      page.locator(".themed.tpl-agenda .ag-add-btn"),
      page.locator(".themed.tpl-agenda .ag-filter-pill").first(),
    ]) {
      const box = (await loc.boundingBox())!;
      expect(Math.round(box.height), `${colorScheme} target height`).toBeGreaterThanOrEqual(44);
    }

    // Zero % / progress bar
    await expect(page.locator(".themed.tpl-agenda")).not.toContainText("%");

    // WCAG 2.2 AA axe audit
    const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    const violations = result.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help} (${v.nodes[0]?.target.join(" ")})`);
    expect(violations, `Agenda phone ${colorScheme}`).toEqual([]);

    await ctx.close();
  }
});
