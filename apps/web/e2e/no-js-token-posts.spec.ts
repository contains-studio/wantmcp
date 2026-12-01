import { expect, test, type Page } from "@playwright/test";
import { freshEmail, resetMock, signIn } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

/**
 * A post made before the page is live (a tap before JavaScript has loaded, or none at all) is an ordinary form post,
 * and the browser sends it with `Origin: null` when the page's referrer policy is no-referrer. React Router refuses
 * such a post ("The `request.url` origin does not match `origin` header"), so the button did nothing but a 400: the
 * flaky start-ways test (CI, 29 Nov 2026) was a person's real way to fail. These pages carry secrets in their
 * address, so they keep the token from other sites with same-origin instead.
 */
test.use({ javaScriptEnabled: false });

async function post(page: Page, press: () => Promise<void>) {
  const res = page.waitForResponse((r) => r.request().method() === "POST");
  await press();
  const r = await res;
  return { status: r.status(), origin: r.request().headers()["origin"] ?? null };
}

test("Keep this list, before JavaScript: the post goes through, with the page's own origin", async ({ page, baseURL }) => {
  await page.goto(`/claim/clm_e2e_unclaimed_nojs${Date.now().toString(36)}`);
  const sent = await post(page, () => page.getByRole("button", { name: "Keep this list" }).click());
  expect(sent.origin).toBe(new URL(baseURL!).origin);
  expect(sent.status).toBeLessThan(400);
  await expect(page.getByLabel("Email", { exact: true })).toBeVisible();
});

test("an invite's Accept, before JavaScript", async ({ page, baseURL }) => {
  await signIn(page, freshEmail("nojs-invite"));
  await page.goto("/invite/inv_seed_from_agent");
  const sent = await post(page, () => page.locator("main form button").first().click());
  expect(sent.origin).toBe(new URL(baseURL!).origin);
  expect(sent.status).toBeLessThan(400);
  await expect(page).toHaveURL(/\/l\//);
});

test("unsubscribing from feature emails, before JavaScript", async ({ page, baseURL }) => {
  await page.goto("/unsubscribe/unsub_e2e_token_1");
  const sent = await post(page, () => page.locator("main form button").first().click());
  expect(sent.origin).toBe(new URL(baseURL!).origin);
  expect(sent.status).toBeLessThan(400);
});

test("sending feedback, before JavaScript", async ({ page, baseURL }) => {
  await page.goto("/feedback");
  await page.getByRole("radio", { name: "I wish it could…" }).check();
  // Without JavaScript the field keeps its first label whichever kind is ticked.
  await page.getByLabel(/^What (should it do|happened)\?/).fill("Testing the form before its script has loaded.");
  await page.getByLabel("Email", { exact: true }).fill("nojs-feedback@example.com");
  const started = await post(page, () => page.getByRole("button", { name: "Send code" }).click());
  expect(started.origin).toBe(new URL(baseURL!).origin);
  expect(started.status).toBeLessThan(400);
  await expect(page.getByRole("heading", { level: 1, name: "Check your email" })).toBeVisible();
  await page.getByLabel("Code").fill("123456");
  const verified = await post(page, () => page.getByRole("button", { name: "Verify and send" }).click());
  expect(verified.origin).toBe(new URL(baseURL!).origin);
  expect(verified.status).toBeLessThan(400);
  await expect(page).toHaveURL(/\/feedback\?sent=fbk_/);
});

test("no page with a form sends its address as a referrer to another site, and none says no-referrer", async ({ request }) => {
  for (const path of [`/claim/clm_e2e_unclaimed_hdr${Date.now().toString(36)}`, "/invite/inv_seed_from_agent", "/unsubscribe/unsub_e2e_token_1", "/feedback"]) {
    const res = await request.get(path);
    expect(res.headers()["referrer-policy"], path).toBe("same-origin");
    expect(await res.text(), path).not.toContain('content="no-referrer"');
  }
});
