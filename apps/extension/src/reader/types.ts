/** What the reader returns from a page. Plain data: it crosses from the page to the popup as JSON. */

/** Where a product's details came from, best first. */
export type ProductSource = "json-ld" | "microdata" | "meta" | "page";

export interface ProductData {
  name: string;
  /** https only, best first. */
  images: string[];
  /** A decimal with "." ("649.00"); "" when the page doesn't say. */
  price: string;
  /** ISO 4217; "" when the page doesn't say clearly. */
  currency: string;
  brand: string;
  /** The shop's name, from the page; "" when it gives none. */
  retailer: string;
  /** The product's own address when the data gives one (https, tracking removed). */
  url: string;
  /** Where the name and price came from (the first source that gave either). */
  source: ProductSource;
}

export interface PageData {
  /** The page's address: its canonical one when that is https, tracking removed. "" for pages that aren't https. */
  url: string;
  title: string;
  /** The site's name (og:site_name, else its host). */
  site: string;
  /** What the person had selected, trimmed; "" when nothing. */
  selection: string;
  /** The page's language tag ("en-GB"); "" when it gives none. */
  lang: string;
  /** Product details when the page describes one. */
  product: ProductData | null;
  /** Pictures to choose from: the product's first, then the page's; up to MAX_IMAGES, https only, each photo once. */
  images: string[];
}

export const MAX_IMAGES = 16;
