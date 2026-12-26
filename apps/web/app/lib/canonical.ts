/** Hosts served over plain HTTP in development only. */
const LOCAL = new Set(["localhost", "127.0.0.1", "[::1]"]);

// Browsers may still have a permanent redirect from sharelist.app to wantmcp.com for this exact URL.
// Give a returning visitor a fresh cache key, then restore the original address without another request.
const MOVE = "_sl_move=1";

function hasMoveMarker(url: URL): boolean {
  return url.search === "?" + MOVE || url.search.endsWith("&" + MOVE);
}

export function isOldSite(url: URL): boolean {
  return url.hostname === "wantmcp.com" || url.hostname === "www.wantmcp.com";
}

export function isPageNavigation(request: Request): boolean {
  if (request.method !== "GET") return false;
  const mode = request.headers.get("sec-fetch-mode");
  return mode ? mode === "navigate" : !!request.headers.get("accept")?.includes("text/html");
}

/** Only remove our final query field. Keep encoded values, repeated keys and the original fragment intact. */
export function cleanMoveUrl(url: URL): string | null {
  if (url.origin !== "https://sharelist.app" || !hasMoveMarker(url)) return null;
  const clean = new URL(url);
  clean.search = url.search.slice(0, -MOVE.length - 1);
  return clean.href;
}

/**
 * The one canonical address for a request, or null when it is already canonical: always HTTPS, never `www.`.
 * http://www.sharelist.app/x and http://sharelist.app/x both go to https://sharelist.app/x, keeping path and query.
 * Local development keeps plain HTTP.
 */
export function canonicalRedirect(requestUrl: string, pageNavigation = false): string | null {
  const url = new URL(requestUrl);
  let changed = false;
  if (url.hostname.startsWith("www.")) {
    url.hostname = url.hostname.slice(4);
    changed = true;
  }
  if (url.hostname === "wantmcp.com") {
    url.hostname = "sharelist.app";
    url.port = "";
    if (pageNavigation && !hasMoveMarker(url)) url.search += (url.search ? "&" : "?") + MOVE;
    changed = true;
  }
  if (url.pathname === "/for/the-want-mcp-vs-todoist") {
    url.pathname = "/compare/todoist";
    changed = true;
  }
  if (url.pathname === "/skills/list-want-mcp.zip") {
    url.pathname = "/skills/sharelist.zip";
    changed = true;
  }
  if (url.pathname === "/reference/wantmcp-routines.md") {
    url.pathname = "/reference/sharelist-routines.md";
    changed = true;
  }
  if (url.protocol === "http:" && !LOCAL.has(url.hostname)) {
    url.protocol = "https:";
    url.port = "";
    changed = true;
  }
  return changed ? url.toString() : null;
}
