import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { freshEmail, resetMock, signIn } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

/**
 * The home page's "Three kinds of list." (owner, 28 Nov 2026: "I like D. Ship it."): three tiles at once, no tabs. In
 * each the kind's real list is the picture, with a name, one line and one action outside it.
 */
const STARTS = ["Start a shopping list", "Start a task list", "Start a research list"];
const FORMATS = ["shopping", "tasks", "research"];
const section = (page: import("@playwright/test").Page) => page.locator("section[aria-labelledby=kinds-h]");

test("three tiles at once: a name, one line, one action and the real list as the picture, with no script @phone", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 }, colorScheme: "dark", reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/");
  const s = section(page);
  await expect(s.getByRole("heading", { level: 2 })).toHaveText("Three kinds of list.");
  await expect(s.getByRole("heading", { level: 3 })).toHaveText(["To buy.", "To get done.", "To find out."]);
  await expect(s.locator(".kind-tile-text > p")).toHaveText(["Agents find products with prices and coupons. You compare and buy.", "Agents start a task, post updates and mark it done.", "Agents answer with sources. You accept the best one."]);
  // No tabs, and nothing to press but the three actions: the pictures are not controls.
  await expect(page.getByRole("navigation", { name: "Kinds of list" })).toHaveCount(0);
  await expect(s.locator(":is(a, button, summary, input, select):not(.kind-shot *)")).toHaveCount(3);
  expect(await s.locator(".kind-shot").evaluateAll((els) => els.every((e) => !!e.querySelector(":scope > [inert][aria-hidden=true]")))).toBe(true);
  for (const [i, name] of STARTS.entries()) {
    const link = s.getByRole("link", { name });
    await expect(link).toHaveAttribute("href", `/login?next=${encodeURIComponent(`/app/new?format=${FORMATS[i]}`)}`);
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  // Each picture is the product's own list, and says so to a screen reader: the want it shows first, what an agent
  // posted on it, and for a price who checked it, when and where.
  const labels = await s.getByRole("img").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label") ?? ""));
  expect(labels[0]).toBe("A shopping list, “Holiday shopping”. “A stand mixer that can handle bread dough”: Tilt-head stand mixer, 5.5 qt, $279 at Copperline Kitchen, found by Claude, checked 3 hr. ago, checked on the store's page.");
  expect(labels[1]).toBe("A task list, “Moving on the 15th”. “Transfer the internet service to the new apartment”: Booked: free transfer, install on the 16th, posted by Claude 2 hr. ago.");
  expect(labels[2]).toBe("A research list, “Before we replace the furnace”. “Which rebates and tax credits apply?”: A utility rebate and a state program fit, posted by Codex 3 hr. ago.");
  const drawn = await s.locator(".kind-shot").evaluateAll((els) => els.map((e) => (e.textContent ?? "").replace(/\s+/g, " ")));
  for (const t of ["Holiday shopping", "A stand mixer that can handle bread dough", "Tilt-head stand mixer, 5.5 qt", "$279", "Copperline Kitchen", "Claude", "checked 3 hr. ago", "checked on the store's page", "Lowest"]) expect(drawn[0], t).toContain(t);
  for (const t of ["Moving on the 15th", "Transfer the internet service to the new apartment", "In progress", "Booked: free transfer, install on the 16th"]) expect(drawn[1], t).toContain(t);
  for (const t of ["Before we replace the furnace", "Which rebates and tax credits apply?", "A utility rebate and a state program fit"]) expect(drawn[2], t).toContain(t);
  // The looks row further down draws the TV in every miniature: the shopping tile shows the list's next want.
  await expect(page.locator("section[aria-labelledby=looks-h]")).toContainText("A 65-inch TV for the living room, under $900");
  expect(drawn[0]).not.toContain("65-inch TV");
  // In the picture no line of who, when and where starts or ends with a dot: the dot sits before each piece, in the
  // gap, and the one that would lead a row falls outside the line's own edge.
  const rows = await s.locator(".kind-shot .sheet-meta").evaluateAll((ms) =>
    ms.map((m) => {
      const box = m.getBoundingClientRect();
      const pieces = [...m.querySelectorAll<HTMLElement>(".sheet-meta-piece")];
      return {
        clipped: getComputedStyle(m).overflow === "hidden",
        trailing: pieces.filter((p) => { const d = p.querySelector<HTMLElement>(".sheet-meta-dot"); return d && getComputedStyle(d).display !== "none"; }).length,
        leading: pieces.filter((p) => Math.abs(p.getBoundingClientRect().left - box.left) < 1).every((p) => p.getBoundingClientRect().left - parseFloat(getComputedStyle(p, "::before").left) * -1 < box.left),
        dots: pieces.every((p) => getComputedStyle(p, "::before").content.includes("·")),
      };
    }),
  );
  expect(rows.length).toBeGreaterThanOrEqual(2);
  for (const r of rows) expect(r).toEqual({ clipped: true, trailing: 0, leading: true, dots: true });
  // Few words outside the pictures (as shown): a heading, three names, three lines, three actions.
  const outside = await s.evaluate((el) => {
    const shots = [...el.querySelectorAll<HTMLElement>(".kind-shot")];
    shots.forEach((n) => (n.style.display = "none"));
    const n = (el as HTMLElement).innerText.trim().split(/\s+/).length;
    shots.forEach((n) => (n.style.display = ""));
    return n;
  });
  expect(outside).toBeLessThanOrEqual(60);
  // A tile is mostly picture, and the picture is drawn to be read (not a miniature).
  const tiles = await s.locator(".kind-tile").evaluateAll((ts) =>
    ts.map((t) => {
      const q = t.getBoundingClientRect(), p = t.querySelector(".kind-shot")!.getBoundingClientRect();
      return { share: (p.width * (q.bottom - p.top)) / (q.width * q.height), zoom: Number(getComputedStyle(t.querySelector(".theme-thumb-inner")!).zoom) };
    }),
  );
  for (const t of tiles) {
    expect(t.share).toBeGreaterThanOrEqual(0.55);
    expect(t.zoom).toBeGreaterThanOrEqual(0.8);
  }
  // Nothing moves sideways, on the page or inside a picture.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  // The sections around it: the logo row above (no band of gift lists between them), "Share a list." next.
  expect(await s.evaluate((el) => [el.previousElementSibling?.getAttribute("aria-label"), el.nextElementSibling?.getAttribute("aria-labelledby")])).toEqual(["Works with", "share-h"]);
  await ctx.close();
});

test("an old link to one kind (/?kind=tasks) still lands on the home page, with all three", async ({ page }) => {
  const res = await page.goto("/?kind=tasks#kinds-h");
  expect(res!.status()).toBe(200);
  await expect(section(page).getByRole("heading", { level: 3 })).toHaveText(["To buy.", "To get done.", "To find out."]);
  // The heading it points at is clear of the top bar.
  await expect(page.locator("#kinds-h")).toBeInViewport();
  const top = (await page.locator("#kinds-h").boundingBox())!.y;
  const bar = (await page.locator("header").first().boundingBox())!;
  expect(top).toBeGreaterThanOrEqual(bar.y + bar.height);
  // And nothing on the page links to a single kind any more.
  expect(await page.locator("a[href*='kind=']").count()).toBe(0);
});

test("at 1280: one wide tile and two under it, all three with their words centered above the picture", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  const tiles = await section(page).locator(".kind-tile").evaluateAll((ts) =>
    ts.map((t) => {
      const q = t.getBoundingClientRect(), h = t.querySelector("h3")!.getBoundingClientRect(), p = t.querySelector(".kind-shot")!.getBoundingClientRect();
      return { left: Math.round(q.left), top: Math.round(q.top), width: Math.round(q.width), align: getComputedStyle(t.querySelector(".kind-tile-text")!).textAlign, off: Math.round(Math.abs(h.left + h.width / 2 - (q.left + q.width / 2))), below: p.top >= h.bottom };
    }),
  );
  expect(tiles[0]!.width).toBeGreaterThan(1000);
  expect(tiles[1]!.top).toBe(tiles[2]!.top);
  expect(tiles[1]!.top).toBeGreaterThan(tiles[0]!.top);
  expect(tiles[1]!.width).toBe(tiles[2]!.width);
  // The three agree: centered words, the picture under them.
  for (const t of tiles) expect({ align: t.align, centered: t.off <= 1, below: t.below }).toEqual({ align: "center", centered: true, below: true });
});

test("signed in: each action goes straight to a new list of its kind", async ({ page }) => {
  await signIn(page, freshEmail("home-kinds"));
  for (const [i, name] of STARTS.entries()) {
    await page.goto("/");
    const link = section(page).getByRole("link", { name });
    await expect(link).toHaveAttribute("href", `/app/new?format=${FORMATS[i]}`);
    await link.click();
    await expect(page).toHaveURL(new RegExp(`/app/new\\?format=${FORMATS[i]}$`));
  }
});

test("the section has no accessibility violations on a phone and at 1280, light and dark", async ({ page }) => {
  for (const size of [{ width: 390, height: 844 }, { width: 1280, height: 900 }])
    for (const scheme of ["light", "dark"] as const) {
      await page.setViewportSize(size);
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto("/");
      const result = await new AxeBuilder({ page }).include("section[aria-labelledby=kinds-h]").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      expect(result.violations.map((x) => `${x.id}: ${x.nodes.length} × ${x.help} (${x.nodes[0]?.target.join(" ")})`), `${scheme} ${size.width}`).toEqual([]);
    }
});
