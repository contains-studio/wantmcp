import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { apiPathPattern, errorLine, newRef, routePattern } from "./telemetry.ts";
import { apiWallDurationMs, countApiStages, createTrace, resolveTraceparent, serverTimingHeader } from "./trace.server.ts";

const APP_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ROUTES_FILE = resolve(APP_DIR, "routes.ts");

test("paths become route patterns: ids, tokens and query strings never survive", () => {
  assert.equal(routePattern("/l/lst_k3m9q2xyz"), "/l/:id");
  assert.equal(routePattern("/l/lst_k3m9q2xyz.data"), "/l/:id");
  assert.equal(routePattern("/app/lists/lst_abc/settings?template=board"), "/app/lists/:id/settings");
  assert.equal(routePattern("/invite/SaYjQuOmxszphMoAIlOoeK9h"), "/invite/:token");
  assert.equal(routePattern("/app?list=lst_secret"), "/app");
  assert.equal(routePattern("/weird/someone@example.com"), "(other)");
});

test("API paths keep their shape and lose their ids", () => {
  assert.equal(apiPathPattern("/v1/lists/lst_x/items?cursor=abc"), "/v1/lists/:id/items");
  assert.equal(apiPathPattern("/v1/questions/qst_1/answer"), "/v1/questions/:id/answer");
});

test("an error line is redacted: no email, token, list id or query string", () => {
  const line = errorLine({
    kind: "server_error",
    ref: newRef(),
    route: "/l/lst_private123?email=someone@example.com&token=wk_secretsecret",
    status: 500,
    build: "mwvfy18x",
    upstream_request_id: "req_01HXYZ",
    name: "someone@example.com",
    code: "Bearer wk_secret",
  });
  for (const leak of ["someone@example.com", "wk_secret", "lst_private123", "token=", "?"]) {
    assert.ok(!line.includes(leak), `line leaks ${leak}: ${line}`);
  }
  const parsed = JSON.parse(line);
  assert.deepEqual(Object.keys(parsed).sort(), ["build", "event", "ref", "route", "status", "upstream_request_id"].sort());
  assert.equal(parsed.route, "/l/:id");
});

test("malformed fields are dropped, not logged", () => {
  const parsed = JSON.parse(errorLine({ kind: "client_error", ref: "NOT A REF", route: "javascript:alert(1)", status: 9999, build: "x".repeat(80), upstream_request_id: "a b c" }));
  assert.deepEqual(parsed, { event: "client_error", route: "(other)" });
});

test("claim and invite tokens never reach a log line", () => {
  const token = "clm_k3m9q2x8w7v6u5t4s3r2p1n0";
  for (const route of [`/claim/${token}`, `/claim/${token}.data`, `/invite/inv_${token}`, `/unsubscribe/${token}`]) {
    const line = errorLine({ kind: "server_error", ref: "abcdefgh", route, status: 500, build: "b1" });
    assert.ok(!line.includes(token), line);
  }
  assert.equal(JSON.parse(errorLine({ kind: "server_error", ref: "abcdefgh", route: `/claim/${token}`, status: 500, build: "b1" })).route, "/claim/:token");
  assert.equal(JSON.parse(errorLine({ kind: "server_error", ref: "abcdefgh", route: "/claim", status: 500, build: "b1" })).route, "/claim");
  // Upstream calls carry tokens in the body; an older path form is still reduced to its pattern.
  assert.equal(JSON.parse(errorLine({ kind: "upstream_error", ref: "abcdefgh", route: `/v1/claims/${token}`, status: 502, build: "b1" })).route, "/v1/claims/:id");
  assert.equal(JSON.parse(errorLine({ kind: "upstream_error", ref: "abcdefgh", route: "/v1/claims/lookup", status: 502, build: "b1" })).route, "/v1/claims/:id");
});

test("100% of routes in app/routes.ts resolve cleanly through routePattern() with zero PII leakage", () => {
  const source = readFileSync(ROUTES_FILE, "utf8");
  const routeSpecs = [...source.matchAll(/\broute\(\s*"([^"]+)"/g)].map((m) => m[1]!);
  assert.ok(routeSpecs.length > 50, "expected routes.ts to declare application routes");

  // Index route maps to "/".
  assert.equal(routePattern("/"), "/");
  assert.equal(routePattern("/_root.data"), "/");

  for (const spec of routeSpecs) {
    if (spec === "*") {
      assert.equal(routePattern("/not-a-real-route/secret@example.com"), "(other)");
      continue;
    }

    // Handle optional param route like "share/:app?" by testing both omitted and present forms.
    const variants: Array<{ expected: string; sample: string; secrets: string[] }> = [];
    if (spec.includes("?")) {
      const withoutOpt = "/" + spec.replace(/\/:[^/]+\?/, "");
      const withOpt = "/" + spec.replace(/\?/g, "");
      variants.push({ expected: withoutOpt, sample: withoutOpt, secrets: [] });
      const secret = "tok_secret_opt_999";
      variants.push({
        expected: withOpt,
        sample: withOpt.replace(/:[A-Za-z0-9_]+/g, secret),
        secrets: [secret],
      });
    } else if (spec.endsWith("/*")) {
      const secret = "secret_splat_value";
      variants.push({
        expected: "/" + spec,
        sample: "/" + spec.replace(/\*$/, `${secret}/nested`),
        secrets: [secret],
      });
    } else {
      const secrets: string[] = [];
      let idx = 0;
      const sample =
        "/" +
        spec.replace(/:([A-Za-z0-9_]+)/g, (_m, name) => {
          idx += 1;
          const val = `secret_${name}_${idx}_pii`;
          secrets.push(val);
          return val;
        });
      variants.push({ expected: "/" + spec, sample, secrets });
    }

    for (const { expected, sample, secrets } of variants) {
      const mapped = routePattern(sample);
      assert.notEqual(mapped, "(other)", `route "${spec}" (sample "${sample}") fell back to (other)`);
      assert.equal(mapped, expected, `route "${spec}" mapped "${sample}" to "${mapped}" instead of "${expected}"`);
      assert.equal(routePattern(`${sample}.data?token=wk_secret&email=a@b.com`), expected);
      for (const secret of secrets) {
        assert.ok(!mapped.includes(secret), `routePattern leaked "${secret}" for route "${spec}": ${mapped}`);
      }
    }
  }
});

test("apiPathPattern() preserves all current /v1/* resource segments and strips ids/PII", () => {
  const cases: Array<[string, string]> = [
    ["/v1/me/needs-you?limit=50", "/v1/me/needs-you"],
    ["/v1/me/needs-you/count", "/v1/me/needs-you/count"],
    ["/v1/me/needs-you/crd_abc123", "/v1/me/needs-you/:id"],
    ["/v1/me/routines", "/v1/me/routines"],
    ["/v1/lists/lst_1/routines", "/v1/lists/:id/routines"],
    ["/v1/lists/lst_1/fields", "/v1/lists/:id/fields"],
    ["/v1/lists/lst_1/fields/budget/restore", "/v1/lists/:id/fields/:id/restore"],
    ["/v1/items/itm_1/reaction", "/v1/items/:id/reaction"],
    ["/v1/lists/lst_1/reactions", "/v1/lists/:id/reactions"],
    ["/v1/lists/lst_1/spam", "/v1/lists/:id/spam"],
    ["/v1/lists/lst_1/template", "/v1/lists/:id/template"],
    ["/v1/templates/tpl_1", "/v1/templates/:id"],
    ["/v1/blueprints/personal-planner", "/v1/blueprints/:id"],
    ["/v1/me/integrations/notion", "/v1/me/integrations/notion"],
    ["/v1/me/integrations/notion/sources", "/v1/me/integrations/notion/sources"],
    ["/v1/me/integrations/notion/sources/data_source/ds_123/preview", "/v1/me/integrations/notion/sources/:id/:id/preview"],
    ["/v1/integrations/notion/import", "/v1/integrations/notion/import"],
    ["/v1/lists/lst_1/notion/export", "/v1/lists/:id/notion/export"],
    ["/v1/feedback/fbk_secret123", "/v1/feedback/:id"],
    ["/v1/me/endpoints", "/v1/me/endpoints"],
    ["/v1/me/endpoints/rep_1/rotate-secret", "/v1/me/endpoints/:id/rotate-secret"],
    ["/v1/entries/ent_1/attachments", "/v1/entries/:id/attachments"],
    ["/v1/attachments/att_secret", "/v1/attachments/:id"],
    ["/v1/lists/lst_1/items/reorder", "/v1/lists/:id/items/reorder"],
    ["/v1/lists/lst_1/items/archive-done", "/v1/lists/:id/items/archive-done"],
    ["/v1/me/routine-agents", "/v1/me/routine-agents"],
    ["/v1/me/routine-agents/rag_1/check", "/v1/me/routine-agents/:id/check"],
    ["/v1/routine-occasions", "/v1/routine-occasions"],
    ["/v1/me/service-keys", "/v1/me/service-keys"],
    ["/v1/me/service-keys/exa/check", "/v1/me/service-keys/exa/check"],
    ["/v1/me/email-prefs", "/v1/me/email-prefs"],
    ["/v1/routines/rtn_1/agent-runs", "/v1/routines/:id/agent-runs"],
    ["/v1/routines/rtn_1/state", "/v1/routines/:id/state"],
    ["/v1/routines/rtn_1/runs", "/v1/routines/:id/runs"],
    ["/v1/routines/rtn_1/runs/run_99", "/v1/routines/:id/runs/:id"],
    ["/v1/lists/lst_1/views", "/v1/lists/:id/views"],
    ["/v1/lists/lst_1/leave", "/v1/lists/:id/leave"],
    ["/v1/lists/lst_1/access", "/v1/lists/:id/access"],
    ["/v1/me/agent-keys/agt_1", "/v1/me/agent-keys/:id"],
    ["/v1/me/traffic?days=30", "/v1/me/traffic"],
    ["/v1/routine-asks/ask_secret_tok", "/v1/routine-asks/:id"],
    ["/v1/recipient-asks/rcp_secret_tok", "/v1/recipient-asks/:id"],
    ["/v1/recipient-stops/rcp_secret_tok", "/v1/recipient-stops/:id"],
    ["/v1/routine-email-stops/res_secret_tok", "/v1/routine-email-stops/:id"],
  ];

  for (const [raw, expected] of cases) {
    assert.equal(apiPathPattern(raw), expected, `apiPathPattern(${raw})`);
  }

  // Zero PII leakage even with adversarial segments
  const leaky = apiPathPattern("/v1/lists/someone@example.com/items/wk_secretkey123?token=abc");
  assert.equal(leaky, "/v1/lists/:id/items/:id");
  assert.ok(!leaky.includes("someone@example.com"));
  assert.ok(!leaky.includes("wk_secretkey123"));
  assert.ok(!leaky.includes("token="));
});

test("W3C traceparent validation and Server-Timing stage calculation", () => {
  const valid = "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01";
  assert.equal(resolveTraceparent(valid), valid);
  assert.equal(resolveTraceparent(`  ${valid}  `), valid);

  // Invalid / all-zero / PII inputs are replaced with a fresh valid W3C traceparent
  for (const bad of [
    null,
    undefined,
    "",
    "00-00000000000000000000000000000000-00f067aa0ba902b7-01",
    "00-4bf92f3577b34da6a3ce929d0e0e4736-0000000000000000-01",
    "00-4BF92F3577B34DA6A3CE929D0E0E4736-00f067aa0ba902b7-01",
    "00-someone@example.com-wk_secret-01",
    "ff-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01",
  ]) {
    const generated = resolveTraceparent(bad);
    assert.match(generated, /^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/);
    assert.notEqual(generated, bad);
  }

  assert.equal(countApiStages([]), 0);
  assert.equal(countApiStages([{ startMs: 0, endMs: 25 }, { startMs: 0, endMs: 25 }]), 1);
  assert.equal(countApiStages([{ startMs: 0, endMs: 25 }, { startMs: 25, endMs: 50 }]), 2);
  // Overlapping parallel branch alongside a 2-stage chain still reports 2 stages
  assert.equal(
    countApiStages([
      { startMs: 0, endMs: 50 },
      { startMs: 0, endMs: 25 },
      { startMs: 25, endMs: 50 },
    ]),
    2,
  );
  assert.equal(
    apiWallDurationMs([
      { startMs: 0, endMs: 25 },
      { startMs: 5, endMs: 30 },
      { startMs: 40, endMs: 65 },
    ]),
    55,
  );

  const trace = createTrace({ ref: "abcdefgh", startedAt: 100 });
  trace.apiCalls.push(
    { path: "/v1/me", method: "GET", startMs: 0, endMs: 25, status: 200 },
    { path: "/v1/me/lists", method: "GET", startMs: 25, endMs: 50, status: 200 },
    { path: "/v1/me/agents", method: "GET", startMs: 26, endMs: 51, status: 200 },
  );
  assert.equal(serverTimingHeader(trace, 160), 'ssr;dur=60.0, api;dur=51.0;desc="calls=3,stages=2"');
});
