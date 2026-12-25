/** Hosts served over plain HTTP in development only. */
const LOCAL = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * The one canonical address for a request, or null when it is already canonical: always HTTPS, never `www.`.
 * http://www.sharelist.app/x and http://sharelist.app/x both go to https://sharelist.app/x, keeping path and query.
 * Local development keeps plain HTTP.
 */
export function canonicalRedirect(requestUrl: string): string | null {
  const url = new URL(requestUrl);
  let changed = false;
  if (url.hostname.startsWith("www.")) {
    url.hostname = url.hostname.slice(4);
    changed = true;
  }
  if (url.hostname === "wantmcp.com") {
    url.hostname = "sharelist.app";
    url.port = "";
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
