/** The Needs you badge (SPEC 32.3): GET /v1/me/needs-you/count, for the tab on pages that don't load the queue. */
import type { Route } from "./+types/app-needs-you-count";
import { apiOptional } from "~/lib/api.server";
import { getSessionToken } from "~/lib/session.server";
import type { NeedsYouCounts } from "~/lib/types";

export async function loader({ request }: Route.LoaderArgs) {
  if (!getSessionToken(request)) return Response.json({ total: 0 });
  const counts = await apiOptional<NeedsYouCounts>(request, "/me/needs-you/count").catch(() => null);
  return Response.json({ total: counts?.total ?? 0 }, { headers: { "cache-control": "private, no-store" } });
}

/** The badge is read once per page: not again after every action on it (a routine's Run now, a tick, a comment). */
export function shouldRevalidate() {
  return false;
}
