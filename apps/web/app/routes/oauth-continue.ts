/**
 * GET /oauth/continue (server SPEC 37): the OAuth sign-in pages send a browser here when it isn't signed in there. If it
 * is signed in here, the API makes a one-time pass for the state the sign-in pages keep in that browser, and the browser
 * goes back with it, straight on to the consent page. Otherwise it goes back without one, to sign in with an emailed code.
 */
import { requireStandaloneHandoff } from "~/lib/workspace.server";
import { redirect } from "react-router";
import type { Route } from "./+types/oauth-continue";
import { api } from "~/lib/api.server";
import { mcpUrl } from "~/lib/config.server";
import { getSessionToken } from "~/lib/session.server";

const STATE = /^[A-Za-z0-9_-]{16,128}$/;

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  requireStandaloneHandoff(url);
  const state = url.searchParams.get("state") ?? "";
  const raw = url.searchParams.get("next") ?? "";
  // Only ever back into the sign-in pages' own /authorize: never anywhere else.
  const next = raw.startsWith("/authorize?") && !raw.includes("\\") ? raw : "/authorize";
  const back = new URL("/oauth/handoff", new URL(mcpUrl()).origin);
  back.searchParams.set("next", next);
  if (STATE.test(state) && getSessionToken(request)) {
    const pass = await api<{ code: string }>(request, "/auth/handoff", { method: "POST", body: { state } }).catch(() => null);
    if (pass?.code) back.searchParams.set("code", pass.code);
  }
  return redirect(back.toString(), { headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}
