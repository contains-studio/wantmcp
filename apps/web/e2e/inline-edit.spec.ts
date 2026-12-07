import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { addItem, createList, DEMO, freshEmail, resetMock, signIn } from "./helpers";

test.beforeEach(resetMock);

/**
 * Owner, 29 Nov 2026: "all edits happen inline for owners of any list via web instead of having to press edit". Text a
 * person may change is a field where it stands once tapped: Enter or leaving it saves, Escape puts it back.
 */
const field = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });

test("an item's text: tap it, type, Enter saves in place; Escape puts it back; nothing moves", async ({ page }) => {
  await signIn(page, freshEmail("ie-item"));
  await createList(page, { format: "Tasks", title: "Inline jobs" });
  await addItem(page, "Paint the fence");
  const heading = page.getByRole("heading", { name: "Paint the fence" });
  // No "Edit task" left in the ⋯ menu once the page is live.
  await page.getByRole("button", { name: /More actions for “Paint the fence”/ }).click();
  await expect(page.getByText("Edit task", { exact: true })).toHaveCount(0);
  await page.keyboard.press("Escape");

  await heading.scrollIntoViewIfNeeded();
  const before = await heading.boundingBox();
  await heading.getByRole("button").click();
  const box = field(page, "Task");
  await expect(box).toBeFocused();
  await expect(box).toHaveValue("Paint the fence");
  // The field takes the text's place: same top, same height to within a pixel or two.
  const after = await box.boundingBox();
  expect(Math.abs(after!.y - before!.y)).toBeLessThan(3);
  expect(Math.abs(after!.height - before!.height)).toBeLessThan(4);

  await box.fill("Paint the fence green");
  const post = page.waitForResponse((r) => r.request().method() === "POST");
  await box.press("Enter");
  expect((await post).ok()).toBe(true);
  await expect(page.getByRole("heading", { name: "Paint the fence green" })).toBeVisible();
  // The tick: drawn after the last word, taking no room.
  await expect(page.locator(".ie-saved")).toHaveCount(1);
  await expect(heading.getByRole("button")).toBeFocused();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Paint the fence green" })).toBeVisible();

  // Escape: nothing is sent and the old text stays.
  await page.getByRole("heading", { name: "Paint the fence green" }).getByRole("button").click();
  await field(page, "Task").fill("Something else");
  let posted = false;
  page.on("request", (r) => r.method() === "POST" && (posted = true));
  await field(page, "Task").press("Escape");
  await expect(field(page, "Task")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Paint the fence green" })).toBeVisible();
  expect(posted).toBe(false);
});

test("details and a due date are added from the ⋯ menu and saved where they show; leaving the field saves", async ({ page }) => {
  await signIn(page, freshEmail("ie-details"));
  await createList(page, { format: "Tasks", title: "Inline details" });
  await addItem(page, "Fix the gate");
  const section = page.locator(".item-section").filter({ hasText: "Fix the gate" });
  await expect(section.locator(".item-details-wrap")).toBeHidden();

  await section.getByRole("button", { name: /More actions for/ }).click();
  await page.getByRole("button", { name: "Add details" }).click();
  const details = field(page, "Details");
  await expect(details).toBeFocused();
  await details.fill("The latch sticks.\nNeeds oil.");
  const post = page.waitForResponse((r) => r.request().method() === "POST");
  await page.locator("main").click({ position: { x: 5, y: 5 } });
  await post;
  await expect(section.locator(".item-details")).toHaveText("The latch sticks.\nNeeds oil.");
  // Without a tap it is plain text: the keyboard's way in is a button out of sight.
  await expect(section.getByRole("button", { name: "Edit details" })).toHaveCount(1);

  await section.getByRole("button", { name: /More actions for/ }).click();
  await page.getByRole("button", { name: "Add a due date" }).click();
  const due = page.getByLabel(/Due date for “Fix the gate”/);
  await due.fill("2026-12-24");
  await expect(section.locator(".chip").filter({ hasText: /24 Dec/ })).toBeVisible();
  await page.reload();
  await expect(section.locator(".chip").filter({ hasText: /24 Dec/ })).toBeVisible();
  // The chip itself is the date: clearing it removes it.
  await page.getByLabel(/Due date for “Fix the gate”/).fill("");
  await expect(section.locator(".chip").filter({ hasText: /Dec/ })).toHaveCount(0);
});

test("the list's title and description change on the list page, and only there", async ({ page }) => {
  await signIn(page, freshEmail("ie-list"));
  const id = await createList(page, { format: "Tasks", title: "Garden jobs" });
  const title = page.locator(".list-title");
  await title.getByRole("button").click();
  await field(page, "List title").fill("Garden jobs this spring");
  await field(page, "List title").press("Enter");
  await expect(title).toHaveText("Garden jobs this spring");
  // No description yet: the owner writes one where it will show.
  await page.getByRole("link", { name: "Add a description" }).click();
  await expect(field(page, "Description")).toBeFocused();
  await field(page, "Description").fill("Before the first frost.");
  await page.locator(".list-meta").click();
  await expect(page.locator(".list-desc")).toHaveText("Before the first frost.");
  await expect(page.getByRole("link", { name: "Add a description" })).toHaveCount(0);
  await page.reload();
  await expect(title).toHaveText("Garden jobs this spring");
  await expect(page.locator(".list-desc")).toHaveText("Before the first frost.");
  // Settings › Details keeps only the note for agents (owner, 29 Nov 2026: the form there was superfluous).
  await page.goto(`/app/lists/${id}/settings#details-h`);
  await expect(page.locator("#details-h").locator("xpath=ancestor::details[1]").getByLabel("Note for agents")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Title", exact: true })).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: "Description", exact: true })).toHaveCount(0);
});

test("an update's title and text change in place; its links keep a small form", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/l/lst_remodel#itm_rm_ridgeline");
  const panel = page.locator("#itm_rm_ridgeline");
  const update = panel.locator("article#ent_rm_r3");
  await expect(update).toContainText("Sent the revised quote");
  await update.getByRole("heading").getByRole("button").click();
  await field(page, "Title").fill("Sent the second quote");
  await field(page, "Title").press("Enter");
  await expect(update.getByRole("heading")).toHaveText("Sent the second quote");
  await update.getByRole("button", { name: /More actions for/ }).click();
  await expect(update.locator("summary").filter({ hasText: /^(Change|Add) links/ })).toBeVisible();
  await expect(page.getByText("Edit update", { exact: true })).toHaveCount(0);
});

test("a refusal shows the server's words under the field, which keeps what was typed", async ({ page }) => {
  await signIn(page, freshEmail("ie-refused"));
  const id = await createList(page, { format: "Tasks", title: "Refusals" });
  await addItem(page, "Mow the lawn");
  const itemId = await page.locator(".item-section").first().getAttribute("id");
  // Gone on the server in the meantime (another tab).
  const gone = await page.request.post(`/l/${id}`, { form: { intent: "delete-item", item_id: itemId! }, headers: { Origin: new URL(page.url()).origin } });
  expect(gone.ok()).toBe(true);
  await page.getByRole("heading", { name: "Mow the lawn" }).getByRole("button").click();
  await field(page, "Task").fill("Mow the back lawn");
  await field(page, "Task").press("Enter");
  await expect(page.getByRole("alert").filter({ hasText: /not found|no longer|doesn't exist/i })).toBeVisible();
  await expect(field(page, "Task")).toHaveValue("Mow the back lawn");
  await expect(field(page, "Task")).toHaveAttribute("aria-invalid", "true");
});

test("a member gets plain text for what others wrote; a visitor gets plain text everywhere", async ({ page, browser }) => {
  // heron is a member of the demo owner's desk list; everything on it was written by the owner or the owner's agent.
  await signIn(page, "heron@example.com");
  await page.goto("/l/lst_desk2026");
  await expect(page.locator(".item-section").first()).toBeVisible();
  // Only the lamp is heron's own; the rest are the owner's, and the list's title is the owner's to change.
  await expect(page.locator("#itm_lamp .item-title .ie.is-live")).toHaveCount(1);
  await expect(page.locator(".item-section:not(#itm_lamp) .item-title .ie")).toHaveCount(0);
  await expect(page.locator(".list-title .ie")).toHaveCount(0);

  const owner = await browser.newContext();
  const o = await owner.newPage();
  await signIn(o, freshEmail("ie-pub"));
  const id = await createList(o, { format: "Tasks", title: "Open to all", visibility: "Public" });
  await addItem(o, "Sweep the porch");
  await owner.close();
  const visitor = await browser.newContext();
  const v = await visitor.newPage();
  await v.goto(`/l/${id}`);
  await expect(v.getByRole("heading", { name: "Sweep the porch" })).toBeVisible();
  await expect(v.locator(".ie, .ie-date, .ie-field")).toHaveCount(0);
  await visitor.close();
});

test("axe: a list with inline text, at rest and while a field is open @phone", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/l/lst_react_tasks");
  await expect(page.locator(".ie.is-live").first()).toBeVisible();
  const rest = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(rest.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  await page.getByRole("heading", { name: "Paint the shed" }).getByRole("button").click();
  await expect(field(page, "Task")).toBeFocused();
  const open = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(open.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
});

test.describe("without JavaScript", () => {
  // Tall enough for the whole menu form without scrolling the menu.
  test.use({ javaScriptEnabled: false, viewport: { width: 1280, height: 1400 } });
  test("the ⋯ menu keeps the small form, and it saves", async ({ page }) => {
    await signIn(page, freshEmail("ie-nojs"));
    await createList(page, { format: "Tasks", title: "No script edits" });
    await page.locator("#new-item").fill("Wash the car");
    await page.locator("#add-item").getByRole("button", { name: /^Add / }).click();
    const section = page.locator(".item-section").filter({ hasText: "Wash the car" });
    // Plain text: no inline field without JavaScript.
    await expect(section.locator(".ie-view[role=button]")).toHaveCount(0);
    await section.getByRole("button", { name: /More actions for/ }).click();
    await section.locator("summary", { hasText: "Edit task" }).click();
    const form = section.locator("form").filter({ has: page.locator('input[name="intent"][value="edit-item"]') });
    await form.locator('textarea[name="text"]').fill("Wash and wax the car");
    const res = page.waitForResponse((r) => r.request().method() === "POST");
    await form.getByRole("button", { name: "Save" }).click();
    expect((await res).status()).toBe(303);
    await expect(page.getByRole("heading", { name: "Wash and wax the car" })).toBeVisible();
  });

  test("the list's title and description: Settings › Details keeps its form for them", async ({ page }) => {
    await signIn(page, freshEmail("ie-nojs-list"));
    const id = await createList(page, { format: "Tasks", title: "No script list" });
    // "Add a description" is a plain link to that form.
    await expect(page.getByRole("link", { name: "Add a description" })).toHaveAttribute("href", `/app/lists/${id}/settings#details-h`);
    await page.goto(`/app/lists/${id}/settings`);
    await page.locator("summary", { has: page.locator("#details-h") }).click();
    await page.locator('input[name="title"]').fill("No script list, renamed");
    await page.locator('textarea[name="description"]').fill("Said without JavaScript.");
    await page.locator("form", { has: page.locator('input[value="rename"]') }).getByRole("button", { name: "Save" }).click();
    await page.goto(`/l/${id}`);
    await expect(page.locator(".list-title")).toHaveText("No script list, renamed");
    await expect(page.locator(".list-desc")).toHaveText("Said without JavaScript.");
  });
});
