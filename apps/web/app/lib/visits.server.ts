import { apiBaseUrl, proxySecret } from "./config.server";
import { send } from "./api.server";
import { refHost, skipVisit, visitPath, visitTag } from "./visits";

const SESSION_COOKIE = /(?:^|;\s*)wm_session=/;
const TEXT_PAGES = new Set(["/llms.txt", "/agents.txt", "/skill.md", "/developers.md"]);

/** The visit to record for this request and response, or null when it isn't a page view we count. */
export function visitFor(request: Request, url: URL, res: Response): Record<string, unknown> | null {
  if (request.method !== "GET" || res.status !== 200) return null;
  const path = visitPath(url.pathname);
  if (!path) return null;
  const type = res.headers.get("content-type") ?? "";
  if (!(type.startsWith("text/html") || (TEXT_PAGES.has(path) && (type.startsWith("text/plain") || type.startsWith("text/markdown"))))) return null;
  if (skipVisit(request.headers)) return null;
  const ref = refHost(request.headers.get("referer"), url.hostname);
  const tag = visitTag(url);
  return {
    path,
    ref_host: ref,
    ...(tag ? { tag } : {}),
    signed_in: SESSION_COOKIE.test(request.headers.get("cookie") ?? ""),
  };
}

/**
 * SPEC 23: send the page view after the response has gone (the caller hands this to ctx.waitUntil). It never throws
 * and never delays the page. Without the proxy secret (and not on the mock) nothing is sent.
 * `themes`: whether the page was drawn with account themes on. Only the mock is told; the real API has its own switch.
 */
export async function recordVisit(visit: Record<string, unknown>, themes = false): Promise<void> {
  const base = apiBaseUrl();
  const secret = proxySecret();
  if (base !== "mock" && !secret) return;
  try {
    await send(
      new Request(`${base === "mock" ? "http://mock/v1" : base}/internal/visit`, {
        method: "POST",
        headers: { "content-type": "application/json", ...(secret ? { "x-wantmcp-proxy-secret": secret } : {}), ...(base === "mock" && themes ? { "x-sharelist-themes": "on" } : {}) },
        body: JSON.stringify(visit),
      }),
    );
  } catch {
    // Counting is best effort.
  }
}
