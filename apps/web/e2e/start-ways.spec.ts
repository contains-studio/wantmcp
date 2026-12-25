import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { acceptDialogs, createList, freshEmail, MOCK_CODE, enterCode, resetMock, signIn } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

test("home: one way in for people, the words for an agent, and a pointer for agents", async ({ page }) => {
  await page.goto("/");
  // The "Two ways to start" section is gone (owner, 25 Nov 2026): the hero's button and the line under it say both.
  await expect(page.getByRole("heading", { name: "Two ways to start" })).toHaveCount(0);
  await expect(page.getByRole("main").getByRole("link", { name: "Start a list" }).first()).toHaveAttribute("href", "/login?next=/app/new");
  await expect(page.getByRole("button", { name: /set up sharelist\.app for keeping track of the things I want/ })).toBeVisible();
  await expect(page.locator('link[rel="alternate"][type="text/plain"]')).toHaveAttribute("href", /\/llms\.txt$/);
});

test("robots.txt allows the agent instructions", async ({ request }) => {
  const body = await (await request.get("/robots.txt")).text();
  expect(body).toContain("Allow: /llms.txt");
  expect(body).toContain("Allow: /agents.txt");
});

test("/connect: shows copy prompt above 'Or add the MCP directly' when signed out and signed in", async ({ page }) => {
  const checkHeader = async () => {
    const cover = page.locator("header.setup-cover");
    await expect(cover.getByText("Tell your agent", { exact: true })).toBeVisible();
    const copyPromptBtn = cover.getByRole("button", { name: /set up sharelist\.app for keeping track of the things I want/ });
    const mcpLabel = cover.getByText("Or add the MCP directly", { exact: true });
    const copyUrlBtn = cover.getByRole("button", { name: "Copy server URL" });
    await expect(copyPromptBtn).toBeVisible();
    await expect(mcpLabel).toBeVisible();
    await expect(copyUrlBtn).toBeVisible();
    const promptBox = (await copyPromptBtn.boundingBox())!;
    const labelBox = (await mcpLabel.boundingBox())!;
    expect(labelBox.y).toBeGreaterThan(promptBox.y + promptBox.height);
  };

  await page.goto("/connect");
  // The same sentence and copy button as the home page, not a jump into agent text.
  await checkHeader();
  await expect(page.getByRole("link", { name: "Your agent can start a list for you" })).toHaveCount(0);
  // The instructions stay in the page for agents reading it, closed for people; /llms.txt stays a visible link.
  const block = page.locator("#for-agents");
  await expect(block.getByRole("link", { name: "/llms.txt" })).toBeVisible();
  await expect(block).toContainText("start_list");
  await expect(block).toContainText("Never type a person's email address");
  await expect(block.getByText("Never type a person's email address", { exact: false })).toBeHidden();
  await block.getByText("For agents: the full instructions").click();
  await expect(block.getByText("Never type a person's email address", { exact: false })).toBeVisible();

  await signIn(page, freshEmail("connect-agent-line"));
  await page.goto("/connect");
  await checkHeader();
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help} (${v.nodes[0]?.target.join(" ")})`), `signed-in /connect ${scheme}`).toEqual([]);
  }
});

test("after keeping a list, one line says who started it, once", async ({ page }) => {
  const token = `clm_e2e_unclaimed_kept${Date.now().toString(36)}`;
  await page.goto(`/claim/${token}`);
  await expect(page.getByRole("list", { name: "What's on it" })).toContainText("Waterproof winter boots");
  await page.getByRole("button", { name: "Keep this list" }).click();
  await page.getByLabel("Email", { exact: true }).fill(freshEmail("kept"));
  await page.getByRole("button", { name: "Email me a code" }).click();
  await enterCode(page, MOCK_CODE);
  await expect(page).toHaveURL(/\/l\/lst_[a-z0-9]+$/);
  await expect(page.getByText("This list was started by Claude. It is private.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("This list was started by Claude.")).toHaveCount(0);
});

test("account: agents with their own key to the account, removable", async ({ page }) => {
  acceptDialogs(page);
  await signIn(page, "kit-agent@example.com");
  await page.goto("/app/account");
  const section = page.locator("section[aria-labelledby=agent-keys-h]");
  await expect(section.getByText("Kit", { exact: true }).first()).toBeVisible();
  await section.getByRole("button", { name: "Remove Kit" }).click();
  await expect(page.locator("section[aria-labelledby=agent-keys-h]")).toHaveCount(0);
});

test("account: no agent keys, no section", async ({ page }) => {
  await signIn(page, freshEmail("nokeys"));
  await page.goto("/app/account");
  await expect(page.getByRole("heading", { name: "Agents with access to your account" })).toHaveCount(0);
});

test("settings: hand a list to someone with a link", async ({ page }) => {
  await signIn(page, freshEmail("handover-owner"));
  const id = await createList(page, { format: "Shopping", title: "For my sister" });
  await page.goto(`/app/lists/${id}/settings`);
  await page.getByRole("button", { name: "Make a hand-over link" }).click();
  await expect(page.getByText(/\/claim\/clm_/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Copy link" })).toBeVisible();
});
