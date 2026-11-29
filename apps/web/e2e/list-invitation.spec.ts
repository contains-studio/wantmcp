import { expect, test, type Page } from "@playwright/test";
import { enterCode, MOCK_CODE, resetMock, signIn } from "./helpers";

// Each test starts from the mock's seed: accepting changes it.
test.beforeEach(resetMock);

/**
 * A list's address opened by a signed-in person it was shared with, who hasn't accepted (owner's report, 29 Nov 2026:
 * it said "Nothing here"). Seed: wren@example.com is invited to Heron's private lists "Mum's 70th: the surprise party"
 * (lst_surprise) and one with a 140-character title (lst_family_xmas); Lynx is not invited.
 */
const WREN = "wren@example.com";
const TITLE = "Mum's 70th: the surprise party";
const LONG = "Presents for the whole extended family this Christmas, sorted by who is hosting which evening, with a budget per household and one idea each";
const PHONE = { width: 390, height: 844 };
const escaped = (t: string) => [t, t.replace(/'/g, "&#x27;"), t.replace(/'/g, "&#39;")];
const holdsTitle = (body: string, t = TITLE) => escaped(t).some((x) => body.includes(x));

async function expectInvitation(page: Page, title = TITLE) {
  const main = page.locator("main");
  await expect(main.getByText("Invitation", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(page.getByRole("heading")).toHaveCount(1);
  await expect(main).toContainText(/@brave-heron-1207 invited you to this list/);
  await expect(main.getByRole("button")).toHaveText(["Accept and open the list"]);
}

test("the invitee opens the list's address: its name, who invited them, one button; accepting opens the list there", async ({ page }) => {
  await signIn(page, WREN);
  const res = await page.goto("/l/lst_surprise");
  expect(res!.status()).toBe(200);
  expect(res!.headers()["cache-control"]).toBe("private, no-store");
  expect(res!.headers()["x-robots-tag"]).toContain("noindex");
  await expect(page.locator('meta[property="og:image"]')).toHaveCount(0);
  await expect(page).toHaveTitle(`Invitation: ${TITLE} · The Want MCP`);
  await expectInvitation(page);
  await page.getByRole("button", { name: "Accept and open the list" }).click();
  await expect(page).toHaveURL(/\/l\/lst_surprise$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(TITLE);
  await expect(page.getByText("Order the cake from the bakery on Elm Street")).toBeVisible();
});

test("an item's link and the settings address lead to the same invitation", async ({ page }) => {
  await signIn(page, WREN);
  await page.goto("/l/lst_surprise#itm_surprise_cake");
  await expectInvitation(page);
  await page.goto("/app/lists/lst_surprise/settings");
  await expect(page).toHaveURL(/\/l\/lst_surprise$/);
  await expectInvitation(page);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the button is a plain form post that accepts and lands on the list", async ({ page, baseURL }) => {
    await signIn(page, WREN);
    await page.goto("/l/lst_surprise");
    await expectInvitation(page);
    const posted = page.waitForResponse((r) => r.request().method() === "POST");
    await page.getByRole("button", { name: "Accept and open the list" }).click();
    const r = await posted;
    expect(r.request().headers()["origin"]).toBe(new URL(baseURL!).origin);
    expect(r.status()).toBe(303);
    await expect(page).toHaveURL(/\/l\/lst_surprise$/);
    await expect(page.getByText("Order the cake from the bakery on Elm Street")).toBeVisible();
  });
});

test("signed out: today's 404, and the list's name nowhere in the response", async ({ page, request }) => {
  const res = await request.get("/l/lst_surprise");
  expect(res.status()).toBe(404);
  expect(holdsTitle(await res.text())).toBe(false);
  await page.goto("/l/lst_surprise");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nothing here");
  await expect(page.locator("main").getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login?next=%2Fl%2Flst_surprise");
  expect((await page.request.get("/og/l/lst_surprise.png", { maxRedirects: 0 })).headers()["location"]).toMatch(/\/og\.png$/);
});

test("signed out, then signing in from the 404: back to the same address, which shows the invitation", async ({ page }) => {
  await page.goto("/l/lst_surprise");
  await page.locator("main").getByRole("link", { name: "Sign in" }).click();
  await page.getByLabel("Email", { exact: true }).fill(WREN);
  await page.getByRole("button", { name: "Email me a code" }).click();
  await enterCode(page, MOCK_CODE);
  await expect(page).toHaveURL(/\/l\/lst_surprise$/);
  await expectInvitation(page);
});

test("signed in but not invited: the 404 says which account it isn't shared with, and nothing of the list", async ({ page }) => {
  await signIn(page, "lynx@example.com");
  const res = await page.goto("/l/lst_surprise");
  expect(res!.status()).toBe(404);
  expect(holdsTitle(await res!.text())).toBe(false);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nothing here");
  await expect(page.locator("main")).toContainText("It isn't shared with lynx@example.com, the account you're signed in to.");
  await expect(page.locator("main")).toContainText("open the invitation from the link in that email");
  // Already signed in: no "Sign in"; their own lists.
  await expect(page.locator("main").getByRole("link")).toHaveText(["Your lists"]);
  await page.goto("/app/lists/lst_surprise/settings");
  await expect(page.locator("main")).toContainText("It isn't shared with lynx@example.com");
});

test("the invitation cancelled before the button is pressed: no crash, the address shows the 404", async ({ page, browser, baseURL }) => {
  await signIn(page, WREN);
  await page.goto("/l/lst_surprise");
  await expectInvitation(page);
  // Heron cancels it in another browser.
  const heron = await (await browser.newContext()).newPage();
  await signIn(heron, "heron@example.com");
  const cancel = await heron.request.post("/app/lists/lst_surprise/settings", { form: { intent: "revoke-member", member_id: "mem_inv_surprise" }, headers: { origin: new URL(baseURL!).origin } });
  expect(cancel.status()).toBeLessThan(400);
  await page.getByRole("button", { name: "Accept and open the list" }).click();
  await expect(page).toHaveURL(/\/l\/lst_surprise$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nothing here");
  await expect(page.locator("main")).toContainText("It isn't shared with wren@example.com");
});

test("accepted in another tab first: the button still lands on the list", async ({ page, browser }) => {
  await signIn(page, WREN);
  await page.goto("/l/lst_surprise");
  await expectInvitation(page);
  const other = await (await browser.newContext()).newPage();
  await signIn(other, WREN);
  await other.goto("/app");
  await other.locator("form", { has: other.locator('input[name="list_id"][value="lst_surprise"]') }).getByRole("button").first().click();
  await expect(other).toHaveURL(/\/l\/lst_surprise/);
  await page.getByRole("button", { name: "Accept and open the list" }).click();
  await expect(page).toHaveURL(/\/l\/lst_surprise$/);
  await expect(page.getByText("Order the cake from the bakery on Elm Street")).toBeVisible();
});

test("/app still lists the pending invitations", async ({ page }) => {
  await signIn(page, WREN);
  await page.goto("/app");
  await expect(page.locator("main")).toContainText(TITLE);
  await expect(page.locator("main")).toContainText(LONG);
});

test("a 140-character title on a phone: wrapped, nothing clipped, no sideways scroll @phone", async ({ page }) => {
  expect(LONG.length).toBe(140);
  await page.setViewportSize(PHONE);
  await signIn(page, WREN);
  await page.goto("/l/lst_family_xmas");
  await expectInvitation(page, LONG);
  const m = await page.evaluate(() => {
    const h = document.querySelector("h1")!;
    const card = h.closest(".card")!.getBoundingClientRect();
    const r = h.getBoundingClientRect();
    return { doc: document.documentElement.scrollWidth, card, h: { left: r.left, right: r.right }, scroll: h.scrollWidth - h.clientWidth };
  });
  expect(m.doc).toBeLessThanOrEqual(PHONE.width);
  expect(m.card.right).toBeLessThanOrEqual(PHONE.width);
  expect(m.h.left).toBeGreaterThanOrEqual(m.card.left);
  expect(m.h.right).toBeLessThanOrEqual(m.card.right);
  expect(m.scroll).toBe(0);
});
