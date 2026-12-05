import { expect, test } from "@playwright/test";
import { DEMO, resetMock, signIn } from "./helpers";

test.beforeAll(resetMock);

const next = "/authorize?response_type=code&client_id=wantmcp-chrome&state=s";
const state = "s".repeat(32);
const go = (page: import("@playwright/test").Page, q: Record<string, string>) =>
  page.request.get(`/oauth/continue?${new URLSearchParams(q)}`, { maxRedirects: 0 });

test("signing in on the OAuth pages from the website (server SPEC 37): a pass when signed in here, none when not", async ({ page }) => {
  const out = await go(page, { state, next });
  expect(out.status()).toBe(302);
  const back = new URL(out.headers().location!);
  expect(`${back.origin}${back.pathname}`).toBe("https://mcp.wantmcp.com/oauth/handoff");
  expect([back.searchParams.get("next"), back.searchParams.get("code")]).toEqual([next, null]);
  expect(out.headers()["cache-control"]).toContain("no-store");

  await signIn(page, DEMO);
  const signedIn = new URL((await go(page, { state, next })).headers().location!);
  expect(signedIn.searchParams.get("next")).toBe(next);
  expect(signedIn.searchParams.get("code")).toMatch(/^hof_/);

  // Only ever back into the sign-in pages' /authorize, and no pass for a malformed state.
  expect(new URL((await go(page, { state, next: "https://evil.example/" })).headers().location!).searchParams.get("next")).toBe("/authorize");
  expect(new URL((await go(page, { state: "short", next })).headers().location!).searchParams.get("code")).toBeNull();
});
