import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { applyWorkspaceHeaders, requireStandaloneHandoff, WORKSPACE_ORIGIN, workspaceRequestAllowed } from "./workspace.server.ts";

const workspace = new URL("/app", WORKSPACE_ORIGIN);
const website = new URL("https://wantmcp.com/app");

test("only this plugin's remote host and sandbox can frame the workspace", () => {
  const headers = new Headers({ "x-frame-options": "DENY", "content-security-policy": "script-src 'nonce-abc'; frame-ancestors 'none'; object-src 'none'" });
  applyWorkspaceHeaders(website, headers);
  assert.equal(headers.get("x-frame-options"), "DENY");
  assert.match(headers.get("content-security-policy")!, /frame-ancestors 'none'/);
  applyWorkspaceHeaders(workspace, headers);
  assert.equal(headers.get("x-frame-options"), null);
  const hash = createHash("sha256").update("https://mcp.wantmcp.com/mcp").digest("hex").slice(0, 32);
  assert.equal(headers.get("content-security-policy"), [
    "script-src 'nonce-abc'", "object-src 'none'",
    "frame-ancestors 'self' https://chatgpt.com https://workspace-wantmcp-com.web-sandbox.oaiusercontent.com " +
      `https://mcp-endpoint-${hash}.web-sandbox.oaiusercontent.com`,
  ].join("; "));
  assert.equal(headers.get("cache-control"), "private, no-store");
});

test("session creation and attempt expiry remain separate, partitioned, host-only cookies", () => {
  const headers = new Headers();
  headers.append("set-cookie", "wm_session=abc; Path=/; Domain=wantmcp.com; HttpOnly; SameSite=Lax; Max-Age=900; Secure");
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
