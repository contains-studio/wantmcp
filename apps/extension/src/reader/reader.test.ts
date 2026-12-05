import assert from "node:assert/strict";
import { test } from "node:test";
import { decide } from "./decide.ts";
import { amountIn, currencyIn } from "./price.ts";
import type { Signals } from "./signals.ts";
import { cleanUrl } from "./url.ts";

const blank: Signals = { href: "https://shop.example/p/lamp", canonical: "", title: "", lang: "en-US", selection: "", jsonld: [], microdata: null, meta: {}, h1: "", images: [], priceTexts: [] };
const sig = (s: Partial<Signals>): Signals => ({ ...blank, ...s });

test("prices as shops write them", () => {
  assert.equal(amountIn("$1,299.00"), "1299.00");
  assert.equal(amountIn("1.299,00 €"), "1299.00");
  assert.equal(amountIn("CHF 1'299.–"), "1299");
  assert.equal(amountIn("649"), "649");
  assert.equal(amountIn("£12.5"), "12.5");
  assert.equal(amountIn("From 1.299"), "1299");
  assert.equal(amountIn("no price"), "");
  assert.equal(currencyIn("$49", "en-US"), "USD");
  assert.equal(currencyIn("$49", "en-GB"), "", "a dollar on a British page is not guessed");
  assert.equal(currencyIn("CA$49", "en-US"), "CAD");
  assert.equal(currencyIn("49,00 €"), "EUR");
  assert.equal(currencyIn("EUR 49"), "EUR");
});

test("addresses lose their tracking, and only https is kept", () => {
  assert.equal(cleanUrl("https://shop.example/p/lamp?utm_source=x&color=red&gclid=1#reviews"), "https://shop.example/p/lamp?color=red");
  assert.equal(cleanUrl("http://shop.example/p/lamp"), "");
  assert.equal(cleanUrl("/p/lamp?fbclid=2", "https://shop.example/x"), "https://shop.example/p/lamp");
});

test("JSON-LD first: @graph, a ProductGroup's variant, offers as a list, images as objects", () => {
  const jsonld = [
    JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "WebPage", name: "Lamp page" },
        {
          "@type": "ProductGroup",
          name: "Arc lamp",
          brand: { "@type": "Brand", name: "Brightline" },
          hasVariant: [{ "@type": "Product", name: "Arc lamp, black", image: [{ "@type": "ImageObject", url: "https://cdn.example/black.jpg" }, "https://cdn.example/black-2.jpg"], offers: [{ "@type": "Offer", price: "49.99", priceCurrency: "usd", seller: { name: "Brightline" } }] }],
        },
      ],
    }),
  ];
  const d = decide(sig({ jsonld, meta: { "og:title": "Buy the Arc lamp | Brightline", "og:type": "product", "og:image": "https://cdn.example/og.jpg" }, h1: "Arc lamp", priceTexts: ["$59.99"] }));
  assert.equal(d.product?.name, "Arc lamp, black");
  assert.equal(d.product?.price, "49.99");
  assert.equal(d.product?.currency, "USD");
  assert.equal(d.product?.brand, "Brightline");
  assert.equal(d.product?.retailer, "Brightline");
  assert.equal(d.product?.source, "json-ld");
  assert.deepEqual(d.images.slice(0, 3), ["https://cdn.example/black.jpg", "https://cdn.example/black-2.jpg", "https://cdn.example/og.jpg"]);
});

test("an AggregateOffer's lowest price; a JSON block with raw newlines still reads", () => {
  const jsonld = ['{"@type":"Product","name":"Desk\nmat","offers":{"@type":"AggregateOffer","lowPrice":19,"priceCurrency":"GBP"}}'];
  const d = decide(sig({ jsonld }));
  assert.equal(d.product?.name, "Desk mat");
  assert.deepEqual([d.product?.price, d.product?.currency], ["19", "GBP"]);
});

test("microdata when there is no JSON-LD", () => {
  const d = decide(sig({ microdata: { name: "Steel kettle", images: ["/img/kettle.jpg"], price: "39.00", currency: "GBP", brand: "Kett", url: "" } }));
  assert.equal(d.product?.source, "microdata");
  assert.deepEqual([d.product?.name, d.product?.price, d.product?.currency], ["Steel kettle", "39.00", "GBP"]);
  assert.deepEqual(d.images, ["https://shop.example/img/kettle.jpg"]);
});

test("OpenGraph product tags alone", () => {
  const d = decide(sig({ meta: { "og:type": "og:product", "og:title": "Wool throw", "product:price:amount": "85", "product:price:currency": "EUR", "og:site_name": "Maison", "og:image": "https://cdn.example/throw.jpg" } }));
  assert.equal(d.product?.source, "meta");
  assert.deepEqual([d.product?.name, d.product?.price, d.product?.currency, d.product?.retailer], ["Wool throw", "85", "EUR", "Maison"]);
  assert.equal(d.site, "Maison");
});

test("the page's own h1 and a price near it, only when the price names its currency", () => {
  const priced = decide(sig({ h1: "Garden hose, 30m", priceTexts: ["Was", "$24.99"], lang: "en-US" }));
  assert.equal(priced.product?.source, "page");
  assert.deepEqual([priced.product?.name, priced.product?.price, priced.product?.currency], ["Garden hose, 30m", "24.99", "USD"]);
  const unsure = decide(sig({ h1: "Garden hose", priceTexts: ["$24.99"], lang: "en-GB" }));
  assert.equal(unsure.product, null, "empty rather than guessed");
});

test("an article is not a product; the canonical address wins and loses its tracking", () => {
  const d = decide(sig({ href: "https://news.example/a?utm_medium=email", canonical: "https://news.example/a?utm_campaign=x", title: "How heat pumps work", h1: "How heat pumps work", meta: { "og:title": "How heat pumps work", "og:type": "article" }, selection: "  cold  climates ", images: ["https://news.example/hero.jpg", "http://news.example/old.jpg"] }));
  assert.equal(d.product, null);
  assert.equal(d.url, "https://news.example/a");
  assert.equal(d.selection, "cold climates");
  assert.deepEqual(d.images, ["https://news.example/hero.jpg"]);
  assert.equal(d.site, "news.example");
});

test("pictures: the product's first, then the page's, each photo once whatever size it was asked for", () => {
  const d = decide(
    sig({
      jsonld: [JSON.stringify({ "@type": "Product", name: "Board", image: ["https://cdn.example/board.jpg?wid=1200", "https://cdn.example/board-back.jpg"], offers: { price: "599", priceCurrency: "USD" } })],
      images: [
        "https://cdn.example/board.jpg?wid=60&hei=45",
        "https://cdn.example/board-back_200x.jpg",
        "https://cdn.example/board-side.jpg",
        "https://cdn.example/img?id=1&w=300",
        "https://cdn.example/img?id=2&w=300",
        "http://cdn.example/insecure.jpg",
      ],
    }),
  );
  assert.deepEqual(d.images, [
    "https://cdn.example/board.jpg?wid=1200",
    "https://cdn.example/board-back.jpg",
    "https://cdn.example/board-side.jpg",
    "https://cdn.example/img?id=1&w=300",
    "https://cdn.example/img?id=2&w=300",
  ]);
});

test("a page that isn't https has no address to save", () => {
  assert.equal(decide(sig({ href: "http://plain.example/x" })).url, "");
});
