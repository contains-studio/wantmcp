import { ApiError, apiOptional } from "./api.server";
import { getSessionToken } from "./session.server";
import type { PendingInvite } from "./types";

/**
 * A signed-in person's pending invitation to a list (GET /me/invites, matched on their verified email), or null. Asked
 * only when the list itself answered "not found", and only with a session: signed out, nothing changes.
 */
export async function invitationFor(
  request: Request,
  listId: string,
): Promise<PendingInvite | null> {
  if (!getSessionToken(request)) return null;
  const invites = await apiOptional<PendingInvite[]>(
    request,
    "/me/invites",
  ).catch(() => null);
  return invites?.find((i) => i.list.id === listId) ?? null;
}

/** The API's answer for a list this caller can't see. */
export const listNotFound = (err: unknown) =>
  err instanceof ApiError && (err.status === 404 || err.status === 403);
