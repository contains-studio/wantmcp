import { expect, test } from "@playwright/test";
import { freshEmail, resetMock, signIn } from "./helpers";

test.beforeAll(resetMock);

test("pick a transparent handshake, reload and restore the public icon @phone", async ({ page, request }) => {
  await page.goto("/");
  const mark = page.locator(".mark-trigger image");
  await expect(mark).toHaveAttribute("href", "/icons/team.svg");
  const vector = page.locator('link[rel="icon"][type="image/svg+xml"]');
  const bitmap = page.locator('link[rel="icon"][type="image/png"]');
  const touch = page.locator('link[rel="apple-touch-icon"]');
  const fallback = page.locator('link[rel="icon"][href*="favicon.ico"]');
  await expect(fallback).toHaveAttribute("href", /^\/favicon\.ico\?v=.+/);
  await expect(vector).toHaveAttribute("href", /^\/icons\/team\.svg\?v=.+/);
  await expect(bitmap).toHaveAttribute("href", /^\/icons\/team\.png\?v=.+/);
  await expect(touch).toHaveAttribute("href", (await bitmap.getAttribute("href"))!);
  const social = await page.locator('meta[property="og:image"]').getAttribute("content");
  await page.getByRole("button", { name: "Choose a color palette" }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("link", { name: "Choose app icon" }).click();
  await expect(page).toHaveURL(/\/icon$/);
  const saved = page.getByRole("status").filter({ hasText: "Icon saved." });
  const pick = page.getByRole("region", { name: "App icon" });
  await expect(pick.getByRole("radio")).toHaveCount(4);
  await expect(pick.getByText("Background")).toHaveCount(0);
  await expect(pick.locator('[name="background"]')).toHaveCount(0);
  const drawings = pick.locator(".icon-option image");
  await expect(drawings).toHaveCount(4);
  for (const drawing of await drawings.all()) {
    const alpha = await drawing.evaluate(async (source) => {
      const img = new Image();
      img.src = source.getAttribute("href")!;
      await img.decode();
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0, 128, 128);
      return [[15, 20], [64, 60], [110, 18]].map(([x, y]) => ctx.getImageData(x, y, 1, 1).data[3]);
    });
    expect(alpha).toEqual([0, 255, 0]);
  }
  await pick.getByLabel("Two agents", { exact: true }).check();
  await expect(pick.locator("image").first()).toHaveAttribute("href", "/icons/agents.svg");
  await expect(mark).toHaveAttribute("href", "/icons/team.svg");
  await pick.getByRole("button", { name: "Save icon" }).click();
  await expect(saved).toBeVisible();
  await expect(mark).toHaveAttribute("href", "/icons/agents.svg");
  await expect(fallback).toHaveCount(0);
  await expect(vector).toHaveAttribute("href", /^\/icons\/agents\.svg\?v=.+/);
  await expect(bitmap).toHaveAttribute("href", /^\/icons\/agents\.png\?v=.+/);
  await expect(touch).toHaveAttribute("href", (await bitmap.getAttribute("href"))!);
  const res = await page.goto("/");
  expect(res!.headers()["cache-control"]).toMatch(/no-store/);
  await expect(mark).toHaveAttribute("href", "/icons/agents.svg");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", social!);
  await expect(page.locator("html")).toHaveAttribute("data-account-theme", "stickerbook");
  // Playwright's separate API context has no personal cookies.
  expect(await (await request.get("/")).text()).not.toContain("/icons/agents.svg");
  await page.goto("/icon");
  await pick.getByRole("button", { name: "Use default" }).click();
  await expect(saved).toBeVisible();
  await expect(pick.getByLabel("Person and agent", { exact: true })).toBeChecked();
  await page.reload();
  await expect(mark).toHaveAttribute("href", "/icons/team.svg");
  await expect(bitmap).toHaveAttribute("href", /^\/icons\/team\.png\?v=.+/);
  await expect(fallback).toHaveCount(1);
});

test("a saved pairing survives the switch to transparent icons and a dark palette @phone", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "sl_icon", value: "partner-cream", url: baseURL! }]);
  await page.goto("/icon");
  const pick = page.getByRole("region", { name: "App icon" });
  await expect(pick.getByLabel("Agent and person", { exact: true })).toBeChecked();
  await page.getByRole("button", { name: "Choose a color palette" }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Cobalt", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-account-theme", "cobalt");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.keyboard.press("Escape");
  await expect(page.locator(".mark-tray")).toBeHidden();
  await expect(page.locator(".mark-trigger image")).toHaveAttribute("href", "/icons/partner.svg");
  await expect(pick.locator("image").first()).toHaveAttribute("href", "/icons/partner.svg");
  await pick.getByRole("button", { name: "Save icon" }).click();
  await expect(pick.getByRole("status")).toHaveText("Icon saved.");
  expect((await context.cookies()).find(c => c.name === "sl_icon")?.value).toBe("partner");
});

test("an invalid icon does not modify a browser's appearance", async ({ request }) => {
  const response = await request.post("/theme.data", { form: { intent: "app-icon", pair: "../foo", background: "mint" } });
  expect(response.status()).toBe(400);
  expect(await response.text()).toContain("Choose a handshake.");
  expect(response.headers()["set-cookie"]).toBeUndefined();
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the account form saves the same browser preference and stays on the form", async ({ page }) => {
    await signIn(page, freshEmail("choose-icon"));
    await page.goto("/app/account#app-icon");
    const region = page.getByRole("region", { name: "App icon" });
    await region.getByLabel("Two people", { exact: true }).check();
    await expect(region.getByRole("radio")).toHaveCount(4);
    await region.getByRole("button", { name: "Save icon" }).click();
    await expect(page.locator(".mark-trigger image")).toHaveAttribute("href", "/icons/people.svg");
    await expect(page).toHaveURL(/\/app\/account#app-icon$/);
  });
});
