import { expect, test } from "@playwright/test";
import { DEMO, resetMock, signIn } from "./helpers";

// Each test starts from the mock's seed.
test.beforeEach(resetMock);

/**
 * The Board's cards (owner, 29 Nov 2026). Seed: the demo owner's "Kitchen remodel: contractors" (Board look):
 * Ridgeline Builders added by the owner (@quiet-otter-4821), the rest by Claude.
 */
const REMODEL = "/l/lst_remodel";
const card = (page: import("@playwright/test").Page, text: string) => page.locator(".ix-card").filter({ hasText: text });
const marks = (page: import("@playwright/test").Page, text: string) => card(page, text).locator(".ix-avatars .sr-only");

test("who added a card shows only when it says something: an agent's mark stays, the owner's goes for people on the list", async ({ page, browser }) => {
  await signIn(page, DEMO);
  await page.goto(REMODEL);
  // "What is this S icon on each card": the owner's own items carry no mark of the owner.
  await expect(marks(page, "Ridgeline Builders")).not.toContainText(["quiet-otter-4821"]);
  await expect(marks(page, "Oakline Kitchens")).toHaveText(["Claude"]);
  // The opened item still names who added an item when it isn't the owner.
  await card(page, "Oakline Kitchens").click();
  await expect(page.locator("#itm_rm_oakline")).toContainText("Added by");
  // Someone not on the list is told whose items they are.
  await page.request.post("/app/lists/lst_remodel/settings", { form: { intent: "visibility", visibility: "public" }, headers: { origin: new URL(page.url()).origin } });
  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(`${new URL(page.url()).origin}${REMODEL}`);
  await expect(marks(visitor, "Ridgeline Builders")).toContainText(["quiet-otter-4821"]);
});

test("@phone board preset header stays compact without ghost artwork, column outlines, or stacked controls", async ({ page }) => {
  await signIn(page, DEMO);
  const res = await page.request.post("/app/lists/lst_remodel/settings", {
    form: { intent: "theme", theme: "board--forest" },
    headers: { origin: new URL(page.url()).origin },
  });
  expect(res.ok(), `set board--forest: ${res.status()}`).toBe(true);

  await page.goto(REMODEL);
  const nav = page.getByRole("navigation", { name: "List view" });
  const add = page.locator("#add-item");
  const firstCol = page.locator(".ix-column").first();
  await expect(nav).toBeVisible();
  await expect(add).toBeVisible();
  await expect(firstCol).toBeVisible();

  const metrics = await page.evaluate(() => {
    const heroWrap = document.querySelector(".list-hero > .wrap") as HTMLElement;
    const col = document.querySelector(".ix-column") as HTMLElement;
    const navEl = document.querySelector('nav[aria-label="List view"]') as HTMLElement;
    const addEl = document.querySelector("#add-item") as HTMLElement;
    const cols = document.querySelector(".ix-columns") as HTMLElement;
    const nRect = navEl.getBoundingClientRect();
    const aRect = addEl.getBoundingClientRect();
    const cRect = cols.getBoundingClientRect();
    return {
      desktop: window.innerWidth >= 640,
      beforeContent: getComputedStyle(heroWrap, "::before").content,
      colOutlineStyle: getComputedStyle(col).outlineStyle,
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      navY: nRect.top,
      addY: aRect.top,
      navRight: nRect.right,
      addLeft: aRect.left,
      colsTop: cRect.top,
    };
  });

  expect(metrics.beforeContent).toBe("none");
  expect(metrics.colOutlineStyle).toBe("none");
  expect(metrics.overflow).toBeLessThanOrEqual(1);
  if (metrics.desktop) {
    expect(Math.abs(metrics.navY - metrics.addY), JSON.stringify(metrics)).toBeLessThanOrEqual(2);
    expect(metrics.navRight, JSON.stringify(metrics)).toBeLessThanOrEqual(metrics.addLeft);
    expect(metrics.colsTop, JSON.stringify(metrics)).toBeLessThanOrEqual(300);
  }
});
