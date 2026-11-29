import { expect, test, type Page } from "@playwright/test";
import { DEMO, resetMock, signIn } from "./helpers";

// Each test starts from the mock's seed.
test.beforeEach(resetMock);

/**
 * Leaving a list (owner, 29 Nov 2026: "a user can't leave a list. we should allow for that in settings in RED section
 * and let them know that their agents will be disconnected as well"; SPEC 33). Seed: @brave-heron-1207 is a member of
 * the demo owner's "Home office refresh" (lst_desk2026), with their agent Muse on it.
 */
const HERON = "heron@example.com";
const DESK = "/app/lists/lst_desk2026/settings";
const leave = (page: Page) => page.locator("section[aria-labelledby=leave-h]");

test("a member leaves: the confirmation names their agents; back on /app, one line says so and the list is gone", async ({ page }) => {
  await signIn(page, HERON);
  await page.goto(DESK);
  await expect(leave(page).getByRole("heading", { name: "Leave this list" })).toBeVisible();
  await leave(page).getByText("Leave this list…").click();
  await expect(leave(page)).toContainText("Leave “Home office refresh, Black Friday 2026”? You'll lose access, and this agent of yours will be disconnected from it: Muse. What you've added stays.");
  await leave(page).getByRole("button", { name: "Leave the list" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByRole("status").filter({ hasText: "You left “Home office refresh, Black Friday 2026”. Muse was disconnected from it." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Home office refresh, Black Friday 2026" })).toHaveCount(0);
});

test("Cancel takes the confirmation away; the list's only owner has no Leave, only Give away or delete", async ({ page, browser }) => {
  await signIn(page, HERON);
  await page.goto(DESK);
  await leave(page).getByText("Leave this list…").click();
  await expect(leave(page).getByRole("button", { name: "Leave the list" })).toBeVisible();
  // Confirming: only the question, then the two buttons side by side; nothing said twice.
  await expect(leave(page).getByText("You'll lose access to it. What you've added stays.")).toBeHidden();
  const [go, cancel] = [leave(page).getByRole("button", { name: "Leave the list" }), leave(page).getByRole("link", { name: "Cancel" })];
  const [g, c] = [(await go.boundingBox())!, (await cancel.boundingBox())!];
  expect(Math.abs(g.y - c.y)).toBeLessThan(4);
  expect(Math.min(g.height, c.height)).toBeGreaterThanOrEqual(44);
  await cancel.click();
  await expect(leave(page).getByRole("button", { name: "Leave the list" })).toBeHidden();
  await expect(leave(page).getByText("Leave this list…")).toBeVisible();
  const owner = await (await browser.newContext()).newPage();
  await signIn(owner, DEMO);
  await owner.goto(DESK);
  await expect(owner.locator("#danger-h")).toBeVisible();
  await expect(leave(owner)).toHaveCount(0);
});

test("the owner's Activity says who left", async ({ page, browser }) => {
  await signIn(page, HERON);
  await page.goto(DESK);
  await leave(page).getByText("Leave this list…").click();
  await leave(page).getByRole("button", { name: "Leave the list" }).click();
  await expect(page).toHaveURL(/\/app$/);
  const owner = await (await browser.newContext()).newPage();
  await signIn(owner, DEMO);
  await owner.goto("/app/activity?list=lst_desk2026");
  await expect(owner.locator("main")).toContainText("brave-heron-1207 left the list");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("Leave is a fold and a form", async ({ page }) => {
    await signIn(page, HERON);
    await page.goto(DESK);
    await leave(page).getByText("Leave this list…").click();
    await leave(page).getByRole("button", { name: "Leave the list" }).click();
    await expect(page).toHaveURL(/\/app$/);
    await expect(page.locator("main")).toContainText("You left “Home office refresh, Black Friday 2026”.");
  });
});
