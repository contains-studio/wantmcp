import { expect, test, type Page } from "@playwright/test";
import { DEMO, freshEmail, MOCK_CODE, enterCode, resetMock } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

/**
 * "Email me about new features" starts unticked wherever an account is made (owner, 29 Nov 2026): the person ticks it
 * if they want it. It applies to new accounts only: signing in to an existing account never changes the stored choice.
 */
const box = (page: Page) => page.getByRole("checkbox", { name: "Email me about new features" });

/** The signed-in person's stored choice, as the root loader received it from GET /me. */
async function storedOptIn(page: Page): Promise<boolean | undefined> {
  return page.evaluate(() => (window as unknown as { __reactRouterDataRouter?: { state: { loaderData: { root?: { user?: { updates_opt_in?: boolean } } } } } }).__reactRouterDataRouter?.state.loaderData.root?.user?.updates_opt_in);
}

async function finish(page: Page, email: string, tick = false) {
  await page.getByLabel("Email", { exact: true }).fill(email);
  if (tick) await box(page).check();
  await page.getByRole("button", { name: "Email me a code" }).click();
  await enterCode(page, MOCK_CODE);
  await expect(page).not.toHaveURL(/\/login/);
}

test("plain sign-up: starts unticked and stores no; ticking stores yes", async ({ page }) => {
  await page.goto("/login?next=/app");
  await expect(box(page)).not.toBeChecked();
  await finish(page, freshEmail("optin-no"));
  expect(await storedOptIn(page)).toBe(false);

  await page.context().clearCookies();
  await page.goto("/login?next=/app");
  await finish(page, freshEmail("optin-yes"), true);
  expect(await storedOptIn(page)).toBe(true);
});

test("sign-up from a claim link: unticked, and the list is kept with no stored", async ({ page }) => {
  await page.goto(`/claim/clm_e2e_unclaimed_optin${Date.now()}`);
  await page.getByRole("button", { name: "Keep this list" }).click();
  await expect(page).toHaveURL(/\/login\?next=%2Fclaim|\/login\?next=\/claim/);
  await expect(box(page)).not.toBeChecked();
  await finish(page, freshEmail("optin-claim"));
  await expect(page).toHaveURL(/\/l\/lst_/);
  expect(await storedOptIn(page)).toBe(false);
});

test("sign-up from Start a list, and from an invite link: the same unticked choice", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Start a list" }).first().click();
  await expect(page).toHaveURL(/\/login\?next=/);
  await expect(box(page)).not.toBeChecked();
  await finish(page, freshEmail("optin-start"), true);
  expect(await storedOptIn(page)).toBe(true);

  await page.context().clearCookies();
  await page.goto("/invite/inv_seed_from_agent");
  const signIn = page.getByRole("link", { name: /sign in|sign up|join/i }).first();
  if (await signIn.count()) await signIn.click();
  else await page.goto("/login?next=%2Finvite%2Finv_seed_from_agent");
  await expect(page).toHaveURL(/\/login/);
  await expect(box(page)).not.toBeChecked();
});

test("ticked stays ticked when the code was wrong", async ({ page }) => {
  await page.goto("/login?next=/app");
  await page.getByLabel("Email", { exact: true }).fill(freshEmail("optin-wrong"));
  await box(page).check();
  await page.getByRole("button", { name: "Email me a code" }).click();
  await enterCode(page, "000000");
  await expect(page.getByRole("alert")).toBeVisible();
  await enterCode(page, MOCK_CODE);
  await expect(page).toHaveURL(/\/app/);
  expect(await storedOptIn(page)).toBe(true);
});

// Unticked for everyone now, so a visitor's country no longer matters (it did: ticked except in the EU, EEA, UK, CH).
test("a visitor from Germany starts unticked too, and stores no unless they tick it", async ({ browser }) => {
  const ctx = await browser.newContext({ extraHTTPHeaders: { "cf-ipcountry": "DE" } });
  const page = await ctx.newPage();
  await page.goto("/login?next=/app");
  await expect(box(page)).not.toBeChecked();
  await page.getByLabel("Email", { exact: true }).fill(freshEmail("optin-DE"));
  await page.getByRole("button", { name: "Email me a code" }).click();
  await enterCode(page, MOCK_CODE);
  await expect(page).toHaveURL(/\/app/);
  expect(await storedOptIn(page)).toBe(false);
  await ctx.close();
});

test("the unticked box works without JavaScript", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("/login?next=/app");
  await expect(box(page)).not.toBeChecked();
  await ctx.close();
});

test("signing in to an existing account never changes its stored choice", async ({ page }) => {
  // The demo person said no; signing in with the box ticked keeps it no.
  await page.goto("/login?next=/app");
  await finish(page, DEMO, true);
  expect(await storedOptIn(page)).toBe(false);
  // Heron said yes; signing in with it unticked (the default) keeps it yes.
  await page.context().clearCookies();
  await page.goto("/login?next=/app");
  await finish(page, "heron@example.com");
  expect(await storedOptIn(page)).toBe(true);
});

test("the choice is easy to untick on a phone: a 44px row", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/login");
  const row = page.locator("label.check", { has: box(page) });
  expect((await row.boundingBox())!.height).toBeGreaterThanOrEqual(44);
});
