import { expect, test } from "@playwright/test";
import { freshEmail, resetMock, signIn } from "./helpers";

test.beforeAll(resetMock);

test("pick a handshake and background independently, reload and restore the public icon @phone", async ({ page, request }) => {
  await page.goto("/");
  const mark = page.locator(".mark-trigger image");
  await expect(mark).toHaveAttribute("href", "/icons/team-aqua.svg");
  const social = await page.locator('meta[property="og:image"]').getAttribute("content");
  await page.getByRole("button", { name: "Choose a color palette" }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("link", { name: "Choose app icon" }).click();
  await expect(page).toHaveURL(/\/icon$/);
  const saved = page.getByRole("status").filter({ hasText: "Icon saved." });
  const pick = page.getByRole("region", { name: "App icon" });
  await pick.getByLabel("Two agents", { exact: true }).check();
  await pick.getByLabel("Butter", { exact: true }).check();
  await expect(pick.locator("img").first()).toHaveAttribute("src", "/icons/agents-butter.svg");
  await expect(mark).toHaveAttribute("href", "/icons/team-aqua.svg");
  await pick.getByRole("button", { name: "Save icon" }).click();
  await expect(saved).toBeVisible();
  await expect(mark).toHaveAttribute("href", "/icons/agents-butter.svg");
  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute("href", "/icons/agents-butter.svg");
  const res = await page.goto("/");
  expect(res!.headers()["cache-control"]).toMatch(/no-store/);
  await expect(mark).toHaveAttribute("href", "/icons/agents-butter.svg");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", social!);
  await expect(page.locator("html")).toHaveAttribute("data-account-theme", "stickerbook");
  // Playwright's separate API context has no personal cookies.
  expect(await (await request.get("/")).text()).not.toContain("agents-butter.svg");
  await page.goto("/icon");
  await pick.getByRole("button", { name: "Use default" }).click();
  await expect(saved).toBeVisible();
  await expect(pick.getByLabel("Aqua", { exact: true })).toBeChecked();
  await expect(pick.getByLabel("Person and agent", { exact: true })).toBeChecked();
  await page.reload();
  await expect(mark).toHaveAttribute("href", "/icons/team-aqua.svg");
});

test("an invalid icon does not modify a browser's appearance", async ({ request }) => {
  const response = await request.post("/theme.data", { form: { intent: "app-icon", pair: "../foo", background: "mint" } });
  expect(response.status()).toBe(400);
  expect(await response.text()).toContain("Choose a handshake and a background.");
  expect(response.headers()["set-cookie"]).toBeUndefined();
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the account form saves the same browser preference and stays on the form", async ({ page }) => {
    await signIn(page, freshEmail("choose-icon"));
    await page.goto("/app/account#app-icon");
    const region = page.getByRole("region", { name: "App icon" });
    await region.getByLabel("Two people", { exact: true }).check();
    await region.getByLabel("Mint", { exact: true }).check();
    await region.getByRole("button", { name: "Save icon" }).click();
    await expect(page.locator(".mark-trigger image")).toHaveAttribute("href", "/icons/people-mint.svg");
    await expect(page).toHaveURL(/\/app\/account#app-icon$/);
  });
});
