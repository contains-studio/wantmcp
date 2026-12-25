import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { applyWorkspaceHeaders, isPluginWorkspace, requireStandaloneHandoff, WORKSPACE_ORIGIN, workspaceEntryDocument, workspaceRequestAllowed } from "./workspace.server.ts";

const workspace = new URL("/app", WORKSPACE_ORIGIN);
const website = new URL("https://sharelist.app/app");

test("only this plugin's remote host and sandbox can frame the workspace", () => {
  const headers = new Headers({ "x-frame-options": "DENY", "content-security-policy": "script-src 'nonce-abc'; frame-ancestors 'none'; object-src 'none'" });
  applyWorkspaceHeaders(website, headers);
  assert.equal(headers.get("x-frame-options"), "DENY");
  assert.match(headers.get("content-security-policy")!, /frame-ancestors 'none'/);
  applyWorkspaceHeaders(workspace, headers);
  assert.equal(headers.get("x-frame-options"), null);
  const hash = createHash("sha256").update("https://mcp.sharelist.app/mcp").digest("hex").slice(0, 32);
  const oldHash = createHash("sha256").update("https://mcp.wantmcp.com/mcp").digest("hex").slice(0, 32);
  assert.equal(headers.get("content-security-policy"), [
    "script-src 'nonce-abc'", "object-src 'none'",
    "frame-ancestors 'self' https://chatgpt.com https://sharelist-app.web-sandbox.oaiusercontent.com https://workspace-sharelist-app.web-sandbox.oaiusercontent.com " +
      `https://mcp-endpoint-${hash}.web-sandbox.oaiusercontent.com ` +
      "https://wantmcp-com.web-sandbox.oaiusercontent.com https://workspace-wantmcp-com.web-sandbox.oaiusercontent.com " +
      `https://mcp-endpoint-${oldHash}.web-sandbox.oaiusercontent.com`,
  ].join("; "));
  assert.equal(headers.get("cache-control"), "private, no-store");
});

test("session creation and attempt expiry remain separate, partitioned, host-only cookies", () => {
  const headers = new Headers();
  headers.append("set-cookie", "wm_session=abc; Path=/; Domain=sharelist.app; HttpOnly; SameSite=Lax; Max-Age=900; Secure");
  headers.append("set-cookie", "wm_attempt=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Secure");
  applyWorkspaceHeaders(workspace, headers);
  assert.deepEqual(headers.getSetCookie(), [
    "wm_session=abc; Path=/; HttpOnly; Max-Age=900; Secure; SameSite=None; Partitioned",
    "wm_attempt=; Path=/; HttpOnly; Max-Age=0; Secure; SameSite=None; Partitioned",
  ]);
});

test("workspace mutations require an exact matching origin and browser handoff routes stay closed", () => {
  for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
    for (const origin of [null, "null", "https://chatgpt.com", website.origin, WORKSPACE_ORIGIN + ".example"]) {
      const request = new Request(workspace, { method, headers: origin ? { origin } : {} });
      assert.equal(workspaceRequestAllowed(request, workspace), false);
    }
    const request = new Request(workspace, { method, headers: { origin: WORKSPACE_ORIGIN } });
    assert.equal(workspaceRequestAllowed(request, workspace), true);
  }
  for (const path of ["/oauth/continue", "/oauth/accept", "/oauth/continue.data", "/oauth/accept/"]) {
    const url = new URL(path, WORKSPACE_ORIGIN);
    assert.throws(() => requireStandaloneHandoff(url), error => error instanceof Response && error.status === 404);
  }
  assert.equal(workspaceRequestAllowed(new Request(workspace), workspace), true);
  const read = (site: string, mode: string) => new Request(workspace, { headers: { "sec-fetch-site": site, "sec-fetch-mode": mode } });
  assert.equal(workspaceRequestAllowed(read("cross-site", "no-cors"), workspace), false);
  assert.equal(workspaceRequestAllowed(read("cross-site", "cors"), workspace), false);
  assert.equal(workspaceRequestAllowed(read("cross-site", "navigate"), workspace), true);
  assert.equal(workspaceRequestAllowed(read("same-origin", "cors"), workspace), true);
});


test("reads carrying cookies require same-origin provenance, including document navigation", () => {
  const allowed = (headers: Record<string, string>, method = "GET") => workspaceRequestAllowed(
    new Request(workspace, { method, headers: { cookie: "wm_session=fixture", ...headers } }), workspace,
  );
  for (const method of ["GET", "HEAD"]) {
    assert.equal(allowed({ "sec-fetch-site": "same-origin" }, method), true);
    assert.equal(allowed({ referer: WORKSPACE_ORIGIN + "/plugin/open" }, method), true);
    for (const site of ["cross-site", "same-site", "none"]) {
      assert.equal(allowed({ "sec-fetch-site": site, "sec-fetch-mode": "navigate" }, method), false);
    }
    assert.equal(allowed({}, method), false);
    assert.equal(allowed({ referer: website.href }, method), false);
    assert.equal(allowed({ referer: "invalid" }, method), false);
  }
});

test("workspace entry is an uncached frame-protected document with no attached session", async () => {
  const entry = workspaceEntryDocument();
  assert.equal(entry.headers.get("cache-control"), "private, no-store");
  assert.equal(entry.headers.get("referrer-policy"), "same-origin");
  assert.equal(entry.headers.get("set-cookie"), null);
  assert.equal(entry.headers.get("location"), null);
  const body = await entry.text();
  const nonce = body.match(/<script nonce="([^"]+)">/)?.[1];
  assert.ok(nonce);
  const policy = entry.headers.get("content-security-policy")!;
  assert.ok(policy.includes(`script-src 'nonce-${nonce}'`));
  const pageHeaders = new Headers();
  applyWorkspaceHeaders(workspace, pageHeaders);
  assert.equal(policy.split("; ").find(value => value.startsWith("frame-ancestors ")), pageHeaders.get("content-security-policy"));
});

test("the two plugin workspaces accept writes only from their own origin", () => {
  const old = new URL("https://workspace.wantmcp.com/app");
  for (const target of [old, workspace]) {
    assert.equal(isPluginWorkspace(target), true);
    for (const from of [old, workspace, website]) {
      const request = new Request(target, { method: "POST", headers: { origin: from.origin } });
      assert.equal(workspaceRequestAllowed(request, target), from.origin === target.origin);
    }
  }
  assert.equal(isPluginWorkspace(new URL("https://workspace.wantmcp.com.example/app")), false);
});
