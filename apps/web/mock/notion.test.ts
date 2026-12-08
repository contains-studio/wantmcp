import assert from "node:assert/strict";
import test from "node:test";
import { handleMockRequest, resetMockStore } from "./api.ts";

const call = async (method: string, path: string, token?: string, body?: unknown) => {
  const res = await handleMockRequest(
    new Request(`http://mock/v1${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { "content-type": "application/json" } : {}),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  );
  const text = await res.text();
  return { status: res.status, headers: res.headers, body: text ? JSON.parse(text) : null };
};

async function session(email: string) {
  await call("POST", "/auth/code", undefined, { email });
  return (await call("POST", "/auth/verify", undefined, { email, code: "123456" })).body.token as string;
}

test("notion mock: token & OAuth connection, check, disconnect, and agent refusal", async () => {
  resetMockStore();
  const token = await session(`notion-${Date.now()}@example.com`);

  const init = await call("GET", "/me/integrations/notion", token);
  assert.equal(init.status, 200);
  assert.equal(init.body.oauth_available, true);
  assert.equal(init.body.connection, null);

  // Agents cannot read or mutate Notion connections.
  const agentRes = await call("GET", "/me/integrations/notion", "wk_democodexkeyaaaaaaaaaaaaaaaaaaaaaaa");
  assert.equal(agentRes.status, 403);

  // Bad token rejected cleanly.
  const bad = await call("PUT", "/me/integrations/notion/token", token, { token: "bad_token" });
  assert.equal(bad.status, 400);

  // Valid token connects and verifies.
  const conn = await call("PUT", "/me/integrations/notion/token", token, { token: "ntn_live_token_9876" });
  assert.equal(conn.status, 200);
  assert.equal(conn.body.auth_kind, "token");
  assert.equal(conn.body.last4, "9876");
  assert.equal(conn.body.status, "ok");

  const checked = await call("POST", "/me/integrations/notion/check", token, {});
  assert.equal(checked.status, 200);
  assert.equal(checked.body.status, "ok");

  // Disconnect cleans up.
  const del = await call("DELETE", "/me/integrations/notion", token);
  assert.equal(del.status, 200);
  assert.equal(del.body.disconnected, true);

  // OAuth start + exchange flow works cleanly.
  const start = await call("GET", "/me/integrations/notion/oauth/start", token);
  assert.equal(start.status, 200);
  const authUrl = new URL(start.body.authorize_url, "http://mock");
  const exchanged = await call("POST", "/me/integrations/notion/oauth/exchange", token, {
    code: authUrl.searchParams.get("code"),
    state: authUrl.searchParams.get("state"),
  });
  assert.equal(exchanged.status, 200);
  assert.equal(exchanged.body.auth_kind, "oauth");
});

test("notion mock: browse sources, preview, deduped import, export, and notion_sync masking", async () => {
  resetMockStore();
  const holderEmail = `routines-notion-${Date.now()}@example.com`;
  const holderToken = await session(holderEmail);
  await call("PUT", "/me/integrations/notion/token", holderToken, { token: "ntn_mock_123456" });

  const sources = await call("GET", "/me/integrations/notion/sources?q=Home", holderToken);
  assert.equal(sources.status, 200);
  assert.equal(sources.body.data.length, 1);
  assert.equal(sources.body.data[0].id, "ds_home_wishlist");

  const preview = await call("GET", "/me/integrations/notion/sources/data_source/ds_home_wishlist/preview", holderToken);
  assert.equal(preview.status, 200);
  assert.equal(preview.body.recommended_format, "shopping");
  assert.ok(preview.body.sample_items.length >= 2);

  // Import into a new list with custom fields + live sync routine.
  const imported = await call("POST", "/integrations/notion/import", holderToken, {
    source_kind: "data_source",
    source_id: "ds_home_wishlist",
    title: "Studio Upgrades",
    create_sync_routine: true,
    sync_direction: "two_way",
  });
  assert.equal(imported.status, 201);
  assert.equal(imported.body.imported, 3);
  assert.equal(imported.body.updated, 0);
  assert.ok(imported.body.fields_created.includes("budget"));
  assert.equal(imported.body.routine.kind, "notion_sync");
  assert.equal(imported.body.routine.syncs_notion.direction, "two_way");

  // Re-import into the same list updates existing items without duplicating them.
  const reimported = await call("POST", "/integrations/notion/import", holderToken, {
    source_kind: "data_source",
    source_id: "ds_home_wishlist",
    list_id: imported.body.list.id,
  });
  assert.equal(reimported.status, 201);
  assert.equal(reimported.body.imported, 0);
  assert.equal(reimported.body.updated, 3);

  // List export creates a new discoverable Notion database under parent page.
  const exported = await call("POST", `/lists/${imported.body.list.id}/notion/export`, holderToken, {
    parent_page_id: "pg_projects_hub",
    title: "Exported Studio Upgrades",
  });
  assert.equal(exported.status, 201);
  assert.equal(exported.body.exported, 3);
  assert.match(exported.body.url, /^https:\/\/www\.notion\.so\//);

  // Share the list with another member and verify non-holder cannot read target_id/target_url or run Sync now.
  const otherEmail = `routines-other-${Date.now()}@example.com`;
  const otherToken = await session(otherEmail);
  const inv = await call("POST", `/lists/${imported.body.list.id}/invites`, holderToken, {
    email: otherEmail,
    role: "member",
  });
  assert.equal(inv.status, 201);
  const inviteToken = inv.headers.get("x-dev-invite-token");
  assert.ok(inviteToken);
  const accepted = await call("POST", `/invites/${inviteToken}/accept`, otherToken, {});
  assert.equal(accepted.status, 200);
  const memberRoutines = await call("GET", `/lists/${imported.body.list.id}/routines`, otherToken);
  assert.equal(memberRoutines.status, 200);
  const memberNs = memberRoutines.body.data.find((r: { kind: string }) => r.kind === "notion_sync");
  assert.equal("target_id" in memberNs.settings, false);
  assert.equal("target_url" in memberNs.settings, false);
  assert.equal((await call("POST", `/routines/${memberNs.id}/run`, otherToken, {})).status, 403);

  // Disconnecting Notion blocks active notion_sync routines cleanly.
  assert.equal((await call("DELETE", "/me/integrations/notion", holderToken)).status, 200);
  const holderRoutines = await call("GET", `/lists/${imported.body.list.id}/routines`, holderToken);
  const afterDisconnect = holderRoutines.body.data.find((r: { id: string }) => r.id === imported.body.routine.id);
  assert.equal(afterDisconnect.blocked.reason, "notion_removed");
});
