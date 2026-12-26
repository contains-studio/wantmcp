import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { DEMO, resetMock, signIn } from "./helpers";

// Each test starts from the mock's seed.
test.beforeEach(resetMock);

/** SPEC 36, files on entries. lst_tasks is private: demo@ owns it, heron@ is a member, lynx@ has nothing to do with it. */
const PDF = { name: "Van quote (final) <b>.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 a quote") };
const text = (name: string, body = "hello") => ({ name, mimeType: "text/plain", buffer: Buffer.from(body) });

/** The first entry on a list that can take a file. Its picker is there once the page is live. */
async function firstEntry(page: Page, list = "lst_tasks") {
  await page.goto(`/l/${list}`);
  const input = page.locator('article input[type="file"][multiple]').first();
  await expect(input).toBeAttached();
  const id = (await input.evaluate((el) => el.closest("article")!.id))!;
  await page.goto(`/l/${list}#${id}`);
  const add = page.locator(`article#${id} input[type="file"][multiple]`);
  await expect(add).toBeAttached();
  return { id, card: page.locator(`article#${id}`), add };
}

test("a writer adds a file, opens it, and takes it off again @phone", async ({ page }) => {
  await signIn(page, DEMO);
  const { card, add } = await firstEntry(page);
  // Until there is one, adding is in the entry's menu.
  await expect(card.getByRole("list", { name: "Files" })).toHaveCount(0);
  await card.getByRole("button", { name: /^More actions/ }).click();
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Add a file" }).click();
  await (await chooser).setFiles(PDF);

  // The name is text, whatever is in it.
  const link = card.getByRole("list", { name: "Files" }).getByRole("link", { name: PDF.name });
  await expect(link).toBeVisible();
  await expect(card.locator(".entry-files")).toContainText("PDF · 16 B");
  await expect(card.locator("progress")).toHaveCount(0);
  const axe = await new AxeBuilder({ page }).include(".entry-files").analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);

  const download = page.waitForEvent("download");
  await link.click();
  expect((await download).suggestedFilename()).toContain("Van quote (final)");

  await add.setInputFiles([text("a.txt"), text("b.txt")]);
  await expect(card.getByRole("list", { name: "Files" }).getByRole("link")).toHaveCount(3);

  await card.getByRole("button", { name: "Remove a.txt" }).click();
  await page.getByRole("button", { name: "Remove file" }).click();
  await expect(card.getByRole("list", { name: "Files" }).getByRole("link")).toHaveCount(2);
});

test("each refusal is one plain sentence, and the entry carries on", async ({ page }) => {
  await signIn(page, DEMO);
  const { card, add } = await firstEntry(page);
  const says = (words: string) => expect(card.getByRole("alert")).toHaveText(words);
  await add.setInputFiles({ name: "page.html", mimeType: "text/html", buffer: Buffer.from("<p>") });
  await says("That kind of file can't be added. Use a PDF, picture, text, CSV, Word or Excel file.");
  await add.setInputFiles({ ...PDF, buffer: Buffer.alloc(10 * 1024 * 1024 + 1) });
  await says("That file is too big. The limit is 10 MB.");
  await add.setInputFiles({ ...PDF, buffer: Buffer.from("not a pdf") });
  await says("That file can't be read: what's inside doesn't match its name.");
  await add.setInputFiles(text("storage-off.txt"));
  await says("Files can't be added, opened or removed right now. Try again later.");
  await card.getByRole("button", { name: "Dismiss storage-off.txt" }).click();
  await expect(card.getByRole("alert")).toHaveCount(0);
  // Six at once: five go, the sixth says why.
  await add.setInputFiles([1, 2, 3, 4, 5, 6].map((n) => text(`${n}.txt`)));
  await says("There are already 5 files here. Remove one to add another.");
  await expect(card.getByRole("list", { name: "Files", exact: true }).getByRole("link")).toHaveCount(5);
  await expect(card.getByRole("button", { name: "Add a file" })).toHaveCount(0);
  // Once the refusal is dismissed, the missing button still has a reason; it goes when there is room again.
  const note = card.getByText("5 files is the most that fit here. Remove one to add another.");
  await expect(note).toHaveCount(0);
  await card.getByRole("button", { name: "Dismiss 6.txt" }).click();
  await expect(note).toBeVisible();
  await card.getByRole("button", { name: "Remove 1.txt" }).click();
  await page.getByRole("button", { name: "Remove file" }).click();
  await expect(note).toHaveCount(0);
  await expect(card.getByRole("button", { name: "Add a file" })).toBeVisible();
});

test("a file of 10 MB dropped on the entry is added whole", async ({ page }) => {
  await signIn(page, DEMO);
  const { card } = await firstEntry(page);
  const data = await page.evaluateHandle(() => {
    const bytes = new Uint8Array(10 * 1024 * 1024).fill(120);
    bytes.set([0x25, 0x50, 0x44, 0x46, 0x2d]);
    const t = new DataTransfer();
    t.items.add(new File([bytes], "ten.pdf", { type: "application/pdf" }));
    return t;
  });
  await card.dispatchEvent("dragover", { dataTransfer: data });
  await expect(card).toHaveAttribute("data-drop", "true");
  await card.dispatchEvent("drop", { dataTransfer: data });
  await expect(card).not.toHaveAttribute("data-drop");
  const link = card.getByRole("link", { name: "ten.pdf" });
  await expect(link).toBeVisible();
  const got = await page.request.get((await link.getAttribute("href"))!);
  expect((await got.body()).length).toBe(10 * 1024 * 1024);
});

test("a private list's file opens only for the people on it, and always as a download", async ({ page, browser }) => {
  await signIn(page, DEMO);
  const { id, card, add } = await firstEntry(page);
  await add.setInputFiles(PDF);
  const href = (await card.getByRole("link", { name: PDF.name }).getAttribute("href"))!;
  expect(href).toMatch(/^\/l\/lst_tasks\/files\//);
  const post = (p: Page, headers = {}) => p.request.post(`/l/lst_tasks/entries/${id}/files`, { headers, multipart: { file: text("x.txt") } });

  for (const [email, status] of [["heron@example.com", 200], ["lynx@example.com", 404], [null, 404]] as const) {
    const context = await browser.newContext({ extraHTTPHeaders: { "x-sharelist-check": "1" } });
    const other = await context.newPage();
    if (email) await signIn(other, email);
    const res = await other.request.get(href);
    expect(res.status(), `${email}`).toBe(status);
    expect(res.headers()["cache-control"]).toBe("private, no-store");
    if (status === 200) {
      expect(res.headers()["content-disposition"]).toMatch(/^attachment;/);
      expect(res.headers()["x-content-type-options"]).toBe("nosniff");
      expect(res.headers()["content-security-policy"]).toContain("sandbox");
    } else {
      expect(await res.text()).not.toContain("quote");
      expect((await post(other)).status()).toBe(email ? 404 : 401);
    }
    await context.close();
  }
  expect((await post(page, { origin: "https://elsewhere.example" })).status()).toBe(403);
});

test("a public list's visitor can open its files and change nothing", async ({ page, browser }) => {
  await signIn(page, DEMO);
  await page.goto("/l/lst_desk2026");
  const card = page.locator("article.entry-card").first();
  await card.locator('input[type="file"][multiple]').setInputFiles(PDF);
  await expect(card.locator(".file-row a")).toHaveCount(1);

  const context = await browser.newContext({ extraHTTPHeaders: { "x-sharelist-check": "1" } });
  const visitor = await context.newPage();
  await visitor.goto("/l/lst_desk2026");
  const files = visitor.locator(".entry-files");
  await expect(files).toHaveCount(1);
  await expect(files.locator("button")).toHaveCount(0);
  await expect(visitor.locator('input[type="file"]')).toHaveCount(0);
  // The product's row says there is one before it is opened.
  await expect(visitor.locator(".sheet-meta").filter({ hasText: "1 file" })).toHaveCount(1);
  expect((await visitor.request.get((await files.locator("a").getAttribute("href"))!)).status()).toBe(200);
  await context.close();
});

test("without JavaScript a file is added by a plain form, and a refusal has a way back", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, extraHTTPHeaders: { "x-sharelist-check": "1" } });
  const page = await context.newPage();
  await signIn(page, DEMO);
  await page.goto("/l/lst_tasks");
  const card = page.locator("article").filter({ has: page.locator('form[action$="/files"]') }).first();
  const id = await card.getAttribute("id");
  const entry = page.locator(`article#${id}`);
  const add = async (file: typeof PDF) => {
    await entry.getByRole("button", { name: /^More actions/ }).click();
    await entry.locator("summary", { hasText: "Add a file" }).click();
    await entry.locator('form[action$="/files"] input').setInputFiles(file);
    await entry.getByRole("button", { name: "Add file" }).click();
  };
  await add(PDF);
  await expect(page).toHaveURL(new RegExp(`/l/lst_tasks#${id}$`));
  await expect(entry.getByRole("link", { name: PDF.name })).toBeVisible();
  await expect(entry.locator(".entry-files").getByRole("button", { name: "Add a file" })).toHaveCount(0);
  await add({ ...PDF, buffer: Buffer.from("not a pdf") });
  await expect(page.getByRole("heading")).toHaveText("That file can't be read: what's inside doesn't match its name.");
  await page.getByRole("link", { name: "Back to the list" }).click();
  await expect(page).toHaveURL(/\/l\/lst_tasks$/);
  await context.close();
});
