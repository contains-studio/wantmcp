import { expect, test } from "@playwright/test";
import { addItem, createList, freshEmail, resetMock, signIn } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

// A fresh ?v= skips the edge cache, so the image is really rendered. A failed render redirects to /og.png.
for (const path of ["/og/home.png", "/og/l/lst_desk2026.png", "/og/for/black-friday-shopping-list.png", "/og/explorations/redesigning-the-looks.png"]) {
  test(`share image renders: ${path}`, async ({ request }) => {
    const res = await request.get(`${path}?v=${Date.now()}`, { maxRedirects: 0 });
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("image/png");
    expect((await res.body()).length).toBeGreaterThan(10_000);
  });
}

test("site shares use the same light card for readers with a dark preference", async ({ request, page, baseURL }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.context().addCookies([{ name: "wm_palette", value: "cobalt", url: baseURL! }]);
  for (const path of ["/", "/connect", "/developers", "/for", "/themes", "/themes/doc", "/privacy", "/terms", "/icon"]) {
    await page.goto(path);
    const image = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect(image).toMatch(/\/og\/home\.png\?v=\d+$/);
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute("content", image!);
    await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute("content", /ShareList at sharelist\.app/);
  }
  const render = await request.get(`/og/home.png?v=${Date.now()}`, { maxRedirects: 0 });
  const fallback = await request.get("/og.png");
  expect(render.status()).toBe(200);
  expect(fallback.status()).toBe(200);
  const image = await render.body();
  expect([image.readUInt32BE(16), image.readUInt32BE(20)]).toEqual([1200, 630]);
  expect(image.equals(await fallback.body())).toBe(true);
});

test("a private list gets the generic share image", async ({ request }) => {
  const res = await request.get(`/og/l/lst_tasks.png?v=${Date.now()}`, { maxRedirects: 0 });
  expect(res.status()).toBe(302);
  expect(res.headers()["location"]).toBe("/og.png");
});

// A title full of markup is drawn as text (Satori turns text into glyph outlines; nothing of it reaches the SVG as
// markup), and the card still renders rather than falling back.
test("a public list whose title looks like markup still gets its own share image", async ({ page, request }) => {
  await signIn(page, freshEmail("og-markup"));
  const id = await createList(page, { format: "Shopping", title: `Tom & Jerry's "<b>gifts</b>" <svg onload=x> & co`, visibility: "Public" });
  // An empty list isn't shown to strangers yet; one want makes it a list.
  await addItem(page, `A <rect/> & "quoted" thing`);
  const res = await request.get(`/og/l/${id}.png?v=${Date.now()}`, { maxRedirects: 0 });
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("image/png");
  expect((await res.body()).length).toBeGreaterThan(10_000);
});

test("public tasks and research lists use format-aware meta descriptions and non-Product JSON-LD", async ({ page }) => {
  // Seeded public tasks list with no custom description.
  await page.goto("/l/lst_feedback");
  const feedbackDesc = (await page.locator('meta[name="description"]').getAttribute("content")) ?? "";
  const feedbackPrefix = feedbackDesc.split(":")[0];
  expect(feedbackPrefix).toMatch(/\btasks?\b/);
  expect(feedbackPrefix).toMatch(/\bupdates?\b/);
  expect(feedbackPrefix).not.toMatch(/\bproducts?\b/i);

  await signIn(page, freshEmail("meta-formats"));
  const origin = new URL(page.url()).origin;

  // Public tasks list with an update entry.
  const tasksId = await createList(page, { format: "Tasks", title: "Public tasks meta check", visibility: "Public" });
  await addItem(page, "Book moving van");
  const taskItemId = (await page.locator('section[id^="itm_"]').first().getAttribute("id"))!;
  const taskEntryRes = await page.request.post(`/l/${tasksId}`, {
    form: { intent: "add-entry", item_id: taskItemId, title: "Quoted two local movers", product_url: "https://example.com/movers" },
    headers: { origin },
  });
  expect(taskEntryRes.ok()).toBe(true);

  await page.goto(`/l/${tasksId}`);
  const tasksDesc = (await page.locator('meta[name="description"]').getAttribute("content")) ?? "";
  expect(tasksDesc).toContain("1 task");
  expect(tasksDesc).toContain("1 update");
  expect(tasksDesc).not.toMatch(/\bproducts?\b/i);
  const tasksLdText = (await page.locator('script[type="application/ld+json"]').textContent()) ?? "";
  expect(tasksLdText).not.toContain('"@type":"Product"');
  const tasksLd = JSON.parse(tasksLdText);
  expect(tasksLd.itemListElement[0].item.itemListElement[0].item).toMatchObject({
    "@type": "Thing",
    name: "Quoted two local movers",
    url: "https://example.com/movers",
  });

  // Public research list with an answer entry.
  const researchId = await createList(page, { format: "Research", title: "Public research meta check", visibility: "Public" });
  await addItem(page, "Does a heat pump work below zero?");
  const researchItemId = (await page.locator('section[id^="itm_"]').first().getAttribute("id"))!;
  const researchEntryRes = await page.request.post(`/l/${researchId}`, {
    form: { intent: "add-entry", item_id: researchItemId, title: "Cold-climate units hold capacity down to -15C" },
    headers: { origin },
  });
  expect(researchEntryRes.ok()).toBe(true);

  await page.goto(`/l/${researchId}`);
  const researchDesc = (await page.locator('meta[name="description"]').getAttribute("content")) ?? "";
  expect(researchDesc).toContain("1 question");
  expect(researchDesc).toContain("1 answer");
  expect(researchDesc).not.toMatch(/\bproducts?\b/i);
  const researchLdText = (await page.locator('script[type="application/ld+json"]').textContent()) ?? "";
  expect(researchLdText).not.toContain('"@type":"Product"');
  const researchLd = JSON.parse(researchLdText);
  expect(researchLd.itemListElement[0].item.itemListElement[0].item).toEqual({
    "@type": "Thing",
    name: "Cold-climate units hold capacity down to -15C",
  });
});
