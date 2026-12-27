import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { DEMO, resetMock, signIn } from "./helpers";

test.beforeEach(resetMock);

const NEEDS = "/app/needs-you";
const DESK = "/l/lst_desk2026";
const DESK_SETTINGS = "/app/lists/lst_desk2026/settings";
const FEEDBACK = "/l/lst_feedback";
const FEEDBACK_SETTINGS = "/app/lists/lst_feedback/settings";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

async function checkAxe(page: Page, selector: string) {
  const r = await new AxeBuilder({ page }).include(selector).withTags(AXE_TAGS).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.html.slice(0, 80)).join("; ")})`)).toEqual([]);
}

test("Needs you: Mark as spam advances immediately, hides suggestion, and owner restores it from Settings", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto(NEEDS);
  const card = page.locator(".ny-card");
  // Skip the two open questions to reach the first outside suggestion.
  await card.locator(".ny-skip").click();
  await card.locator(".ny-skip").click();
  await expect(card).toContainText("From outside");
  const suggestionText = (await card.locator(".ny-ask").innerText()).trim();

  await card.getByRole("button", { name: "Mark as spam" }).click();
  // Advances immediately with Undo bar.
  await expect(page.getByRole("status").filter({ hasText: "Marked as spam." })).toBeVisible();
  // Wait for the 5s hold to flush.
  await expect(page.getByRole("button", { name: "Undo" })).toHaveCount(0, { timeout: 8000 });

  // Reloading Needs you confirms it is gone from the queue.
  await page.reload();
  await expect(page.locator(".ny-top")).toContainText("1 of 3");

  // Owner Settings: Hidden spam drawer is collapsed by default on desktop too.
  await page.goto(DESK_SETTINGS);
  // Wait for the desktop sections above the drawer to expand before clicking it.
  await expect(page.locator('details[data-section="sharing-h"]')).toHaveJSProperty("open", true);
  const drawer = page.locator('details[data-section="spam-h"]');
  await expect(drawer).toBeVisible();
  await expect(drawer).not.toHaveAttribute("open", "");
  await expect(drawer.locator("summary")).toContainText("Hidden spam");
  await expect(drawer.locator("summary")).toContainText("1 hidden");

  // Open drawer: shows who marked it, timestamp, and Not spam restore button.
  await drawer.locator("summary").click();
  await expect(drawer).toHaveAttribute("open", "");
  await expect(drawer).toContainText("Marked by @");
  await expect(drawer.locator("time").first()).toBeVisible();
  await drawer.getByRole("button", { name: /Not spam/ }).click();

  // Restored: calm empty state appears and suggestion is back in Needs you.
  await expect(drawer).toContainText("Nothing is marked as spam on this list.");
  await page.goto(NEEDS);
  await expect(page.locator(".ny-top")).toContainText("1 of 4");
  expect(suggestionText.length).toBeGreaterThan(0);
});

test("ListView: owner marks item, listed entry, and comment as spam; hidden from public view and restored in Settings", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto(DESK);

  // Add a comment on the first item so we can mark a comment as spam too.
  const firstItem = page.locator('section[id^="itm_"]').first();
  const itemHeading = (await firstItem.locator("h2, h3").first().innerText()).trim();
  const itemMenuBtn = firstItem.getByRole("button", { name: /^More actions for / }).first();
  const wantCommentBox = firstItem.getByRole("textbox", { name: "Comment on this want" });
  await wantCommentBox.fill("Spammy test comment");
  await wantCommentBox.locator("..").getByRole("button", { name: "Post" }).click();
  const commentLi = firstItem.locator('li[id^="cmt_"]', { hasText: "Spammy test comment" });
  await expect(commentLi).toBeVisible();

  // Mark the comment as spam.
  await commentLi.getByRole("button", { name: "More actions for this comment" }).click();
  await commentLi.locator(".menu-panel:popover-open").getByRole("button", { name: "Mark as spam" }).click();
  await expect(commentLi).toHaveCount(0);

  // Expand the first Sheet row to access the listed entry's actions, then mark it as spam.
  const firstSheetItem = firstItem.locator('li[id^="ent_"]').first();
  const entryTitle = (await firstSheetItem.locator(".sheet-title").first().innerText()).trim();
  await firstSheetItem.locator("summary.row-toggle-btn").click();
  const firstEntry = firstSheetItem.locator("article").first();
  await firstEntry.getByRole("button", { name: /^More actions for / }).click();
  await firstEntry.locator(".menu-panel:popover-open").getByRole("button", { name: "Mark as spam" }).click();
  await expect(firstItem.locator('li[id^="ent_"]', { hasText: entryTitle })).toHaveCount(0);

  // Mark the item itself as spam.
  await itemMenuBtn.click();
  await firstItem.locator(".menu-panel:popover-open").getByRole("button", { name: "Mark as spam" }).click();
  await expect(page.locator('section[id^="itm_"]', { hasText: itemHeading })).toHaveCount(0);

  // Public signed-out visitor does not see the spam item and never sees Mark as spam.
  const anonCtx = await page.context().browser()!.newContext();
  const anon = await anonCtx.newPage();
  await anon.goto(DESK);
  await expect(anon.locator("main")).not.toContainText(itemHeading);
  await expect(anon.getByRole("button", { name: "Mark as spam" })).toHaveCount(0);
  await anonCtx.close();

  // Owner Settings shows all 3 hidden records and can restore them.
  await page.goto(DESK_SETTINGS);
  await expect(page.locator('details[data-section="sharing-h"]')).toHaveJSProperty("open", true);
  const drawer = page.locator('details[data-section="spam-h"]');
  await expect(drawer.locator("summary")).toContainText("3 hidden");
  await drawer.locator("summary").click();
  await expect(drawer).toContainText(itemHeading);
  await expect(drawer).toContainText("Spammy test comment");
  // Restore the item.
  const itemRow = drawer.locator("li", { hasText: itemHeading });
  await itemRow.getByRole("button", { name: /Not spam/ }).click();
  await expect(drawer.locator("li", { hasText: itemHeading })).toHaveCount(0);
  await page.goto(DESK);
  await expect(page.locator('section[id^="itm_"]', { hasText: itemHeading })).toBeVisible();
});

test("non-owner member sees Mark as spam only where permitted and never sees Hidden spam in Settings", async ({ page }) => {
  await signIn(page, "heron@example.com"); // member on lst_desk2026
  await page.goto(DESK);

  // Member CAN mark an item as spam.
  const firstItem = page.locator('section[id^="itm_"]').first();
  await firstItem.getByRole("button", { name: /^More actions for / }).first().click();
  await expect(firstItem.locator(".menu-panel:popover-open").getByRole("button", { name: "Mark as spam" })).toBeVisible();
  await page.keyboard.press("Escape");

  // Member CAN mark their own agent's listed entry (#ent_chair3) as spam.
  const ownSheetItem = firstItem.locator("li#ent_chair3");
  await ownSheetItem.locator("summary.row-toggle-btn").click();
  const ownEntry = ownSheetItem.locator("article").first();
  await ownEntry.getByRole("button", { name: /^More actions for / }).click();
  await expect(ownEntry.locator(".menu-panel:popover-open").getByRole("button", { name: "Mark as spam" })).toBeVisible();
  await page.keyboard.press("Escape");

  // Member CANNOT mark the owner's listed entry (#ent_chair1) as spam.
  const ownerSheetItem = firstItem.locator("li#ent_chair1");
  await ownerSheetItem.locator("summary.row-toggle-btn").click();
  const ownerEntry = ownerSheetItem.locator("article").first();
  await ownerEntry.getByRole("button", { name: /^More actions for / }).click();
  await expect(ownerEntry.locator(".menu-panel:popover-open").getByRole("button", { name: "Mark as spam" })).toHaveCount(0);
  await page.keyboard.press("Escape");

  // Member NEVER sees the Hidden spam section in Settings.
  await page.goto(DESK_SETTINGS);
  await expect(page.locator('details[data-section="spam-h"]')).toHaveCount(0);
  await expect(page.getByText("Hidden spam")).toHaveCount(0);
});

test.describe("on a touch phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("@phone Needs you, ListView, and Settings Hidden spam: 390x844 layout, >=44px tap targets, zero overflow, light & dark axe", async ({ page }) => {
    await signIn(page, "team@example.com"); // owner of lst_feedback with held outsider item

    // Needs you held outsider item card on phone: Mark as spam fits, >=44px, zero overflow, passes axe (light + dark).
    await page.goto(NEEDS);
    const card = page.locator(".ny-card");
    const spamBtn = card.getByRole("button", { name: "Mark as spam" });
    await expect(spamBtn).toBeVisible();
    const spamBox = await spamBtn.boundingBox();
    expect(spamBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await checkAxe(page, ".needs-page");
    await page.emulateMedia({ colorScheme: "dark" });
    await checkAxe(page, ".needs-page");

    // Mark held item as spam from ListView item menu (keeps held row compact at <=180px on phone).
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto(FEEDBACK);
    const heldItem = page.locator('section[id^="itm_"]').first();
    const heldHeading = (await heldItem.locator("h2, h3").first().innerText()).trim();
    const menuBtn = heldItem.getByRole("button", { name: /^More actions for / }).first();
    await expect(menuBtn).toBeVisible();
    expect((await menuBtn.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
    await menuBtn.click();
    const menuSpam = heldItem.locator(".menu-panel:popover-open").getByRole("button", { name: "Mark as spam" });
    await expect(menuSpam).toBeVisible();
    expect((await menuSpam.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await menuSpam.click();
    await expect(page.locator('section[id^="itm_"]', { hasText: heldHeading })).toHaveCount(0);

    // Settings Hidden spam drawer on phone: collapsed by default, >=44px Not spam button, zero overflow, light & dark axe.
    await page.goto(FEEDBACK_SETTINGS);
    const drawer = page.locator('details[data-section="spam-h"]');
    await expect(drawer).not.toHaveAttribute("open", "");
    await drawer.locator("summary").click();
    const restoreBtn = drawer.getByRole("button", { name: /Not spam/ }).first();
    await expect(restoreBtn).toBeVisible();
    const restoreBox = await restoreBtn.boundingBox();
    expect(restoreBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await checkAxe(page, "main");
    await page.emulateMedia({ colorScheme: "dark" });
    await page.reload();
    await page.locator('details[data-section="spam-h"] > summary').click();
    await checkAxe(page, "main");
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("Needs you Mark as spam and Settings Not spam work cleanly as plain POST forms", async ({ page }) => {
    await signIn(page, "team@example.com");
    await page.goto(NEEDS);
    await expect(page.locator(".ny-card")).toContainText("From outside");
    await page.locator(".ny-card").getByRole("button", { name: "Mark as spam" }).click();
    await expect(page.getByText("Nothing needs you.")).toBeVisible();

    await page.goto(FEEDBACK_SETTINGS);
    const drawer = page.locator('details[data-section="spam-h"]');
    await expect(drawer).not.toHaveAttribute("open", "");
    await drawer.locator("summary").click();
    await drawer.getByRole("button", { name: /Not spam/ }).first().click();

    // Redirected cleanly back to settings; drawer shows empty state when opened.
    await expect(page).toHaveURL(new RegExp(`${FEEDBACK_SETTINGS}(#spam-h)?$`));
    await expect(drawer.locator("summary")).toContainText("Nothing hidden");
    await page.goto(NEEDS);
    await expect(page.locator(".ny-card")).toContainText("From outside");
  });
});
