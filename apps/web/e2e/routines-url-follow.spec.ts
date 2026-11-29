import { expect, test, type Page } from "@playwright/test";
import { freshEmail, resetMock, signIn } from "./helpers";

// Each test starts from the mock's seed.
test.beforeEach(resetMock);

/**
 * SPEC 26.21.3 ("and call one of my URLs") and 26.21.7 (a list's changes "in full"): offered only while the server's
 * switches say so (RoutineSwitches.url; the mock turns them on for preview accounts and leaves them out for an email
 * with "nourl" in it). Seed: routines@example.com has "My n8n" (working); Garden jobs has no list_changes routine.
 */
const RT = "routines@example.com";

async function newRoutine(page: Page, listId: string) {
  await page.goto(`/app/lists/${listId}/settings?new=1#routines`);
  await expect(page.getByRole("group", { name: "What should it do?" })).toBeVisible();
}

test("in full needs the person's own yes; the card says it sends in full", async ({ page }) => {
  await signIn(page, RT);
  await newRoutine(page, "lst_rt_garden");
  await page.getByRole("radio", { name: /Send this list's changes to a URL/ }).check();
  await page.getByLabel("Send to").selectOption({ label: "My n8n (hooks.n8n.example)" });
  await expect(page.getByRole("radio", { name: "Only which things changed" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: /Send the text to my URL/ })).toHaveCount(0);
  await page.getByRole("radio", { name: "What changed, in full" }).check();
  const ack = page.getByRole("checkbox", { name: /Send the text to my URL/ });
  await expect(ack).toBeVisible();
  await expect(page.getByText("other people's wants, comments and questions included, goes to your URL as it happens")).toBeVisible();
  // Without the yes the form doesn't go.
  await expect(ack).toHaveAttribute("required", "");
  await ack.check();
  await page.getByRole("button", { name: "Make this routine" }).click();
  await expect(page.locator("article").filter({ hasText: "to @bright-wren-2207's URL (in full)" })).toBeVisible();
});

test("a follow can also call one of my URLs: chosen when made, changed in Notifications", async ({ page }) => {
  await signIn(page, RT);
  await newRoutine(page, "lst_rt_garden");
  await page.getByRole("radio", { name: /Countdown and order-by dates/ }).check();
  await page.getByRole("radio", { name: "In the app, under For you" }).check();
  await page.getByLabel("And call one of my URLs").selectOption({ label: "My n8n (hooks.n8n.example)" });
  await page.getByRole("button", { name: "Make this routine" }).click();
  await expect(page.locator("article").filter({ hasText: "Countdown to" }).first()).toBeVisible();
  await page.goto("/app/account#notifications");
  // The new routine's follow (the seed has another countdown, which calls nothing).
  const calling = page.locator("select[name^='follow_url:']").filter({ has: page.locator("option:checked", { hasText: "My n8n" }) });
  await expect(calling).toHaveCount(1);
  const name = (await calling.getAttribute("name"))!;
  await calling.selectOption({ label: "No URL" });
  const notifications = page.getByRole("region", { name: "Notifications" });
  await notifications.getByRole("button", { name: /^Save/ }).click();
  await expect(notifications.getByText("Saved.")).toBeVisible();
  await page.reload();
  await expect(page.locator(`select[name='${name}']`)).toHaveValue("");
});

test("while the server doesn't offer them, neither shows", async ({ page }) => {
  await signIn(page, freshEmail("routines-nourl"));
  await page.goto("/app/new");
  const form = page.locator("main form");
  await form.getByRole("radio", { name: /^Tasks/ }).check();
  await form.locator('input[name="title"]').fill("No URL switches");
  await form.getByRole("button", { name: /^Create .* list$/ }).click();
  await expect(page).toHaveURL(/\/l\//);
  const id = page.url().split("/l/")[1].split(/[?#]/)[0];
  await newRoutine(page, id);
  await page.getByRole("radio", { name: /Remind me before things are due/ }).check();
  await expect(page.getByLabel("And call one of my URLs")).toHaveCount(0);
  await expect(page.getByRole("radio", { name: "What changed, in full" })).toHaveCount(0);
});
