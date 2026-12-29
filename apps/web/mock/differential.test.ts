/**
 * Differential mock-vs-OpenAPI contract tests.
 *
 * Runs multi-step stateful end-to-end workflows against the in-process mock (`handleMockRequest`) and validates
 * EVERY response body and error envelope (`400`/`401`/`403`/`404`/`409`) recursively against the checked-in
 * sanitized public OpenAPI snapshot (`packages/api-types/openapi.snapshot.json`).
 */
import assert from "node:assert/strict";
import test from "node:test";
import { handleMockRequest, resetMockStore } from "./api.ts";
import {
  loadOpenApiSnapshot,
  validateErrorEnvelope,
  validateOperationResponse,
  validateValue,
} from "./schema-validator.ts";

const spec = loadOpenApiSnapshot();

interface CallOptions {
  token?: string;
  body?: unknown;
  expectedStatus: number;
  expectedErrorCode?: string;
}

async function callAndValidate<T = any>(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  specPath: string,
  mockPath: string,
  opts: CallOptions,
): Promise<{ status: number; body: T; headers: Headers }> {
  const headers = new Headers();
  if (opts.token) headers.set("authorization", `Bearer ${opts.token}`);
  if (opts.body !== undefined) headers.set("content-type", "application/json");
  const res = await handleMockRequest(
    new Request(`http://mock/v1${mockPath}`, {
      method,
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    }),
  );
  const text = await res.text();
  const parsed = text ? JSON.parse(text) : null;
  assert.equal(
    res.status,
    opts.expectedStatus,
    `${method} ${mockPath}: expected HTTP ${opts.expectedStatus}, got ${res.status} (${text.slice(0, 200)})`,
  );
  const errors = validateOperationResponse(spec, method, specPath, res.status, parsed, opts.expectedErrorCode);
  assert.deepEqual(errors, [], `${method} ${specPath} (${res.status}) schema errors:\n${errors.join("\n")}`);
  return { status: res.status, body: parsed as T, headers: res.headers };
}

async function signIn(email: string): Promise<string> {
  await callAndValidate("POST", "/auth/code", "/auth/code", {
    body: { email },
    expectedStatus: 200,
  });
  const { body } = await callAndValidate<{ token: string }>("POST", "/auth/verify", "/auth/verify", {
    body: { email, code: "123456" },
    expectedStatus: 200,
  });
  assert.ok(body.token);
  return body.token;
}

test("workflow 1: private-list 404 isolation, invites, member role limits (403), and leave rules (409)", async () => {
  resetMockStore();

  // Unauthenticated /me returns 401 unauthorized matching Error schema.
  await callAndValidate("GET", "/me", "/me", {
    expectedStatus: 401,
    expectedErrorCode: "unauthorized",
  });

  const ownerToken = await signIn("diff-owner@example.com");
  const outsiderToken = await signIn("diff-outsider@example.com");

  // Owner creates a private list and adds an item + comment.
  const { body: list } = await callAndValidate<{ id: string }>("POST", "/lists", "/lists", {
    token: ownerToken,
    body: { title: "Private budget plan", format: "tasks", visibility: "private" },
    expectedStatus: 201,
  });
  const { body: item } = await callAndValidate<{ id: string }>("POST", "/lists/{id}/items", `/lists/${list.id}/items`, {
    token: ownerToken,
    body: { text: "Review Q4 subscriptions", details: "Audit SaaS renewals" },
    expectedStatus: 201,
  });
  await callAndValidate("POST", "/comments", "/comments", {
    token: ownerToken,
    body: { target_type: "item", target_id: item.id, body: "Start with annual plans" },
    expectedStatus: 201,
  });

  // Strict private-list 404 isolation: neither anonymous nor another signed-in user can see existence.
  for (const token of [undefined, outsiderToken]) {
    await callAndValidate("GET", "/lists/{id}", `/lists/${list.id}`, { token, expectedStatus: 404, expectedErrorCode: "not_found" });
    await callAndValidate("GET", "/lists/{id}/summary", `/lists/${list.id}/summary`, { token, expectedStatus: 404, expectedErrorCode: "not_found" });
    await callAndValidate("GET", "/lists/{id}/comments", `/lists/${list.id}/comments`, { token, expectedStatus: 404, expectedErrorCode: "not_found" });
    await callAndValidate("GET", "/lists/{id}/suggestions", `/lists/${list.id}/suggestions`, { token, expectedStatus: 404, expectedErrorCode: "not_found" });
  }
  await callAndValidate("PATCH", "/items/{id}", `/items/${item.id}`, {
    token: outsiderToken,
    body: { text: "Unauthorized edit" },
    expectedStatus: 404,
    expectedErrorCode: "not_found",
  });
  await callAndValidate("POST", "/items/{id}/entries", `/items/${item.id}/entries`, {
    token: outsiderToken,
    body: { title: "Sneaky update" },
    expectedStatus: 404,
    expectedErrorCode: "not_found",
  });

  // Sole owner cannot leave their own list (409 conflict).
  await callAndValidate("POST", "/lists/{id}/leave", `/lists/${list.id}/leave`, {
    token: ownerToken,
    body: {},
    expectedStatus: 409,
    expectedErrorCode: "conflict",
  });

  // Owner invites outsider -> outsider inspects & accepts -> gains read/write, still 403 on owner-only PATCH.
  const inviteRes = await callAndValidate("POST", "/lists/{id}/invites", `/lists/${list.id}/invites`, {
    token: ownerToken,
    body: { email: "diff-outsider@example.com" },
    expectedStatus: 201,
  });
  const inviteToken = inviteRes.headers.get("x-dev-invite-token");
  assert.ok(inviteToken, "mock emits x-dev-invite-token for invite flow");

  await callAndValidate("GET", "/invites/{token}", `/invites/${inviteToken}`, { expectedStatus: 200 });
  await callAndValidate("POST", "/invites/{token}/accept", `/invites/${inviteToken}/accept`, {
    token: outsiderToken,
    body: {},
    expectedStatus: 200,
  });

  await callAndValidate("GET", "/lists/{id}", `/lists/${list.id}`, { token: outsiderToken, expectedStatus: 200 });
  await callAndValidate("PATCH", "/lists/{id}", `/lists/${list.id}`, {
    token: outsiderToken,
    body: { title: "Renamed by member" },
    expectedStatus: 403,
    expectedErrorCode: "forbidden",
  });

  // Member leaves -> private-list 404 isolation is immediately restored.
  await callAndValidate("POST", "/lists/{id}/leave", `/lists/${list.id}/leave`, {
    token: outsiderToken,
    body: {},
    expectedStatus: 200,
  });
  await callAndValidate("GET", "/lists/{id}", `/lists/${list.id}`, {
    token: outsiderToken,
    expectedStatus: 404,
    expectedErrorCode: "not_found",
  });
});

test("workflow 2: item lifecycle, waiting_on_owner question flow, reorder, archive-done & restore", async () => {
  resetMockStore();
  const token = await signIn("diff-lifecycle@example.com");

  const { body: list } = await callAndValidate<{ id: string }>("POST", "/lists", "/lists", {
    token,
    body: { title: "Weekend errands", format: "tasks" },
    expectedStatus: 201,
  });
  const { body: itemA } = await callAndValidate<{ id: string }>("POST", "/lists/{id}/items", `/lists/${list.id}/items`, {
    token,
    body: { text: "Book dentist appointment" },
    expectedStatus: 201,
  });
  const { body: itemB } = await callAndValidate<{ id: string }>("POST", "/lists/{id}/items", `/lists/${list.id}/items`, {
    token,
    body: { text: "Pick up dry cleaning" },
    expectedStatus: 201,
  });

  // Move itemA to in_progress, then ask a question -> moves to waiting_on_owner & appears in Needs you.
  await callAndValidate("POST", "/items/{id}/status", `/items/${itemA.id}/status`, {
    token,
    body: { status: "in_progress" },
    expectedStatus: 200,
  });
  const { body: question } = await callAndValidate<{ id: string }>("POST", "/items/{id}/questions", `/items/${itemA.id}/questions`, {
    token,
    body: { text: "Morning or afternoon slot?", options: ["Morning", "Afternoon"] },
    expectedStatus: 201,
  });

  // Duplicate open question returns 409 conflict.
  await callAndValidate("POST", "/items/{id}/questions", `/items/${itemA.id}/questions`, {
    token,
    body: { text: "Second question while first is open?" },
    expectedStatus: 409,
    expectedErrorCode: "conflict",
  });

  const { body: waitingSummary } = await callAndValidate<{ items: Array<{ id: string }> }>(
    "GET",
    "/lists/{id}/summary",
    `/lists/${list.id}/summary?status=waiting_on_owner`,
    { token, expectedStatus: 200 },
  );
  assert.ok(waitingSummary.items.some((i) => i.id === itemA.id));

  const { body: nyBefore } = await callAndValidate<{ cards: Array<{ id: string; kind: string }> }>(
    "GET",
    "/me/needs-you",
    "/me/needs-you",
    { token, expectedStatus: 200 },
  );
  assert.ok(nyBefore.cards.some((c) => c.id === `question:${question.id}` && c.kind === "question"));

  // Answer the question -> drops from Needs you.
  await callAndValidate("POST", "/questions/{id}/answer", `/questions/${question.id}/answer`, {
    token,
    body: { text: "Morning" },
    expectedStatus: 200,
  });
  const { body: nyAfter } = await callAndValidate<{ total: number }>(
    "GET",
    "/me/needs-you/count",
    "/me/needs-you/count",
    { token, expectedStatus: 200 },
  );
  assert.equal(nyAfter.total, 0);

  // Mark itemB done, archive done items, verify archived summary, then restore itemB to open.
  await callAndValidate("POST", "/items/{id}/status", `/items/${itemB.id}/status`, {
    token,
    body: { status: "done", note: "Collected on the way home" },
    expectedStatus: 200,
  });
  const { body: archived } = await callAndValidate<{ archived: number; item_ids: string[] }>(
    "POST",
    "/lists/{id}/items/archive-done",
    `/lists/${list.id}/items/archive-done`,
    { token, body: {}, expectedStatus: 200 },
  );
  assert.equal(archived.archived, 1);
  assert.deepEqual(archived.item_ids, [itemB.id]);

  const { body: archivedSummary } = await callAndValidate<{ items: Array<{ id: string; status: string }> }>(
    "GET",
    "/lists/{id}/summary",
    `/lists/${list.id}/summary?status=archived`,
    { token, expectedStatus: 200 },
  );
  assert.ok(archivedSummary.items.some((i) => i.id === itemB.id && i.status === "archived"));

  await callAndValidate("POST", "/items/{id}/status", `/items/${itemB.id}/status`, {
    token,
    body: { status: "open" },
    expectedStatus: 200,
  });

  // Reorder items [itemB, itemA] and verify order persists.
  const { body: reordered } = await callAndValidate<{ reordered: number; item_ids: string[] }>(
    "POST",
    "/lists/{id}/items/reorder",
    `/lists/${list.id}/items/reorder`,
    { token, body: { item_ids: [itemB.id, itemA.id] }, expectedStatus: 200 },
  );
  assert.equal(reordered.reordered, 2);

  const { body: fullList } = await callAndValidate<{ items: Array<{ id: string }> }>(
    "GET",
    "/lists/{id}",
    `/lists/${list.id}`,
    { token, expectedStatus: 200 },
  );
  assert.deepEqual(
    fullList.items.map((i) => i.id),
    [itemB.id, itemA.id],
  );
});

test("workflow 3: outside suggestions, held-item triage (promote/reject/accept), and spam moderation", async () => {
  resetMockStore();
  const ownerToken = await signIn("diff-triage@example.com");

  const { body: list } = await callAndValidate<{ id: string }>("POST", "/lists", "/lists", {
    token: ownerToken,
    body: { title: "Office setup", format: "shopping", visibility: "public", allow_outside_suggestions: true },
    expectedStatus: 201,
  });
  // Enable outside suggestions explicitly via PATCH.
  await callAndValidate("PATCH", "/lists/{id}", `/lists/${list.id}`, {
    token: ownerToken,
    body: { allow_outside_suggestions: true },
    expectedStatus: 200,
  });
  const { body: item } = await callAndValidate<{ id: string }>("POST", "/lists/{id}/items", `/lists/${list.id}/items`, {
    token: ownerToken,
    body: { text: "Ergonomic desk lamp" },
    expectedStatus: 201,
  });

  // Anonymous outsider posts two suggested products; duplicate product URL yields 409 conflict.
  const { body: suggKeep } = await callAndValidate<{ id: string }>("POST", "/items/{id}/entries", `/items/${item.id}/entries`, {
    body: {
      title: "BenQ ScreenBar Halo",
      product_url: "https://example.com/benq-halo",
      retailer: "BenQ",
      price: "169.00",
      currency: "USD",
      agent_name: "DealScout",
    },
    expectedStatus: 201,
  });
  await callAndValidate("POST", "/items/{id}/entries", `/items/${item.id}/entries`, {
    body: {
      title: "Duplicate BenQ ScreenBar Halo",
      product_url: "https://example.com/benq-halo",
      retailer: "BenQ",
    },
    expectedStatus: 409,
    expectedErrorCode: "conflict",
  });
  const { body: suggDrop } = await callAndValidate<{ id: string }>("POST", "/items/{id}/entries", `/items/${item.id}/entries`, {
    body: {
      title: "Generic clip lamp",
      product_url: "https://example.com/clip-lamp",
      retailer: "Example",
      agent_name: "DealScout",
    },
    expectedStatus: 201,
  });

  // Both appear in GET /me/needs-you and GET /lists/{id}/suggestions.
  const { body: ny } = await callAndValidate<{ cards: Array<{ id: string; kind: string }>; counts: { suggestion: number } }>(
    "GET",
    "/me/needs-you",
    "/me/needs-you",
    { token: ownerToken, expectedStatus: 200 },
  );
  assert.equal(ny.counts.suggestion, 2);
  await callAndValidate("GET", "/me/needs-you/{card_id}", `/me/needs-you/${encodeURIComponent(`suggestion:${suggKeep.id}`)}`, {
    token: ownerToken,
    expectedStatus: 200,
  });
  await callAndValidate("GET", "/lists/{id}/suggestions", `/lists/${list.id}/suggestions`, {
    token: ownerToken,
    expectedStatus: 200,
  });

  // Promote one suggestion, reject the other -> Needs you drains to 0.
  await callAndValidate("POST", "/entries/{id}/promote", `/entries/${suggKeep.id}/promote`, {
    token: ownerToken,
    body: {},
    expectedStatus: 200,
  });
  await callAndValidate("POST", "/entries/{id}/reject", `/entries/${suggDrop.id}/reject`, {
    token: ownerToken,
    body: {},
    expectedStatus: 200,
  });
  const { body: nyDone } = await callAndValidate<{ total: number }>(
    "GET",
    "/me/needs-you/count",
    "/me/needs-you/count",
    { token: ownerToken, expectedStatus: 200 },
  );
  assert.equal(nyDone.total, 0);

  // Spam moderation on item: hide -> appears in /spam -> unhide.
  await callAndValidate("POST", "/items/{id}/spam", `/items/${item.id}/spam`, { token: ownerToken, expectedStatus: 200 });
  const { body: spam } = await callAndValidate<{ items: Array<{ id: string }> }>(
    "GET",
    "/lists/{id}/spam",
    `/lists/${list.id}/spam`,
    { token: ownerToken, expectedStatus: 200 },
  );
  assert.ok(spam.items.some((i) => i.id === item.id));
  await callAndValidate("DELETE", "/items/{id}/spam", `/items/${item.id}/spam`, { token: ownerToken, expectedStatus: 200 });

  // Held-item triage: team@example.com accepts seeded held feedback item itm_fb_held.
  const teamToken = await signIn("team@example.com");
  const { body: teamNy } = await callAndValidate<{ cards: Array<{ id: string; kind: string }> }>(
    "GET",
    "/me/needs-you",
    "/me/needs-you",
    { token: teamToken, expectedStatus: 200 },
  );
  assert.ok(teamNy.cards.some((c) => c.id === "held_item:itm_fb_held" && c.kind === "held_item"));
  await callAndValidate("POST", "/items/{id}/accept", "/items/itm_fb_held/accept", {
    token: teamToken,
    body: {},
    expectedStatus: 200,
  });
});

test("workflow 4: routines, durable state, fields, field_watch, notices & reactions CRUD + error envelopes", async () => {
  resetMockStore();

  // Field-watch persona: full fields CRUD, field_watch routine lifecycle, notice dismissal & reactions.
  const fwToken = await signIn("routines-fieldwatch@example.com");

  await callAndValidate("GET", "/lists/{id}/fields", "/lists/lst_rt_fw_apts/fields", {
    token: fwToken,
    expectedStatus: 200,
  });
  await callAndValidate("PUT", "/lists/{id}/fields/{key}", "/lists/lst_rt_fw_apts/fields/commute", {
    token: fwToken,
    body: { type: "number" },
    expectedStatus: 201,
  });
  // Changing an existing field's type fails with 409 conflict.
  await callAndValidate("PUT", "/lists/{id}/fields/{key}", "/lists/lst_rt_fw_apts/fields/commute", {
    token: fwToken,
    body: { type: "date" },
    expectedStatus: 409,
    expectedErrorCode: "conflict",
  });
  await callAndValidate("PATCH", "/items/{id}", "/items/itm_rt_fw_oak", {
    token: fwToken,
    body: { fields: { commute: 18 } },
    expectedStatus: 200,
  });
  await callAndValidate("DELETE", "/lists/{id}/fields/{key}", "/lists/lst_rt_fw_apts/fields/commute", {
    token: fwToken,
    expectedStatus: 200,
  });
  await callAndValidate("POST", "/lists/{id}/fields/{key}/restore", "/lists/lst_rt_fw_apts/fields/commute/restore", {
    token: fwToken,
    body: {},
    expectedStatus: 200,
  });

  // Create, pause, resume, and delete a field_watch routine.
  const { body: fwRoutine } = await callAndValidate<{ id: string }>(
    "POST",
    "/lists/{id}/routines",
    "/lists/lst_rt_fw_apts/routines",
    {
      token: fwToken,
      body: {
        kind: "field_watch",
        name: "Short commute watch",
        settings: {
          trigger: { all: [{ field: "commute", op: "lte", value: 20 }] },
          asking: true,
          urgency_hint: "daily",
        },
        follow: { email: false, at_once: false },
      },
      expectedStatus: 201,
    },
  );
  await callAndValidate("PATCH", "/routines/{id}", `/routines/${fwRoutine.id}`, {
    token: fwToken,
    body: { paused: true },
    expectedStatus: 200,
  });
  await callAndValidate("PATCH", "/routines/{id}", `/routines/${fwRoutine.id}`, {
    token: fwToken,
    body: { resume: true },
    expectedStatus: 200,
  });
  await callAndValidate("DELETE", "/routines/{id}", `/routines/${fwRoutine.id}`, {
    token: fwToken,
    expectedStatus: 200,
  });

  // Needs you notice card dismissal.
  const { body: fwNy } = await callAndValidate<{ cards: Array<{ id: string; kind: string }> }>(
    "GET",
    "/me/needs-you",
    "/me/needs-you",
    { token: fwToken, expectedStatus: 200 },
  );
  assert.ok(fwNy.cards.some((c) => c.id === "notice:ntc_fw_match" && c.kind === "notice"));
  await callAndValidate("POST", "/me/notices/{id}/seen", "/me/notices/ntc_fw_match/seen", {
    token: fwToken,
    body: {},
    expectedStatus: 200,
  });

  // Reactions: configure choices, set, clear, and verify 400 invalid on unknown choice.
  await callAndValidate("PATCH", "/lists/{id}", "/lists/lst_rt_fw_apts", {
    token: fwToken,
    body: { reactions: ["Tour", "Maybe", "Pass"] },
    expectedStatus: 200,
  });
  await callAndValidate("PUT", "/items/{id}/reaction", "/items/itm_rt_fw_oak/reaction", {
    token: fwToken,
    body: { choice: "Tour" },
    expectedStatus: 200,
  });
  await callAndValidate("PUT", "/items/{id}/reaction", "/items/itm_rt_fw_oak/reaction", {
    token: fwToken,
    body: { choice: null },
    expectedStatus: 200,
  });
  await callAndValidate("PUT", "/items/{id}/reaction", "/items/itm_rt_fw_oak/reaction", {
    token: fwToken,
    body: { choice: "NotAConfiguredChoice" },
    expectedStatus: 400,
    expectedErrorCode: "invalid",
  });

  // Stateful routines persona: state view, state patch, and live run trigger.
  const sfToken = await signIn("routines-stateful@example.com");
  const { body: stateBefore } = await callAndValidate<{ rev: number; agent_state: { ruled_out: Array<{ key: string }> } }>(
    "GET",
    "/routines/{id}/state",
    "/routines/rtn_sf_check/state",
    { token: sfToken, expectedStatus: 200 },
  );
  assert.equal(stateBefore.rev, 4);
  const { body: stateAfter } = await callAndValidate<{ rev: number; agent_state: { ruled_out: Array<{ key: string }> } }>(
    "PATCH",
    "/routines/{id}/state",
    "/routines/rtn_sf_check/state",
    {
      token: sfToken,
      body: { ruled_out_remove: ["amazon-3p-tent"], clear_slots: ["preferred_store"] },
      expectedStatus: 200,
    },
  );
  assert.equal(stateAfter.rev, 5);
  assert.ok(!stateAfter.agent_state.ruled_out.some((x) => x.key === "amazon-3p-tent"));

  const { body: run } = await callAndValidate<{ queued: boolean; run_id: string }>(
    "POST",
    "/routines/{id}/run",
    "/routines/rtn_sf_exa/run",
    { token: sfToken, body: {}, expectedStatus: 200 },
  );
  await callAndValidate("GET", "/routines/{id}/runs/{run_id}", `/routines/rtn_sf_exa/runs/${run.run_id}`, {
    token: sfToken,
    expectedStatus: 200,
  });
  await callAndValidate("GET", "/routines/{id}/agent-runs", "/routines/rtn_sf_check/agent-runs", {
    token: sfToken,
    expectedStatus: 200,
  });
});

test("workflow 5: blueprints, custom templates, skills CRUD, shopping prices/purchase, and claim flow", async () => {
  resetMockStore();

  // Blueprint browse -> install -> save custom template -> update -> delete.
  const bpToken = await signIn("blueprints@example.com");
  const { body: bpCatalog } = await callAndValidate<{ data: Array<{ slug: string }> }>(
    "GET",
    "/blueprints",
    "/blueprints",
    { token: bpToken, expectedStatus: 200 },
  );
  assert.ok(bpCatalog.data.some((b) => b.slug === "apartment-hunt"));
  await callAndValidate("GET", "/blueprints/{slug}", "/blueprints/apartment-hunt", {
    token: bpToken,
    expectedStatus: 200,
  });
  const { body: installed } = await callAndValidate<{ id: string }>("POST", "/lists", "/lists", {
    token: bpToken,
    body: {
      title: "Spring apartment hunt",
      blueprint: "apartment-hunt",
      blueprint_options: { follow: { email: false } },
    },
    expectedStatus: 201,
  });
  const { body: customTpl } = await callAndValidate<{ slug: string }>(
    "POST",
    "/lists/{id}/template",
    `/lists/${installed.id}/template`,
    {
      token: bpToken,
      body: { name: "My apartment kit", tagline: "Reusable checklist for moving" },
      expectedStatus: 201,
    },
  );
  await callAndValidate("PATCH", "/blueprints/{slug}", `/blueprints/${customTpl.slug}`, {
    token: bpToken,
    body: { tagline: "Updated checklist for moving" },
    expectedStatus: 200,
  });
  await callAndValidate("DELETE", "/blueprints/{slug}", `/blueprints/${customTpl.slug}`, {
    token: bpToken,
    expectedStatus: 200,
  });

  // Personal skills CRUD.
  const { body: skill } = await callAndValidate<{ id: string }>("POST", "/me/skills", "/me/skills", {
    token: bpToken,
    body: { title: "Shipping preferences", description: "How I buy online", body: "Prefer free returns." },
    expectedStatus: 201,
  });
  await callAndValidate("GET", "/me/skills", "/me/skills", { token: bpToken, expectedStatus: 200 });
  await callAndValidate("PATCH", "/me/skills/{id}", `/me/skills/${skill.id}`, {
    token: bpToken,
    body: { enabled: false },
    expectedStatus: 200,
  });
  await callAndValidate("DELETE", "/me/skills/{id}", `/me/skills/${skill.id}`, {
    token: bpToken,
    expectedStatus: 204,
  });

  // Shopping list: entry -> price history -> purchase -> undo purchase.
  const { body: shopList } = await callAndValidate<{ id: string }>("POST", "/lists", "/lists", {
    token: bpToken,
    body: { title: "Kitchen upgrades", format: "shopping" },
    expectedStatus: 201,
  });
  const { body: kettle } = await callAndValidate<{ id: string }>("POST", "/lists/{id}/items", `/lists/${shopList.id}/items`, {
    token: bpToken,
    body: { text: "Pour-over kettle" },
    expectedStatus: 201,
  });
  const { body: entry } = await callAndValidate<{ id: string }>("POST", "/items/{id}/entries", `/items/${kettle.id}/entries`, {
    token: bpToken,
    body: {
      title: "Fellow Stagg EKG",
      product_url: "https://fellowproducts.com/products/stagg-ekg",
      retailer: "Fellow",
      price: "195.00",
      currency: "USD",
    },
    expectedStatus: 201,
  });
  await callAndValidate("POST", "/entries/{id}/prices", `/entries/${entry.id}/prices`, {
    token: bpToken,
    body: { price: "165.00", currency: "USD", source: "retailer_page", note: "Weekend sale" },
    expectedStatus: 201,
  });
  await callAndValidate("GET", "/entries/{id}/prices", `/entries/${entry.id}/prices`, {
    token: bpToken,
    expectedStatus: 200,
  });
  await callAndValidate("POST", "/items/{id}/purchase", `/items/${kettle.id}/purchase`, {
    token: bpToken,
    body: { entry_id: entry.id, retailer: "Fellow", price: "165.00", currency: "USD" },
    expectedStatus: 200,
  });
  await callAndValidate("DELETE", "/items/{id}/purchase", `/items/${kettle.id}/purchase`, {
    token: bpToken,
    expectedStatus: 200,
  });

  // Unclaimed list lookup & claim.
  await callAndValidate("POST", "/claims/lookup", "/claims/lookup", {
    body: { token: "clm_seed_unclaimed" },
    expectedStatus: 200,
  });
  await callAndValidate("POST", "/claims/claim", "/claims/claim", {
    token: bpToken,
    body: { token: "clm_seed_unclaimed" },
    expectedStatus: 200,
  });
});

test("schema-validator catches missing required fields, bad types/enums, nested mismatches, and bad error envelopes", () => {
  const missingReq = validateValue(spec, spec.components?.schemas?.Error, {});
  assert.ok(missingReq.some((e) => e.includes('missing required field "error"')));

  const badErrorCode = validateErrorEnvelope(spec, { error: { code: "bogus_code", message: "Oops" } });
  assert.ok(badErrorCode.some((e) => e.includes("expected one of")));

  const emptyErrorMsg = validateErrorEnvelope(spec, { error: { code: "invalid", message: "   " } });
  assert.ok(emptyErrorMsg.some((e) => e.includes("non-empty string")));

  const badNested = validateValue(
    spec,
    {
      type: "object",
      required: ["items"],
      properties: {
        items: {
          type: "array",
          items: {
            type: "object",
            required: ["id", "count"],
            properties: {
              id: { type: "string" },
              count: { type: "integer", minimum: 0 },
            },
          },
        },
      },
    },
    { items: [{ id: "a", count: 1.5 }] },
  );
  assert.ok(badNested.some((e) => e.includes("$.items[0].count: expected integer")));
});
