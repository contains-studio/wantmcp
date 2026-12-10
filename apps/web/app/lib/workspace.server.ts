/** The plugin renders the web app in a cross-site frame with a separate human sign-in. */
export const WORKSPACE_ORIGIN = "https://workspace.wantmcp.com";

// ChatGPT's generated sandbox uses the first 32 hex digits of SHA-256("https://mcp.wantmcp.com/mcp").
// The domain-derived sandbox remains in use during the host's widget-origin migration.
const ANCESTORS = [
  "'self'",
  "https://chatgpt.com",
  "https://workspace-wantmcp-com.web-sandbox.oaiusercontent.com",
  "https://mcp-endpoint-5d78971a03c5c79bb60b5e5d924dd45e.web-sandbox.oaiusercontent.com",
].join(" ");

export function isPluginWorkspace(url: URL): boolean {
  return url.origin === WORKSPACE_ORIGIN;
}

/** Handoff is only used by the standalone website. Gate in the loader for every matched spelling of its route. */
export function requireStandaloneHandoff(url: URL): void {
  if (isPluginWorkspace(url)) throw new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });
}

/**
 * SameSite=None is needed in the frame, so check Origin for every workspace mutation, and refuse cross-site
 * subresource reads: other frames under the same top-level site share the partitioned cookies, and some loaders write.
 */
export function workspaceRequestAllowed(request: Request, url: URL): boolean {
  if (!isPluginWorkspace(url)) return true;
  if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) return request.headers.get("origin") === WORKSPACE_ORIGIN;
  return request.headers.get("sec-fetch-site") !== "cross-site" || request.headers.get("sec-fetch-mode") === "navigate";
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
