import assert from "node:assert/strict";
import fs from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { before, describe, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import { countApiStages, createTrace, requestTrace, serverTimingHeader, type RequestTrace } from "./trace.server.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(__dirname, "..");
const MOCK_URL_PREFIX = "http://mock/v1";
const HOP_MS = 25;

// Set globals expected by server-side route modules during Node-only unit runs.
(globalThis as unknown as { __BUILD_ID__?: string }).__BUILD_ID__ = "test";

function resolveLocalFile(basePath: string): string | null {
  const candidates = [
    basePath,
    `${basePath}.ts`,
    `${basePath}.tsx`,
    `${basePath}.mjs`,
    `${basePath}.js`,
    path.join(basePath, "index.ts"),
    path.join(basePath, "index.tsx"),
    path.join(basePath, "index.js"),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
}

let hooksRegistered = false;
function installLoaderHooks() {
  if (hooksRegistered) return;
  hooksRegistered = true;
  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === "cloudflare:workers") {
        return { url: "virtual:cloudflare-workers", shortCircuit: true };
      }
      if (specifier.endsWith(".css")) {
        return { url: `virtual:css:${encodeURIComponent(specifier)}`, shortCircuit: true };
      }
      if (specifier.startsWith("~/")) {
        const found = resolveLocalFile(path.join(APP_ROOT, specifier.slice(2)));
        if (found) return { url: pathToFileURL(found).href, shortCircuit: true };
      }
      if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
        const parentDir = path.dirname(fileURLToPath(context.parentURL));
        const clean = specifier.split("?")[0]!;
        const query = specifier.includes("?") ? specifier.slice(specifier.indexOf("?")) : "";
        const found = resolveLocalFile(path.resolve(parentDir, clean));
        if (found) return { url: pathToFileURL(found).href + query, shortCircuit: true };
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url === "virtual:cloudflare-workers") {
        return {
          format: "module",
          source: 'export const env = { API_BASE_URL: "mock" };',
          shortCircuit: true,
        };
      }
      if (url.startsWith("virtual:css:")) {
        return { format: "module", source: "export default {};", shortCircuit: true };
      }
      if (url.startsWith("file:")) {
        const cleanUrl = url.split("?")[0]!;
        const filePath = fileURLToPath(cleanUrl);
        if (url.includes("?raw")) {
          const text = fs.readFileSync(filePath, "utf8");
          return { format: "module", source: `export default ${JSON.stringify(text)};`, shortCircuit: true };
        }
        if (filePath.endsWith(".tsx")) {
          const source = fs.readFileSync(filePath, "utf8");
          const out = ts.transpileModule(source, {
            fileName: filePath,
            compilerOptions: {
              module: ts.ModuleKind.ESNext,
              target: ts.ScriptTarget.ES2022,
              jsx: ts.JsxEmit.ReactJSX,
              esModuleInterop: true,
            },
          });
          return { format: "module", source: out.outputText, shortCircuit: true };
        }
      }
      return nextLoad(url, context);
    },
  });
}

type LoaderFn = (args: { request: Request; params: Record<string, string>; context?: unknown }) => Promise<unknown>;

interface LoadedModules {
  api: typeof import("./api.server").api;
  getUser: typeof import("./auth.server").getUser;
  rootLoader: LoaderFn;
  settingsLoader: LoaderFn;
  listLoader: LoaderFn;
  appLoader: LoaderFn;
  accountLoader: LoaderFn;
  routinesLoader: LoaderFn;
  routineRunsLoader: LoaderFn;
  handleMockRequest: (req: Request) => Promise<Response>;
}

let mods: LoadedModules;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function signInMock(email: string): Promise<string> {
  const req1 = new Request(`${MOCK_URL_PREFIX}/auth/code`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ email }),
  });
  const res1 = await mods.handleMockRequest(req1);
  assert.equal(res1.status, 200, `auth/code failed for ${email}`);
  const code = res1.headers.get("x-dev-login-code");
  assert.ok(code, `missing x-dev-login-code header for ${email}`);

  const req2 = new Request(`${MOCK_URL_PREFIX}/auth/verify`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ email, code }),
  });
  const res2 = await mods.handleMockRequest(req2);
  assert.equal(res2.status, 200, `auth/verify failed for ${email}`);
  const payload = (await res2.json()) as { token: string };
  assert.ok(payload.token);
  return payload.token;
}

function makeRequest(
  pathnameAndSearch: string,
  options: { token?: string | null; traceparent?: string; extraHeaders?: Record<string, string> } = {},
): Request {
  const headers = new Headers(options.extraHeaders);
  if (options.token) headers.set("cookie", `wm_session=${encodeURIComponent(options.token)}`);
  if (options.traceparent) headers.set("traceparent", options.traceparent);
  return new Request(`http://localhost:5173${pathnameAndSearch}`, { headers });
}

interface RenderCapture<T = unknown> {
  rootResult: unknown;
  childResult: T;
  trace: RequestTrace;
  elapsedMs: number;
  stages: number;
  meCalls: number;
  waitUntilPromises: Promise<unknown>[];
  upstreamRequests: Array<{ method: string; path: string; traceparent: string | null; hasCookie: boolean }>;
  serverTiming: string;
}

async function runRootAndChild<T = unknown>(
  routeLoader: LoaderFn,
  request: Request,
  params: Record<string, string> = {},
  options: {
    hopMs?: number;
    delayFor?: (req: Request) => number;
    overrideResponse?: (req: Request) => Response | null;
  } = {},
): Promise<RenderCapture<T>> {
  const hopMs = options.hopMs ?? HOP_MS;
  const waitUntilPromises: Promise<unknown>[] = [];
  const upstreamRequests: RenderCapture["upstreamRequests"] = [];

  const trace = createTrace({
    ref: "bench0001",
    traceparent: request.headers.get("traceparent"),
    waitUntil: (p) => {
      waitUntilPromises.push(p);
    },
    mockSend: async (req, next) => {
      const url = new URL(req.url);
      upstreamRequests.push({
        method: req.method,
        path: url.pathname,
        traceparent: req.headers.get("traceparent"),
        hasCookie: req.headers.has("cookie"),
      });
      const waitMs = options.delayFor ? options.delayFor(req) : hopMs;
      if (waitMs > 0) await delay(waitMs);
      const custom = options.overrideResponse?.(req);
      if (custom) return custom;
      return next(req);
    },
  });

  const t0 = performance.now();
  const [rootResult, childResult] = await requestTrace.run(trace, () =>
    Promise.all([
      mods.rootLoader({ request, params: {} }),
      routeLoader({ request, params }),
    ]),
  );
  const elapsedMs = performance.now() - t0;
  const stages = countApiStages(trace.apiCalls);
  const meCalls = trace.apiCalls.filter((c) => c.method === "GET" && c.path === "/v1/me").length;
  const serverTiming = serverTimingHeader(trace);

  return {
    rootResult,
    childResult: childResult as T,
    trace,
    elapsedMs,
    stages,
    meCalls,
    waitUntilPromises,
    upstreamRequests,
    serverTiming,
  };
}

function unwrapData<T>(result: unknown): { data: T; init?: ResponseInit } {
  if (result && typeof result === "object" && "data" in result && "type" in result) {
    const r = result as { data: T; init?: ResponseInit };
    return { data: r.data, init: r.init };
  }
  return { data: result as T };
}

describe("SSR loader waterfalls, /me memoization, and request tracing", () => {
  let demoToken: string;
  let routinesToken: string;
  let statefulToken: string;
  let wrenToken: string;

  before(async () => {
    installLoaderHooks();
    const [apiMod, authMod, rootMod, settingsMod, listMod, appMod, accountMod, routinesMod, routineRunsMod, mockMod] = await Promise.all([
      import("./api.server.ts"),
      import("./auth.server.ts"),
      import("../root.tsx"),
      import("../routes/settings.tsx"),
      import("../routes/list.tsx"),
      import("../routes/app.tsx"),
      import("../routes/account.tsx"),
      import("../routes/app-routines.tsx"),
      import("../routes/app-routine-runs.tsx"),
      import("../../mock/api.ts"),
    ]);
    mods = {
      api: apiMod.api,
      getUser: authMod.getUser,
      rootLoader: rootMod.loader as unknown as LoaderFn,
      settingsLoader: settingsMod.loader as unknown as LoaderFn,
      listLoader: listMod.loader as unknown as LoaderFn,
      appLoader: appMod.loader as unknown as LoaderFn,
      accountLoader: accountMod.loader as unknown as LoaderFn,
      routinesLoader: routinesMod.loader as unknown as LoaderFn,
      routineRunsLoader: routineRunsMod.loader as unknown as LoaderFn,
      handleMockRequest: mockMod.handleMockRequest,
    };

    [demoToken, routinesToken, statefulToken, wrenToken] = await Promise.all([
      signInMock("demo@example.com"),
      signInMock("routines@example.com"),
      signInMock("routines-stateful@example.com"),
      signInMock("wren@example.com"),
    ]);

    // Connect Notion for routines-stateful@example.com so settings exercises the full Notion + sources path.
    const notionRes = await mods.handleMockRequest(
      new Request(`${MOCK_URL_PREFIX}/me/integrations/notion/token`, {
        method: "PUT",
        headers: {
          authorization: `Bearer ${statefulToken}`,
          "content-type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({ token: "ntn_live_token_9876" }),
      }),
    );
    assert.equal(notionRes.status, 200);
  });

  test("getUser memoizes /me per session token, isolates different tokens, and invalidates on PATCH /me", async () => {
    const reqA = makeRequest("/app", { token: demoToken });
    const reqB = makeRequest("/app", { token: routinesToken });
    const reqAnon = makeRequest("/app");

    const trace = createTrace({ ref: "memo0001" });
    await requestTrace.run(trace, async () => {
      // Anonymous request makes zero /me calls.
      assert.equal(await mods.getUser(reqAnon), null);
      assert.equal(trace.apiCalls.length, 0);

      // Parallel calls with the same token share a single /me request.
      const [u1, u2] = await Promise.all([mods.getUser(reqA), mods.getUser(reqA)]);
      assert.ok(u1 && u2);
      assert.equal(u1.id, u2.id);
      assert.equal(trace.apiCalls.filter((c) => c.method === "GET" && c.path === "/v1/me").length, 1);

      // A call with a different token never reads or clobbers reqA's cached user.
      const uB = await mods.getUser(reqB);
      assert.ok(uB);
      assert.notEqual(uB.id, u1.id);
      assert.equal(trace.apiCalls.filter((c) => c.method === "GET" && c.path === "/v1/me").length, 2);

      // reqA is still cached cleanly.
      const uA2 = await mods.getUser(reqA);
      assert.equal(uA2?.id, u1.id);
      assert.equal(trace.apiCalls.filter((c) => c.method === "GET" && c.path === "/v1/me").length, 2);

      // PATCH /me invalidates the memoized promise so a later getUser observes the write.
      await mods.api(reqA, "/me", { method: "PATCH", body: { bio: "Updated bio" } });
      const uA3 = await mods.getUser(reqA);
      assert.equal(uA3?.bio, "Updated bio");
      assert.equal(trace.apiCalls.filter((c) => c.method === "GET" && c.path === "/v1/me").length, 3);
    });
  });

  test("forwards W3C traceparent without leaking cookies and formats Server-Timing", async () => {
    const incomingTp = "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01";
    const req = makeRequest("/app", { token: demoToken, traceparent: incomingTp });
    const result = await runRootAndChild(mods.appLoader, req);

    assert.ok(result.upstreamRequests.length >= 4);
    for (const u of result.upstreamRequests) {
      assert.equal(u.traceparent, incomingTp);
      assert.equal(u.hasCookie, false);
    }
    assert.match(
      result.serverTiming,
      new RegExp(`^ssr;dur=\\d+\\.\\d, api;dur=\\d+\\.\\d;desc="calls=${result.trace.apiCalls.length},stages=${result.stages}"$`),
    );

    // Invalid traceparent is replaced with a newly minted W3C traceparent.
    const badReq = makeRequest("/app", { token: demoToken, traceparent: "00-00000000000000000000000000000000-0000000000000000-01" });
    const minted = await runRootAndChild(mods.appLoader, badReq, {}, { hopMs: 5 });
    for (const u of minted.upstreamRequests) {
      assert.match(u.traceparent ?? "", /^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/);
      assert.notEqual(u.traceparent, "00-00000000000000000000000000000000-0000000000000000-01");
    }
  });

  test("/app/lists/:id/settings flattens 6 stages to <=3 stages with 1 /me call (including Notion sources + stateful routines)", async () => {
    const req = makeRequest("/app/lists/lst_rt_sf_gear/settings", { token: statefulToken });
    const res = await runRootAndChild(mods.settingsLoader, req, { id: "lst_rt_sf_gear" });

    assert.equal(res.meCalls, 1, "should call GET /me once across root + settings");
    assert.ok(res.stages <= 3, `expected <=3 stages, got ${res.stages}`);
    assert.equal(res.stages, 2, `expected 2 stages (was 6), got ${res.stages}`);
    assert.ok(res.elapsedMs < 110, `expected <110ms at 25ms/hop (was ~179ms), got ${res.elapsedMs.toFixed(1)}ms`);

    const payload = unwrapData<{
      list: { id: string };
      members: unknown[];
      agents: unknown[];
      notionStatus: { connection: { status: string } | null } | null;
      notionSources: unknown[];
      routines: { list: unknown[]; skills: unknown[] } | null;
    }>(res.childResult).data;
    assert.equal(payload.list.id, "lst_rt_sf_gear");
    assert.ok(payload.members.length > 0);
    assert.ok(payload.agents.length > 0);
    assert.equal(payload.notionStatus?.connection?.status, "ok");
    assert.ok(payload.notionSources.length > 0);
    assert.ok(Array.isArray(payload.routines?.list) && payload.routines.list.length > 0);
    assert.ok(Array.isArray(payload.routines?.skills));
  });

  test("/l/:id flattens to <=2 stages and moves POST /lists/:id/views off SSR via waitUntil", async () => {
    // 25 ms uniform hop latency
    const req = makeRequest("/l/lst_rt_kitchen", { token: routinesToken });
    const res = await runRootAndChild(mods.listLoader, req, { id: "lst_rt_kitchen" });
    assert.equal(res.meCalls, 1);
    assert.ok(res.stages <= 2, `expected <=2 stages, got ${res.stages}`);
    assert.ok(res.elapsedMs < 95, `expected <95ms at 25ms/hop, got ${res.elapsedMs.toFixed(1)}ms`);
    assert.equal(res.waitUntilPromises.length, 1, "recordView should be scheduled via waitUntil");
    await Promise.all(res.waitUntilPromises);

    // Slow recordView (120 ms) must never block SSR
    const slowReq = makeRequest("/l/lst_rt_kitchen", { token: routinesToken });
    const slowRes = await runRootAndChild(mods.listLoader, slowReq, { id: "lst_rt_kitchen" }, {
      delayFor: (r) => (r.method === "POST" && r.url.endsWith("/views") ? 120 : HOP_MS),
    });
    assert.equal(slowRes.meCalls, 1);
    assert.ok(slowRes.stages <= 2, `expected <=2 stages, got ${slowRes.stages}`);
    assert.ok(slowRes.elapsedMs < 95, `slow POST /views blocked SSR: ${slowRes.elapsedMs.toFixed(1)}ms`);
    assert.equal(slowRes.waitUntilPromises.length, 1);
    await Promise.all(slowRes.waitUntilPromises);
    const viewCalls = slowRes.trace.apiCalls.filter((c) => c.method === "POST" && c.path === "/v1/lists/:id/views");
    assert.equal(viewCalls.length, 1);
    assert.ok(viewCalls[0]!.status >= 200 && viewCalls[0]!.status < 300);

    // Public list signed-out viewer makes 0 /me calls and <=2 stages
    const pubReq = makeRequest("/l/lst_rt_coffee");
    const pubRes = await runRootAndChild(mods.listLoader, pubReq, { id: "lst_rt_coffee" });
    assert.equal(pubRes.meCalls, 0);
    assert.ok(pubRes.stages <= 2, `expected <=2 stages, got ${pubRes.stages}`);
    assert.equal(pubRes.waitUntilPromises.length, 0);
  });

  test("/app runs loadCards in parallel with invites/agents/needs (<=2 stages, 1 /me call) and keeps legacy fallback", async () => {
    const req = makeRequest("/app", { token: demoToken });
    const res = await runRootAndChild(mods.appLoader, req);
    assert.equal(res.meCalls, 1);
    assert.ok(res.stages <= 2, `expected <=2 stages, got ${res.stages}`);
    assert.ok(res.elapsedMs < 95, `expected <95ms at 25ms/hop, got ${res.elapsedMs.toFixed(1)}ms`);
    // When /me/needs-you/count and /me/lists?include=summary succeed, /me/questions is not needed.
    assert.equal(res.trace.apiCalls.filter((c) => c.path === "/v1/me/questions").length, 0);

    const payload = unwrapData<{ cards: unknown[]; needsTotal: number | null; listCount: number }>(res.childResult).data;
    assert.ok(payload.listCount > 0);
    assert.ok(typeof payload.needsTotal === "number");

    // Legacy API without /me/needs-you/count falls back lazily to waitingQuestions without failing.
    const legacyReq = makeRequest("/app", { token: demoToken });
    const legacyRes = await runRootAndChild(mods.appLoader, legacyReq, {}, {
      hopMs: 5,
      overrideResponse: (r) =>
        new URL(r.url).pathname === "/v1/me/needs-you/count"
          ? new Response(JSON.stringify({ error: { code: "not_found", message: "Not found" } }), { status: 404 })
          : null,
    });
    assert.equal(legacyRes.meCalls, 1);
    const legacyPayload = unwrapData<{ needsTotal: number | null; waiting: unknown[] }>(legacyRes.childResult).data;
    assert.equal(legacyPayload.needsTotal, null);
    assert.ok(Array.isArray(legacyPayload.waiting));
  });

  test("/app/account merges parallel fetches into <=2 stages with 1 /me call", async () => {
    const req = makeRequest("/app/account", { token: routinesToken });
    const res = await runRootAndChild(mods.accountLoader, req);
    assert.equal(res.meCalls, 1);
    assert.ok(res.stages <= 2, `expected <=2 stages, got ${res.stages}`);
    assert.ok(res.elapsedMs < 95, `expected <95ms at 25ms/hop, got ${res.elapsedMs.toFixed(1)}ms`);

    const payload = unwrapData<{ user: { id: string }; agentKeys: unknown[]; routines: { prefs: unknown } | null }>(res.childResult).data;
    assert.ok(payload.user.id);
    assert.ok(Array.isArray(payload.agentKeys));
    assert.ok(payload.routines?.prefs);
  });

  test("/app/routines fetches /me/lists and email prefs in parallel with /me/routines (<=2 stages, 1 /me call)", async () => {
    // offerWeekly=true user (routines-stateful)
    const reqSf = makeRequest("/app/routines", { token: statefulToken });
    const resSf = await runRootAndChild(mods.routinesLoader, reqSf);
    assert.equal(resSf.meCalls, 1);
    assert.ok(resSf.stages <= 2, `expected <=2 stages, got ${resSf.stages}`);
    assert.ok(resSf.elapsedMs < 95, `expected <95ms at 25ms/hop, got ${resSf.elapsedMs.toFixed(1)}ms`);
    const sfData = unwrapData<{ weekly: { lists: unknown[]; emailHour: number } | null; groups: unknown[] }>(resSf.childResult).data;
    assert.ok(sfData.weekly !== null);
    assert.ok(sfData.groups.length > 0);

    // offerWeekly=false user (routines@example.com already has a weekly summary)
    const reqRt = makeRequest("/app/routines", { token: routinesToken });
    const resRt = await runRootAndChild(mods.routinesLoader, reqRt);
    assert.equal(resRt.meCalls, 1);
    assert.ok(resRt.stages <= 2, `expected <=2 stages, got ${resRt.stages}`);
    assert.ok(resRt.elapsedMs < 95, `expected <95ms at 25ms/hop, got ${resRt.elapsedMs.toFixed(1)}ms`);
    const rtData = unwrapData<{ weekly: unknown; own: unknown[] }>(resRt.childResult).data;
    assert.equal(rtData.weekly, null);
    assert.ok(rtData.own.length > 0);
  });

  test("/app/routines/:id/runs avoids extra serial hop when ?view=agent is known (<=2 stages, 1 /me call)", async () => {
    const req = makeRequest("/app/routines/rtn_sf_check/runs?view=agent", { token: statefulToken });
    const res = await runRootAndChild(mods.routineRunsLoader, req, { id: "rtn_sf_check" });
    assert.equal(res.meCalls, 1);
    assert.ok(res.stages <= 2, `expected <=2 stages, got ${res.stages}`);
    assert.ok(res.elapsedMs < 95, `expected <95ms at 25ms/hop, got ${res.elapsedMs.toFixed(1)}ms`);

    const payload = unwrapData<{ mode: string; data: unknown[]; kind: string }>(res.childResult).data;
    assert.equal(payload.mode, "agent");
    assert.equal(payload.kind, "agent_check");
    assert.ok(Array.isArray(payload.data));
  });

  test("preserves private-list 404 and pending-invitation behavior without leaking list data", async () => {
    const listSubResourceRe = /^\/v1\/lists\/[^/]+\/(comments|prices|access|views|members|agents|spam|fields|leave|routines)/;

    // 1. Signed-out viewer on private list /l/lst_surprise -> 404, no sub-resource calls.
    const anonTrace = createTrace({ ref: "priv0001" });
    await requestTrace.run(anonTrace, async () => {
      await assert.rejects(
        () => mods.listLoader({ request: makeRequest("/l/lst_surprise"), params: { id: "lst_surprise" } }),
        (err: unknown) => err instanceof Response && err.status === 404,
      );
    });
    assert.equal(anonTrace.apiCalls.filter((c) => listSubResourceRe.test(c.path)).length, 0);

    // 2. Unrelated signed-in user on private list /l/lst_surprise -> 404, no sub-resource calls.
    const outsiderListTrace = createTrace({ ref: "priv0002" });
    await requestTrace.run(outsiderListTrace, async () => {
      await assert.rejects(
        () => mods.listLoader({ request: makeRequest("/l/lst_surprise", { token: demoToken }), params: { id: "lst_surprise" } }),
        (err: unknown) => err instanceof Response && err.status === 404,
      );
    });
    assert.equal(outsiderListTrace.apiCalls.filter((c) => listSubResourceRe.test(c.path)).length, 0);

    // 3. Signed-out viewer on /app/lists/lst_surprise/settings -> redirect to /login with 0 API calls.
    const anonSettingsTrace = createTrace({ ref: "priv0003" });
    await requestTrace.run(anonSettingsTrace, async () => {
      await assert.rejects(
        () => mods.settingsLoader({ request: makeRequest("/app/lists/lst_surprise/settings"), params: { id: "lst_surprise" } }),
        (err: unknown) =>
          err instanceof Response &&
          err.status === 302 &&
          (err.headers.get("location") ?? "").startsWith("/login?next="),
      );
    });
    assert.equal(anonSettingsTrace.apiCalls.length, 0);

    // 4. Unrelated signed-in user on /app/lists/lst_surprise/settings -> 404, zero list sub-resources or notion sources.
    const outsiderSettingsTrace = createTrace({ ref: "priv0004" });
    await requestTrace.run(outsiderSettingsTrace, async () => {
      await assert.rejects(
        () =>
          mods.settingsLoader({
            request: makeRequest("/app/lists/lst_surprise/settings", { token: demoToken }),
            params: { id: "lst_surprise" },
          }),
        (err: unknown) => err instanceof Response && err.status === 404,
      );
    });
    assert.equal(outsiderSettingsTrace.apiCalls.filter((c) => listSubResourceRe.test(c.path)).length, 0);
    assert.equal(outsiderSettingsTrace.apiCalls.filter((c) => c.path === "/v1/me/integrations/notion/sources").length, 0);

    // 5. Invited user (wren@example.com) on /l/lst_surprise -> private noindex invitation page, zero list sub-resources.
    const inviteListTrace = createTrace({ ref: "priv0005" });
    const inviteRes = await requestTrace.run(inviteListTrace, () =>
      mods.listLoader({ request: makeRequest("/l/lst_surprise", { token: wrenToken }), params: { id: "lst_surprise" } }),
    );
    const { data: inviteData, init: inviteInit } = unwrapData<{ invitation?: { list: { id: string } }; items?: unknown }>(inviteRes);
    assert.equal(inviteData.invitation?.list.id, "lst_surprise");
    assert.equal(inviteData.items, undefined);
    const inviteHeaders = new Headers(inviteInit?.headers);
    assert.equal(inviteHeaders.get("cache-control"), "private, no-store");
    assert.equal(inviteHeaders.get("x-robots-tag"), "noindex, nofollow");
    assert.equal(inviteListTrace.apiCalls.filter((c) => listSubResourceRe.test(c.path)).length, 0);

    // 6. Invited user (wren@example.com) on /app/lists/lst_surprise/settings -> 302 redirect to /l/lst_surprise, zero list sub-resources.
    const inviteSettingsTrace = createTrace({ ref: "priv0006" });
    await requestTrace.run(inviteSettingsTrace, async () => {
      await assert.rejects(
        () =>
          mods.settingsLoader({
            request: makeRequest("/app/lists/lst_surprise/settings", { token: wrenToken }),
            params: { id: "lst_surprise" },
          }),
        (err: unknown) => err instanceof Response && err.status === 302 && err.headers.get("location") === "/l/lst_surprise",
      );
    });
    assert.equal(inviteSettingsTrace.apiCalls.filter((c) => listSubResourceRe.test(c.path)).length, 0);
    assert.equal(inviteSettingsTrace.apiCalls.filter((c) => c.path === "/v1/me/integrations/notion/sources").length, 0);
  });
});
