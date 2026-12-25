import assert from "node:assert/strict";
import { test } from "node:test";
import { askedOnPage } from "./same-origin.ts";

const HERE = "https://wantmcp.com/app/customize";
const asked = (headers: Record<string, string>) => askedOnPage(new Request(`${HERE}?ask=dark`, { headers }), "/app/customize");

test("only the page's own form may fill in the prompt", () => {
  assert.equal(asked({ "sec-fetch-site": "same-origin" }), true);
  assert.equal(asked({ "sec-fetch-site": "same-origin", referer: `${HERE}?ask=old` }), true);
  // A browser that doesn't send Sec-Fetch-Site.
  assert.equal(asked({ referer: HERE }), true);
  assert.equal(asked({ origin: "https://wantmcp.com" }), true);
});

test("a link from elsewhere, a typed address, or an address passed on by signing in may not", () => {
  for (const site of ["cross-site", "same-site", "none"]) assert.equal(asked({ "sec-fetch-site": site, referer: HERE }), false, site);
  assert.equal(asked({}), false);
  assert.equal(asked({ referer: "https://elsewhere.example/app/customize" }), false);
  assert.equal(asked({ origin: "https://elsewhere.example", referer: HERE }), false);
  assert.equal(asked({ referer: "not an address" }), false);
  assert.equal(asked({ "sec-fetch-site": "same-origin", referer: "https://wantmcp.com/login?next=/app/customize%3Fask=dark" }), false);
});
