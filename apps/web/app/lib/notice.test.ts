import assert from "node:assert/strict";
import { test } from "node:test";
import { noticePath } from "./routines.ts";

test("a notice's link is followed only to a path on this site", () => {
  assert.equal(noticePath("https://sharelist.app/l/lst_a#itm_b"), "/l/lst_a#itm_b");
  assert.equal(noticePath("/l/lst_a"), "/l/lst_a");
  assert.equal(noticePath("https://evil.example/x"), "/app");
  assert.equal(noticePath("//evil.example/x"), "/app");
  assert.equal(noticePath("https://wantmcp.com.example/l/lst_a"), "/app");
  assert.equal(noticePath("https://wantmcp.com//evil.example/x"), "/app");
  assert.equal(noticePath(null), "/app");
});

test("notices saved before and after the move keep their list, query and item", () => {
  const path = "/l/lst_a?sort=due&tag=tea%20and%20coffee&tag=A%2FB#itm_b";
  for (const host of ["wantmcp.com", "www.wantmcp.com", "sharelist.app", "www.sharelist.app"]) {
    assert.equal(noticePath(`https://${host}${path}`), path);
  }
});
