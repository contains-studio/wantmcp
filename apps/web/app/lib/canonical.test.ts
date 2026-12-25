import assert from "node:assert/strict";
import test from "node:test";
import { canonicalRedirect } from "./canonical.ts";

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
    for (const path of ["/", "/l/lst_a?look=sheet#itm_b", "/invite/abc?next=%2Fapp", "/unsubscribe?token=abc%2Bdef"]) {
      assert.equal(canonicalRedirect(origin + path), "https://sharelist.app" + path);
    }
    assert.equal(canonicalRedirect(origin + "/skills/list-want-mcp.zip"), "https://sharelist.app/skills/sharelist.zip");
    assert.equal(canonicalRedirect(origin + "/for/the-want-mcp-vs-todoist"), "https://sharelist.app/compare/todoist");
  }
  assert.equal(canonicalRedirect("https://workspace.wantmcp.com/app"), null);
  assert.equal(canonicalRedirect("https://wantmcp.com.example/l/abc"), null);
});
