/**
 * The built extension (dist-test: pointed at the mock API) loaded into Chromium. Shop and article pages are served
 * from fixtures at their https addresses. The popup is opened as a page for the tab it reads (popup.html?tab=…, the
 * same page the right-click opens when Chrome can't open the popup itself).
 */
import { chromium, expect, test, type BrowserContext, type Page, type Route, type Worker } from "@playwright/test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { startMock, type Logged } from "./mock-api.ts";

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, "../dist-test");
const shots = join(here, "../../../docs/chrome-extension");
const PORT = Number(new URL(process.env.MOCK_ORIGIN || "http://127.0.0.1:47431").port);
const ID = "nenpipoicopnphdnbbkkcckjpoaiplmb";
const png = readFileSync(join(here, "../static/icons/128.png"));

const PRODUCT = `<!doctype html><html lang="en-US"><head><title>Arc lamp | Brightline</title>
<link rel="canonical" href="https://shop.example/p/arc-lamp?utm_source=newsletter">
<meta property="og:site_name" content="Brightline">
<script type="application/ld+json">${JSON.stringify({
  "@context": "https://schema.org",
  "@type": "Product",
  name: "Arc floor lamp, matte black",
  image: ["https://cdn.example/lamp-1.png", "https://cdn.example/lamp-2.png"],
  brand: { "@type": "Brand", name: "Brightline" },
  offers: { "@type": "Offer", price: "189.00", priceCurrency: "USD", availability: "https://schema.org/InStock" },
})}</script></head>
<body><h1>Arc floor lamp</h1><img src="https://cdn.example/lamp-3.png" width="400" height="400"><p><s>$229.00</s> <span>$189.00</span></p></body></html>`;

const MICRODATA = `<!doctype html><html lang="en-GB"><head><title>Kettle</title></head><body>
<div itemscope itemtype="https://schema.org/Product"><h1 itemprop="name">Steel kettle, 1.7L</h1>
<img itemprop="image" src="/img/kettle.png" width="300" height="300">
<div itemprop="offers" itemscope itemtype="https://schema.org/Offer"><meta itemprop="priceCurrency" content="GBP"><span itemprop="price" content="39.00">£39.00</span></div></div></body></html>`;

const ARTICLE = `<!doctype html><html lang="en"><head><title>Heat pumps in the cold | Energy guide</title><meta property="og:type" content="article"></head>
<body><h1>Heat pumps in the cold</h1><p id="quote">Modern cold-climate units keep a coefficient of performance above 2 at −15°C, though output drops.</p></body></html>`;

let context: BrowserContext;
let sw: Worker;
let mock: Awaited<ReturnType<typeof startMock>>;

test.beforeAll(async () => {
  mock = await startMock(PORT);
  context = await chromium.launchPersistentContext("", {
    channel: "chromium",
    args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`],
  });
  await context.route("https://shop.example/**", (r) => r.fulfill({ contentType: "text/html; charset=utf-8", body: PRODUCT }));
  await context.route("https://kettles.example/**", (r) =>
    r.request().url().endsWith(".png") ? r.fulfill({ contentType: "image/png", body: png }) : r.fulfill({ contentType: "text/html; charset=utf-8", body: MICRODATA }),
  );
  await context.route("https://energy.example/**", (r) => r.fulfill({ contentType: "text/html; charset=utf-8", body: ARTICLE }));
  await context.route("https://cdn.example/**", (r) => r.fulfill({ contentType: "image/png", body: png }));
  sw = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
});

test.afterAll(async () => {
  await context?.close();
  mock?.server.close();
});

test.beforeEach(async () => {
  mock.reset();
  await sw.evaluate(() => Promise.all([chrome.storage.local.clear(), chrome.storage.session.clear()]));
});

const signIn = (expiresIn = 3600_000) =>
  sw.evaluate((ms) => chrome.storage.local.set({ tokens: { access_token: "tok", refresh_token: "r", expires_at: Date.now() + ms } }), expiresIn);

async function tabFor(url: string): Promise<{ page: Page; tabId: number }> {
  const page = await context.newPage();
  await page.goto(url);
  const tabId = await sw.evaluate(async (u) => (await chrome.tabs.query({})).find((t) => t.url === u)?.id ?? -1, page.url());
  expect(tabId).toBeGreaterThan(0);
  return { page, tabId };
}

async function popup(tabId: number, scheme: "light" | "dark" = "light"): Promise<Page> {
  const p = await context.newPage();
  await p.setViewportSize({ width: 380, height: 640 });
  await p.emulateMedia({ colorScheme: scheme });
  await p.goto(`chrome-extension://${ID}/popup.html?tab=${tabId}`);
  return p;
}

const posted = (path: RegExp): Logged[] => mock.log.filter((l) => l.method === "POST" && path.test(l.path));

test("the loaded extension has the ID the server's redirect is registered for", async () => {
  expect(new URL(sw.url()).host).toBe(ID);
  expect(await sw.evaluate(() => chrome.identity.getRedirectURL())).toBe(`https://${ID}.chromiumapp.org/`);
});

test("signed out: one button, and nothing is read or sent", async () => {
  const { tabId } = await tabFor("https://shop.example/p/arc-lamp");
  for (const scheme of ["light", "dark"] as const) {
    const p = await popup(tabId, scheme);
    await expect(p.getByRole("button", { name: "Sign in" })).toBeVisible();
    await p.locator("body").screenshot({ path: join(shots, `signin-${scheme}.png`) });
    await p.close();
  }
  expect(mock.log).toEqual([]);
});

test("a product page on a shopping list: read, edited, added in one call, then undone", async () => {
  await signIn();
  const { tabId } = await tabFor("https://shop.example/p/arc-lamp?utm_source=x");
  const p = await popup(tabId);
  await expect(p.getByLabel("What you want")).toHaveValue("Arc floor lamp, matte black");
  await expect(p.getByText("From the page")).toBeVisible();
  await expect(p.getByLabel("Price")).toHaveValue("189.00");
  await expect(p.getByLabel("Currency")).toHaveValue("USD");
  await expect(p.getByLabel("Shop")).toHaveValue("Brightline");
  await expect(p.getByRole("button", { name: "Picture 1, the main one" })).toHaveAttribute("aria-pressed", "true");
  await expect(p.getByRole("button", { name: /^Picture 2, 2 of 2/ })).toHaveAttribute("aria-pressed", "true");
  await expect(p.getByRole("button", { name: "Picture 3" })).toHaveAttribute("aria-pressed", "false");
  await expect(p.getByText("2 chosen · 1 is the main one")).toBeVisible();
  await expect(p.getByLabel("Room")).toBeVisible();
  await expect(p.locator(".from .url")).toHaveText("shop.example/p/arc-lamp");
  await p.getByLabel("Room").selectOption("Office");
  await p.getByLabel("Notes").fill("Must fit beside the desk.");
  await p.locator("body").screenshot({ path: join(shots, "popup-product-light.png") });
  await p.emulateMedia({ colorScheme: "dark" });
  await p.locator("body").screenshot({ path: join(shots, "popup-product-dark.png") });
  await p.emulateMedia({ colorScheme: "light" });

  await p.getByLabel("Notes").press("Meta+Enter");
  await expect(p.getByRole("heading", { name: "Added to Home office refresh" })).toBeVisible();
  const [add] = posted(/\/v1\/lists\/lst_office\/items$/);
  expect(add!.auth).toBe("Bearer tok");
  expect(add!.body).toEqual({
    text: "Arc floor lamp, matte black",
    details: "Must fit beside the desk.",
    fields: { Room: "Office" },
    entry: {
      title: "Arc floor lamp, matte black",
      product_url: "https://shop.example/p/arc-lamp",
      retailer: "Brightline",
      image_url: "https://cdn.example/lamp-1.png",
      images: ["https://cdn.example/lamp-2.png"],
      price: "189.00",
      currency: "USD",
      price_source: "retailer_page",
      price_source_url: "https://shop.example/p/arc-lamp",
      price_checked_at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
    },
  });
  expect(posted(/\/entries$/)).toEqual([]);
  await expect(p.getByText("$189.00 · Brightline")).toBeVisible();
  await p.locator("body").screenshot({ path: join(shots, "popup-saved-light.png") });
  await p.emulateMedia({ colorScheme: "dark" });
  await p.locator("body").screenshot({ path: join(shots, "popup-saved-dark.png") });

  await p.getByRole("button", { name: "Undo" }).click();
  await expect(p.getByText("Removed from Home office refresh")).toBeVisible();
  expect(mock.log.some((l) => l.method === "DELETE" && l.path === "/v1/items/itm_1")).toBe(true);
  await expect(p.getByLabel("Notes")).toHaveValue("Must fit beside the desk.");
});

test("the same product again is named as already on the list, with a way to it", async () => {
  await signIn();
  const { tabId } = await tabFor("https://shop.example/p/arc-lamp");
  const p = await popup(tabId);
  await p.getByRole("button", { name: "Add to list" }).click();
  await expect(p.getByRole("heading", { name: "Added to Home office refresh" })).toBeVisible();
  const again = await popup(tabId);
  await again.getByLabel("Price").fill("175");
  await again.getByRole("button", { name: "Add to list" }).click();
  await expect(again.getByRole("alert")).toContainText("Already on Home office refresh");
  await expect(again.getByRole("button", { name: "View it" })).toBeVisible();
  expect((posted(/items$/)[1]!.body as { entry: { price_source: string } }).entry.price_source).toBe("user");
});

test("microdata, a British price, and the picture chosen by hand", async () => {
  await signIn();
  const { tabId } = await tabFor("https://kettles.example/p/kettle");
  const p = await popup(tabId);
  await expect(p.getByLabel("What you want")).toHaveValue("Steel kettle, 1.7L");
  await expect(p.getByLabel("Price")).toHaveValue("39.00");
  await expect(p.getByLabel("Currency")).toHaveValue("GBP");
  await p.getByRole("button", { name: "Clear" }).click();
  await expect(p.getByText("Tap to choose any")).toBeVisible();
  await p.getByRole("button", { name: "Add to list" }).click();
  await expect(p.getByRole("heading", { name: /^Added to/ })).toBeVisible();
  const entry = (posted(/items$/)[0]!.body as { entry: Record<string, unknown> }).entry;
  expect(entry.image_url).toBeUndefined();
  expect(entry.images).toBeUndefined();
  expect(entry.product_url).toBe("https://kettles.example/p/kettle");
});

test("pictures: tick and untick any; the first ticked is the main one", async () => {
  await signIn();
  const { tabId } = await tabFor("https://shop.example/p/arc-lamp");
  const p = await popup(tabId);
  await p.getByRole("button", { name: "Picture 3" }).click();
  await p.getByRole("button", { name: "Picture 1, the main one" }).click();
  await expect(p.getByText("2 chosen · 1 is the main one")).toBeVisible();
  await expect(p.getByRole("button", { name: "Picture 2, the main one" })).toBeVisible();
  await p.getByRole("button", { name: "Add to list" }).click();
  await expect(p.getByRole("heading", { name: "Added to Home office refresh" })).toBeVisible();
  const entry = (posted(/items$/)[0]!.body as { entry: Record<string, unknown> }).entry;
  expect([entry.image_url, entry.images]).toEqual(["https://cdn.example/lamp-2.png", ["https://cdn.example/lamp-3.png"]]);
});

test("a right-clicked picture comes first, with the product's own after it", async () => {
  await signIn();
  const { tabId } = await tabFor("https://shop.example/p/arc-lamp");
  await sw.evaluate((id) => chrome.storage.session.set({ pending: { what: "image", tabId: id, imageUrl: "https://cdn.example/lamp-3.png", at: Date.now() } }), tabId);
  const p = await popup(tabId);
  await expect(p.getByRole("button", { name: "Picture 1, the main one" }).locator("img")).toHaveAttribute("src", "https://cdn.example/lamp-3.png");
  await expect(p.getByText("3 chosen · 1 is the main one")).toBeVisible();
});

test("a selection on a research list: the person's question, the quote and its page in the details", async () => {
  await signIn();
  await sw.evaluate(() => chrome.storage.local.set({ recentLists: ["lst_heat"] }));
  const { page, tabId } = await tabFor("https://energy.example/guides/cold");
  await page.evaluate(() => {
    const r = document.createRange();
    r.selectNodeContents(document.getElementById("quote")!);
    getSelection()!.removeAllRanges();
    getSelection()!.addRange(r);
  });
  const p = await popup(tabId);
  await expect(p.getByRole("button", { name: /Heat pump or boiler\?/ })).toBeVisible();
  await expect(p.locator(".quote")).toContainText("coefficient of performance above 2");
  await expect(p.getByLabel("Question")).toHaveAttribute("placeholder", "Heat pumps in the cold | Energy guide");
  await p.getByRole("button", { name: "Add to list" }).click();
  await expect(p.getByRole("alert")).toHaveText("Write the question");
  await p.getByLabel("Question").fill("Do heat pumps work below −10°C?");
  await p.locator("body").screenshot({ path: join(shots, "popup-research-light.png") });
  await p.emulateMedia({ colorScheme: "dark" });
  await p.locator("body").screenshot({ path: join(shots, "popup-research-dark.png") });
  await p.getByLabel("Question").press("Enter");
  await expect(p.getByRole("heading", { name: "Added to Heat pump or boiler?" })).toBeVisible();
  expect(posted(/lst_heat\/items$/)[0]!.body).toEqual({
    text: "Do heat pumps work below −10°C?",
    details: "From energy.example/guides/cold: “Modern cold-climate units keep a coefficient of performance above 2 at −15°C, though output drops.”",
  });
});

test("switching lists: search, the form follows the kind, what was typed stays", async () => {
  await signIn();
  const { tabId } = await tabFor("https://energy.example/guides/cold");
  const p = await popup(tabId);
  await p.getByLabel("What you want").fill("A survey");
  await p.getByRole("button", { name: /Home office refresh/ }).click();
  await p.getByRole("searchbox", { name: "Search your lists" }).fill("week");
  await expect(p.getByRole("listitem")).toHaveCount(1);
  await p.getByRole("listitem").click();
  await expect(p.getByLabel("Task")).toHaveValue("A survey");
  await p.getByLabel("Due").fill("2026-12-12");
  await p.getByRole("button", { name: "Add to list" }).click();
  await expect(p.getByRole("heading", { name: "Added to Weekend jobs" })).toBeVisible();
  expect(posted(/lst_jobs\/items$/)[0]!.body).toEqual({ text: "A survey", details: "https://energy.example/guides/cold", due_at: "2026-12-12T23:59:59Z" });
  expect(await sw.evaluate(async () => (await chrome.storage.local.get("recentLists")).recentLists)).toEqual(["lst_jobs"]);
});

test("reopened while the sign-in window is open: it says to finish there, and carries on once signed in", async () => {
  await sw.evaluate(() => chrome.storage.session.set({ signin: { state: "pending", at: Date.now() } }));
  const { tabId } = await tabFor("https://shop.example/p/arc-lamp");
  const p = await popup(tabId);
  await expect(p.getByRole("heading", { name: "Finish signing in" })).toBeVisible();
  await expect(p.getByRole("button", { name: "Start again" })).toBeVisible();
  await p.locator("body").screenshot({ path: join(shots, "signin-waiting-light.png") });
  // The service worker stores the tokens when the window finishes; the popup moves on without a click.
  await signIn();
  await expect(p.getByLabel("What you want")).toHaveValue("Arc floor lamp, matte black");
});

test("a sign-in that failed while the popup was closed is explained when it opens", async () => {
  await sw.evaluate(() => chrome.storage.session.set({ signin: { state: "failed", error: "Sign-in was closed before it finished", at: Date.now() } }));
  const { tabId } = await tabFor("https://shop.example/p/arc-lamp");
  const p = await popup(tabId);
  await expect(p.getByRole("alert")).toHaveText("Sign-in was closed before it finished");
  await expect(p.getByRole("button", { name: "Sign in" })).toBeVisible();
  expect(await sw.evaluate(async () => (await chrome.storage.session.get("signin")).signin)).toBeUndefined();
});

test("an expired access token is refreshed once, then used", async () => {
  await signIn(-1000);
  const { tabId } = await tabFor("https://shop.example/p/arc-lamp");
  const p = await popup(tabId);
  await expect(p.getByLabel("What you want")).toHaveValue("Arc floor lamp, matte black");
  expect(posted(/\/oauth\/token$/).map((l) => (l.body as Record<string, string>).grant_type)).toEqual(["refresh_token"]);
  expect(mock.log.find((l) => l.path === "/v1/me/lists")!.auth).toBe("Bearer tok2");
  const saved = await sw.evaluate(async () => (await chrome.storage.local.get("tokens")).tokens);
  expect(saved).toMatchObject({ access_token: "tok2", refresh_token: "r2" });
});

test("a refused refresh signs out and says so", async () => {
  await sw.evaluate(() => chrome.storage.local.set({ tokens: { access_token: "gone", refresh_token: "bad", expires_at: 0 } }));
  const { tabId } = await tabFor("https://shop.example/p/arc-lamp");
  const p = await popup(tabId);
  await expect(p.getByRole("button", { name: "Sign in" })).toBeVisible();
  expect(await sw.evaluate(async () => (await chrome.storage.local.get("tokens")).tokens)).toBeUndefined();
});

test("broken pictures are hidden, stay hidden after Show more, and are dropped on save", async () => {
  await signIn();
  const extraImgs = Array.from({ length: 9 }, (_, i) => `<img src="https://cdn.example/extra-${i + 3}.png" width="400" height="400">`).join("");
  const html = `<!doctype html><html lang="en-US"><head><title>Broken photo test</title>
<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Product",
    name: "Desk tray",
    image: ["https://cdn.example/broken-1.png", "https://cdn.example/good-2.png"],
    offers: { "@type": "Offer", price: "45.00", priceCurrency: "USD" },
  })}</script></head><body><h1>Desk tray</h1>${extraImgs}</body></html>`;
  const pageRoute = (r: Route) => r.fulfill({ contentType: "text/html; charset=utf-8", body: html });
  const brokenImgRoute = (r: Route) => r.fulfill({ status: 404 });
  await context.route("https://shop.example/p/broken-photo", pageRoute);
  await context.route("https://cdn.example/broken-1.png", brokenImgRoute);
  try {
    const { tabId } = await tabFor("https://shop.example/p/broken-photo");
    const p = await popup(tabId);
    await expect(p.locator('button.img[data-url="https://cdn.example/broken-1.png"]')).toBeHidden();
    await expect(p.getByText("1 chosen · 1 is the main one")).toBeVisible();
    await expect(p.getByRole("button", { name: "Picture 2, the main one" })).toBeVisible();
    await p.getByRole("button", { name: "Show 1 more" }).click();
    await expect(p.locator('button.img[data-url="https://cdn.example/broken-1.png"]')).toBeHidden();
    await p.getByRole("button", { name: "Add to list" }).click();
    await expect(p.getByRole("heading", { name: "Added to Home office refresh" })).toBeVisible();
    const entry = (posted(/items$/)[0]!.body as { entry: Record<string, unknown> }).entry;
    expect(entry.image_url).toBe("https://cdn.example/good-2.png");
    expect(entry.images).toBeUndefined();
  } finally {
    await context.unroute("https://cdn.example/broken-1.png", brokenImgRoute);
    await context.unroute("https://shop.example/p/broken-photo", pageRoute);
  }
});
