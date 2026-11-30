import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { createList, DEMO, freshEmail, resetMock, signIn } from "./helpers";

test.beforeAll(resetMock);

test("homepage promotes Wabi: hero announcement pill, first in Works with, and featured in Sharing", async ({ page }) => {
  await page.goto("/");
  const pill = page.getByRole("link", { name: /New: Wabi supports custom MCP/ });
  await expect(pill).toBeVisible();
  await expect(pill).toHaveAttribute("href", "/connect?app=wabi");
  expect((await pill.boundingBox())!.height).toBeGreaterThanOrEqual(44);

  const firstBrand = page.getByRole("navigation", { name: "Works with" }).locator(".marquee-list:not([aria-hidden]) a").first();
  await expect(firstBrand).toHaveAttribute("href", "/connect?app=wabi");
  await expect(firstBrand).toHaveAttribute("aria-label", "Connect Wabi");

  const sharing = page.locator("section[aria-labelledby=share-h]");
  await expect(sharing).toContainText("Wabi");
  await expect(sharing).toContainText("With a key · active 2 min. ago");
});

test("/agents redirects to /connect with Wabi selected, showing Custom MCP steps and inline key creation", async ({ page }) => {
  await page.goto("/agents");
  await expect(page).toHaveURL(/\/connect$/);

  const steps = page.locator("#steps");
  await expect(steps.getByRole("heading", { level: 2, name: "Wabi", exact: true })).toBeVisible();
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

test("ShareWithAgent defaults to Wabi and shows Server URL, Wabi key, and paste instructions", async ({ page }) => {
  await signIn(page, freshEmail("share-wabi"));
  await createList(page, { format: "Shopping", title: "Wabi list" });
  await page.locator(".list-titlebar").getByRole("toolbar", { name: "List" }).getByRole("button", { name: "Share" }).click();
  await page.getByText("Share with an agent").click();

  await expect(page.getByRole("radio", { name: "Wabi" })).toBeChecked();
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

test("Wabi hero pill and /connect default have no accessibility violations in light and dark modes", async ({ page }) => {
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    for (const path of ["/", "/connect"]) {
      await page.goto(path);
      const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      expect(
        result.violations.map((v) => `${v.id}: ${v.help} (${v.nodes[0]?.target.join(" ")})`),
        `${scheme} ${path}`,
      ).toEqual([]);
    }
  }
});
