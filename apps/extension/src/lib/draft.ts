/** What the form starts with, from the page and what was right-clicked, per kind of list (plan 2.3). */
import type { ListFormat } from "./api.ts";
import type { Draft } from "./save.ts";
import type { Pending } from "./store.ts";
import type { PageData } from "../reader/types.ts";
import { cleanUrl } from "../reader/url.ts";

/** The page as the popup knows it when it can't read it (a browser page, the Web Store, a PDF): its address and title. */
export function barePage(url: string, title: string): PageData {
  const clean = cleanUrl(url);
  let site = "";
  try {
    site = clean ? new URL(clean).hostname.replace(/^www\./, "") : "";
  } catch {}
  return { url: clean, title, site, selection: "", lang: "", product: null, images: [] };
}

/** At most this many pictures go with a product: its main one and 8 more (the server's limit, SPEC 35.6). */
export const MAX_CHOSEN = 9;

/** The pictures to choose from: the right-clicked one first, then the page's. */
export function pictures(page: PageData, pending: Pending | null): string[] {
  const out: string[] = [];
  const img = pending?.what === "image" && pending.imageUrl?.startsWith("https://") ? pending.imageUrl : "";
  if (img) out.push(img);
  for (const i of page.images) if (!out.includes(i)) out.push(i);
  return out.slice(0, 16);
}

/** Ticked at the start: the right-clicked picture, then the product's own (from its data); else the page's first. */
export function chosenAtStart(page: PageData, pending: Pending | null): string[] {
  const pics = pictures(page, pending);
  const clicked = pending?.what === "image" && pics[0] === pending.imageUrl ? [pics[0]!] : [];
  const product = (page.product?.images ?? []).filter((u) => pics.includes(u));
  const chosen = [...new Set([...clicked, ...product])];
  return (chosen.length ? chosen : pics.slice(0, 1)).slice(0, MAX_CHOSEN);
}

export function buildDraft(format: ListFormat, page: PageData, pending: Pending | null): Draft {
  const link = pending?.what === "link" && pending.linkUrl ? cleanUrl(pending.linkUrl) : "";
  const linkText = link ? (pending?.linkText ?? "").trim() : "";
  const selection = (pending?.what === "selection" ? pending.selection : "")?.replace(/\s+/g, " ").trim() || page.selection;
  // A right-clicked link is about the linked page, which the extension does not open: its address and words only.
  const p = link ? barePage(link, linkText) : page;
  const product = link ? null : page.product;
  const pageUrl = p.url;
  const base: Draft = {
    format,
    text: "",
    notes: "",
    due: "",
    price: "",
    currency: "",
    images: [],
    retailer: "",
    productUrl: "",
    pagePrice: "",
    pageCurrency: "",
    pageUrl,
    selection: "",
    fields: {},
  };
  if (format === "shopping") {
    return {
      ...base,
      text: product?.name || p.title,
      notes: selection,
      price: product?.price ?? "",
      currency: product?.currency ?? "",
      pagePrice: product?.price ?? "",
      pageCurrency: product?.currency ?? "",
      images: link ? [] : chosenAtStart(page, pending),
      retailer: product?.retailer || p.site,
      productUrl: product?.url || pageUrl,
    };
  }
  if (format === "tasks") return { ...base, text: selection || linkText || p.title };
  return { ...base, selection };
}
