import { redirect } from "react-router";
import type { Route } from "./+types/entry-files";
import { apiFile } from "~/lib/api.server";
import { fileFailure, filePage } from "~/lib/file-page.server";
import { FILE_ERRORS, MAX_FILE_BYTES } from "~/lib/files";
import { isDocumentPost } from "~/lib/prg.server";
import { assertSameOrigin } from "~/lib/session.server";

/**
 * Add a file to an entry: a form with a `file`, streamed on to the API with the person's session. The page sends it with
 * its own request, to show progress (components/EntryFiles.tsx); without JavaScript the browser posts the form itself.
 */
export async function action({ request, params }: Route.ActionArgs) {
  assertSameOrigin(request);
  const page = isDocumentPost(request);
  const answer = (error: string, status: number) => (page ? filePage(params.id, error, status) : Response.json({ error }, { status }));
  // Refused before it is read: the file, and a little for the form around it.
  if (Number(request.headers.get("content-length")) > MAX_FILE_BYTES + 64 * 1024) return answer(FILE_ERRORS.size, 413);
  const contentType = request.headers.get("content-type") ?? "";
  if (!request.body || !contentType.startsWith("multipart/form-data")) return answer(FILE_ERRORS.empty, 400);
  try {
    await apiFile(request, `/entries/${encodeURIComponent(params.entryId)}/attachments`, { body: request.body, contentType });
  } catch (err) {
    const { error, status } = fileFailure(err);
    return answer(error, status);
  }
  if (page) throw redirect(`/l/${encodeURIComponent(params.id)}#${encodeURIComponent(params.entryId)}`, 303);
  return Response.json({ ok: true });
}
