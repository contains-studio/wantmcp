/**
 * POST /theme/change: use a shared theme, undo the last change, or go back to the standard look, from any page. Plain
 * forms, so all three work without JavaScript; the answer is a redirect back to the page. A GET changes nothing.
 */
import { data, Link, redirect } from "react-router";
import { useEffect } from "react";
import type { Route } from "./+types/theme-change";
import { StickerHeading } from "~/components/Sticker";
import { api, ApiError } from "~/lib/api.server";
import { getUser } from "~/lib/auth.server";
import { assertSameOrigin, clearGuestThemeCookie, guestThemeCookie, safeNext } from "~/lib/session.server";
import { backToStandard, guestThemeOver, installTheme, requireThemes, themeFormError, undoTheme } from "~/lib/themes.server";
import { isFull } from "~/lib/theme-errors";
import { isThemeId } from "~/themes/theme-doc";

const MADE_PRIVATE = "Undone, and no longer shared";
const headingOf = (answer: unknown) => (typeof answer !== "object" || answer === null ? "Nothing here" : "madePrivate" in answer ? MADE_PRIVATE : "Nothing changed");

// The title is in the page below: it says what happened, which only the action knows.
export function meta() {
  return [{ name: "robots", content: "noindex" }];
}

export async function action({ request }: Route.ActionArgs) {
  assertSameOrigin(request);
  requireThemes(request);
  const form = await request.formData();
  const intent = form.get("intent");
  const back = safeNext(String(form.get("back") ?? ""), "/");
  const headers = new Headers({ "Cache-Control": "private, no-store" });
  const user = await getUser(request);
  let madePrivate: string | null = null;
  try {
    if (intent === "use") {
      const id = String(form.get("id") ?? "");
      if (user) {
        await installTheme(request, id);
      } else {
        if (!isThemeId(id)) throw new ApiError(404, "not_found", "Theme not found");
        await api(request, `/themes/${id}`, { anonymous: true });
        headers.append("set-cookie", guestThemeCookie(request, id));
      }
    } else if (intent === "undo" && user) {
      madePrivate = await undoTheme(request);
    } else if (intent === "reset") {
      if (user) await backToStandard(request);
      else headers.append("set-cookie", clearGuestThemeCookie(request));
    } else {
      return data({ error: "Choose a theme first.", back }, 400);
    }
  } catch (err) {
    return data({ error: themeFormError(err, String(intent)).error, full: err instanceof ApiError && isFull(err), back }, err instanceof ApiError && [404, 409, 429, 503].includes(err.status) ? err.status : 400);
  }
  const over = user && guestThemeOver(request).headers;
  if (over) headers.append("Set-Cookie", over["Set-Cookie"]);
  // The page it was pressed on may be the shared one, which is gone now: say so here instead of going back to it.
  if (madePrivate) return data({ madePrivate, back: "/app/customize#your-themes" }, { status: 200, headers });
  return redirect(back, { status: 303, headers });
}

/**
 * Opened rather than posted to, there is nothing here. Said by status, not by throwing: this also runs right after the
 * action, and an error thrown then would replace what the action has to say.
 */
export function loader({ request }: Route.LoaderArgs) {
  requireThemes(request);
  return data(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
}

export default function ThemeChange({ actionData }: Route.ComponentProps) {
  const madePrivate = actionData && "madePrivate" in actionData ? actionData.madePrivate : null;
  const full = !!actionData && "full" in actionData && actionData.full === true;
  // The page the button was on is gone: the answer is where the keyboard and a screen reader go on from.
  useEffect(() => {
    if (actionData) document.getElementById("answer-h")?.focus();
  }, [actionData]);
  return (
    <div className="wrap grid justify-items-start gap-4 py-16">
      <title>{`${headingOf(actionData)} · The Want MCP`}</title>
      <StickerHeading sticker="layouts-themes" className="serif text-[2.25rem] leading-tight" id="answer-h" tabIndex={-1}>
        {headingOf(actionData)}
      </StickerHeading>
      <p role="alert" className="max-w-[60ch] break-words text-ink-2">
        {madePrivate ? `As it was before, ${madePrivate} can't be shared, so only you can see it now. Change it and you can share it again.` : actionData && "error" in actionData ? actionData.error : "This page doesn't exist."}
      </p>
      <div className="flex flex-wrap gap-2">
        {full && (
          <Link to="/app/customize#your-themes" className="btn btn-want">
            Your themes
          </Link>
        )}
        <Link to={actionData?.back ?? "/"} className="btn">
          {madePrivate ? "Your themes" : actionData ? "Go back" : "Go to the start page"}
        </Link>
      </div>
    </div>
  );
}
