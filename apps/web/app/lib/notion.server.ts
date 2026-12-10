import { isPluginWorkspace } from "./workspace.server";
import { redirect } from "react-router";
import { api, apiOptional, formError } from "~/lib/api.server";
import type {
  NotionConnection,
  NotionConnectionStatus,
  NotionExportInput,
  NotionExportResult,
  NotionImportInput,
  NotionImportResult,
  NotionSourcePreview,
  NotionSourceSummary,
  NotionTargetKind,
} from "~/lib/types";

export const NOTION_ACCOUNT_INTENTS = new Set([
  "notion-token-save",
  "notion-check",
  "notion-disconnect",
  "notion-oauth-start",
]);

export interface NotionAccountActionResult {
  ok?: boolean;
  intent: string;
  error?: string;
  code?: string;
  message?: string;
}

/** Current Notion connection state; returns null on an older server where the route is 404. */
export function getNotionStatus(request: Request): Promise<NotionConnectionStatus | null> {
  return apiOptional<NotionConnectionStatus>(request, "/me/integrations/notion");
}

/** Accessible Notion databases/data sources and pages for the signed-in person. */
export async function listNotionSources(
  request: Request,
  opts: { q?: string; kind?: NotionTargetKind } = {},
): Promise<NotionSourceSummary[]> {
  const query: Record<string, string | undefined> = {};
  if (opts.q?.trim()) query.q = opts.q.trim();
  if (opts.kind) query.kind = opts.kind;
  const res = await api<{ data: NotionSourceSummary[] }>(request, "/me/integrations/notion/sources", { query });
  return res.data;
}

/** Same as `listNotionSources`, degrading to [] when Notion is disconnected, 404, or unavailable. */
export async function listNotionSourcesOptional(
  request: Request,
  opts: { q?: string; kind?: NotionTargetKind } = {},
): Promise<NotionSourceSummary[]> {
  try {
    const query: Record<string, string | undefined> = {};
    if (opts.q?.trim()) query.q = opts.q.trim();
    if (opts.kind) query.kind = opts.kind;
    const res = await apiOptional<{ data: NotionSourceSummary[] }>(request, "/me/integrations/notion/sources", { query });
    return res?.data ?? [];
  } catch {
    return [];
  }
}

export function previewNotionSource(
  request: Request,
  kind: NotionTargetKind,
  id: string,
): Promise<NotionSourcePreview> {
  return api<NotionSourcePreview>(
    request,
    `/me/integrations/notion/sources/${encodeURIComponent(kind)}/${encodeURIComponent(id)}/preview`,
  );
}

export function connectNotionToken(
  request: Request,
  token: string,
  onHeaders?: (headers: Headers) => void,
): Promise<NotionConnection> {
  return api<NotionConnection>(request, "/me/integrations/notion/token", {
    method: "PUT",
    body: { token },
    onHeaders,
  });
}

export function checkNotionConnection(
  request: Request,
  onHeaders?: (headers: Headers) => void,
): Promise<NotionConnection> {
  return api<NotionConnection>(request, "/me/integrations/notion/check", {
    method: "POST",
    body: {},
    onHeaders,
  });
}

export function disconnectNotion(
  request: Request,
  onHeaders?: (headers: Headers) => void,
): Promise<{ disconnected: true }> {
  return api<{ disconnected: true }>(request, "/me/integrations/notion", {
    method: "DELETE",
    onHeaders,
  });
}

export function startNotionOAuth(request: Request): Promise<{ authorize_url: string }> {
  return api<{ authorize_url: string }>(request, "/me/integrations/notion/oauth/start");
}

export function exchangeNotionOAuth(
  request: Request,
  code: string,
  state: string,
): Promise<NotionConnection> {
  return api<NotionConnection>(request, "/me/integrations/notion/oauth/exchange", {
    method: "POST",
    body: { code, state },
  });
}

export function importFromNotion(
  request: Request,
  body: NotionImportInput,
  onHeaders?: (headers: Headers) => void,
): Promise<NotionImportResult> {
  return api<NotionImportResult>(request, "/integrations/notion/import", {
    method: "POST",
    body,
    onHeaders,
  });
}

export function exportListToNotion(
  request: Request,
  listId: string,
  body: NotionExportInput,
  onHeaders?: (headers: Headers) => void,
): Promise<NotionExportResult> {
  return api<NotionExportResult>(request, `/lists/${encodeURIComponent(listId)}/notion/export`, {
    method: "POST",
    body,
    onHeaders,
  });
}

/** Shared POST handler for Notion account actions (`account.tsx`). */
export async function notionAccountAction(
  request: Request,
  form: FormData,
): Promise<Response | NotionAccountActionResult> {
  const intent = String(form.get("intent") ?? "");
  try {
    switch (intent) {
      case "notion-token-save": {
        const token = String(form.get("token") ?? "").trim();
        if (!token) return { error: "Paste your Notion integration token.", intent };
        await connectNotionToken(request, token);
        return { ok: true, intent, message: "Notion connected." };
      }
      case "notion-check": {
        const conn = await checkNotionConnection(request);
        return {
          ok: conn.status === "ok",
          intent,
          ...(conn.status === "ok"
            ? { message: "Notion connection looks good." }
            : { error: "Notion stopped accepting this token. Connect a fresh token." }),
        };
      }
      case "notion-disconnect": {
        await disconnectNotion(request);
        return { ok: true, intent, message: "Notion disconnected." };
      }
      case "notion-oauth-start": {
        if (isPluginWorkspace(new URL(request.url))) return { intent, error: "Connect with a Notion internal integration token in this panel." };
        const { authorize_url } = await startNotionOAuth(request);
        if (authorize_url.startsWith("https://") || authorize_url.startsWith("/app/")) {
          return redirect(authorize_url);
        }
        return { error: "Could not start Notion authorization.", intent };
      }
      default:
        return { error: "Unknown Notion action.", intent };
    }
  } catch (err) {
    return { ...formError(err), intent };
  }
}
