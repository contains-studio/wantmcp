import { apiBaseUrl, guideTagFor } from "../app/lib/config.server";
import { GUIDE_FRAME } from "../app/lib/guide-analytics";
import { guideFrame } from "../app/lib/guide-frame";
import { createRequestHandler } from "react-router";
import { applyWorkspaceHeaders, isPluginWorkspace, workspaceEntryDocument, workspaceRequestAllowed } from "../app/lib/workspace.server";
import { canonicalRedirect, cleanMoveUrl, isOldSite, isPageNavigation } from "../app/lib/canonical";
import { appAssociation } from "../app/lib/app-association";
import { iosAppIds, themesOn } from "../app/lib/config.server";
import { errorLine, newRef } from "../app/lib/telemetry";
import { requestTrace } from "../app/lib/trace.server";
import { recordVisit, visitFor } from "../app/lib/visits.server";
import { SOURCE_PREFERENCE } from "../app/lib/visits";
import { sourcePreference } from "../app/lib/source-cookie";

const requestHandler = createRequestHandler(() => import("virtual:react-router/server-build"), import.meta.env.MODE);

const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  "Cross-Origin-Opener-Policy": "same-origin",
};

/** Pages that are always personal: never stored by any cache. */
const ALWAYS_PRIVATE = /^\/(app|login|logout|invite|claim|unsubscribe)(\/|\.data|$)/;
// White space is allowed wherever readCookie (app/lib/session.server.ts) allows it, or a page drawn for one person is shared.
const PERSONAL_COOKIE = /(?:^|;)\s*(?:wm_(?:session|theme|palette)|sl_(?:icon|theme_id))\s*=/;

/**
 * Caching rule for every page response: anything answered to a request that carries a session
 * or appearance cookie, every personal page and every 404 (a private list looks like a 404) is
 * `private, no-store`. Only responses to requests without a session may be public, and those vary
 * on Cookie. Browsers never keep an HTML page (`max-age=0`): a cached page can point at script
 * chunks a later deploy removed.
 */
function applyCachePolicy(request: Request, url: URL, res: Response) {
  const personal =
    PERSONAL_COOKIE.test(request.headers.get("cookie") ?? "") ||
    ALWAYS_PRIVATE.test(url.pathname) ||
    res.status === 404 ||
    (request.method !== "GET" && request.method !== "HEAD");
  if (personal) {
    res.headers.set("cache-control", "private, no-store");
    return;
  }
  const cc = res.headers.get("cache-control");
  if (cc && /\bpublic\b/.test(cc)) {
    const vary = res.headers.get("vary");
    if (!vary || !/\bcookie\b/i.test(vary)) res.headers.set("vary", vary ? `${vary}, Cookie` : "Cookie");
    if ((res.headers.get("content-type") ?? "").startsWith("text/html")) {
      res.headers.set("cache-control", cc.replace(/(^|[\s,])max-age=\d+/, "$1max-age=0"));
    }
  }
}

/** Pages that must never be indexed, whatever the route returns. */
const NOINDEX = /^\/(app|login|logout|invite|claim|unsubscribe|report|theme)(\/|\.data|$)/;

export default {
  async fetch(incoming, env, ctx) {
    // Loaders, canonical links and sign-in return URLs must agree with the address restored before hydration.
    const address = new URL(incoming.url);
    const clean = incoming.method === "GET" && cleanMoveUrl(address);
    const request = clean ? new Request(clean, incoming) : incoming;
    const url = clean ? new URL(clean) : address;
    const oldSite = isOldSite(url);
    const movingPage = oldSite && isPageNavigation(request);
    // One canonical address: always https://sharelist.app, never www. or plain HTTP (local development excepted).
    const canonical = canonicalRedirect(request.url, movingPage);
    if (canonical) {
      // Keep tokens and sign-in state out of caches and referrers. Never turn a one-click unsubscribe POST into a GET.
      const privateRedirect = oldSite || ALWAYS_PRIVATE.test(url.pathname) || url.search || !["GET", "HEAD"].includes(request.method);
      return new Response(null, {
        status: movingPage ? 302 : request.method === "GET" || request.method === "HEAD" ? 301 : 308,
        headers: { location: canonical, "cache-control": privateRedirect ? "private, no-store" : "public, max-age=300", "referrer-policy": "no-referrer" },
      });
    }
    if (request.method === "GET" && isPluginWorkspace(url) && url.pathname === "/plugin/open") return workspaceEntryDocument();
    if (!workspaceRequestAllowed(request, url)) {
      // Previously cached widgets opened /login directly. Send them through the same inert entry.
      if (request.method === "GET" && url.pathname === "/login") {
        return new Response(null, { status: 302, headers: { location: "/plugin/open" + url.search, "cache-control": "no-store" } });
      }
      return new Response("Forbidden", { status: 403, headers: { "cache-control": "no-store" } });
    }
    if (url.pathname === GUIDE_FRAME) return guideFrame(request, guideTagFor(request));
    if (url.pathname === SOURCE_PREFERENCE) {
      return sourcePreference(request, !!guideTagFor(request), apiBaseUrl() === "mock");
    }
    // Share images (rendered lazily so ordinary pages never load the renderer).
    if (url.pathname.startsWith("/og/")) {
      const og = await import("./og");
      if (og.isOgPath(url.pathname, themesOn(request))) return og.handleOg(request, ctx);
    }
    // RFC 9116 security contact.
    if (url.pathname === "/.well-known/security.txt") {
      const body = [
        "Contact: mailto:hello@sharelist.app",
        "Expires: 2027-11-26T00:00:00.000Z",
        "Preferred-Languages: en",
        "Canonical: https://sharelist.app/.well-known/security.txt",
        "",
      ].join("\n");
      return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=86400" } });
    }
    // The iOS app opens this site's theme links. Themes off, or none to answer with: a 404 like any other address.
    const association = themesOn(request) ? appAssociation(url, iosAppIds()) : null;
    if (association) return association;
    // Domain discovery for AI clients lives on the MCP host.
    if (url.pathname === "/.well-known/ai-catalog.json") {
      const mcpOrigin = new URL(env.MCP_URL || "https://mcp.sharelist.app/mcp").origin;
      return Response.redirect(`${mcpOrigin}/.well-known/ai-catalog.json`, 302);
    }
    // Client-side errors report here with their reference; the line is built from an allowlist.
    if (url.pathname === "/telemetry/error" && request.method === "POST") {
      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      if (body) {
        console.log(
          errorLine({
            kind: "client_error",
            ref: String(body.ref ?? ""),
            route: String(body.route ?? ""),
            status: Number(body.status ?? 0),
            build: __BUILD_ID__,
            name: typeof body.name === "string" ? body.name : null,
          }),
        );
      }
      return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
    }
    // Every request gets a short reference; error pages show it and the log line carries it.
    const trace = { ref: newRef(), upstreamRequestId: null as string | null };
    const response = await requestTrace.run(trace, () => requestHandler(request));
    const res = new Response(response.body, response);
    res.headers.set("X-Request-Ref", trace.ref);
    if (res.status >= 500) {
      console.error(
        errorLine({ kind: "server_error", ref: trace.ref, route: url.pathname, status: res.status, build: __BUILD_ID__, upstream_request_id: trace.upstreamRequestId }),
      );
    }
    // Opt-in browser geolocation for "My location" sorting on list pages only; off everywhere else.
    if (/^\/l\//.test(url.pathname) && !res.headers.has("Permissions-Policy")) {
      res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(self), interest-cohort=()");
    }
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) if (!res.headers.has(k)) res.headers.set(k, v);
    if (NOINDEX.test(url.pathname) || res.status === 404) res.headers.set("X-Robots-Tag", "noindex");
    // Lets an open tab notice it is running an older build than the server (app/lib/build.ts).
    res.headers.set("X-Build-Id", __BUILD_ID__);
    applyCachePolicy(request, url, res);
    // Aggregate visits set no cookies. Sign-up attribution is a separate choice in the browser.
    const visit = visitFor(request, url, res);
    if (visit) ctx.waitUntil(recordVisit(visit, themesOn(request)));
    applyWorkspaceHeaders(url, res.headers);
    return res;
  },
} satisfies ExportedHandler<Env>;
