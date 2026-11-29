import { expect, test } from "@playwright/test";
import { resetMock, signIn } from "./helpers";

// Each test starts from the mock's seed.
test.beforeEach(resetMock);

/**
 * /app (hourly review, 29 Nov 2026). Seed: routines-foryou@example.com owns "Christmas presents" with an open question
 * on the kettle, four order-by notices for Mon 30 Nov, a due-soon notice about the kettle, a countdown, an at-price
 * and an added notice.
 */
const FY = "routines-foryou@example.com";

test("Needs you comes first; For you folds one kind on one list into one row and says it once", async ({ page }) => {
  await signIn(page, FY);
  await page.goto("/app");
  const waiting = page.getByRole("link", { name: /needs? you/ });
  const forYou = page.getByRole("heading", { name: "For you" });
  expect((await waiting.boundingBox())!.y).toBeLessThan((await forYou.boundingBox())!.y);
  const section = page.locator("section[aria-labelledby=for-you-h]");
  const rows = section.locator("li.card");
  // Four order-by notices: one row.
  await expect(rows.first()).toContainText('4 things to order by Mon 30 Nov: "Wool socks for Dad", "A puzzle for Gran" and 2 more');
  await expect(section).not.toContainText("Order by Mon 30 Nov so it arrives in time");
  // The kettle waits on the person under Waiting on you: its notice isn't said again here.
  await expect(section).not.toContainText("Due tomorrow");
  // At most three rows, then the rest behind Show all.
  await expect(rows.filter({ visible: true })).toHaveCount(3);
  await section.getByText("Show all (4)").click();
  await expect(rows.filter({ visible: true })).toHaveCount(4);
  // One list: its name isn't repeated under each row.
  await expect(rows.first()).not.toContainText("Christmas presents");
});

test("the whole notice is its tap target; the ✕ is its own and dismisses the folded row's every notice", async ({ page }) => {
  await signIn(page, FY);
  await page.goto("/app");
  const row = page.locator("section[aria-labelledby=for-you-h] li.card").first();
  const card = (await row.boundingBox())!;
  const link = row.locator("a.stretched-link");
  // The link's reach covers the card (its ::after fills it).
  const reach = await link.evaluate((a) => { const r = a.closest("li")!.getBoundingClientRect(); const s = getComputedStyle(a, "::after"); return { inset: s.inset, position: s.position, w: r.width, h: r.height }; });
  expect(reach.position).toBe("absolute");
  expect(reach.inset).toBe("0px");
  expect(card.height).toBeGreaterThan(44);
  const x = row.getByRole("button", { name: /^Dismiss/ });
  const xb = (await x.boundingBox())!;
  expect(xb.width).toBeGreaterThanOrEqual(44);
  expect(xb.height).toBeGreaterThanOrEqual(44);
  await x.click();
  await expect(page.locator("section[aria-labelledby=for-you-h]")).not.toContainText("things to order by");
  await page.reload();
  await expect(page.locator("section[aria-labelledby=for-you-h]")).not.toContainText("order by");
  // Tapping a row's text opens it.
  await page.locator("section[aria-labelledby=for-you-h] a.stretched-link").first().click();
  await expect(page).toHaveURL(/\/l\/lst_rt_fy/);
});

test("a list card says which question was answered", async ({ page }) => {
  await signIn(page, FY);
  // Answered in Needs you (sent after its 5 seconds of Undo).
  await page.goto("/app/needs-you");
  await page.locator(".ny-card").filter({ hasText: "Gooseneck or a regular spout?" }).getByRole("button", { name: "Gooseneck", exact: true }).click();
  await expect(page.getByRole("button", { name: "Undo" })).toHaveCount(0, { timeout: 8000 });
  await page.goto("/app");
  const card = page.locator("li, article").filter({ has: page.getByRole("heading", { name: "Christmas presents" }) }).first();
  await expect(card).toContainText("You answered");
  await expect(card).toContainText("“Gooseneck or a regular spout?”");
});

test.describe("/connect", () => {
  test("step 3's screenshot has no caption repeating the step, and is dark in dark mode", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/connect?app=claude");
    const fig = page.locator("figure").filter({ has: page.locator('img[src*="claude-add-custom-connector"]') });
    await expect(fig.locator("figcaption")).toHaveCount(0);
    expect(await fig.locator("img").evaluate((i) => getComputedStyle(i).filter)).toContain("invert");
    await page.emulateMedia({ colorScheme: "light" });
    expect(await fig.locator("img").evaluate((i) => getComputedStyle(i).filter)).toBe("none");
  });

  test("Copy sits to the right of its text, as the server URL's, at 390", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/connect?app=claude");
    for (const name of ["Copy what to say", "Copy the instruction for a scheduled run"]) {
      const copy = page.getByRole("button", { name });
      const row = copy.locator("xpath=..");
      const text = row.locator(":scope > :first-child");
      const t = (await text.boundingBox())!;
      const c = (await copy.boundingBox())!;
      expect(c.x, name).toBeGreaterThan(t.x + t.width - 1);
      expect(c.y, name).toBeLessThan(t.y + t.height);
    }
  });
});
