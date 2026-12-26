import assert from "node:assert/strict";
import { test } from "node:test";
import { appAssociation } from "./app-association.ts";
import { canonicalRedirect } from "./canonical.ts";

const FILE = "/.well-known/apple-app-site-association";
const IDS = ["ABCDE12345.app.example.test"];

test("the site's own address answers with the file itself, as JSON, without a redirect", async () => {
  assert.equal(canonicalRedirect(`https://sharelist.app${FILE}`), null);
  const res = appAssociation(new URL(`https://sharelist.app${FILE}`), IDS)!;
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("location"), null);
  assert.match(res.headers.get("content-type")!, /^application\/json\b/);
  assert.deepEqual(await res.json(), { applinks: { details: [{ appIDs: IDS, components: [{ "/": "/t/*" }] }] } });
});

test("no other host has one, whichever way it reaches the Worker", () => {
  for (const host of [
    "www.sharelist.app", "workspace.sharelist.app",
    "wantmcp.com", "www.wantmcp.com", "workspace.wantmcp.com",
    "preview-web.example.workers.dev", "sharelist.app.example", "localhost:5173",
  ]) assert.equal(appAssociation(new URL(`https://${host}${FILE}`), IDS), null, host);
  // The hosts that only redirect send this address on like any other.
  for (const host of ["www.sharelist.app", "wantmcp.com", "www.wantmcp.com"]) assert.equal(canonicalRedirect(`https://${host}${FILE}`), `https://sharelist.app${FILE}`, host);
});

test("no app ids, or another address: none", () => {
  assert.equal(appAssociation(new URL(`https://sharelist.app${FILE}`), []), null);
  assert.equal(appAssociation(new URL("https://sharelist.app/.well-known/security.txt"), IDS), null);
});
