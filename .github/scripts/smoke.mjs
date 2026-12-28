/**
 * Production smoke check: no credentials, no account changes. Exits 1 if anything is wrong.
 *   node .github/scripts/smoke.mjs [site] [api] [mcp]
 * SMOKE_BUILD_ID: right after a deploy, the build to wait for before checking anything (deploy.yml sets it).
 */
const SITE = (process.argv[2] ?? "https://sharelist.app").replace(/\/$/, "");
const API = (process.argv[3] ?? "https://api.sharelist.app/v1").replace(/\/$/, "");
const MCP = (process.argv[4] ?? "https://mcp.sharelist.app").replace(/\/$/, "");
const BASE_HEADERS = {
  "user-agent": "sharelist-smoke-check (+https://github.com/contains-studio/wantmcp)",
  "x-sharelist-check": "1",
};
const TIMEOUT_MS = Number(process.env.SMOKE_TIMEOUT_MS ?? 15_000);

const failures = [];
const check = (ok, msg) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${msg}`);
  if (!ok) failures.push(msg);
  return ok;
};

async function request(label, url, init = {}) {
  for (let attempt = 1; ; attempt++) {
    const started = Date.now();
    try {
      const res = await fetch(url, {
        ...init,
        headers: { ...BASE_HEADERS, ...(init.headers ?? {}) },
        redirect: "manual",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const body = await res.text();
      return { res, body, ms: Date.now() - started, err: null };
    } catch (err) {
      if (attempt === 1) {
        console.log(`!    retrying ${label} after transient error (${err?.message ?? err})`);
        await new Promise((r) => setTimeout(r, 1000));
        continue;
      }
      return { res: null, body: "", ms: Date.now() - started, err };
    }
  }
}

function get(url, accept = "text/html", label = url) {
  return request(label, url, { headers: { accept } });
}

function mcpPost(label, payload, headers = {}) {
  return request(label, `${MCP}/mcp`, {
    method: "POST",
    headers: {
      accept: "application/json, text/event-stream",
      "content-type": "application/json",
      ...headers,
    },
    body: JSON.stringify(payload),
  });
}

function parseJson(label, body) {
  try {
    return JSON.parse(body);
  } catch {
    check(false, `${label}: JSON body`);
    return null;
  }
}

function rpcResult(label, res, body) {
  const ct = res.headers.get("content-type") ?? "";
  let msg = null;
  if (ct.includes("text/event-stream")) {
    const data = body
      .split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trim())
      .filter(Boolean);
    const parsed = data
      .map((d) => {
        try {
          return JSON.parse(d);
        } catch {
          return null;
        }
      })
      .filter((m) => m && ("result" in m || "error" in m));
    msg = parsed.at(-1) ?? null;
  } else {
    try {
      msg = JSON.parse(body);
    } catch {}
  }
  if (!check(!!msg, `${label}: JSON-RPC response`)) return null;
  if (!check(!msg.error, `${label}: no JSON-RPC error (${msg.error?.message ?? ""})`)) return null;
  return msg.result ?? null;
}

function checkSecurityHeaders(label, res, { requireScriptNonce = false } = {}) {
  const h = res.headers;
  const csp = h.get("content-security-policy") ?? "";
  const cspOk = requireScriptNonce
    ? /script-src[^;]*'nonce-/.test(csp) && /frame-ancestors 'none'/.test(csp)
    : /default-src/.test(csp) && /frame-ancestors 'none'/.test(csp);
  check(cspOk, `${label}: Content-Security-Policy${requireScriptNonce ? " with script nonce and frame-ancestors" : ""}`);
  check((h.get("x-content-type-options") ?? "").toLowerCase() === "nosniff", `${label}: X-Content-Type-Options nosniff`);
  check(!!h.get("referrer-policy"), `${label}: Referrer-Policy set`);
  check((h.get("x-frame-options") ?? "").toUpperCase() === "DENY", `${label}: X-Frame-Options DENY`);
  if (requireScriptNonce) {
    check(h.get("cross-origin-opener-policy") === "same-origin", `${label}: Cross-Origin-Opener-Policy same-origin`);
  }
}

async function page(path, { status = 200, contains } = {}) {
  const { res, body, ms, err } = await get(`${SITE}${path}`, "text/html", `web ${path}`);
  if (!res) {
    check(false, `${path}: request failed (${err?.message})`);
    return null;
  }
  check(res.status === status, `${path}: ${res.status} in ${ms} ms (want ${status})`);
  if (contains) check(body.includes(contains), `${path}: contains “${contains}”`);
  return res;
}

// ---------- The new build ----------
// A deploy takes a moment to answer everywhere, and until then these checks would run against the old version. Wait for
// the new one several times in a row: one answer can come from a place that has it while the next doesn't.
const BUILD_ID = process.env.SMOKE_BUILD_ID;
if (BUILD_ID) {
  const IN_A_ROW = 4;
  const started = Date.now();
  let seen = 0;
  let last = "nothing";
  while (seen < IN_A_ROW && Date.now() - started < 90_000) {
    if (last !== "nothing") await new Promise((r) => setTimeout(r, 2000));
    // The sign-in page itself: never cached, so its build is the one answering now.
    const { res, err } = await get(`${SITE}/login?wm_mcp=0`, "text/html", "build id");
    last = res ? (res.headers.get("x-build-id") ?? `no build id (status ${res.status})`) : `no answer (${err?.message ?? err})`;
    seen = last === BUILD_ID ? seen + 1 : 0;
  }
  check(seen >= IN_A_ROW, `build ${BUILD_ID} is live (last answer: ${last}, after ${Math.round((Date.now() - started) / 1000)} s)`);
}

// ---------- Web ----------
const home = await page("/", { contains: "ShareList" });
if (SITE === "https://sharelist.app") {
  // Check the first hop directly so a loop or a redirect that drops the shared path fails the check.
  const path = "/connect?from=old%20link&from=share";
  for (const host of ["wantmcp.com", "www.wantmcp.com"]) {
    const { res, err } = await request(host, `https://${host}${path}`);
    check(
      res?.status === 301 && res.headers.get("location") === SITE + path,
      `${host}: redirects to ShareList with path and query intact (${res?.status ?? err?.message})`,
    );
  }
}
const connect = await page("/connect", { contains: "mcp.sharelist.app" });
// Signed out, the sign-in page first asks the OAuth pages once whether this browser is signed in there;
// the page itself is /login?wm_mcp=0, where that hop comes back to.
const login = await page("/login?next=%2Fapp", { status: 302 });
if (login) check((login.headers.get("location") ?? "").startsWith("https://mcp.sharelist.app/web/continue?"), "/login: asks mcp.sharelist.app/web/continue first");
const loginPage = await page("/login?wm_mcp=0", { contains: "Sign in" });
const loginForm = await get(`${SITE}/login?wm_mcp=0`, "text/html", "web login form");
const emailForm = [...loginForm.body.matchAll(/<form\b[^>]*>/gi)].find((form) => /\bmethod=(["'])post\1/i.test(form[0]) && /\baction=(["'])\/login[^"']*\1/i.test(form[0]));
const action = /\baction=(["'])(\/login[^"']*)\1/i.exec(emailForm?.[0] ?? "")?.[2]?.replace(/&amp;/g, "&");
if (check(!!action, "login email form action found")) {
  const invalidEmail = await request("login invalid email", `${SITE}${action}`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", origin: SITE },
    body: "next=/app&email=not-an-email",
  });
  const location = invalidEmail.res?.headers.get("location") ?? "none";
  check(invalidEmail.res?.status === 400 && location === "none", `login invalid email: status ${invalidEmail.res?.status ?? invalidEmail.err?.message}, location ${location} (want 400, no redirect)`);
  check(invalidEmail.body.includes("look like an email address"), "login invalid email: shows email validation");
}
await page("/themes", { contains: "Layouts and themes · ShareList" });
await page("/l/lst_smoke_check_missing", { status: 404 });

if (home) checkSecurityHeaders("home", home, { requireScriptNonce: true });
if (connect) checkSecurityHeaders("/connect", connect);
if (loginPage) {
  checkSecurityHeaders("/login?wm_mcp=0", loginPage);
  // Without it Chromium cancels a form post that ends at sign-in. The mock has no handoff, so only production shows this.
  // The policy changes only with a deploy, and the scheduled run can be ahead of the site: looked at right after one only,
  // on the sign-in page because it is never cached, so it carries the policy of the build just waited for.
  if (BUILD_ID) {
    const formAction = /(?:^|;)\s*form-action ([^;]*)/.exec(loginPage.headers.get("content-security-policy") ?? "")?.[1].trim().split(/\s+/) ?? [];
    check(formAction.includes(MCP), `/login?wm_mcp=0: CSP form-action allows the sign-in handoff to ${MCP} (${formAction.join(" ") || "none"})`);
  }
}

// ---------- REST API ----------
{
  const { res, body, ms, err } = await get(`${API}/health`, "application/json", "API health");
  if (check(res?.status === 200, `API health: ${res?.status ?? err?.message} in ${ms} ms`)) {
    const parsed = parseJson("API health", body);
    if (parsed) check(parsed.ok === true, "API health: ok is true");
  }
}
{
  const { res, body, ms, err } = await get(`${API}/feed`, "application/json", "API public feed");
  if (check(res?.status === 200, `API public feed: ${res?.status ?? err?.message} in ${ms} ms`)) {
    const parsed = parseJson("API public feed", body);
    if (parsed) check(Array.isArray(parsed.data) && "next_cursor" in parsed, "API public feed: Page shape { data, next_cursor }");
  }
}
{
  const { res, body, ms, err } = await get(`${API}/lists/zzzzzzzzz2`, "application/json", "API missing list");
  if (check(res?.status === 404, `API missing list 404: ${res?.status ?? err?.message} in ${ms} ms`)) {
    const parsed = parseJson("API missing list", body);
    if (parsed) check(parsed.error?.code === "not_found", "API missing list: error.code is not_found");
  }
}

// ---------- MCP & OAuth ----------
const MODERN = "2026-07-28";
const LEGACY = "2025-06-18";
const clientInfo = { name: "sharelist-smoke-check", version: "1" };
const modernMeta = {
  "io.modelcontextprotocol/protocolVersion": MODERN,
  "io.modelcontextprotocol/clientInfo": clientInfo,
  "io.modelcontextprotocol/clientCapabilities": {},
};

{
  const label = `MCP ${MODERN}`;
  const headers = { "mcp-protocol-version": MODERN };
  const discover = await mcpPost(
    `${label} server/discover`,
    { jsonrpc: "2.0", id: "smoke-discover", method: "server/discover", params: { _meta: modernMeta } },
    { ...headers, "mcp-method": "server/discover" },
  );
  if (check(discover.res?.status === 200, `${label} server/discover: ${discover.res?.status ?? discover.err?.message} in ${discover.ms} ms`)) {
    rpcResult(`${label} server/discover`, discover.res, discover.body);
  }

  const tools = await mcpPost(
    `${label} tools/list`,
    { jsonrpc: "2.0", id: 1, method: "tools/list", params: { _meta: modernMeta } },
    { ...headers, "mcp-method": "tools/list" },
  );
  if (check(tools.res?.status === 200, `${label} tools/list: ${tools.res?.status ?? tools.err?.message} in ${tools.ms} ms`)) {
    const result = rpcResult(`${label} tools/list`, tools.res, tools.body);
    if (result) {
      check(Array.isArray(result.tools) && result.tools.length > 0, `${label}: non-empty tools list (${result.tools?.length ?? 0})`);
      check(result.tools?.some((t) => t.name === "get_list") ?? false, `${label}: get_list present`);
    }
  }
}

{
  const label = `MCP ${LEGACY}`;
  const init = await mcpPost(
    `${label} initialize`,
    { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: LEGACY, capabilities: {}, clientInfo } },
  );
  if (check(init.res?.status === 200, `${label} initialize: ${init.res?.status ?? init.err?.message} in ${init.ms} ms`)) {
    const ir = rpcResult(`${label} initialize`, init.res, init.body);
    if (ir && check(typeof ir.protocolVersion === "string" && ir.protocolVersion.startsWith("2025-"), `${label}: negotiated ${ir.protocolVersion}`)) {
      const session = init.res.headers.get("mcp-session-id");
      const headers = { "mcp-protocol-version": ir.protocolVersion, ...(session ? { "mcp-session-id": session } : {}) };
      await mcpPost(`${label} notifications/initialized`, { jsonrpc: "2.0", method: "notifications/initialized" }, headers);
      const tools = await mcpPost(`${label} tools/list`, { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }, headers);
      if (check(tools.res?.status === 200, `${label} tools/list: ${tools.res?.status ?? tools.err?.message} in ${tools.ms} ms`)) {
        const result = rpcResult(`${label} tools/list`, tools.res, tools.body);
        if (result) check(Array.isArray(result.tools) && result.tools.length > 0, `${label}: non-empty tools list (${result.tools?.length ?? 0})`);
      }
    }
  }
}

{
  const label = "MCP unauthenticated write";
  const { res, ms, err } = await mcpPost(
    label,
    { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "add_item", arguments: { list: "zzzzzzzzz2", text: "smoke test, must be refused" } } },
    { "mcp-protocol-version": "2025-11-25" },
  );
  if (check(res?.status === 401, `${label}: ${res?.status ?? err?.message} in ${ms} ms (want 401)`)) {
    const www = res.headers.get("www-authenticate") ?? "";
    check(/^Bearer /i.test(www), `${label}: WWW-Authenticate Bearer challenge`);
    const match = /resource_metadata="([^"]+)"/.exec(www);
    check(match?.[1] === `${MCP}/.well-known/oauth-protected-resource/mcp`, `${label}: resource_metadata points to ${MCP}`);
  }
}

let authServerUrl = null;
{
  const label = "OAuth protected resource";
  const { res, body, ms, err } = await get(`${MCP}/.well-known/oauth-protected-resource/mcp`, "application/json", label);
  if (check(res?.status === 200, `${label}: ${res?.status ?? err?.message} in ${ms} ms`)) {
    const parsed = parseJson(label, body);
    if (parsed) {
      check(typeof parsed.resource === "string" && parsed.resource.startsWith(MCP), `${label}: resource matches ${MCP}`);
      const hasAuthServers = Array.isArray(parsed.authorization_servers) && parsed.authorization_servers.length > 0;
      check(hasAuthServers, `${label}: authorization_servers present`);
      if (hasAuthServers) authServerUrl = String(parsed.authorization_servers[0]).replace(/\/$/, "");
    }
  }
}
if (authServerUrl) {
  const label = "OAuth authorization server";
  const { res, body, ms, err } = await get(`${authServerUrl}/.well-known/oauth-authorization-server`, "application/json", label);
  if (check(res?.status === 200, `${label}: ${res?.status ?? err?.message} in ${ms} ms`)) {
    const parsed = parseJson(label, body);
    if (parsed) {
      for (const k of ["issuer", "authorization_endpoint", "token_endpoint"]) {
        check(typeof parsed[k] === "string", `${label}: ${k} present`);
      }
      check((parsed.code_challenge_methods_supported ?? []).includes("S256"), `${label}: S256 PKCE advertised`);
    }
  }
}
{
  const label = "MCP server card";
  const { res, body, ms, err } = await get(`${MCP}/mcp/server-card`, "application/json", label);
  if (check(res?.status === 200, `${label}: ${res?.status ?? err?.message} in ${ms} ms`)) {
    const card = parseJson(label, body);
    if (card) check(typeof card.name === "string" || (!!card.serverInfo && typeof card.serverInfo === "object"), `${label}: valid card body`);
  }
}

if (failures.length) {
  console.log(`\n${failures.length} check(s) failed:\n- ${failures.join("\n- ")}`);
  process.exit(1);
}
console.log("\nProduction looks healthy.");
