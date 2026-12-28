/**
 * GET /oauth/accept (server SPEC 37.2): back from the OAuth pages with a pass for someone signed in there (through an app
 * or the Chrome extension). With the state this browser kept, it becomes a session here; anything else goes to the sign-in
 * page as before, signed in as nobody.
 */
import { requireStandaloneHandoff } from "~/lib/workspace.server";
import { redirect } from "react-router";
import type { Route } from "./+types/oauth-accept";
import { api } from "~/lib/api.server";
import { acceptState, clearAcceptStateCookie, sessionCookie } from "~/lib/session.server";
import { keepGuestTheme } from "~/lib/themes.server";
import { safeNext } from "~/lib/url";

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  requireStandaloneHandoff(url);
  const next = safeNext(url.searchParams.get("next"));
  const code = url.searchParams.get("code") ?? "";
  const state = acceptState(request);
  const headers = new Headers({ "cache-control": "no-store", "referrer-policy": "no-referrer" });
  headers.append("set-cookie", clearAcceptStateCookie(request));
  const pass =
    code && state
      ? await api<{ session_token: string }>(request, "/auth/handoff/redeem", { method: "POST", anonymous: true, body: { code, state } }).catch(() => null)
      : null;
  if (!pass?.session_token) return redirect(`/login?${new URLSearchParams({ next, wm_mcp: "0" })}`, { headers });
  headers.append("set-cookie", sessionCookie(request, pass.session_token));
  // The same as signing in with a code: the pass works once, and only a post in this browser can have set the cookie.
  await keepGuestTheme(request, pass.session_token, headers);
  return redirect(next, { headers });
}
