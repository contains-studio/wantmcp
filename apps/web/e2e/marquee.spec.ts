import { expect, test, type Page } from "@playwright/test";
import { DEMO, resetMock, signIn } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

/**
 * The "Works with" row on the home page. Whatever the device and its motion setting, every app in
 * the row must be reachable by waiting: it is one line that drifts, on every device, with or
 * without reduced motion.
 */
const row = (page: Page) => page.getByRole("navigation", { name: "Works with" });

test("every carousel logo and standalone mark paints 20px of artwork in light and dark @phone", async ({ page }) => {
  await signIn(page, DEMO);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await page.goto("/about");
    const logoList = row(page).locator(".marquee-list").first();
    // A 20px mascot can hide undersized lettering when both are baked into the same SVG.
    const labelFont = await logoList.getByText("ChatGPT", { exact: true }).evaluate((el) => getComputedStyle(el).font);
    await expect(logoList.getByText("OpenClaw", { exact: true })).toHaveCSS("font", labelFont);
    const brands = await logoList.evaluate(async (list) => {
      const sheet = document.createElement("div");
      sheet.id = "logo-pixel-check";
      sheet.style.cssText = "display:grid;width:280px;grid-template-columns:1fr 1fr";
      const names = [];
      for (const art of list.querySelectorAll<HTMLElement>(".brand-art")) {
        const slot = document.createElement("div");
        slot.style.cssText = "height:32px;display:flex;align-items:center;justify-content:center";
        slot.style.fontSize = getComputedStyle(art).fontSize;
        const name = art.closest("a")!.getAttribute("aria-label")!.replace(/^Connect /, "");
        const markSlot = slot.cloneNode(false) as HTMLElement;
        const response = await fetch(`/connect/key?${new URLSearchParams({ app: name })}`);
        const doc = new DOMParser().parseFromString(await response.text(), "text/html");
        const mark = doc.querySelector(".ck-mark .brand-art");
        if (!mark) throw new Error(`Missing standalone mark for ${name}`);
        markSlot.append(document.importNode(mark, true));
        slot.append(art.cloneNode(true));
        sheet.append(slot, markSlot);
        names.push(name + " logo", name + " mark");
      }
      document.body.append(sheet);
      return names;
    });
    expect(brands.length).toBeGreaterThan(0);
    // Isolate the actual images on transparency so transparent SVG margins do not count as ink.
    await page.addStyleTag({ content: "html,body{background:transparent!important}body>:not(#logo-pixel-check){display:none!important}" });
    const sheet = page.locator("#logo-pixel-check");
    await sheet.locator("img").evaluateAll((images) => Promise.all(images.map((im) => (im as HTMLImageElement).decode())));
    const png = await sheet.screenshot({ omitBackground: true, scale: "device" });
    const heights = await page.evaluate(async (base64) => {
      const img = new Image();
      img.src = `data:image/png;base64,${base64}`;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      const density = img.width / 280;
      const width = img.width / 2;
      const rowHeight = Math.round(32 * density);
      return Array.from({ length: (img.height / rowHeight) * 2 }, (_, slot) => {
        const pixels = ctx.getImageData((slot % 2) * width, Math.floor(slot / 2) * rowHeight, width, rowHeight).data;
        const painted = Array.from({ length: rowHeight }, (_, y) =>
          pixels.subarray(y * width * 4, (y + 1) * width * 4).some((v, i) => i % 4 === 3 && v >= 64));
        return (painted.lastIndexOf(true) - painted.indexOf(true) + 1) / density;
      });
    }, png.toString("base64"));
    expect(heights).toHaveLength(brands.length);
    heights.forEach((height, i) => expect(Math.abs(height - 20), `${brands[i]} in ${colorScheme}`).toBeLessThanOrEqual(1));
  }
});

async function measure(page: Page) {
  return row(page).evaluate((nav) => {
    const track = nav.querySelector(".marquee-track")!;
    const box = nav.getBoundingClientRect();
    const items = [...nav.querySelectorAll(".marquee-list:not([aria-hidden]) li")];
    const shown = items.filter((li) => {
      const r = li.getBoundingClientRect();
      return r.width > 0 && r.left >= box.left - 1 && r.right <= box.right + 1;
    });
    return {
      total: items.length,
      shown: shown.length,
      trackLeft: track.getBoundingClientRect().left,
      canScroll: nav.scrollWidth - nav.clientWidth,
      overflowX: getComputedStyle(nav).overflowX,
      height: box.height,
    };
  });
}

test("phone: the row drifts, and a touch on it does not stop it @phone", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a touch screen only");
  await page.goto("/");
  const before = await measure(page);
  await page.waitForTimeout(1500);
  const after = await measure(page);
  expect(after.trackLeft).toBeLessThan(before.trackLeft - 10);

  // A touch on the row. On a phone "hover" and focus stick to the logo that was tapped, so a pause
  // on either would freeze the row until the person tapped somewhere else. The row is moving and nearly all of it is
  // links, so touch a point of it and keep the tap from following whichever link is under it.
  await page.evaluate(() => document.addEventListener("click", (e) => e.preventDefault(), true));
  const box = (await row(page).boundingBox())!;
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  const tapped = await measure(page);
  await page.waitForTimeout(1500);
  expect((await measure(page)).trackLeft).not.toBe(tapped.trackLeft);
});

test("with a keyboard: the row pauses while focus is in it", async ({ page, isMobile }) => {
  test.skip(isMobile, "a keyboard only");
  await page.goto("/");
  const first = row(page).getByRole("link").first();
  for (let i = 0; i < 40 && !(await first.evaluate((a) => a === document.activeElement)); i++) await page.keyboard.press("Tab");
  await expect(first).toBeFocused();
  const held = await measure(page);
  await page.waitForTimeout(800);
  expect((await measure(page)).trackLeft).toBe(held.trackLeft);
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("phone: the row still drifts, on one line @phone", async ({ page, isMobile }) => {
    test.skip(!isMobile, "a touch screen only");
    await page.goto("/");
    const start = await measure(page);
    await page.waitForTimeout(1500);
    const later = await measure(page);
    // One line on a phone cannot show every app, so it keeps moving: the owner's decision.
    expect(later.trackLeft).toBeLessThan(start.trackLeft - 10);
    expect(start.height).toBeLessThan(80);
    // The page itself never scrolls sideways.
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

  test("with a mouse: still one row, still drifting", async ({ page, isMobile }) => {
    test.skip(isMobile, "a mouse only");
    await page.setViewportSize({ width: 700, height: 800 });
    await page.goto("/");
    const start = await measure(page);
    // One row: every item of the visible copy sits on one centre line, and the strip is one line tall.
    const mids = await row(page).locator(".marquee-list:not([aria-hidden]) li").evaluateAll((lis) => lis.map((li) => { const r = li.getBoundingClientRect(); return (r.top + r.bottom) / 2; }));
    expect(Math.max(...mids) - Math.min(...mids)).toBeLessThan(6);
    expect(start.height).toBeLessThan(80);
    await page.waitForTimeout(1500);
    expect((await measure(page)).trackLeft).toBeLessThan(start.trackLeft - 10);
  });
});

test("the row starts with ChatGPT, puts Wabi after Instinct, and ends with Codex", async ({ page }) => {
  await page.goto("/");
  const names = await row(page)
    .locator(".marquee-list:not([aria-hidden]) a")
    .evaluateAll((links) => links.map((a) => (a.getAttribute("aria-label")?.replace(/^Connect /, "") ?? a.textContent!).trim()));
  expect(names[0]).toBe("ChatGPT");
  expect(names).not.toContain("Cursor");
  expect(names.indexOf("Instinct")).toBeGreaterThan(-1);
  expect(names.indexOf("Wabi")).toBe(names.indexOf("Instinct") + 1);
  expect(names.at(-2)).toBe("Codex");
  expect(names.at(-1)).toBe("Other apps");
});

test("home logos sit vertically centered between top and bottom lines @phone", async ({ page }) => {
  for (const [width, height] of [[1280, 900], [390, 844]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const geom = await row(page).evaluate((nav) => {
      const s = getComputedStyle(nav);
      const r = nav.getBoundingClientRect();
      const bt = parseFloat(s.borderTopWidth);
      const bb = parseFloat(s.borderBottomWidth);
      const innerMid = (r.top + bt + (r.bottom - bb)) / 2;
      const list = nav.querySelector(".marquee-list:not([aria-hidden])")!;
      const tiles = [...list.querySelectorAll<HTMLElement>(".brand-tile")].map((el) => {
        const b = el.getBoundingClientRect();
        return Math.abs((b.top + b.bottom) / 2 - innerMid);
      });
      const arts = [...list.querySelectorAll<HTMLElement>(".brand-art")].map((el) => {
        const b = el.getBoundingClientRect();
        return Math.abs((b.top + b.bottom) / 2 - innerMid);
      });
      return { bt, bb, maxTileDelta: Math.max(...tiles), maxArtDelta: Math.max(...arts) };
    });
    expect(geom.bt, `${width}px border-top`).toBe(1);
    expect(geom.bb, `${width}px border-bottom`).toBe(1);
    expect(geom.maxTileDelta, `${width}px tile centering`).toBeLessThanOrEqual(1);
    expect(geom.maxArtDelta, `${width}px logo art centering`).toBeLessThanOrEqual(1);
  }
});
