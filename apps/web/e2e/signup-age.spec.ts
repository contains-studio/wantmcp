import { expect, test, type Page } from "@playwright/test";
import { DEMO, freshEmail, MOCK_CODE, resetMock } from "./helpers";

test.beforeAll(resetMock);

async function verify(page: Page, email: string) {
  await page.goto("/login?next=/app/new");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByRole("button", { name: "Email me a code" }).click();
  const code = page.getByLabel("Code");
  await code.waitFor();
  const js = await page.evaluate(() => "__reactRouterContext" in window);
  if (js) await expect.poll(() => code.evaluate(el => Object.keys(el).some(k => k.startsWith("__reactProps")))).toBe(true);
  await code.fill(MOCK_CODE);
  if (!js) await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

async function beginSignup(page: Page, email = freshEmail("range")) {
  await verify(page, email);
  await expect(page.getByRole("heading", { name: "Your age range" })).toBeVisible();
  const cookies = await page.context().cookies();
  expect(cookies.some(c => ["wm_attempt", "wm_session"].includes(c.name))).toBe(false);
  const pending = cookies.find(c => c.name === "wm_signup");
  expect(pending?.httpOnly).toBe(true);
  expect(pending?.sameSite).toBe("Strict");
  const token = pending!.value.split(":")[1];
  expect(token.length).toBeGreaterThanOrEqual(100);
  expect(page.url()).not.toContain(token);
  expect(await page.content()).not.toContain(token);
  expect(await page.content()).not.toContain(email);
}

async function choose(page: Page, name: string) {
  await page.getByRole("radio", { name, exact: true }).check();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
}

test("new signup stores one private age range and returns to the requested page @phone", async ({ page, context }) => {
  const email = freshEmail("signup");
  await beginSignup(page, email);
  const radios = page.getByRole("radio");
  await expect(radios).toHaveCount(4);
  await expect(page.locator('input[name="age_range"]:checked')).toHaveCount(0);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.locator('input[name="age_range"]:invalid')).toHaveCount(4);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Your age range" })).toBeVisible();
  await choose(page, "16 to 17");
  await expect(page).toHaveURL(/\/app\/new$/);
  expect((await context.cookies()).some(c => c.name === "wm_signup")).toBe(false);
  expect(await page.content()).not.toContain("16_17");
  await context.clearCookies();
  await verify(page, email);
  await expect(page).toHaveURL(/\/app\/new$/);
});

test("existing members go straight to the requested page", async ({ page }) => {
  await verify(page, DEMO);
  await expect(page).toHaveURL(/\/app\/new$/);
});

test("the channel is set at verification and never sent again with an age answer @phone", async ({ page }) => {
  await page.goto("/login?ref=team-guide&next=/app/new");
  await page.getByLabel("Email", { exact: true }).fill(freshEmail("channel"));
  await page.getByRole("button", { name: "Email me a code" }).click();
  await expect(page.locator('input[name="ref"]')).toHaveValue("team-guide");
  await page.getByLabel("Code", { exact: true }).fill(MOCK_CODE);
  await expect(page.getByRole("heading", { name: "Your age range" })).toBeVisible();
  await page.evaluate(() => sessionStorage.setItem("wm_ref", "different-channel"));
  await page.reload();
  await expect(page.locator('input[name="ref"]')).toHaveCount(0);
  const request = page.waitForRequest(r => r.method() === "POST" && new URL(r.url()).pathname.startsWith("/login"));
  await choose(page, "16 to 17");
  const form = new URLSearchParams((await request).postData() || "");
  expect(form.get("age_range")).toBe("16_17");
  expect(form.has("ref")).toBe(false);
  await expect(page).toHaveURL(/\/app\/new$/);
});

test("under 13 ends the signup without an account, a session or a retry prompt @phone", async ({ page, context }) => {
  await beginSignup(page);
  await choose(page, "Under 13");
  await expect(page.getByText(/We didn’t create an account/)).toBeVisible();
  await expect(page.getByRole("radio")).toHaveCount(0);
  expect((await context.cookies()).some(c => ["wm_session", "wm_signup"].includes(c.name))).toBe(false);
});

test("a stale form cannot apply its answer to the pending signup in another tab", async ({ page, context }) => {
  await beginSignup(page);
  const other = await context.newPage();
  await beginSignup(other);
  await choose(page, "18 or older");
  await expect(page.getByRole("heading", { name: "Sign-up expired" })).toBeVisible();
  await choose(other, "13 to 15");
  await expect(other).toHaveURL(/\/app\/new$/);
  await other.close();
});

test("expired signup cannot create a session", async ({ page, context }) => {
  await beginSignup(page);
  await context.clearCookies({ name: "wm_signup" });
  await choose(page, "18 or older");
  await expect(page.getByRole("heading", { name: "Sign-up expired" })).toBeVisible();
  expect((await context.cookies()).some(c => c.name === "wm_session")).toBe(false);
});

test("altered destinations and duplicate answers cannot submit a signup", async ({ page, context }) => {
  await beginSignup(page);
  const signup_id = await page.locator('input[name="signup_id"]').inputValue();
  const send = async (form: URLSearchParams) => {
    const result = await context.request.post(page.url(), {
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "text/html" },
      data: form.toString(),
      maxRedirects: 0,
    });
    expect(result.status()).toBe(400);
    expect((await context.cookies()).some(c => c.name === "wm_session")).toBe(false);
  };
  const form = new URLSearchParams({ intent: "complete", signup_id, age_range: "18_plus", next: "/app/account" });
  await send(form);
  form.set("next", "/app/new");
  form.append("age_range", "13_15");
  await send(form);
  await choose(page, "18 or older");
  await expect(page).toHaveURL(/\/app\/new$/);
});

test("age privacy link lands below the header and returns to an unanswered form @phone", async ({ page }) => {
  await beginSignup(page);
  await page.getByRole("link", { name: "How ShareList uses your age range" }).click();
  await expect(page).toHaveURL(/\/privacy#age$/);
  await expect(page.locator("#age strong")).toBeInViewport();
  await expect.poll(() => page.locator("#age").evaluate(el => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(65);
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Your age range" })).toBeVisible();
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the range form works after email verification", async ({ page }) => {
    await beginSignup(page);
    await choose(page, "13 to 15");
    await expect(page).toHaveURL(/\/app\/new$/);
  });
});
