import { expect, test } from "@playwright/test";
import { resetMock, signIn } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

/** SPEC 26.3: what routines tell a person, under "For you" at the top of /app. */

test("notices: each names its list (they are about two), above the agents' changes; the notice opens it and marks it seen; ✕ dismisses", async ({ page }) => {
  await signIn(page, "routines@example.com");
  await page.goto("/app/activity");
  const forYou = page.getByRole("region", { name: "For you" });
  const price = forYou.getByRole("listitem").filter({ hasText: "At your price: $39.99 at Target" });
  await expect(price).toBeVisible();
  await expect(price).toContainText("Kitchen");
  await expect(forYou.getByRole("listitem").filter({ hasText: "28 days to Christmas" })).toContainText("Ana's birthday");
  // Above the agents' changes.
  const first = await price.boundingBox();
  const change = await forYou.getByRole("listitem").filter({ hasText: "reported you said" }).first().boundingBox();
  if (change) expect(first!.y).toBeLessThan(change.y);
  // The whole card is the notice's link (hourly review, 29 Nov 2026: "Open" was 35×22px).
  await price.getByRole("link", { name: /^At your price: \$39\.99/ }).click();
  await expect(page).toHaveURL(/\/l\/lst_rt_kitchen#itm_rt_pan$/);
  await page.goto("/app/activity");
  await expect(page.getByRole("region", { name: "For you" })).not.toContainText("At your price: $39.99");
  const countdown = page.getByRole("region", { name: "For you" }).getByRole("listitem").filter({ hasText: "28 days to Christmas" });
  const post = page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname.startsWith("/app/activity") && r.ok());
  await countdown.getByRole("button", { name: /^Dismiss/ }).click();
  await expect(page.getByRole("region", { name: "For you" })).not.toContainText("28 days to Christmas");
  await post;
  await page.reload();
  await expect(page.locator("main")).not.toContainText("28 days to Christmas");
});

test("open: never sends anyone to another site", async ({ page }) => {
  await signIn(page, "routines@example.com");
  await page.goto("/app/notices/ntc_nope/open?to=https://evil.example/x");
  await expect(page).toHaveURL(/\/app$/);
});
