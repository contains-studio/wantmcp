import { StickerHeading } from "~/components/Sticker";
import { data, Form, useNavigation } from "react-router";
import type { Route } from "./+types/unsubscribe";
import { api, apiOptional } from "~/lib/api.server";
import { assertSameOrigin } from "~/lib/session.server";
import type { UnsubscribeState } from "~/lib/types";

/**
 * The link at the bottom of a feature email. No sign-in. Like a claim link, the token is a secret: never indexed,
 * cached, counted or sent as a referrer, and logged only as /unsubscribe/:token.
 */
// same-origin, not no-referrer: no-referrer makes a form post sent before the page is live (a tap before JavaScript
// has loaded, or none) carry `Origin: null`, which React Router refuses. The token never leaves for another site either way.
const PRIVATE_HEADERS = { "Cache-Control": "private, no-store", "Referrer-Policy": "same-origin", "X-Robots-Tag": "noindex" };

export function headers() {
  return PRIVATE_HEADERS;
}

export function meta() {
  return [{ title: "Feature emails · ShareList" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "same-origin" }];
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const state = await apiOptional<UnsubscribeState>(request, `/unsubscribe/${encodeURIComponent(params.token)}`, { anonymous: true }).catch(() => null);
  return data({ state: state ?? { valid: false, unsubscribed: false } }, { headers: PRIVATE_HEADERS });
}

export async function action({ request, params }: Route.ActionArgs) {
  assertSameOrigin(request);
  try {
    await api(request, "/unsubscribe", { method: "POST", anonymous: true, body: { token: params.token } });
    return data({ done: true as const }, { headers: PRIVATE_HEADERS });
  } catch {
    return data({ error: "That didn't work. Try again in a moment." }, { status: 502, headers: PRIVATE_HEADERS });
  }
}

export default function Unsubscribe({ loaderData, actionData }: Route.ComponentProps) {
  const { state } = loaderData;
  const nav = useNavigation();
  const done = (actionData && "done" in actionData) || state.unsubscribed;
  // SPEC 31: a link from an email about the owners of a list.
  const owners = state.kind === "owner_changes";
  return (
    <div className="wrap grid place-items-center py-12">
      <div className="card grid w-full max-w-md justify-items-center gap-3 p-6 text-center sm:p-8">
        {!state.valid && !done ? (
          <>
            <StickerHeading sticker="email-delivery" className="text-[1.6rem] leading-tight font-semibold">This link doesn't work</StickerHeading>
            <p className="text-ink-2">
              To stop feature emails, write to{" "}
              <a href="mailto:hello@sharelist.app" className="link">
                hello@sharelist.app
              </a>{" "}
              from the address that gets them.
            </p>
          </>
        ) : done ? (
          <>
            <StickerHeading sticker="email-delivery" className="text-[1.6rem] leading-tight font-semibold">Done</StickerHeading>
            <p role="status" className="text-ink-2">
              {owners ? "You won't get emails about owners of your lists." : "You won't get feature emails."} You can still sign in as usual.
            </p>
          </>
        ) : (
          <>
            <StickerHeading sticker="email-delivery" className="text-[1.6rem] leading-tight font-semibold">{owners ? "Emails about owners" : "Feature emails"}</StickerHeading>
            <p className="text-ink-2">
              {owners
                ? "Sign-in codes still come by email; this only stops emails when someone becomes an owner of one of your lists or steps down."
                : "Sign-in codes still come by email; this only stops news about new features."}
            </p>
            <Form method="post">
              <button className="btn btn-want" disabled={nav.state !== "idle"}>
                {nav.state !== "idle" ? "Stopping…" : owners ? "Stop these emails" : "Stop feature emails"}
              </button>
            </Form>
            {actionData && "error" in actionData && (
              <p className="form-error" role="alert">
                {actionData.error}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
