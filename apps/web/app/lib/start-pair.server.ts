import { data, redirect } from "react-router";
import { api, rethrowStarterRedirect } from "./api.server";
import { pairFromSlug, pairOptions } from "./pair-pages.server";
import { cleanRef } from "./ref";
import { assertSameOrigin, getSessionToken } from "./session.server";
import { pairPath } from "./share-paths";
import { SHARE_APPS } from "./sharing-apps.server";
import type { ListSummary } from "./types";

export interface PairStartError {
  mode: "mine" | "friends";
  message: string;
}

/** Only create a blank, private list. Invitations and app permissions are separate actions. */
export async function startPairList(request: Request, slug?: string) {
  assertSameOrigin(request);
  const pair = pairFromSlug(slug);
  if (!pair || slug !== pair.slug) throw new Response("Not found", { status: 404 });
  const options = pairOptions(pair, slug, new URL(request.url).searchParams);
  if (options.mode === "guest") return redirect("/app");
  const form = await request.formData();
  const mode = form.get("mode");
  if (mode !== "mine" && mode !== "friends") throw new Response("Choose how to share", { status: 400 });
  const next = pairPath(pair, options.swapped, mode, options.cli);
  if (!getSessionToken(request)) return redirect(`/login?next=${encodeURIComponent(next)}`);

  try {
    const title = pair.same ? SHARE_APPS[pair.a].name + " tasks" : pair.name;
    const list = await api<ListSummary>(request, "/lists", {
      method: "POST", body: { title, format: "tasks", visibility: "private" },
      ref: cleanRef(form.get("ref")),
    });
    return redirect("/l/" + encodeURIComponent(list.id) + "?new=1", 303);
  } catch (error) {
    rethrowStarterRedirect(error, request, next);
    return data<PairStartError>({ mode, message: "We couldn’t create your list. Please try again." }, {
      status: 502, headers: { "Cache-Control": "private, no-store" },
    });
  }
}
