/**
 * POST /theme/change: use a shared theme, undo the last change, or go back to the standard look, from any page. Plain
 * forms, so all three work without JavaScript; the answer is a redirect back to the page. A GET changes nothing.
 */
import { data, Link, redirect } from "react-router";
import type { Route } from "./+types/theme-change";
import { StickerHeading } from "~/components/Sticker";
import { api, ApiError, formError } from "~/lib/api.server";
import { getUser } from "~/lib/auth.server";
import { assertSameOrigin, clearGuestThemeCookie, guestThemeCookie, guestThemeId, safeNext } from "~/lib/session.server";
import { backToStandard, installTheme, notFound, requireThemes, undoTheme } from "~/lib/themes.server";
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
  try {
    if (intent === "use") {
      const id = String(form.get("id") ?? "");
      if (user) {
        await installTheme(request, id);
      } else {
        if (!isThemeId(id)) throw new ApiError(404, "not_found", "");
        await api(request, `/themes/${id}`, { anonymous: true });
        headers.append("set-cookie", guestThemeCookie(request, id));
      }
    } else if (intent === "undo" && user) {
      await undoTheme(request);
    } else if (intent === "reset") {
      if (user) await backToStandard(request);
      else headers.append("set-cookie", clearGuestThemeCookie(request));
    } else {
      return data({ error: "Choose a theme first.", back }, 400);
    }
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return data({ error: "This theme isn't shared any more.", back }, 404);
    return data({ error: formError(err).error, back }, 400);
  }
  if (user && guestThemeId(request)) headers.append("set-cookie", clearGuestThemeCookie(request));
  return redirect(back, { status: 303, headers });
}

export function loader() {
  throw notFound();
}

export default function ThemeChange({ actionData }: Route.ComponentProps) {
  return (
    <div className="wrap grid justify-items-start gap-4 py-16">
      <StickerHeading sticker="layouts-themes" className="serif text-[2.25rem] leading-tight">
        Nothing changed
      </StickerHeading>
      <p role="alert" className="text-ink-2">
        {actionData?.error}
      </p>
      <Link to={actionData?.back ?? "/"} className="btn">
        Go back
      </Link>
    </div>
  );
}
