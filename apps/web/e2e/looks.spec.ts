import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { addItem, createList, DEMO, freshEmail, resetMock, signIn } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

/**
 * List settings › Look. One large picture of the list in the chosen look, the layouts as a small grid of named
 * swatches under it (each layout's structure in its own colours), the occasion as a menu, and Save while there is
 * something to save: a tap previews, Save commits. Same stored values as before.
 */
async function openLook(page: Page, id: string) {
  await page.goto(`/app/lists/${id}/settings#theme-h`);
  const look = page.locator("[data-section='theme-h']");
  await expect(look.locator(".look-stage")).toBeVisible();
  return look;
}

const option = (look: Locator, layout: string) => look.locator("label.look-opt", { has: look.page().getByRole("radio", { name: new RegExp(`^${layout}\\b`) }) });
const picture = (look: Locator) => look.locator(".look-stage [data-list-theme]");
const save = (look: Locator) => look.getByRole("button", { name: "Save", exact: true });
const savedNote = (look: Locator) => look.getByText("Saved.", { exact: true });

const themeMode = (look: Locator, label: "Default" | "Presets" | "Custom" | "Occasions") =>
  look.getByRole("group", { name: "Add a theme" }).locator("label.swatch-option", { hasText: label });

/** Picks a layout (and optionally an occasion) in settings, saves, and checks the list page. */
async function useLook(page: Page, id: string, layout: string, cls: string, occasion?: { name: string; cls: string }) {
  const look = await openLook(page, id);
  await option(look, layout).click();
  await expect(look.getByRole("radio", { name: new RegExp(`^${layout}\\b`) })).toBeChecked();
  if (occasion) {
    await themeMode(look, "Occasions").click();
    await look.getByRole("combobox", { name: "Occasion" }).selectOption({ label: occasion.name });
  }
  await save(look).click();
  await expect(savedNote(look)).toBeVisible();
  await page.goto(`/l/${id}`);
  await expect(page.locator(".themed").first()).toHaveClass(new RegExp(`\\b${cls}\\b`));
  if (occasion) await expect(page.locator(".themed").first()).toHaveClass(new RegExp(`\\b${occasion.cls}\\b`));
}

test("switch layout and occasion", async ({ page }) => {
  await signIn(page, freshEmail("looks"));
  const id = await createList(page, { format: "Shopping", title: "E2E looks" });
  // An undressed shopping list uses Sheet.
  await expect(page.locator(".themed").first()).toHaveClass(/\btpl-sheet\b/);
  await useLook(page, id, "Checklist", "tpl-today");
  await useLook(page, id, "Sections", "tpl-sections");
  await useLook(page, id, "Doc", "tpl-doc");
  await useLook(page, id, "Sheet", "tpl-sheet");
  await useLook(page, id, "Board", "tpl-board", { name: "Christmas", cls: "occ-christmas" });
});

test("structure: one picture of the list's own look, eight named layouts in their own colours, the occasion", async ({ page }) => {
  await signIn(page, freshEmail("look-structure"));
  const id = await createList(page, { format: "Shopping", title: "Structure" });
  const look = await openLook(page, id);
  // The row itself says which look the list has, in words, with the look's swatch and no miniature.
  await expect(look.locator("> summary")).toContainText("Sheet");
  await expect(look.locator("> summary svg.look-glyph")).toHaveCount(1);
  await expect(look.locator("> summary [data-list-theme]")).toHaveCount(0);
  // One picture, of the look the list has now, named, with what kind of page it is.
  await expect(picture(look)).toHaveCount(1);
  await expect(picture(look)).toHaveAttribute("data-list-theme", "sheet");
  await expect(look.locator(".look-cap")).toHaveText("SheetPrice table");
  // Every layout is one radio with its name and a swatch; the list's own is the checked one.
  const radios = look.getByRole("group", { name: "Choose a layout" }).getByRole("radio");
  await expect(radios).toHaveCount(12);
  for (const name of ["Sheet", "Checklist", "Agenda", "Calendar", "Map", "Planner", "Doc", "Board", "Sections", "Heat", "Tracker", "Gallery"]) {
    await expect(option(look, name).locator("svg.look-glyph")).toHaveCount(1);
  }
  await expect(look.getByRole("radio", { name: /^Sheet\b/ })).toBeChecked();
  await expect(look.getByRole("group", { name: "Add a theme" }).getByRole("radio", { name: "Default" })).toBeChecked();
  // The swatches differ in colour as the looks do (Board's band, Heat's bars), and an occasion re-colours every one.
  const paint = (name: string, part: string) => option(look, name).locator(`svg.look-glyph ${part}`).first().evaluate((el) => getComputedStyle(el).fill);
  const paper = (name: string) => option(look, name).locator("svg.look-glyph").evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(await paint("Board", ".g-band")).not.toBe(await paint("Sheet", ".g-want"));
  // Heat is its gradient, hot to cool (owner, 27 Nov 2026), in the swatch and in the picture.
  const stop = (part: string) => option(look, "Heat").locator(`svg.look-glyph stop${part}`).evaluate((el) => getComputedStyle(el).stopColor);
  expect(await stop(".g-hot")).not.toBe(await stop(".g-cool"));
  expect(await option(look, "Heat").locator("svg.look-glyph rect").first().getAttribute("fill")).toMatch(/^url\(#lg/);
  const plain = await paper("Checklist");
  await themeMode(look, "Occasions").click();
  await look.getByRole("combobox", { name: "Occasion" }).selectOption({ label: "Christmas" });
  await expect.poll(() => paper("Checklist")).not.toBe(plain);
  await themeMode(look, "Default").click();
  // Nothing to save yet, so no Save.
  await expect(save(look)).toHaveCount(0);
  // The picture is a picture: nothing in it can be reached or clicked.
  expect(await look.locator(".look-stage .theme-thumb").evaluate((el) => (el as HTMLElement).inert && el.getAttribute("aria-hidden"))).toBe("true");
  // A new list has nothing to draw yet, so the picture is the sample and says so.
  await expect(look.locator(".look-stage")).toContainText("Shown on a sample list until yours has two wants.");
});

test("a tap previews, Keep goes back, Save commits and the page says so", async ({ page }) => {
  await signIn(page, freshEmail("look-pick"));
  const id = await createList(page, { format: "Shopping", title: "Choose a layout" });
  for (const t of ["A lamp", "A chair"]) await addItem(page, t);
  const look = await openLook(page, id);
  // With two wants of its own, the picture is this list, not the sample.
  await expect(look.locator(".look-stage")).toContainText("A lamp");
  await expect(look.locator(".look-stage")).not.toContainText("sample list");

  // Trying a look changes the picture and says it is only a preview; nothing is saved yet.
  await option(look, "Board").click();
  await expect(picture(look)).toHaveAttribute("data-list-theme", "board");
  await expect(look.locator(".look-cap")).toContainText("Board");
  await expect(look.locator(".look-cap")).toContainText("Preview, not saved");
  await expect(look.locator("> summary")).toContainText("Sheet");
  await expect(save(look)).toBeVisible();
  // Going back is one tap, and then there is nothing to save again.
  await look.getByRole("button", { name: "Keep Sheet" }).click();
  await expect(look.getByRole("radio", { name: /^Sheet\b/ })).toBeChecked();
  await expect(picture(look)).toHaveAttribute("data-list-theme", "sheet");
  await expect(look.locator(".look-cap")).not.toContainText("Preview");
  await expect(look.getByRole("button", { name: /^Keep / })).toHaveCount(0);
  await expect(save(look)).toHaveCount(0);

  // A layout and an occasion together; the picture wears both.
  await option(look, "Board").click();
  await themeMode(look, "Occasions").click();
  await look.getByRole("combobox", { name: "Occasion" }).selectOption({ label: "Christmas" });
  await expect(picture(look)).toHaveAttribute("data-list-theme", "board--christmas");
  await save(look).click();
  await expect(savedNote(look)).toBeVisible();
  // Saved shows in words, in the row's own summary, and by Save and "Preview, not saved" going away.
  await expect(look.locator(".look-cap")).not.toContainText("Preview");
  await expect(look.locator("> summary")).toContainText("Board · Christmas");
  await expect(look.getByRole("button", { name: /^Keep / })).toHaveCount(0);
  await expect(save(look)).toHaveCount(0);
  await look.getByRole("link", { name: "View your list" }).click();
  await expect(page).toHaveURL(new RegExp(`/l/${id}$`));
  await expect(page.locator(".themed").first()).toHaveAttribute("data-list-theme", "board--christmas");

  // And it is reversible: back to the default, which is stored as "no look of its own".
  const again = await openLook(page, id);
  await expect(again.getByRole("radio", { name: /^Board\b/ })).toBeChecked();
  await expect(again.getByRole("combobox", { name: "Occasion" })).toHaveValue("christmas");
  await option(again, "Sheet").click();
  await themeMode(again, "Default").click();
  await save(again).click();
  await expect(savedNote(again)).toBeVisible();
  await page.goto(`/l/${id}`);
  await expect(page.locator(".themed").first()).toHaveAttribute("data-list-theme", "sheet");
});

test("the keyboard moves between layouts, with a visible focus", async ({ page }) => {
  await signIn(page, freshEmail("look-keys"));
  const id = await createList(page, { format: "Shopping", title: "Keys" });
  const look = await openLook(page, id);
  const sheet = look.getByRole("radio", { name: /^Sheet\b/ });
  await sheet.focus();
  await page.keyboard.press("ArrowRight");
  await expect(look.getByRole("radio", { name: /^Checklist\b/ })).toBeChecked();
  await expect(look.getByRole("radio", { name: /^Checklist\b/ })).toBeFocused();
  await expect(picture(look)).toHaveAttribute("data-list-theme", "today");
  const outline = await option(look, "Checklist").evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).toBe("solid");
});

test("without JavaScript: the radios, the menu and Save still choose the look", async ({ browser }) => {
  const js = await browser.newContext();
  const page = await js.newPage();
  await signIn(page, freshEmail("look-nojs"));
  const id = await createList(page, { format: "Shopping", title: "No script" });
  const state = await js.storageState();
  const ctx = await browser.newContext({ javaScriptEnabled: false, storageState: state });
  const p = await ctx.newPage();
  await p.goto(`/app/lists/${id}/settings`);
  const look = p.locator("[data-section='theme-h']");
  // Without JavaScript the section starts closed; a details element still opens on a tap.
  if (!(await look.evaluate((d) => (d as HTMLDetailsElement).open))) await look.locator("> summary").click();
  await option(look, "Doc").click();
  // The chosen layout is marked from the radio itself, and the page says why the picture has not moved.
  expect(await option(look, "Doc").evaluate((el) => getComputedStyle(el).fontWeight)).toBe("600");
  // (Playwright turns scripts off without telling the parser, so the noscript note is checked as served, not as drawn.)
  expect(await look.locator("noscript").evaluate((n) => n.textContent)).toContain("The picture changes when you save.");
  await look.getByRole("combobox", { name: "Occasion" }).selectOption({ label: "New Year" });
  await save(look).click();
  // Back on the Look row, which now names the new look.
  await expect(p).toHaveURL(new RegExp(`/app/lists/${id}/settings#theme-h$`));
  await expect(p.locator("[data-section='theme-h'] > summary")).toContainText("Doc · New Year");
  await p.goto(`/l/${id}`);
  await expect(p.locator(".themed").first()).toHaveAttribute("data-list-theme", "doc--new-year");
  await ctx.close();
  await js.close();
});

test("a tasks list offers only the layouts tasks lists have (no Sheet)", async ({ page }) => {
  await signIn(page, freshEmail("look-tasks"));
  const id = await createList(page, { format: "Tasks", title: "Tasks look" });
  const look = await openLook(page, id);
  await expect(look.locator("label.look-opt")).toHaveCount(11);
  await expect(look.getByRole("radio", { name: /^Sheet\b/ })).toHaveCount(0);
  await expect(look.getByRole("radio", { name: /^Checklist\b/ })).toBeChecked();
});

test("on a phone the whole picker is one screen: no sideways scroll, full-size targets, nothing scrolls inside @phone-only", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, freshEmail("look-phone"));
  const id = await createList(page, { format: "Shopping", title: "A list with quite a long title to wrap on a phone" });
  const look = await openLook(page, id);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  // Try a look: Save and the way back appear under the choices.
  await option(look, "Board").click();
  await expect(save(look)).toBeVisible();
  // From the top of the picture to the bottom of Save, with room to spare for a browser's own bars under the top bar.
  const top = (await look.locator(".look-stage").boundingBox())!.y;
  const btn = (await save(look).boundingBox())!;
  expect(btn.y + btn.height - top).toBeLessThanOrEqual(844 - 64 - 120);
  // Every control is at least 44px, and the eleven layouts sit in three rows of four.
  for (const el of [...(await look.locator("label.look-opt").all()), ...(await look.getByRole("group", { name: "Add a theme" }).locator("label.swatch-option").all()), save(look), look.getByRole("button", { name: /^Keep / })]) {
    const box = (await el.boundingBox())!;
    expect(Math.round(box.height)).toBeGreaterThanOrEqual(44);
    expect(Math.round(box.width)).toBeGreaterThanOrEqual(44);
  }
  const rows = new Set(await look.locator("label.look-opt").evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top))));
  expect(rows.size).toBe(3);
  // Nothing in the section scrolls on its own, sideways or down.
  const scrollers = await look.evaluate((g) =>
    [...g.querySelectorAll("*")].filter((el) => { const s = getComputedStyle(el); return (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1) || (/(auto|scroll)/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 1); }).length);
  expect(scrollers).toBe(0);
  // Trying looks never moves the controls under the thumb.
  const before = (await save(look).boundingBox())!.y;
  for (const name of ["Sections", "Tracker", "Gallery"]) {
    await option(look, name).click();
    await expect(look.locator(".look-cap")).toContainText(name);
    expect(Math.abs((await save(look).boundingBox())!.y - before)).toBeLessThanOrEqual(1);
  }
});

test("Heat shows its gradient: the picture holds the run of bars from hot to cool, not one bar @phone-only", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, freshEmail("look-heat"));
  const id = await createList(page, { format: "Tasks", title: "Heat" });
  // Real wants are sentences: at full size one such bar filled the picture, all one colour.
  for (const t of [
    "Call the movers and get three written quotes before Friday",
    "Move the internet service to the new address and book the install",
    "Set up mail forwarding and tell the bank and the insurer",
    "Measure the new living room for the sofa and the bookshelves",
  ])
    await addItem(page, t);
  const look = await openLook(page, id);
  await option(look, "Heat").click();
  await expect(picture(look)).toHaveAttribute("data-list-theme", "heat");
  // The bars that lie whole inside the picture's frame, and their colours: at least three, running from one colour
  // to another. (At full size a single bar filled the picture.)
  const frame = (await look.locator(".look-stage .look-frame").boundingBox())!;
  const bars = await look.locator(".look-stage .ix-bar .ix-link").evaluateAll(
    (els, f) => els.filter((el) => { const r = el.getBoundingClientRect(); return r.top >= f.y && r.bottom <= f.y + f.height; }).map((el) => getComputedStyle(el).backgroundColor),
    frame,
  );
  const colours = [...new Set(bars)];
  expect(colours.length, `bar colours inside the picture: ${colours.join(" | ")}`).toBeGreaterThanOrEqual(3);
});

test("the picker still fits under a phone browser's own bars (390 by 664) @phone-only", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await signIn(page, freshEmail("look-short"));
  const id = await createList(page, { format: "Shopping", title: "Short screen" });
  const look = await openLook(page, id);
  await option(look, "Board").click();
  await expect(save(look)).toBeVisible();
  const top = (await look.locator(".look-stage").boundingBox())!.y;
  const btn = (await save(look).boundingBox())!;
  expect(btn.y + btn.height - top).toBeLessThanOrEqual(664 - 64);
});

for (const [name, viewport, colorScheme] of [
  ["a phone, dark", { width: 390, height: 844 }, "dark"],
  ["a desktop, light", { width: 1280, height: 900 }, "light"],
] as const) {
  test(`the Look section has no accessibility violations on ${name}, closed, open and with a look being tried`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport, colorScheme, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await signIn(page, freshEmail("look-axe"));
    const id = await createList(page, { format: "Shopping", title: "Axe" });
    const audit = async (state: string) => {
      const result = await new AxeBuilder({ page }).include("[data-section='theme-h']").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
      const summary = result.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help}`);
      expect(summary, `${state}\n${summary.join("\n")}`).toEqual([]);
    };
    const look = await openLook(page, id);
    await audit("open");
    await option(look, "Heat").click();
    await themeMode(look, "Occasions").click();
    await look.getByRole("combobox", { name: "Occasion" }).selectOption({ label: "Christmas" });
    await expect(look.locator(".look-cap")).toContainText("Preview, not saved");
    await audit("a look being tried");
    await save(look).click();
    await expect(savedNote(look)).toBeVisible();
    await audit("saved");
    await look.evaluate((d) => ((d as HTMLDetailsElement).open = false));
    await audit("closed");
    await ctx.close();
  });
}

test("color preset and custom hex + tint + style persist across reload and render on /themes/:slug", async ({ page }) => {
  await signIn(page, freshEmail("custom-theme"));
  const id = await createList(page, { format: "Shopping", title: "Custom colors" });
  const look = await openLook(page, id);

  // 1. Pick a named color preset (Ocean), preview, save, reload.
  await themeMode(look, "Presets").click();
  await look.locator("label.theme-tile", { hasText: "Ocean" }).click();
  await expect(picture(look)).toHaveAttribute("data-list-theme", "sheet--ocean");
  await expect(look.locator(".look-cap")).toContainText("Sheet · Ocean");
  await save(look).click();
  await expect(savedNote(look)).toBeVisible();
  await page.reload();
  const reloaded = page.locator("[data-section='theme-h']");
  await expect(reloaded.locator("> summary")).toContainText("Sheet · Ocean");
  await expect(picture(reloaded)).toHaveAttribute("data-list-theme", "sheet--ocean");

  // 2. Pick a custom hex (#f5e642 — bright yellow triggers contrast adjustment), Rich background, Flat cards, Classic type.
  await themeMode(reloaded, "Custom").click();
  await reloaded.getByLabel("Any color").fill("#f5e642");
  await expect(reloaded.getByText("Adjusted so text on it stays readable.")).toBeVisible();
  await reloaded.getByRole("group", { name: "Background" }).locator("label.swatch-option", { hasText: "Rich" }).click();
  await reloaded.locator("details.theme-style-fold > summary").click();
  await reloaded.getByRole("group", { name: "Cards" }).locator("label.swatch-option", { hasText: "Flat" }).click();
  await reloaded.getByRole("group", { name: "Type" }).locator("label.swatch-option", { hasText: "Classic" }).click();
  await expect(picture(reloaded)).toHaveAttribute("data-list-theme", "sheet--c-f5e642-r-fc");
  await save(reloaded).click();
  await expect(savedNote(reloaded)).toBeVisible();

  // Persists on reload and renders on the list page and /themes/:slug preview.
  await page.goto(`/l/${id}`);
  await expect(page.locator(".themed").first()).toHaveAttribute("data-list-theme", "sheet--c-f5e642-r-fc");
  await page.goto("/themes/sheet--c-f5e642-r-fc");
  await expect(page.locator(".themed").first()).toHaveAttribute("data-list-theme", "sheet--c-f5e642-r-fc");
  await page.goto("/themes?layout=sheet&theme=ocean");
  await expect(page.getByRole("link", { name: "Full preview" })).toHaveAttribute("href", "/themes/sheet--ocean");
});

test("without JavaScript: custom color wheel overrides checked swatch and persists", async ({ browser }) => {
  const js = await browser.newContext();
  const page = await js.newPage();
  await signIn(page, freshEmail("custom-nojs"));
  const id = await createList(page, { format: "Shopping", title: "Custom no JS" });
  const state = await js.storageState();
  const ctx = await browser.newContext({ javaScriptEnabled: false, storageState: state });
  const p = await ctx.newPage();
  await p.goto(`/app/lists/${id}/settings`);
  const look = p.locator("[data-section='theme-h']");
  if (!(await look.evaluate((d) => (d as HTMLDetailsElement).open))) await look.locator("> summary").click();
  await themeMode(look, "Custom").click();
  // Even though a swatch radio (#12a594) starts checked, picking a new hex on the color wheel wins.
  await look.getByLabel("Any color").fill("#7b2cbf");
  await look.getByRole("group", { name: "Background" }).locator("label.swatch-option", { hasText: "Rich" }).click();
  await save(look).click();
  await expect(p).toHaveURL(new RegExp(`/app/lists/${id}/settings#theme-h$`));
  await p.goto(`/l/${id}`);
  await expect(p.locator(".themed").first()).toHaveAttribute("data-list-theme", "sheet--c-7b2cbf-r");
  await ctx.close();
  await js.close();
});

test("layout preview hides unreviewed outside-agent suggestions", async ({ page }) => {
  await signIn(page, DEMO);
  const look = await openLook(page, "lst_desk2026");
  await expect(look.locator(".look-stage")).toContainText("Budget mesh chair with lumbar");
  await expect(look.locator(".look-stage")).not.toContainText("BEST CHAIR");
  await expect(look.locator(".look-stage")).not.toContainText("dealhound-bot");
});

test("on a phone Add a theme pills stay on one row with clean horizontal clearance @phone-only", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, freshEmail("look-theme-pills"));
  const id = await createList(page, { format: "Shopping", title: "Theme pills" });
  const look = await openLook(page, id);
  await themeMode(look, "Occasions").click();
  await expect(look.getByRole("group", { name: "Add a theme" }).getByRole("radio", { name: "Occasions" })).toBeChecked();

  for (const width of [390, 375]) {
    await page.setViewportSize({ width, height: 844 });
    const metrics = await look.locator(".theme-mode-row .swatch-option").evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let node: Node | null;
        let textRect: DOMRect | null = null;
        while ((node = walker.nextNode())) {
          if (node.textContent?.trim()) {
            const range = document.createRange();
            range.selectNodeContents(node);
            textRect = range.getBoundingClientRect();
            break;
          }
        }
        return {
          text: el.textContent?.trim() ?? "",
          top: Math.round(r.top),
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
          leftGap: textRect ? textRect.left - r.left : -1,
          rightGap: textRect ? r.right - textRect.right : -1,
        };
      }),
    );
    expect(metrics).toHaveLength(4);
    const rows = new Set(metrics.map((m) => m.top));
    expect(rows.size, `width=${width} rows`).toBe(1);
    for (const m of metrics) {
      expect(m.scrollWidth, `width=${width} ${m.text} scrollWidth`).toBeLessThanOrEqual(m.clientWidth);
      expect(m.leftGap, `width=${width} ${m.text} leftGap`).toBeGreaterThanOrEqual(6);
      expect(m.rightGap, `width=${width} ${m.text} rightGap`).toBeGreaterThanOrEqual(6);
    }
  }
});

test("selected look-opt checkmark does not overlap look-glyph at phone and desktop widths", async ({ page }) => {
  await signIn(page, DEMO);

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    const look = await openLook(page, "lst_desk2026");
    const checked = look.locator("label.look-opt:has(input:checked)");
    await expect(checked).toHaveCount(1);

    const geom = await checked.evaluate((el) => {
      const labelRect = el.getBoundingClientRect();
      const labelStyle = getComputedStyle(el);
      const afterStyle = getComputedStyle(el, "::after");
      const glyph = el.querySelector(".look-glyph")!;
      const glyphRect = glyph.getBoundingClientRect();

      const borderTop = parseFloat(labelStyle.borderTopWidth) || 0;
      const borderRight = parseFloat(labelStyle.borderRightWidth) || 0;
      const top = parseFloat(afterStyle.top) || 0;
      const right = parseFloat(afterStyle.right) || 0;
      const width = parseFloat(afterStyle.width) || 0;
      const height = parseFloat(afterStyle.height) || 0;

      // ::after is rotated 45deg around its center inside the label's padding box.
      const cx = labelRect.right - borderRight - right - width / 2;
      const cy = labelRect.top + borderTop + top + height / 2;
      const halfExtent = ((width + height) * Math.SQRT1_2) / 2;

      return {
        after: { left: cx - halfExtent, right: cx + halfExtent, top: cy - halfExtent, bottom: cy + halfExtent },
        glyph: { left: glyphRect.left, right: glyphRect.right, top: glyphRect.top, bottom: glyphRect.bottom },
      };
    });

    const overlaps =
      geom.after.left < geom.glyph.right &&
      geom.after.right > geom.glyph.left &&
      geom.after.top < geom.glyph.bottom &&
      geom.after.bottom > geom.glyph.top;

    expect(
      overlaps,
      `${viewport.width}×${viewport.height}: checkmark ${JSON.stringify(geom.after)} overlaps glyph ${JSON.stringify(geom.glyph)}`,
    ).toBe(false);
  }
});

test("preserves iOS layout slugs (JS and no-JS) and renders shared kind and count words", async ({ page, browser }) => {
  await signIn(page, freshEmail("look-ios"));

  // Start a map list via ?look=map
  await page.goto("/app/new?format=tasks&look=map");
  const form = page.locator("main form");
  await form.locator('input[name="title"]').fill("Tokyo spots");
  await form.getByRole("button", { name: /^Create .* list$/ }).click();
  await expect(page).toHaveURL(/\/l\/[^/?]+/);
  const mapId = page.url().split("/l/")[1].split("?")[0];

  // Empty map list shows Places and No places yet on both list header and /app row
  await expect(page.locator(".list-hero")).toContainText("Places");
  await expect(page.locator(".list-hero")).toContainText("No places yet");
  await expect(page.locator(".tpl-map")).toBeVisible();
  await page.goto("/app");
  const mapCard = page.locator("li.list-cover").filter({ hasText: "Tokyo spots" });
  await expect(mapCard).toContainText("Places");
  await expect(mapCard).toContainText("No places yet");

  // Add places on the Map layout and mark one been there
  await page.goto(`/l/${mapId}`);
  await page.getByRole("button", { name: "Find a place" }).click();
  await page.getByPlaceholder(/Search restaurant/).fill("Ueno Park");
  await page.locator(".map-finder-hit", { hasText: "Ueno Park" }).click();
  await expect(page.locator(".list-hero")).toContainText("1 to go");
  await page.getByRole("button", { name: "Find a place" }).click();
  await page.getByPlaceholder(/Search restaurant/).fill("Tsukiji Market");
  await page.getByRole("button", { name: "Add “Tsukiji Market” without a place" }).click();
  await expect(page.locator(".list-hero")).toContainText("2 to go");
  await page.getByRole("checkbox", { name: "Mark “Ueno Park” been there" }).click();
  await expect(page.locator(".list-hero")).toContainText("1 to go");
  await expect(page.locator(".list-hero")).toContainText("1 been there");

  await page.goto("/app");
  await expect(mapCard).toContainText("Places");
  await expect(mapCard).toContainText("2 places");
  await expect(mapCard).toContainText("1 been there");

  // A groceries list carries Groceries kind on list and /app and stays preserved in Settings
  await page.goto("/app/new?format=shopping&look=groceries");
  await form.locator('input[name="title"]').fill("Weekly shop");
  await form.getByRole("button", { name: /^Create .* list$/ }).click();
  await expect(page).toHaveURL(/\/l\/[^/?]+/);
  const groceriesId = page.url().split("/l/")[1].split("?")[0];
  await expect(page.locator(".list-hero")).toContainText("Groceries");
  await page.goto("/app");
  await expect(page.locator("li.list-cover").filter({ hasText: "Weekly shop" })).toContainText("Groceries");

  // Settings preserves Groceries and combines it with Ocean preset (JS)
  const look = await openLook(page, groceriesId);
  await expect(look.locator("> summary")).toContainText("Groceries");
  await expect(look.getByRole("radio", { name: /^Groceries\b/ })).toBeChecked();
  await expect(look).toContainText("Groceries is an iOS layout");
  await themeMode(look, "Presets").click();
  await look.getByRole("radio", { name: /^Ocean/ }).check();
  await save(look).click();
  await expect(savedNote(look)).toBeVisible();
  await expect(look.locator("> summary")).toContainText("Groceries · Ocean");

  // Without JS, re-opening Settings and saving Default preserves "groceries"
  const state = await page.context().storageState();
  const noJsCtx = await browser.newContext({ javaScriptEnabled: false, storageState: state });
  const noJsPage = await noJsCtx.newPage();
  await noJsPage.goto(`/app/lists/${groceriesId}/settings#theme-h`);
  const noJsLook = noJsPage.locator("[data-section='theme-h']");
  if (!(await noJsLook.evaluate((d) => (d as HTMLDetailsElement).open))) await noJsLook.locator("> summary").click();
  await expect(noJsLook.getByRole("radio", { name: /^Groceries\b/ })).toBeChecked();
  await themeMode(noJsLook, "Default").click();
  await save(noJsLook).click();
  await expect(noJsPage.locator("[data-section='theme-h'] > summary")).toContainText("Groceries");
  await noJsCtx.close();

  // Switching explicitly to Sheet in JS replaces Groceries with Sheet
  const look2 = await openLook(page, groceriesId);
  await option(look2, "Sheet").click();
  await save(look2).click();
  await expect(savedNote(look2)).toBeVisible();
  await page.goto(`/l/${groceriesId}`);
  await expect(page.locator(".themed").first()).toHaveClass(/\btpl-sheet\b/);

  // Re-opening Settings after switching shows Sheet (no stale Groceries)
  const look3 = await openLook(page, groceriesId);
  await expect(look3.getByRole("radio", { name: /^Groceries\b/ })).toHaveCount(0);
  await expect(look3.getByRole("radio", { name: /^Sheet\b/ })).toBeChecked();

  // Silence unused var check
  expect(groceriesId).toBeTruthy();
});
