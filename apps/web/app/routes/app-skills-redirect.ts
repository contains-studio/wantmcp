import { redirect } from "react-router";
import type { Route } from "./+types/app-skills-redirect";
import { getUser } from "~/lib/auth.server";
import { clearSessionCookie, getSessionToken } from "~/lib/session.server";

/**
 * Compatibility redirect from /app/skills to /app/preferences.
 * Rebuilds the query string cleanly onto the fixed path so open redirects are impossible.
 */
export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const search = new URLSearchParams(url.searchParams).toString();
  const target = search ? `/app/preferences?${search}` : "/app/preferences";
  const user = await getUser(request);
  if (!user) {
    const headers: Record<string, string> = { "Cache-Control": "private, no-store" };
    if (getSessionToken(request)) headers["set-cookie"] = clearSessionCookie(request);
    return redirect(`/login?next=${encodeURIComponent(target)}`, { status: 302, headers });
  }
  return redirect(target, { status: 302, headers: { "Cache-Control": "private, no-store" } });
}
