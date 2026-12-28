import assert from "node:assert/strict";
import test from "node:test";
import { sourcePreference } from "./source-cookie.ts";
import { SOURCE_PREFERENCE } from "./visits.ts";

const origin = "https://sharelist.app";
const visit = (headers: Record<string, string> = {}, method = "POST", query = "") => new Request(origin + SOURCE_PREFERENCE + query, {
  method, headers: { origin, "user-agent": "Browser", "x-sharelist-cookies": "remember", "x-sharelist-source": "hn-launch", ...headers },
});
const cookie = (request: Request, enabled = true) => sourcePreference(request, enabled, false).headers.get("set-cookie");

test("the optional referral is limited to an explicit, same-origin choice and kept once", () => {
  const result = sourcePreference(visit(), true, false);
  assert.equal(result.status, 204);
  assert.equal(result.headers.get("cache-control"), "private, no-store");
  assert.equal(result.headers.get("set-cookie"), "wm_src=hn-launch; Max-Age=2592000; Path=/; HttpOnly; SameSite=Lax; Secure");
  assert.equal(cookie(visit({ cookie: "wm_session=session-id; wm_src=previous" })), null);
  assert.equal(cookie(visit(), false), null);
  for (const req of [
    visit({}, "GET"), visit({}, "POST", "?name=ignored"), visit({ origin: "https://example.org" }),
    visit({ "x-sharelist-cookies": "" }), visit({ "sec-gpc": "1" }), visit({ dnt: "1" }),
    visit({ "x-sharelist-check": "1" }), visit({ "x-sharelist-source": "" }),
    visit({ "x-sharelist-source": "https://example.org/path" }), visit({ "x-sharelist-source": "name@example.org" }),
    visit({ "x-sharelist-source": "a".repeat(65) }),
  ]) assert.equal(cookie(req), null);
});

test("withdrawal expires only the HttpOnly source, even if analytics is disabled", () => {
  const cookies = "wm_session=test-session; wm_src=hn-launch; wm_theme=light";
  const res = cookie(visit({ cookie: cookies, "x-sharelist-cookies": "clear" }), false);
  assert.equal(res, "wm_src=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax; Secure");
  assert.equal(cookie(visit({ cookie: cookies, "sec-gpc": "1" })), res);
  assert.equal(cookie(visit({ cookie: "wm_session=session-only", "x-sharelist-cookies": "clear" })), null);
  assert.equal(cookie(visit({ cookie: cookies, origin: "https://example.org", "x-sharelist-cookies": "clear" })), null);
});
