import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { createList, DEMO, freshEmail, resetMock, signIn } from "./helpers";

test.beforeEach(resetMock);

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

async function setListTheme(page: Page, id: string, themeLabel: RegExp) {
  await page.goto(`/app/lists/${id}/settings#theme-h`);
  const look = page.locator("[data-section='theme-h']");
  await look.locator("label.look-opt", { has: page.getByRole("radio", { name: themeLabel }) }).click();
  await look.getByRole("button", { name: "Save", exact: true }).click();
  await expect(look.getByText("Saved.", { exact: true })).toBeVisible();
  await page.goto(`/l/${id}`);
}

async function createAgendaList(page: Page, title: string): Promise<string> {
  const id = await createList(page, { format: "Tasks", title });
  await setListTheme(page, id, /^Agenda\b/);
  await expect(page.locator(".themed.tpl-agenda")).toBeVisible();
  return id;
}

async function addAgendaTask(page: Page, text: string, opts: { due?: string } = {}) {
  const form = page.locator("#add-item form");
  if (opts.due) {
    const details = form.locator("details.ag-add-disclosure");
    if (!(await details.evaluate((el) => (el as HTMLDetailsElement).open))) {
      await details.locator("> summary").click();
    }
    await form.locator('input[name="due_at"]').fill(opts.due);
  }
  await form.locator('input[name="text"]').fill(text);
  await form.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.locator(".ag-row-title", { hasText: text })).toBeVisible();
}

async function mouseDragVertical(page: Page, source: Locator, target: Locator, place: "before" | "after") {
  await source.scrollIntoViewIfNeeded();
  await target.scrollIntoViewIfNeeded();
  const a = (await source.boundingBox())!;
  const b = (await target.boundingBox())!;
  const startX = a.x + a.width / 2;
  const startY = a.y + a.height / 2;
  const endX = b.x + b.width / 2;
  const endY = place === "before" ? b.y + 4 : b.y + b.height - 4;

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX, startY + (endY > startY ? 10 : -10), { steps: 3 });
  await page.mouse.move(endX, endY, { steps: 10 });
  await page.mouse.up();
}

test("Agenda: mouse drag within TODAY and THIS WEEK overrides due dates and persists across reload without opening panel", async ({ page }) => {
  await signIn(page, freshEmail("agenda-drag"));
  await createAgendaList(page, "Priority Agenda");

  const today = isoDayOffset(0);
  const weekEarly = isoDayOffset(3);
  const weekLate = isoDayOffset(5);

  await addAgendaTask(page, "Today first", { due: today });
  await addAgendaTask(page, "Today second", { due: today });
  await addAgendaTask(page, "Today third", { due: today });

  await addAgendaTask(page, "Week earlier due", { due: weekEarly });
  await addAgendaTask(page, "Week later due", { due: weekLate });

  await page.locator('[data-reorder-ready="1"]').waitFor();

  const todayGroup = page.locator('ul[data-reorder-group="today"]');
  await expect(todayGroup.locator(".ag-row-title")).toHaveText(["Today first", "Today second", "Today third"]);

  // Drag "Today third" above "Today first"
  const reorderDone = page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/l/"));
  await mouseDragVertical(
    page,
    todayGroup.locator(".ag-row", { hasText: "Today third" }).locator(".ag-drag-handle"),
    todayGroup.locator(".ag-row", { hasText: "Today first" }),
    "before",
  );
  await reorderDone;

  await expect(todayGroup.locator(".ag-row-title")).toHaveText(["Today third", "Today first", "Today second"]);
  await expect(page).not.toHaveURL(/#itm_/);

  await page.reload();
  await page.locator('[data-reorder-ready="1"]').waitFor();
  await expect(page.locator('ul[data-reorder-group="today"] .ag-row-title')).toHaveText(["Today third", "Today first", "Today second"]);

  // Drag later due date task above earlier due date task inside THIS WEEK
  const weekGroup = page.locator('ul[data-reorder-group="this_week"]');
  await expect(weekGroup.locator(".ag-row-title")).toHaveText(["Week earlier due", "Week later due"]);

  const weekDone = page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/l/"));
  await mouseDragVertical(
    page,
    weekGroup.locator(".ag-row", { hasText: "Week later due" }).locator(".ag-drag-handle"),
    weekGroup.locator(".ag-row", { hasText: "Week earlier due" }),
    "before",
  );
  await weekDone;

  await expect(weekGroup.locator(".ag-row-title")).toHaveText(["Week later due", "Week earlier due"]);
  await expect(page).not.toHaveURL(/#itm_/);

  await page.reload();
  await expect(page.locator('ul[data-reorder-group="this_week"] .ag-row-title')).toHaveText(["Week later due", "Week earlier due"]);
});

test("Agenda: keyboard ArrowUp / ArrowDown on drag handle reorders, keeps focus, updates aria-live, and persists", async ({ page }) => {
  await signIn(page, freshEmail("agenda-kbd"));
  await createAgendaList(page, "Keyboard Agenda");

  const today = isoDayOffset(0);
  await addAgendaTask(page, "Alpha task", { due: today });
  await addAgendaTask(page, "Beta task", { due: today });
  await addAgendaTask(page, "Gamma task", { due: today });

  await page.locator('[data-reorder-ready="1"]').waitFor();
  const todayGroup = page.locator('ul[data-reorder-group="today"]');

  const gammaHandle = todayGroup.getByRole("button", { name: "Reorder “Gamma task”" });
  await gammaHandle.focus();

  const up1 = page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/l/"));
  await page.keyboard.press("ArrowUp");
  await up1;

  await expect(todayGroup.locator(".ag-row-title")).toHaveText(["Alpha task", "Gamma task", "Beta task"]);
  await expect(todayGroup.getByRole("button", { name: "Reorder “Gamma task”" })).toBeFocused();
  await expect(page.locator('.ag-view [aria-live="polite"]')).toContainText("Moved “Gamma task” to position 2 of 3");

  const down1 = page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/l/"));
  await page.keyboard.press("ArrowDown");
  await down1;

  await expect(todayGroup.locator(".ag-row-title")).toHaveText(["Alpha task", "Beta task", "Gamma task"]);
  await expect(todayGroup.getByRole("button", { name: "Reorder “Gamma task”" })).toBeFocused();
  await expect(page.locator('.ag-view [aria-live="polite"]')).toContainText("Moved “Gamma task” to position 3 of 3");

  const up2 = page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/l/"));
  await page.keyboard.press("ArrowUp");
  await up2;

  await page.reload();
  await expect(page.locator('ul[data-reorder-group="today"] .ag-row-title')).toHaveText(["Alpha task", "Gamma task", "Beta task"]);

  // Two rapid back-to-back ArrowUp presses without waiting for revalidation in between.
  await page.locator('[data-reorder-ready="1"]').waitFor();
  await todayGroup.getByRole("button", { name: "Reorder “Beta task”" }).focus();
  const betaId = await todayGroup.locator("[data-reorder-item]", { hasText: "Beta task" }).getAttribute("data-reorder-item");
  const rapidUp = page.waitForResponse((r) => {
    if (r.request().method() !== "POST" || !r.url().includes("/l/") || !r.ok()) return false;
    const raw = new URLSearchParams(r.request().postData() ?? "").get("item_ids");
    if (!raw) return false;
    try {
      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed) && parsed[0] === betaId;
    } catch {
      return false;
    }
  });
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await rapidUp;
  await expect(todayGroup.locator(".ag-row-title")).toHaveText(["Beta task", "Alpha task", "Gamma task"]);
  await expect(todayGroup.getByRole("button", { name: "Reorder “Beta task”" })).toBeFocused();

  await page.reload();
  await expect(page.locator('ul[data-reorder-group="today"] .ag-row-title')).toHaveText(["Beta task", "Alpha task", "Gamma task"]);
});

test("Agenda: single-item section, DONE section, and signed-out visitor show 0 drag handles; Clear done still archives", async ({ page, browser }) => {
  await signIn(page, freshEmail("agenda-guards"));
  const id = await createAgendaList(page, "Guards Agenda");

  const today = isoDayOffset(0);
  const tomorrow = isoDayOffset(1);

  await addAgendaTask(page, "Solo today task", { due: today });
  await addAgendaTask(page, "Tomorrow A", { due: tomorrow });
  await addAgendaTask(page, "Tomorrow B", { due: tomorrow });

  // Single-item TODAY section has 0 handles; 2-item TOMORROW section has 2 handles
  const todaySection = page.locator("section.ag-group", { has: page.locator(".ag-group-head", { hasText: /^TODAY/ }) });
  const tomorrowSection = page.locator("section.ag-group", { has: page.locator(".ag-group-head", { hasText: /^TOMORROW/ }) });
  await expect(todaySection.locator(".ag-drag-handle")).toHaveCount(0);
  await expect(tomorrowSection.locator(".ag-drag-handle")).toHaveCount(2);

  // Mark both TOMORROW items done -> DONE section has 0 handles
  await page.getByRole("checkbox", { name: /Mark “Tomorrow A” done/ }).click();
  await expect(page.getByRole("button", { name: "Clear done (1)" })).toBeVisible();
  await page.getByRole("checkbox", { name: /Mark “Tomorrow B” done/ }).click();
  await expect(page.getByRole("button", { name: "Clear done (2)" })).toBeVisible();

  const doneSection = page.locator("section.ag-group", { has: page.locator(".ag-group-head", { hasText: /^DONE/ }) });
  await expect(doneSection.locator(".ag-drag-handle")).toHaveCount(0);

  // Make public and verify signed-out visitor sees 0 handles
  const origin = new URL(page.url()).origin;
  await page.request.post(`/app/lists/${id}/settings`, {
    form: { intent: "visibility", visibility: "public" },
    headers: { origin },
  });
  const visitorCtx = await browser.newContext();
  const visitor = await visitorCtx.newPage();
  await visitor.goto(`${origin}/l/${id}`);
  await expect(visitor.locator(".ag-row-title").first()).toBeVisible();
  await expect(visitor.locator(".ag-drag-handle, [data-reorder-handle]")).toHaveCount(0);
  await visitorCtx.close();

  // Clear done still archives cleanly
  await page.getByRole("button", { name: "Clear done (2)" }).click();
  await expect(page.locator(".ag-status-note")).toContainText("Archived 2 done tasks");
  await expect(page.locator(".ag-row-title", { hasText: "Tomorrow A" })).toHaveCount(0);
});

test("Flat Checklist: drag via .reorder-handle reorders open items and persists across reload", async ({ page }) => {
  await signIn(page, freshEmail("flat-checklist"));
  const id = await createList(page, { format: "Tasks", title: "Flat Checklist Order" });
  // Tasks lists default to the Checklist look (flat list).
  await page.goto(`/l/${id}`);

  for (const text of ["First flat item", "Second flat item", "Third flat item"]) {
    const form = page.locator("#add-item form");
    await form.locator('input[name="text"]').fill(text);
    await form.getByRole("button", { name: /^Add\b/ }).click();
    await expect(page.locator(".item-section .item-title", { hasText: text })).toBeVisible();
  }

  await page.locator('.items-region[data-reorder-ready="1"]').waitFor();
  const titles = () => page.locator('.items-region [data-reorder-item] .item-title');
  await expect(titles()).toHaveText(["First flat item", "Second flat item", "Third flat item"]);

  const done = page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes(`/l/${id}`));
  await mouseDragVertical(
    page,
    page.locator(".item-section", { hasText: "Third flat item" }).locator(".reorder-handle"),
    page.locator(".item-section", { hasText: "First flat item" }),
    "before",
  );
  await done;

  await expect(titles()).toHaveText(["Third flat item", "First flat item", "Second flat item"]);

  await page.reload();
  await expect(titles()).toHaveText(["Third flat item", "First flat item", "Second flat item"]);
});

test("Flat list: a move made while the last one's answer is being drawn stays where it was put", async ({ page }) => {
  test.setTimeout(120_000);
  // React draws in small tasks, and a key press can land before any of them. `beforeTask` runs ahead of each one, so the
  // press below is tried at every such moment instead of waiting for luck.
  await page.addInitScript(() => {
    const own = Object.getOwnPropertyDescriptor(MessagePort.prototype, "onmessage")!;
    Object.defineProperty(MessagePort.prototype, "onmessage", {
      ...own,
      set(this: MessagePort, run: ((e: MessageEvent) => void) | null) {
        own.set!.call(this, run && ((e: MessageEvent) => {
          (window as unknown as { beforeTask?: () => void }).beforeTask?.();
          run.call(this, e);
        }));
      },
    });
  });
  await signIn(page, freshEmail("flat-race"));
  const id = await createList(page, { format: "Tasks", title: "Flat race" });
  await page.goto(`/l/${id}`);
  for (const text of ["Alpha", "Beta", "Gamma"]) {
    const form = page.locator("#add-item form");
    await form.locator('input[name="text"]').fill(text);
    await form.getByRole("button", { name: /^Add\b/ }).click();
    await expect(page.locator(".item-section .item-title", { hasText: text })).toBeVisible();
  }
  await page.locator('.items-region[data-reorder-ready="1"]').waitFor();
  const { tried, jumps } = await page.evaluate(async () => {
    const w = window as unknown as { beforeTask?: () => void };
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const order = () => [...document.querySelectorAll(".items-region [data-reorder-item] .item-title")].map((e) => e.textContent!.trim()[0]).join("");
    let answers = 0;
    let held: Promise<unknown> | undefined;
    const real = window.fetch;
    window.fetch = async (...a) => {
      await held;
      const res = await real(...a);
      answers++;
      return res;
    };
    /** Moves Gamma one place, and says which order that is. */
    const press = () => {
      const now = order();
      const up = now.indexOf("G") > 0;
      const rest = now.replace("G", "");
      const to = now.indexOf("G") + (up ? -1 : 1);
      const row = [...document.querySelectorAll(".items-region [data-reorder-item]")].find((e) => e.querySelector(".item-title")!.textContent!.includes("Gamma"))!;
      row.querySelector("[data-reorder-handle]")!.dispatchEvent(new KeyboardEvent("keydown", { key: up ? "ArrowUp" : "ArrowDown", bubbles: true, cancelable: true }));
      return rest.slice(0, to) + "G" + rest.slice(to);
    };
    const settled = async () => {
      for (let last = -1; last !== answers; ) {
        last = answers;
        await wait(200);
      }
    };
    const jumps: string[] = [];
    let tried = 0;
    for (let nth = 0; nth < 8; nth++) {
      const before = answers;
      press();
      let release = () => {};
      const wanted = await new Promise<string | null>((done) => {
        let tasks = 0;
        // Counted from the last answer on: the move's own, then the page's data again.
        w.beforeTask = () => {
          if (answers < before + 2 || tasks++ < nth) return;
          w.beforeTask = undefined;
          // The new move's answer waits, so what is on the page meanwhile is the page's own doing.
          held = new Promise<void>((r) => (release = r));
          done(press());
        };
        setTimeout(() => done(null), 1_000);
      });
      w.beforeTask = undefined;
      if (wanted) {
        tried++;
        await wait(100);
        if (order() !== wanted) jumps.push(`task ${nth}: ${order()} instead of ${wanted}`);
      }
      release();
      held = undefined;
      await settled();
      if (wanted && order() !== wanted) jumps.push(`task ${nth}: ${order()} in the end instead of ${wanted}`);
    }
    return { tried, jumps };
  });
  expect(jumps).toEqual([]);
  expect(tried).toBeGreaterThan(1);
});

test("Board: same-column drag reorders cards by priority while cross-column drag still updates status", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/l/lst_remodel");
  await page.locator('[data-drag-ready="1"]').waitFor();

  const openCol = page.locator(".ix-column.is-open");
  const inProgCol = page.locator(".ix-column.is-working");

  const openTitles = openCol.locator(".ix-card:not(.ix-ghost) .ix-title");
  const firstTitle = (await openTitles.nth(0).textContent())!.trim();
  const secondTitle = (await openTitles.nth(1).textContent())!.trim();

  // Same-column drag: move the second card above the first card
  const reorderDone = page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/l/lst_remodel"));
  await mouseDragVertical(
    page,
    openCol.locator(".ix-card:not(.ix-ghost)", { hasText: secondTitle }),
    openCol.locator(".ix-card:not(.ix-ghost)", { hasText: firstTitle }),
    "before",
  );
  await reorderDone;

  await expect(openTitles.nth(0)).toHaveText(secondTitle);
  await expect(openTitles.nth(1)).toHaveText(firstTitle);
  await expect(page).not.toHaveURL(/#itm_/);

  await page.reload();
  await page.locator('[data-drag-ready="1"]').waitFor();
  await expect(openTitles.nth(0)).toHaveText(secondTitle);
  await expect(openTitles.nth(1)).toHaveText(firstTitle);

  // Cross-column drag still moves the first card to In progress
  const fromCard = openCol.locator(".ix-card:not(.ix-ghost)", { hasText: secondTitle });
  await fromCard.scrollIntoViewIfNeeded();
  const fromBox = (await fromCard.boundingBox())!;
  const colBox = (await inProgCol.boundingBox())!;
  const moveDone = page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/l/lst_remodel"));
  await page.mouse.move(fromBox.x + 20, fromBox.y + 15);
  await page.mouse.down();
  await page.mouse.move(fromBox.x + 40, fromBox.y + 20, { steps: 4 });
  await page.mouse.move(colBox.x + colBox.width / 2, colBox.y + 80, { steps: 8 });
  await page.mouse.up();
  await moveDone;

  await expect(inProgCol.locator(".ix-card:not(.ix-ghost)").filter({ hasText: secondTitle })).toHaveCount(1);
});

test("Agenda phone 390x844 light & dark: touch drag on .ag-drag-handle, >=44px touch target, zero overflow, zero axe AA violations @phone-only", async ({ browser }) => {
  for (const colorScheme of ["light", "dark"] as const) {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      colorScheme,
    });
    const page = await ctx.newPage();
    await signIn(page, freshEmail(`agenda-touch-${colorScheme}`));
    await createAgendaList(page, `Touch Agenda ${colorScheme}`);

    const today = isoDayOffset(0);
    await addAgendaTask(page, "Phone first task", { due: today });
    await addAgendaTask(page, "Phone second task", { due: today });

    await page.locator('[data-reorder-ready="1"]').waitFor();
    const todayGroup = page.locator('ul[data-reorder-group="today"]');

    // >= 44px coarse touch target on .ag-drag-handle
    const handle = todayGroup.locator(".ag-drag-handle").first();
    const handleBox = (await handle.boundingBox())!;
    expect(Math.round(handleBox.width), `${colorScheme} handle width`).toBeGreaterThanOrEqual(44);
    expect(Math.round(handleBox.height), `${colorScheme} handle height`).toBeGreaterThanOrEqual(44);

    // Zero horizontal overflow
    expect(await sideways(page), `${colorScheme} sideways scroll`).toBeLessThanOrEqual(0);

    // Instant touch drag on second row's .ag-drag-handle above first row (no 300ms hold needed!)
    const secondHandle = todayGroup.locator(".ag-row", { hasText: "Phone second task" }).locator(".ag-drag-handle");
    const firstRow = todayGroup.locator(".ag-row", { hasText: "Phone first task" });
    const sBox = (await secondHandle.boundingBox())!;
    const tBox = (await firstRow.boundingBox())!;
    const startPt = { x: sBox.x + sBox.width / 2, y: sBox.y + sBox.height / 2 };
    const endPt = { x: tBox.x + tBox.width / 2, y: tBox.y + 4 };

    const reorderDone = page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/l/"));
    await secondHandle.evaluate(
      (el, { s, t }) => {
        el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 11, pointerType: "touch", isPrimary: true, button: 0, clientX: s.x, clientY: s.y }));
        for (let i = 1; i <= 6; i++) {
          window.dispatchEvent(
            new PointerEvent("pointermove", {
              bubbles: true,
              pointerId: 11,
              pointerType: "touch",
              isPrimary: true,
              clientX: s.x + ((t.x - s.x) * i) / 6,
              clientY: s.y + ((t.y - s.y) * i) / 6,
            }),
          );
        }
        window.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 11, pointerType: "touch", isPrimary: true, clientX: t.x, clientY: t.y }));
      },
      { s: startPt, t: endPt },
    );
    await reorderDone;

    await expect(todayGroup.locator(".ag-row-title")).toHaveText(["Phone second task", "Phone first task"]);
    expect(await sideways(page), `${colorScheme} sideways scroll after drag`).toBeLessThanOrEqual(0);

    const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    const violations = result.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help} (${v.nodes[0]?.target.join(" ")})`);
    expect(violations, `Priority reorder phone ${colorScheme}`).toEqual([]);

    await ctx.close();
  }
});
