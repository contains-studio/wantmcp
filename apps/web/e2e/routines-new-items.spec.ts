import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { resetMock, signIn } from "./helpers";

// Each test starts from the mock's seed.
test.beforeEach(resetMock);

/**
 * SPEC 29, "Tell me when something is added" (new_items): made from New routine with the follow choice a target price
 * has (in the app, by email, at once); followed from its card by others; one notice per follower, never to whoever
 * added it in person. Seed: routines@example.com owns Kitchen and Garden jobs; @sam (routines-sam@) writes both.
 */
const ME = "routines@example.com";
const SAM = "routines-sam@example.com";
const NAME = 'Tell me when something is added to "Kitchen"';

async function newRoutine(page: Page, listId: string) {
  const url = `/app/lists/${listId}/settings?new=1#routines`;
  // The same address again is only a jump within the page (the fold stays as the last make left it): load it afresh.
  if (page.url().endsWith(url)) await page.reload();
  else await page.goto(url);
  await expect(page.getByRole("group", { name: "What should it do?" })).toBeVisible();
}

async function makeOne(page: Page, { email, atOnce }: { email: boolean; atOnce: boolean }) {
  await newRoutine(page, "lst_rt_kitchen");
  await page.getByRole("radio", { name: /Tell me when something is added/ }).check();
  await expect(page.getByText("Tells you when anyone, or any agent, adds something to this list.")).toBeVisible();
  if (email) {
    await page.getByRole("radio", { name: /In the app and by email/ }).check();
    const at = page.getByRole("checkbox", { name: /Email me at once when something is added/ });
    await expect(at).toBeVisible();
    if (atOnce) await at.check();
  } else {
    await page.getByRole("radio", { name: "In the app, under For you" }).check();
    await expect(page.getByRole("checkbox", { name: /Email me at once/ })).toHaveCount(0);
  }
  await page.getByRole("button", { name: "Make this routine" }).click();
  const card = page.locator("article").filter({ hasText: NAME });
  await expect(card).toBeVisible();
  return card;
}

test("make one: its card says what it does, who follows, and nothing told yet; it is one per list", async ({ page }) => {
  await signIn(page, ME);
  const card = await makeOne(page, { email: true, atOnce: true });
  await expect(card).toContainText("Whenever something is added to the list");
  await expect(card).toContainText("Nothing added since it was made");
  await expect(card).toContainText("You get these in the app and by email, at once");
  // At once can be turned back to the daily email from the card.
  await card.getByRole("button", { name: /^In the daily email/ }).click();
  await expect(card).toContainText("You get these in the app and by email");
  await expect(card).not.toContainText("at once");
  // Made: the fold closes and nothing stays chosen.
  await expect(page.getByRole("group", { name: "What should it do?" })).toBeHidden();
  await newRoutine(page, "lst_rt_kitchen");
  await expect(page.getByRole("radio", { name: /Tell me when something is added/ })).toHaveCount(0);
});

test("another writer follows it from the card: app, then email, then at once; what they add in person tells only the others", async ({ page, browser }) => {
  await signIn(page, ME);
  await makeOne(page, { email: false, atOnce: false });

  const sam = await (await browser.newContext()).newPage();
  await signIn(sam, SAM);
  await sam.goto("/app/lists/lst_rt_kitchen/settings#routines");
  let card = sam.locator("article").filter({ hasText: NAME });
  await expect(card).toContainText("1 person gets these");
  await card.getByRole("button", { name: /^Follow in the app/ }).click();
  await expect(card).toContainText("You see these in the app");
  await card.getByRole("button", { name: /^Email me too/ }).click();
  await expect(card).toContainText("You get these in the app and by email");
  await card.getByRole("button", { name: /^At once/ }).click();
  await expect(card).toContainText("You get these in the app and by email, at once");

  // Sam adds a want in person: the maker is told, Sam isn't.
  await sam.goto("/l/lst_rt_kitchen");
  await sam.locator("#new-item").fill("A bread board for the counter");
  await sam.locator("#add-item").getByRole("button", { name: /^Add / }).click();
  await expect(sam.getByRole("heading", { name: "A bread board for the counter" })).toBeVisible();

  await page.goto("/app");
  const forYou = page.getByRole("region", { name: "For you" }).or(page.locator("section[aria-labelledby=for-you-h]")).first();
  await expect(forYou).toContainText('Added to "Kitchen": "A bread board for the counter" by @sam');
  await sam.goto("/app");
  await expect(sam.locator("main")).not.toContainText('Added to "Kitchen"');

  // The card now says when it last told someone.
  await page.goto("/app/lists/lst_rt_kitchen/settings#routines");
  card = page.locator("article").filter({ hasText: NAME });
  await expect(card).toContainText(/Last told .*: told 1 person about "A bread board for the counter"/);
});

test("Notifications: one switch for everything asked to hear at once, and this routine's own at-once tick", async ({ page }) => {
  await signIn(page, ME);
  await makeOne(page, { email: true, atOnce: true });
  await page.goto("/app/account#notifications");
  await expect(page.getByRole("checkbox", { name: /^Things I asked to hear at once/ })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "At once when something is added" })).toBeChecked();
});

test("the form and the card pass axe", async ({ page }) => {
  await signIn(page, ME);
  await newRoutine(page, "lst_rt_kitchen");
  await page.getByRole("radio", { name: /Tell me when something is added/ }).check();
  await page.getByRole("radio", { name: /In the app and by email/ }).check();
  const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
  const form = await new AxeBuilder({ page }).include("#routines").withTags(tags).analyze();
  expect(form.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  await page.getByRole("button", { name: "Make this routine" }).click();
  await expect(page.locator("article").filter({ hasText: NAME })).toBeVisible();
  const card = await new AxeBuilder({ page }).include("#routines").withTags(tags).analyze();
  expect(card.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("made from the form as it is, with email at once", async ({ page }) => {
    await signIn(page, ME);
    await newRoutine(page, "lst_rt_garden");
    await page.getByRole("radio", { name: /Tell me when something is added/ }).check();
    await page.getByRole("radio", { name: /In the app and by email/ }).check();
    // Without JavaScript the at-once tick says which kinds it is for.
    await page.getByRole("checkbox", { name: /A price reached, or something added: email me at once/ }).check();
    await page.getByRole("button", { name: "Make this routine" }).click();
    await page.goto("/app/lists/lst_rt_garden/settings#routines");
    const card = page.locator("article").filter({ hasText: 'Tell me when something is added to "Garden jobs"' });
    await expect(card).toContainText("You get these in the app and by email, at once");
  });
});
