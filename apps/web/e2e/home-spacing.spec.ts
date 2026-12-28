import { expect, test } from "@playwright/test";
import { resetMock } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

/**
 * The home page's one distance between sections (owner, 28 Nov 2026: "Work on the spacing between sections we don't
 * need so much space"). Measured as a person sees it: from the last visible thing of one section (a tile, a picture, a
 * line of words: not a link's padded box or a row's empty padding) to the first of the next. Before, a phone had gaps
 * from 66px to 161px. Of two sizes shown, the owner chose the tighter: 48px on a phone, 72px from 640px.
 */
type Gap = { from: string; to: string; gap: number };

/** The gaps between the page's blocks, in CSS px. Runs in the page. */
function measure(): Gap[] {
  const main = document.querySelector("main") ?? document.body;
  const blocks = [...main.querySelectorAll<HTMLElement>("section, nav.marquee")].filter((e) => !e.parentElement!.closest("section") && e.getBoundingClientRect().height > 0);
  const shown = (e: Element) => { const c = getComputedStyle(e); return c.display !== "none" && c.visibility !== "hidden" && Number(c.opacity) > 0; };
  // Only the part a person can see: cropped by every ancestor that crops (a tile, a scrolling row, a picture's frame).
  const crop = (el: Element, t: number, b: number): [number, number] => {
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const c = getComputedStyle(a);
      if (c.overflowY !== "visible" || c.overflowX !== "visible" || c.contain.includes("paint")) { const q = a.getBoundingClientRect(); t = Math.max(t, q.top); b = Math.min(b, q.bottom); }
    }
    return [t, b];
  };
  const ink = (root: HTMLElement) => {
    let top = Infinity, bottom = -Infinity;
    const take = (el: Element, t0: number, b0: number) => { const [t, b] = crop(el, t0, b0); if (b - t >= 1) { top = Math.min(top, t); bottom = Math.max(bottom, b); } };
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.nodeType === 1 ? (n as Element) : n.parentElement;
      if (!el || el.closest(".sr-only")) continue;
      let hidden = false;
      for (let a: Element | null = el; a && a !== root.parentElement; a = a.parentElement) if (!shown(a)) { hidden = true; break; }
      if (hidden) continue;
      if (n.nodeType === 3) {
        if (!n.textContent!.trim()) continue;
        const r = document.createRange(); r.selectNodeContents(n);
        const size = parseFloat(getComputedStyle(el).fontSize);
        // The letters sit in the middle of their line: about three quarters of the font size tall.
        for (const q of r.getClientRects()) { const mid = (q.top + q.bottom) / 2, half = Math.min(q.height, size * 0.74) / 2; take(el, mid - half, mid + half); }
      } else if (n !== root) {
        const c = getComputedStyle(el), q = el.getBoundingClientRect();
        if (q.width < 2 || q.height < 2) continue;
        const filled = c.backgroundColor !== "rgba(0, 0, 0, 0)" && c.backgroundColor !== "transparent" && !el.matches("section, .wrap");
        // A rule counts too: a row of the feed ends in one.
        const ruled = (parseFloat(c.borderBottomWidth) > 0 && c.borderBottomStyle !== "none") || (parseFloat(c.borderTopWidth) > 0 && c.borderTopStyle !== "none");
        if (/^(img|svg|video|canvas)$/i.test(el.tagName) || filled || ruled) take(el, q.top, q.bottom);
      }
    }
    return { top, bottom };
  };
  const name = (e: Element) => e.getAttribute("aria-labelledby") ?? e.getAttribute("aria-label") ?? "hero";
  const rows = blocks.map((e) => ({ name: name(e), ...ink(e) }));
  const footer = document.querySelector("footer")!.getBoundingClientRect();
  rows.push({ name: "footer", top: footer.top, bottom: footer.bottom });
  return rows.slice(1).map((r, i) => ({ from: rows[i]!.name, to: r.name, gap: Math.round(r.top - rows[i]!.bottom) }));
}

const SIZES = [
  { width: 390, height: 844, gap: 48 },
  { width: 1280, height: 900, gap: 72 },
];

for (const size of SIZES) {
  test(`one distance between sections at ${size.width}: ${size.gap}px @phone`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto("/");
    const gaps = await page.evaluate(measure);
    // Every pair of neighbors, from the logo row to the footer's edge (the hero and its logo row are one first screen).
    const between = gaps.filter((g) => g.from !== "hero");
    expect(between.map((g) => g.to)).toEqual(["kinds-h", "share-h", "routines-h", "preferences-h", "jobs-h", "end-h", "footer"]);
    for (const g of between) expect(Math.abs(g.gap - size.gap), `${g.from} → ${g.to}: ${g.gap}px`).toBeLessThanOrEqual(3);
    // The space is each section's own top: none has space below it for the next one to add to (the last keeps the
    // distance to the footer).
    const pads = await page.locator(".home-flow .sec").evaluateAll((els) => els.map((e) => [e.closest("section")!.getAttribute("aria-labelledby"), getComputedStyle(e).paddingBottom]));
    for (const [id, bottom] of pads) expect(bottom, id!).toBe(id === "end-h" ? `${size.gap}px` : "0px");
    expect(pads).toHaveLength(6);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
}

test("a section's closing link is still 44px tall to tap, and the heading after it is not under it @phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  for (const [name, next] of [
    ["Share with a friend’s agent", "#routines-h"],
    ["Routines are in each list's settings", "#preferences-h"],
    ["Add a preference", "#jobs-h"],
  ] as const) {
    const link = (await page.getByRole("link", { name }).boundingBox())!;
    const heading = (await page.locator(next).boundingBox())!;
    expect(link.height).toBeGreaterThanOrEqual(44);
    expect(heading.y).toBeGreaterThanOrEqual(link.y + link.height);
    // The link belongs to the section it closes: its words are nearer to what stands before it there than to the heading
    // after it.
    const tile = (await page.getByRole("link", { name }).locator("xpath=preceding-sibling::*[1]").boundingBox())!;
    const words = link.y + link.height / 2;
    expect(words - 6 - (tile.y + tile.height)).toBeLessThan(heading.y - (words + 6));
  }
});

test("the copy prompt stays at the current site's mobile hero height with the agent row directly below @phone", async ({ page }) => {
  for (const [width, height] of [[320, 667], [390, 844], [430, 932]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    const prompt = page.getByRole("button", { name: /Copy:.*set up sharelist/ });
    const box = (await prompt.boundingBox())!;
    // The deployed design starts the prompt at 357 CSS px on each of these phones.
    expect(Math.abs(box.y - 357), `prompt position at ${width}px`).toBeLessThanOrEqual(16);
    const row = (await page.getByRole("navigation", { name: "Works with" }).boundingBox())!;
    const gap = row.y - (box.y + box.height);
    expect(gap).toBeGreaterThanOrEqual(0);
    expect(gap).toBeLessThanOrEqual(16);
    expect(row.width).toBe(width);
    expect(row.y + row.height).toBeLessThan(height);
  }
});
