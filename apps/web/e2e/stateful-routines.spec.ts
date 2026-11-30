import { expect, test } from "@playwright/test";
import { resetMock, signIn } from "./helpers";

const STATEFUL = "routines-stateful@example.com";
const STANDARD = "routines@example.com";

test.describe("SPEC 34 Phase 1: stateful routines @phone", () => {
  test.beforeEach(resetMock);

  test("memory inspector: inspect, one-tap unrule, and two-step reset (JS)", async ({ page }) => {
    await signIn(page, STATEFUL);
    await page.goto("/app/routines");

    const card = page.locator("#routine-rtn_sf_check");
    await expect(card).toBeVisible();
    const memory = card.locator("details", { hasText: "What this routine remembers" });
    await expect(memory).not.toHaveAttribute("open", "");

    await memory.locator("summary").click();
    await expect(memory).toContainText("rev 4");
    await expect(memory).toContainText("Outdoor gear rules");
    await expect(memory).toContainText("Compare weight and packed size, skip marketplace resellers.");
    await expect(memory).toContainText("Tracked values");
    await expect(memory).toContainText("budget_max_usd");
    await expect(memory).toContainText("350");
    await expect(memory).toContainText("REI");
    await expect(memory).toContainText("Ruled out");
    await expect(memory).toContainText("Third-party seller with no warranty");
    await expect(memory).toContainText("by agent");
    await expect(memory).toContainText("Queries tried");
    await expect(memory).toContainText("ultralight 2 person tent under 1.5kg REI");
    await expect(memory).toContainText("Next focus");
    await expect(memory).toContainText("Ultralight 2-person tent");
    await expect(memory).toContainText("Re-check REI Outlet for the rain shell on Friday");
    await expect(memory).toContainText("Watermarks");

    // One-tap unrule button meets 44x44px touch target
    const unruleBtn = memory.getByRole("button", { name: "Remove amazon-3p-tent from ruled out" });
    const unruleBox = await unruleBtn.boundingBox();
    expect(unruleBox).not.toBeNull();
    expect(unruleBox!.width).toBeGreaterThanOrEqual(44);
    expect(unruleBox!.height).toBeGreaterThanOrEqual(44);

    // One-tap unrule
    await unruleBtn.click();
    await expect(memory).not.toContainText("Third-party seller with no warranty");
    await expect(memory).toContainText("Over 2.2 kg packed weight");
    await expect(memory).toContainText("rev 5");

    // Two-step reset
    await memory.locator("summary", { hasText: "Reset learned state" }).click();
    await expect(memory).toContainText("Forget everything this routine remembers? Its schedule and settings stay.");
    await memory.getByRole("button", { name: "Yes, reset memory" }).click();
    await expect(memory).toContainText("Memory was reset. Nothing remembered yet.");
    await expect(memory).toContainText("rev 6");
    // Schedule and routine card stay
    await expect(card).toContainText("Every Friday at 9:00");
  });

  test("memory inspector: no-JS view, one-tap unrule, and two-step reset", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    try {
      await signIn(page, STATEFUL);
      await page.goto("/app/routines/rtn_sf_check/state");

      await expect(page.getByRole("heading", { name: "What this routine remembers" })).toBeVisible();
      await expect(page.locator("main")).toContainText("Third-party seller with no warranty");
      await expect(page.locator("main")).toContainText("rev 4");

      // One-tap unrule without JS (PRG round-trip)
      await page.getByRole("button", { name: "Remove amazon-3p-tent from ruled out" }).click();
      await expect(page.locator("main")).not.toContainText("Third-party seller with no warranty");
      await expect(page.locator("main")).toContainText("rev 5");

      // Two-step reset without JS
      await page.locator("summary", { hasText: "Reset learned state" }).click();
      await page.getByRole("button", { name: "Yes, reset memory" }).click();
      await expect(page.locator("main")).toContainText("Memory was reset. Nothing remembered yet.");
      await expect(page.locator("main")).toContainText("rev 6");
    } finally {
      await context.close();
    }
  });

  test("exa_search system state: inspect and reset with and without include_offers", async ({ page }) => {
    await signIn(page, STATEFUL);
    await page.goto("/app/routines");

    const card = page.locator("#routine-rtn_sf_exa");
    const memory = card.locator("details", { hasText: "What this routine remembers" });
    await memory.locator("summary").click();

    await expect(memory).toContainText("Wants searched");
    await expect(memory.locator("dl")).toContainText(/Wants searched\s*3\s*\(last /);
    await expect(memory).toContainText("Unseen rounds");
    await expect(memory).toContainText("2");
    await expect(memory).toContainText("Links offered so far");
    await expect(memory).toContainText("9");
    await expect(memory).toContainText("Stopped looking for");
    await expect(memory).toContainText("Squeeze water filter");
    await expect(memory.getByRole("button", { name: "Search again" })).toBeVisible();

    // Reset WITHOUT ticking include_offers -> offered links stay 9, stopped items clear
    await memory.locator("summary", { hasText: "Reset learned state" }).click();
    const includeOffers = memory.getByLabel("Also allow links it offered before");
    await expect(includeOffers).not.toBeChecked();
    await memory.getByRole("button", { name: "Yes, reset memory" }).click();
    await expect(memory).not.toContainText("Stopped looking for");
    await expect(memory).toContainText("Links offered so far");
    await expect(memory).toContainText("9");

    // Reset WITH include_offers ticked -> offered links become 0
    await memory.locator("summary", { hasText: "Reset learned state" }).click();
    await memory.getByLabel("Also allow links it offered before").check();
    await memory.getByRole("button", { name: "Yes, reset memory" }).click();
    await expect(memory.locator("dl")).toContainText(/Links offered so far\s*0/);
  });

  test("structured agent run ledger in History with pagination and standalone page", async ({ page }) => {
    await signIn(page, STATEFUL);
    await page.goto("/app/routines");

    const card = page.locator("#routine-rtn_sf_check");
    await card.locator("summary", { hasText: /^History/ }).click();

    const rows = card.locator("ol li");
    await expect(rows).toHaveCount(10);
    await expect(rows.nth(0)).toContainText("Claude");
    await expect(rows.nth(0)).toContainText("Done");
    await expect(rows.nth(0)).toContainText("4 items checked · 2 fields updated · 1 entry · 2 prices · 1 question");
    await expect(rows.nth(0)).toContainText("state rev 11 → 12");
    await expect(rows.nth(0)).toContainText("Checked REI and Backcountry");
    await expect(rows.nth(0)).toContainText("by agent");

    await expect(rows.nth(1)).toContainText("Hermes");
    await expect(rows.nth(1)).toContainText("Partly done");
    await expect(rows.nth(2)).toContainText("Nothing to do");
    await expect(rows.nth(3)).toContainText("Didn't finish");

    // Pagination loads remaining 2 runs
    await card.getByRole("button", { name: "Show older" }).click();
    await expect(rows).toHaveCount(12);
    await expect(rows.nth(11)).toContainText("Initial baseline pass across all four hiking gear wants.");

    // Standalone no-JS page renders the same structured ledger
    await page.goto("/app/routines/rtn_sf_check/runs");
    await expect(page.locator("ol li").first()).toContainText("4 items checked · 2 fields updated · 1 entry · 2 prices · 1 question");
    await expect(page.locator("ol li").first()).toContainText("state rev 11 → 12");
  });

  test("creating a stateful agent_check with Any of my agents, personal skill, and standing instruction", async ({ page }) => {
    await signIn(page, STATEFUL);
    await page.goto("/app/lists/lst_rt_sf_gear/settings#routines");

    const section = page.locator('[data-section="routines"]');
    await section.locator("summary", { hasText: "New routine" }).click();
    await section.getByRole("radio", { name: /Agent checks/ }).check();

    const agentSelect = section.locator('select[name="agent_id"]');
    await expect(agentSelect).toHaveValue("any");
    await expect(agentSelect.locator("option").first()).toHaveText("Any of my agents");

    // Untick both default checks: skill or instruction alone is allowed
    await section.locator('input[name="check_prices"]').uncheck();
    await section.locator('input[name="check_stuck"]').uncheck();

    await section.locator('select[name="skill_id"]').selectOption("skl_rt_sf_deals");
    await section.locator('textarea[name="instruction"]').fill("Watch for seasonal tent markdowns.");
    await section.getByRole("radio", { name: "In the app, under For you" }).check();
    await section.getByRole("button", { name: "Make this routine" }).click();

    await expect(section.locator("article")).toHaveCount(3);
    // Verify the newly created routine's state view carries its skill and instruction
    const newCard = section.locator("article").last();
    await newCard.locator("summary", { hasText: "What this routine remembers" }).click();
    await expect(newCard).toContainText("Deal hunting");
    await expect(newCard).toContainText("Watch for seasonal tent markdowns.");
  });

  test("zero-leak: when stateful is off, memory UI, Any of my agents, and /state route do not exist", async ({ page }) => {
    await signIn(page, STANDARD);
    await page.goto("/app/routines");
    await expect(page.getByText("What this routine remembers")).toHaveCount(0);

    await page.goto("/app/lists/lst_rt_kitchen/settings#routines");
    const section = page.locator('[data-section="routines"]');
    await expect(section.getByText("What this routine remembers")).toHaveCount(0);
    await section.locator("summary", { hasText: "New routine" }).click();
    await section.getByRole("radio", { name: /Agent checks/ }).check();
    await expect(section.getByText("Any of my agents")).toHaveCount(0);
    await expect(section.getByText("Personal preference")).toHaveCount(0);
    await expect(section.getByText("Standing instruction")).toHaveCount(0);

    const res = await page.request.get("/app/routines/rtn_seed_check/state");
    expect(res.status()).toBe(404);
  });

  test("another list member viewing a standing instruction sees the 'by another member' chip", async ({ page }) => {
    await signIn(page, "routines-stateful-sam@example.com");
    await page.goto("/app/routines/rtn_sf_check/state");
    await expect(page.locator("main")).toContainText("Compare weight and packed size, skip marketplace resellers.");
    await expect(page.locator("main .chip", { hasText: "by another member" })).toBeVisible();
  });
});
