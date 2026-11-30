/**
 * Hidden spam mock API tests: auth rules (human web sessions only, writer vs author/owner vs owner-only)
 * and filtering from normal list detail, feeds, suggestions, comments, Needs you, and summary counts.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { handleMockRequest, resetMockStore } from "./api.ts";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const call = async (method: string, path: string, token?: string, body?: unknown): Promise<{ status: number; body: any }> => {
  const res = await handleMockRequest(
    new Request(`http://mock/v1${path}`, {
      method,
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  );
  const t = await res.text();
  return { status: res.status, body: t ? JSON.parse(t) : null };
};

async function session(email: string) {
  await call("POST", "/auth/code", undefined, { email });
  return (await call("POST", "/auth/verify", undefined, { email, code: "123456" })).body.token as string;
}

test("spam endpoints reject unauthenticated callers (401) and agent keys (403)", async () => {
  resetMockStore();
  const owner = await session("demo@example.com");
  const keyRes = await call("POST", "/lists/lst_desk2026/keys", owner, { agent_name: "Bot" });
  assert.equal(keyRes.status, 201);
  const agentKey = keyRes.body.key as string;

  const list = (await call("GET", "/lists/lst_desk2026", owner)).body;
  const itemId = list.items[0].id as string;
  const entryId = list.items[0].entries[0].id as string;
  const commentRes = await call("POST", "/comments", owner, { target_type: "item", target_id: itemId, body: "A note" });
  const commentId = commentRes.body.id as string;

  for (const [method, path] of [
    ["POST", `/items/${itemId}/spam`],
    ["DELETE", `/items/${itemId}/spam`],
    ["POST", `/entries/${entryId}/spam`],
    ["DELETE", `/entries/${entryId}/spam`],
    ["POST", `/comments/${commentId}/spam`],
    ["DELETE", `/comments/${commentId}/spam`],
    ["GET", "/lists/lst_desk2026/spam"],
  ] as const) {
    assert.equal((await call(method, path)).status, 401, `${method} ${path} anon`);
    assert.equal((await call(method, path, agentKey)).status, 403, `${method} ${path} agent`);
  }
});

test("spam auth rules: member vs owner on items, suggested entries, listed entries, comments, and restore", async () => {
  resetMockStore();
  const owner = await session("demo@example.com");
  const member = await session("heron@example.com"); // member on lst_desk2026

  const list = (await call("GET", "/lists/lst_desk2026", owner)).body;
  const item = list.items[0];
  const ownerListedEntry = item.entries.find((e: { status: string }) => e.status === "listed");
  const suggestedEntry = list.items.flatMap((i: { entries: Array<{ id: string; status: string }> }) => i.entries).find((e: { status: string }) => e.status === "suggested");
  assert.ok(ownerListedEntry && suggestedEntry);

  // Member creates their own listed entry and comment; owner creates a comment.
  const memberEntry = (await call("POST", `/items/${item.id}/entries`, member, {
    title: "Member find",
    product_url: "https://shop.example/member-find",
    retailer: "Shop",
  })).body;
  const ownerComment = (await call("POST", "/comments", owner, { target_type: "item", target_id: item.id, body: "Owner comment" })).body;
  const memberComment = (await call("POST", "/comments", member, { target_type: "item", target_id: item.id, body: "Member comment" })).body;

  // Member CANNOT mark owner's listed entry or owner's comment as spam.
  assert.equal((await call("POST", `/entries/${ownerListedEntry.id}/spam`, member)).status, 403);
  assert.equal((await call("POST", `/comments/${ownerComment.id}/spam`, member)).status, 403);

  // Member CAN mark their own listed entry, their own comment, a suggested entry, and any item as spam.
  const mEntrySpam = await call("POST", `/entries/${memberEntry.id}/spam`, member);
  assert.equal(mEntrySpam.status, 200);
  assert.equal(mEntrySpam.body.spam, true);
  assert.ok(mEntrySpam.body.spam_at);

  const mCommentSpam = await call("POST", `/comments/${memberComment.id}/spam`, member);
  assert.equal(mCommentSpam.status, 200);
  assert.equal(mCommentSpam.body.spam, true);

  const sEntrySpam = await call("POST", `/entries/${suggestedEntry.id}/spam`, member);
  assert.equal(sEntrySpam.status, 200);
  assert.equal(sEntrySpam.body.spam, true);

  const itemSpam = await call("POST", `/items/${item.id}/spam`, member);
  assert.equal(itemSpam.status, 200);
  assert.equal(itemSpam.body.spam, true);

  // Member CANNOT read GET /lists/:id/spam or unmark (DELETE) anything.
  assert.equal((await call("GET", "/lists/lst_desk2026/spam", member)).status, 403);
  assert.equal((await call("DELETE", `/items/${item.id}/spam`, member)).status, 403);
  assert.equal((await call("DELETE", `/entries/${memberEntry.id}/spam`, member)).status, 403);
  assert.equal((await call("DELETE", `/comments/${memberComment.id}/spam`, member)).status, 403);

  // Owner CAN inspect GET /lists/:id/spam and sees all marked records with spam_by handle.
  const spamList = await call("GET", "/lists/lst_desk2026/spam", owner);
  assert.equal(spamList.status, 200);
  assert.equal(spamList.body.list_id, "lst_desk2026");
  assert.equal(spamList.body.items.length, 1);
  assert.deepEqual(spamList.body.items[0].spam_by, { kind: "user", handle: "brave-heron-1207" });
  assert.equal(spamList.body.entries.length, 2);
  assert.equal(spamList.body.comments.length, 1);

  // Owner CAN unmark everything.
  const unItem = await call("DELETE", `/items/${item.id}/spam`, owner);
  assert.equal(unItem.status, 200);
  assert.deepEqual(unItem.body, { id: item.id, spam: false, spam_at: null });
  assert.equal((await call("DELETE", `/entries/${memberEntry.id}/spam`, owner)).status, 200);
  assert.equal((await call("DELETE", `/entries/${suggestedEntry.id}/spam`, owner)).status, 200);
  assert.equal((await call("DELETE", `/comments/${memberComment.id}/spam`, owner)).status, 200);

  const after = await call("GET", "/lists/lst_desk2026/spam", owner);
  assert.deepEqual(after.body, { list_id: "lst_desk2026", items: [], entries: [], comments: [] });
});

test("spam is hidden from list detail, feeds, suggestions, comments, Needs you, and counts, and returns on restore", async () => {
  resetMockStore();
  const owner = await session("demo@example.com");
  const team = await session("team@example.com");

  // 1. Mark a held outsider item on lst_feedback as spam: disappears from list detail, awaiting_review, and Needs you.
  const fbBefore = (await call("GET", "/lists/lst_feedback", team)).body;
  const heldItem = fbBefore.items.find((i: { pending_review: boolean }) => i.pending_review);
  assert.ok(heldItem);
  assert.equal(fbBefore.awaiting_review, 1);
  const teamNyBefore = (await call("GET", "/me/needs-you", team)).body;
  assert.ok(teamNyBefore.cards.some((c: { id: string }) => c.id === `held_item:${heldItem.id}`));

  assert.equal((await call("POST", `/items/${heldItem.id}/spam`, team)).status, 200);

  const fbAfter = (await call("GET", "/lists/lst_feedback", team)).body;
  assert.equal(fbAfter.awaiting_review, 0);
  assert.ok(!fbAfter.items.some((i: { id: string }) => i.id === heldItem.id));
  const teamNyAfter = (await call("GET", "/me/needs-you", team)).body;
  assert.ok(!teamNyAfter.cards.some((c: { id: string }) => c.id === `held_item:${heldItem.id}`));

  // 2. Mark a suggested entry on lst_desk2026 as spam: disappears from suggestions, Needs you, and entry_counts.suggested.
  const deskBefore = (await call("GET", "/lists/lst_desk2026", owner)).body;
  const sug = deskBefore.items.flatMap((i: { entries: Array<{ id: string; status: string }> }) => i.entries).find((e: { status: string }) => e.status === "suggested");
  assert.ok(sug);
  const nyBefore = (await call("GET", "/me/needs-you", owner)).body;
  assert.ok(nyBefore.cards.some((c: { id: string }) => c.id === `suggestion:${sug.id}`));

  assert.equal((await call("POST", `/entries/${sug.id}/spam`, owner)).status, 200);

  const nyAfter = (await call("GET", "/me/needs-you", owner)).body;
  assert.ok(!nyAfter.cards.some((c: { id: string }) => c.id === `suggestion:${sug.id}`));
  const sugList = (await call("GET", "/lists/lst_desk2026/suggestions", owner)).body;
  assert.ok(!sugList.data.some((r: { entry: { id: string } }) => r.entry.id === sug.id));

  // 3. Mark a listed entry as spam: disappears from public feed, /me/feed, and list detail.
  const listed = deskBefore.items[0].entries.find((e: { status: string }) => e.status === "listed");
  assert.ok(listed);
  assert.equal((await call("POST", `/entries/${listed.id}/spam`, owner)).status, 200);
  const pubFeed = (await call("GET", "/feed")).body;
  assert.ok(!pubFeed.data.some((r: { entry: { id: string } }) => r.entry.id === listed.id));
  const myFeed = (await call("GET", "/me/feed", owner)).body;
  assert.ok(!myFeed.data.some((r: { entry: { id: string } }) => r.entry.id === listed.id));

  // 4. Mark an item as spam: item_count drops on public list, writer list, and /me/lists?include=summary.
  const countBefore = deskBefore.item_count as number;
  const itemId = deskBefore.items[0].id as string;
  assert.equal((await call("POST", `/items/${itemId}/spam`, owner)).status, 200);
  const pubDesk = (await call("GET", "/lists/lst_desk2026")).body;
  assert.equal(pubDesk.item_count, countBefore - 1);
  assert.ok(!pubDesk.items.some((i: { id: string }) => i.id === itemId));
  const myLists = (await call("GET", "/me/lists?include=summary", owner)).body;
  const deskCard = myLists.data.find((l: { id: string }) => l.id === "lst_desk2026");
  assert.equal(deskCard.item_count, countBefore - 1);
  assert.equal(deskCard.summary.items, countBefore - 1);

  // 5. Restoring the item brings it and its count back.
  assert.equal((await call("DELETE", `/items/${itemId}/spam`, owner)).status, 200);
  const pubDeskRestored = (await call("GET", "/lists/lst_desk2026")).body;
  assert.equal(pubDeskRestored.item_count, countBefore);
  assert.ok(pubDeskRestored.items.some((i: { id: string }) => i.id === itemId));
});
