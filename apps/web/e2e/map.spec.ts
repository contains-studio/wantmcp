import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { freshEmail, resetMock, signIn } from "./helpers";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const STUB_STYLE = JSON.stringify({
  version: 8,
  name: "Stub",
  sources: {},
  layers: [],
});

function isOpenFreeMapUrl(raw: string): boolean {
  try {
    return new URL(raw).hostname === "tiles.openfreemap.org";
  } catch {
    return false;
  }
}

test.beforeEach(resetMock);

test("/themes?layout=map and /themes/map preview the Map layout without external map tile requests", async ({ page }) => {
  const tileRequests: string[] = [];
  const errors: string[] = [];
  page.on("request", (req) => {
    if (isOpenFreeMapUrl(req.url())) tileRequests.push(req.url());
  });
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto("/themes?layout=map");
  await expect(page.locator('[data-list-theme="map"]').first()).toBeVisible();
  await expect(page.locator("svg.map-svg-bg").first()).toBeVisible();

  await page.goto("/themes/map?format=tasks");
  await expect(page.locator(".themed.tpl-map")).toBeVisible();
  await expect(page.locator(".map-layout-split")).toContainText("Cedar & Steam Coffee");
  await expect(page.locator(".map-layout-split")).toContainText("Not on the map yet");
  await expect(page.locator("svg.map-svg-bg")).toBeVisible();

  expect(tileRequests).toEqual([]);
  expect(errors).toEqual([]);
});

test("map list end-to-end: empty invitation, Photon search, unmapped attach, place card, details, been there", async ({ page }) => {
  await page.route("https://tiles.openfreemap.org/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: STUB_STYLE }),
  );

  const tileRequests: string[] = [];
  page.on("request", (req) => {
    if (isOpenFreeMapUrl(req.url())) tileRequests.push(req.url());
  });

  await signIn(page, freshEmail("map-flow"));
  await page.goto("/app/new?format=tasks&look=map");
  const form = page.locator("main form", { has: page.locator('input[name="title"]') });
  await form.locator('input[name="title"]').fill("Kyoto & Tokyo spots");
  await form.getByRole("button", { name: /^Create .* list$/ }).click();
  await expect(page).toHaveURL(/\/l\/[^/?]+/);
  const listId = page.url().split("/l/")[1].split("?")[0];

  // Empty invitation stays visible without requesting external map tiles
  await expect(page.getByRole("heading", { name: "Where do you want to go?" })).toBeVisible();
  await expect(page.locator(".list-hero")).toContainText("Places");
  await expect(page.locator(".list-hero")).toContainText("No places yet");
  expect(tileRequests).toEqual([]);

  // Signed-out /app/places/search stays blocked; signed-in query returns mock matches cleanly
  const unauthSearch = await page.request.get("/app/places/search?q=Ueno", { headers: { cookie: "" } });
  expect(unauthSearch.status()).toBe(401);

  // Add mapped place via "Find a place" and Photon privacy disclosure
  await page.getByRole("button", { name: "Find a place" }).click();
  await expect(page.locator(".map-finder-privacy")).toContainText("OpenStreetMap (Photon)");
  await page.getByPlaceholder(/Search restaurant/).fill("Ueno Park");
  const hit = page.locator(".map-finder-hit", { hasText: "Ueno Park" });
  await expect(hit).toContainText("Tokyo, Japan");
  await hit.click();

  await expect(page.locator(".list-hero")).toContainText("1 to go");
  await expect(page.locator(".map-attribution")).toContainText("OpenFreeMap");
  await expect(page.locator(".map-attribution")).toContainText("sees only the map area on screen");

  // Auto-selected Place Card shows address, Directions link, and #itm_... Details drawer link
  const card = page.locator(".map-place-card");
  await expect(card).toContainText("Ueno Park");
  await expect(card).toContainText("Uenokoen, Taito City, Tokyo, Japan");
  await expect(card.getByRole("link", { name: "Directions" })).toHaveAttribute(
    "href",
    "https://www.openstreetmap.org/directions?to=35.7141,139.7745",
  );
  await card.getByRole("link", { name: "Details" }).click();
  await expect(page.locator(".ix-panel .item-section:target")).toContainText("Ueno Park");
  await page.keyboard.press("Escape");
  await expect(page.locator(".ix-panel .item-section:target")).toHaveCount(0);

  // Add an unmapped place without coordinates -> appears in "Not on the map yet" -> attach coordinates with Find
  await page.getByRole("button", { name: "Find a place" }).click();
  await page.getByPlaceholder(/Search restaurant/).fill("Tsukiji");
  await page.getByRole("button", { name: "Add “Tsukiji” without a place" }).click();
  await expect(page.getByRole("heading", { name: "Not on the map yet · 1" })).toBeVisible();

  await page.locator(".map-row.is-unmapped").getByRole("button", { name: "Find" }).click();
  const tsukijiHit = page.locator(".map-finder-hit", { hasText: "Tsukiji Outer Market" });
  await expect(tsukijiHit).toBeVisible();
  await tsukijiHit.click();
  await expect(page.getByRole("heading", { name: /Not on the map yet/ })).toHaveCount(0);

  // Mark one place "Been there" -> moves into collapsible "Been there" group & updates counts
  await page.getByRole("checkbox", { name: "Mark “Ueno Park” been there" }).click();
  await expect(page.locator(".list-hero")).toContainText("1 to go");
  await expect(page.locator(".list-hero")).toContainText("1 been there");
  await expect(page.locator(".map-been-summary")).toContainText("Been there · 1");
  await page.locator(".map-been-summary").click();
  await expect(page.locator(".map-been-group")).toContainText("Ueno Park");

  expect(listId).toBeTruthy();
});

test("no-JS map list supports adding a place and ticking it off", async ({ page, browser }) => {
  await signIn(page, freshEmail("map-nojs"));
  await page.goto("/app/new?format=tasks&look=map");
  const form = page.locator("main form", { has: page.locator('input[name="title"]') });
  await form.locator('input[name="title"]').fill("No-JS Map");
  await form.getByRole("button", { name: /^Create .* list$/ }).click();
  await expect(page).toHaveURL(/\/l\/[^/?]+/);
  const listId = page.url().split("/l/")[1].split("?")[0];

  const storageState = await page.context().storageState();
  const noJsCtx = await browser.newContext({ javaScriptEnabled: false, storageState });
  const noJsPage = await noJsCtx.newPage();
  await noJsPage.goto(`/l/${listId}`);

  await noJsPage.locator('.map-noscript-form input[name="text"]').fill("Riverfront Walk");
  await noJsPage.locator('.map-noscript-form input[name="place_address"]').fill("900 SW Naito Pkwy, Portland, OR");
  await noJsPage.locator('.map-noscript-form button[type="submit"]').click();

  await expect(noJsPage.locator(".list-hero")).toContainText("1 to go");
  await expect(noJsPage.locator(".ix-panel .item-section:target")).toContainText("Riverfront Walk");
  await noJsPage.locator(".ix-panel .item-section:target .ix-close").click();
  await noJsPage.locator(".map-list").getByRole("checkbox", { name: "Mark “Riverfront Walk” been there" }).click();
  await expect(noJsPage.locator(".list-hero")).toContainText("1 been there");
  await noJsCtx.close();
});

test("map layout passes axe WCAG 2.2 AA in light and dark modes with 44px mobile touch targets @phone", async ({ page }) => {
  await page.route("https://tiles.openfreemap.org/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: STUB_STYLE }),
  );

  await signIn(page, freshEmail("map-axe"));
  await page.goto("/app/new?format=tasks&look=map");
  const form = page.locator("main form", { has: page.locator('input[name="title"]') });
  await form.locator('input[name="title"]').fill("Accessible map");
  await form.getByRole("button", { name: /^Create .* list$/ }).click();
  await expect(page).toHaveURL(/\/l\/[^/?]+/);
  const listId = page.url().split("/l/")[1].split("?")[0];

  await page.getByRole("button", { name: "Find a place" }).click();
  await page.getByPlaceholder(/Search restaurant/).fill("Cedar & Steam");
  await page.locator(".map-finder-hit", { hasText: "Cedar & Steam Coffee" }).click();
  await page.getByRole("button", { name: "Find a place" }).click();
  await page.getByPlaceholder(/Search restaurant/).fill("Station locker");
  await page.getByRole("button", { name: "Add “Station locker” without a place" }).click();

  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto(`/l/${listId}`);
    await expect(page.locator(".map-layout-split")).toBeVisible();
    const result = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    const summary = result.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help}`);
    expect(summary, `map layout (${scheme})\n${summary.join("\n")}`).toEqual([]);
  }

  const vp = page.viewportSize();
  if (vp && vp.width < 640) {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
    expect(overflow, "expected zero horizontal overflow on map layout mobile").toBe(true);
    for (const sel of [".check-toggle", ".map-row-main", ".map-row-find", ".map-coin", ".map-ctrl-btn"]) {
      const box = await page.locator(sel).first().boundingBox();
      if (!box) continue;
      expect(Math.round(box.height), `${sel} height`).toBeGreaterThanOrEqual(44);
      expect(Math.round(box.width), `${sel} width`).toBeGreaterThanOrEqual(44);
    }
  }
});
