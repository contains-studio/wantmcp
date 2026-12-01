import { expect, test, type Page } from "@playwright/test";
import { DEMO, freshEmail, resetMock, signIn } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

async function savePreference(page: Page, title: string, body = "Size M.") {
  const res = await page.request.post("/app/preferences", {
    form: { intent: "save", title, body, description: "" },
    headers: { origin: new URL(page.url()).origin },
    maxRedirects: 0,
  });
  return res.status();
}

test("first run: one line of why, three starters that open the editor with an example, then saved with the next step", async ({ page }) => {
  await signIn(page, freshEmail("skills-first"));
  await page.goto("/app/preferences");
  await expect(page.getByRole("heading", { level: 1, name: "Preferences" })).toBeVisible();
  await expect(page.getByText("Tell your agents once how you like things done")).toBeVisible();
  await expect(page.getByText("Only agents you connect read these.")).toHaveCount(1);
  for (const name of ["How I shop", "Gifts for my family", "How to ask me things"]) await expect(page.getByRole("link", { name })).toBeVisible();
  await page.getByRole("link", { name: "How I shop" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "New preference" })).toBeVisible();
  await expect(page.getByLabel("Title")).toHaveValue("How I shop");
  // The starter's text is grey example text, not saved as yours (review D1); Save waits for something written.
  const box = page.getByLabel("Instructions");
  await expect(box).toHaveValue("");
  await expect(box).toHaveAttribute("placeholder", /^For example:[^]*Ask me before anything over \$200\./);
  await expect(page.getByRole("button", { name: "Save" })).toBeDisabled();
  // Something written by hand is enough to save; emptied again, Save waits again.
  await box.fill("Mom likes tea.");
  await expect(page.getByRole("button", { name: "Save" })).toBeEnabled();
  await box.fill("");
  await expect(page.getByRole("button", { name: "Save" })).toBeDisabled();
  await expect(page.getByLabel("When should agents use it? (optional)")).toHaveValue("Whenever you shop for me");
  await page.getByRole("button", { name: "Start from the example" }).click();
  await expect(box).toHaveValue(/Ask me before anything over \$200\./);
  await expect(box).toBeFocused();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("status")).toContainText("Saved. Your agents get it the next time they start work.");
  // No agent yet: the way to connect one.
  await expect(page.getByRole("status").getByRole("link", { name: "Connect one" })).toHaveAttribute("href", "/connect");
  await expect(page.getByRole("heading", { level: 2, name: "How I shop" })).toBeVisible();
});

test("edit a preference, turn it off (it stays, visibly off), then delete it", async ({ page }) => {
  await signIn(page, freshEmail("skills-edit"));
  await page.goto("/app/preferences");
  expect(await savePreference(page, "How to ask me things", "One question at a time.")).toBe(302);
  await page.goto("/app/preferences");
  await page.getByRole("link", { name: "How to ask me things" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Edit preference" })).toBeVisible();
  await page.getByLabel("Instructions").fill("One question at a time, with answers I can tap.");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("One question at a time, with answers I can tap.")).toBeVisible();
  const toggle = page.getByRole("switch", { name: /How to ask me things/ });
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  const post = page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname.startsWith("/app/preferences") && r.ok());
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await expect(page.getByText("Off: agents don't get it")).toBeVisible();
  await post;
  await page.reload();
  await expect(page.getByRole("switch", { name: /How to ask me things/ })).toHaveAttribute("aria-checked", "false");
  await page.getByRole("link", { name: "How to ask me things" }).click();
  await page.getByText("Delete preference…").click();
  await page.getByRole("button", { name: "Yes, delete it" }).click();
  await expect(page.getByRole("link", { name: "How I shop" })).toBeVisible(); // back to the starters
});

test("the cap: 20 preferences, then a plain sentence and no New preference", async ({ page }) => {
  await signIn(page, freshEmail("skills-cap"));
  await page.goto("/app/preferences");
  for (let i = 1; i <= 20; i++) expect(await savePreference(page, `Preference ${i}`)).toBe(302);
  await page.goto("/app/preferences");
  await expect(page.getByRole("link", { name: "New preference" })).toHaveCount(0);
  await expect(page.getByText("You have 20 preferences. Delete one to add another.")).toBeVisible();
  // A 21st (an old tab, a second device) gets the rewritten sentence in preferences copy.
  const res = await page.request.post("/app/preferences", { form: { intent: "save", title: "One more", body: "x" }, headers: { origin: new URL(page.url()).origin } });
  expect(res.status()).toBe(429);
  const body = await res.text();
  expect(body).toContain("You have 20 preferences. Delete one to add another.");
  expect(body).not.toContain("You have 20 skills");
});

test("an existing person's preferences: on, off, and the tab row stays one row on a phone @phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, DEMO);
  await page.goto("/app/preferences");
  await expect(page.getByRole("switch", { name: "How I shop: on" })).toBeVisible();
  await expect(page.getByRole("switch", { name: "Gifts for my family: off" })).toBeVisible();
  const tabs = page.getByRole("navigation", { name: "View" }).getByRole("link");
  // Agents pillar: Connect | Preferences (plus Routines when launched) fit one row on a phone.
  await expect(tabs).toHaveText(["Connect", "Preferences"]);
  await expect(tabs.nth(1)).toHaveAttribute("aria-current", "page");
  // The header marks the section ("Agents"); the tab marks the page.
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Agents" })).toHaveAttribute("aria-current", "true");
  const tops = await tabs.evaluateAll((els) => [...new Set(els.map((e) => Math.round(e.getBoundingClientRect().top)))]);
  expect(tops.length).toBe(1);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("Connect | Preferences | Routines fits one row with zero overflow on 360px and 390px phones @phone", async ({ page }) => {
  await signIn(page, "routines@example.com");
  for (const width of [360, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/app/preferences");
    const tabs = page.getByRole("navigation", { name: "View" }).getByRole("link");
    await expect(tabs).toHaveText(["Connect", "Preferences", "Routines"]);
    const tops = await tabs.evaluateAll((els) => [...new Set(els.map((e) => Math.round(e.getBoundingClientRect().top)))]);
    expect(tops.length, `${width}px tab rows`).toBe(1);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `${width}px overflow`).toBeLessThanOrEqual(0);
  }
});

test("the editor on a phone: the instructions grow, nothing scrolls inside, Save stays reachable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, freshEmail("skills-long"));
  await page.goto("/app/preferences?new=blank");
  // Writing one: the intro steps aside so the form starts in the top half of a phone.
  await expect(page.getByText(/Tell your agents once/)).toHaveCount(0);
  expect((await page.getByLabel("Title").boundingBox())!.y).toBeLessThan(844 / 2);
  const long = Array.from({ length: 60 }, (_, i) => `Line ${i + 1}: a standing instruction about sizes, stores or budgets.`).join("\n");
  await page.getByLabel("Title").fill("A long one");
  await page.getByLabel("Instructions").fill(long);
  const box = page.getByLabel("Instructions");
  const scroll = await box.evaluate((el) => el.scrollHeight - el.clientHeight);
  expect(scroll).toBeLessThanOrEqual(2);
  // Save sits on the bottom of the screen while typing in the middle of a long text.
  await box.evaluate((el) => el.scrollIntoView({ block: "center" }));
  const save = await page.getByRole("button", { name: "Save" }).boundingBox();
  expect(save!.y + save!.height).toBeLessThanOrEqual(844);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("status")).toContainText("Saved.");
});

test("Preferences is private: signed out, it asks you to sign in", async ({ page }) => {
  await page.goto("/app/preferences");
  await expect(page).toHaveURL(/\/login\?next=%2Fapp%2Fpreferences/);
});

test("/app/skills redirects cleanly to /app/preferences preserving query params, signed out and signed in", async ({ page }) => {
  // Signed out: 302 directly to /login?next=/app/preferences... with private, no-store.
  for (const [from, expectedNext] of [
    ["/app/skills", "/app/preferences"],
    ["/app/skills?new=shop", "/app/preferences?new=shop"],
    ["/app/skills?edit=skl_shop", "/app/preferences?edit=skl_shop"],
  ] as const) {
    const res = await page.request.get(from, { maxRedirects: 0 });
    expect(res.status(), from).toBe(302);
    expect(res.headers()["location"], from).toBe(`/login?next=${encodeURIComponent(expectedNext)}`);
    expect(res.headers()["cache-control"], from).toMatch(/private.*no-store|no-store.*private/);
  }

  // Signed in: 302 directly to /app/preferences... with private, no-store.
  await signIn(page, DEMO);
  for (const [from, expectedTo] of [
    ["/app/skills", "/app/preferences"],
    ["/app/skills?new=shop", "/app/preferences?new=shop"],
    ["/app/skills?edit=skl_shop", "/app/preferences?edit=skl_shop"],
  ] as const) {
    const res = await page.request.get(from, { maxRedirects: 0 });
    expect(res.status(), from).toBe(302);
    expect(res.headers()["location"], from).toBe(expectedTo);
    expect(res.headers()["cache-control"], from).toMatch(/private.*no-store|no-store.*private/);
  }
});
