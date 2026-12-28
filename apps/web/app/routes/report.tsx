import { StickerHeading } from "~/components/Sticker";
import { data, Link, redirect, useActionData, useLoaderData } from "react-router";
import type { Route } from "./+types/report";
import { api, ApiError } from "~/lib/api.server";
import { themesOn } from "~/lib/config.server";
import { isDocumentPost } from "~/lib/prg.server";
import { assertSameOrigin } from "~/lib/session.server";

export function meta() {
  return [{ title: "Report · ShareList" }, { name: "robots", content: "noindex" }];
}

export async function action({ request }: Route.ActionArgs) {
  assertSameOrigin(request);
  const form = await request.formData();
  const type = String(form.get("target_type") ?? "");
  const id = String(form.get("target_id") ?? "");
  const reason = [String(form.get("reason") ?? ""), String(form.get("details") ?? "").trim()].filter(Boolean).join(": ").slice(0, 1000);
  const kinds = ["list", "item", "entry", "comment", ...(themesOn(request) ? ["theme", "profile"] : [])];
  if (!kinds.includes(type) || !id || !reason) return data({ error: "Pick a reason." }, 400);
  try {
    await api(request, "/reports", { method: "POST", body: { target_type: type, target_id: id, reason } });
  } catch (err) {
    if (err instanceof ApiError) return data({ error: err.message }, err.status);
    throw err;
  }
  if (isDocumentPost(request)) throw redirect("/report?sent=1", 303);
  return { ok: true as const };
}

// Nothing to show at /report itself: 404. Without JavaScript a report that went through is answered with a redirect
// to /report?sent=1 (post/redirect/get: a reload never sends it again), which thanks them; it used to answer the post
// itself, with this loader's 404 as the status even when the report had gone through.
export function loader({ request }: Route.LoaderArgs) {
  if (new URL(request.url).searchParams.get("sent") === "1") return { sent: true as const };
  return new Response("Not found", { status: 404 });
}

/** Shown only when the report form was posted without JavaScript. */
export default function Report() {
  const result = useActionData<typeof action>();
  const sent = useLoaderData<typeof loader>() as { sent?: true } | null;
  return (
    <div className="wrap py-20">
      {(result && "ok" in result) || sent?.sent ? (
        <>
          <StickerHeading sticker="feedback" className="serif text-[2.25rem] leading-tight">Thanks for the report</StickerHeading>
          <p className="mt-3 text-ink-2">
            We'll take a look. You can also email{" "}
            <a href="mailto:hello@sharelist.app" className="link">
              hello@sharelist.app
            </a>
            .
          </p>
        </>
      ) : (
        // Nothing was sent (or the server said no): one message, not "not sent" above "we'll take a look".
        <>
          <StickerHeading sticker="feedback" className="serif text-[2.25rem] leading-tight">Your report didn't go through</StickerHeading>
          <p className="mt-3 text-ink-2">
            {result && "error" in result && result.error !== "Pick a reason." ? `${result.error} ` : ""}Email{" "}
            <a href="mailto:hello@sharelist.app" className="link">
              hello@sharelist.app
            </a>{" "}
            and we'll take a look.
          </p>
        </>
      )}
      <Link to="/" className="btn mt-6">Back home</Link>
    </div>
  );
}
