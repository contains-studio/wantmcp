/**
 * schema.org Product from JSON-LD blocks (already parsed). Handles `@graph`, arrays, `mainEntity`, `ProductGroup` with
 * `hasVariant`, `offers` as one Offer, a list of them or an AggregateOffer, `priceSpecification`, and `image` as a
 * string, a list or an ImageObject.
 */
import { structuredAmount } from "./price.ts";

type Obj = Record<string, unknown>;

export interface JsonLdProduct {
  name: string;
  images: string[];
  price: string;
  currency: string;
  brand: string;
  seller: string;
  url: string;
}

const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : v === undefined || v === null ? [] : [v]);

function hasType(o: Obj, type: string): boolean {
  return list(o["@type"]).some((t) => typeof t === "string" && (t === type || t.endsWith(`/${type}`) || t.endsWith(`:${type}`)));
}

/** Every object in the blocks, depth first: arrays, `@graph` and `mainEntity` opened up. */
function* objects(v: unknown, depth = 0): Generator<Obj> {
  if (depth > 6) return;
  for (const x of list(v)) {
    if (!isObj(x)) continue;
    yield x;
    if (x["@graph"]) yield* objects(x["@graph"], depth + 1);
    if (x.mainEntity) yield* objects(x.mainEntity, depth + 1);
  }
}

function images(v: unknown): string[] {
  const out: string[] = [];
  for (const x of list(v)) {
    if (typeof x === "string") out.push(x.trim());
    else if (isObj(x)) {
      const u = str(x.url) || str(x.contentUrl);
      if (u) out.push(u);
    }
  }
  return out.filter(Boolean);
}

function nameOf(v: unknown): string {
  if (typeof v === "string") return v.trim();
  for (const x of list(v)) if (isObj(x) && str(x.name)) return str(x.name);
  return "";
}

/** The first offer with a price: an Offer, an AggregateOffer's lowPrice, or a priceSpecification. */
function offer(v: unknown): { price: string; currency: string; seller: string; url: string } {
  for (const o of list(v)) {
    if (!isObj(o)) continue;
    let price = structuredAmount(o.price ?? o.lowPrice);
    let currency = str(o.priceCurrency).toUpperCase();
    if (!price) {
      for (const spec of list(o.priceSpecification)) {
        if (!isObj(spec)) continue;
        price = structuredAmount(spec.price);
        currency = currency || str(spec.priceCurrency).toUpperCase();
        if (price) break;
      }
    }
    if (!price && o.offers) {
      const inner = offer(o.offers);
      if (inner.price) return inner;
    }
    if (price) return { price, currency: /^[A-Z]{3}$/.test(currency) ? currency : "", seller: nameOf(o.seller), url: str(o.url) };
  }
  return { price: "", currency: "", seller: "", url: "" };
}

/** The page's product, or null when no block describes one. */
export function productFromJsonLd(blocks: unknown[]): JsonLdProduct | null {
  for (const o of objects(blocks)) {
    let p: Obj | null = null;
    let group: Obj | null = null;
    if (hasType(o, "Product") && !hasType(o, "ProductGroup")) p = o;
    else if (hasType(o, "ProductGroup")) {
      group = o;
      p = list(o.hasVariant).find(isObj) ?? o;
    }
    if (!p) continue;
    const off = offer(p.offers ?? group?.offers);
    return {
      name: str(p.name) || str(group?.name),
      images: [...images(p.image), ...images(group?.image)],
      price: off.price,
      currency: off.currency,
      brand: nameOf(p.brand ?? group?.brand),
      seller: off.seller,
      url: str(p.url) || off.url || str(group?.url),
    };
  }
  return null;
}

/** Parse a `<script type="application/ld+json">`'s text; null when it isn't JSON. */
export function parseBlock(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    try {
      // Some shops leave control characters (raw newlines in strings) that JSON.parse refuses.
      return JSON.parse(text.replace(/[\u0000-\u001f]+/g, " "));
    } catch {
      return null;
    }
  }
}
