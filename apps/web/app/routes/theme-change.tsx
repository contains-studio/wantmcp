/**
 * POST /theme/change: use a shared theme, undo the last change, or go back to the standard look, from any page. Plain
 * forms, so all three work without JavaScript; the answer is a redirect back to the page. A GET changes nothing.
 */
import { data, Link, redirect } from "react-router";
import type { Route } from "./+types/theme-change";
import { StickerHeading } from "~/components/Sticker";
import { api, ApiError } from "~/lib/api.server";
import { getUser } from "~/lib/auth.server";
import { assertSameOrigin, clearGuestThemeCookie, guestThemeCookie, safeNext } from "~/lib/session.server";
import { backToStandard, guestThemeOver, installTheme, requireThemes, themeFormError, undoThemeSaying } from "~/lib/themes.server";
import { isThemeId } from "~/themes/theme-doc";

export function meta() {
  return [{ title: "Themes · The Want MCP" }, { name: "robots", content: "noindex" }];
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
      madePrivate = await undoThemeSaying(request);
    } else if (intent === "reset") {
      if (user) await backToStandard(request);
      else headers.append("set-cookie", clearGuestThemeCookie(request));
    } else {
      return data({ error: "Choose a theme first.", back }, 400);
    }
  } catch (err) {
    return data({ error: themeFormError(err, String(intent)).error, back }, err instanceof ApiError && [404, 409, 429, 503].includes(err.status) ? err.status : 400);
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
  return (
    <div className="wrap grid justify-items-start gap-4 py-16">
      <StickerHeading sticker="layouts-themes" className="serif text-[2.25rem] leading-tight">
        {madePrivate ? "Undone, and no longer shared" : actionData ? "Nothing changed" : "Nothing here"}
      </StickerHeading>
      <p role="alert" className="max-w-[60ch] break-words text-ink-2">
        {madePrivate ? `${madePrivate} is the same as the theme it came from again, so only you can see it now. Change it and you can share it again.` : actionData && "error" in actionData ? actionData.error : "This page doesn't exist."}
      </p>
      <Link to={actionData?.back ?? "/"} className="btn">
        {madePrivate ? "Your themes" : actionData ? "Go back" : "Go to the start page"}
      </Link>
    </div>
  );
}
