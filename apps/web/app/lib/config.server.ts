import { guideMeasurementId } from "./guide-frame";
import { env } from "cloudflare:workers";

const DEFAULT_API = "https://api.sharelist.app/v1";

/** Base URL of the REST API, or the literal `mock` to use the in-process mock API. */
export function apiBaseUrl(): string {
  return ((env as unknown as Record<string, string | undefined>).API_BASE_URL || DEFAULT_API).replace(/\/$/, "");
}

/** Public origin of this site, used for canonical URLs, Open Graph and the sitemap. */
export function siteOrigin(request?: Request): string {
  const configured = (env as unknown as Record<string, string | undefined>).SITE_ORIGIN;
  if (configured) return configured.replace(/\/$/, "");
  return request ? new URL(request.url).origin : "https://sharelist.app";
}

/**
 * Server SPEC 37.2: "on" lets the sign-in page ask the OAuth pages whether this browser is signed in there (through an
 * app or the Chrome extension) before asking for an email. Never against the mock API: the OAuth pages it would ask are
 * the real ones, so local development and the test suites keep the plain sign-in page.
 */
export function signinHandoffOn(): boolean {
  return (env as unknown as Record<string, string | undefined>).SIGNIN_HANDOFF === "on" && apiBaseUrl() !== "mock";
}

/**
 * Account themes made by agents, their sharing, and public profiles. Off unless the Worker variable ACCOUNT_THEMES is
 * "on": every page is then exactly as it was without them, and their routes are 404s. Against the mock API a request
 * may switch them on for itself with `x-sharelist-themes: on` (tests).
 */
export function themesOn(request: Request): boolean {
  if ((env as unknown as Record<string, string | undefined>).ACCOUNT_THEMES === "on") return true;
  return apiBaseUrl() === "mock" && request.headers.get("x-sharelist-themes") === "on";
}

/**
 * The iOS app that opens this site's theme links, as Apple names it: "<team id>.<bundle id>", more than one separated by
 * commas. Unset: no association is served.
 */
export function iosAppIds(): string[] {
  const v = (env as unknown as Record<string, string | undefined>).IOS_APP_IDS ?? "";
  return v.split(",").map((s) => s.trim()).filter((s) => /^[A-Z0-9]{10}\.[A-Za-z0-9.-]{1,155}$/.test(s));
}

/** The MCP endpoint agents connect to. */
export function mcpUrl(): string {
  return (env as unknown as Record<string, string | undefined>).MCP_URL || "https://mcp.sharelist.app/mcp";
}

/** Shared secret that lets the API trust our x-forwarded-for. Set with `wrangler secret put WEB_PROXY_SECRET`. */
export function proxySecret(): string | null {
  return (env as unknown as Record<string, string | undefined>).WEB_PROXY_SECRET || null;
}

/** Public source repository, shown in the footer. Unset (the default) hides the link. */
export function sourceUrl(): string | null {
  const v = (env as unknown as Record<string, string | undefined>).SOURCE_URL;
  return v && /^https:\/\//.test(v) ? v : null;
}

/** Cloudflare Web Analytics (cookieless). Unset by default: the app adds no beacon (Cloudflare may inject one; the CSP allows it). */
export function webAnalyticsToken(): string | null {
  const v = (env as unknown as Record<string, string | undefined>).CF_WEB_ANALYTICS_TOKEN;
  return v && /^[A-Za-z0-9]{16,64}$/.test(v) ? v : null;
}

export function guideTagFor(request: Request): string | null {
  const mock = apiBaseUrl() === "mock";
  // The browser suite can exercise this on a local mock. Production never takes an ID from a request.
  const id = mock && request.headers.get("x-sharelist-check") === "1" && request.headers.get("x-guide-fixture") === "1"
    ? "G-TEST123ABC" : env.GA4_MEASUREMENT_ID;
  return guideMeasurementId(id, new URL(request.url), mock);
}
