import { expect, test, type Locator } from "@playwright/test";
import { freshEmail, resetMock, signIn } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

async function expectAlignedInk(brand: Locator) {
  // The SVG and the type both include padding. Compare painted rows, not their element boxes.
  const png = await brand.screenshot({ scale: "css", animations: "disabled" });
  const [mark, name] = await brand.evaluate(async (el, base64) => {
    const bytes = Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const split = el.querySelector(".mark-trigger")!.getBoundingClientRect().width;
    const bounds = [{ top: height, bottom: -1 }, { top: height, bottom: -1 }];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = 4 * (width * y + x);
        if (Math.abs(data[i]! - data[0]!) < 32 && Math.abs(data[i + 1]! - data[1]!) < 32) continue;
        const box = bounds[x < split ? 0 : 1]!;
        box.top = Math.min(box.top, y);
        box.bottom = y;
      }
    }
    return bounds;
  }, png.toString("base64"));
  expect(mark!.bottom - mark!.top).toBeGreaterThan(22);
  expect(Math.abs(mark!.top - name!.top)).toBeLessThanOrEqual(1);
  expect(Math.abs(mark!.bottom - name!.bottom)).toBeLessThanOrEqual(1);
}

test("the ink of ShareList lines up with the handshake and fits beside the links @phone", async ({ page, context, isMobile, baseURL }) => {
  const brand = page.locator(".header-brand");
  await page.goto("/icon");
  await page.evaluate(() => document.fonts.ready);
  await expectAlignedInk(brand);
  // In a dark palette the three strokes at the top must remain visible.
  await context.addCookies([
    { name: "wm_palette", value: "cobalt", url: baseURL! },
    { name: "wm_theme", value: "dark", url: baseURL! },
  ]);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-account-theme", "cobalt");
  await page.evaluate(() => document.fonts.ready);
  await expectAlignedInk(brand);
  if (isMobile) {
    await signIn(page, freshEmail("header"));
    for (const width of [390, 340, 320]) {
      await page.setViewportSize({ width, height: 844 });
      const text = brand.getByText("ShareList", { exact: true });
      await expect(text).toBeVisible();
      const box = (await text.boundingBox())!;
      const logo = (await brand.locator(".brand-mark").boundingBox())!;
      expect(box.x - (logo.x + logo.width)).toBeCloseTo(7, 0);
      const nav = (await page.getByRole("navigation", { name: "Main" }).boundingBox())!;
      expect(box.x + box.width).toBeLessThan(nav.x);
      expect(nav.x + nav.width).toBeLessThanOrEqual(width);
      await expect(brand.locator(".mark-trigger")).toHaveCSS("width", "44px");
    }
  }
});

/** The site header is one row: the mark, the name and the links share one centre line. */
test("header: the logo and the links sit on the same line @phone", async ({ page }) => {
  for (const path of ["/", "/connect", "/l/lst_desk2026"]) {
    await page.goto(path);
    const mids = await page.locator("header").first().evaluate((header) => {
      const mid = (r: DOMRect) => (r.top + r.bottom) / 2;
      const glyphs = (el: Element) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return mid(range.getBoundingClientRect());
      };
      const home = header.querySelector("a[aria-label^='ShareList']")!;
      return {
        bar: mid(header.querySelector(".wrap")!.getBoundingClientRect()),
        mark: mid(header.querySelector(".mark-trigger svg")!.getBoundingClientRect()),
        name: glyphs(home.querySelector("span")!),
        links: [...header.querySelectorAll("nav a")].map(glyphs),
      };
    });
    expect(mids.links.length, path).toBeGreaterThan(0);
    for (const y of [mids.mark, mids.name, ...mids.links]) expect(Math.abs(y - mids.bar), path).toBeLessThanOrEqual(1);
  }
});

test("home, signed out: the hero offers list creation and examples, and the words to give an agent copy on a tap @phone", async ({ page, context, browserName }) => {
  if (browserName === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  const hero = page.locator("section", { has: page.getByRole("heading", { level: 1 }) }).first();
  await expect(hero.getByRole("link", { name: "Start a list" })).toBeVisible();
  await expect(hero.getByRole("link", { name: "Examples" })).toHaveAttribute("href", "/for");
  await expect(hero.getByRole("link")).toHaveCount(2);
  await expect(page.getByRole("main").getByRole("link", { name: "Connect an agent" })).toHaveCount(0);

  // The other way in, in the owner's words, right under the button.
  const words = "set up sharelist.app for keeping track of the things I want";
  await expect(hero.getByText("Tell your agent", { exact: true })).toBeVisible();
  const copy = hero.getByRole("button", { name: new RegExp(words) });
  await expect(copy).toBeVisible();
  await copy.click();
  await expect(hero.getByText("Copied. Now share with your agent.")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(words);
});
