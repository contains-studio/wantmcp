/**
 * From the popup's form to the server's calls, per kind of list (plan 2.3). Pure apart from `save`, which takes the API.
 */
import type { Api, Entry, Field, Item, ListFormat } from "./api.ts";

export interface Draft {
  format: ListFormat;
  /** The want, the task or the question. */
  text: string;
  /** The person's own words. */
  notes: string;
  /** Tasks: YYYY-MM-DD or "". */
  due: string;
  /** Shopping. */
  price: string;
  currency: string;
  /** The pictures ticked, in order: the first is the main one. */
  images: string[];
  retailer: string;
  productUrl: string;
  /** The price and currency as the page gave them, to tell a read price from one the person typed. */
  pagePrice: string;
  pageCurrency: string;
  /** The page it was added from ("" when not https), and the selection, for the details. */
  pageUrl: string;
  selection: string;
  /** The list's own fields, as typed (strings), by key. */
  fields: Record<string, string>;
}

export const TEXT_MAX = 500;
const TITLE_MAX = 140;
const DETAILS_MAX = 2000;
const RETAILER_MAX = 80;

const clip = (s: string, n: number) => ([...s].length > n ? [...s].slice(0, n - 1).join("") + "…" : s);

/** Research: the selection as a quote with its page, where the person's agents find it. */
export function sourceLine(d: Pick<Draft, "pageUrl" | "selection">): string {
  if (!d.pageUrl) return d.selection ? `“${d.selection}”` : "";
  const where = d.pageUrl.replace(/^https:\/\//, "");
  return d.selection ? `From ${where}: “${d.selection}”` : `From ${where}`;
}

export function details(d: Draft): string {
  const parts = [d.notes.trim()];
  if (d.format === "tasks" && d.pageUrl) parts.push(d.pageUrl);
  if (d.format === "research") parts.push(sourceLine(d));
  return clip(parts.filter(Boolean).join("\n\n"), DETAILS_MAX);
}

/** Field values as the server wants them; empty ones left out, a number that isn't one is an error to show. */
export function fieldValues(d: Draft, defs: Field[]): { values: Record<string, string | number>; error: string | null } {
  const values: Record<string, string | number> = {};
  for (const f of defs) {
    const raw = (d.fields[f.key] ?? "").trim();
    if (!raw) continue;
    if (f.type === "number") {
      const n = Number(raw.replace(/,/g, ""));
      if (!Number.isFinite(n)) return { values, error: `${f.key} is a number` };
      values[f.key] = n;
    } else values[f.key] = raw;
  }
  return { values, error: null };
}

export function itemBody(d: Draft, defs: Field[]): Record<string, unknown> {
  const body: Record<string, unknown> = { text: clip(d.text.trim(), TEXT_MAX) };
  const det = details(d);
  if (det) body.details = det;
  if (d.format === "tasks" && /^\d{4}-\d{2}-\d{2}$/.test(d.due)) body.due_at = `${d.due}T23:59:59Z`;
  const { values } = fieldValues(d, defs);
  if (Object.keys(values).length) body.fields = values;
  return body;
}

/** A price is the page's when the person left it as read: then it says so and names the page. */
export function priceIsFromPage(d: Draft): boolean {
  return !!d.pagePrice && d.price.trim() === d.pagePrice && d.currency.trim().toUpperCase() === d.pageCurrency;
}

export function entryBody(d: Draft, now = new Date()): Record<string, unknown> {
  const e: Record<string, unknown> = { title: clip(d.text.trim(), TITLE_MAX), product_url: d.productUrl };
  if (d.retailer.trim()) e.retailer = clip(d.retailer.trim(), RETAILER_MAX);
  const [main, ...more] = d.images.slice(0, 9);
  if (main) e.image_url = main;
  if (more.length) e.images = more;
  const price = d.price.trim().replace(/,/g, "");
  if (price) {
    e.price = price;
    if (d.currency.trim()) e.currency = d.currency.trim().toUpperCase();
    if (priceIsFromPage(d)) {
      e.price_source = "retailer_page";
      if (d.pageUrl) e.price_source_url = d.pageUrl;
      e.price_checked_at = now.toISOString();
    } else e.price_source = "user";
  }
  return e;
}

/** What's missing before Add can go; null when it can. */
export function problem(d: Draft, defs: Field[]): string | null {
  if (!d.text.trim()) return d.format === "research" ? "Write the question" : d.format === "tasks" ? "Write the task" : "Name what you want";
  if (d.format === "shopping") {
    if (!d.productUrl) return "This page has no https address to save";
    const p = d.price.trim().replace(/,/g, "");
    if (p && !/^\d+(\.\d{1,4})?$/.test(p)) return "The price is a number, like 649.00";
    if (p && !/^[A-Za-z]{3}$/.test(d.currency.trim())) return "Add the currency, like USD";
  }
  return fieldValues(d, defs).error;
}

/**
 * Adds it. On a shopping list the want and its product go in one call (SPEC 35.4); a server that answers without the
 * entry gets the product in a second call, and loses the want again if that fails, so either way it is both or neither.
 */
export async function save(api: Pick<Api, "addItem" | "addEntry" | "deleteItem">, listId: string, d: Draft, defs: Field[]): Promise<{ item: Item; entry: Entry | null }> {
  const body = itemBody(d, defs);
  if (d.format !== "shopping") return { item: await api.addItem(listId, body), entry: null };
  const entry = entryBody(d);
  const made = await api.addItem(listId, { ...body, entry });
  if (made.entry) return { item: made, entry: made.entry };
  try {
    return { item: made, entry: await api.addEntry(made.id, entry) };
  } catch (e) {
    await api.deleteItem(made.id).catch(() => undefined);
    throw e;
  }
}
