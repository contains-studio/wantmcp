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
import { backToStandard, guestThemeOver, installTheme, notFound, requireThemes, themeFormError, undoTheme } from "~/lib/themes.server";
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
        if (!isThemeId(id)) throw new ApiError(404, "not_found", "Theme not found");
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
    return data({ ...themeFormError(err, String(intent)), back }, err instanceof ApiError && [404, 409, 429, 503].includes(err.status) ? err.status : 400);
  }
  const over = user && guestThemeOver(request).headers;
  if (over) headers.append("Set-Cookie", over["Set-Cookie"]);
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
