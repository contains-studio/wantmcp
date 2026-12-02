import { expect, test } from "@playwright/test";
import { freshEmail, resetMock, signIn } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

test("the mark offers six palettes and follows the device until a choice is made", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Choose a color palette" });
  await trigger.hover();
  await expect(page.locator(".mark-swatches button")).toHaveCount(6);
  await expect(page.getByRole("button", { name: "Dark", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(page.locator(".mark-tray")).toBeHidden();
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", /.+/);
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe("rgb(28, 29, 32)");
});

test("appearance is set on the account page the moment it's picked, saved to the account", async ({ page }) => {
  await signIn(page, freshEmail("appearance"));
  await page.goto("/app/account");
  const section = page.locator("section[aria-labelledby='appearance-h']");
  await expect(section.getByRole("radio", { name: "Match device" })).toBeChecked();
  await expect(section.getByRole("button", { name: "Save" })).toHaveCount(0);
  await section.getByRole("radio", { name: "Dark" }).check();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(section.getByText("Appearance saved.")).toBeAttached();
  // The first document after navigation already carries the saved account preference.
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.goto("/app/account");
  await section.getByRole("radio", { name: "Match device" }).check();
  await expect(section.getByText("Appearance saved.")).toBeAttached();
  await page.reload();
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", /.+/);
});

test("a choice saved by the old toggle is still honoured", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "wm_theme", value: "light", url: baseURL! }]);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("a personal palette and display mode follow the account across browsers and stay private", async ({ page, browser, baseURL }) => {
  const email = freshEmail("palette");
  await signIn(page, email);
  await page.goto("/app/account");
  const section = page.getByRole("region", { name: "Appearance" });
  await section.getByRole("radio", { name: "Market Pad" }).check();
  await expect(page.locator("html")).toHaveAttribute("data-account-theme", "market-pad");
  await expect(section.getByRole("radio", { name: "Dark", exact: true })).toBeEnabled();
  await section.getByRole("radio", { name: "Dark", exact: true }).check();
  await expect(section.getByText("Appearance saved.")).toBeAttached();

  const fresh = await browser.newContext({ baseURL, colorScheme: "light" });
  const other = await fresh.newPage();
  await signIn(other, email);
  const account = await other.request.get("/app/account");
  expect(await account.text()).toMatch(/<html[^>]*data-theme="dark"[^>]*data-account-theme="market-pad"/);
  await other.goto("/app");
  await expect(other.locator("body")).toHaveCSS("background-color", "rgb(32, 31, 28)");
  await signIn(other, freshEmail("different-account"));
  await other.goto("/app/account");
  await expect(other.getByRole("radio", { name: "Stickerbook" })).toBeChecked();
  await expect(other.getByRole("radio", { name: "Match device" })).toBeChecked();
  await fresh.close();
});

test("the appearance form works without JavaScript and saved cards have no colored rail", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await signIn(page, "demo@example.com");
  await page.goto("/app/account");
  const section = page.getByRole("region", { name: "Appearance" });
  await section.getByRole("radio", { name: "Project Tabs" }).check();
  await section.getByRole("radio", { name: "Light", exact: true }).check();
  await section.getByRole("button", { name: "Save appearance" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-account-theme", "project-tabs");
  await page.goto("/app");
  await expect(page.locator(".list-cover").first()).toHaveCSS("border-inline-start-width", "0px");
  await ctx.close();
});

test("the header palette applies immediately and survives navigation and reload @phone", async ({ page, isMobile }) => {
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Choose a color palette" });
  const palettes = [
    ["Grape Soda", "grape-soda", "dark", "rgb(38, 19, 45)"],
    ["Cobalt", "cobalt", "dark", "rgb(16, 26, 54)"],
    ["Firefly", "firefly", "dark", "rgb(17, 41, 32)"],
    ["Aqua Splash", "aqua-splash", "light", "rgb(241, 249, 247)"],
    ["Dark", "stickerbook", "dark", "rgb(28, 29, 32)"],
    ["Light", "stickerbook", "light", "rgb(252, 248, 237)"],
  ] as const;
  if (isMobile) await trigger.tap();
  else await trigger.hover();
  await page.locator(".mark-swatches button").last().evaluate((el) =>
    Promise.all(el.getAnimations().map((a) => a.finished.catch(() => {}))),
  );
  // Toggling between themes keeps the fan open until the user moves away or clicks elsewhere.
  for (const [name, theme, mode, background] of palettes) {
    const swatch = page.getByRole("button", { name, exact: true });
    const saved = page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname.startsWith("/theme") && r.ok());
    if (isMobile) await swatch.tap();
    else await swatch.click();
    await expect(page.locator(".mark-tray")).toBeVisible();
    await expect(swatch).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("html")).toHaveAttribute("data-account-theme", theme);
    await expect(page.locator("html")).toHaveAttribute("data-theme", mode);
    await expect(page.locator("body")).toHaveCSS("background-color", background);
    await saved;
  }
  if (isMobile) {
    const fan = (await page.locator(".mark-swatches").boundingBox())!;
    await page.touchscreen.tap(Math.round(fan.x + fan.width + 24), Math.round(fan.y + 40));
  } else {
    await page.mouse.move(700, 400);
  }
  await expect(page.locator(".mark-tray")).toBeHidden();

  let [finalName, finalTheme, finalMode, finalBg] = palettes[palettes.length - 1];
  if (!isMobile) {
    await trigger.hover();
    await page.locator(".mark-swatches button").last().evaluate((el) =>
      Promise.all(el.getAnimations().map((a) => a.finished.catch(() => {}))),
    );
    [finalName, finalTheme, finalMode, finalBg] = palettes[3];
    const saved = page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname.startsWith("/theme") && r.ok());
    await page.getByRole("button", { name: finalName, exact: true }).click();
    await expect(page.locator(".mark-tray")).toBeVisible();
    await saved;
    await page.locator("main h1").first().click();
    await expect(page.locator(".mark-tray")).toBeHidden();
    await expect(page.locator("body")).toHaveCSS("background-color", finalBg);
  }

  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Connect" }).click();
  await expect(page).toHaveURL(/\/connect$/);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-account-theme", finalTheme);
  await expect(page.locator("html")).toHaveAttribute("data-theme", finalMode);
  await expect(page.locator("body")).toHaveCSS("background-color", finalBg);
  await page.getByRole("link", { name: "The Want MCP, home" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("the keyboard palette picker saves the same preferences as Account", async ({ page, browser, baseURL }) => {
  const email = freshEmail("mark-palette");
  await signIn(page, email);
  await page.goto("/app");
  const trigger = page.getByRole("button", { name: "Choose a color palette" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Light", exact: true })).toBeFocused();
  await page.getByRole("button", { name: "Grape Soda", exact: true }).focus();
  let saved = page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname.startsWith("/theme") && r.ok());
  await page.keyboard.press("Space");
  await expect(page.locator(".mark-tray")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-account-theme", "grape-soda");
  await saved;
  await page.getByRole("button", { name: "Aqua Splash", exact: true }).focus();
  saved = page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname.startsWith("/theme") && r.ok());
  await page.keyboard.press("Space");
  await expect(page.locator(".mark-tray")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-account-theme", "aqua-splash");
  await saved;
  await page.keyboard.press("Escape");
  await expect(page.locator(".mark-tray")).toBeHidden();
  await expect(trigger).toBeFocused();
  const fresh = await browser.newContext({ baseURL, colorScheme: "light" });
  const other = await fresh.newPage();
  await signIn(other, email);
  await other.goto("/app/account");
  await expect(other.getByRole("radio", { name: "Aqua Splash", exact: true })).toBeChecked();
  await expect(other.getByRole("radio", { name: "Light", exact: true })).toBeChecked();
  await expect(other.locator("body")).toHaveCSS("background-color", "rgb(241, 249, 247)");
  await fresh.close();
});

test("without JavaScript the mark picker returns to the page in the chosen palette", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL, javaScriptEnabled: false });
  try {
    const page = await ctx.newPage();
    await page.goto("/connect?app=claude");
    await page.getByRole("button", { name: "Choose a color palette" }).click();
    await page.getByRole("button", { name: "Cobalt", exact: true }).click();
    await expect(page).toHaveURL(/\/connect\?app=claude$/);
    await expect(page.locator("html")).toHaveAttribute("data-account-theme", "cobalt");
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(16, 26, 54)");
  } finally {
    await ctx.close();
  }
});

test("the six leaves share a hinge and expose each palette name at phone and desktop widths", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const trigger = page.getByRole("button", { name: "Choose a color palette" });
    await trigger.focus();
    await page.keyboard.press("Enter");
    const leaves = await page.locator(".mark-swatches").evaluate((fan) => {
      const pin = fan.querySelector<SVGPathElement>(".mark-pin path")!.getBoundingClientRect();
      const pinX = pin.x + pin.width / 2;
      const pinY = pin.y + pin.height / 2;
      return [...fan.querySelectorAll<HTMLButtonElement>("button")].map((leaf) => {
        const svg = leaf.querySelector<SVGSVGElement>(".mark-leaf-face")!;
        const matrix = svg.getScreenCTM()!;
        // The first stripe starts at 20% of the 256-unit face. Its pointed end is at x=1.
        const midpoint = new DOMPoint((1 + 256 * .2) / 2, 28).matrixTransform(matrix);
        const label = leaf.querySelector(".mark-leaf-name")!.getBoundingClientRect();
        const hit = document.elementFromPoint(label.x + label.width / 2, label.y + label.height / 2);
        const outline = svg.querySelector("path")!;
        const length = outline.getTotalLength();
        const contour = Array.from({ length: 128 }, (_, i) => outline.getPointAtLength(length * i / 128).matrixTransform(matrix));
        return {
          name: leaf.value,
          selectable: leaf.contains(hit),
          hingeError: Math.hypot(midpoint.x - pinX, midpoint.y - pinY),
          angle: Math.atan2(matrix.b, matrix.a) * 180 / Math.PI,
          withinViewport: contour.every(({ x, y }) => x >= 0 && x <= innerWidth && y >= 0 && y <= innerHeight),
          motion: getComputedStyle(leaf).animationName,
        };
      });
    });
    expect(leaves).toHaveLength(6);
    const front = leaves[0]!;
    expect(front.angle).toBeCloseTo(7);
    expect(leaves.at(-1)!.angle - front.angle).toBeCloseTo(76);
    for (const leaf of leaves) {
      expect(leaf.hingeError, leaf.name).toBeLessThan(.5);
      expect(leaf.withinViewport && leaf.selectable, leaf.name).toBe(true);
      expect(leaf.motion).toBe("none");
    }
    await page.keyboard.press("Escape");
  }
});

test("opening the fan swings full-size leaves away from one stack @phone", async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/", { waitUntil: "networkidle" });
  const trigger = page.getByRole("button", { name: "Choose a color palette" });
  if (isMobile) await trigger.tap();
  else await trigger.hover();
  const { revealAnimationName, leafDurations, positions } = await page.locator(".mark-swatches").evaluate((fan) => {
    const reveal = fan.getAnimations()[0] as CSSAnimation | undefined;
    const leaves = [...fan.querySelectorAll("button")];
    const swings = leaves.map((leaf) => leaf.getAnimations()[0]!);
    swings.forEach((swing) => swing.pause());
    return {
      revealAnimationName: reveal?.animationName ?? null,
      leafDurations: swings.map((swing) => Number(swing.effect?.getTiming().duration ?? 0)),
      positions: [0, 400, 1700].map((time) => {
        swings.forEach((swing) => { swing.currentTime = time; });
        return leaves.map((leaf) => {
          const m = new DOMMatrix(getComputedStyle(leaf).transform);
          return { angle: Math.atan2(m.b, m.a) * 180 / Math.PI, scale: Math.hypot(m.a, m.b) };
        });
      }),
    };
  });
  expect(revealAnimationName).toBe("fan-reveal");
  for (const duration of leafDurations) expect(duration).toBeGreaterThanOrEqual(900);
  const [stack, opening, spread] = positions;
  for (const leaf of stack!) expect(leaf.angle).toBeCloseTo(83);
  expect(opening![0]!.angle).toBeGreaterThan(25);
  expect(opening![0]!.angle).toBeLessThan(opening![1]!.angle - 5);
  expect(opening!.at(-1)!.angle).toBeCloseTo(83);
  expect(spread!.at(-1)!.angle - spread![0]!.angle).toBeCloseTo(76);
  for (const leaf of positions.flat()) expect(leaf.scale).toBeCloseTo(1);
  await expect(page.locator(".mark-picker audio")).toHaveCount(0);
});
