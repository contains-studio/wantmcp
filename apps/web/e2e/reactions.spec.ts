import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { DEMO, resetMock, signIn } from "./helpers";

// Each test starts from the mock's seed.
test.beforeEach(resetMock);

/**
 * SPEC 28, reactions on the web. Seed: the demo owner's "Weekend jobs" (tasks, Yes, No, Later; "Clear the gutters"
 * marked Yes by the owner, "Paint the shed" Later by @brave-heron-1207) and "A new kettle" (shopping, Keep, Test, Skip;
 * Heron's Keep on the Stagg). Heron is a member of both.
 */
const HERON = "heron@example.com";
const row = (page: Page, text: string) => page.locator("section, li").filter({ has: page.getByRole("heading", { name: text, exact: true }) }).first();
const choices = (page: Page, name: RegExp | string) => page.getByRole("group", { name });
/** List settings › Reactions, opened (the sections are folds). */
async function openReactions(page: Page) {
  const off = page.getByRole("radio", { name: "Off" });
  // On a wide screen the sections open once the page is live; on a narrow one, the fold is tapped.
  await off.waitFor({ state: "visible", timeout: 3000 }).catch(() => page.locator("summary", { hasText: "Reactions" }).click());
  await expect(off).toBeVisible();
}

test("a tasks list: each item has the labels as quiet choices, the chosen one pressed; others' show as text", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/l/lst_react_tasks");
  const gutters = choices(page, /Your reaction to “Clear the gutters/);
  await expect(gutters.getByRole("button")).toHaveText(["Yes", "No", "Later"]);
  await expect(gutters.getByRole("button", { name: "Yes" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".react-others").filter({ hasText: "Later · @brave-heron-1207" })).toBeVisible();
  // Each choice is 44px to tap (its box and the invisible reach around it).
  const reach = await gutters.getByRole("button", { name: "No" }).evaluate((b) => b.getBoundingClientRect().height + 2 * Math.abs(parseFloat(getComputedStyle(b, "::after").top)));
  expect(reach).toBeGreaterThanOrEqual(44);
});

test("tap to choose, another to replace, the chosen one again to clear; nothing on the page moves", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/l/lst_react_tasks");
  const shed = choices(page, /Your reaction to “Paint the shed/);
  const yes = shed.getByRole("button", { name: "Yes" });
  const below = page.getByRole("heading", { name: /Book the bulky waste collection/ });
  const y = (await below.boundingBox())!.y;
  const waitPost = () => page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname.startsWith("/l/lst_react_tasks") && r.ok());
  const postYes = waitPost();
  await yes.click();
  await expect(yes).toHaveAttribute("aria-pressed", "true");
  expect((await below.boundingBox())!.y).toBe(y);
  await postYes;
  const postLater = waitPost();
  await shed.getByRole("button", { name: "Later" }).click();
  await expect(shed.getByRole("button", { name: "Later" })).toHaveAttribute("aria-pressed", "true");
  await expect(yes).toHaveAttribute("aria-pressed", "false");
  await postLater;
  const postClear = waitPost();
  await shed.getByRole("button", { name: "Later" }).click();
  await expect(shed.getByRole("button", { name: "Later" })).toHaveAttribute("aria-pressed", "false");
  await postClear;
  await page.reload();
  await expect(choices(page, /Your reaction to “Paint the shed/).locator('[aria-pressed="true"]')).toHaveCount(0);
  // Activity says what was done.
  await page.goto("/app/activity?list=lst_react_tasks");
  await expect(page.locator("main")).toContainText("You cleared their reaction on “Paint the shed”");
  await expect(page.locator("main")).toContainText("You marked “Paint the shed” Later");
});

test("another person on the list sees the owner's reaction as text and chooses their own", async ({ page }) => {
  await signIn(page, HERON);
  await page.goto("/l/lst_react_tasks");
  await expect(page.locator(".react-others").filter({ hasText: "Yes · @quiet-otter-4821" })).toBeVisible();
  const gutters = choices(page, /Your reaction to “Clear the gutters/);
  await expect(gutters.locator('[aria-pressed="true"]')).toHaveCount(0);
  await gutters.getByRole("button", { name: "No" }).click();
  await expect(gutters.getByRole("button", { name: "No" })).toHaveAttribute("aria-pressed", "true");
});

test("a shopping list reacts on each option found, not on the want", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/l/lst_react_shop");
  await expect(choices(page, /Your reaction to “A kettle that's quiet/)).toHaveCount(0);
  const stagg = choices(page, /Your reaction to “Stagg EKG/);
  await expect(stagg.getByRole("button")).toHaveText(["Keep", "Test", "Skip"]);
  await expect(page.locator(".react-others").filter({ hasText: "Keep · @brave-heron-1207" })).toBeVisible();
  await stagg.getByRole("button", { name: "Test" }).click();
  await expect(stagg.getByRole("button", { name: "Test" })).toHaveAttribute("aria-pressed", "true");
});

test("the owner sets the labels in settings; changed labels keep what was tapped, muted", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/app/lists/lst_react_tasks/settings#reactions-h");
  await openReactions(page);
  // A tasks list offers "Yes, No, Later" first.
  await expect(page.getByRole("radio", { name: "Yes, No, Later" })).toBeChecked();
  await page.getByRole("radio", { name: "Keep, Test, Skip" }).check();
  await page.getByRole("button", { name: "Save" }).filter({ visible: true }).last().click();
  await expect(page.getByText("Saved.", { exact: true }).last()).toBeVisible();
  await page.goto("/l/lst_react_tasks");
  const gutters = choices(page, /Your reaction to “Clear the gutters/);
  await expect(gutters.getByRole("button")).toHaveText(["Keep", "Test", "Skip"]);
  await expect(gutters.locator('[aria-pressed="true"]')).toHaveCount(0);
  await expect(page.locator(".is-retired").filter({ hasText: "Yes · you" })).toBeVisible();
  // Off: no buttons anywhere.
  await page.goto("/app/lists/lst_react_tasks/settings#reactions-h");
  await openReactions(page);
  await page.getByRole("radio", { name: "Off" }).check();
  await page.getByRole("button", { name: "Save" }).filter({ visible: true }).last().click();
  await expect(page.getByText("Saved.", { exact: true }).last()).toBeVisible();
  await page.goto("/l/lst_react_tasks");
  await expect(page.locator(".react-row")).toHaveCount(0);
});

test("your own labels: the server's words when they won't do", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/app/lists/lst_react_tasks/settings#reactions-h");
  await openReactions(page);
  await page.getByRole("radio", { name: "Your own" }).check();
  await page.getByRole("textbox", { name: "Label 1" }).fill("Only one");
  await page.getByRole("button", { name: "Save" }).filter({ visible: true }).last().click();
  await expect(page.getByRole("alert").filter({ hasText: "reactions: 2 to 5 labels" })).toBeVisible();
  await page.getByRole("textbox", { name: "Label 2" }).fill("Another");
  await page.getByRole("button", { name: "Save" }).filter({ visible: true }).last().click();
  await expect(page.getByText("Saved.", { exact: true }).last()).toBeVisible();
  await page.goto("/l/lst_react_tasks");
  await expect(choices(page, /Your reaction to “Clear the gutters/).getByRole("button")).toHaveText(["Only one", "Another"]);
});

test("visitors and members of the public see nothing of reactions", async ({ page, browser }) => {
  await signIn(page, DEMO);
  // The demo's public list, with labels on.
  await page.request.post("/app/lists/lst_desk2026/settings", { form: { intent: "reactions", preset: "Keep|Test|Skip" }, headers: { origin: new URL(page.url()).origin } });
  await page.goto("/l/lst_desk2026");
  await expect(page.locator(".react-row").first()).toBeVisible();
  const visitor = await (await browser.newContext()).newPage();
  const res = await visitor.goto("/l/lst_desk2026");
  expect(res!.status()).toBe(200);
  await expect(visitor.locator(".react-row, .react-mark")).toHaveCount(0);
  expect(await res!.text()).not.toContain('"reactions":[{');
});

test("axe on the choices, dark", async ({ page }) => {
  await signIn(page, DEMO);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/l/lst_react_tasks");
  const r = await new AxeBuilder({ page }).include(".react-row").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("a tap is a form post that comes back to the item, chosen", async ({ page }) => {
    await signIn(page, DEMO);
    await page.goto("/l/lst_react_tasks");
    await choices(page, /Your reaction to “Paint the shed/).getByRole("button", { name: "No" }).click();
    await expect(page).toHaveURL(/\/l\/lst_react_tasks(#itm_rx_shed)?$/);
    await expect(choices(page, /Your reaction to “Paint the shed/).getByRole("button", { name: "No" })).toHaveAttribute("aria-pressed", "true");
  });
});

void row;
