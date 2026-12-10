import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { AuthError, authorizeUrl, codeFrom, exchangeCode, expiring, pkce, refreshTokens, revoke, type AuthConfig } from "./auth.ts";

const calls: Array<{ url: string; body: URLSearchParams }> = [];
const fakeFetch = (answer: (body: URLSearchParams) => [number, unknown]): typeof fetch =>
  (async (url: string, init: RequestInit) => {
    const body = new URLSearchParams(String(init.body));
    calls.push({ url, body });
    const [status, json] = answer(body);
    return new Response(JSON.stringify(json), { status, headers: { "Content-Type": "application/json" } });
  }) as typeof fetch;

const c = (f?: typeof fetch): AuthConfig => ({ authOrigin: "https://mcp.example", clientId: "wantmcp-chrome", scope: "lists:write offline_access", redirectUri: "https://abc.chromiumapp.org/", fetch: f });

test("PKCE: the challenge is the verifier's SHA-256, base64url", async () => {
  const { verifier, challenge } = await pkce();
  assert.ok(verifier.length >= 43 && verifier.length <= 128);
  assert.equal(challenge, createHash("sha256").update(verifier).digest("base64url"));
});

test("the authorize address asks for our client, S256, the exact redirect, and the MCP resource", () => {
  const u = new URL(authorizeUrl(c(), { challenge: "ch", state: "st" }));
  assert.equal(`${u.origin}${u.pathname}`, "https://mcp.example/authorize");
  assert.deepEqual(Object.fromEntries(u.searchParams), {
    response_type: "code", client_id: "wantmcp-chrome", redirect_uri: "https://abc.chromiumapp.org/", scope: "lists:write offline_access",
    state: "st", code_challenge: "ch", code_challenge_method: "S256", resource: "https://mcp.example/mcp",
  });
});

test("the code comes back only to our address, with our state and issuer", () => {
  assert.equal(codeFrom("https://abc.chromiumapp.org/?code=K&state=st&iss=https%3A%2F%2Fmcp.example", c(), "st"), "K");
  assert.throws(() => codeFrom("https://abc.chromiumapp.org/?code=K&state=other", c(), "st"), (e: AuthError) => e.code === "state");
  assert.throws(() => codeFrom("https://evil.chromiumapp.org/?code=K&state=st", c(), "st"), (e: AuthError) => e.code === "state");
  assert.throws(() => codeFrom("https://abc.chromiumapp.org/?code=K&state=st&iss=https%3A%2F%2Fevil.example", c(), "st"), (e: AuthError) => e.code === "state");
  assert.throws(() => codeFrom("https://abc.chromiumapp.org/?error=access_denied&state=st", c(), "st"), (e: AuthError) => e.code === "denied");
});

test("exchanging the code and refreshing: form posts to the token endpoint, expiry from expires_in", async () => {
  calls.length = 0;
  const f = fakeFetch((b) => (b.get("grant_type") === "authorization_code" ? [200, { access_token: "A1", refresh_token: "R1", expires_in: 3600 }] : [200, { access_token: "A2", expires_in: 60 }]));
  const t = await exchangeCode(c(f), "K", "V", 1_000);
  assert.deepEqual(t, { access_token: "A1", refresh_token: "R1", expires_at: 1_000 + 3_600_000 });
  assert.equal(calls[0]!.url, "https://mcp.example/oauth/token");
  assert.deepEqual(Object.fromEntries(calls[0]!.body), { grant_type: "authorization_code", code: "K", redirect_uri: "https://abc.chromiumapp.org/", code_verifier: "V", client_id: "wantmcp-chrome", resource: "https://mcp.example/mcp" });
  const r = await refreshTokens(c(f), "R1", 5_000);
  assert.deepEqual(r, { access_token: "A2", refresh_token: "R1", expires_at: 65_000 }, "a refresh that sends no new refresh token keeps the old one");
  assert.ok(expiring({ ...r, expires_at: 5_000 + 30_000 }, 5_000));
  assert.ok(!expiring(t, 1_000));
});

test("a refused exchange is an error in the server's words; revoking posts the token", async () => {
  await assert.rejects(exchangeCode(c(fakeFetch(() => [400, { error: "invalid_grant", error_description: "Code expired" }])), "K", "V"), /Code expired/);
  calls.length = 0;
  await revoke(c(fakeFetch(() => [200, {}])), "R1");
  assert.deepEqual(Object.fromEntries(calls[0]!.body), { token: "R1", token_type_hint: "refresh_token", client_id: "wantmcp-chrome" });
});
