import assert from "node:assert/strict";
import { test } from "node:test";
import { askedOnPage } from "./same-origin.ts";

const HERE = "https://sharelist.app/app/customize";
const asked = (headers: Record<string, string>) => askedOnPage(new Request(`${HERE}?ask=dark`, { headers }), "/app/customize");

test("only the page's own form may fill in the prompt", () => {
  assert.equal(asked({ "sec-fetch-site": "same-origin", referer: HERE }), true);
  assert.equal(asked({ "sec-fetch-site": "same-origin", referer: `${HERE}?ask=old` }), true);
  // A browser that doesn't send Sec-Fetch-Site.
  assert.equal(asked({ referer: HERE }), true);
});

test("an address that doesn't say which page it was on may not: a link on a list hides that, even when it leads here", () => {
  assert.equal(asked({ "sec-fetch-site": "same-origin" }), false);
  assert.equal(asked({ origin: "https://sharelist.app" }), false);
  assert.equal(asked({ "sec-fetch-site": "same-origin", referer: "https://sharelist.app/" }), false);
  assert.equal(asked({ "sec-fetch-site": "same-origin", referer: "https://sharelist.app/l/lst_1" }), false);
});

test("the old domain is another site: a page or a saved link there may not", () => {
  for (const host of ["wantmcp.com", "www.wantmcp.com", "workspace.wantmcp.com", "www.sharelist.app", "workspace.sharelist.app"]) {
    assert.equal(asked({ referer: `https://${host}/app/customize` }), false, host);
    assert.equal(asked({ "sec-fetch-site": "same-origin", referer: `https://${host}/app/customize` }), false, host);
  }
  assert.equal(asked({ referer: "http://sharelist.app/app/customize" }), false);
});

test("a link from elsewhere, a typed address, or an address passed on by signing in may not", () => {
  for (const site of ["cross-site", "same-site", "none"]) assert.equal(asked({ "sec-fetch-site": site, referer: HERE }), false, site);
  assert.equal(asked({}), false);
  assert.equal(asked({ referer: "https://elsewhere.example/app/customize" }), false);
  assert.equal(asked({ referer: "not an address" }), false);
  assert.equal(asked({ "sec-fetch-site": "same-origin", referer: "https://sharelist.app/login?next=/app/customize%3Fask=dark" }), false);
});
