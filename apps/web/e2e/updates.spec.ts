import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { DEMO, resetMock, signIn } from "./helpers";

// Each test starts from the mock's seed.
test.beforeEach(resetMock);

/**
 * A task's update in one field (owner, 29 Nov 2026: "post an update should be open by default and should just be one
 * field not 3. its just a comment"). Seed: the demo owner's "Kitchen remodel: contractors" (tasks, Board look), where
 * Ridgeline Builders has three updates from Claude.
 */
const RIDGELINE = "/l/lst_remodel#itm_rm_ridgeline";
const item = (page: Page) => page.locator("#itm_rm_ridgeline");
const field = (page: Page) => item(page).getByRole("textbox", { name: "Write an update" });

test("the opened task has its update field open: one field, one Post button, not focused", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, DEMO);
  await page.goto(RIDGELINE);
  await expect(field(page)).toBeVisible();
  await expect(field(page)).toHaveAttribute("placeholder", "Write an update…");
  await expect(item(page).locator(".update-composer").getByRole("textbox")).toHaveCount(1);
  await expect(item(page).getByText("Post an update", { exact: true })).toHaveCount(0);
  const post = item(page).getByRole("button", { name: "Post", exact: true });
  expect((await post.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  // Above the updates (newest first), so a post appears right under it; no "No updates yet." beside an open field.
  const fieldY = (await field(page).boundingBox())!.y;
  expect(fieldY).toBeLessThan((await item(page).locator(".text-entry").first().boundingBox())!.y);
  // No keyboard popping up: nothing in the item takes focus on its own.
  expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe("TEXTAREA");
});

test("Enter makes a new line; Post posts; the update reads as a comment, newest first, its address a link", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto(RIDGELINE);
  await field(page).click();
  await page.keyboard.type("Called Dana back");
  await page.keyboard.press("Enter");
  await page.keyboard.type("She can start 4 Jan. Plans: https://example.com/plans.");
  await expect(field(page)).toHaveValue("Called Dana back\nShe can start 4 Jan. Plans: https://example.com/plans.");
  await expect(item(page).locator(".text-entry")).toHaveCount(3);
  await item(page).getByRole("button", { name: "Post", exact: true }).click();
  await expect(item(page).locator(".text-entry")).toHaveCount(4);
  const mine = item(page).locator(".text-entry").first();
  // One plain paragraph: no headline, the address linked where it stands and not listed again under it.
  await expect(mine.getByRole("heading")).toHaveCount(0);
  await expect(mine.locator("p.entry-body")).toHaveText("Called Dana back\nShe can start 4 Jan. Plans: example.com/plans (opens in a new tab).");
  await expect(mine.getByRole("link", { name: /example\.com\/plans/ })).toHaveAttribute("href", "https://example.com/plans");
  await expect(mine.getByRole("link", { name: /example\.com\/plans/ })).toHaveCount(1);
  // Still the person's to use as the result.
  await expect(mine.getByRole("button", { name: "Use this and mark done" })).toBeVisible();
  // The field is empty again, ready for the next one; agents' updates keep their headline.
  await expect(field(page)).toHaveValue("");
  await expect(item(page).locator(".text-entry").nth(1).getByRole("heading")).toHaveText("Sent the revised quote");
});

test("a person edits their update in the same one field", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto(RIDGELINE);
  await field(page).fill("Asked about the permit");
  await item(page).getByRole("button", { name: "Post", exact: true }).click();
  const mine = item(page).locator(".text-entry").first();
  await expect(mine).toContainText("Asked about the permit");
  await mine.getByRole("button", { name: /^More actions for/ }).click();
  await page.locator(":popover-open").getByText("Edit update").click();
  const edit = page.locator(":popover-open").getByRole("textbox", { name: "Your update" });
  await expect(edit).toHaveValue("Asked about the permit");
  await edit.fill("Asked about the permit\nIt's included in the quote.");
  await page.locator(":popover-open").getByRole("button", { name: "Save" }).click();
  await expect(item(page).locator(".text-entry").first().locator("p.entry-body")).toHaveText("Asked about the permit\nIt's included in the quote.");
});

test("a look without a panel keeps Post an update behind its link, and it opens the same one field", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/app/lists/lst_remodel/settings");
  await page.request.post("/app/lists/lst_remodel/settings", { form: { intent: "theme", theme: "checklist" }, headers: { origin: new URL(page.url()).origin } });
  await page.goto("/l/lst_remodel");
  await expect(page.locator(".update-composer").filter({ visible: true })).toHaveCount(0);
  await item(page).getByText("Post an update", { exact: true }).click();
  await expect(field(page)).toBeVisible();
  await expect(item(page).locator(".add-entry").getByRole("textbox")).toHaveCount(1);
});

test("readers see no field", async ({ page, browser }) => {
  await signIn(page, DEMO);
  await page.goto("/app/lists/lst_remodel/settings");
  const origin = new URL(page.url()).origin;
  await page.request.post("/app/lists/lst_remodel/settings", { form: { intent: "visibility", visibility: "public" }, headers: { origin } });
  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(`${origin}${RIDGELINE}`);
  await expect(visitor.locator("#itm_rm_ridgeline .text-entry").first()).toBeVisible();
  await expect(visitor.locator(".update-composer")).toHaveCount(0);
});

test("axe on the opened task with its field, dark", async ({ page }) => {
  await signIn(page, DEMO);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(RIDGELINE);
  await expect(field(page)).toBeVisible();
  const r = await new AxeBuilder({ page }).include("#itm_rm_ridgeline").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the field is there and Post is a plain form", async ({ page }) => {
    await signIn(page, DEMO);
    await page.goto(RIDGELINE);
    await field(page).fill("Left a voicemail");
    await item(page).getByRole("button", { name: "Post", exact: true }).click();
    await page.goto(RIDGELINE);
    await expect(item(page).locator(".text-entry").first().locator("p.entry-body")).toHaveText("Left a voicemail");
  });
});
