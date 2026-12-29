import { redirect } from "react-router";
import { apiBaseUrl, proxySecret } from "./config.server";
import { clearSessionCookie, getSessionToken } from "./session.server";
import type { ApiError as ApiErrorBody, ErrorCode } from "./types";
import { apiPathPattern, errorLine } from "./telemetry";
import { currentTrace } from "./trace.server";

function buildId(): string {
  return typeof __BUILD_ID__ === "string" ? __BUILD_ID__ : "dev";
}

export class ApiError extends Error {
  status: number;
  /** An ErrorCode, or a newer code such as `email_unavailable`, or `network` / `internal`. */
  code: ErrorCode | "network" | "internal" | (string & {});
  details?: unknown;
  constructor(status: number, code: ApiError["code"], message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type Query = Record<string, string | number | boolean | null | undefined>;

interface ApiInit {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Query;
  /** Override the token (used right after sign-in, before the cookie exists). */
  token?: string | null;
  /** Send no credential even if signed in. */
  anonymous?: boolean;
  /** Read response headers (e.g. local-dev-only headers). */
  onHeaders?: (headers: Headers) => void;
  /** A source tag (`?ref=`), sent as X-Want-Ref; the API trusts it only beside the proxy secret. */
  ref?: string | null;
}

let mockModule: Promise<typeof import("../../mock/api")> | null = null;

/** One request to the API (or the in-process mock), as is. */
export async function send(req: Request): Promise<Response> {
  const base = apiBaseUrl();
  if (base === "mock") {
    mockModule ??= import("../../mock/api");
    const run = async (r: Request) => (await mockModule!).handleMockRequest(r);
    const hook = currentTrace()?.mockSend;
    return hook ? hook(req, run) : run(req);
  }
  return fetch(req);
}

/** Who is asking, as every call to the API says it: their session as a bearer token, and their address. */
function callerHeaders(request: Request, token: string | null, ref?: string | null): Headers {
  const headers = new Headers();
  // Tests only: the mock's launch switches (mock/routines.ts, mock/api.ts). Never sent to the real API.
  if (apiBaseUrl() === "mock" && request.headers.get("x-sharelist-routines")) headers.set("x-sharelist-routines", request.headers.get("x-sharelist-routines")!);
  if (apiBaseUrl() === "mock" && request.headers.get("x-wantmcp-fields")) headers.set("x-wantmcp-fields", request.headers.get("x-wantmcp-fields")!);
  if (token) headers.set("authorization", `Bearer ${token}`);
  const traceparent = currentTrace()?.traceparent;
  if (traceparent) headers.set("traceparent", traceparent);
  // The API trusts the forwarded client address (for rate limits) only alongside the
  // proxy secret, which is a Worker secret and never reaches the browser.
  const ip = request.headers.get("cf-connecting-ip");
  const secret = proxySecret();
  if (ip && secret) {
    headers.set("x-forwarded-for", ip);
    headers.set("x-wantmcp-proxy-secret", secret);
    if (ref && /^[a-z0-9-]{1,24}$/.test(ref)) headers.set("x-want-ref", ref);
  }
  return headers;
}

/**
 * A call whose body is a file, in or out: the bytes stream through this Worker and are never held in it. Returns the
 * API's response as it is, except that a failure throws ApiError. A download with a stale session is tried again
 * signed out, as `api` does, so a public list's files still open.
 */
export async function apiFile(request: Request, path: string, upload?: { body: ReadableStream<Uint8Array>; contentType: string }): Promise<Response> {
  const base = apiBaseUrl();
  const url = new URL((base === "mock" ? "http://mock/v1" : base) + path);
  const method = upload ? "POST" : "GET";
  const call = async (token: string | null) => {
    const headers = callerHeaders(request, token);
    if (upload) headers.set("content-type", upload.contentType);
    const init: RequestInit & { duplex?: "half" } = upload ? { method: "POST", body: upload.body, duplex: "half" } : {};
    const trace = currentTrace();
    const startMs = trace ? performance.now() - trace.startedAt : 0;
    try {
      const response = await send(new Request(url, { ...init, headers }));
      trace?.apiCalls.push({
        path: apiPathPattern(url.pathname),
        method,
        startMs,
        endMs: performance.now() - trace.startedAt,
        status: response.status,
      });
      return response;
    } catch (err) {
      trace?.apiCalls.push({
        path: apiPathPattern(url.pathname),
        method,
        startMs,
        endMs: performance.now() - trace.startedAt,
        status: 503,
      });
      throw err;
    }
  };
  const token = getSessionToken(request);
  let res: Response;
  try {
    res = await call(token);
    if (res.status === 401 && token && !upload) res = await call(null);
  } catch {
    throw new ApiError(503, "network", "We couldn't reach ShareList API. Try again in a moment.");
  }
  if (res.ok) return res;
  const err = ((await res.json().catch(() => null)) as ApiErrorBody | null)?.error;
  throw new ApiError(res.status, (err?.code as string | undefined) ?? "internal", err?.message ?? `API error ${res.status}`, err?.details);
}

/**
 * Call the REST API from a loader or action. The caller's session cookie is forwarded
 * as a bearer token. Throws ApiError on non-2xx responses.
 */
export async function api<T>(request: Request, path: string, init: ApiInit = {}): Promise<T> {
  const base = apiBaseUrl();
  const url = new URL((base === "mock" ? "http://mock/v1" : base) + path);
  for (const [k, v] of Object.entries(init.query ?? {})) {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  }
  const token = init.anonymous ? null : init.token !== undefined ? init.token : getSessionToken(request);
  const headers = callerHeaders(request, token, init.ref);
  headers.set("accept", "application/json");
  if (init.body !== undefined) headers.set("content-type", "application/json");

  const method = init.method ?? "GET";
  const trace = currentTrace();
  const startMs = trace ? performance.now() - trace.startedAt : 0;
  let res: Response;
  try {
    res = await send(
      new Request(url, {
        method,
        headers,
        body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      }),
    );
  } catch {
    trace?.apiCalls.push({
      path: apiPathPattern(url.pathname),
      method,
      startMs,
      endMs: performance.now() - trace.startedAt,
      status: 503,
    });
    console.error(errorLine({ kind: "upstream_error", ref: trace?.ref ?? "", route: url.pathname, status: 503, build: buildId(), code: "network" }));
    throw new ApiError(503, "network", "We couldn't reach ShareList API. Try again in a moment.");
  }
  trace?.apiCalls.push({
    path: apiPathPattern(url.pathname),
    method,
    startMs,
    endMs: performance.now() - trace.startedAt,
    status: res.status,
  });
  if (trace && method !== "GET" && (path === "/me" || path === "/auth/logout" || path === "/auth/verify")) {
    trace.mePromise = undefined;
    trace.meToken = undefined;
  }
  // A stale session cookie (expired, signed out elsewhere, account deleted) must not break
  // public pages: retry reads anonymously. The root loader clears the dead cookie.
  const cookieToken = !init.anonymous && init.token === undefined && token;
  if (res.status === 401 && cookieToken && method === "GET") {
    return api<T>(request, path, { ...init, anonymous: true });
  }
  // The session ended mid-action (bug audit, 27 Nov 2026): sign in again and come back to the page the person was on,
  // not /app. For an action that's the page that posted (same site only), else the action's own address.
  if (res.status === 401 && cookieToken) throw redirect(`/login?next=${encodeURIComponent(backTo(request))}`);
  init.onHeaders?.(res.headers);
  if (!res.ok && res.status !== 401) {
    // One line per upstream failure, with the API's own request id so the two logs can be joined.
    const upstream = res.headers.get("x-request-id");
    if (trace && upstream) trace.upstreamRequestId = upstream;
    if (res.status >= 500 || res.status === 429) {
      console.error(
        errorLine({ kind: "upstream_error", ref: trace?.ref ?? "", route: url.pathname, status: res.status, build: buildId(), upstream_request_id: upstream }),
      );
    }
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // fall through
  }
  if (!res.ok) {
    const err = (data as ApiErrorBody | null)?.error;
    throw new ApiError(res.status, (err?.code as string | undefined) ?? "internal", err?.message ?? `API error ${res.status}`, err?.details);
  }
  return data as T;
}

/**
 * Call an endpoint that an older API server may not have yet. Returns `null` on 404
 * (or 405/501) so the caller can fall back; other errors still throw.
 */
export async function apiOptional<T>(request: Request, path: string, init: ApiInit = {}): Promise<T | null> {
  try {
    return await api<T>(request, path, init);
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 405 || err.status === 501)) return null;
    throw err;
  }
}

/** A starter can need sign-in before its first write or after a private list already exists.
 * Resume at the selected example or the partial list, without replaying the POST. */
export function rethrowStarterRedirect(error: unknown, request: Request, next: string) {
  if (!(error instanceof Response)) return;
  if (error.headers.get("Location")?.startsWith("/login?")) {
    throw redirect(`/login?next=${encodeURIComponent(next)}`, {
      status: 303,
      headers: { "Set-Cookie": clearSessionCookie(request), "Cache-Control": "private, no-store" },
    });
  }
  throw error;
}

/** Turn an ApiError into something a form can show; rethrow anything else. */
export function formError(err: unknown): { error: string; code?: string; details?: unknown } {
  if (err instanceof ApiError) {
    if (err.status === 401) throw redirect("/login");
    return { error: friendlyError(err), code: err.code, details: err.details };
  }
  // fetch itself failed (offline, DNS, a dropped connection): say so instead of an error page.
  if (err instanceof TypeError) return { error: NETWORK_MESSAGE, code: "network" };
  throw err;
}

export { friendlyError } from "./errors";
import { friendlyError, NETWORK_MESSAGE } from "./errors";

/** Map API 404/403 to a Response the route ErrorBoundary understands. */
export function toRouteError(err: unknown): never {
  if (err instanceof ApiError) {
    if (err.status === 404 || err.status === 403) throw new Response("Not found", { status: 404 });
    throw new Response(err.message, { status: err.status >= 500 ? 503 : err.status });
  }
  throw err;
}

/** Where to come back to after signing in again: the referring page for a post from this site, else this address. */
function backTo(request: Request): string {
  const here = new URL(request.url);
  const ref = request.headers.get("referer");
  if (request.method !== "GET" && ref) {
    try {
      const r = new URL(ref);
      if (r.origin === here.origin) return r.pathname + r.search;
    } catch {
      // not a URL: fall through
    }
  }
  here.searchParams.delete("index");
  return here.pathname.replace(/\.data$/, "") + here.search;
}
