import { expect, test } from "@playwright/test";
import { atTime, freshEmail, enterCode, resetMock } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

test("the retired Cards layout: old links redirect, nothing offers it", async ({ page }) => {
  for (const [from, to] of [
    ["/themes/default", /\/themes$/],
    ["/themes?layout=default", /\/themes$/],
    ["/themes?layout=default&occasion=christmas", /\/themes\?layout=sheet&occasion=christmas$/],
    ["/themes/default--christmas", /\/themes\/sheet--christmas$/],
  ] as const) {
    await page.goto(from);
    await expect(page, from).toHaveURL(to);
  }
  await page.goto("/themes");
  await expect(page.getByText("Cards", { exact: true })).toHaveCount(0);
});

test("a season occasion's Sheet preview starts a gift list in its look, after sign-in", async ({ page }) => {
  await atTime(page);
  // (The home page's band of season tiles led here until the owner took it out, 28 Nov 2026; /themes still does.)
  await page.goto("/themes?layout=sheet&occasion=christmas");
  await page.getByRole("link", { name: "Full preview" }).click();
  // The preview's one button starts the list. Signed out: sign in first, then one tap.
  await expect(page).toHaveURL(/\/themes\/sheet--christmas$/);
  await page.getByRole("link", { name: "Start a Christmas list" }).click();
  await expect(page).toHaveURL(/\/login\?next=/);
  await expect(page.getByRole("heading", { level: 1, name: "Start your Christmas list" })).toBeVisible();
  await page.getByLabel("Email", { exact: true }).fill(freshEmail("season"));
  await page.getByRole("button", { name: "Email me a code" }).click();
  await enterCode(page, "123456");
  await expect(page).toHaveURL(/\/start\?occasion=christmas/);
  await page.getByRole("button", { name: "Start the list" }).click();
  await expect(page).toHaveURL(/\/l\/[^/]+$/);
  await expect(page.getByRole("heading", { level: 1, name: "Christmas gifts" })).toBeVisible();
  await expect(page.locator(".themed").first()).toHaveClass(/\bocc-christmas\b/);
});

test("occasions out of season are not offered and their previews redirect", async ({ page }) => {
  for (const from of ["/themes/sheet--valentines", "/themes/halloween", "/themes?layout=sheet&occasion=valentines"]) {
    await page.goto(from);
    await expect(page, from).toHaveURL(/\/themes(\?layout=sheet)?$/);
  }
  await page.goto("/themes");
  await expect(page.getByText("Valentine's Day")).toHaveCount(0);
  await expect(page.getByText("Halloween")).toHaveCount(0);
  await expect(page.getByText("New Year").first()).toBeVisible();
  await expect(page.getByText("Birthday").first()).toBeVisible();
});
