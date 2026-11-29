import { expect, test } from "@playwright/test";
import { resetMock, signIn } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

/**
 * /app/activity and routine changes (hourly review, 28 Nov 2026): a run of routine.changed events used to print nine
 * rows of "You changed". Seed: routines@example.com set up routines on Kitchen nine hours ago (nine changes, 40
 * seconds apart: pause, resume, Run now three times and so on), and one event of a type the page doesn't know.
 */
const RT = "routines@example.com";

// routines@ sees routines whether or not they are launched (the mock's preview rule), as the owner does.
test.beforeEach(async ({ page }) => {
  await signIn(page, RT);
});

test("a run of routine changes is one quiet row that says what happened, and opens to each change", async ({ page }) => {
  await page.goto("/app/activity?list=lst_rt_kitchen");
  const run = page.locator("ol > li[data-type='routine.changed']").filter({ hasText: "9 changes" });
  await expect(run).toHaveCount(1);
  await expect(run.locator("p").first()).toHaveText("You made 9 changes to routines on Kitchen");
  await expect(run.getByRole("link", { name: "Kitchen" })).toHaveAttribute("href", "/app/lists/lst_rt_kitchen/settings#routines");
  await run.locator("summary", { hasText: "Show all 9" }).click();
  const each = run.locator("ul > li");
  await expect(each).toHaveCount(9);
  await expect(each.first()).toHaveText("ran a routine now: Search the web for these wants");
  await expect(each.filter({ hasText: "changed a routine's settings: Ask Claude to check every Friday" })).toHaveCount(1);
  await expect(each.filter({ hasText: "paused a routine: Search the web for these wants" })).toHaveCount(1);
  // Never the old row that said nothing.
  await expect(page.locator("main")).not.toContainText(/You changed\s*(Kitchen|$)/);
  // Quieter than what agents found: not bold.
  expect(await run.locator("p span").first().evaluate((el) => Number(getComputedStyle(el).fontWeight))).toBeLessThan(600);
  // One row for the whole run; the only other routine row is the routine's making, two weeks before.
  await expect(page.locator("ol > li[data-type='routine.changed']")).toHaveCount(2);
});

test("a single routine change is one plain sentence with the routine's name", async ({ page }) => {
  await page.goto("/app/activity?list=lst_rt_kitchen");
  const made = page.locator("ol > li[data-type='routine.changed']").filter({ hasText: "made a routine" });
  await expect(made.locator("p").first()).toHaveText("You made a routine: Search the web for these wants");
});

test("an event of a type the page doesn't know shows no row", async ({ page }) => {
  await page.goto("/app/activity?list=lst_rt_kitchen");
  await expect(page.locator("ol > li").first()).toBeVisible();
  // The seeded list.renamed, 30 minutes ago, is the newest event: the first row is the next one.
  await expect(page.locator("ol > li[data-type='list.renamed']")).toHaveCount(0);
  await expect(page.locator("ol > li").first()).toHaveAttribute("data-type", "item.created");
  for (const t of await page.locator("ol > li").evaluateAll((ls) => ls.map((l) => (l as HTMLElement).innerText))) expect(t, t).not.toMatch(/^(You|\S+) changed\s*$/m);
});
