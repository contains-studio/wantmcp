import { expect, type Page } from "@playwright/test";

/** The mock accepts any address and the code 123456. */
export const MOCK_CODE = "123456";
export const DEMO = "demo@example.com"; // seeded owner of the demo lists

let n = 0;
export const freshEmail = (tag: string) => `e2e-${tag}-${Date.now().toString(36)}-${n++}@example.com`;

/**
 * Sign in for a test that is about something else: the login page's own posts, made as requests (they share the
 * page's cookies), then /app. Signing in through the page itself is tested where it is the subject (auth-and-lists,
 * login-code, optin, signin, claim, no-js-prg); see signInThroughPage.
 */
export async function signIn(page: Page, email: string) {
  const ask = await page.request.post("/login?next=%2Fapp", { form: { email, next: "/app", updates_opt_in: "on" } });
  expect(ask.ok(), `sign-in code for ${email}: ${ask.status()}`).toBe(true);
  let done = await page.request.post("/login?next=%2Fapp", { form: { intent: "verify", email, code: MOCK_CODE, next: "/app", updates_opt_in: "on" }, maxRedirects: 0 });
  if (done.headers().location?.startsWith("/login?finish=1")) {
    const signup = (await page.context().cookies()).find(c => c.name === "wm_signup");
    expect(signup?.httpOnly).toBe(true);
    done = await page.request.post(done.headers().location, { form: { intent: "complete", signup_id: signup!.value.split(":")[0], age_range: "18_plus", next: "/app" }, maxRedirects: 0 });
  }
  expect(done.status(), `sign-in for ${email}`).toBeGreaterThanOrEqual(300);
  expect(done.status(), `sign-in for ${email}`).toBeLessThan(400);
  await page.goto("/app");
  await expect(page).toHaveURL(/\/app/);
}

/** Sign in the way a person does, through the login page: for the tests whose subject is signing in. */
export async function signInThroughPage(page: Page, email: string) {
  await page.goto("/login?next=/app");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByRole("button", { name: "Email me a code" }).click();
  await enterCode(page, MOCK_CODE);
  await expect(page).toHaveURL(/\/app/);
}

/**
 * Type the sign-in code. With JavaScript it sends itself at six digits (SPEC 25), so wait for the page to be live first
 * and don't click; without JavaScript, click Sign in as before.
 */
export async function enterCode(page: Page, code: string) {
  const field = page.getByLabel("Code");
  // The code page first: evaluating while "Email me a code" is still navigating throws (execution context destroyed).
  await field.waitFor();
  const login = new URL(page.url()).pathname === "/login";
  const js = await page.evaluate(() => "__reactRouterContext" in window);
  if (js) await expect.poll(() => field.evaluate((el) => Object.keys(el).some((k) => k.startsWith("__reactProps")))).toBe(true);
  await field.fill(code);
  if (!js) await page.getByRole("button", { name: "Sign in" }).click();
  if (login && code === MOCK_CODE) {
    await page.waitForURL(url => url.pathname !== "/login" || url.searchParams.has("finish"));
    if (new URL(page.url()).searchParams.get("finish") === "1") {
      await page.getByRole("radio", { name: "18 or older" }).check();
      await page.getByRole("button", { name: "Continue", exact: true }).click();
    }
  }
}

/** Confirm every confirm() dialog (removing, revoking, making public). */
export function acceptDialogs(page: Page) {
  page.on("dialog", (d) => d.accept());
}

/** Create a list from /app and land on its page; returns the list id. */
export async function createList(page: Page, opts: { format: "Shopping" | "Tasks" | "Research"; title: string; visibility?: "Public" | "Private" }) {
  await page.goto("/app/new");
  const form = page.locator("main form");
  await form.getByRole("radio", { name: new RegExp(`^${opts.format}`) }).check();
  await form.locator('input[name="title"]').fill(opts.title);
  if (opts.visibility) await form.getByRole("radio", { name: new RegExp(`^${opts.visibility}`) }).check();
  await form.getByRole("button", { name: /^Create .* list$/ }).click();
  await expect(page).toHaveURL(/\/l\/[^/?]+(\?new=1)?$/);
  return page.url().split("/l/")[1].split("?")[0];
}

/** Add an item on a list page with the compact add row, then skip the details prompt. */
export async function addItem(page: Page, text: string) {
  const add = page.locator("#add-item");
  await add.locator('input[name="text"]').fill(text);
  await add.getByRole("button", { name: /^Add / }).click();
  await expect(page.getByRole("heading", { name: text })).toBeVisible();
  const skip = add.getByRole("button", { name: "Skip" });
  if (await skip.isVisible()) await skip.click();
}

/**
 * The time the app answers at, for tests that depend on the date (the home page's season band): an `x-wantmcp-now`
 * header, honoured only against the mock (app/lib/clock.server.ts). Black Friday 2026, midday Pacific, by default.
 */
export const BLACK_FRIDAY_2026 = "2026-11-27T12:00:00-08:00";
export async function atTime(page: Page, iso = BLACK_FRIDAY_2026) {
  await page.setExtraHTTPHeaders({ "x-wantmcp-now": iso });
}

/**
 * Reset the in-process mock to its seed (POST /__test/reset, which exists only against the mock). Called in every
 * spec file's beforeAll, so each file starts from the same data whatever ran before it, and a retry (which starts in
 * a new worker) starts clean too.
 */
export async function resetMock() {
  const res = await fetch(`http://localhost:${process.env.E2E_PORT ?? 5190}/__test/reset`, { method: "POST", headers: { "x-sharelist-check": "1" } });
  if (res.status !== 204) throw new Error(`mock reset: ${res.status} (needs API_BASE_URL=mock)`);
}
