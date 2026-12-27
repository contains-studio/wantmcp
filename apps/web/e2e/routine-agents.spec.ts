import { expect, test } from "@playwright/test";
import { createList, freshEmail, resetMock, signIn } from "./helpers";

test.beforeAll(resetMock);

const CLAUDE_KEY = "sk-ant-api03-test-valid-key-9876";
const COMPAT_KEY = "sk-or-v1-test-valid-key-4321";

test("API-key routine agents: add Claude + OpenAI-compatible, edit, check, use in routine, Run now, and remove", async ({ page }) => {
  await signIn(page, freshEmail("routines-byok"));
  const listId = await createList(page, { format: "Shopping", title: "Home Office" });

  await page.goto("/app/account#agent-keys");
  const sec = page.getByRole("region", { name: "API-key routine agents" });
  await expect(sec).toBeVisible();
  await expect(sec.getByRole("link", { name: "How we keep it" })).toHaveAttribute("href", "/privacy#routines-api-agents");

  // Invalid key is rejected without saving.
  await sec.getByLabel("API key", { exact: true }).fill("sk-ant-bad-key-0000");
  await sec.getByRole("button", { name: "Save API-key agent" }).click();
  await expect(sec.getByRole("alert")).toContainText("didn't accept that key");
  await expect(sec).not.toContainText("ending in");

  // Add Claude agent with default preset model.
  await sec.getByLabel("API key", { exact: true }).fill(CLAUDE_KEY);
  await sec.getByLabel("Monthly limit (runs)").fill("150");
  await sec.getByRole("button", { name: "Save API-key agent" }).click();
  await expect(sec.getByRole("status")).toContainText("Saved “Claude” (key ending in 9876).");
  await expect(sec.locator("details", { hasText: "Add an API-key agent" })).not.toHaveAttribute("open", "");
  await expect(sec).toContainText("claude-sonnet-5-5");
  await expect(sec).toContainText("ending in 9876");
  await expect(sec).toContainText("Working");
  await expect(sec).toContainText("0 of 150 runs used this month");

  // Write-only: plaintext key never appears in HTML or URL after reload.
  await page.reload();
  expect(await page.content()).not.toContain(CLAUDE_KEY);
  expect(page.url()).not.toContain("9876");

  // Add OpenAI-compatible (OpenRouter quick-fill) agent.
  const addFold = sec.locator("details", { hasText: "Add an API-key agent" });
  await addFold.locator("summary", { hasText: "Add an API-key agent" }).click();
  await addFold.getByLabel("Provider").selectOption("openai_compatible");
  await addFold.getByRole("button", { name: "OpenRouter" }).click();
  await expect(addFold.getByLabel(/^Base URL/)).toHaveValue("https://openrouter.ai/api/v1");
  await addFold.getByLabel("Model ID").fill("meta-llama/llama-3.3-70b-instruct");
  await addFold.getByLabel("Agent name").fill("Llama Helper");
  await addFold.getByLabel("API key", { exact: true }).fill(COMPAT_KEY);
  await addFold.getByRole("button", { name: "Save API-key agent" }).click();
  await expect(sec.getByRole("status")).toContainText("Saved “Llama Helper” (key ending in 4321).");
  await expect(sec).toContainText("openrouter.ai");
  await expect(sec).toContainText("meta-llama/llama-3.3-70b-instruct");
  await expect(sec).toContainText("ending in 4321");

  // Edit Claude agent: rename + update monthly cap + replace key with out-of-credit then Check again.
  const claudeRow = sec.getByRole("listitem").filter({ hasText: "ending in 9876" });
  await claudeRow.locator("summary", { hasText: "Edit / replace key" }).click();
  await claudeRow.getByLabel("Agent name").fill("Claude Shopper");
  await claudeRow.getByLabel("Monthly limit (runs)").fill("200");
  await claudeRow.getByLabel("Replacement API key (optional)").fill("sk-ant-empty-credit-5555");
  await claudeRow.getByRole("button", { name: "Save changes" }).click();
  const editedClaudeRow = sec.getByRole("listitem").filter({ hasText: "Claude Shopper" });
  await expect(editedClaudeRow).toContainText("ending in 5555");
  await expect(editedClaudeRow).toContainText("Out of credit");
  await expect(editedClaudeRow).toContainText("0 of 200 runs used this month");

  await editedClaudeRow.getByRole("button", { name: /Check again/ }).click();
  await expect(editedClaudeRow).toContainText("Working");

  // In list settings: Agents section shows API-key agent, NewRoutine labels it and shows automatic note.
  await page.goto(`/app/lists/${listId}/settings#routines`);
  await expect(page.locator('[data-section="keys-h"]')).toContainText("Claude Shopper");
  await expect(page.locator('[data-section="keys-h"]')).toContainText("Runs on your API key");
  await expect(page.locator('[data-section="keys-h"]')).toContainText("claude-sonnet-5-5");

  await page.locator("summary", { hasText: "New routine" }).click();
  await page.getByRole("radio", { name: /^Agent checks/ }).check();
  const agentSelect = page.getByLabel("Which agent");
  await expect(agentSelect.locator("option", { hasText: "Claude Shopper · claude-sonnet-5-5 (API key)" })).toHaveCount(1);
  await agentSelect.selectOption({ label: "Claude Shopper · claude-sonnet-5-5 (API key)" });
  await expect(page.getByText("Runs automatically on your API key — no external scheduler needed.")).toBeVisible();
  await page.getByRole("radio", { name: "In the app, under For you" }).check();
  await page.getByRole("button", { name: "Make this routine" }).click();

  // RoutineCard hides external scheduler setup copy and shows the API-key message.
  const card = page.locator("article").filter({ hasText: "Claude Shopper" });
  await expect(card).toBeVisible();
  await expect(card).toContainText("runs automatically on your API key");
  await expect(card).toContainText("your API key");
  await expect(card.locator("summary", { hasText: "Apps that can run on a schedule" })).toHaveCount(0);

  // Run now executes cleanly and LiveRunLine shows Done + note.
  await card.getByRole("button", { name: /Run now/ }).click();
  await expect(card).toContainText(/Done|Checked with Claude Shopper/, { timeout: 10_000 });

  // Change schedule on a non-Exa routine does not show the Exa key warning.
  const scheduleFold = card.locator("details", { hasText: "Change schedule" });
  await scheduleFold.locator("summary", { hasText: "Change schedule" }).click();
  await scheduleFold.locator('select[name="every"]').selectOption("day");
  await expect(scheduleFold).not.toContainText("Exa key");

  // Active routine line on the list page says "your API key" (not "your Exa key").
  await page.goto(`/l/${listId}`);
  const routineLink = page.locator(`a[href="/app/lists/${listId}/settings#routines"]`).filter({ hasText: "Claude Shopper" });
  await expect(routineLink).toContainText("your API key");
  await expect(routineLink).not.toContainText("your Exa key");

  // Notifications on Account does not duplicate the server-made routine name inside .hint.
  await page.goto("/app/account#notifications");
  const notifSec = page.getByRole("region", { name: "Notifications" });
  const notifRow = notifSec.getByRole("listitem").filter({ hasText: "Claude Shopper" });
  await expect(notifRow).toBeVisible();
  await expect(notifRow.locator(".hint")).toHaveText("Home Office");

  // Out-of-credit API-key agent shows AI agent copy and #agent-keys CTA in For you, then recovers on Check again.
  await page.goto("/app/account#agent-keys");
  const activeClaudeRow = sec.getByRole("listitem").filter({ hasText: "ending in 5555" });
  await expect(activeClaudeRow).toContainText("Home Office");
  await activeClaudeRow.locator("summary", { hasText: "Edit / replace key" }).click();
  await activeClaudeRow.getByLabel("Replacement API key (optional)").fill("sk-ant-empty-credit-5555");
  await activeClaudeRow.getByRole("button", { name: "Save changes" }).click();
  await expect(activeClaudeRow).toContainText("Out of credit");

  await page.goto("/app/needs-you");
  const forYou = page.getByRole("region", { name: "For you" });
  await expect(forYou).toContainText("Your AI agent account ran out of credit");
  await expect(forYou).toContainText("1 routine is stopped");
  await expect(forYou).not.toContainText("Your Exa");
  const fixLink = forYou.getByRole("link", { name: "Fix your key" });
  await expect(fixLink).toHaveAttribute("href", "/app/account#agent-keys");
  await fixLink.click();

  await expect(page).toHaveURL(/\/app\/account#agent-keys$/);
  const updatedClaudeRow = sec.getByRole("listitem").filter({ hasText: "ending in 5555" });
  await updatedClaudeRow.getByRole("button", { name: /Check again/ }).click();
  await expect(updatedClaudeRow).toContainText("Working");

  // Removing the API-key agent on Account blocks the routine.
  await expect(updatedClaudeRow).toContainText("Home Office");
  await updatedClaudeRow.locator("summary", { hasText: /^Remove/ }).click();
  await updatedClaudeRow.getByRole("button", { name: "Yes, remove" }).click();
  await expect(sec).not.toContainText("Claude Shopper");

  await page.goto(`/app/lists/${listId}/settings#routines`);
  await expect(page.locator("article").filter({ hasText: "Claude Shopper" })).toContainText("Stopped: its agent was removed");
});

test("API-key routine agents: iPhone 390x844 dark mode touch targets >= 44x44 and zero horizontal overflow @phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  await signIn(page, freshEmail("routines-byok-mobile"));

  await page.goto("/app/account#agent-keys");
  const sec = page.getByRole("region", { name: "API-key routine agents" });
  // The server form has a plain Base URL field. Wait for the interactive provider
  // picker to replace it before exercising the JavaScript-only endpoint presets.
  await expect(sec.getByLabel("Provider")).toHaveValue("anthropic");
  await expect(sec.locator("#ra-add-base-url")).toHaveCount(0);
  await sec.getByLabel("Provider").selectOption("openai_compatible");
  await sec.getByRole("button", { name: "OpenRouter" }).click();

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  const controls = sec.locator("button, a, summary, input:not([type='hidden']):not([type='checkbox']), select");
  const count = await controls.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const el = controls.nth(i);
    if (!(await el.isVisible())) continue;
    const box = await el.boundingBox();
    expect(box).not.toBeNull();
    // Inline links in prose are exempted; standalone buttons/inputs/selects/summaries must be >= 44px tall.
    const tag = await el.evaluate((n) => n.tagName.toLowerCase());
    if (tag === "a" && (await el.evaluate((n) => n.closest("p") !== null))) continue;
    expect(box!.height, `control ${i} (${tag}) height`).toBeGreaterThanOrEqual(43.5);
    expect(box!.width, `control ${i} (${tag}) width`).toBeGreaterThanOrEqual(43.5);
  }
});

test.describe("signed-out account hash links (routines launched)", () => {
  test.use({ extraHTTPHeaders: { "x-sharelist-check": "1", "x-sharelist-routines": "launched" } });

  test("signed-out /connect and /privacy preserve /app/account hash anchors across /login", async ({ page }) => {
    await page.goto("/connect");
    await expect(page.getByRole("link", { name: "Account › API-key routine agents" })).toHaveAttribute(
      "href",
      "/login?next=%2Fapp%2Faccount%23agent-keys",
    );

    await page.goto("/privacy");
    await expect(page.locator("body")).toContainText("when your Exa or AI agent key stops working");
    await expect(page.locator("body")).toContainText("whose key a search or API-key agent runs on");
    await expect(page.locator("li", { hasText: "You can remove the key at any time" }).getByRole("link", { name: "account page" })).toHaveAttribute(
      "href",
      "/login?next=%2Fapp%2Faccount%23keys",
    );
    await expect(page.locator("li", { hasText: "Removing an API-key agent on your" }).getByRole("link", { name: "account page" })).toHaveAttribute(
      "href",
      "/login?next=%2Fapp%2Faccount%23agent-keys",
    );
    await expect(page.locator("li", { hasText: "The rest of your choices are in" }).getByRole("link", { name: "Notifications" })).toHaveAttribute(
      "href",
      "/login?next=%2Fapp%2Faccount%23notifications",
    );

    await signIn(page, freshEmail("connect-hash-signed-in"));
    await page.goto("/connect");
    await expect(page.getByRole("link", { name: "Account › API-key routine agents" })).toHaveAttribute("href", "/app/account#agent-keys");
  });
});
