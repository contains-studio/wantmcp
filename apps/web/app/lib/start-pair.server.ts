import { data, redirect } from "react-router";
import { api, rethrowStarterRedirect } from "./api.server";
import { contentFor, pairFromSlug, pairPath } from "./pair-pages.server";
import { cleanRef } from "./ref";
import { assertSameOrigin, getSessionToken } from "./session.server";
import type { ListSummary } from "./types";

export interface PairStartError {
  mode: "mine" | "friends";
  message: string;
  existing?: string;
}

/** The form identifies an example. Only server-owned titles and two open items become list data.
 * No invitations, credentials, generated results, or list visibility come from the browser. */
export async function startPairExample(request: Request, slug?: string) {
  assertSameOrigin(request);
  const pair = pairFromSlug(slug);
  if (!pair || slug !== pair.slug) throw new Response("Not found", { status: 404 });
  const query = new URL(request.url).searchParams;
  const form = await request.formData();
  const mode = form.get("mode");
  if (mode !== "mine" && mode !== "friends") throw new Response("Pick an example", { status: 400 });
  if (query.get("view") === "friend" && mode === "friends") return redirect("/app");
  const next = pairPath(pair, query.get("swap") === "1") + "#" + mode;
  if (!getSessionToken(request)) return redirect(`/login?next=${encodeURIComponent(next)}`);

  const example = contentFor(pair)[mode];
  let existing: string | undefined;
  try {
    const list = await api<ListSummary>(request, "/lists", {
      method: "POST",
      body: { title: example.title, format: example.format, visibility: "private" },
      ref: cleanRef(form.get("ref")),
    });
    existing = `/l/${encodeURIComponent(list.id)}`;
    for (const [i, text] of example.items.entries()) {
      await api(request, `/lists/${encodeURIComponent(list.id)}/items`, {
        method: "POST", body: { text, details: example.prompts[i] },
      });
    }
    return redirect(existing + "?new=1", 303);
  } catch (error) {
    rethrowStarterRedirect(error, request, existing ?? next);
    const message = existing ? "Your list was created, but an item couldn’t be added. Open the list and add the missing item." :
      "We couldn’t start your list. Please try again.";
    return data<PairStartError>({ mode, message, existing }, { status: 502, headers: { "Cache-Control": "private, no-store" } });
  }
}
