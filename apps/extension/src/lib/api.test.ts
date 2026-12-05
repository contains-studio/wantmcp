import assert from "node:assert/strict";
import { test } from "node:test";
import { Api, ApiError, type TokenStore } from "./api.ts";
import { AuthError, type AuthConfig, type Tokens } from "./auth.ts";

const auth: AuthConfig = {
  authOrigin: "https://mcp.example",
  clientId: "wantmcp-chrome",
  scope: "lists:write offline_access",
  redirectUri: "https://abc.chromiumapp.org/",
};

function memoryStore(initial: Tokens | null): TokenStore & { current: () => Tokens | null } {
  let state = initial;
  return {
    get: async () => state,
    set: async (t) => {
      state = t;
    },
    current: () => state,
  };
}

test("a refused 4xx refresh clears stored tokens and reports signed_out", async () => {
  const store = memoryStore({ access_token: "old", refresh_token: "bad", expires_at: 0 });
  const api = new Api("https://api.example", auth, store, async () =>
    new Response(JSON.stringify({ error: "invalid_grant", error_description: "Refresh expired" }), { status: 400, headers: { "Content-Type": "application/json" } }),
  );
  await assert.rejects(api.lists(), (e: ApiError) => e.code === "signed_out" && e.status === 401);
  assert.equal(store.current(), null);
});

test("a network error during refresh rethrows and preserves stored tokens", async () => {
  const initial: Tokens = { access_token: "old", refresh_token: "r1", expires_at: 0 };
  const store = memoryStore(initial);
  const api = new Api("https://api.example", auth, store, async () => {
    throw new TypeError("Failed to fetch");
  });
  await assert.rejects(api.lists(), (e: Error) => e instanceof TypeError && e.message === "Failed to fetch");
  assert.deepEqual(store.current(), initial);
});

test("a 503 during refresh rethrows AuthError and preserves stored tokens", async () => {
  const initial: Tokens = { access_token: "old", refresh_token: "r1", expires_at: 0 };
  const store = memoryStore(initial);
  const api = new Api("https://api.example", auth, store, async () =>
    new Response(JSON.stringify({ error: "temporarily_unavailable" }), { status: 503, headers: { "Content-Type": "application/json" } }),
  );
  await assert.rejects(api.lists(), (e: unknown) => e instanceof AuthError && e.status === 503);
  assert.deepEqual(store.current(), initial);
});

test("concurrent calls while expiring share a single refresh request", async () => {
  const store = memoryStore({ access_token: "old", refresh_token: "r1", expires_at: 0 });
  let refreshes = 0;
  let listsCalls = 0;
  let whoamiCalls = 0;
  const fetchFn: typeof fetch = async (url, init) => {
    const u = String(url);
    if (u === "https://mcp.example/oauth/token") {
      refreshes += 1;
      return new Response(JSON.stringify({ access_token: "fresh", refresh_token: "r2", expires_in: 3600 }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    assert.equal((init?.headers as Record<string, string>)?.Authorization, "Bearer fresh");
    if (u === "https://api.example/v1/me/lists") {
      listsCalls += 1;
      return new Response(JSON.stringify([]), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    if (u === "https://api.example/v1/whoami") {
      whoamiCalls += 1;
      return new Response(JSON.stringify({ actor: { kind: "agent" } }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    throw new Error(`Unexpected URL: ${u}`);
  };
  const api = new Api("https://api.example", auth, store, fetchFn);
  const [lists, who] = await Promise.all([api.lists(), api.whoami()]);
  assert.deepEqual(lists, []);
  assert.deepEqual(who, { actor: { kind: "agent" } });
  assert.equal(refreshes, 1);
  assert.equal(listsCalls, 1);
  assert.equal(whoamiCalls, 1);
  assert.equal(store.current()?.access_token, "fresh");
  assert.equal(store.current()?.refresh_token, "r2");
});

test("two popups (two Api instances on one store) refresh once: the second finds the first one's token", async () => {
  const store = memoryStore({ access_token: "old", refresh_token: "r1", expires_at: 0 });
  let refreshes = 0;
  const fetchFn: typeof fetch = async (url) => {
    if (String(url) === "https://mcp.example/oauth/token") {
      refreshes += 1;
      await new Promise((r) => setTimeout(r, 20));
      return new Response(JSON.stringify({ access_token: `fresh${refreshes}`, refresh_token: `r${refreshes + 1}`, expires_in: 3600 }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    return new Response("[]", { status: 200, headers: { "Content-Type": "application/json" } });
  };
  const a = new Api("https://api.example", auth, store, fetchFn);
  const b = new Api("https://api.example", auth, store, fetchFn);
  await Promise.all([a.lists(), b.lists()]);
  assert.equal(refreshes, 1, "a second refresh with r1 would make the stored r2 stale");
  assert.equal(store.current()?.refresh_token, "r2");
});
