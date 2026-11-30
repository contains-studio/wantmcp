import { api, apiOptional } from "./api.server";
import type { ListSpam, SpamResult } from "./types";

export function markItemSpam(request: Request, itemId: string): Promise<SpamResult> {
  return api<SpamResult>(request, `/items/${encodeURIComponent(itemId)}/spam`, { method: "POST" });
}

export function unmarkItemSpam(request: Request, itemId: string): Promise<SpamResult> {
  return api<SpamResult>(request, `/items/${encodeURIComponent(itemId)}/spam`, { method: "DELETE" });
}

export function markEntrySpam(request: Request, entryId: string): Promise<SpamResult> {
  return api<SpamResult>(request, `/entries/${encodeURIComponent(entryId)}/spam`, { method: "POST" });
}

export function unmarkEntrySpam(request: Request, entryId: string): Promise<SpamResult> {
  return api<SpamResult>(request, `/entries/${encodeURIComponent(entryId)}/spam`, { method: "DELETE" });
}

export function markCommentSpam(request: Request, commentId: string): Promise<SpamResult> {
  return api<SpamResult>(request, `/comments/${encodeURIComponent(commentId)}/spam`, { method: "POST" });
}

export function unmarkCommentSpam(request: Request, commentId: string): Promise<SpamResult> {
  return api<SpamResult>(request, `/comments/${encodeURIComponent(commentId)}/spam`, { method: "DELETE" });
}

/** Owner-only hidden spam listing; returns null on older API builds without the endpoint. */
export function getListSpam(request: Request, listId: string): Promise<ListSpam | null> {
  return apiOptional<ListSpam>(request, `/lists/${encodeURIComponent(listId)}/spam`);
}
