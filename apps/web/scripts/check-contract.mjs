/**
 * Differential mock-vs-OpenAPI contract gate.
 *
 * 1. Loads the live public OpenAPI spec (`https://api.sharelist.app/v1/openapi.json`), falling back automatically
 *    to the checked-in sanitized snapshot (`packages/api-types/openapi.snapshot.json`) when offline — never silently
 *    skipping with exit 0.
 * 2. Automatically discovers every `(METHOD, path)` called via `api(...)`, `apiOptional(...)`, and `apiFile(...)`
 *    under `apps/web/app/` and `apps/web/workers/` and verifies each exists in the OpenAPI document.
 * 3. Exercises the in-process mock across all major route families (core, items/entries/reactions, fields, needs-you,
 *    routines/runs/state/endpoints/recipients/service-keys/agents, blueprints/templates, spam, feedback, claims,
 *    notion) and validates full nested response schemas and 400/401/403/404/409 error envelopes against OpenAPI 3.1.
 *
 * Usage:
 *   node scripts/check-contract.mjs [openapi-url]
 *   node scripts/check-contract.mjs --snapshot
 *   node scripts/check-contract.mjs --update-snapshot [openapi-url]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { handleMockRequest, resetMockStore } from "../mock/api.ts";
import {
  DEFAULT_SNAPSHOT_PATH,
  loadOpenApiSnapshot,
  sanitizePublicOpenApi,
  validateErrorEnvelope,
  validateOperationResponse,
} from "../mock/schema-validator.ts";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = path.resolve(HERE, "..");
const DEFAULT_SPEC_URL = "https://api.sharelist.app/v1/openapi.json";

const args = process.argv.slice(2);
const forceSnapshot = args.includes("--snapshot");
const updateSnapshot = args.includes("--update-snapshot");
const customUrl = args.find((a) => !a.startsWith("--"));
const specUrl = customUrl ?? DEFAULT_SPEC_URL;

let spec;
let specSource;

if (updateSnapshot) {
  const res = await fetch(specUrl, { signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`Failed to fetch ${specUrl}: HTTP ${res.status}`);
  const raw = await res.json();
  const sanitized = sanitizePublicOpenApi(raw);
  fs.writeFileSync(DEFAULT_SNAPSHOT_PATH, JSON.stringify(sanitized, null, 2) + "\n");
  console.log(
    `Updated ${path.relative(process.cwd(), DEFAULT_SNAPSHOT_PATH)} (${Object.keys(sanitized.paths).length} paths, ${Object.keys(sanitized.components?.schemas ?? {}).length} schemas)`,
  );
  spec = sanitized;
  specSource = `updated snapshot from ${specUrl}`;
} else if (forceSnapshot) {
  spec = loadOpenApiSnapshot();
  specSource = `snapshot (${path.relative(WEB_ROOT, DEFAULT_SNAPSHOT_PATH)})`;
} else {
  try {
    const res = await fetch(specUrl, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    spec = await res.json();
    specSource = `live (${specUrl})`;
  } catch (err) {
    spec = loadOpenApiSnapshot();
    specSource = `snapshot fallback (${err.message})`;
  }
}

console.log(`spec ${specSource} — OpenAPI ${spec.openapi}, ${Object.keys(spec.paths).length} paths`);

let failures = 0;

// ── 0. Checked-in snapshot hygiene check (public repo: no /admin paths or admin auth) ─────────
{
  const snap = loadOpenApiSnapshot();
  const adminPaths = Object.keys(snap.paths).filter((p) => p === "/admin" || p.startsWith("/admin/"));
  const hasAdminAuth = Boolean(snap.components?.securitySchemes?.admin);
  if (adminPaths.length > 0 || hasAdminAuth) {
    console.log(`FAIL snapshot hygiene: found ${adminPaths.length} admin paths, admin securityScheme=${hasAdminAuth}`);
    failures++;
  } else {
    console.log(`ok   snapshot hygiene: ${Object.keys(snap.paths).length} public paths, no admin routes or private security schemes`);
  }
}

// ── 1. Automated endpoint discovery across apps/web/app/ and apps/web/workers/ ────────────────
// Dark-launched client routes that intentionally land before server OpenAPI deployment.
const UNDEPLOYED_ROUTES = new Set([
  "PATCH /lists/{id}/members/{member_id}",
]);

function walkSourceFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkSourceFiles(full, out);
    } else if (/\.(ts|tsx)$/.test(entry.name) && !/\.(test|spec)\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

/** Expand balanced `${...}` expressions: literal string bindings expand into all variants; others become `{param}`. */
function expandTemplatePath(expr, localStrings) {
  let variants = [""];
  let i = 0;
  while (i < expr.length) {
    if (expr[i] === "$" && expr[i + 1] === "{") {
      let depth = 1;
      const start = i + 2;
      i += 2;
      while (i < expr.length && depth > 0) {
        if (expr[i] === "{") depth++;
        else if (expr[i] === "}") depth--;
        i++;
      }
      const inner = expr.slice(start, i - 1).trim();
      const inlineChoices = extractStringChoices(inner, localStrings);
      const replacements = inlineChoices.length > 0 ? inlineChoices : ["{param}"];
      variants = variants.flatMap((prefix) => replacements.map((r) => prefix + r));
    } else {
      const ch = expr[i];
      variants = variants.map((v) => v + ch);
      i++;
    }
  }
  return variants.map((v) => v.split("?")[0]);
}

function extractStringChoices(expr, localStrings) {
  const trimmed = expr.trim();
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    return [trimmed.slice(1, -1)];
  }
  if (localStrings.has(trimmed)) {
    return localStrings.get(trimmed);
  }
  const qIdx = trimmed.indexOf("?");
  if (qIdx !== -1) {
    const colonIdx = trimmed.indexOf(":", qIdx + 1);
    if (colonIdx !== -1) {
      const a = extractStringChoices(trimmed.slice(qIdx + 1, colonIdx), localStrings);
      const b = extractStringChoices(trimmed.slice(colonIdx + 1), localStrings);
      if (a.length > 0 && b.length > 0) return [...a, ...b];
    }
  }
  return [];
}

function extractPathVariants(expr, localStrings) {
  const trimmed = expr.trim();
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    return [trimmed.slice(1, -1).split("?")[0]];
  }
  if (trimmed.startsWith("`") && trimmed.endsWith("`")) {
    return expandTemplatePath(trimmed.slice(1, -1), localStrings);
  }
  const qIdx = trimmed.indexOf("?");
  if (qIdx !== -1) {
    const colonIdx = trimmed.indexOf(":", qIdx + 1);
    if (colonIdx !== -1) {
      return [
        ...extractPathVariants(trimmed.slice(qIdx + 1, colonIdx), localStrings),
        ...extractPathVariants(trimmed.slice(colonIdx + 1), localStrings),
      ];
    }
  }
  return [];
}

function readBalancedArg(src, startIdx) {
  let i = startIdx;
  let depth = 0;
  let quote = null;
  while (i < src.length) {
    const ch = src[i];
    if (quote) {
      if (ch === "\\") {
        i += 2;
        continue;
      }
      if (quote === "`" && ch === "$" && src[i + 1] === "{") {
        let brace = 1;
        i += 2;
        while (i < src.length && brace > 0) {
          if (src[i] === "{") brace++;
          else if (src[i] === "}") brace--;
          i++;
        }
        continue;
      }
      if (ch === quote) quote = null;
      i++;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
    } else if (ch === "(" || ch === "[" || ch === "{") {
      depth++;
    } else if (ch === ")" || ch === "]" || ch === "}") {
      if (depth === 0) break;
      depth--;
    } else if (ch === "," && depth === 0) {
      break;
    }
    i++;
  }
  return { text: src.slice(startIdx, i).trim(), nextIdx: i };
}

function discoverClientCalls() {
  const dirs = [path.join(WEB_ROOT, "app"), path.join(WEB_ROOT, "workers")];
  const files = dirs.flatMap((d) => (fs.existsSync(d) ? walkSourceFiles(d) : []));
  const discovered = new Map(); // "METHOD /path" -> Set<file>

  const record = (method, p, file) => {
    if (!p || !p.startsWith("/")) return;
    const key = `${method} ${p}`;
    if (!discovered.has(key)) discovered.set(key, new Set());
    discovered.get(key).add(path.relative(WEB_ROOT, file));
  };

  for (const file of files) {
    const src = fs.readFileSync(file, "utf8");
    const localStrings = new Map();
    const localPaths = new Map();
    for (const m of src.matchAll(/\bconst\s+([a-zA-Z_$][\w$]*)\s*=\s*([^;\n]+);/g)) {
      const choices = extractStringChoices(m[2], localStrings);
      if (choices.length > 0 && choices.every((v) => /^[a-z0-9_-]+$/i.test(v))) {
        localStrings.set(m[1], choices);
      }
      const variants = extractPathVariants(m[2], localStrings);
      if (variants.length > 0 && variants.every((v) => v.startsWith("/"))) {
        localPaths.set(m[1], variants);
      }
    }

    const callRe = /\b(api|apiOptional|apiFile)\s*(?:<[\s\S]*?>)?\s*\(/g;
    for (const m of src.matchAll(callRe)) {
      const fn = m[1];
      const before = src.slice(Math.max(0, m.index - 24), m.index);
      if (/\b(?:function|export|import)\b/.test(before)) continue;

      const arg1 = readBalancedArg(src, m.index + m[0].length);
      if (src[arg1.nextIdx] !== ",") continue;
      const arg2 = readBalancedArg(src, arg1.nextIdx + 1);
      let arg3Text = "";
      if (src[arg2.nextIdx] === ",") {
        arg3Text = readBalancedArg(src, arg2.nextIdx + 1).text;
      }

      let paths = extractPathVariants(arg2.text, localStrings);
      if (paths.length === 0 && localPaths.has(arg2.text)) {
        paths = localPaths.get(arg2.text);
      }
      if (paths.length === 0) continue;

      let method = "GET";
      if (fn === "apiFile") {
        method = arg3Text ? "POST" : "GET";
      } else {
        const methodMatch = arg3Text.match(/\bmethod\s*:\s*["'](GET|POST|PUT|PATCH|DELETE)["']/);
        if (methodMatch) {
          method = methodMatch[1];
        } else {
          const ternaryMethod = arg3Text.match(
            /\bmethod\s*:\s*[^,}\n]*\?\s*["'](GET|POST|PUT|PATCH|DELETE)["']\s*:\s*["'](GET|POST|PUT|PATCH|DELETE)["']/,
          );
          if (ternaryMethod) {
            for (const p of paths) {
              record(ternaryMethod[1], p, file);
              record(ternaryMethod[2], p, file);
            }
            continue;
          }
        }
      }

      for (const p of paths) {
        record(method, p, file);
      }
    }
  }
  return discovered;
}

function matchSpecPath(discoveredPath) {
  if (spec.paths[discoveredPath]) return discoveredPath;
  const segs = discoveredPath.split("/");
  for (const candidate of Object.keys(spec.paths)) {
    const cSegs = candidate.split("/");
    if (cSegs.length !== segs.length) continue;
    let ok = true;
    for (let i = 0; i < segs.length; i++) {
      const a = segs[i];
      const b = cSegs[i];
      const aParam = a.startsWith("{") && a.endsWith("}");
      const bParam = b.startsWith("{") && b.endsWith("}");
      if (a === b || (aParam && bParam)) continue;
      ok = false;
      break;
    }
    if (ok) return candidate;
  }
  return null;
}

{
  const discovered = discoverClientCalls();
  let matched = 0;
  let noted = 0;
  for (const [key, files] of [...discovered.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const space = key.indexOf(" ");
    const method = key.slice(0, space);
    const rawPath = key.slice(space + 1);
    const specPath = matchSpecPath(rawPath);
    if (specPath && spec.paths[specPath]?.[method.toLowerCase()]) {
      matched++;
      continue;
    }
    const normalizedKey = `${method} ${specPath ?? rawPath}`;
    if (UNDEPLOYED_ROUTES.has(normalizedKey)) {
      noted++;
      console.log(`note ${normalizedKey} (${[...files].join(", ")}): dark-launched route not in OpenAPI doc yet`);
      continue;
    }
    console.log(`FAIL ${method} ${rawPath} (${[...files].join(", ")}): web calls it, OpenAPI document does not declare it`);
    failures++;
  }
  console.log(`ok   auto-discovered ${discovered.size} unique client routes (${matched} verified in OpenAPI${noted ? `, ${noted} dark-launched noted` : ""})`);
}

// ── Helper to invoke mock and validate nested response schema ─────────────────────────────────
async function reqMock(method, mockPath, { token, body, headers } = {}) {
  const h = new Headers(headers ?? {});
  if (token) h.set("authorization", `Bearer ${token}`);
  if (body !== undefined && !h.has("content-type")) h.set("content-type", "application/json");
  const res = await handleMockRequest(
    new Request(`http://mock/v1${mockPath}`, {
      method,
      headers: h,
      body: body !== undefined ? (typeof body === "string" || body instanceof Uint8Array || body instanceof FormData ? body : JSON.stringify(body)) : undefined,
    }),
  );
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: res.status, body: json, headers: res.headers };
}

async function signIn(email) {
  await reqMock("POST", "/auth/code", { body: { email } });
  const r = await reqMock("POST", "/auth/verify", { body: { email, code: "123456" } });
  if (r.status !== 200 || !r.body?.token) throw new Error(`Mock sign-in failed for ${email}: HTTP ${r.status}`);
  return r.body;
}

let checkedRoutes = 0;

async function checkRoute(method, specPath, mockPath, opts = {}) {
  const { expectedStatus, token, body, headers, paged, expectedErrorCode, label } = opts;
  const op = spec.paths[specPath]?.[method.toLowerCase()];
  if (!op) {
    console.log(`note ${method} ${specPath}: not in OpenAPI document`);
    return null;
  }
  const res = await reqMock(method, mockPath, { token, body, headers });
  const errs = [];
  if (expectedStatus !== undefined && res.status !== expectedStatus) {
    errs.push(`HTTP ${res.status} (expected ${expectedStatus})`);
  }
  if (paged && res.status === 200) {
    const keys = res.body && typeof res.body === "object" && !Array.isArray(res.body) ? Object.keys(res.body).sort().join(",") : "(not object)";
    if (keys !== "data,next_cursor") errs.push(`expected paged {data,next_cursor}, got {${keys}}`);
  }
  errs.push(...validateOperationResponse(spec, method, specPath, res.status, res.body, expectedErrorCode));
  checkedRoutes++;
  const tag = label ?? `${method} ${specPath}`;
  if (errs.length > 0) {
    console.log(`FAIL ${tag}: ${errs.slice(0, 6).join("; ")}${errs.length > 6 ? ` (+${errs.length - 6} more)` : ""}`);
    failures++;
  } else {
    console.log(`ok   ${tag} (${res.status})`);
  }
  return res;
}

// ── 2. Core, Lists, Items, Entries, Needs You, Reactions, Fields, Spam, Archive, Reorder ─────
resetMockStore();
const demoSession = await signIn("demo@example.com");
const demoToken = demoSession.token;
const demoList = (await checkRoute("GET", "/lists/{id}", "/lists/lst_desk2026", { expectedStatus: 200, token: demoToken }))?.body;
const entryId = demoList.items.flatMap((i) => i.entries)[0].id;
const firstItemId = demoList.items[0].id;

await checkRoute("GET", "/health", "/health", { expectedStatus: 200 });
await checkRoute("GET", "/me", "/me", { expectedStatus: 200, token: demoToken });
await checkRoute("GET", "/me/lists", "/me/lists?include=summary", { expectedStatus: 200, token: demoToken, paged: true });
await checkRoute("GET", "/me/activity", "/me/activity", { expectedStatus: 200, token: demoToken, paged: true });
await checkRoute("GET", "/me/traffic", "/me/traffic", { expectedStatus: 200, token: demoToken });
await checkRoute("GET", "/me/questions", "/me/questions", { expectedStatus: 200, token: demoToken });
await checkRoute("GET", "/me/invites", "/me/invites", { expectedStatus: 200, token: demoToken });
await checkRoute("GET", "/me/agent-keys", "/me/agent-keys", { expectedStatus: 200, token: demoToken });
await checkRoute("GET", "/me/agents", "/me/agents", { expectedStatus: 200, token: demoToken });
await checkRoute("GET", "/me/skills", "/me/skills", { expectedStatus: 200, token: demoToken });
await checkRoute("GET", "/me/events", "/me/events?after=0", { expectedStatus: 200, token: demoToken });
await checkRoute("GET", "/feed", "/feed", { expectedStatus: 200, paged: true });
await checkRoute("GET", "/lists", "/lists", { expectedStatus: 200, paged: true });

await checkRoute("GET", "/lists/{id}/summary", "/lists/lst_desk2026/summary", { expectedStatus: 200, token: demoToken });
await checkRoute("GET", "/lists/{id}/access", "/lists/lst_desk2026/access", { expectedStatus: 200, token: demoToken });
await checkRoute("GET", "/lists/{id}/prices", "/lists/lst_desk2026/prices", { expectedStatus: 200, token: demoToken });
await checkRoute("GET", "/lists/{id}/comments", "/lists/lst_desk2026/comments", { expectedStatus: 200, token: demoToken, paged: true });
await checkRoute("GET", "/lists/{id}/suggestions", "/lists/lst_desk2026/suggestions", { expectedStatus: 200, token: demoToken, paged: true });
await checkRoute("GET", "/lists/{id}/members", "/lists/lst_desk2026/members", { expectedStatus: 200, token: demoToken });
await checkRoute("GET", "/lists/{id}/agents", "/lists/lst_desk2026/agents", { expectedStatus: 200, token: demoToken });
await checkRoute("GET", "/lists/{id}/events", "/lists/lst_desk2026/events?after=0", { expectedStatus: 200, token: demoToken });
await checkRoute("GET", "/entries/{id}/prices", `/entries/${entryId}/prices`, { expectedStatus: 200, token: demoToken });

await checkRoute("GET", "/invites/{token}", "/invites/inv_seed_from_agent", { expectedStatus: 200 });
await checkRoute("GET", "/claims/{claim_token}", "/claims/clm_seed_unclaimed", { expectedStatus: 200 });
await checkRoute("POST", "/claims/lookup", "/claims/lookup", { expectedStatus: 200, body: { token: "clm_e2e_car_contract" } });
await checkRoute("GET", "/unsubscribe/{token}", "/unsubscribe/unsub_check_contract", { expectedStatus: 200 });

// Needs you family (demo user has question, suggestion, held_item cards)
const nyPage = (await checkRoute("GET", "/me/needs-you", "/me/needs-you", { expectedStatus: 200, token: demoToken }))?.body;
await checkRoute("GET", "/me/needs-you/count", "/me/needs-you/count", { expectedStatus: 200, token: demoToken });
if (nyPage?.cards?.[0]) {
  await checkRoute("GET", "/me/needs-you/{card_id}", `/me/needs-you/${encodeURIComponent(nyPage.cards[0].id)}`, {
    expectedStatus: 200,
    token: demoToken,
  });
}

// Auth verify (new user creates account with created: true)
await reqMock("POST", "/auth/code", { body: { email: "contract-verify@example.com" } });
await checkRoute("POST", "/auth/verify", "/auth/verify", {
  expectedStatus: 200,
  body: { email: "contract-verify@example.com", code: "123456" },
});

// Reactions (PUT /items/{id}/reaction and PUT /entries/{id}/reaction)
await reqMock("PATCH", "/lists/lst_desk2026", { token: demoToken, body: { reactions: ["Love", "Maybe", "Pass"] } });
await checkRoute("PUT", "/items/{id}/reaction", `/items/${firstItemId}/reaction`, {
  expectedStatus: 200,
  token: demoToken,
  body: { choice: "Love" },
});
await checkRoute("PUT", "/entries/{id}/reaction", `/entries/${entryId}/reaction`, {
  expectedStatus: 200,
  token: demoToken,
  body: { choice: "Maybe" },
});

// Spam
await checkRoute("GET", "/lists/{id}/spam", "/lists/lst_desk2026/spam", { expectedStatus: 200, token: demoToken });
await checkRoute("POST", "/items/{id}/spam", `/items/${firstItemId}/spam`, { expectedStatus: 200, token: demoToken });
await checkRoute("DELETE", "/items/{id}/spam", `/items/${firstItemId}/spam`, { expectedStatus: 200, token: demoToken });

// Archive-done & Reorder
const tmpListRes = await checkRoute("POST", "/lists", "/lists", {
  expectedStatus: 201,
  token: demoToken,
  body: { title: "Archive contract check", format: "tasks" },
});
if (tmpListRes?.body?.id) {
  await checkRoute("POST", "/lists/{id}/items/archive-done", `/lists/${tmpListRes.body.id}/items/archive-done`, {
    expectedStatus: 200,
    token: demoToken,
    body: {},
  });
}
const reorderIds = demoList.items.filter((i) => i.status !== "archived").slice(0, 2).map((i) => i.id);
await checkRoute("POST", "/lists/{id}/items/reorder", "/lists/lst_desk2026/items/reorder", {
  expectedStatus: 200,
  token: demoToken,
  body: { item_ids: reorderIds },
});

// Feedback & accepting held item
const teamToken = (await signIn("team@example.com")).token;
await checkRoute("POST", "/feedback", "/feedback", {
  expectedStatus: 201,
  token: teamToken,
  body: { kind: "bug", text: "contract check" },
});
const fbStart = await checkRoute("POST", "/feedback/start", "/feedback/start", {
  expectedStatus: 202,
  body: { kind: "bug", text: "contract start check", email: "contract-fb@example.com" },
});
if (fbStart?.body?.attempt_id) {
  await checkRoute("POST", "/feedback/verify", "/feedback/verify", {
    expectedStatus: 201,
    body: { email: "contract-fb@example.com", code: "123456", attempt_id: fbStart.body.attempt_id },
  });
}
await checkRoute("GET", "/feedback/{id}", "/feedback/fbk_seed_done", { expectedStatus: 200 });
await checkRoute("POST", "/items/{id}/accept", "/items/itm_fb_held/accept", {
  expectedStatus: 200,
  token: teamToken,
  body: {},
});

// ── 3. Routines, Runs, State, Endpoints, Recipients, Service Keys, Routine Agents, Notices ──
const rtToken = (await signIn("routines@example.com")).token;
await checkRoute("GET", "/lists/{id}/routines", "/lists/lst_rt_kitchen/routines", { expectedStatus: 200, token: rtToken });
await checkRoute("GET", "/routines/{id}/runs", "/routines/rtn_kitchen/runs", { expectedStatus: 200, token: rtToken });
const addedRecipient = (
  await checkRoute("POST", "/routines/{id}/recipients", "/routines/rtn_garden_due/recipients", {
    expectedStatus: 201,
    token: rtToken,
    body: { email: "contract-rcp@example.com", show_list_name: false },
  })
)?.body;
if (addedRecipient?.id) {
  await checkRoute("DELETE", "/routines/{id}/recipients/{rid}", `/routines/rtn_garden_due/recipients/${addedRecipient.id}`, {
    expectedStatus: 204,
    token: rtToken,
  });
}
await checkRoute("GET", "/me/endpoints", "/me/endpoints", { expectedStatus: 200, token: rtToken });
await checkRoute("GET", "/me/service-keys", "/me/service-keys", { expectedStatus: 200, token: rtToken });
await checkRoute("GET", "/me/routine-agents", "/me/routine-agents", { expectedStatus: 200, token: rtToken });
await checkRoute("GET", "/me/notices", "/me/notices", { expectedStatus: 200, token: rtToken });
await checkRoute("POST", "/me/notices/{id}/seen", "/me/notices/ntc_price/seen", { expectedStatus: 200, token: rtToken, body: {} });

const sfToken = (await signIn("routines-stateful@example.com")).token;
await checkRoute("GET", "/me/routines", "/me/routines", { expectedStatus: 200, token: sfToken });
await checkRoute("GET", "/routines/{id}/state", "/routines/rtn_sf_check/state", { expectedStatus: 200, token: sfToken });
await checkRoute("GET", "/routines/{id}/state", "/routines/rtn_sf_exa/state", {
  expectedStatus: 200,
  token: sfToken,
  label: "GET /routines/{id}/state (exa_search system_state)",
});
await checkRoute("GET", "/routines/{id}/agent-runs", "/routines/rtn_sf_check/agent-runs", { expectedStatus: 200, token: sfToken });

// ── 4. Fields & Field Watch ──────────────────────────────────────────────────────────────────
const fwToken = (await signIn("routines-fieldwatch@example.com")).token;
await checkRoute("GET", "/lists/{id}/fields", "/lists/lst_rt_fw_apts/fields", { expectedStatus: 200, token: fwToken });
await checkRoute("PUT", "/lists/{id}/fields/{key}", "/lists/lst_rt_fw_apts/fields/parking", {
  expectedStatus: 201,
  token: fwToken,
  body: { type: "choice", options: ["Included", "Street", "Garage"] },
});
await checkRoute("PATCH", "/lists/{id}/fields/{key}", "/lists/lst_rt_fw_apts/fields/parking", {
  expectedStatus: 200,
  token: fwToken,
  body: { add_options: ["Driveway"] },
});
await checkRoute("PATCH", "/items/{id}", "/items/itm_rt_fw_oak", {
  expectedStatus: 200,
  token: fwToken,
  body: { fields: { parking: "Garage" } },
  label: "PATCH /items/{id} (item field update)",
});
await checkRoute("DELETE", "/lists/{id}/fields/{key}", "/lists/lst_rt_fw_apts/fields/parking", {
  expectedStatus: 200,
  token: fwToken,
});
await checkRoute("POST", "/lists/{id}/fields/{key}/restore", "/lists/lst_rt_fw_apts/fields/parking/restore", {
  expectedStatus: 200,
  token: fwToken,
  body: {},
});
await checkRoute("GET", "/me/needs-you", "/me/needs-you", {
  expectedStatus: 200,
  token: fwToken,
  label: "GET /me/needs-you (with field_matched notice + item.fields)",
});

// ── 5. Blueprints & Custom Templates ─────────────────────────────────────────────────────────
const bpToken = (await signIn("blueprints@example.com")).token;
await checkRoute("GET", "/blueprints", "/blueprints", { expectedStatus: 200, token: bpToken });
await checkRoute("GET", "/blueprints/{slug}", "/blueprints/apartment-hunt", { expectedStatus: 200, token: bpToken });
const bpList = (
  await checkRoute("POST", "/lists", "/lists", {
    expectedStatus: 201,
    token: bpToken,
    body: {
      title: "Contract Blueprint Install",
      blueprint: "apartment-hunt",
      blueprint_options: { follow: { email: false } },
    },
    label: "POST /lists (blueprint install)",
  })
)?.body;
if (bpList?.id) {
  await checkRoute("POST", "/lists/{id}/template", `/lists/${bpList.id}/template`, {
    expectedStatus: 201,
    token: bpToken,
    body: { name: "Contract Custom Template", tagline: "Saved from list" },
  });
}

// ── 6. Notion integration ────────────────────────────────────────────────────────────────────
await checkRoute("GET", "/me/integrations/notion", "/me/integrations/notion", { expectedStatus: 200, token: demoToken });
await checkRoute("PUT", "/me/integrations/notion/token", "/me/integrations/notion/token", {
  expectedStatus: 200,
  token: demoToken,
  body: { token: "ntn_contract_check_token_1234" },
});
await checkRoute("POST", "/me/integrations/notion/check", "/me/integrations/notion/check", {
  expectedStatus: 200,
  token: demoToken,
  body: {},
});
const notionSources = (
  await checkRoute("GET", "/me/integrations/notion/sources", "/me/integrations/notion/sources", { expectedStatus: 200, token: demoToken })
)?.body;
const firstSource = notionSources?.data?.[0];
if (firstSource) {
  await checkRoute(
    "GET",
    "/me/integrations/notion/sources/{kind}/{id}/preview",
    `/me/integrations/notion/sources/${firstSource.kind}/${firstSource.id}/preview`,
    { expectedStatus: 200, token: demoToken },
  );
  const imported = (
    await checkRoute("POST", "/integrations/notion/import", "/integrations/notion/import", {
      expectedStatus: 201,
      token: demoToken,
      body: { source_kind: firstSource.kind, source_id: firstSource.id, title: "Contract Notion Import" },
    })
  )?.body;
  const parentPage = notionSources.data.find((s) => s.kind === "page");
  if (imported?.list?.id && parentPage) {
    await checkRoute("POST", "/lists/{id}/notion/export", `/lists/${imported.list.id}/notion/export`, {
      expectedStatus: 201,
      token: demoToken,
      body: { parent_page_id: parentPage.id, title: "Contract Export" },
    });
  }
}
await checkRoute("DELETE", "/me/integrations/notion", "/me/integrations/notion", { expectedStatus: 200, token: demoToken });

// ── 7. Error Envelope Checks (400 / 401 / 403 / 404 / 409) ───────────────────────────────────
{
  const errorChecks = [
    {
      label: "400 invalid (empty list title)",
      method: "POST",
      path: "/lists",
      token: demoToken,
      body: { title: "" },
      expectedStatus: 400,
      expectedCode: "invalid",
    },
    {
      label: "401 unauthorized (unauthenticated /me)",
      method: "GET",
      path: "/me",
      expectedStatus: 401,
      expectedCode: "unauthorized",
    },
    {
      label: "403 forbidden (non-owner settings patch on shared list)",
      method: "PATCH",
      path: "/lists/lst_rt_ana",
      token: rtToken,
      body: { title: "Hijacked" },
      expectedStatus: 403,
      expectedCode: "forbidden",
    },
    {
      label: "404 not_found (private list isolation for outsider)",
      method: "GET",
      path: "/lists/lst_rt_kitchen",
      token: demoToken,
      expectedStatus: 404,
      expectedCode: "not_found",
    },
    {
      label: "409 conflict (mismatched field type on existing field key)",
      method: "PUT",
      path: "/lists/lst_rt_fw_apts/fields/rent",
      token: fwToken,
      body: { type: "choice", options: ["Low", "High"] },
      expectedStatus: 409,
      expectedCode: "conflict",
    },
  ];

  for (const ec of errorChecks) {
    const res = await reqMock(ec.method, ec.path, { token: ec.token, body: ec.body });
    const errs = [];
    if (res.status !== ec.expectedStatus) errs.push(`HTTP ${res.status} (expected ${ec.expectedStatus})`);
    errs.push(...validateErrorEnvelope(spec, res.body, ec.expectedCode, ec.label));
    checkedRoutes++;
    if (errs.length > 0) {
      console.log(`FAIL ${ec.label}: ${errs.join("; ")}`);
      failures++;
    } else {
      console.log(`ok   ${ec.label}`);
    }
  }
}

if (failures > 0) {
  console.log(`\n${failures} contract check(s) failed (${checkedRoutes} route checks run).`);
  process.exit(1);
}
console.log(`\nAll ${checkedRoutes} nested contract & error checks passed against ${specSource}.`);
