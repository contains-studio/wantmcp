import { expect, test } from "@playwright/test";
import { atTime, DEMO, resetMock, signIn } from "./helpers";

test.beforeAll(resetMock);

test("the move notice can be dismissed and expires for returning members @phone", async ({ page }) => {
  await atTime(page, "2026-12-26T00:00:00Z");
  await signIn(page, DEMO);
  const notice = page.getByRole("complementary", { name: "New name and address" });
  await expect(notice).toContainText("WantMCP is now ShareList.");
  await notice.getByRole("button", { name: "Dismiss" }).click();
  await expect(notice).toHaveCount(0);
  await page.reload();
  await expect(notice).toHaveCount(0);
  await page.context().clearCookies({ name: "sl_move_seen" });
  await atTime(page, "2027-03-25T00:00:00Z");
  await page.reload();
  await expect(notice).toHaveCount(0);
});
