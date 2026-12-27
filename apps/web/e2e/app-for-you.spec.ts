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

test("For you lives at the top of Activity and folds one kind on one list into one row", async ({ page }) => {
  await signIn(page, FY);
  await page.goto("/app");
  // Lists stay above the fold on /app: For you is on Activity, not /app.
  await expect(page.getByRole("heading", { name: "For you" })).toHaveCount(0);
  await page.goto("/app/activity");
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
  await page.goto("/app/activity");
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
  const post = page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname.startsWith("/app/activity") && r.ok());
  await x.click();
  await expect(page.locator("section[aria-labelledby=for-you-h]")).not.toContainText("things to order by");
  await post;
  await page.reload();
  await expect(page.locator("section[aria-labelledby=for-you-h]")).not.toContainText("order by");
  // Tapping a row's text opens it.
  await page.locator("section[aria-labelledby=for-you-h] a.stretched-link").first().click();
  await expect(page).toHaveURL(/\/l\/lst_rt_fy/);
});

test("opening a folded notice row marks every notice in the row seen and renders no empty list", async ({ page }) => {
  await signIn(page, FY);
  await page.goto("/app/activity");
  const section = page.locator("section[aria-labelledby=for-you-h]");
  await expect(section.locator("ul:not(:has(li))")).toHaveCount(0);
  const foldedRow = section.locator("li.card").filter({ hasText: "4 things to order by Mon 30 Nov" });
  await expect(foldedRow).toHaveCount(1);
  await foldedRow.locator("a.stretched-link").click();
  await expect(page).toHaveURL(/\/l\/lst_rt_fy/);
  await page.goto("/app/activity");
  await expect(page.locator("section[aria-labelledby=for-you-h]")).not.toContainText("order by");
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
  test("Claude links to the current connector and explains OAuth in dark and light mode", async ({ page }) => {
    await page.goto("/connect?app=claude");
    const link = page.getByRole("link", { name: /Open Claude Connectors/ });
    const colors = new Set<string>();
    for (const colorScheme of ["dark", "light"] as const) {
      await page.emulateMedia({ colorScheme });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("href", "https://claude.ai/customize/connectors");
      await expect(page.locator("#steps")).toContainText("OAuth");
      await expect(page.locator('img[src*="claude-add-custom-connector"]')).toHaveCount(0);
      colors.add(await link.evaluate((el) => getComputedStyle(el).color));
    }
    expect(colors.size).toBe(2);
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
