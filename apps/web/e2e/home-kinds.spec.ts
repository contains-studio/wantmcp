import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { freshEmail, resetMock, signIn } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

/**
 * The home page's "Lists for any type of want." (owner, 29 Nov 2026, with a mockup: "more weight to the section titles
 * than the fact that there are 3 lists"): three columns at once, no tabs. Each: its name (the biggest words in the
 * section), one line, the kind's real list as the picture, and a full-width button.
 */
const STARTS = ["Start a shopping list", "Start a task list", "Start a research list"];
const FORMATS = ["shopping", "tasks", "research"];
const section = (page: import("@playwright/test").Page) => page.locator("section[aria-labelledby=kinds-h]");

test("three at once: a name, one line, the picture and a button and the real list as the picture, with no script @phone", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 }, colorScheme: "dark", reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/");
  const s = section(page);
  await expect(s.getByRole("heading", { level: 2 })).toHaveText("Lists for any type of want");
  await expect(s.getByRole("heading", { level: 3 })).toHaveText(["To buy", "To get done", "To research"]);
  await expect(s.locator(".kind-line")).toHaveText(["Agents find the best price.", "Agents do it and report back.", "Agents answer with sources."]);
  // No tabs, and nothing to press but the three actions: the pictures are not controls.
  await expect(page.getByRole("navigation", { name: "Kinds of list" })).toHaveCount(0);
  await expect(s.locator(":is(a, button, summary, input, select):not(.kind-shot *)")).toHaveCount(3);
  expect(await s.locator(".kind-shot").evaluateAll((els) => els.every((e) => !!e.querySelector(":scope > [inert][aria-hidden=true]")))).toBe(true);
  for (const [i, name] of STARTS.entries()) {
    const link = s.getByRole("link", { name });
    await expect(link).toHaveAttribute("href", `/login?next=${encodeURIComponent(`/app/new?format=${FORMATS[i]}`)}`);
    // A full-width button under its picture, 44px and up.
    const box = (await link.boundingBox())!;
    const tile = (await s.locator(".kind-tile").nth(i).boundingBox())!;
    const shot = (await s.locator(".kind-shot").nth(i).boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(Math.round(box.width)).toBe(Math.round(tile.width));
    expect(box.y).toBeGreaterThan(shot.y + shot.height);
  }
  // The heading is quieter than the three names.
  const sizes = await s.evaluate((el) => [el.querySelector("h2")!, el.querySelector("h3")!].map((h) => parseFloat(getComputedStyle(h).fontSize)));
  expect(sizes[1]).toBeGreaterThanOrEqual(sizes[0] * 1.8);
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
  // The picture is drawn to be read (not a miniature).
  for (const z of await s.locator(".kind-shot .theme-thumb-inner").evaluateAll((els) => els.map((e) => Number(getComputedStyle(e).zoom)))) expect(z).toBeGreaterThanOrEqual(0.8);
  // Nothing moves sideways, on the page or inside a picture.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  // The sections around it: the logo row above (no band of gift lists between them), "Share a list." next.
  expect(await s.evaluate((el) => [el.previousElementSibling?.getAttribute("aria-label"), el.nextElementSibling?.getAttribute("aria-labelledby")])).toEqual(["Works with", "share-h"]);
  await ctx.close();
});

test("an old link to one kind (/?kind=tasks) still lands on the home page, with all three", async ({ page }) => {
  const res = await page.goto("/?kind=tasks#kinds-h");
  expect(res!.status()).toBe(200);
  await expect(section(page).getByRole("heading", { level: 3 })).toHaveText(["To buy", "To get done", "To research"]);
  // The heading it points at is clear of the top bar.
  await expect(page.locator("#kinds-h")).toBeInViewport();
  const top = (await page.locator("#kinds-h").boundingBox())!.y;
  const bar = (await page.locator("header").first().boundingBox())!;
  expect(top).toBeGreaterThanOrEqual(bar.y + bar.height);
  // And nothing on the page links to a single kind any more.
  expect(await page.locator("a[href*='kind=']").count()).toBe(0);
});

test("at 1280: three equal columns side by side, names left-aligned, the names, pictures and buttons in line", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  const cols = await section(page).locator(".kind-tile").evaluateAll((ts) =>
    ts.map((t) => {
      const q = t.getBoundingClientRect();
      const top = (sel: string) => Math.round(t.querySelector(sel)!.getBoundingClientRect().top);
      return { left: Math.round(q.left), width: Math.round(q.width), h3: top("h3"), shot: top(".kind-shot"), button: top(".kind-start"), align: getComputedStyle(t.querySelector("h3")!).textAlign };
    }),
  );
  expect(cols).toHaveLength(3);
  expect(new Set(cols.map((c) => c.width)).size).toBe(1);
  expect(cols[0]!.left).toBeLessThan(cols[1]!.left);
  expect(cols[1]!.left).toBeLessThan(cols[2]!.left);
  for (const k of ["h3", "shot", "button"] as const) expect(new Set(cols.map((c) => c[k])).size, k).toBe(1);
  for (const c of cols) expect(c.align).toMatch(/^(start|left)$/);
  // Even the shopping card's product names read whole (a card takes the Sheet's narrow rows at any width).
  const title = section(page).locator(".kind-shot .sheet-title").first();
  expect((await title.boundingBox())!.height).toBeLessThan(60);
});

test("signed in: each action on /about goes straight to a new list of its kind", async ({ page }) => {
  await signIn(page, freshEmail("home-kinds"));
  for (const [i, name] of STARTS.entries()) {
    await page.goto("/about");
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

// Owner, 29 Nov 2026: "our second line shouldn't ever be 2 lines long". Each kind's line fits one line at every width.
test("each kind's line stays on one line, phone to desktop", async ({ page }) => {
  for (const width of [320, 390, 640, 960, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const lines = page.locator(".kind-line");
    await expect(lines).toHaveCount(3);
    for (const l of await lines.all()) {
      const { h, lh } = await l.evaluate((el) => ({ h: el.getBoundingClientRect().height, lh: parseFloat(getComputedStyle(el).lineHeight) || 24 }));
      expect(h, `${width}px: "${await l.textContent()}"`).toBeLessThan(lh * 1.5);
    }
  }
});
