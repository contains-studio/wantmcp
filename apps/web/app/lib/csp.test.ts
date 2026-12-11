import assert from "node:assert/strict";
import { test } from "node:test";
import { contentSecurityPolicy, secretInAddress } from "./csp.ts";

/** SPEC 23: Cloudflare Web Analytics, injected by Cloudflare: its two hosts are allowed, and nothing wider. */
test("the CSP allows Cloudflare Web Analytics and nothing wider", () => {
  const csp = contentSecurityPolicy("abc", true);
  const directive = (name: string) => csp.split(";").map((d) => d.trim()).find((d) => d.startsWith(`${name} `))!.split(/\s+/).slice(1);
  assert.deepEqual(directive("script-src"), ["'self'", "'nonce-abc'", "https://static.cloudflareinsights.com"]);
  assert.deepEqual(directive("connect-src"), ["'self'", "https://cloudflareinsights.com"]);
  assert.ok(!/\*/.test(csp), "no wildcards");
});

test("a page whose address carries a secret allows no analytics script, injected or ours", () => {
  const directive = (csp: string, name: string) => csp.split(";").map((d) => d.trim()).find((d) => d.startsWith(`${name} `))!.split(/\s+/).slice(1);
  for (const path of ["/claim/clm_x", "/invite/inv_x", "/unsubscribe/unsub_x", "/routine-asks/ask_x", "/routine-email-stops/res_x", "/recipient-asks/rcp_x", "/recipient-stops/rcp_x", "/feedback", "/feedback/fbk_x", "/connect/key", "/claim"]) {
    assert.ok(secretInAddress(path), path);
    const csp = contentSecurityPolicy("abc", true, "'none'", path);
    assert.deepEqual(directive(csp, "script-src"), ["'self'", "'nonce-abc'"], path);
    assert.deepEqual(directive(csp, "connect-src"), ["'self'"], path);
  }
  for (const path of ["/", "/for/x", "/l/lst_x", "/connect", "/feedbackish", "/claimed"]) assert.ok(!secretInAddress(path), path);
});

test("list pages allow OpenFreeMap tiles, blob workers, and blob images without widening other pages", () => {
  const directive = (csp: string, name: string) => csp.split(";").map((d) => d.trim()).find((d) => d.startsWith(`${name} `))?.split(/\s+/).slice(1) ?? [];
  const listCsp = contentSecurityPolicy("abc", true, "'none'", "/l/lst_demo");
  assert.deepEqual(directive(listCsp, "connect-src"), ["'self'", "https://cloudflareinsights.com", "https://tiles.openfreemap.org"]);
  assert.deepEqual(directive(listCsp, "worker-src"), ["'self'", "blob:"]);
  assert.deepEqual(directive(listCsp, "img-src"), ["'self'", "https:", "data:", "blob:"]);

  const homeCsp = contentSecurityPolicy("abc", true, "'none'", "/");
  assert.deepEqual(directive(homeCsp, "worker-src"), []);
  assert.deepEqual(directive(homeCsp, "img-src"), ["'self'", "https:", "data:"]);
});
