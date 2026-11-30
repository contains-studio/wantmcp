/** The mock's POST /feedback (authenticated) and POST /feedback/start -> POST /feedback/verify (signed-out). */
import assert from "node:assert/strict";
import test from "node:test";
import { handleMockRequest, resetMockStore } from "./api.ts";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const call = async (method: string, path: string, token?: string, body?: unknown): Promise<{ status: number; body: any; headers: Headers }> => {
  const res = await handleMockRequest(
    new Request(`http://mock/v1${path}`, {
      method,
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  );
  const t = await res.text();
  return { status: res.status, body: t ? JSON.parse(t) : null, headers: res.headers };
};

async function session(email: string) {
  await call("POST", "/auth/code", undefined, { email });
  return (await call("POST", "/auth/verify", undefined, { email, code: "123456" })).body.token as string;
}

const send = (body: unknown, token?: string) => call("POST", "/feedback", token, body);

test("unauthenticated POST /v1/feedback returns 401", async () => {
  resetMockStore();
  const res = await send({ kind: "bug", text: "Signed-out direct post" });
  assert.equal(res.status, 401);
  assert.equal(res.body.error?.code ?? res.body.code, "unauthorized");
});

test("each kind is received when signed in; the result is { id, received, status_url }", async () => {
  resetMockStore();
  const token = await session("sender@example.com");
  for (const kind of ["bug", "expectation", "request"]) {
    const res = await send({ kind, text: `A ${kind}`, about: "/claim" }, token);
    assert.equal(res.status, 201);
    assert.deepEqual(Object.keys(res.body).sort(), ["id", "received", "status_url"]);
    assert.match(res.body.status_url, /\/feedback\/fbk_/);
    assert.match(res.body.id, /^fbk_/);
    assert.equal(res.body.received, true);
  }
});

test("signed-out 2-step verification: /feedback/start creates nothing until /feedback/verify succeeds", async () => {
  resetMockStore();
  const team = await session("team@example.com");
  const before = await call("GET", "/lists/lst_feedback", team);
  const beforeCount = before.body.items.length;

  const started = await call("POST", "/feedback/start", undefined, {
    kind: "bug",
    text: "Verified feedback body",
    expected: "It should work",
    about: "/claim",
    email: "visitor@example.com",
  });
  assert.equal(started.status, 202);
  assert.equal(started.headers.get("x-dev-feedback-code"), "123456");
  assert.equal(typeof started.body.attempt_id, "string");
  assert.equal(started.body.expires_in_minutes, 10);

  // Zero items created before verification.
  const mid = await call("GET", "/lists/lst_feedback", team);
  assert.equal(mid.body.items.length, beforeCount);

  // Wrong code and unknown attempt are rejected with 400.
  const wrongCode = await call("POST", "/feedback/verify", undefined, {
    email: "visitor@example.com",
    code: "000000",
    attempt_id: started.body.attempt_id,
  });
  assert.equal(wrongCode.status, 400);
  const wrongAttempt = await call("POST", "/feedback/verify", undefined, {
    email: "visitor@example.com",
    code: "123456",
    attempt_id: "fva_unknown",
  });
  assert.equal(wrongAttempt.status, 400);

  // Right code creates the report and held item.
  const verified = await call("POST", "/feedback/verify", undefined, {
    email: "visitor@example.com",
    code: "123456",
    attempt_id: started.body.attempt_id,
  });
  assert.equal(verified.status, 201);
  assert.deepEqual(Object.keys(verified.body).sort(), ["id", "received", "status_url"]);
  assert.match(verified.body.id, /^fbk_/);
  assert.equal(verified.body.received, true);

  const after = await call("GET", "/lists/lst_feedback", team);
  assert.equal(after.body.items.length, beforeCount + 1);
  const createdItem = after.body.items.find((i: { text: string }) => i.text.includes("Verified feedback body"));
  assert.ok(createdItem);
  assert.equal(createdItem.pending_review, true);
  assert.match(createdItem.details, /From a verified email on the web, about \/claim/);

  // Replaying the same attempt_id is rejected.
  const replay = await call("POST", "/feedback/verify", undefined, {
    email: "visitor@example.com",
    code: "123456",
    attempt_id: started.body.attempt_id,
  });
  assert.equal(replay.status, 400);
});

test("validation: kind, text 1–2,000, expected up to 1,000, about up to 80, and email on /feedback/start", async () => {
  resetMockStore();
  const token = await session("validator@example.com");
  assert.equal((await send({ kind: "praise", text: "x" }, token)).status, 400);
  assert.equal((await send({ kind: "bug", text: " " }, token)).status, 400);
  assert.equal((await send({ kind: "bug", text: "x".repeat(2001) }, token)).status, 400);
  assert.equal((await send({ kind: "bug", text: "x", expected: "y".repeat(1001) }, token)).status, 400);
  assert.equal((await send({ kind: "bug", text: "x", about: "z".repeat(81) }, token)).status, 400);
  assert.equal((await send({ kind: "bug", text: "x".repeat(2000), expected: "y".repeat(1000), about: "z".repeat(80) }, token)).status, 201);
  assert.equal((await call("POST", "/feedback/start", undefined, { kind: "bug", text: "x", email: "not-an-email" })).status, 400);
});

test("the limit answers 429 with the server's sentence", async () => {
  resetMockStore();
  const token = await session("limited@example.com");
  const signedIn = await send({ kind: "bug", text: "mock: rate limit" }, token);
  assert.equal(signedIn.status, 429);
  assert.equal(signedIn.body.error?.code ?? signedIn.body.code, "rate_limited");

  const signedOut = await call("POST", "/feedback/start", undefined, { kind: "bug", text: "mock: rate limit", email: "visitor@example.com" });
  assert.equal(signedOut.status, 429);
  assert.equal(signedOut.body.error?.code ?? signedOut.body.code, "rate_limited");
});

test("SPEC 16.2: feedback is an outsider's task, held: writers see it, readers and counts do not, until a person accepts it", async () => {
  resetMockStore();
  const team = await session("team@example.com");
  await send({ kind: "bug", text: "Held for review", about: "/claim" }, team);
  const mine = await call("GET", "/lists/lst_feedback", team);
  const held = mine.body.items.filter((i: { pending_review: boolean }) => i.pending_review);
  assert.deepEqual(held.map((i: { text: string }) => i.text).sort(), ["Bug: Held for review", "Request: Let me reorder wants by dragging them"]);
  assert.equal(held[0].text_by, "outsider");
  assert.equal(held[0].created_by.kind, "outside");

  // A reader (signed out, or signed in without write access) never receives one, and the count leaves them out.
  for (const token of [undefined, await session(`reader-${Date.now()}@example.com`)]) {
    const r = await call("GET", "/lists/lst_feedback", token);
    assert.equal(r.status, 200);
    assert.equal(r.body.items.filter((i: { pending_review: boolean }) => i.pending_review).length, 0);
    assert.ok(!JSON.stringify(r.body).includes("Held for review"));
    assert.equal(r.body.item_count, 2);
  }

  // awaiting_review: the real number for writers (list, detail and the /app summary), 0 for everyone else.
  assert.equal(mine.body.awaiting_review, 2);
  assert.equal(mine.body.item_count, 2);
  const home = await call("GET", "/me/lists?include=summary", team);
  const card = home.body.data.find((l: { id: string }) => l.id === "lst_feedback");
  assert.equal(card.awaiting_review, 2);
  assert.equal(card.summary.awaiting_review, 2);
  assert.equal(card.summary.items, 2);
  assert.equal((await call("GET", "/lists/lst_feedback")).body.awaiting_review, 0);

  // Accepting: a person writer only; it then shows to readers like any other, still marked as an outsider's words.
  const id = held.find((i: { text: string }) => i.text === "Bug: Held for review").id;
  assert.equal((await call("POST", `/items/${id}/accept`)).status, 401);
  const ok = await call("POST", `/items/${id}/accept`, team);
  assert.equal(ok.status, 200);
  assert.equal(ok.body.pending_review, false);
  assert.equal(ok.body.text_by, "outsider");
  const after = await call("GET", "/lists/lst_feedback");
  assert.ok(after.body.items.some((i: { text: string }) => i.text === "Bug: Held for review"));
  assert.equal(after.body.item_count, 3);
  assert.equal((await call("GET", "/lists/lst_feedback", team)).body.awaiting_review, 1, "accepting moves one across");
});

test("SPEC 16.6: the id follows one report through every status, with no credential, and never carries its text", async () => {
  resetMockStore();
  const team = await session("team@example.com");
  const sent = await send({ kind: "request", text: "Secret words from the sender", expected: "More secret words", about: "/claim" }, team);
  const id = sent.status === 201 ? (sent.body as { id: string }).id : null;
  assert.ok(id);
  const look = async () => {
    const r = await call("GET", `/feedback/${id}`);
    assert.equal(r.status, 200);
    assert.deepEqual(Object.keys(r.body).sort(), ["id", "kind", "note", "received_at", "status", "updated_at"]);
    assert.ok(!JSON.stringify(r.body).includes("Secret") && !JSON.stringify(r.body).includes("/claim"));
    return r.body;
  };
  assert.equal((await look()).status, "received");
  const item = (await call("GET", "/lists/lst_feedback", team)).body.items.find((i: { text: string }) => i.text.includes("Secret words"));
  await call("POST", `/items/${item.id}/accept`, team);
  assert.equal((await look()).status, "accepted");
  await call("POST", `/items/${item.id}/status`, team, { status: "in_progress", note: "internal: looking at the claim code" });
  const working = await look();
  assert.equal(working.status, "in_progress");
  assert.equal(working.note, null, "only the completion note is shown, never a progress note");
  await call("POST", `/items/${item.id}/status`, team, { status: "done", note: "The claim page now lists each want's products." });
  const done = await look();
  assert.equal(done.status, "done");
  assert.equal(done.note, "The claim page now lists each want's products.");
  assert.equal(done.kind, "request");
  await call("DELETE", `/items/${item.id}`, team);
  assert.equal((await look()).status, "closed");
  assert.equal((await call("GET", "/feedback/fbk_nope")).status, 404);
});

test("closed/done held items are excluded from awaiting_review and Needs you", async () => {
  resetMockStore();
  const team = await session("team@example.com");

  // Seed starts with 1 open held feedback item (itm_fb_held) on lst_feedback.
  const beforeList = await call("GET", "/lists/lst_feedback", team);
  assert.equal(beforeList.body.awaiting_review, 1);
  const beforeNeeds = await call("GET", "/me/needs-you", team);
  assert.equal(beforeNeeds.body.counts.held_item, 1);
  assert.ok(beforeNeeds.body.cards.some((c: { id: string }) => c.id === "held_item:itm_fb_held"));

  // Marking the held item done without accepting it keeps pending_review=true,
  // but excludes it from awaiting_review and Needs you.
  const closed = await call("POST", "/items/itm_fb_held/status", team, { status: "done" });
  assert.equal(closed.status, 200);
  assert.equal(closed.body.status, "done");
  assert.equal(closed.body.pending_review, true);

  const afterList = await call("GET", "/lists/lst_feedback", team);
  assert.equal(afterList.body.awaiting_review, 0);
  const afterHome = await call("GET", "/me/lists?include=summary", team);
  const card = afterHome.body.data.find((l: { id: string }) => l.id === "lst_feedback");
  assert.equal(card.awaiting_review, 0);
  assert.equal(card.summary.awaiting_review, 0);

  const afterNeeds = await call("GET", "/me/needs-you", team);
  assert.equal(afterNeeds.body.counts.held_item, 0);
  assert.ok(!afterNeeds.body.cards.some((c: { id: string }) => c.id === "held_item:itm_fb_held"));
  const afterCount = await call("GET", "/me/needs-you/count", team);
  assert.equal(afterCount.body.held_item, 0);
  assert.equal(afterCount.body.total, 0);

  // Shopping list restock-proposed held item (itm_rt_beans) marked purchased is also excluded.
  const rt = await session("routines@example.com");
  const beforeKitchen = await call("GET", "/lists/lst_rt_kitchen", rt);
  assert.equal(beforeKitchen.body.awaiting_review, 1);
  assert.ok((await call("GET", "/me/needs-you", rt)).body.cards.some((c: { id: string }) => c.id === "held_item:itm_rt_beans"));

  const bought = await call("POST", "/items/itm_rt_beans/purchase", rt, { retailer: "Trader Joe's", price: "14.99", currency: "USD" });
  assert.equal(bought.status, 200);
  assert.equal((await call("GET", "/lists/lst_rt_kitchen", rt)).body.awaiting_review, 0);
  assert.ok(!(await call("GET", "/me/needs-you", rt)).body.cards.some((c: { id: string }) => c.id === "held_item:itm_rt_beans"));
});
