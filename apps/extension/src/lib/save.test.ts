import assert from "node:assert/strict";
import { test } from "node:test";
import { ApiError, type Field } from "./api.ts";
import { buildDraft } from "./draft.ts";
import { entryBody, itemBody, problem, save, type Draft } from "./save.ts";
import type { PageData } from "../reader/types.ts";

const product: PageData = {
  url: "https://shop.example/p/lamp",
  title: "Arc lamp | Brightline",
  site: "Brightline",
  selection: "",
  lang: "en-US",
  product: { name: "Arc lamp", images: ["https://cdn.example/a.jpg"], price: "49.99", currency: "USD", brand: "", retailer: "Brightline", url: "https://shop.example/p/lamp", source: "json-ld" },
  images: ["https://cdn.example/a.jpg", "https://cdn.example/b.jpg"],
};
const article: PageData = { url: "https://energy.example/guides/cold", title: "Heat pumps in the cold", site: "energy.example", selection: "COP above 2 at −15°C", lang: "en", product: null, images: [] };
const now = new Date("2026-12-02T22:00:00Z");

test("shopping: the want and its product, a price left as read says it came from the page", () => {
  const d = buildDraft("shopping", product, null);
  assert.deepEqual([d.text, d.price, d.currency, d.images, d.retailer, d.productUrl], ["Arc lamp", "49.99", "USD", ["https://cdn.example/a.jpg"], "Brightline", "https://shop.example/p/lamp"]);
  assert.deepEqual(itemBody(d, []), { text: "Arc lamp" });
  assert.deepEqual(entryBody(d, now), {
    title: "Arc lamp", product_url: "https://shop.example/p/lamp", retailer: "Brightline", image_url: "https://cdn.example/a.jpg",
    price: "49.99", currency: "USD", price_source: "retailer_page", price_source_url: "https://shop.example/p/lamp", price_checked_at: "2026-12-02T22:00:00.000Z",
  });
  const edited: Draft = { ...d, price: "45.00", images: [], notes: "Must fit the shelf" };
  assert.deepEqual(itemBody(edited, []), { text: "Arc lamp", details: "Must fit the shelf" });
  const e = entryBody(edited, now);
  assert.equal(e.price_source, "user");
  assert.equal(e.image_url, undefined);
  assert.equal(e.price_source_url, undefined);
});

test("tasks: the selection or title, the page in the details, a due date at the end of the day", () => {
  const d = { ...buildDraft("tasks", { ...article, selection: "" }, { what: "selection", tabId: 1, selection: " Book  the survey ", at: 0 }), due: "2026-12-10", notes: "Ask about Saturdays" };
  assert.deepEqual(itemBody(d, []), { text: "Book the survey", details: "Ask about Saturdays\n\nhttps://energy.example/guides/cold", due_at: "2026-12-10T23:59:59Z" });
  assert.equal(buildDraft("tasks", article, null).text, "COP above 2 at −15°C", "the page's own selection when nothing was right-clicked");
});

test("research: the person writes the question; the selection and its page go in the details", () => {
  const d = { ...buildDraft("research", article, null), text: "Do heat pumps work below −10°C?" };
  assert.equal(buildDraft("research", article, null).text, "");
  assert.deepEqual(itemBody(d, []), { text: "Do heat pumps work below −10°C?", details: "From energy.example/guides/cold: “COP above 2 at −15°C”" });
});

test("a right-clicked link is about the linked page: its address and words, nothing read from this page", () => {
  const d = buildDraft("shopping", product, { what: "link", tabId: 1, linkUrl: "https://other.example/p/chair?utm_source=x", linkText: "Oak chair", at: 0 });
  assert.deepEqual([d.text, d.productUrl, d.price, d.images, d.retailer], ["Oak chair", "https://other.example/p/chair", "", [], "other.example"]);
});

test("pictures: the product's own ticked at the start, a right-clicked one first; the first is the main one", () => {
  const clicked = buildDraft("shopping", product, { what: "image", tabId: 1, imageUrl: "https://cdn.example/b.jpg", at: 0 });
  assert.deepEqual(clicked.images, ["https://cdn.example/b.jpg", "https://cdn.example/a.jpg"]);
  const e = entryBody(clicked, now);
  assert.equal(e.image_url, "https://cdn.example/b.jpg");
  assert.deepEqual(e.images, ["https://cdn.example/a.jpg"]);
  const noData = buildDraft("shopping", { ...product, product: { ...product.product!, images: [] } }, null);
  assert.deepEqual(noData.images, ["https://cdn.example/a.jpg"], "without product data, the page's first picture");
  assert.equal(entryBody({ ...noData, images: [] }, now).images, undefined);
  const many = { ...noData, images: Array.from({ length: 12 }, (_, i) => `https://cdn.example/${i}.jpg`) };
  assert.equal((entryBody(many, now).images as string[]).length, 8, "the main one and 8 more, the server's limit");
});

test("the list's own fields: typed values sent by kind, empty ones left out, a bad number named", () => {
  const defs: Field[] = [{ key: "Room", type: "choice", options: ["Office"] }, { key: "Budget", type: "number", options: [] }, { key: "Need by", type: "date", options: [] }];
  const d = { ...buildDraft("shopping", product, null), fields: { Room: "Office", Budget: "1,200", "Need by": "" } };
  assert.deepEqual(itemBody(d, defs).fields, { Room: "Office", Budget: 1200 });
  assert.equal(problem({ ...d, fields: { Budget: "lots" } }, defs), "Budget is a number");
});

test("what stops Add", () => {
  const d = buildDraft("shopping", product, null);
  assert.equal(problem(d, []), null);
  assert.equal(problem({ ...d, text: " " }, []), "Name what you want");
  assert.equal(problem({ ...d, productUrl: "" }, []), "This page has no https address to save");
  assert.equal(problem({ ...d, price: "about 40" }, []), "The price is a number, like 649.00");
  assert.equal(problem({ ...d, currency: "" }, []), "Add the currency, like USD");
  assert.equal(problem(buildDraft("research", article, null), []), "Write the question");
});

test("save: one call with the entry; an older server gets a second call, and the want goes if that fails", async () => {
  const log: string[] = [];
  const d = buildDraft("shopping", product, null);
  const oneCall = {
    addItem: async (_l: string, b: Record<string, unknown>) => (log.push(`item ${b.entry ? "with entry" : "alone"}`), { id: "itm_1", list_id: "l", url: "u", text: "Arc lamp", entry: { id: "ent_1", item_id: "itm_1", title: "Arc lamp" } }),
    addEntry: async () => (log.push("entry"), { id: "ent_2", item_id: "itm_1", title: "x" }),
    deleteItem: async () => (log.push("delete"), {}),
  };
  assert.equal((await save(oneCall, "l", d, [])).entry?.id, "ent_1");
  assert.deepEqual(log.splice(0), ["item with entry"]);

  const older = { ...oneCall, addItem: async () => (log.push("item"), { id: "itm_1", list_id: "l", url: "u", text: "Arc lamp" }) };
  assert.equal((await save(older, "l", d, [])).entry?.id, "ent_2");
  assert.deepEqual(log.splice(0), ["item", "entry"]);

  const failing = { ...older, addEntry: async () => { throw new ApiError("image_url must be https", 400, "invalid"); } };
  await assert.rejects(save(failing, "l", d, []), /image_url/);
  assert.deepEqual(log.splice(0), ["item", "delete"]);

  const tasks = await save(oneCall, "l", { ...buildDraft("tasks", article, null) }, []);
  assert.equal(tasks.entry, null);
  assert.deepEqual(log.splice(0), ["item alone"]);
});
