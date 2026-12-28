import assert from "node:assert/strict";
import test from "node:test";
import { clearCodeStepCookie, codeStepCookie, readCodeStep } from "./session.server.ts";

const at = (path: string, cookie?: string) => new Request(`https://sharelist.app${path}`, { headers: cookie ? { cookie } : {} });
const LOGIN = "/login?next=%2Fapp&step=code";
/** What a browser sends back for a Set-Cookie value. */
const sent = (setCookie: string) => setCookie.split(";")[0]!;

test("the code step comes back with its address and the choice made with it", () => {
  for (const optIn of [false, true]) {
    const cookie = sent(codeStepCookie(at("/login"), "login", "sam+lists@example.com", optIn));
    assert.deepEqual(readCodeStep(at(LOGIN, cookie), "login"), { step: "code", email: "sam+lists@example.com", optIn });
  }
});

test("only at an address that asks for the step, and only on the page it was made on", () => {
  const cookie = sent(codeStepCookie(at("/login"), "login", "sam@example.com"));
  assert.equal(readCodeStep(at("/login?next=%2Fapp", cookie), "login"), null);
  assert.equal(readCodeStep(at("/feedback?step=code", cookie), "feedback"), null);
  assert.equal(readCodeStep(at(LOGIN), "login"), null);
});

test("a value we would not have written is ignored", () => {
  const long = `0${"a".repeat(250)}@example.com`;
  for (const value of ["", "sam@example.com", "2sam@example.com", "0", "0sam", "0sam@example", "0a b@example.com", "0a@b@example.com", "0sam@example.com\u0007", "0sam@example.com\r\nx", long]) {
    assert.equal(readCodeStep(at(LOGIN, `wm_login_step=${encodeURIComponent(value)}`), "login"), null, JSON.stringify(value));
  }
  assert.equal(readCodeStep(at(LOGIN, "wm_login_step=%E0%A4%A"), "login"), null);
});

test("the cookie is out of reach of scripts, lasts as long as a code, and is cleared under the same name", () => {
  const set = codeStepCookie(at("/login"), "login", "sam@example.com");
  for (const part of ["HttpOnly", "SameSite=Lax", "Max-Age=600", "Secure", "Path=/"]) assert.ok(set.split("; ").includes(part), part);
  const cleared = clearCodeStepCookie(at("/login"), "login");
  assert.equal(cleared.split("=")[0], set.split("=")[0]);
  assert.ok(cleared.includes("Max-Age=0"));
});
