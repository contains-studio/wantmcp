import AxeBuilder from "@axe-core/playwright";
import { expect, test, webkit, type Page } from "@playwright/test";
import { BLACK_FRIDAY_2026, createList, DEMO, freshEmail, resetMock, signIn } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function audit(page: import("@playwright/test").Page, path: string) {
  await page.goto(path);
  const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const summary = result.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help}`);
  expect(summary, `${path}\n${summary.join("\n")}`).toEqual([]);
}

test("public pages have no accessibility violations @phone", async ({ page }) => {
  for (const path of ["/", "/login", "/connect", "/themes", "/for", "/for/black-friday-shopping-list"]) await audit(page, path);
});

test("a list page in every layout has no accessibility violations, light and dark", async ({ page }) => {
  const layouts: Array<[string, string]> = [
    ["sheet", "shopping"],
    ["today", "tasks"],
    ["sections", "tasks"],
    ["board", "tasks"],
    ["heat", "tasks"],
    ["doc", "research"],
    ["tracker", "tasks"],
    ["gallery", "shopping"],
  ];
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    for (const [slug, format] of layouts) await audit(page, `/themes/${slug}?format=${format}`);
  }
});

test("/app has no accessibility violations", async ({ page }) => {
  await signIn(page, DEMO);
  await audit(page, "/app");
  await audit(page, "/l/lst_desk2026");
});

// A miniature of a list holds links of its own. Wrapped in a link, the HTML parser splits the outer link and
// leaves it empty, so the tile cannot be clicked. Check the server's HTML as the browser parses it, without scripts.
test("look tiles stay whole links in the server HTML", async ({ browser }) => {
  // On Black Friday 2026, when all five of the season's occasions are still to come (helpers.ts: atTime).
  const ctx = await browser.newContext({ javaScriptEnabled: false, extraHTTPHeaders: { "x-wantmcp-check": "1", "x-wantmcp-now": BLACK_FRIDAY_2026 } });
  const page = await ctx.newPage();
  for (const path of ["/", "/themes"]) {
    await page.goto(path);
    const empty = await page.evaluate(
      () => [...document.querySelectorAll("a")].filter((a) => !a.closest("[aria-hidden=true]") && !(a.textContent ?? "").trim() && !a.getAttribute("aria-label")).length,
    );
    expect(empty, `${path}: links with no text`).toBe(0);
  }
  await page.goto("/themes");
  // 8 layouts each link to their previews.
  const layouts = page.locator("section[aria-labelledby=tpl-h] a.stretched-link");
  await expect(layouts).toHaveCount(8);
  await expect(layouts.first()).toHaveAttribute("href", /^\/themes\?layout=/);
  await ctx.close();
});

test("/for swatches adapt to dark and light color schemes", async ({ page }) => {
  const swatch = page.locator('a[href="/compare"] .for-swatch');
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/for");
  const darkBg = await swatch.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(darkBg).not.toBe("rgb(255, 255, 255)");

  await page.emulateMedia({ colorScheme: "light" });
  const lightBg = await swatch.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(lightBg).toBe("rgb(251, 251, 253)");
  expect(darkBg).not.toBe(lightBg);
});

test("phone header and standalone links meet 44px touch targets @phone-only", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  const checkHeaderLinks = async (path: string) => {
    await page.goto(path);
    const heights = await page.locator("header a").evaluateAll((els) =>
      els
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
        })
        .map((el) => ({ text: (el.textContent ?? "").trim() || el.getAttribute("aria-label") || "", height: el.getBoundingClientRect().height })),
    );
    expect(heights.length, `${path}: expected visible header links`).toBeGreaterThan(0);
    for (const h of heights) {
      expect(h.height, `${path} header link "${h.text}"`).toBeGreaterThanOrEqual(44);
    }
  };

  for (const path of ["/for", "/login", "/developers"]) {
    await checkHeaderLinks(path);
  }

  // /developers "How it works" links carry .tap-44 with ::after height >= 44
  await page.goto("/developers");
  const devLinks = page.locator(".dev-ways a.tap-44", { hasText: "How it works" });
  const devCount = await devLinks.count();
  expect(devCount).toBeGreaterThan(0);
  for (let i = 0; i < devCount; i++) {
    const afterH = await devLinks.nth(i).evaluate((el) => parseFloat(getComputedStyle(el, "::after").height));
    expect(afterH, `/developers How it works link #${i}`).toBeGreaterThanOrEqual(44);
  }

  // /explorations essay title link carries .tap-44 with ::after height >= 44
  await page.goto("/explorations");
  const explLink = page.locator(".expl-title a.tap-44");
  await expect(explLink).toHaveCount(1);
  const explAfterH = await explLink.evaluate((el) => parseFloat(getComputedStyle(el, "::after").height));
  expect(explAfterH, "/explorations essay title link").toBeGreaterThanOrEqual(44);

  // Signed-in /app header links
  await signIn(page, DEMO);
  await checkHeaderLinks("/app");
});

test("signed-in switches have WCAG 1.4.11 contrast and standalone mobile links meet 44px touch targets @phone-only", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, DEMO);

  // /app/preferences: OFF switch thumb contrasts with track in both dark & light, and all switches have 44px tap target
  await page.goto("/app/preferences");
  const prefSwitches = page.locator('[role="switch"]');
  const prefSwitchCount = await prefSwitches.count();
  expect(prefSwitchCount, "/app/preferences: expected switches").toBeGreaterThan(0);

  let toggledPref = false;
  if ((await page.locator('[role="switch"][aria-checked="false"]').count()) === 0) {
    await prefSwitches.first().click();
    await expect(prefSwitches.first()).toHaveAttribute("aria-checked", "false");
    toggledPref = true;
  }

  for (const [scheme, expectedThumb] of [
    ["dark", "rgb(161, 161, 166)"],
    ["light", "rgb(110, 110, 115)"],
  ] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    const offSwitch = page.locator('[role="switch"][aria-checked="false"]').first();
    await expect(offSwitch.locator("span"), `/app/preferences ${scheme} OFF thumb`).toHaveCSS("background-color", expectedThumb);
    const { trackBg, thumbBg } = await offSwitch.evaluate((el) => ({
      trackBg: getComputedStyle(el).backgroundColor,
      thumbBg: getComputedStyle(el.querySelector("span")!).backgroundColor,
    }));
    expect(thumbBg, `/app/preferences ${scheme} OFF thumb vs track`).not.toBe(trackBg);

    for (let i = 0; i < prefSwitchCount; i++) {
      const afterH = await prefSwitches.nth(i).evaluate((el) => parseFloat(getComputedStyle(el, "::after").height));
      expect(afterH, `/app/preferences ${scheme} switch #${i} ::after height`).toBeGreaterThanOrEqual(44);
    }
  }

  if (toggledPref) {
    await prefSwitches.first().click();
    await expect(prefSwitches.first()).toHaveAttribute("aria-checked", "true");
  }

  // /app/new: "← Your lists" carries .tap-44 with ::after height >= 44
  await page.goto("/app/new");
  const yourListsLink = page.locator("a.tap-44", { hasText: "← Your lists" });
  await expect(yourListsLink).toHaveCount(1);
  const yourListsAfterH = await yourListsLink.evaluate((el) => parseFloat(getComputedStyle(el, "::after").height));
  expect(yourListsAfterH, "/app/new ← Your lists ::after height").toBeGreaterThanOrEqual(44);

  // /app/lists/lst_desk2026/settings: "← Back to the list" and Sharing OutsideToggle
  await page.goto("/app/lists/lst_desk2026/settings");
  const backToListLink = page.locator("a.tap-44", { hasText: "← Back to the list" });
  await expect(backToListLink).toHaveCount(1);
  const backToListAfterH = await backToListLink.evaluate((el) => parseFloat(getComputedStyle(el, "::after").height));
  expect(backToListAfterH, "/app/lists/lst_desk2026/settings ← Back to the list ::after height").toBeGreaterThanOrEqual(44);

  const sharingSection = page.locator("#sharing-h").locator("xpath=ancestor-or-self::details[1]");
  if ((await sharingSection.getAttribute("open")) === null) {
    await sharingSection.locator("summary").first().click();
  }
  const outsideSwitch = page.locator('[role="switch"][aria-label="Accept suggestions from outside agents"]');
  await expect(outsideSwitch).toBeVisible();
  await expect(outsideSwitch).toHaveClass(/\btap-44\b/);
  const outsideAfterH = await outsideSwitch.evaluate((el) => parseFloat(getComputedStyle(el, "::after").height));
  expect(outsideAfterH, "OutsideToggle ::after height").toBeGreaterThanOrEqual(44);

  const wasOutsideOn = (await outsideSwitch.getAttribute("aria-checked")) === "true";
  if (wasOutsideOn) {
    await outsideSwitch.click();
    await expect(outsideSwitch).toHaveAttribute("aria-checked", "false");
  }

  for (const [scheme, expectedThumb] of [
    ["dark", "rgb(161, 161, 166)"],
    ["light", "rgb(110, 110, 115)"],
  ] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await expect(outsideSwitch.locator("span"), `OutsideToggle ${scheme} OFF thumb`).toHaveCSS("background-color", expectedThumb);
    const { trackBg, thumbBg } = await outsideSwitch.evaluate((el) => ({
      trackBg: getComputedStyle(el).backgroundColor,
      thumbBg: getComputedStyle(el.querySelector("span")!).backgroundColor,
    }));
    expect(thumbBg, `OutsideToggle ${scheme} OFF thumb vs track`).not.toBe(trackBg);
  }

  if (wasOutsideOn) {
    await outsideSwitch.click();
    await expect(outsideSwitch).toHaveAttribute("aria-checked", "true");
  }

  // /l/lst_desk2026: Sheet "Buy" link carries .tap-44 with ::after height >= 44
  await page.goto("/l/lst_desk2026");
  const buyLinks = page.locator("a.tap-44", { hasText: /^Buy\b/ });
  const buyCount = await buyLinks.count();
  expect(buyCount, "/l/lst_desk2026: expected Sheet Buy links").toBeGreaterThan(0);
  for (let i = 0; i < buyCount; i++) {
    const afterH = await buyLinks.nth(i).evaluate((el) => parseFloat(getComputedStyle(el, "::after").height));
    expect(afterH, `/l/lst_desk2026 Buy link #${i} ::after height`).toBeGreaterThanOrEqual(44);
  }
});

test.describe("routines launched accessibility and mobile touch targets", () => {
  test.use({ extraHTTPHeaders: { "x-wantmcp-check": "1", "x-wantmcp-routines": "launched" } });

  test("/app/routines and /app/account have no accessibility violations, dark and light", async ({ page }) => {
    await signIn(page, DEMO);
    for (const scheme of ["dark", "light"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await audit(page, "/app/routines");
      await audit(page, "/app/account");
    }
  });

  test("themes preview, routines, and account mobile touch targets and empty-state picker a11y @phone-only", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    // /themes/sheet: "← Layouts and themes" meets 44px height directly
    await page.goto("/themes/sheet");
    const backThemes = page.getByRole("link", { name: "← Layouts and themes" });
    await expect(backThemes).toBeVisible();
    const backThemesBox = (await backThemes.boundingBox())!;
    expect(backThemesBox.height, "/themes/sheet ← Layouts and themes height").toBeGreaterThanOrEqual(44);

    // /app/routines (DEMO): empty-state picker rows have no aria-label mismatching visible text and pass axe at 390x844 dark
    await signIn(page, DEMO);
    await page.emulateMedia({ colorScheme: "dark" });
    await audit(page, "/app/routines");
    const pickerLinks = page.getByRole("region", { name: "No routines on your lists yet" }).locator("ul a");
    const pickerCount = await pickerLinks.count();
    expect(pickerCount, "/app/routines: expected empty-state picker links").toBeGreaterThan(0);
    for (let i = 0; i < pickerCount; i++) {
      await expect(pickerLinks.nth(i), `/app/routines picker link #${i} should not override visible text with aria-label`).not.toHaveAttribute("aria-label");
    }

    // /app/account (DEMO): open "Add a URL" <summary> carries .tap-44 (not .btn) with ::after height >= 44
    await page.goto("/app/account#urls");
    const urlsRegion = page.getByRole("region", { name: "URLs" });
    const addUrlDetails = urlsRegion.locator("details.rt-fold");
    const addUrlSummary = addUrlDetails.locator("summary", { hasText: "Add a URL" });
    if ((await addUrlDetails.getAttribute("open")) === null) {
      await addUrlSummary.click();
    }
    await expect(addUrlDetails).toHaveAttribute("open", "");
    await expect(addUrlSummary).toHaveClass(/\btap-44\b/);
    await expect(addUrlSummary).not.toHaveClass(/\bbtn\b/);
    const addUrlAfterH = await addUrlSummary.evaluate((el) => parseFloat(getComputedStyle(el, "::after").height));
    expect(addUrlAfterH, "/app/account open Add a URL summary ::after height").toBeGreaterThanOrEqual(44);

    // /app/routines (routines@example.com): "List settings" carries .tap-44 with ::after height >= 44
    await signIn(page, "routines@example.com");
    await page.goto("/app/routines");
    const listSettingsLinks = page.locator("a.tap-44", { hasText: "List settings" });
    const listSettingsCount = await listSettingsLinks.count();
    expect(listSettingsCount, "/app/routines: expected List settings links").toBeGreaterThan(0);
    for (let i = 0; i < listSettingsCount; i++) {
      const afterH = await listSettingsLinks.nth(i).evaluate((el) => parseFloat(getComputedStyle(el, "::after").height));
      expect(afterH, `/app/routines List settings link #${i} ::after height`).toBeGreaterThanOrEqual(44);
    }

    // /app/routines (fresh user with 6 lists, no routines): "All your lists" carries .tap-44 with ::after height >= 44
    await signIn(page, freshEmail("a11y-routines-more"));
    for (let i = 1; i <= 6; i++) {
      await createList(page, { format: "Shopping", title: `Touch target list ${i}` });
    }
    await page.goto("/app/routines");
    const allListsLink = page.locator("a.tap-44", { hasText: "All your lists" });
    await expect(allListsLink).toHaveCount(1);
    const allListsAfterH = await allListsLink.evaluate((el) => parseFloat(getComputedStyle(el, "::after").height));
    expect(allListsAfterH, "/app/routines All your lists ::after height").toBeGreaterThanOrEqual(44);
  });
});

test("needs-you, themes, claim, and invite mobile touch targets have 44px hit boxes without overlap @phone-only", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  const checkTap44BelowPrimary = async (
    path: string,
    primary: import("@playwright/test").Locator,
    link: import("@playwright/test").Locator,
    label: string,
  ) => {
    await page.goto(path);
    await expect(primary).toBeVisible();
    await expect(link).toBeVisible();
    await expect(link).toHaveClass(/\btap-44\b/);
    const primaryBottom = await primary.evaluate((el) => el.getBoundingClientRect().bottom);
    const metrics = await link.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      const afterH = parseFloat(getComputedStyle(el, "::after").height);
      const centerY = rect.top + rect.height / 2;
      return { afterH, afterTop: centerY - afterH / 2, afterBottom: centerY + afterH / 2 };
    });
    expect(metrics.afterH, `${label} ::after height`).toBeGreaterThanOrEqual(44);
    expect(metrics.afterTop, `${label} ::after top must not overlap primary button above it`).toBeGreaterThanOrEqual(primaryBottom);
  };

  // /themes: "How these layouts were redrawn" ::after height >= 44
  await page.goto("/themes");
  const redrawnLink = page.locator("a.tap-44", { hasText: "How these layouts were redrawn" });
  await expect(redrawnLink).toHaveCount(1);
  const redrawnAfterH = await redrawnLink.evaluate((el) => parseFloat(getComputedStyle(el, "::after").height));
  expect(redrawnAfterH, "/themes How these layouts were redrawn ::after height").toBeGreaterThanOrEqual(44);

  // Signed-out /claim/clm_seed_expired: "Sign in" links to /login?next=/app, ::after >= 44, no overlap with "Start a list"
  await checkTap44BelowPrimary(
    "/claim/clm_seed_expired",
    page.getByRole("main").getByRole("link", { name: "Start a list" }),
    page.getByRole("main").getByRole("link", { name: "Sign in" }),
    "/claim/clm_seed_expired Sign in",
  );
  await expect(page.getByRole("main").getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login?next=/app");

  // Signed-out /invite/bad-token-123: "Sign in" ::after >= 44, no overlap with "Start a list"
  await checkTap44BelowPrimary(
    "/invite/bad-token-123",
    page.getByRole("main").getByRole("link", { name: "Start a list" }),
    page.getByRole("main").getByRole("link", { name: "Sign in" }),
    "/invite/bad-token-123 Sign in",
  );

  // Signed-in checks
  await signIn(page, DEMO);

  // /app/needs-you: .ny-list height >= 44, zero horizontal overflow, zero overlap with .ny-skip, light & dark WCAG 2.2 AA axe clean
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await audit(page, "/app/needs-you");
  }
  const nyList = page.locator(".ny-list").first();
  const nySkip = page.locator(".ny-skip").first();
  await expect(nyList).toBeVisible();
  await expect(nySkip).toBeVisible();
  const nyListBox = (await nyList.boundingBox())!;
  const nySkipBox = (await nySkip.boundingBox())!;
  expect(nyListBox.height, "/app/needs-you .ny-list height").toBeGreaterThanOrEqual(44);
  expect(nyListBox.x + nyListBox.width, "/app/needs-you .ny-list must not overlap .ny-skip").toBeLessThanOrEqual(nySkipBox.x + 0.5);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, "/app/needs-you horizontal overflow").toBeLessThanOrEqual(0);

  // Signed-in /claim/clm_seed_unclaimed: "not you?" ::after >= 44, no overlap with "Keep this list"
  await checkTap44BelowPrimary(
    "/claim/clm_seed_unclaimed",
    page.getByRole("button", { name: "Keep this list" }),
    page.getByRole("link", { name: "not you?" }),
    "/claim/clm_seed_unclaimed not you?",
  );

  // Signed-in /invite/inv_seed_surprise: "Switch account" ::after >= 44, no overlap with "Accept as ..."
  await checkTap44BelowPrimary(
    "/invite/inv_seed_surprise",
    page.getByRole("button", { name: /^Accept as / }),
    page.getByRole("link", { name: "Switch account" }),
    "/invite/inv_seed_surprise Switch account",
  );
});

test("disclosure summary chevrons are not underlined while label text is underlined @phone", async ({ page }) => {
  await signIn(page, DEMO);

  const checkSummary = async (path: string, label: string) => {
    await page.goto(path);
    const summary = page.locator("summary.textlink-btn", { hasText: label }).first();
    await expect(summary).toBeVisible();
    const styles = await summary.evaluate((el) => {
      const spans = [...el.querySelectorAll("span")];
      const textSpan = spans.find((s) => s.getAttribute("aria-hidden") !== "true");
      const arrowSpan = spans.find((s) => s.getAttribute("aria-hidden") === "true");
      return {
        summaryDec: getComputedStyle(el).textDecorationLine,
        textDec: textSpan ? getComputedStyle(textSpan).textDecorationLine : null,
        arrowDec: arrowSpan ? getComputedStyle(arrowSpan).textDecorationLine : null,
      };
    });
    expect(styles.summaryDec, `${path} "${label}" summary`).toBe("none");
    expect(styles.textDec, `${path} "${label}" text span`).toContain("underline");
    expect(styles.arrowDec, `${path} "${label}" arrow span`).toBe("none");
  };

  await checkSummary("/l/lst_desk2026", "Add details or a due date");
  await checkSummary("/l/lst_tasks", "1 earlier question");
});

test("connect-key, preferences first-run, and EntryCard mobile links meet 44px touch targets without overlap @phone-only", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, DEMO);

  // /connect/key: "Choose another list" >= 44px and does not overlap "Create key" below; "Other ways to connect" >= 44px
  await page.goto("/connect/key?app=Claude&list=lst_desk2026");
  const chooseAnother = page.getByRole("link", { name: "Choose another list" });
  const createKey = page.getByRole("button", { name: "Create key" });
  const otherWays = page.getByRole("link", { name: "Other ways to connect" });
  await expect(chooseAnother).toBeVisible();
  await expect(createKey).toBeVisible();
  await expect(otherWays).toBeVisible();
  const chooseBox = (await chooseAnother.boundingBox())!;
  const createBox = (await createKey.boundingBox())!;
  const otherBox = (await otherWays.boundingBox())!;
  expect(chooseBox.height, "/connect/key Choose another list height").toBeGreaterThanOrEqual(44);
  expect(chooseBox.y + chooseBox.height, "/connect/key Choose another list must not overlap Create key").toBeLessThanOrEqual(createBox.y + 0.5);
  expect(otherBox.height, "/connect/key Other ways to connect height").toBeGreaterThanOrEqual(44);

  // /l/lst_trail: EntryCard product title links carry .tap-44 with ::after height >= 44
  await page.goto("/l/lst_trail");
  const entryTitleLinks = page.locator(".entry-card h3 a.tap-44, .entry-card h4 a.tap-44");
  const entryLinkCount = await entryTitleLinks.count();
  expect(entryLinkCount, "/l/lst_trail: expected EntryCard product links").toBeGreaterThan(0);
  for (let i = 0; i < entryLinkCount; i++) {
    const afterH = await entryTitleLinks.nth(i).evaluate((el) => parseFloat(getComputedStyle(el, "::after").height));
    expect(afterH, `/l/lst_trail EntryCard product link #${i} ::after height`).toBeGreaterThanOrEqual(44);
  }

  // /app/preferences first-run: "Or start from a blank page" >= 44px and does not overlap starter list above
  await signIn(page, freshEmail("a11y-skills-firstrun"));
  await page.goto("/app/preferences");
  const blankPage = page.getByRole("link", { name: "Or start from a blank page" });
  const lastStarter = page.locator("section[aria-labelledby='start-h'] ul li a").last();
  await expect(blankPage).toBeVisible();
  await expect(lastStarter).toBeVisible();
  const blankBox = (await blankPage.boundingBox())!;
  const starterBox = (await lastStarter.boundingBox())!;
  expect(blankBox.height, "/app/preferences Or start from a blank page height").toBeGreaterThanOrEqual(44);
  expect(blankBox.y, "/app/preferences Or start from a blank page must not overlap starter list").toBeGreaterThanOrEqual(starterBox.y + starterBox.height - 0.5);
});

async function assertConnectAndChromeTouchTargets(page: Page, engineLabel: string) {
  await audit(page, "/connect");

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `${engineLabel} /connect horizontal overflow`).toBeLessThanOrEqual(0);

  // /connect AwaySection scheduler links (all 6) measure >= 44x44
  const awayLinks = page.locator("section[aria-labelledby='away-h'] ul a");
  await expect(awayLinks).toHaveCount(6);
  const awayBoxes = await awayLinks.evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { text: (el.textContent ?? "").trim(), width: r.width, height: r.height };
    }),
  );
  for (const link of awayBoxes) {
    expect(link.width, `${engineLabel} /connect AwaySection "${link.text}" width`).toBeGreaterThanOrEqual(44);
    expect(link.height, `${engineLabel} /connect AwaySection "${link.text}" height`).toBeGreaterThanOrEqual(44);
  }

  // Global footer links (Connect, Ideas, Privacy, Terms, Feedback) measure >= 44x44
  const footerLinks = page.locator("footer nav[aria-label='Footer'] a.footer-link");
  await expect(footerLinks).toHaveCount(5);
  const footerBoxes = await footerLinks.evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { text: (el.textContent ?? "").trim(), width: r.width, height: r.height };
    }),
  );
  for (const link of footerBoxes) {
    expect(link.width, `${engineLabel} footer "${link.text}" width`).toBeGreaterThanOrEqual(44);
    expect(link.height, `${engineLabel} footer "${link.text}" height`).toBeGreaterThanOrEqual(44);
  }

  // Global .skip-link measures >= 44x44 when focused
  const skipLink = page.locator("a.skip-link");
  await expect(skipLink).toHaveCount(1);
  await skipLink.focus();
  const skipBox = (await skipLink.boundingBox())!;
  expect(skipBox.width, `${engineLabel} .skip-link width`).toBeGreaterThanOrEqual(44);
  expect(skipBox.height, `${engineLabel} .skip-link height`).toBeGreaterThanOrEqual(44);
}

test("/connect scheduler links, footer links, and skip-link meet 44x44 touch targets @phone-only", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await assertConnectAndChromeTouchTargets(page, "Chromium");
});

test("/connect scheduler links, footer links, and skip-link meet 44x44 touch targets in WebKit iPhone", async ({}, info) => {
  let why = "";
  const engine = await webkit.launch({ channel: "" }).catch((e: Error) => ((why = e.message.split("\n")[0]), null));
  if (!engine && !/Executable doesn't exist|playwright install/i.test(why)) throw new Error(`WebKit did not start: ${why}`);
  if (!engine && process.env.E2E_REQUIRE_WEBKIT) throw new Error(`WebKit is required here and did not start: ${why}`);
  test.skip(!engine, "Playwright's WebKit is not installed here");
  const ctx = await engine!.newContext({
    baseURL: info.project.use.baseURL,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    colorScheme: "dark",
    reducedMotion: "reduce",
    extraHTTPHeaders: { "x-wantmcp-check": "1" },
  });
  const page = await ctx.newPage();
  try {
    await assertConnectAndChromeTouchTargets(page, "WebKit");
  } finally {
    await engine!.close();
  }
});

test("/connect, /themes/doc, and /explorations/redesigning-the-looks mobile links meet 44px touch targets @phone-only", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  const assertTap44AfterHeight = async (locator: import("@playwright/test").Locator, label: string) => {
    const count = await locator.count();
    expect(count, `${label}: expected at least one link`).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const el = locator.nth(i);
      await expect(el, `${label} #${i}`).toHaveClass(/\btap-44\b/);
      const afterH = await el.evaluate((node) => parseFloat(getComputedStyle(node, "::after").height));
      expect(afterH, `${label} #${i} ::after height`).toBeGreaterThanOrEqual(44);
    }
  };

  const assertNoTapOverlap = async (locator: import("@playwright/test").Locator, label: string) => {
    const boxes = await locator.evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        const after = getComputedStyle(el, "::after");
        const ah = after.content !== "none" && after.position === "absolute" ? parseFloat(after.height) || r.height : r.height;
        const h = Math.max(r.height, ah);
        const cy = (r.top + r.bottom) / 2;
        return {
          text: (el.textContent ?? "").replace(/\s+/g, " ").trim(),
          top: cy - h / 2,
          bottom: cy + h / 2,
          left: r.left,
          right: r.right,
        };
      }),
    );
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i], b = boxes[j];
        const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        expect(ox <= 1 || oy <= 1, `${label}: "${a.text}" and "${b.text}" hit boxes overlap (ox=${ox.toFixed(1)}, oy=${oy.toFixed(1)})`).toBe(true);
      }
    }
  };

  // /connect: download our skill, .app-links a, /llms.txt, Build with The Want MCP, Account › API-key routine agents
  await page.goto("/connect");
  const connectMain = page.getByRole("main");
  await assertTap44AfterHeight(connectMain.locator("a", { hasText: "download our skill" }), "/connect download our skill");
  await assertTap44AfterHeight(connectMain.locator(".app-links a"), "/connect .app-links a");
  await assertTap44AfterHeight(connectMain.locator('a[href="/llms.txt"]'), "/connect /llms.txt");
  await assertTap44AfterHeight(connectMain.locator("a", { hasText: "Build with The Want MCP" }), "/connect Build with The Want MCP");
  await assertTap44AfterHeight(connectMain.locator("a", { hasText: "Account › API-key routine agents" }), "/connect Account › API-key routine agents");

  // /connect?app=chatgpt: .app-links a and #for-agents summary vs /llms.txt have no tap-box overlap
  await page.goto("/connect?app=chatgpt");
  await assertNoTapOverlap(page.locator(".app-links a"), "/connect?app=chatgpt .app-links");
  await assertNoTapOverlap(page.locator('#for-agents summary, #for-agents a[href="/llms.txt"]'), "/connect?app=chatgpt #for-agents");

  // /connect?app=codex: opened Source: links have no tap-box overlap
  await page.goto("/connect?app=codex");
  await page.locator("#steps details summary", { hasText: "Details and troubleshooting" }).click();
  await assertNoTapOverlap(page.locator("#steps details a.tap-44"), "/connect?app=codex Source:");

  // /themes/doc: Links source links and AcceptedAnswer "See it with comments" (with vertical clearance)
  await page.goto("/themes/doc");
  await assertTap44AfterHeight(page.locator("ul.tap-44-list a"), "/themes/doc Links source link");
  await assertTap44AfterHeight(page.locator(".accepted-answer a", { hasText: "See it with comments" }), "/themes/doc AcceptedAnswer See it with comments");
  const acceptedClearance = await page.locator(".accepted-answer").first().evaluate((card) => {
    const boxOf = (el: Element) => {
      const r = el.getBoundingClientRect();
      const after = getComputedStyle(el, "::after");
      const ah = after.content !== "none" && after.position === "absolute" ? parseFloat(after.height) || r.height : r.height;
      const h = Math.max(r.height, ah);
      const cy = (r.top + r.bottom) / 2;
      return { top: cy - h / 2, bottom: cy + h / 2 };
    };
    const linkBoxes = [...card.querySelectorAll("ul.tap-44-list a")].map(boxOf);
    const commentBox = boxOf(card.querySelector("p.tap-44-row a")!);
    return {
      lastLinkBottom: linkBoxes[linkBoxes.length - 1].bottom,
      commentsTop: commentBox.top,
    };
  });
  expect(
    acceptedClearance.lastLinkBottom,
    `/themes/doc .accepted-answer last link ::after bottom (${acceptedClearance.lastLinkBottom}) vs comments ::after top (${acceptedClearance.commentsTop})`,
  ).toBeLessThanOrEqual(acceptedClearance.commentsTop + 0.5);

  // /explorations/redesigning-the-looks: visible .ex-open links >= 44x44, and footer links carry .tap-44 with ::after >= 44
  await page.goto("/explorations/redesigning-the-looks");
  const exOpenBoxes = await page.locator("a.ex-open").evaluateAll((els) =>
    els
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
      })
      .map((el) => {
        const r = el.getBoundingClientRect();
        return { text: (el.textContent ?? "").trim(), width: r.width, height: r.height };
      }),
  );
  expect(exOpenBoxes.length, "/explorations/redesigning-the-looks: expected visible .ex-open links").toBeGreaterThan(0);
  for (const link of exOpenBoxes) {
    expect(link.width, `/explorations/redesigning-the-looks .ex-open "${link.text}" width`).toBeGreaterThanOrEqual(44);
    expect(link.height, `/explorations/redesigning-the-looks .ex-open "${link.text}" height`).toBeGreaterThanOrEqual(44);
  }
  await assertTap44AfterHeight(page.locator(".essay-end a", { hasText: "Layouts and themes" }), "/explorations/redesigning-the-looks Layouts and themes");
  await assertTap44AfterHeight(page.locator(".essay-end a", { hasText: "other explorations" }), "/explorations/redesigning-the-looks other explorations");
});
