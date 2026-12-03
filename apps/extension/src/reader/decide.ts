/**
 * What the page's signals mean, best source first: JSON-LD, then microdata, then OpenGraph and product meta, then the
 * h1 and a price near it. A name and a price come from the first source that gives them; empty beats guessed.
 */
import { parseBlock, productFromJsonLd } from "./jsonld.ts";
import { amountIn, currencyIn, structuredAmount } from "./price.ts";
import type { Signals } from "./signals.ts";
import { MAX_IMAGES, type PageData, type ProductData, type ProductSource } from "./types.ts";
import { cleanUrl, imageUrl, photoKey, siteOf } from "./url.ts";

interface Candidate {
  source: ProductSource;
  name: string;
  price: string;
  currency: string;
  images: string[];
  brand: string;
  retailer: string;
  url: string;
}

const CURRENCY = /^[A-Z]{3}$/;
const code = (v: string) => (CURRENCY.test(v.trim().toUpperCase()) ? v.trim().toUpperCase() : "");

function candidates(s: Signals): Candidate[] {
  const out: Candidate[] = [];
  const ld = productFromJsonLd(s.jsonld.map(parseBlock).filter((b) => b !== null));
  if (ld) out.push({ source: "json-ld", name: ld.name, price: ld.price, currency: ld.currency, images: ld.images, brand: ld.brand, retailer: ld.seller, url: ld.url });
  if (s.microdata) {
    const m = s.microdata;
    out.push({ source: "microdata", name: m.name, price: structuredAmount(m.price), currency: code(m.currency) || currencyIn(m.price, s.lang), images: m.images, brand: m.brand, retailer: "", url: m.url });
  }
  const meta = s.meta;
  const metaPrice = meta["product:price:amount"] ?? meta["og:price:amount"] ?? "";
  const isProduct = (meta["og:type"] ?? "").toLowerCase().includes("product") || !!metaPrice;
  if (isProduct) {
    out.push({
      source: "meta",
      name: meta["og:title"] ?? "",
      price: structuredAmount(metaPrice),
      currency: code(meta["product:price:currency"] ?? meta["og:price:currency"] ?? ""),
      images: [meta["og:image:secure_url"], meta["og:image"], meta["twitter:image"]].filter((x): x is string => !!x),
      brand: "",
      retailer: "",
      url: meta["og:url"] ?? "",
    });
  }
  const priceText = s.priceTexts.find((t) => amountIn(t) && currencyIn(t, s.lang)) ?? "";
  const pagePrice = amountIn(priceText);
  const pageCurrency = currencyIn(priceText, s.lang);
  // A price in the page's text counts only with a currency it names; otherwise the h1 alone is no product.
  if (out.length > 0 || (pagePrice && pageCurrency)) {
    out.push({ source: "page", name: s.h1, price: pageCurrency ? pagePrice : "", currency: pageCurrency, images: [], brand: "", retailer: "", url: "" });
  }
  return out;
}

/** https pictures in the order given, each photo once (the first size seen wins), up to MAX_IMAGES. */
function photos(raw: string[], base: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const r of raw) {
    const u = imageUrl(r, base);
    if (!u || seen.has(photoKey(u))) continue;
    seen.add(photoKey(u));
    out.push(u);
    if (out.length >= MAX_IMAGES) break;
  }
  return out;
}

/** Product details, or null when nothing on the page says it is a product. */
export function productOf(s: Signals): ProductData | null {
  const all = candidates(s);
  if (all.length === 0) return null;
  const named = all.find((c) => c.name);
  // The price and its currency come together, from one source.
  const priced = all.find((c) => c.price);
  const first = all.find((c) => c.name || c.price);
  const images = photos(all.flatMap((c) => c.images), s.href);
  const url = all.map((c) => (c.url ? cleanUrl(c.url, s.href) : "")).find(Boolean) ?? "";
  return {
    name: named?.name ?? "",
    images: images.slice(0, MAX_IMAGES),
    price: priced?.price ?? "",
    currency: priced?.currency ?? "",
    brand: all.find((c) => c.brand)?.brand ?? "",
    retailer: all.find((c) => c.retailer)?.retailer ?? "",
    url,
    source: first?.source ?? "page",
  };
}

export function decide(s: Signals): PageData {
  const canonical = s.canonical ? cleanUrl(s.canonical, s.href) : "";
  const url = canonical || cleanUrl(s.href);
  const product = productOf(s);
  const images = photos([...(product?.images ?? []), ...s.images], s.href);
  const site = (s.meta["og:site_name"] ?? "").trim() || siteOf(url || s.href);
  if (product && !product.retailer) product.retailer = site;
  return {
    url,
    title: s.title || s.h1,
    site,
    selection: s.selection.replace(/\s+/g, " ").trim().slice(0, 2000),
    lang: s.lang,
    product,
    images: images.slice(0, MAX_IMAGES),
  };
}
