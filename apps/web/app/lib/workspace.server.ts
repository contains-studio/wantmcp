/** The plugin renders the web app in a cross-site frame with a separate human sign-in. */
export const WORKSPACE_ORIGIN = "https://workspace.sharelist.app";

// ChatGPT's generated sandbox uses the first 32 hex digits of SHA-256("https://mcp.sharelist.app/mcp").
// The domain-derived sandbox remains in use during the host's widget-origin migration.
const LEGACY_WORKSPACE = "https://workspace.wantmcp.com";
const ANCESTORS = [
  "'self'",
  "https://chatgpt.com",
  "https://sharelist-app.web-sandbox.oaiusercontent.com",
  "https://workspace-sharelist-app.web-sandbox.oaiusercontent.com",
  "https://mcp-endpoint-48dc937359720d1207fe611e373d30e9.web-sandbox.oaiusercontent.com",
  // Cached cards and installations on the original MCP endpoint use these exact sandbox origins.
  "https://wantmcp-com.web-sandbox.oaiusercontent.com",
  "https://workspace-wantmcp-com.web-sandbox.oaiusercontent.com",
  "https://mcp-endpoint-5d78971a03c5c79bb60b5e5d924dd45e.web-sandbox.oaiusercontent.com",
].join(" ");

export function isPluginWorkspace(url: URL): boolean {
  return url.origin === WORKSPACE_ORIGIN || url.origin === LEGACY_WORKSPACE;
}

/** Handoff is only used by the standalone website. Gate in the loader for every matched spelling of its route. */
export function requireStandaloneHandoff(url: URL): void {
  if (isPluginWorkspace(url)) throw new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });
}

/** Workspace reads with cookies can also change state in route loaders. */
export function workspaceRequestAllowed(request: Request, url: URL): boolean {
  if (!isPluginWorkspace(url)) return true;
  if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) {
    return request.headers.get("origin") === url.origin;
  }
  const site = request.headers.get("sec-fetch-site");
  if (!request.headers.has("cookie")) return site !== "cross-site" || request.headers.get("sec-fetch-mode") === "navigate";
  if (site !== null) return site === "same-origin";
  // Older clients can omit Fetch Metadata. Use an exact same-origin referrer in that case.
  const referrer = request.headers.get("referer");
  return referrer !== null && URL.canParse(referrer) && new URL(referrer).origin === url.origin;
}

/**
 * A newly embedded frame has cross-site provenance, even when the person has signed in before.
 * Serve a document that reads no credentials. The browser enforces frame-ancestors before the
 * script can navigate from this origin to the regular login loader.
 */
export function workspaceEntryDocument(): Response {
  const nonce = crypto.randomUUID();
  const headers = new Headers({
    "content-type": "text/html; charset=utf-8",
    "content-security-policy": `default-src 'none'; base-uri 'none'; form-action 'none'; script-src 'nonce-${nonce}'; frame-ancestors ${ANCESTORS}`,
    "cache-control": "private, no-store",
    "referrer-policy": "same-origin",
    "x-content-type-options": "nosniff",
    "x-robots-tag": "noindex",
  });
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><title>ShareList</title>
<p>Open ShareList in your plugin.</p>
<script nonce="${nonce}">
if (window.parent !== window) {
  const login = new URL("/login", location.origin);
  login.searchParams.set("next", new URLSearchParams(location.search).get("next") || "/app");
  location.replace(login.href);
}
</script></html>`, { headers });
}

export function applyWorkspaceHeaders(url: URL, headers: Headers): void {
  if (!isPluginWorkspace(url)) return;
  const csp = (headers.get("Content-Security-Policy") ?? "").split(";").map(s => s.trim())
    .filter(s => s && !/^frame-ancestors(?:\s|$)/i.test(s));
  headers.set("Content-Security-Policy", [...csp, `frame-ancestors ${ANCESTORS}`].join("; "));
  headers.delete("X-Frame-Options");
  headers.set("X-Robots-Tag", "noindex");
  headers.set("Cache-Control", "private, no-store");

  // Partition every application cookie, including temporary sign-in state and expiry on logout.
  // Preserve separate Set-Cookie fields (one response can both issue and clear a cookie).
  const cookies = headers.getSetCookie();
  headers.delete("set-cookie");
  for (const cookie of cookies) {
    const [pair, ...attributes] = cookie.split(";");
    const retained = attributes.map(s => s.trim()).filter(s => !/^(?:SameSite=|Secure$|Partitioned$|Domain=)/i.test(s));
    headers.append("set-cookie", [pair, ...retained, "Secure", "SameSite=None", "Partitioned"].join("; "));
  }
}
