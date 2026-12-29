import { clearSessionCookie, getSessionToken } from "./session.server";
import { redirect } from "react-router";
import { api, ApiError } from "./api.server";
import { currentTrace } from "./trace.server";
import type { UserSelf } from "./types";

/** The signed-in user, or null. A stale cookie counts as signed out. Memoized per request trace and session token. */
export async function getUser(request: Request): Promise<UserSelf | null> {
  const token = getSessionToken(request);
  if (!token) return null;
  const trace = currentTrace();
  if (trace?.mePromise && trace.meToken === token) return trace.mePromise;
  const promise = api<UserSelf>(request, "/me").catch((err) => {
    if (err instanceof ApiError && (err.status === 401 || err.status === 403)) return null;
    throw err;
  });
  if (trace && trace.meToken === undefined) {
    trace.meToken = token;
    trace.mePromise = promise;
  }
  return promise;
}

export async function requireUser(request: Request): Promise<UserSelf> {
  const user = await getUser(request);
  if (!user) {
    const url = new URL(request.url);
    // A session cookie the API no longer knows is cleared on the way (bug audit, 27 Nov 2026).
    const headers = getSessionToken(request) ? { "set-cookie": clearSessionCookie(request) } : undefined;
    throw redirect(`/login?next=${encodeURIComponent(url.pathname + url.search)}`, { headers });
  }
  return user;
}
