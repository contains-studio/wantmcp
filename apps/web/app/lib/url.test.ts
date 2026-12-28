import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { hasNoPage, pageAddress, returnAddress, safeNext } from "./url.ts";

test("same-site paths pass through", () => {
  assert.equal(safeNext("/app"), "/app");
  assert.equal(safeNext("/claim"), "/claim");
  assert.equal(safeNext("/invite/inv_abc?x=1#y"), "/invite/inv_abc?x=1#y");
  assert.equal(safeNext("/for/black-friday-shopping-list"), "/for/black-friday-shopping-list");
});

test("anything that could leave the site falls back to /app", () => {
  for (const bad of [
    "/\\evil.example",
    "//evil.example",
    "/%09/evil.example",
    "/%2F/evil.example",
    "/%5Cevil.example",
    "/\n/evil.example",
    "/\t/evil.example",
    "/app\r\nSet-Cookie: x=1",
    "https://evil.example/",
    "javascript:alert(1)",
    "evil.example",
    "",
    "/%E0%A4%A",
    "/" + "a".repeat(600),
  ]) {
    assert.equal(safeNext(bad), "/app", JSON.stringify(bad));
  }
  assert.equal(safeNext(null), "/app");
  assert.equal(safeNext("//x", "/"), "/");
});

test("a data request's address becomes the page's own", () => {
  const at = (path: string) => pageAddress(`https://sharelist.app${path}`);
  assert.equal(at("/app/account.data"), "/app/account");
  assert.equal(at("/_.data"), "/");
  assert.equal(at("/themes/_.data"), "/themes/");
  assert.equal(at("/app/account.data?_routes=routes%2Faccount"), "/app/account");
  assert.equal(at("/app/new.data?format=shopping&_routes=root&title=Wants"), "/app/new?format=shopping&title=Wants");
  assert.equal(at("/app?index&list=lst_1"), "/app?list=lst_1");
});

test("an address with nothing to remove is left exactly as it was", () => {
  for (const path of ["/", "/app/account", "/l/lst_1?new=1", "/connect/key?app=My%20app&to=a%2Fb~c", "/for/x?list=a+b&empty"]) {
    assert.equal(pageAddress(`https://sharelist.app${path}`), path);
  }
});

test("a path that resolves to one starting with two slashes falls back to /app", () => {
  for (const next of ["/.//evil.example", "/a/..//evil.example", "/%2e//evil.example", "/x/%2e%2e//evil.example/p"]) assert.equal(safeNext(next), "/app", next);
  assert.equal(safeNext("/a/../app?x=//y"), "/app?x=//y");
});

/** A request as returnAddress reads it, made from `from` when that is given. */
const asked = (method: string, path: string, from?: string) => ({ method, url: `https://sharelist.app${path}`, headers: new Headers(from ? { referer: from } : {}) });

test("after signing in again: a page's own address, and for a post the page that posted", () => {
  assert.equal(returnAddress(asked("GET", "/app/account.data?_routes=routes%2Faccount", "https://sharelist.app/app")), "/app/account");
  assert.equal(returnAddress(asked("POST", "/app/needs-you.data", "https://sharelist.app/app?tab=1")), "/app?tab=1");
  assert.equal(returnAddress(asked("POST", "/app/needs-you.data?index", "https://other.example/x")), "/app/needs-you");
});

test("after signing in again: a background request goes to the page it was made from, else /app", () => {
  for (const path of ["/app/needs-you/card/crd_1.data", "/app/routines/rtn_1/runs/run_1.data", "/live?list=lst_1&after=3"]) {
    assert.equal(returnAddress(asked("GET", path, "https://sharelist.app/app/needs-you?from=mail")), "/app/needs-you?from=mail", path);
    for (const from of [undefined, "https://other.example/x", "not an address"]) assert.equal(returnAddress(asked("GET", path, from)), "/app", path);
  }
});

test("after signing in again: never a claim link's own page, whose address holds its token", () => {
  assert.equal(returnAddress(asked("POST", "/theme.data", "https://sharelist.app/claim/clm_secret")), "/app");
  assert.equal(returnAddress(asked("GET", "/live?scope=me", "https://sharelist.app/claim/clm_secret")), "/app");
  assert.equal(returnAddress(asked("POST", "/claim/clm_secret")), "/app");
  assert.equal(returnAddress(asked("GET", "/claim.data")), "/claim");
});

test("every address that answers with data and can end at sign-in is known to have no page", () => {
  // Files without a page of their own (.ts) that ask the API as the person. These are opened by address, so signing in
  // comes back to them and they carry on; any other must be in hasNoPage.
  const OPENED = ["app-notice-open", "app-notion-oauth-callback", "app-skills-redirect", "oauth-accept", "oauth-continue", "file", "entry-files", "sitemap", "test-reset"];
  const routes = [...readFileSync(new URL("../routes.ts", import.meta.url), "utf8").matchAll(/route\("([^"]+)", "routes\/([^"]+)\.ts"/g)];
  const asking = routes.filter(([, , file]) => /lib\/(api|auth|waiting)\.server"/.test(readFileSync(new URL(`../routes/${file}.ts`, import.meta.url), "utf8")));
  assert.ok(asking.length >= OPENED.length);
  for (const [, path, file] of asking) assert.equal(hasNoPage(`/${path!.replace(/:\w+/g, "x1")}`), !OPENED.includes(file!), `${path} (routes/${file}.ts)`);
  for (const page of ["/app/needs-you", "/app/routines/x1/runs", "/app/routines/x1/state", "/l/x1"]) assert.equal(hasNoPage(page), false, page);
});
