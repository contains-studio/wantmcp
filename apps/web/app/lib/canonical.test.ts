import assert from "node:assert/strict";
import test from "node:test";
import { canonicalRedirect, cleanMoveUrl, isOldSite, isPageNavigation } from "./canonical.ts";

/** Themes and profiles, with the queries their pages use. */
const THEME_PATHS = ["/t/thm_solar_desk", "/u/brave-heron-1207", "/u/brave-heron-1207/solar-desk?mode=dark", "/themes/community", "/themes/community?q=dusk&sort=new"];

test("www always goes to the HTTPS apex, keeping path and query", () => {
  assert.equal(canonicalRedirect("http://www.sharelist.app/"), "https://sharelist.app/");
  assert.equal(canonicalRedirect("https://www.sharelist.app/l/lst_x?view=sheet"), "https://sharelist.app/l/lst_x?view=sheet");
});

test("plain HTTP on the apex goes to HTTPS", () => {
  assert.equal(canonicalRedirect("http://sharelist.app/for?x=1"), "https://sharelist.app/for?x=1");
});

test("canonical addresses and local development are left alone", () => {
  assert.equal(canonicalRedirect("https://sharelist.app/"), null);
  assert.equal(canonicalRedirect("http://localhost:5173/app"), null);
  assert.equal(canonicalRedirect("http://127.0.0.1:8787/"), null);
});

test("saved links, invitations and old skill downloads survive the move in one hop", () => {
  for (const origin of ["http://www.wantmcp.com", "https://wantmcp.com"]) {
    for (const path of ["/", "/l/lst_a?look=sheet#itm_b", "/invite/abc?next=%2Fapp", "/unsubscribe?token=abc%2Bdef", ...THEME_PATHS]) {
      assert.equal(canonicalRedirect(origin + path), "https://sharelist.app" + path);
    }
    assert.equal(canonicalRedirect(origin + "/skills/list-want-mcp.zip"), "https://sharelist.app/skills/sharelist.zip");
    assert.equal(canonicalRedirect(origin + "/for/the-want-mcp-vs-todoist"), "https://sharelist.app/compare/todoist");
  }
  assert.equal(canonicalRedirect("https://workspace.wantmcp.com/app"), null);
  assert.equal(canonicalRedirect("https://wantmcp.com.example/l/abc"), null);
});

test("returning visitors bypass the cached reverse redirect without changing links or form values", () => {
  for (const origin of ["https://wantmcp.com", "http://www.wantmcp.com"]) {
    assert.ok(isOldSite(new URL(origin)));
    for (const path of ["/", "/connect", "/l/demo?from=email#itm_x", "/invite/code?next=%2Fapp&n=a+b&n=a%20b&token=%2B%2F%3D", ...THEME_PATHS]) {
      const moved = new URL(canonicalRedirect(origin + path, true)!);
      const expected = "https://sharelist.app" + path;
      assert.notEqual(moved.href, expected);
      assert.equal(canonicalRedirect(moved.href, true), null);
      assert.equal(cleanMoveUrl(moved), expected);
      assert.equal(canonicalRedirect(origin + path), expected);
    }
  }
  assert.equal(canonicalRedirect("https://www.sharelist.app/connect", true), "https://sharelist.app/connect");
  assert.equal(canonicalRedirect("https://wantmcp.com/?_sl_move=1", true), "https://sharelist.app/?_sl_move=1");
  assert.equal(cleanMoveUrl(new URL("https://sharelist.app//example.org/?_sl_move=1#x")), "https://sharelist.app//example.org/#x");
  for (const url of ["https://workspace.sharelist.app/?_sl_move=1", "https://sharelist.app/?_sl_move=1&key=x", "https://sharelist.app/?key=_sl_move=1"]) {
    assert.equal(cleanMoveUrl(new URL(url)), null);
  }
});

test("only document GETs take the browser detour", () => {
  const url = "https://wantmcp.com/login";
  const navigate = { "sec-fetch-mode": "navigate" };
  assert.ok(isPageNavigation(new Request(url, { headers: navigate })));
  assert.ok(isPageNavigation(new Request(url, { headers: { accept: "text/html,application/xhtml+xml" } })));
  assert.ok(!isPageNavigation(new Request(url, { headers: { accept: "text/html", "sec-fetch-mode": "cors" } })));
  assert.ok(!isPageNavigation(new Request(url, { headers: { accept: "*/*" } })));
  for (const method of ["POST", "HEAD", "OPTIONS"]) {
    assert.ok(!isPageNavigation(new Request(url, { method, headers: navigate })));
  }
  for (const host of ["workspace.wantmcp.com", "mcp.wantmcp.com", "wantmcp.com.example"]) {
    assert.ok(!isOldSite(new URL("https://" + host)));
  }
});
