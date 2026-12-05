import { expect, test } from "@playwright/test";
import { resetMock } from "./helpers";

test.beforeAll(resetMock);

test("a product's other pictures (SPEC 35.6): thumbnails under the main one, tapping one shows it", async ({ page }) => {
  await page.goto("/l/lst_desk2026#itm_chair");
  await page.locator("summary.row-toggle-btn", { hasText: "Ridgeline task chair (refurbished)" }).click();
  const card = page.getByRole("article", { name: "Ridgeline task chair (refurbished)" });
  const thumbs = card.getByRole("group", { name: "2 pictures" });
  await expect(thumbs).toBeVisible();
  const main = card.locator(".product-img img");
  await expect(main).toHaveAttribute("src", "/mock-images/chair-b.svg");
  await expect(thumbs.getByRole("button", { name: "Picture 1 of 2" })).toHaveAttribute("aria-pressed", "true");
  await thumbs.getByRole("button", { name: "Picture 2 of 2" }).click();
  await expect(main).toHaveAttribute("src", "/mock-images/chair-a.svg");
  await expect(thumbs.getByRole("button", { name: "Picture 2 of 2" })).toHaveAttribute("aria-pressed", "true");
  const box = await thumbs.getByRole("button", { name: "Picture 1 of 2" }).boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(44);
  // A product with one picture shows no thumbnails.
  await page.locator("summary.row-toggle-btn", { hasText: "ErgoForm Mesh Pro task chair" }).click();
  await expect(page.getByRole("article", { name: "ErgoForm Mesh Pro task chair" }).locator(".product-img img")).toBeVisible();
  await expect(page.getByRole("article", { name: "ErgoForm Mesh Pro task chair" }).locator(".photo-thumbs")).toHaveCount(0);
});
