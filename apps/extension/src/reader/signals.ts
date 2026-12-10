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
  /** The page's photos, in page order, as written (resolved by `decide`). */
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

/** The largest candidate in a srcset ("a.jpg 400w, b.jpg 1200w" → b.jpg). */
function largestInSrcset(srcset: string | null): string {
  let best = "";
  let size = -1;
  for (const part of (srcset ?? "").split(/,\s+(?=\S)/)) {
    const [url, d] = part.trim().split(/\s+/);
    const n = parseFloat(d ?? "1") * (d?.endsWith("x") ? 1000 : 1);
    if (url && n > size) [best, size] = [url, n];
  }
  return best;
}

const LAZY = ["data-zoom-image", "data-zoom-src", "data-large", "data-large-image", "data-full", "data-src", "data-lazy-src", "data-original"];
const NOT_A_PHOTO = /(^data:|\.svg(\?|$)|sprite|logo|icon|badge|spinner|placeholder|pixel|1x1|blank\.)/i;

/**
 * Pictures of the page, in page order: images shown or loaded at 200×200 or more (gallery slides that are hidden, and
 * thumbnails whose full size is larger, count too), the largest size a srcset offers, and lazy-load attributes.
 */
function pageImages(doc: Document): string[] {
  const out: string[] = [];
  const add = (u: string | null | undefined) => {
    const s = (u ?? "").trim();
    if (s && !NOT_A_PHOTO.test(s) && !out.includes(s)) out.push(s);
  };
  for (const img of doc.images) {
    const r = img.getBoundingClientRect();
    const big = (r.width >= 200 && r.height >= 200) || (img.naturalWidth >= 200 && img.naturalHeight >= 200);
    const lazy = LAZY.map((a) => img.getAttribute(a)).find(Boolean);
    const set = largestInSrcset(img.getAttribute("srcset") ?? img.getAttribute("data-srcset"));
    const source = largestInSrcset(img.closest("picture")?.querySelector("source[srcset]")?.getAttribute("srcset") ?? null);
    if (!big && !lazy && !set) continue;
    if (r.width > 0 && r.width < 40 && !lazy && !set) continue;
    add(lazy || set || source || img.currentSrc || img.src);
    if (out.length >= 40) break;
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
    images: pageImages(doc),
    priceTexts: priceTexts(h1),
  };
}
