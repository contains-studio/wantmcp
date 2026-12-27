import assert from "node:assert/strict";
import test from "node:test";
import { clearSignupCookie, pendingSignup, signupCookie } from "./session.server.ts";

const request = (cookie = "") => new Request("https://sharelist.app/login", { headers: { cookie } });

test("one-time signup proof fits even with a long email and only returns to the same secure site", () => {
  const token = "a.B_3-".repeat(500);
  const header = signupCookie(request(), token);
  assert(header.length < 4096);
  assert.match(header, /; Path=\/; HttpOnly; SameSite=Strict; Max-Age=600; Secure$/);
  assert(!header.toLowerCase().includes("domain="));
  const [cookie] = header.split(";");
  const signup = pendingSignup(request(cookie));
  assert.equal(signup?.token, token);
  assert.equal(signup?.formId.length, 36);
  assert.notEqual(signupCookie(request(), token), header);
  assert.equal(pendingSignup(request(clearSignupCookie(request()))), null);
});

test("malformed, truncated and oversized signup cookies fail closed", () => {
  const prefix = "wm_signup=" + crypto.randomUUID() + ":";
  for (const bad of ["a".repeat(99), "a".repeat(3001), "a".repeat(100) + ":extra", "a".repeat(100) + ";", "%ff"]) {
    assert.throws(() => signupCookie(request(), bad), (e) => e instanceof Response && e.status === 502);
    assert.equal(pendingSignup(request(prefix + encodeURIComponent(bad))), null);
  }
  assert.equal(pendingSignup(request("wm_signup=:")), null);
});
