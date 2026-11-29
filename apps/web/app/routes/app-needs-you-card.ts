/**
 * One Needs you card in full (SPEC 32.5): a page carries every media for its first 3 cards only; when a later card
 * comes up, the rest of its pictures and videos are read here. 404 once it no longer needs the person.
 */
import type { Route } from "./+types/app-needs-you-card";
import { api, ApiError } from "~/lib/api.server";
import { requireUser } from "~/lib/auth.server";
import type { NeedsYouCard } from "~/lib/types";

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireUser(request);
  try {
    const card = await api<NeedsYouCard>(request, `/me/needs-you/${encodeURIComponent(params.id)}`);
    return Response.json({ card }, { headers: { "cache-control": "private, no-store" } });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return Response.json({ card: null }, { status: 404 });
    throw err;
  }
}
