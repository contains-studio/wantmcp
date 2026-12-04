import { expect, test, type Locator, type Page } from "@playwright/test";
import { DEMO, resetMock, signIn } from "./helpers";

// Each test starts from the mock's seed.
test.beforeEach(resetMock);

/**
 * Dragging cards between columns (owner, 29 Nov 2026: "i want to be able to drag cards from one section to another").
 * Seed: the demo owner's "Kitchen remodel: contractors" (tasks, Board look): Oakline Kitchens and Clearflow Plumbing
 * open, Ridgeline Builders and Brightwire Electric in progress, Summit Renovation done; stage labels Reached out,
 * Visit requested, Call booked, Sent plans, Passed.
 */
const REMODEL = "/l/lst_remodel";
const column = (page: Page, name: string) => page.locator(".ix-column").filter({ has: page.locator(".ix-column-head > span:first-child", { hasText: new RegExp(`^${name}$`) }) });
const card = (page: Page, text: string) => page.locator(".ix-card:not(.ix-ghost)").filter({ hasText: text });

async function mouseDrag(page: Page, from: string, to: string) {
  await page.locator('[data-drag-ready="1"]').waitFor();
  // The mouse doesn't scroll: the card first comes into view; the drop is in the target column at the card's height
  // (below a short column's cards still counts as that column).
  await card(page, from).scrollIntoViewIfNeeded();
  const a = (await card(page, from).boundingBox())!;
  const col = (await column(page, to).boundingBox())!;
  const b = { x: col.x, width: col.width, y: Math.max(col.y, a.y) - 60 + 30 };
  await page.mouse.move(a.x + 20, a.y + 15);
  await page.mouse.down();
  await page.mouse.move(a.x + 40, a.y + 30, { steps: 4 });
  await page.mouse.move(b.x + b.width / 2, b.y + 60, { steps: 8 });
  await page.mouse.up();
}

const HOLD_MS = 300;

async function resolveDropPoint(to: Locator | { x: number; y: number }): Promise<{ x: number; y: number }> {
  if ("x" in to) return to;
  await to.scrollIntoViewIfNeeded();
  const box = (await to.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** A finger: down on the card, held (or not), moved to a point, lifted. Pointer events of type touch. */
async function touchDrag(page: Page, from: string, to: Locator | { x: number; y: number }, holdMs: number) {
  await page.locator('[data-drag-ready="1"]').waitFor();
  await card(page, from).scrollIntoViewIfNeeded();
  if (holdMs < HOLD_MS) {
    // Run the quick-swipe inside one evaluate so Node↔Browser CDP latency can't stretch the pause past HOLD_MS.
    const target = await resolveDropPoint(to);
    await card(page, from).evaluate(
      async (el, { t, ms }) => {
        const r = el.getBoundingClientRect();
        const s = { x: r.left + 20, y: r.top + 15 };
        el.querySelector(".ix-link")!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 7, pointerType: "touch", isPrimary: true, button: 0, clientX: s.x, clientY: s.y }));
        await new Promise((resolve) => setTimeout(resolve, ms));
        for (let i = 1; i <= 6; i++)
          window.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 7, pointerType: "touch", isPrimary: true, clientX: s.x + ((t.x - s.x) * i) / 6, clientY: s.y + ((t.y - s.y) * i) / 6 }));
        window.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 7, pointerType: "touch", isPrimary: true, clientX: t.x, clientY: t.y }));
      },
      { t: target, ms: holdMs },
    );
    return;
  }
  const a = (await card(page, from).boundingBox())!;
  const start = { x: a.x + 20, y: a.y + 15 };
  await card(page, from).evaluate((el, p) => {
    el.querySelector(".ix-link")!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 7, pointerType: "touch", isPrimary: true, button: 0, clientX: p.x, clientY: p.y }));
  }, start);
  await expect(card(page, from)).toHaveClass(/is-lifted/);
  const target = await resolveDropPoint(to);
  await page.evaluate(
    ({ s, t }) => {
      for (let i = 1; i <= 6; i++)
        window.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 7, pointerType: "touch", isPrimary: true, clientX: s.x + ((t.x - s.x) * i) / 6, clientY: s.y + ((t.y - s.y) * i) / 6 }));
      window.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 7, pointerType: "touch", isPrimary: true, clientX: t.x, clientY: t.y }));
    },
    { s: start, t: target },
  );
}

test("a mouse drags a card to another column: it moves at once, stays after a reload, and doesn't open", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto(REMODEL);
  await mouseDrag(page, "Oakline Kitchens", "In progress");
  await expect(card(page, "Oakline Kitchens")).toHaveCount(1);
  await expect(column(page, "In progress").locator(".ix-card").filter({ hasText: "Oakline Kitchens" })).toHaveCount(1);
  await expect(page).not.toHaveURL(/#itm_/);
  await page.reload();
  await expect(column(page, "In progress").locator(".ix-card").filter({ hasText: "Oakline Kitchens" })).toHaveCount(1);
  // Done too.
  await mouseDrag(page, "Clearflow Plumbing", "Done");
  await expect(column(page, "Done").locator(".ix-card").filter({ hasText: "Clearflow Plumbing" })).toHaveCount(1);
});

test("grouped by a label field, dropping sets the label; a refused move goes back with the server's words", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/app/lists/lst_remodel/settings");
  const origin = new URL(page.url()).origin;
  await page.request.post("/app/lists/lst_remodel/settings", { form: { intent: "group-by", group_by: "stage" }, headers: { origin } });
  await page.goto(REMODEL);
  await mouseDrag(page, "Clearflow Plumbing", "Sent plans");
  await expect(column(page, "Sent plans").locator(".ix-card").filter({ hasText: "Clearflow Plumbing" })).toHaveCount(1);
  await page.reload();
  await expect(column(page, "Sent plans").locator(".ix-card").filter({ hasText: "Clearflow Plumbing" })).toHaveCount(1);
  // Someone removes "Passed" in another tab; this page still shows its column. Dropping there is refused.
  await page.request.post("/app/lists/lst_remodel/settings", { form: { intent: "label-remove", key: "stage", keep: "Reached out\nVisit requested\nCall booked\nSent plans" }, headers: { origin } });
  await mouseDrag(page, "Oakline Kitchens", "Passed");
  await expect(page.locator(".ix-board [role=alert]")).toContainText('stage has no label "Passed" any more');
  await expect(column(page, "Visit requested").locator(".ix-card").filter({ hasText: "Oakline Kitchens" })).toHaveCount(1);
});

test("a finger holds a card to pick it up; a finger that moves at once scrolls, and moves nothing", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto(REMODEL);
  await card(page, "Oakline Kitchens").scrollIntoViewIfNeeded();
  const target = (await column(page, "In progress").boundingBox())!;
  const at = (await card(page, "Oakline Kitchens").boundingBox())!;
  const to = { x: target.x + target.width / 2, y: at.y + 20 };
  await touchDrag(page, "Oakline Kitchens", to, 50);
  await page.waitForTimeout(400);
  await expect(column(page, "Open").locator(".ix-card").filter({ hasText: "Oakline Kitchens" })).toHaveCount(1);
  await touchDrag(page, "Oakline Kitchens", to, 380);
  await expect(column(page, "In progress").locator(".ix-card").filter({ hasText: "Oakline Kitchens" })).toHaveCount(1);
});

test("on a phone the column links are drop targets too, for the columns off-screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, DEMO);
  await page.goto(REMODEL);
  // The first card in Open, right under the links.
  const first = (await column(page, "Open").locator(".ix-card .ix-title").first().textContent())!;
  const done = page.getByRole("list", { name: "Columns" }).locator("li[data-drop=done]");
  await page.locator(".ix-jumps").scrollIntoViewIfNeeded();
  await expect(done).toBeVisible();
  await touchDrag(page, first, done, 380);
  await expect(column(page, "Done").locator(".ix-card").filter({ hasText: first })).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("the keyboard's way: the opened card's ⋯ menu, Move to…, lists the other columns", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto(`${REMODEL}#itm_rm_oakline`);
  await page.getByRole("button", { name: "More actions for “Oakline Kitchens”", exact: true }).click();
  const menu = page.locator(":popover-open");
  await menu.getByText("Move to…").click();
  const moveTo = menu.locator("details.menu-sub").filter({ has: page.getByText("Move to…") });
  // Every column but its own; never "Waiting on you" (only a question puts an item there).
  await expect(moveTo.locator("form button")).toHaveText(["In progress", "Done"]);
  await moveTo.getByRole("button", { name: "Done", exact: true }).click();
  await expect(column(page, "Done").locator(".ix-card").filter({ hasText: "Oakline Kitchens" })).toHaveCount(1);
});

test("readers and visitors can't drag, and a waiting column takes no drops", async ({ page, browser }) => {
  await signIn(page, DEMO);
  // The tasks list with a question waiting, in the Board look.
  await page.goto("/app/lists/lst_tasks/settings");
  const origin = new URL(page.url()).origin;
  await page.request.post("/app/lists/lst_tasks/settings", { form: { intent: "theme", theme: "board" }, headers: { origin } });
  await page.goto("/l/lst_tasks");
  await expect(page.locator(".ix-column.is-waiting")).toHaveCount(1);
  await expect(page.locator(".ix-column.is-waiting")).not.toHaveAttribute("data-drop", /.+/);
  await expect(page.locator(".ix-column.is-open")).toHaveAttribute("data-drop", "open");
  await page.request.post("/app/lists/lst_remodel/settings", { form: { intent: "visibility", visibility: "public" }, headers: { origin } });
  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(`${origin}${REMODEL}`);
  await expect(visitor.locator(".ix-card").first()).toBeVisible();
  await expect(visitor.locator("[data-drag], [data-drop]")).toHaveCount(0);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("Move to… is a plain form", async ({ page }) => {
    await signIn(page, DEMO);
    await page.goto(`${REMODEL}#itm_rm_oakline`);
    const moveTo = page.locator("#itm_rm_oakline details.menu-sub").filter({ hasText: "Move to…" });
    // (A closed menu is hidden; the form is clicked as the browser would once it is open.)
    const button = moveTo.locator("form").filter({ has: page.locator("input[name=status][value=done]") }).locator("button");
    await Promise.all([page.waitForNavigation(), button.evaluate((b) => (b as HTMLButtonElement).click())]);
    await page.goto(REMODEL);
    await expect(column(page, "Done").locator(".ix-card").filter({ hasText: "Oakline Kitchens" })).toHaveCount(1);
  });
});

test("board auto-expands with wide windows and has no horizontal scrollbar on 3 or 5 columns", async ({ page }) => {
  await signIn(page, DEMO);

  // Default 3-column status board at 1280px and 1800px
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(REMODEL);
  const cols = page.locator(".ix-columns");
  await expect(cols).toBeVisible();
  expect(await cols.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.setViewportSize({ width: 1800, height: 900 });
  expect(await cols.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect((await cols.boundingBox())!.width).toBeGreaterThan(1650);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  // 5-column stage board at 1280px and 1800px
  const origin = new URL(page.url()).origin;
  await page.goto("/app/lists/lst_remodel/settings");
  await page.request.post("/app/lists/lst_remodel/settings", { form: { intent: "group-by", group_by: "stage" }, headers: { origin } });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(REMODEL);
  expect(await cols.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.setViewportSize({ width: 1800, height: 900 });
  expect(await cols.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect((await cols.boundingBox())!.width).toBeGreaterThan(1650);
});
