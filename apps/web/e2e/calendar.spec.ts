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

test("/themes?layout=calendar and /themes/calendar preview the first-class calendar layout", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto("/themes?layout=calendar");
  await expect(page.locator('[data-list-theme="calendar"]').first()).toBeVisible();

  await page.goto("/themes/calendar?format=tasks");
  await expect(page.locator(".themed.tpl-calendar")).toBeVisible();
  await expect(page.locator(".cal-layout-split")).toBeVisible();
  await expect(page.locator(".cal-day-panel")).toBeVisible();

  // Clicking a day in /themes/calendar preserves ?format=tasks
  const anyDay = page.locator(".cal-cell:not(.is-outside) .cal-day-btn:not(.is-selected)").first();
  if (await anyDay.isVisible()) {
    await anyDay.click();
    await expect(page).toHaveURL(/format=tasks/);
    await expect(page).toHaveURL(/day=/);
  }
  expect(errors).toEqual([]);
});

test("first-class calendar layout renders month + day panel, moves due_at, adds onto day, and shows Undo", async ({ page }) => {
  await signIn(page, freshEmail("cal-layout"));
  const listId = await createList(page, { format: "Tasks", title: "Calendar layout plan" });
  await addItem(page, "Backlog item");

  // Switch layout to Calendar in Settings
  await page.goto(`/app/lists/${listId}/settings#theme-h`);
  const look = page.locator("[data-section='theme-h']");
  await expect(look.locator(".look-stage")).toBeVisible();
  await look.locator("label.look-opt", { has: page.getByRole("radio", { name: /^Calendar\b/ }) }).click();
  await look.getByRole("button", { name: "Save", exact: true }).click();
  await expect(look.getByText("Saved.", { exact: true })).toBeVisible();

  // Open list: first-class Calendar layout, no List | Calendar switcher
  await page.goto(`/l/${listId}`);
  await expect(page.locator(".themed.tpl-calendar")).toBeVisible();
  await expect(page.getByRole("navigation", { name: "List view" })).toHaveCount(0);
  await expect(page.locator("#cal-day-h")).toContainText("Today");

  // Pick a different day in the current month
  const todayKey = await page.locator(".cal-cell:has(.cal-day-btn.is-today), .cal-m-day.is-today").first().getAttribute("data-day");
  expect(todayKey).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  const otherDayBtn = page.locator(`.cal-desktop .cal-cell:not(.is-outside):not([data-day="${todayKey}"]) .cal-day-btn`).first();
  const isDesktop = await otherDayBtn.isVisible();
  const targetDayLocator = isDesktop
    ? otherDayBtn
    : page.locator(`.cal-m-day:not(.is-outside):not([data-day="${todayKey}"])`).first();
  const targetDay = isDesktop
    ? await page.locator(`.cal-desktop .cal-cell:not(.is-outside):not([data-day="${todayKey}"])`).first().getAttribute("data-day")
    : await targetDayLocator.getAttribute("data-day");
  expect(targetDay).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  await targetDayLocator.click();
  await expect(page).toHaveURL(new RegExp(`day=${targetDay}`));
  await expect(page.locator('.cal-day-add input[name="due_at"]')).toHaveValue(targetDay!);

  // Add a task onto that chosen day
  const addForm = page.locator(".cal-day-add");
  await addForm.locator('input[name="text"]').fill("Prepare demo deck");
  await addForm.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.locator(".cal-day-panel > .cal-day-list")).toContainText("Prepare demo deck");

  // Open detail drawer from day panel while preserving ?month=&day=, and close with Escape
  await page.locator(".cal-day-panel > .cal-day-list .cal-row-link", { hasText: "Prepare demo deck" }).click();
  await expect(page).toHaveURL(new RegExp(`month=\\d{4}-\\d{2}&day=${targetDay}#itm_`));
  const openPanel = page.locator(".ix-panel .item-section:target");
  await expect(openPanel).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/#list-index$/);

  // Move undated item from No date tray onto Today
  const tray = page.locator("details.cal-tray");
  await expect(tray).toBeVisible();
  await tray.locator("summary").click();
  const backlogRow = tray.locator(".cal-row", { hasText: "Backlog item" });
  await expect(backlogRow).toBeVisible();
  await backlogRow.getByRole("button", { name: "Move", exact: true }).click();
  await page.getByRole("button", { name: "Today", exact: true }).click();
  await expect(tray).toHaveCount(0);

  // Navigate to Today via Today button and see Backlog item there
  await page.locator(".cal-nav").getByRole("link", { name: "Today", exact: true }).click();
  await expect(page.locator("#cal-day-h")).toContainText("Today");
  await expect(page.locator(".cal-day-panel > .cal-day-list")).toContainText("Backlog item");

  // Tick Backlog item and verify Undo bar displays cleanly in Calendar layout
  await page.getByRole("checkbox", { name: "Mark “Backlog item” done" }).click();
  const undoBtn = page.getByRole("button", { name: /^Undo\b/ });
  await expect(undoBtn).toBeVisible();
  await undoBtn.click();
  await expect(page.getByRole("checkbox", { name: "Mark “Backlog item” done" })).toBeVisible();

  // Pick a time on Today's panel, then Clear date back to No date tray
  const todayRow = page.locator(".cal-day-panel > .cal-day-list .cal-row", { hasText: "Backlog item" });
  await todayRow.getByRole("button", { name: "Move", exact: true }).click();
  await todayRow.locator('input[type="time"][name="due_time"]').fill("14:30");
  await todayRow.getByRole("button", { name: "Move", exact: true }).last().click();
  await expect(todayRow.locator(".cal-agenda-time")).toContainText(/2:30\s*PM/i);

  await todayRow.getByRole("button", { name: "Move", exact: true }).click();
  await todayRow.getByRole("button", { name: "Clear date", exact: true }).click();
  await expect(page.locator("details.cal-tray")).toContainText("Backlog item");
});

test("first-class calendar layout renders and reschedules custom date fields", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/app/lists/lst_remodel/settings");
  const origin = new URL(page.url()).origin;
  const res = await page.request.post("/app/lists/lst_remodel/settings", {
    form: { intent: "theme", theme: "calendar" },
    headers: { origin },
  });
  expect(res.ok()).toBe(true);

  await page.goto("/l/lst_remodel?month=2026-12&day=2026-12-12");
  const panel = page.locator(".cal-day-panel");
  const ridgeline = page.locator(".cal-day-panel > .cal-day-list .cal-row", { hasText: "Ridgeline Builders" });
  await expect(ridgeline).toBeVisible();
  await expect(ridgeline.locator(".cal-tag", { hasText: "Visit" })).toBeVisible();

  // Reschedule custom date field to Dec 19, then clear it
  await ridgeline.getByRole("button", { name: "Move", exact: true }).click();
  await ridgeline.locator('input[type="date"][name="value"]').fill("2026-12-19");
  await ridgeline.getByRole("button", { name: "Move", exact: true }).last().click();
  await expect(page.locator(".cal-day-panel > .cal-day-list .cal-row", { hasText: "Ridgeline Builders" })).toHaveCount(0);

  await page.goto("/l/lst_remodel?month=2026-12&day=2026-12-19");
  const movedRow = page.locator(".cal-day-panel > .cal-day-list .cal-row", { hasText: "Ridgeline Builders" });
  await expect(movedRow).toBeVisible();
  await movedRow.getByRole("button", { name: "Move", exact: true }).click();
  await movedRow.getByRole("button", { name: "Clear date", exact: true }).click();
  await expect(page.locator(".cal-day-panel > .cal-day-list .cal-row", { hasText: "Ridgeline Builders" })).toHaveCount(0);
  await expect(panel.locator("details.cal-tray")).toContainText("Ridgeline Builders");
});

test("inline due_reminders toggle shows for writers with routines visible and toggles on/off", async ({ page, browser }) => {
  await signIn(page, freshEmail("routines-cal"));
  await page.goto("/app/new?format=tasks&look=calendar");
  const form = page.locator("main form", { has: page.locator('input[name="title"]') });
  await form.locator('input[name="title"]').fill("With reminders");
  await form.getByRole("radio", { name: /^Public/ }).check();
  await form.getByRole("button", { name: /^Create .* list$/ }).click();
  await expect(page).toHaveURL(/\/l\/[^/?]+/);
  const listId = page.url().split("/l/")[1].split("?")[0];

  await page.goto(`/l/${listId}`);
  const remindersBtn = page.locator(".cal-reminders-btn");
  await expect(remindersBtn).toBeVisible();
  await expect(remindersBtn).not.toHaveClass(/\bis-on\b/);

  // Turn reminders on via preset
  await remindersBtn.click();
  await page.getByRole("button", { name: /Remind me before things are due/ }).click();
  await expect(remindersBtn).toHaveClass(/\bis-on\b/);
  await page.reload();
  await expect(page.locator(".cal-reminders-btn")).toHaveClass(/\bis-on\b/);

  // Turn reminders off
  await page.locator(".cal-reminders-btn").click();
  await page.getByRole("button", { name: "Turn off reminders" }).click();
  await expect(page.locator(".cal-reminders-btn")).not.toHaveClass(/\bis-on\b/);

  // Signed-out viewer never sees the reminders menu even on a public Calendar list
  const guestCtx = await browser.newContext();
  const guestPage = await guestCtx.newPage();
  await guestPage.goto(`${new URL(page.url()).origin}/l/${listId}`);
  await expect(guestPage.locator(".cal-reminders-btn")).toHaveCount(0);
  await guestCtx.close();

  // User without routines visible never sees the reminders menu
  await signIn(page, DEMO);
  const plainId = await createList(page, { format: "Tasks", title: "No routines" });
  await page.goto(`/app/lists/${plainId}/settings`);
  const origin = new URL(page.url()).origin;
  await page.request.post(`/app/lists/${plainId}/settings`, {
    form: { intent: "theme", theme: "calendar" },
    headers: { origin },
  });
  await page.goto(`/l/${plainId}`);
  await expect(page.locator(".cal-reminders-btn")).toHaveCount(0);
});

test("first-class calendar layout has no axe WCAG 2.2 AA violations in light and dark modes @phone", async ({ page }) => {
  await signIn(page, freshEmail("cal-axe"));
  await page.goto("/app/new?format=tasks&look=calendar");
  const form = page.locator("main form", { has: page.locator('input[name="title"]') });
  await form.locator('input[name="title"]').fill("Accessible calendar");
  await form.getByRole("button", { name: /^Create .* list$/ }).click();
  await expect(page).toHaveURL(/\/l\/[^/?]+/);
  const listId = page.url().split("/l/")[1].split("?")[0];

  await page.locator(".cal-day-add input[name='text']").fill("Draft roadmap");
  await page.locator(".cal-day-add").getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.locator(".cal-day-list")).toContainText("Draft roadmap");

  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto(`/l/${listId}`);
    await expect(page.locator(".cal-day-panel")).toBeVisible();
    const result = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    const summary = result.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help}`);
    expect(summary, `calendar layout (${scheme})\n${summary.join("\n")}`).toEqual([]);
  }

  // On phone widths, check 44px touch targets and zero horizontal overflow
  const vp = page.viewportSize();
  if (vp && vp.width < 640) {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
    expect(overflow, "expected zero horizontal overflow on calendar layout mobile").toBe(true);
    const moveBox = await page.locator(".cal-move-btn").first().boundingBox();
    expect(moveBox).not.toBeNull();
    expect(Math.round(moveBox!.height)).toBeGreaterThanOrEqual(44);
  }
});
