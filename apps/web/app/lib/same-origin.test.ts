import assert from "node:assert/strict";
import { test } from "node:test";
import { askedOnPage } from "./same-origin.ts";

const HERE = "https://wantmcp.com/app/customize";
const asked = (headers: Record<string, string>) => askedOnPage(new Request(`${HERE}?ask=dark`, { headers }), "/app/customize");

test("only the page's own form may fill in the prompt", () => {
  assert.equal(asked({ "sec-fetch-site": "same-origin", referer: HERE }), true);
  assert.equal(asked({ "sec-fetch-site": "same-origin", referer: `${HERE}?ask=old` }), true);
  // A browser that doesn't send Sec-Fetch-Site.
  assert.equal(asked({ referer: HERE }), true);
});

test("an address that doesn't say which page it was on may not: a link on a list hides that, even when it leads here", () => {
  assert.equal(asked({ "sec-fetch-site": "same-origin" }), false);
  assert.equal(asked({ origin: "https://wantmcp.com" }), false);
  assert.equal(asked({ "sec-fetch-site": "same-origin", referer: "https://wantmcp.com/" }), false);
  assert.equal(asked({ "sec-fetch-site": "same-origin", referer: "https://wantmcp.com/l/lst_1" }), false);
});

test("a link from elsewhere, a typed address, or an address passed on by signing in may not", () => {
  for (const site of ["cross-site", "same-site", "none"]) assert.equal(asked({ "sec-fetch-site": site, referer: HERE }), false, site);
  assert.equal(asked({}), false);
  assert.equal(asked({ referer: "https://elsewhere.example/app/customize" }), false);
  assert.equal(asked({ referer: "not an address" }), false);
  assert.equal(asked({ "sec-fetch-site": "same-origin", referer: "https://wantmcp.com/login?next=/app/customize%3Fask=dark" }), false);
});
