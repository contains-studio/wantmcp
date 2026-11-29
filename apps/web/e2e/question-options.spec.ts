import { expect, test, type Page } from "@playwright/test";
import { DEMO, resetMock, signIn } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

/**
 * An agent's question with long options (ask_owner: up to 6, up to 80 characters each), on a phone. Production, 29 Nov
 * 2026: two options of about 50 characters were 363 and 402px wide on one line, so the list page was 470px wide and
 * scrolled sideways. Each option wraps inside the question card, left-aligned, at least 44px tall to the touch.
 * Seed: the demo owner's monitor question has six options, two of them 80 characters long.
 */
const LONG = ["Keep the cheaper one and I will buy a separate charger for the desk, if it works", "Wait for the Cyber Monday price on the model with both, and tell me if it drops."];
const LOOKS = ["sheet", "today", "doc", "board", "sections", "heat", "tracker", "gallery"];
const PHONE = { width: 390, height: 844 };

test.use({ hasTouch: true, colorScheme: "dark" });

/** Nothing wider than the viewport, no sideways scroll, and each answer inside its card, wrapping, 44px or taller. */
async function expectFits(page: Page, group: ReturnType<Page["locator"]>, where: string) {
  for (const o of LONG) expect(o.length, o).toBe(80);
  await expect(group.getByRole("button", { name: LONG[0] })).toBeVisible();
  const m = await group.evaluate((card) => {
    const box = card.getBoundingClientRect();
    const buttons = [...card.querySelectorAll("button, summary")].filter((b) => (b as HTMLElement).offsetParent);
    return {
      docWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      card: { left: box.left, right: box.right },
      buttons: buttons.map((b) => {
        const r = b.getBoundingClientRect();
        const cs = getComputedStyle(b);
        return { text: (b.textContent ?? "").trim(), left: r.left, right: r.right, height: r.height, lines: Math.round(r.height / parseFloat(cs.lineHeight)), align: cs.textAlign };
      }),
    };
  });
  expect(m.docWidth, `${where}: page width`).toBeLessThanOrEqual(PHONE.width);
  expect(m.bodyWidth, `${where}: body width`).toBeLessThanOrEqual(PHONE.width);
  expect(m.card.right, `${where}: card inside the screen`).toBeLessThanOrEqual(PHONE.width);
  for (const b of m.buttons) {
    expect(b.left, `${where}: "${b.text}" inside its card`).toBeGreaterThanOrEqual(m.card.left - 0.5);
    expect(b.right, `${where}: "${b.text}" inside its card`).toBeLessThanOrEqual(m.card.right + 0.5);
    expect(b.height, `${where}: "${b.text}" at least 44px tall`).toBeGreaterThanOrEqual(44);
  }
  const long = m.buttons.find((b) => b.text === LONG[0])!;
  expect(long.lines, `${where}: the long answer wraps`).toBeGreaterThan(1);
  expect(long.align, `${where}: wrapped text reads from the left`).toBe("left");
  await expect(page.locator("body")).toHaveJSProperty("scrollLeft", 0);
}

async function useLook(page: Page, template: string) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/app/lists/lst_desk2026/settings#theme-h");
  if (!(await page.locator(`input[name=template][value=${template}]`).isChecked())) {
    await page.locator(`label:has(input[name=template][value=${template}])`).first().click();
    await page.locator("#theme-h").locator("xpath=ancestor::details[1]").getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Saved.", { exact: true })).toBeVisible();
  }
  await page.setViewportSize(PHONE);
}

test.describe.serial("long answers to a question, at 390", () => {
  for (const look of LOOKS) {
    test(`the list page in ${look}: the options wrap inside the card, and the page never scrolls sideways`, async ({ page }) => {
      await signIn(page, DEMO);
      await useLook(page, look);
      // The address opens whatever holds the item (a fold, a board's panel).
      await page.goto("/l/lst_desk2026#itm_monitor");
      const group = page.getByRole("group", { name: "Question for you" }).filter({ visible: true }).first();
      await expectFits(page, group, `${look}, list page`);
      // "Something else…" open: its box takes the row and stays inside too.
      await group.locator("summary", { hasText: "Something else…" }).click();
      await expectFits(page, group, `${look}, Something else open`);
    });
  }

  test("Waiting on you on /app: the same", async ({ page }) => {
    await signIn(page, DEMO);
    await page.setViewportSize(PHONE);
    await page.goto("/app");
    const card = page.locator("li", { hasText: "4K panel or 90W charging" }).first();
    await expectFits(page, card, "/app");
  });

  test("the claim page lists long choices without widening the page", async ({ page }) => {
    await page.setViewportSize(PHONE);
    await page.goto(`/claim/clm_e2e_unclaimed_long${Date.now().toString(36)}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(PHONE.width);
  });
});
