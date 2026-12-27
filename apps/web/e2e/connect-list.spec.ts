import { expect, test } from "@playwright/test";
import { DEMO, freshEmail, resetMock, signIn } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

test("signed in with lists: a select, preselected, and the prompt follows it", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/connect?app=claude-code");
  const select = page.getByRole("combobox", { name: "Your list" });
  await expect(select).toBeVisible();
  expect(await select.evaluate((el) => el.tagName)).toBe("SELECT");
  expect((await select.boundingBox())!.height).toBeGreaterThanOrEqual(43);
  const prompt = page.locator('[aria-label="Prompt for your agent"]');
  await expect(prompt).not.toContainText("[paste the link");
  // Opened from a list's settings: that list is chosen, server-rendered.
  await page.goto("/connect?app=claude-code&list=lst_research");
  await expect(page.getByRole("combobox", { name: "Your list" })).toHaveValue("lst_research");
  await expect(page.locator('[aria-label="Prompt for your agent"]')).toContainText("/l/lst_research");
  // Changing the select changes the prompt at once.
  await page.getByRole("combobox", { name: "Your list" }).selectOption("lst_tasks");
  await expect(page.locator('[aria-label="Prompt for your agent"]')).toContainText("/l/lst_tasks");
  // Only lists shared with the person are marked "(shared)"; the demo owner owns all four.
  await expect(page.locator("option", { hasText: "(shared)" })).toHaveCount(0);
});

test("signed in without lists: no field, a way to start one", async ({ page }) => {
  await signIn(page, freshEmail("nolists"));
  await page.goto("/connect?app=claude-code");
  await expect(page.getByRole("combobox", { name: "Your list" })).toHaveCount(0);
  await expect(page.getByLabel("Your list's link")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Start a list" }).last()).toHaveAttribute("href", "/app");
  await expect(page.locator('[aria-label="Prompt for your agent"]')).toContainText("[paste the link to your list here]");
});

test("signed out: the link field stays", async ({ page }) => {
  await page.goto("/connect?app=claude-code");
  await expect(page.getByLabel("Your list's link")).toBeVisible();
});

test("/connect shows one app at a time: Claude by default, the one picked, or the one a link names", async ({ page }) => {
  await page.goto("/connect");
  const apps = await page
    .getByRole("navigation", { name: "Pick your app" })
    .getByRole("link")
    .evaluateAll((links) => links.map((a) => new URL((a as HTMLAnchorElement).href).searchParams.get("app")!));
  expect(apps[0]).toBe("chatgpt");
  expect(apps.indexOf("instinct")).toBeGreaterThan(-1);
  expect(apps.indexOf("wabi")).toBe(apps.indexOf("instinct") + 1);
  await expect(page.getByRole("heading", { level: 2, name: "Claude", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "ChatGPT" })).toHaveCount(0);
  await page.getByRole("navigation", { name: "Pick your app" }).getByRole("link", { name: "ChatGPT" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "ChatGPT" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Claude", exact: true })).toHaveCount(0);
  // At most three steps, the rest behind one disclosure, and the next thing to say.
  await expect(page.locator("#steps ol > li")).toHaveCount(3);
  await expect(page.getByText("Details and troubleshooting")).toBeVisible();
  await expect(page.getByText("Then say:")).toBeVisible();
  // A link from a list names the app in the hash.
  await page.goto("/connect#grok-bot");
  await expect(page.getByRole("heading", { level: 2, name: "Grok Bot" })).toBeVisible();
});

test("a key app: signed out says sign in to fill it; signed in makes the key right there", async ({ page }) => {
  await page.goto("/connect?app=grok-bot");
  await expect(page.getByRole("link", { name: "Sign in to fill this in" })).toBeVisible();
  // Folded like the Claude Code prompt: the opening shows, the rest is behind "Show all".
  const steps = page.locator("#steps");
  await expect(steps.getByRole("region", { name: "Prompt for Grok Bot" })).toBeHidden();
  await steps.getByText("Show all").click();
  await expect(steps.getByRole("region", { name: "Prompt for Grok Bot" })).toContainText("wk_YOUR_WRITE_KEY");
  await signIn(page, DEMO);
  await page.goto("/connect?app=grok-bot&list=lst_research");
  await expect(page.getByText("wk_YOUR_WRITE_KEY")).toHaveCount(0);
  await page.getByRole("button", { name: "Create a key for Grok Bot" }).click();
  const prompt = page.getByRole("region", { name: "Prompt for Grok Bot, with your new key" });
  await expect(prompt).toContainText("Authorization: Bearer wk_");
  await expect(prompt).toContainText("/l/lst_research");
});

test("/connect says what each app's check covers: ChatGPT's plans up front, what partly means, and not yet checked", async ({ page }) => {
  await page.goto("/connect?app=chatgpt");
  await expect(page.locator("#steps").getByText(/full MCP support on ChatGPT web for Business, Enterprise and Edu/)).toBeVisible();
  await page.goto("/connect?app=openclaw");
  await expect(page.getByText("Partly checked 24 Nov 2026")).toBeVisible();
  await expect(page.getByText("Sign-in and posting not tested yet.")).toBeVisible();
  for (const app of ["hermes", "perplexity", "github-copilot"]) {
    await page.goto(`/connect?app=${app}`);
    await expect(page.getByText("Not yet checked"), app).toBeVisible();
  }
  // A manual route must never tell people to assume their assistant has list access.
  for (const app of ["muse", "hark", "instinct", "jetbrains"]) {
    await page.goto(`/connect?app=${app}`);
    const steps = page.locator("#steps");
    await expect(steps.getByText("Manual entry", { exact: true }), app).toBeVisible();
    await expect(steps, app).toContainText("couldn’t verify");
    await expect(steps.getByText("Then say:"), app).toHaveCount(0);
  }
  // A key app's sign-in link comes back to that app.
  await page.goto("/connect?app=hark");
  await expect(page.locator("#steps")).toContainText("couldn’t verify a custom server");
  await page.getByText("Details and troubleshooting").click();
  await expect(page.getByRole("link", { name: "Sign in to fill this in" })).toHaveAttribute("href", `/login?next=${encodeURIComponent("/connect?app=hark")}`);
});

test("/connect code.input fields inside #steps keep input styling and KeyPrompt uses .select @phone", async ({ page }) => {
  const readStyle = (loc: import("@playwright/test").Locator) =>
    loc.evaluate((el) => {
      const s = getComputedStyle(el);
      return {
        radius: parseFloat(s.borderTopLeftRadius),
        bg: s.backgroundColor,
        padLeft: parseFloat(s.paddingLeft),
        padTop: parseFloat(s.paddingTop),
        padBottom: parseFloat(s.paddingBottom),
      };
    });

  for (const viewport of [
    { width: 1280, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/connect");
    const headerCode = page.locator("header code.input").first();
    const urlCopyCode = page.locator("#steps code.input").first();
    await expect(urlCopyCode).toBeVisible();
    const headerStyle = await readStyle(headerCode);
    const urlCopyStyle = await readStyle(urlCopyCode);
    expect(urlCopyStyle.radius).toBeGreaterThan(6);
    expect(urlCopyStyle.radius).toBeCloseTo(headerStyle.radius, 1);
    expect(urlCopyStyle.bg).toBe(headerStyle.bg);
    expect(urlCopyStyle.padLeft).toBeCloseTo(headerStyle.padLeft, 1);
    expect(urlCopyStyle.padTop).toBeGreaterThanOrEqual(8);
    expect(urlCopyStyle.padBottom).toBeGreaterThanOrEqual(8);

    await page.goto("/connect?app=claude-code");
    const rememberCode = page.locator("#steps code.input").last();
    await expect(rememberCode).toBeVisible();
    const rememberStyle = await readStyle(rememberCode);
    expect(rememberStyle.radius).toBeGreaterThan(6);
    expect(rememberStyle.radius).toBeCloseTo(headerStyle.radius, 1);
    expect(rememberStyle.bg).toBe(headerStyle.bg);
    expect(rememberStyle.padLeft).toBeCloseTo(headerStyle.padLeft, 1);
    expect(rememberStyle.padTop).toBeGreaterThanOrEqual(8);
    expect(rememberStyle.padBottom).toBeGreaterThanOrEqual(8);
  }

  await signIn(page, DEMO);
  await page.goto("/connect?app=grok-bot");
  const select = page.locator('#steps select[name="list_id"]');
  await expect(select).toBeVisible();
  await expect(select).toHaveClass(/\bselect\b/);
  const selectPadRight = await select.evaluate((el) => parseFloat(getComputedStyle(el).paddingRight));
  expect(selectPadRight).toBeGreaterThanOrEqual(32);
});
