import type { Route } from "./+types/file";
import { apiFile } from "~/lib/api.server";
import { fileFailure, filePage } from "~/lib/file-page.server";

/** The API's headers a download keeps. Nothing else of its answer reaches the browser. */
const KEEP = ["content-type", "content-length", "content-disposition"];

/**
 * A file on an entry, for whoever can see its list (the API decides, with the person's own session; it answers "not
 * found" to everyone else). Always saved, never shown as a page of this site: people and agents outside the list's
 * owner can add files.
 */
export async function loader({ request, params }: Route.LoaderArgs) {
  let res: Response;
  try {
    res = await apiFile(request, `/attachments/${encodeURIComponent(params.fileId)}`);
  } catch (err) {
    const { error, status } = fileFailure(err);
    return filePage(params.id, status === 404 ? "This file isn't here, or you can't open it." : error, status);
  }
  const headers = new Headers({
    "content-disposition": "attachment",
    "x-content-type-options": "nosniff",
    "content-security-policy": "default-src 'none'; sandbox",
    "cache-control": "private, no-store",
    "x-robots-tag": "noindex",
  });
  for (const name of KEEP) {
    const value = res.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(res.body, { headers });
}
