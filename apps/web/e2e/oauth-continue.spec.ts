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
  expect(`${back.origin}${back.pathname}`).toBe("https://mcp.sharelist.app/oauth/handoff");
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

test("the other way (server SPEC 37.2): a pass from the OAuth pages signs this browser in, only with its own state", async ({ page, browser }) => {
  // The OAuth pages make passes on the real server; here the mock makes one for the demo person, for a state.
  await signIn(page, DEMO);
  const code = new URL((await go(page, { state, next })).headers().location!).searchParams.get("code")!;
  const other = await browser.newContext();
  const fresh = await other.newPage();
  const base = new URL(page.url()).origin;
  const accept = (q: Record<string, string>) => fresh.request.get(`/oauth/accept?${new URLSearchParams(q)}`, { maxRedirects: 0 });
  await fresh.goto(`${base}/`);

  // No state cookie in this browser: no session, the sign-in page as before.
  const refused = await accept({ code, next: "/app" });
  expect(refused.headers().location).toBe("/login?next=%2Fapp&wm_mcp=0");

  await other.addCookies([{ name: "wm_accept", value: state, url: base }]);
  const ok = await accept({ code, next: "/app" });
  expect(ok.headers().location).toBe("/app");
  expect(ok.headersArray().filter((h) => h.name.toLowerCase() === "set-cookie").map((h) => h.value).join("\n")).toMatch(/wm_session=mock_sess_/);
  await fresh.goto(`${base}/app`);
  await expect(fresh).toHaveURL(/\/app$/);

  // Used once.
  await other.addCookies([{ name: "wm_accept", value: state, url: base }]);
  expect((await accept({ code, next: "/app" })).headers().location).toBe("/login?next=%2Fapp&wm_mcp=0");
  await other.close();
});
