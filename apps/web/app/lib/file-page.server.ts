import { ApiError } from "./api.server";
import { fileError } from "./files";

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * A file that couldn't be opened, or a form without JavaScript that couldn't add one: one plain sentence and the way back
 * to the list. These addresses answer with files, not pages, so there is no site page to show it on.
 */
export function filePage(listId: string, message: string, status: number): Response {
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light dark"><title>File · The Want MCP</title><style>body{max-width:34rem;margin:20vh auto 0;padding:0 1.5rem;font:1.0625rem/1.55 -apple-system,system-ui,sans-serif}h1{font-size:1.5rem;line-height:1.25}a{display:inline-block;padding:.65rem 0;color:inherit}</style><h1>${escape(message)}</h1><a href="/l/${encodeURIComponent(listId)}">Back to the list</a></html>`;
  return new Response(html, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'",
      "cache-control": "private, no-store",
      "x-robots-tag": "noindex",
    },
  });
}

/** The sentence and status for a failed call about a file; anything else is a bug and is thrown on. */
export function fileFailure(err: unknown): { error: string; status: number } {
  if (!(err instanceof ApiError)) throw err;
  return { error: fileError(err), status: err.status };
}
