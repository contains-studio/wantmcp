/**
 * Runs in the page (injected on click, in the extension's isolated world): collects what the page says about itself as
 * plain data. Nothing on the page is changed. Deciding what it means is `decide.ts`, which needs no DOM.
 */

export interface MicrodataProduct {
  name: string;
  images: string[];
  price: string;
  currency: string;
  brand: string;
  url: string;
}

export interface Signals {
  href: string;
  canonical: string;
  title: string;
  lang: string;
  selection: string;
  /** The text of every `<script type="application/ld+json">`. */
  jsonld: string[];
  microdata: MicrodataProduct | null;
  /** og:*, product:*, twitter:image, by property or name. */
  meta: Record<string, string>;
  h1: string;
  /** Large images (200×200 or more as shown), in page order, resolved. */
  images: string[];
  /** Short texts near the h1 that look like a price, struck-through ones left out. */
  priceTexts: string[];
}

const META_KEYS = [
  "og:title", "og:image", "og:image:secure_url", "og:site_name", "og:url", "og:type",
  "product:price:amount", "product:price:currency", "og:price:amount", "og:price:currency", "twitter:image",
];

const text = (el: Element | null | undefined): string => (el?.textContent ?? "").replace(/\s+/g, " ").trim();

function itempropValue(el: Element): string {
  const v = el.getAttribute("content") ?? el.getAttribute("href") ?? el.getAttribute("src") ?? el.getAttribute("value");
  if (v) return v.trim();
  return text(el);
}

function microdata(doc: Document): MicrodataProduct | null {
  const root = doc.querySelector('[itemtype$="schema.org/Product"], [itemtype$="schema.org/Product/"]');
  if (!root) return null;
  const props = (name: string) => [...root.querySelectorAll(`[itemprop="${name}"]`)];
  const first = (name: string) => {
    const el = props(name)[0];
    return el ? itempropValue(el) : "";
  };
  const brandEl = props("brand")[0];
  const brand = brandEl ? text(brandEl.querySelector('[itemprop="name"]')) || itempropValue(brandEl) : "";
  return {
    name: first("name"),
    images: props("image").map(itempropValue).filter(Boolean),
    price: first("price") || first("lowPrice"),
    currency: first("priceCurrency"),
    brand,
    url: first("url"),
  };
}

function struck(el: Element): boolean {
  for (let e: Element | null = el, i = 0; e && i < 4; e = e.parentElement, i++) {
    if (e.matches("s, del, strike")) return true;
    if (getComputedStyle(e).textDecorationLine.includes("line-through")) return true;
  }
  return false;
}

const PRICE_LIKE = /(?:[$£€¥₹₩₺₪₫฿₱]|\b[A-Z]{3}\b|zł|Kč|kr)\s*\d|\d[\d.,'’\s]*\s*(?:[$£€¥₹₩₺₪₫฿₱]|\b[A-Z]{3}\b|zł|Kč|kr)/;

function priceTexts(h1: Element | null): string[] {
  if (!h1) return [];
  let area: Element = h1;
  for (let i = 0; i < 4 && area.parentElement && area.parentElement !== document.body; i++) area = area.parentElement;
  const out: string[] = [];
  for (const el of area.querySelectorAll("span, div, p, strong, b, ins, bdi, data")) {
    if (el.children.length > 2) continue;
    const t = text(el);
    if (!t || t.length > 40 || !PRICE_LIKE.test(t) || struck(el)) continue;
    if (!out.includes(t)) out.push(t);
    if (out.length >= 6) break;
  }
  return out;
}

function largeImages(doc: Document): string[] {
  const out: string[] = [];
  for (const img of doc.images) {
    const r = img.getBoundingClientRect();
    if (r.width < 200 || r.height < 200) continue;
    const src = img.currentSrc || img.src;
    if (src && !out.includes(src)) out.push(src);
    if (out.length >= 12) break;
  }
  return out;
}

export function collect(doc: Document, selection: string): Signals {
  const meta: Record<string, string> = {};
  for (const m of doc.querySelectorAll("meta[property], meta[name]")) {
    const k = (m.getAttribute("property") ?? m.getAttribute("name") ?? "").toLowerCase();
    const v = (m.getAttribute("content") ?? "").trim();
    if (META_KEYS.includes(k) && v && !meta[k]) meta[k] = v;
  }
  const h1 = doc.querySelector("h1");
  return {
    href: doc.location?.href ?? "",
    canonical: doc.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "",
    title: (doc.title ?? "").trim(),
    lang: doc.documentElement.lang ?? "",
    selection: selection.replace(/\s+/g, " ").trim(),
    jsonld: [...doc.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent ?? "").filter(Boolean),
    microdata: microdata(doc),
    meta,
    h1: text(h1),
    images: largeImages(doc),
    priceTexts: priceTexts(h1),
  };
}
