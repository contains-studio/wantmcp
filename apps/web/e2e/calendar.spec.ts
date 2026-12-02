import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { addItem, createList, DEMO, freshEmail, resetMock, signIn } from "./helpers";

test.beforeEach(resetMock);

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test("undated list does not show the List | Calendar tab switcher", async ({ page }) => {
  await signIn(page, freshEmail("cal-undated"));
  await createList(page, { format: "Tasks", title: "Undated chores" });
  await addItem(page, "Buy lightbulbs");
  await expect(page.getByRole("navigation", { name: "List view" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Calendar", exact: true })).toHaveCount(0);
});

test("dated and timed list shows Calendar tab, timed chips, month nav, and opens list anchor", async ({ page }) => {
  await signIn(page, freshEmail("cal-dated"));
  await createList(page, { format: "Tasks", title: "Release checklist" });

  // Add an undated item first -> still no Calendar tab
  await addItem(page, "Write changelog");
  await expect(page.getByRole("navigation", { name: "List view" })).toHaveCount(0);

  // Add a timed item via AddItem form
  const add = page.locator("#add-item");
  await add.locator('input[name="text"]').fill("Deploy production");
  await add.locator("details summary").click();
  await add.locator('input[name="due_at"]').fill("2026-12-15");
  await add.locator('input[name="due_time"]').fill("14:30");
  await add.getByRole("button", { name: /^Add / }).click();
  await expect(page.getByRole("heading", { name: "Deploy production" })).toBeVisible();
  const skip = add.getByRole("button", { name: "Skip" });
  if (await skip.isVisible()) await skip.click();

  // DueChip shows the time
  const deploySection = page.locator(".item-section").filter({ hasText: "Deploy production" });
  await expect(deploySection.locator(".chip")).toContainText(/2:30\s*PM/i);

  // Add a date-only item on the same month
  await add.locator('input[name="text"]').fill("Send announcement");
  await add.locator('input[name="due_at"]').fill("2026-12-18");
  await add.locator('input[name="due_time"]').fill("");
  await add.getByRole("button", { name: /^Add / }).click();
  await expect(page.getByRole("heading", { name: "Send announcement" })).toBeVisible();
  if (await skip.isVisible()) await skip.click();

  // List | Calendar tab switcher is now visible
  const nav = page.getByRole("navigation", { name: "List view" });
  await expect(nav).toBeVisible();
  await nav.getByRole("link", { name: "Calendar" }).click();
  await expect(page).toHaveURL(/\?view=calendar/);
  await expect(page.locator("#cal-month-h")).toHaveText("December 2026");

  // Desktop grid shows timed item with time badge and date-only item
  const day15 = page.locator('.cal-cell[data-day="2026-12-15"]');
  await expect(day15).toContainText("Deploy production");
  await expect(day15.locator(".cal-event-time")).toContainText(/2:30\s*PM/i);

  const day18 = page.locator('.cal-cell[data-day="2026-12-18"]');
  await expect(day18).toContainText("Send announcement");

  // Quiet undated-items note
  await expect(page.locator(".cal-undated")).toContainText("1 undated item");

  // Month navigation: Next -> Jan 2027, Prev -> Dec 2026, Today -> current month
  await page.getByRole("link", { name: /Next month/ }).click();
  await expect(page).toHaveURL(/month=2027-01/);
  await expect(page.locator("#cal-month-h")).toHaveText("January 2027");

  await page.getByRole("link", { name: /Previous month/ }).click();
  await expect(page).toHaveURL(/month=2026-12/);
  await expect(page.locator("#cal-month-h")).toHaveText("December 2026");

  await page.getByRole("link", { name: "Today", exact: true }).click();
  await expect(page).toHaveURL(/view=calendar&month=\d{4}-\d{2}/);

  // Navigate back to Dec 2026 and click the item to jump to List view anchor
  await page.goto(`${page.url().split("?")[0]}?view=calendar&month=2026-12`);
  await day15.getByRole("link", { name: /Deploy production/ }).click();
  await expect(page).toHaveURL(/\?view=list#itm_/);
  await expect(page.getByRole("heading", { name: "Deploy production" })).toBeVisible();
});

test("custom date fields appear in Calendar view", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/l/lst_remodel");
  const nav = page.getByRole("navigation", { name: "List view" });
  await expect(nav).toBeVisible();
  await nav.getByRole("link", { name: "Calendar" }).click();
  await expect(page).toHaveURL(/\?view=calendar/);
  // Remodel list has seeded `visit` date custom fields
  await expect(page.locator(".cal-desktop .cal-tag", { hasText: "Visit" }).first()).toBeVisible();
});

test("calendar view has no axe WCAG 2.2 AA violations in light and dark modes @phone", async ({ page }) => {
  await signIn(page, DEMO);
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/l/lst_tasks?view=calendar");
    await expect(page.locator("#cal-month-h")).toBeVisible();
    const result = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    const summary = result.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help}`);
    expect(summary, `lst_tasks calendar (${scheme})\n${summary.join("\n")}`).toEqual([]);
  }
});

test("mobile 390px calendar grid meets 44px touch targets, zero horizontal overflow, and agenda works @phone-only", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, freshEmail("cal-mobile"));
  const listId = await createList(page, { format: "Tasks", title: "Mobile schedule" });

  // Add a timed item
  const add = page.locator("#add-item");
  await add.locator('input[name="text"]').fill("Dentist appointment");
  await add.locator("details summary").click();
  await add.locator('input[name="due_at"]').fill("2026-12-15");
  await add.locator('input[name="due_time"]').fill("09:30");
  await add.getByRole("button", { name: /^Add / }).click();
  await expect(page.getByRole("heading", { name: "Dentist appointment" })).toBeVisible();

  await page.goto(`/l/${listId}?view=calendar&month=2026-12`);
  await expect(page.locator(".cal-mobile")).toBeVisible();
  await expect(page.locator(".cal-desktop")).toBeHidden();

  // Zero horizontal overflow at 390px
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  expect(overflow, "expected zero horizontal overflow at 390px").toBe(true);

  // Every day button in the 7-column grid is >= 44x44px and does not overlap its neighbours
  const boxes = await page.locator(".cal-m-day").evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { day: el.getAttribute("data-day"), x: r.x, y: r.y, w: r.width, h: r.height };
    }),
  );
  expect(boxes.length).toBeGreaterThanOrEqual(28);
  for (const b of boxes) {
    expect(b.w, `day ${b.day} width`).toBeGreaterThanOrEqual(44);
    expect(b.h, `day ${b.day} height`).toBeGreaterThanOrEqual(44);
  }
  // Check adjacent boxes don't overlap
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]!;
      const b = boxes[j]!;
      const overlapX = a.x + 1 < b.x + b.w && b.x + 1 < a.x + a.w;
      const overlapY = a.y + 1 < b.y + b.h && b.y + 1 < a.y + a.h;
      expect(overlapX && overlapY, `days ${a.day} and ${b.day} overlap`).toBe(false);
    }
  }

  // Agenda shows the item, tapping day 15 filters to that day, clicking opens list anchor
  await expect(page.locator(".cal-agenda-list")).toContainText("Dentist appointment");
  await page.locator('.cal-m-day[data-day="2026-12-15"]').click();
  await expect(page).toHaveURL(/day=2026-12-15/);
  await expect(page.locator(".cal-agenda-list")).toContainText("Dentist appointment");
  await page.locator(".cal-agenda-item", { hasText: "Dentist appointment" }).click();
  await expect(page).toHaveURL(/\?view=list#itm_/);
});
