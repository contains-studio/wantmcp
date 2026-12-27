import { expect, test, type Page } from "@playwright/test";
import { DEMO, freshEmail, resetMock, signIn } from "./helpers";

// Each test starts from the mock's seed.
test.beforeEach(resetMock);

/**
 * More than one owner (SPEC 31). Seed: the demo owner's "Weekend jobs" (lst_react_tasks), with @brave-heron-1207 as a
 * member. The first owner is the person who made the list.
 */
const HERON = "heron@example.com";
const SETTINGS = "/app/lists/lst_react_tasks/settings#sharing-h";
const row = (page: Page, name: string | RegExp) => page.locator('[data-section="sharing-h"] .access-row').filter({ has: page.locator(".access-name", { hasText: name }) });
async function openSharing(page: Page) {
  const s = page.locator('[data-section="sharing-h"]');
  await s.locator(".access-row").first().waitFor({ state: "visible", timeout: 3000 }).catch(() => s.locator("summary").first().click());
}
async function twoStep(page: Page, r: ReturnType<typeof row>, label: string) {
  await r.locator("summary", { hasText: label }).click();
  await r.getByRole("button", { name: `Yes, ${label.toLowerCase()}` }).click();
}

test("the first owner makes a member an owner; both are owners, the first one marked", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto(SETTINGS);
  await openSharing(page);
  await expect(row(page, "brave-heron-1207")).toContainText("Member");
  await twoStep(page, row(page, "brave-heron-1207"), "Make owner");
  await expect(row(page, "brave-heron-1207")).toContainText("Owner");
  await expect(row(page, "You")).toContainText("First owner");
  // The first owner can make them a member again.
  await twoStep(page, row(page, "brave-heron-1207"), "Make member");
  await expect(row(page, "brave-heron-1207")).toContainText("Member");
});

test("a co-owner can step down, can't change the first owner, and can't delete or hand the list over", async ({ page, browser }) => {
  await signIn(page, DEMO);
  await page.goto(SETTINGS);
  await openSharing(page);
  await twoStep(page, row(page, "brave-heron-1207"), "Make owner");
  await expect(row(page, "brave-heron-1207")).toContainText("Owner");

  const heron = await (await browser.newContext()).newPage();
  await signIn(heron, HERON);
  await heron.goto(SETTINGS);
  await openSharing(heron);
  await expect(row(heron, "quiet-otter-4821")).toContainText("First owner");
  await expect(row(heron, "quiet-otter-4821").locator("summary")).toHaveCount(0);
  await expect(heron.locator('[data-section="danger-h"]')).toContainText("Only the list's first owner can hand it over or delete it. You can step down instead");
  await expect(heron.getByText("Invite as an owner")).toBeVisible();
  await twoStep(heron, row(heron, "You"), "Step down");
  await expect(row(heron, "You")).toContainText("Member");
});

test("the last owner has no Step down; the first owner stepping down passes it to the other owner", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto(SETTINGS);
  await openSharing(page);
  await expect(row(page, "You").locator("summary", { hasText: "Step down" })).toHaveCount(0);
  await twoStep(page, row(page, "brave-heron-1207"), "Make owner");
  await twoStep(page, row(page, "You"), "Step down");
  await expect(row(page, "You")).toContainText("Member");
  await expect(row(page, "brave-heron-1207")).toContainText("Owner");
});

test("the server's refusals are shown as sent", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/app/lists/lst_react_tasks/settings");
  const origin = new URL(page.url()).origin;
  // The only owner stepping down (a post the page itself doesn't offer).
  const html = await (
    await page.request.post("/app/lists/lst_react_tasks/settings", { form: { intent: "member-role", member_id: "mem_lst_react_tasks_own", role: "member" }, headers: { origin } })
  ).text();
  expect(html).toContain("A list needs an owner: make someone else an owner first, or delete the list");
});

test("invite as an owner: the row says so, and the invitation says they'd own it", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto(SETTINGS);
  await openSharing(page);
  await page.getByLabel("Invite by email").fill("co-owner@example.com");
  // The choice sits between the address and the button: it is part of what is sent.
  const [field, choice, send] = await Promise.all([page.getByLabel("Invite by email").boundingBox(), page.getByText("Invite as an owner").boundingBox(), page.getByRole("button", { name: "Send invite" }).boundingBox()]);
  expect(field!.y).toBeLessThan(choice!.y);
  expect(choice!.y).toBeLessThan(send!.y);
  await page.getByText("Invite as an owner").click();
  await page.getByRole("button", { name: "Send invite" }).click();
  await expect(page.getByText("Invite sent.")).toBeVisible();
  await expect(row(page, "co-owner@example.com")).toContainText("Invited to own it · pending");
  const link = page.getByRole("link", { name: /^\/invite\// });
  if (await link.count()) {
    await link.click();
    await expect(page.locator("main")).toContainText("invited you to own this list");
  }
});

test("while owners are dark: nothing of it shows", async ({ page }) => {
  await signIn(page, freshEmail("noowners"));
  await page.goto("/app/new?format=tasks");
  await page.getByLabel(/name|title/i).first().fill("Dark owners");
  await page.getByRole("button", { name: /create|start/i }).first().click();
  await page.waitForURL(/\/l\//);
  const id = new URL(page.url()).pathname.split("/").pop();
  await page.goto(`/app/lists/${id}/settings#sharing-h`);
  await openSharing(page);
  await expect(page.getByText("Invite as an owner")).toHaveCount(0);
  await expect(page.locator('[data-section="sharing-h"]')).not.toContainText("First owner");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("Make owner is a plain form", async ({ page }) => {
    await signIn(page, DEMO);
    await page.goto(SETTINGS);
    // Without JavaScript the section is a fold to open.
    await page.locator('[data-section="sharing-h"] > summary').click();
    const r = row(page, "brave-heron-1207");
    await r.locator("summary", { hasText: "Make owner" }).click();
    await r.getByRole("button", { name: "Yes, make owner" }).click();
    await page.goto(SETTINGS);
    await page.locator('[data-section="sharing-h"] > summary').click();
    await expect(row(page, "brave-heron-1207")).toContainText("Owner");
  });
});

test("every owner's name shows: a visitor reads both, and the share image's words say so", async ({ page, browser }) => {
  await signIn(page, DEMO);
  await page.goto("/app/lists/lst_desk2026/settings#sharing-h");
  await openSharing(page);
  // The owner sees Heron by the address they were invited with.
  await twoStep(page, row(page, "heron@example.com"), "Make owner");
  await expect(row(page, "heron@example.com")).toContainText("Owner");
  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(`${new URL(page.url()).origin}/l/lst_desk2026`);
  await expect(visitor.locator("main")).toContainText("by quiet-otter-4821 and brave-heron-1207");
  await expect(visitor.locator('meta[property="og:image:alt"]')).toHaveAttribute("content", /a shopping list by quiet-otter-4821 and brave-heron-1207 on ShareList$/);
  const deskLd = JSON.parse((await visitor.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
  expect(deskLd.author).toEqual([
    { "@type": "Person", name: "quiet-otter-4821" },
    { "@type": "Person", name: "brave-heron-1207" },
  ]);

  // A public multi-owner list without a custom description names both owners in meta[name="description"] and JSON-LD author.
  const origin = new URL(page.url()).origin;
  await page.goto(SETTINGS);
  await openSharing(page);
  await twoStep(page, row(page, "brave-heron-1207"), "Make owner");
  await expect(row(page, "brave-heron-1207")).toContainText("Owner");
  await page.request.post("/app/lists/lst_react_tasks/settings", { form: { intent: "visibility", visibility: "public" }, headers: { origin } });
  await visitor.goto(`${origin}/l/lst_react_tasks`);
  await expect(visitor.locator('meta[name="description"]')).toHaveAttribute("content", /quiet-otter-4821 and brave-heron-1207/);
  const tasksLd = JSON.parse((await visitor.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
  expect(tasksLd.author).toEqual([
    { "@type": "Person", name: "quiet-otter-4821" },
    { "@type": "Person", name: "brave-heron-1207" },
  ]);
});

test("Account › Notifications: emails about other owners, on by default, and off it stays", async ({ page }) => {
  await signIn(page, "routines@example.com");
  await page.goto("/app/account");
  const box = page.getByRole("checkbox", { name: /Emails about other owners of your lists/ });
  await expect(box).toBeChecked();
  await box.uncheck();
  await box.locator("xpath=ancestor::form").getByRole("button", { name: "Save" }).click();
  await page.waitForTimeout(500);
  await page.reload();
  await expect(page.getByRole("checkbox", { name: /Emails about other owners of your lists/ })).not.toBeChecked();
});

test("a link from an email about owners says what it stops", async ({ page }) => {
  await page.goto("/unsubscribe/unsub_owners_abc123");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Emails about owners");
  await page.getByRole("button", { name: "Stop these emails" }).click();
  await expect(page.getByRole("status")).toContainText("You won't get emails about owners of your lists.");
});

test("an owner who isn't the only one can leave; the only owner can't", async ({ page, browser }) => {
  await signIn(page, DEMO);
  await page.goto(SETTINGS);
  await openSharing(page);
  await twoStep(page, row(page, "brave-heron-1207"), "Make owner");
  await expect(page.locator("section[aria-labelledby=leave-h]")).toBeVisible();
  const heron = await (await browser.newContext()).newPage();
  await signIn(heron, HERON);
  await heron.goto("/app/lists/lst_react_tasks/settings");
  // Expanding the desktop sections during startup moves the leave button.
  await expect(heron.locator('details[data-section="sharing-h"]')).toHaveJSProperty("open", true);
  const leave = heron.locator("section[aria-labelledby=leave-h]");
  await leave.getByText("Leave this list…").click();
  await leave.getByRole("button", { name: "Leave the list" }).click();
  await expect(heron).toHaveURL(/\/app$/);
  await page.goto("/app/lists/lst_react_tasks/settings");
  await expect(page.locator("section[aria-labelledby=leave-h]")).toHaveCount(0);
});
