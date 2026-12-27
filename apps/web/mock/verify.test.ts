/** The mock's POST /auth/verify, as the API (server main 9a86769): updates_opt_in applies only when it creates the account. */
import assert from "node:assert/strict";
import test from "node:test";
import { handleMockRequest, resetMockStore } from "./api.ts";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const post = async (path: string, body: unknown): Promise<any> =>
  (await handleMockRequest(new Request(`http://mock/v1${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }))).json();
const verify = async (email: string, optIn: boolean) => {
  await post("/auth/code", { email });
  return post("/auth/verify", { email, code: "123456", updates_opt_in: optIn });
};

test("a new account takes the choice and says created; signing in again never changes it", async () => {
  resetMockStore();
  const first = await verify("verify-new@example.com", true);
  assert.equal(first.created, true);
  assert.equal(first.user.updates_opt_in, true);
  const again = await verify("verify-new@example.com", false);
  assert.equal(again.created, false);
  assert.equal(again.user.updates_opt_in, true, "an existing account's choice is not changed by signing in");
  // The demo person said no; a ticked box at sign-in leaves it no.
  const demo = await verify("demo@example.com", true);
  assert.equal(demo.created, false);
  assert.equal(demo.user.updates_opt_in, false);
});

async function pending(email: string) {
  const { attempt_id } = await post("/auth/code", { email });
  const result = await post("/auth/verify", { email, code: "123456", request_age_range: true, attempt_id, updates_opt_in: true });
  assert.deepEqual(Object.keys(result).sort(), ["age_required", "signup_token"]);
  assert.equal(result.age_required, true);
  return result.signup_token;
}

test("only a new account gets the one-time age step, which preserves the email choice and keeps age private", async () => {
  resetMockStore();
  const email = "signup-once@example.com";
  const invalidToken = await pending(email);
  const invalid = await post("/auth/complete", { signup_token: invalidToken, age_range: "2001-01-01" });
  assert.equal(invalid.error.code, "invalid");
  assert((await post("/auth/complete", { signup_token: invalidToken, age_range: "18_plus" })).error);
  const signup_token = await pending(email);
  const done = await post("/auth/complete", { signup_token, age_range: "13_15", updates_opt_in: false });
  assert.equal(done.created, true);
  assert.equal(done.user.updates_opt_in, true);
  assert(!JSON.stringify(done).includes("13_15"));
  assert(!("age_range" in done.user));
  assert((await post("/auth/complete", { signup_token, age_range: "18_plus" })).error);
  await post("/auth/code", { email });
  const again = await post("/auth/verify", { email, code: "123456", request_age_range: true });
  assert.equal(again.created, false);
  assert.equal(again.user.id, done.user.id);
  assert(!("age_required" in again));
});

test("an under-13 answer consumes the ticket without creating an account or issuing a session", async () => {
  resetMockStore();
  const email = "signup-stop@example.com";
  const signup_token = await pending(email);
  const denied = await post("/auth/complete", { signup_token, age_range: "under_13" });
  assert.equal(denied.error.code, "forbidden");
  assert(!denied.token && !denied.user);
  assert((await post("/auth/complete", { signup_token, age_range: "18_plus" })).error);
  assert.notEqual(await pending(email), signup_token);
});

test("only the most recent email proof can complete a pending signup", async () => {
  resetMockStore();
  const email = "new-tab@example.com";
  const old = await pending(email);
  const current = await pending(email);
  assert((await post("/auth/complete", { signup_token: old, age_range: "13_15" })).error);
  assert((await post("/auth/complete", { signup_token: current, age_range: "13_15" })).created);
});
