/**
 * Does the mock still answer in the real API's shapes? Fetches the API's OpenAPI document and, for the routes the web
 * app reads, compares each response's top-level keys with what the mock returns. Paged routes must be
 * { data, next_cursor }. Skips (exit 0) when the API can't be reached, so it never blocks an offline run.
 *
 *   node scripts/check-contract.mjs [https://api.sharelist.app/v1/openapi.json]
 */
import { handleMockRequest, resetMockStore } from "../mock/api.ts";

const SPEC = process.argv[2] ?? "https://api.sharelist.app/v1/openapi.json";

let spec;
try {
  const res = await fetch(SPEC, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  spec = await res.json();
} catch (err) {
  console.log(`skip: can't read ${SPEC} (${err.message})`);
  process.exit(0);
}

const ref = (s) => (s?.$ref ? ref(spec.components.schemas[s.$ref.split("/").pop()]) : s);
/** The object variant of a response schema (an anyOf may also allow the older plain array). */
function shapes(schema) {
  const s = ref(schema);
  if (!s) return [];
  if (s.anyOf || s.oneOf) return (s.anyOf ?? s.oneOf).flatMap(shapes);
  return [s];
}

const call = async (path, token) => {
  const res = await handleMockRequest(new Request(`http://mock/v1${path}`, { headers: token ? { authorization: `Bearer ${token}` } : {} }));
  return res.status === 204 ? null : res.json();
};

resetMockStore();
await handleMockRequest(new Request("http://mock/v1/auth/code", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "demo@example.com" }) }));
const { token } = await (
  await handleMockRequest(new Request("http://mock/v1/auth/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "demo@example.com", code: "123456" }) }))
).json();

// Every route the web app calls, by method (grep api<…>(request, … in app/ and workers/). Each must exist in the API's
// document, so a renamed or removed route is caught before a deploy.
const CALLS = {
  GET: ["/me/skills", "/me", "/me/invites", "/me/agent-keys", "/me/questions", "/me/lists", "/me/activity", "/me/traffic", "/me/agents", "/feed", "/lists", "/lists/{id}",
    "/lists/{id}/members", "/lists/{id}/agents", "/lists/{id}/prices", "/lists/{id}/access", "/lists/{id}/comments", "/lists/{id}/suggestions",
    "/entries/{id}/prices", "/attachments/{id}", "/invites/{token}", "/claims/{claim_token}", "/unsubscribe/{token}"],
  POST: ["/auth/code", "/auth/verify", "/auth/logout", "/claims/lookup", "/claims/claim", "/invites/lookup", "/invites/accept", "/invites/{token}/accept",
    "/claims/{claim_token}", "/me/invites/{list_id}/accept", "/lists", "/lists/{id}/handover", "/lists/{id}/invites", "/lists/{id}/members", "/lists/{id}/keys",
    "/lists/{id}/items", "/lists/{id}/items/archive-done", "/items/{id}/entries", "/entries/{id}/attachments", "/items/{id}/purchase", "/items/{id}/status", "/entries/{id}/promote", "/entries/{id}/reject",
    "/entries/{id}/prices", "/questions/{id}/answer", "/comments", "/reports", "/unsubscribe", "/me/skills", "/feedback", "/items/{id}/accept"],
  PATCH: ["/me", "/lists/{id}", "/items/{id}", "/entries/{id}", "/me/skills/{id}"],
  DELETE: ["/me", "/me/agent-keys/{id}", "/agents/{id}", "/lists/{id}", "/lists/{id}/members/{member_id}", "/items/{id}", "/items/{id}/purchase", "/entries/{id}", "/attachments/{id}", "/comments/{id}", "/me/skills/{id}"],
};

// Responses the web reads, called on the mock and compared with the document. Paged routes must be { data, next_cursor }.
const entryId = (await call("/lists/lst_desk2026", token)).items.flatMap((i) => i.entries)[0].id;
const ROUTES = [
  ["/feed", "/feed", true],
  ["/lists", "/lists", true],
  ["/me/activity", "/me/activity", true],
  ["/me/traffic", "/me/traffic", false],
  ["/me/lists", "/me/lists?include=summary", true],
  ["/lists/{id}/comments", "/lists/lst_desk2026/comments", true],
  ["/lists/{id}/suggestions", "/lists/lst_desk2026/suggestions", true],
  ["/me", "/me", false],
  ["/me/questions", "/me/questions", false],
  ["/lists/{id}", "/lists/lst_desk2026", false],
  ["/lists/{id}/access", "/lists/lst_desk2026/access", false],
  ["/lists/{id}/prices", "/lists/lst_desk2026/prices", false],
  ["/invites/{token}", "/invites/inv_seed_from_agent", false],
  ["/claims/{claim_token}", "/claims/clm_seed_unclaimed", false],
  ["/unsubscribe/{token}", "/unsubscribe/unsub_check_contract", false],
  ["/entries/{id}/prices", `/entries/${entryId}/prices`, false],
  ["/me/skills", "/me/skills", false],
];
let failures = 0;
for (const [method, paths] of Object.entries(CALLS)) {
  for (const path of paths) {
    if (!spec.paths[path]?.[method.toLowerCase()]) {
      console.log(`FAIL ${method} ${path}: the web calls it, the API's document doesn't have it`);
      failures++;
    }
  }
}
console.log(`ok   ${Object.values(CALLS).flat().length} routes the web calls all exist in the API's document`);



for (const [specPath, mockPath, paged] of ROUTES) {
  const op = spec.paths[specPath]?.get;
  if (!op) {
    console.log(`note ${specPath}: not in the API's document`);
    continue;
  }
  const schema = op.responses?.["200"]?.content?.["application/json"]?.schema;
  const objects = shapes(schema).filter((s) => s.type === "object" || s.properties);
  const body = await call(mockPath, token);
  const got = body && !Array.isArray(body) ? Object.keys(body).sort() : ["(array)"];
  if (paged) {
    const ok = objects.some((o) => o.properties?.data && o.properties?.next_cursor) && got.join(",") === "data,next_cursor";
    console.log(`${ok ? "ok  " : "FAIL"} ${specPath}: paged { data, next_cursor } (mock: ${got.join(", ")})`);
    if (!ok) failures++;
    continue;
  }
  const known = new Set(objects.flatMap((o) => Object.keys(o.properties ?? {})));
  const required = new Set(objects.flatMap((o) => o.required ?? []));
  const extra = got.filter((k) => known.size && !known.has(k));
  const missing = [...required].filter((k) => !got.includes(k));
  // Lists of things ({ data: [...] }): each item's keys against the item schema too.
  const itemSchema = objects.map((o) => ref(o.properties?.data?.items)).find(Boolean);
  if (itemSchema && Array.isArray(body?.data) && body.data.length) {
    const itemShapes = shapes(itemSchema).filter((x) => x.properties);
    const itemRequired = [...new Set(itemShapes.flatMap((x) => x.required ?? []))];
    const itemMissing = itemRequired.filter((k) => !(k in body.data[0]));
    if (itemMissing.length) missing.push(...itemMissing.map((k) => `data[].${k}`));
  }
  const ok = !missing.length;
  console.log(`${ok ? "ok  " : "FAIL"} ${specPath}${missing.length ? `: mock lacks ${missing.join(", ")}` : ""}${extra.length ? ` (mock-only keys: ${extra.join(", ")})` : ""}`);
  if (!ok) failures++;
}
// The claim preview (SPEC 15.1), read through POST /claims/lookup: the preview, each item and each entry.
{
  const schema = ref(spec.paths["/claims/lookup"]?.post?.responses?.["200"]?.content?.["application/json"]?.schema);
  if (!schema?.properties) console.log("note POST /claims/lookup: no ClaimPreview schema in the document yet");
  else {
    const res = await handleMockRequest(new Request("http://mock/v1/claims/lookup", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: "clm_e2e_car_contract" }) }));
    const preview = await res.json();
    const need = (sch, obj, where) => (ref(sch)?.required ?? []).filter((k) => !(k in obj)).map((k) => `${where}${k}`);
    const itemSchema = ref(schema.properties.items?.items);
    const entrySchema = ref(itemSchema?.properties?.entries?.items);
    const counts = ref(ref(schema.properties.list)?.properties?.counts);
    const missing = [
      ...need(schema, preview, ""),
      ...need(counts, preview.list.counts, "list.counts."),
      ...need(itemSchema, preview.items[0], "items[]."),
      ...need(entrySchema, preview.items[0].entries[0], "items[].entries[]."),
    ];
    console.log(`${missing.length ? "FAIL" : "ok  "} POST /claims/lookup: ClaimPreview, its items and entries${missing.length ? `: mock lacks ${missing.join(", ")}` : ""}`);
    if (missing.length) failures++;
  }
}

// SPEC 16: feedback and accepting an outsider's item. Checked once the live document has them (until the server is
// deployed they are notes, not failures); then the web's calls must exist and the mock must carry every required key.
{
  const mockPost = async (path, body, auth) => {
    const res = await handleMockRequest(new Request(`http://mock/v1${path}`, { method: "POST", headers: { "content-type": "application/json", ...(auth ? { authorization: `Bearer ${auth}` } : {}) }, body: JSON.stringify(body ?? {}) }));
    return { status: res.status, body: await res.json() };
  };
  const okSchema = (op) => ref(op?.responses?.["201"]?.content?.["application/json"]?.schema ?? op?.responses?.["200"]?.content?.["application/json"]?.schema);
  await mockPost("/auth/code", { email: "team@example.com" });
  const team = (await mockPost("/auth/verify", { email: "team@example.com", code: "123456" })).body.token;
  const fb = spec.paths["/feedback"]?.post;
  if (!fb) console.log("note POST /feedback: not in the API's document yet");
  else {
    const got = await mockPost("/feedback", { kind: "bug", text: "contract check" }, team);
    const missing = (okSchema(fb)?.required ?? []).filter((k) => !(k in got.body));
    const status = fb.responses?.["201"] ? 201 : 200;
    const ok = !missing.length && got.status === status;
    console.log(`${ok ? "ok  " : "FAIL"} POST /feedback: FeedbackResult${missing.length ? `: mock lacks ${missing.join(", ")}` : ""}${got.status !== status ? ` (mock answers ${got.status}, API ${status})` : ""}`);
    if (!ok) failures++;
  }
  const fbStart = spec.paths["/feedback/start"]?.post;
  const fbVerify = spec.paths["/feedback/verify"]?.post;
  if (!fbStart) console.log("note POST /feedback/start: not in the API's document yet");
  if (!fbVerify) console.log("note POST /feedback/verify: not in the API's document yet");
  if (fbStart) {
    const startSchema = ref(fbStart.responses?.["202"]?.content?.["application/json"]?.schema ?? fbStart.responses?.["200"]?.content?.["application/json"]?.schema);
    const got = await mockPost("/feedback/start", { kind: "bug", text: "contract start check", email: "contract-fb@example.com" });
    const missing = (startSchema?.required ?? []).filter((k) => !(k in got.body));
    const status = fbStart.responses?.["202"] ? 202 : 200;
    const ok = !missing.length && got.status === status;
    console.log(`${ok ? "ok  " : "FAIL"} POST /feedback/start: FeedbackStartResult${missing.length ? `: mock lacks ${missing.join(", ")}` : ""}${got.status !== status ? ` (mock answers ${got.status}, API ${status})` : ""}`);
    if (!ok) failures++;
    if (fbVerify) {
      const verified = await mockPost("/feedback/verify", { email: "contract-fb@example.com", code: "123456", attempt_id: got.body.attempt_id });
      const vMissing = (okSchema(fbVerify)?.required ?? []).filter((k) => !(k in verified.body));
      const vStatus = fbVerify.responses?.["201"] ? 201 : 200;
      const vOk = !vMissing.length && verified.status === vStatus;
      console.log(`${vOk ? "ok  " : "FAIL"} POST /feedback/verify: FeedbackResult${vMissing.length ? `: mock lacks ${vMissing.join(", ")}` : ""}${verified.status !== vStatus ? ` (mock answers ${verified.status}, API ${vStatus})` : ""}`);
      if (!vOk) failures++;
    }
  }
  const acc = spec.paths["/items/{id}/accept"]?.post;
  if (!acc) console.log("note POST /items/{id}/accept: not in the API's document yet");
  else {
    const got = await mockPost("/items/itm_fb_held/accept", {}, team);
    const missing = (okSchema(acc)?.required ?? []).filter((k) => !(k in got.body));
    console.log(`${missing.length ? "FAIL" : "ok  "} POST /items/{id}/accept: Item${missing.length ? `: mock lacks ${missing.join(", ")}` : ""}`);
    if (missing.length) failures++;
  }
}

// SPEC 16.6: one report's status, by id, no credential. A note until the live document has it.
{
  const op = spec.paths["/feedback/{id}"]?.get;
  if (!op) console.log("note GET /feedback/{id}: not in the API's document yet");
  else {
    const body = await call("/feedback/fbk_seed_done");
    const schema = ref(op.responses?.["200"]?.content?.["application/json"]?.schema);
    const missing = (schema?.required ?? []).filter((k) => !(k in body));
    const extra = Object.keys(body).filter((k) => schema?.properties && !(k in schema.properties));
    console.log(`${missing.length ? "FAIL" : "ok  "} GET /feedback/{id}: FeedbackStatus${missing.length ? `: mock lacks ${missing.join(", ")}` : ""}${extra.length ? ` (mock-only keys: ${extra.join(", ")})` : ""}`);
    if (missing.length) failures++;
  }
}

// POST /auth/verify: { token, user, created } (the choice applies only when the call creates the account).
{
  const schema = ref(spec.paths["/auth/verify"]?.post?.responses?.["200"]?.content?.["application/json"]?.schema);
  if (!schema?.properties) console.log("note POST /auth/verify: no response schema in the document");
  else {
    await handleMockRequest(new Request("http://mock/v1/auth/code", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "contract-verify@example.com" }) }));
    const res = await handleMockRequest(new Request("http://mock/v1/auth/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "contract-verify@example.com", code: "123456" }) }));
    const body = await res.json();
    const missing = (schema.required ?? []).filter((k) => !(k in body));
    const lacksCreated = schema.properties.created && !("created" in body);
    const ok = !missing.length && !lacksCreated;
    console.log(`${ok ? "ok  " : "FAIL"} POST /auth/verify: token, user, created${missing.length || lacksCreated ? `: mock lacks ${[...missing, ...(lacksCreated ? ["created"] : [])].join(", ")}` : ""}`);
    if (!ok) failures++;
  }
}

// /app's cards: each row of GET /me/lists?include=summary and its summary (SPEC 16.2 adds awaiting_review to both).
{
  const page = ref(spec.paths["/me/lists"]?.get?.responses?.["200"]?.content?.["application/json"]?.schema);
  // allOf [ListSummary, { summary }]: one object with every part's required keys and properties.
  const merged = (x) => {
    const r = ref(x);
    if (!r?.allOf) return r;
    const parts = r.allOf.map(merged);
    return { required: parts.flatMap((q) => q?.required ?? []), properties: Object.assign({}, ...parts.map((q) => q?.properties ?? {})) };
  };
  const rowSchema = shapes(page).map((o) => merged(o.properties?.data?.items)).find((r) => r?.properties?.summary);
  if (!rowSchema) console.log("note GET /me/lists: no ListWithSummary schema in the document");
  else {
    const res = await handleMockRequest(new Request("http://mock/v1/me/lists?include=summary", { headers: { authorization: `Bearer ${token}` } }));
    const row = (await res.json()).data?.[0];
    const missing = [
      ...(rowSchema.required ?? []).filter((k) => !(k in row)),
      ...(ref(rowSchema.properties.summary)?.required ?? []).filter((k) => !(k in row.summary)).map((k) => `summary.${k}`),
    ];
    console.log(`${missing.length ? "FAIL" : "ok  "} GET /me/lists?include=summary: each row and its summary${missing.length ? `: mock lacks ${missing.join(", ")}` : ""}`);
    if (missing.length) failures++;
  }
}

// Hidden spam endpoints: checked once the live OpenAPI document has them (notes until server PR lands).
{
  const spamListOp = spec.paths["/lists/{id}/spam"]?.get;
  if (!spamListOp) console.log("note GET /lists/{id}/spam: not in the API's document yet");
  else {
    const schema = ref(spamListOp.responses?.["200"]?.content?.["application/json"]?.schema);
    const body = await call("/lists/lst_desk2026/spam", token);
    const missing = (schema?.required ?? []).filter((k) => !(k in body));
    console.log(`${missing.length ? "FAIL" : "ok  "} GET /lists/{id}/spam: ListSpam${missing.length ? `: mock lacks ${missing.join(", ")}` : ""}`);
    if (missing.length) failures++;
  }
  const spamItemOp = spec.paths["/items/{id}/spam"]?.post;
  if (!spamItemOp) console.log("note POST /items/{id}/spam: not in the API's document yet");
  else {
    const schema = ref(spamItemOp.responses?.["200"]?.content?.["application/json"]?.schema);
    const listDetail = await call("/lists/lst_desk2026", token);
    const itemId = listDetail.items[0].id;
    const postRes = await handleMockRequest(new Request(`http://mock/v1/items/${itemId}/spam`, { method: "POST", headers: { authorization: `Bearer ${token}` } }));
    const postBody = await postRes.json();
    const missing = (schema?.required ?? []).filter((k) => !(k in postBody));
    await handleMockRequest(new Request(`http://mock/v1/items/${itemId}/spam`, { method: "DELETE", headers: { authorization: `Bearer ${token}` } }));
    console.log(`${missing.length ? "FAIL" : "ok  "} POST /items/{id}/spam: SpamResult${missing.length ? `: mock lacks ${missing.join(", ")}` : ""}`);
    if (missing.length) failures++;
  }
}

// Non-destructive Clear done (archived status): checked once the live document has it (notes until deployed).
{
  const archiveOp = spec.paths["/lists/{id}/items/archive-done"]?.post;
  if (!archiveOp) console.log("note POST /lists/{id}/items/archive-done: not in the API's document yet");
  else {
    const schema = ref(archiveOp.responses?.["200"]?.content?.["application/json"]?.schema);
    const listRes = await handleMockRequest(new Request("http://mock/v1/lists", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify({ title: "Archive contract check", format: "tasks" }),
    }));
    const tmpList = await listRes.json();
    const res = await handleMockRequest(new Request(`http://mock/v1/lists/${tmpList.id}/items/archive-done`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify({}),
    }));
    const body = await res.json();
    const expectedKeys = Object.keys(schema?.properties ?? {});
    const missing = expectedKeys.filter((k) => !(k in body));
    const extra = Object.keys(body).filter((k) => schema?.properties && !(k in schema.properties));
    const ok = res.status === 200 && !missing.length && !extra.length;
    console.log(`${ok ? "ok  " : "FAIL"} POST /lists/{id}/items/archive-done: archived, item_ids${missing.length ? `: mock lacks ${missing.join(", ")}` : ""}${extra.length ? ` (extra: ${extra.join(", ")})` : ""}${res.status !== 200 ? ` (HTTP ${res.status})` : ""}`);
    if (!ok) failures++;
  }
}

// Manual priority reorder: checked once the live document has it (notes until deployed).
{
  const reorderOp = spec.paths["/lists/{id}/items/reorder"]?.post;
  if (!reorderOp) console.log("note POST /lists/{id}/items/reorder: not in the API's document yet");
  else {
    const schema = ref(reorderOp.responses?.["200"]?.content?.["application/json"]?.schema);
    const listDetail = await call("/lists/lst_desk2026", token);
    const ids = listDetail.items.filter((i) => i.status !== "archived").slice(0, 2).map((i) => i.id);
    const res = await handleMockRequest(new Request("http://mock/v1/lists/lst_desk2026/items/reorder", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify({ item_ids: ids }),
    }));
    const body = await res.json();
    const expectedKeys = Object.keys(schema?.properties ?? {});
    const missing = expectedKeys.filter((k) => !(k in body));
    const extra = Object.keys(body).filter((k) => schema?.properties && !(k in schema.properties));
    const ok = res.status === 200 && !missing.length && !extra.length && body.reordered === ids.length && Array.isArray(body.item_ids);
    console.log(`${ok ? "ok  " : "FAIL"} POST /lists/{id}/items/reorder: reordered, item_ids${missing.length ? `: mock lacks ${missing.join(", ")}` : ""}${extra.length ? ` (extra: ${extra.join(", ")})` : ""}${res.status !== 200 ? ` (HTTP ${res.status})` : ""}`);
    if (!ok) failures++;
  }
}

// Account themes, sharing and profiles: checked once the live document has them (notes until the server is deployed and
// switched on). Each answer the web reads must carry every required key.
{
  const req = async (method, path, body, auth) => {
    const res = await handleMockRequest(new Request(`http://mock/v1${path}`, {
      method,
      headers: { "x-sharelist-themes": "on", ...(body ? { "content-type": "application/json" } : {}), ...(auth ? { authorization: `Bearer ${auth}` } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    }));
    return { status: res.status, body: res.status === 204 ? null : await res.json() };
  };
  const input = { light: { paper: "#fdf6e3", ink: "#073642", accent: "#268bd2" } };
  const made = (await req("POST", "/me/themes", { name: "Contract check", theme: input }, token)).body.theme.id;
  const steps = [
    ["GET", "/me/themes", "/me/themes"],
    ["POST", "/me/themes", "/me/themes", { name: "Contract check two", theme: input, apply: false }],
    ["PATCH", "/me/themes/{id}", `/me/themes/${made}`, { name: "Contract check, renamed" }],
    ["POST", "/me/themes/{id}/publish", `/me/themes/${made}/publish`, {}],
    ["GET", "/themes", "/themes"],
    ["GET", "/themes/{id}", "/themes/thm_solar_desk"],
    ["GET", "/users/{handle}/themes/{slug}", "/users/brave-heron-1207/themes/solar-desk"],
    ["GET", "/users/{handle}", "/users/brave-heron-1207"],
    ["POST", "/themes/{id}/install", "/themes/thm_solar_desk/install", {}],
    ["POST", "/me/theme/undo", "/me/theme/undo", {}],
    ["POST", "/me/themes/{id}/unpublish", `/me/themes/${made}/unpublish`, {}],
    ["DELETE", "/me/themes/{id}", `/me/themes/${made}`],
  ];
  for (const [method, specPath, path, body] of steps) {
    const got = await req(method, path, body, token);
    const op = spec.paths[specPath]?.[method.toLowerCase()];
    if (!op) {
      console.log(`note ${method} ${specPath}: not in the API's document yet`);
      continue;
    }
    const schema = op.responses?.[String(got.status)]?.content?.["application/json"]?.schema;
    // GET /users/{handle} may answer a profile or { moved_to }: the mock's answer must fit one of them.
    const fits = shapes(schema).map((o) => (o.required ?? []).filter((k) => !(k in (got.body ?? {})))).sort((a, b) => a.length - b.length)[0] ?? [];
    const ok = !!op.responses?.[String(got.status)] && !fits.length;
    console.log(`${ok ? "ok  " : "FAIL"} ${method} ${specPath}${fits.length ? `: mock lacks ${fits.join(", ")}` : ""}${op.responses?.[String(got.status)] ? "" : ` (mock answers ${got.status}, not in the document)`}`);
    if (!ok) failures++;
  }
}

// Notion connection, import, export & sync: checked once the live document has them (notes until deployed).
{
  const statusOp = spec.paths["/me/integrations/notion"]?.get;
  if (!statusOp) console.log("note GET /me/integrations/notion: not in the API's document yet");
  else {
    const checkReq = async (method, path, body, expectedStatus, schemaOp) => {
      const res = await handleMockRequest(new Request(`http://mock/v1${path}`, {
        method,
        headers: {
          authorization: `Bearer ${token}`,
          ...(body !== undefined ? { "content-type": "application/json" } : {}),
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      }));
      const text = await res.text();
      const parsed = text ? JSON.parse(text) : {};
      const schema = ref(schemaOp?.responses?.[String(expectedStatus)]?.content?.["application/json"]?.schema);
      const missing = (schema?.required ?? []).filter((k) => !(k in parsed));
      const extra = Object.keys(parsed).filter((k) => schema?.properties && !(k in schema.properties));
      const ok = res.status === expectedStatus && !missing.length && !extra.length;
      console.log(
        `${ok ? "ok  " : "FAIL"} ${method} ${path}: ${res.status} (expected ${expectedStatus})` +
        `${missing.length ? `: mock lacks ${missing.join(", ")}` : ""}` +
        `${extra.length ? ` (extra: ${extra.join(", ")})` : ""}`,
      );
      if (!ok) failures++;
      return parsed;
    };

    await checkReq("GET", "/me/integrations/notion", undefined, 200, statusOp);
    await checkReq("PUT", "/me/integrations/notion/token", { token: "ntn_contract_check_token_1234" }, 200, spec.paths["/me/integrations/notion/token"]?.put);
    await checkReq("POST", "/me/integrations/notion/check", {}, 200, spec.paths["/me/integrations/notion/check"]?.post);
    const sources = await checkReq("GET", "/me/integrations/notion/sources", undefined, 200, spec.paths["/me/integrations/notion/sources"]?.get);
    const first = sources?.data?.[0];
    if (first) {
      await checkReq(
        "GET",
        `/me/integrations/notion/sources/${first.kind}/${first.id}/preview`,
        undefined,
        200,
        spec.paths["/me/integrations/notion/sources/{kind}/{id}/preview"]?.get,
      );
      const imported = await checkReq(
        "POST",
        "/integrations/notion/import",
        { source_kind: first.kind, source_id: first.id, title: "Contract Notion Import" },
        201,
        spec.paths["/integrations/notion/import"]?.post,
      );
      const parentPage = sources.data.find((s) => s.kind === "page");
      if (imported?.list?.id && parentPage) {
        await checkReq(
          "POST",
          `/lists/${imported.list.id}/notion/export`,
          { parent_page_id: parentPage.id, title: "Contract Export" },
          201,
          spec.paths["/lists/{id}/notion/export"]?.post,
        );
      }
    }
    await checkReq("DELETE", "/me/integrations/notion", undefined, 200, spec.paths["/me/integrations/notion"]?.delete);
  }
}

if (failures) {
  console.log(`\n${failures} route(s) differ from the API.`);
  process.exit(1);
}
console.log("\nThe mock matches the API's shapes for every route checked.");
