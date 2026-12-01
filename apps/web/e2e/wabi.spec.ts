import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { createList, DEMO, freshEmail, resetMock, signIn } from "./helpers";

test.beforeAll(resetMock);

test("homepage promotes Wabi in hero pill & Sharing, and lists it right after Instinct in Works with", async ({ page }) => {
  await page.goto("/");
  const pill = page.getByRole("link", { name: /New: Wabi supports custom MCP/ });
  await expect(pill).toBeVisible();
  await expect(pill).toHaveAttribute("href", "/connect?app=wabi");
  expect((await pill.boundingBox())!.height).toBeGreaterThanOrEqual(44);

  const brandLinks = page.getByRole("navigation", { name: "Works with" }).locator(".marquee-list:not([aria-hidden]) a");
  await expect(brandLinks.first()).toHaveAttribute("href", "/connect?app=chatgpt");
  const ids = await brandLinks.evaluateAll((els) => els.map((e) => new URL((e as HTMLAnchorElement).href).searchParams.get("app")));
  expect(ids.indexOf("instinct")).toBeGreaterThan(-1);
  expect(ids.indexOf("wabi")).toBe(ids.indexOf("instinct") + 1);

  const sharing = page.locator("section[aria-labelledby=share-h]");
  await expect(sharing).toContainText("Wabi");
  await expect(sharing).toContainText("With a key · active 2 min. ago");
});

test("/agents redirects to /connect with Wabi right after Instinct, and picking Wabi shows Custom MCP steps and inline key creation", async ({ page }) => {
  await page.goto("/agents");
  await expect(page).toHaveURL(/\/connect$/);

  const picker = page.getByRole("navigation", { name: "Pick your app" });
  const ids = await picker.getByRole("link").evaluateAll((els) => els.map((e) => new URL((e as HTMLAnchorElement).href).searchParams.get("app")));
  expect(ids.indexOf("instinct")).toBeGreaterThan(-1);
  expect(ids.indexOf("wabi")).toBe(ids.indexOf("instinct") + 1);

  const steps = page.locator("#steps");
  await expect(steps.getByRole("heading", { level: 2, name: "Claude", exact: true })).toBeVisible();
  await picker.getByRole("link", { name: "Wabi" }).click();
  await expect(steps.getByRole("heading", { level: 2, name: "Wabi", exact: true })).toBeVisible();
  await expect(steps.locator("ol > li")).toHaveCount(3);
  await expect(steps).toContainText("Checked 30 Nov 2026");
  await expect(steps).toContainText("Links checked 30 Nov 2026");
  await expect(steps).toContainText("Profile › Connectors › Custom MCP");
  await expect(steps.locator("code.input").first()).toContainText("/mcp");
  await expect(steps.getByRole("link", { name: "Sign in to create a Wabi key" })).toHaveAttribute(
    "href",
    `/login?next=${encodeURIComponent("/connect?app=wabi")}`,
  );

  // Signed in: can create a Wabi key inline right inside Step 3.
  await signIn(page, DEMO);
  await page.goto("/connect?app=wabi&list=lst_research");
  await expect(steps.locator('select[name="list_id"]')).toHaveValue("lst_research");
  await steps.getByRole("button", { name: "Create a Wabi key" }).click();
  await expect(steps.getByLabel("Wabi key", { exact: true })).toContainText("wk_");
  await expect(steps.getByRole("button", { name: "Copy Wabi key" })).toBeVisible();
});

test("ShareWithAgent puts Wabi after Instinct under Other and shows Server URL, Wabi key, and paste instructions when chosen", async ({ page }) => {
  await signIn(page, freshEmail("share-wabi"));
  await createList(page, { format: "Shopping", title: "Wabi list" });
  await page.locator(".list-titlebar").getByRole("toolbar", { name: "List" }).getByRole("button", { name: "Share" }).click();
  await page.getByText("Share with an agent").click();

  await page.locator("details.choice-other > summary", { hasText: "Other" }).click();
  const radioValues = await page.locator('input[type="radio"][name="agent_name"]').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
  expect(radioValues.indexOf("Instinct")).toBeGreaterThan(-1);
  expect(radioValues.indexOf("Wabi")).toBe(radioValues.indexOf("Instinct") + 1);

  const wabiRadio = page.getByRole("radio", { name: "Wabi" });
  await expect(wabiRadio).not.toBeChecked();
  await page.locator("label", { hasText: /^Wabi$/ }).click();
  await expect(wabiRadio).toBeChecked();
  const submit = page.getByRole("button", { name: "Create key and copy it" });
  await expect(submit).toBeVisible();
  await submit.click();

  await expect(page.getByRole("textbox", { name: "Server URL" })).toHaveValue(/\/mcp/);
  await expect(page.getByLabel(/Key for Wabi/)).toHaveValue(/^wk_/);
  await expect(page.getByRole("status")).toContainText(/Paste it into Wabi\s›\sProfile\s›\sConnectors\s›\sCustom MCP\./);
});

test("/connect/key?app=Wabi done state shows both Server URL and Wabi key", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/connect/key?app=Wabi&list=lst_tasks");
  await page.getByRole("button", { name: "Create key" }).click();
  await expect(page.getByRole("textbox", { name: "Server URL" })).toHaveValue(/\/mcp/);
  await expect(page.getByLabel(/Key for Wabi/)).toHaveValue(/^wk_/);
  await expect(page.getByRole("status")).toContainText(/Paste it into Wabi\s›\sProfile\s›\sConnectors\s›\sCustom MCP\./);
});

test("Wabi hero pill and /connect defaults have no accessibility violations in light and dark modes", async ({ page }) => {
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    for (const path of ["/", "/connect", "/connect?app=wabi"]) {
      await page.goto(path);
      const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      expect(
        result.violations.map((v) => `${v.id}: ${v.help} (${v.nodes[0]?.target.join(" ")})`),
        `${scheme} ${path}`,
      ).toEqual([]);
    }
  }
});
