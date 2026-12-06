import { expect, test } from "@playwright/test";
import { resetMock } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

/** /terms: the Routines section, dated and said on the page, for everyone. */
test("Routines in the terms: seven points, a Be decent line, the date and a notice that links to it", async ({ page }) => {
  await page.goto("/terms");
  const main = page.locator("main");
  await expect(page.getByText("Effective 24 November 2026 · updated 5 December 2026")).toBeVisible();
  const notice = page.getByText("5 December 2026: added API-key routine agents under routines and noted posted files.");
  await expect(notice).toBeVisible();
  await expect(notice.getByRole("link", { name: "routines" })).toHaveAttribute("href", "#routines");

  // Directly after "Your agents act for you".
  await expect(page.getByRole("heading", { level: 2 })).toContainText(["Your agents act for you", "Routines", "Be decent"]);
  const headings = await page.getByRole("heading", { level: 2 }).allInnerTexts();
  expect(headings.indexOf("Routines")).toBe(headings.indexOf("Your agents act for you") + 1);
  const points = page.locator("h2#routines + ul > li");
  await expect(points).toHaveText([
    "A routine acts for the person who made it, or whose agent made it: what it posts, sends or asks counts as theirs.",
    "Routines remind and suggest. A reminder, a price alert or a search can be late, wrong or missed, so don't rely on one for anything that matters, and check the price on the retailer's site before you buy.",
    "A routine that searches the web runs on your own Exa key and Exa account. Exa's terms apply to those searches, and what Exa charges is between you and Exa; we never pay for them.",
    "A routine that runs on your own AI provider API key (Claude, ChatGPT, Gemini, or an OpenAI-compatible service) uses your account with that provider. Their terms apply, and what they charge is between you and them; we never pay for it.",
    "Add another person's address to a routine only if they'd expect to hear from you. We ask them once and send nothing more without their yes; they can stop at any time.",
    "A URL you save must be yours, or one you're allowed to send to. We send it only which things changed on your list, not their text, unless you set a routine to send what changed in full: then the text goes to your URL. We stop when it stops answering.",
    "We may pause or limit routines to keep the service working.",
  ]);
  await expect(main).toContainText("No using routines or other people's email addresses to send anyone messages they haven't agreed to.");
  await notice.getByRole("link", { name: "routines" }).click();
  await expect(page).toHaveURL(/\/terms#routines$/);
  await expect(page.locator("h2#routines")).toBeInViewport();
});
