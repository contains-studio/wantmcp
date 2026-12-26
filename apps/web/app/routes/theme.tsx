import { data, Link, redirect, useActionData } from "react-router";
import type { Route } from "./+types/theme";
import { DEFAULT_ICON, ICON_COOKIE, isAppIcon } from "~/lib/app-icon";
import { saveAccountAppearance } from "~/lib/appearance.server";
import { getUser } from "~/lib/auth.server";
import { formError } from "~/lib/api.server";
import { isDocumentPost } from "~/lib/prg.server";
import { themesOn } from "~/lib/config.server";
import { assertSameOrigin, clearGuestThemeCookie, guestThemeId, safeNext } from "~/lib/session.server";
import { isAppearanceMode, markPalette } from "~/themes/account";

export async function action({ request }: Route.ActionArgs) {
  assertSameOrigin(request);
  const form = await request.formData();
  const flags = `; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${new URL(request.url).protocol === "https:" ? "; Secure" : ""}`;
  if (form.get("intent") === "app-icon") {
    const icon = form.get("reset") === "yes" ? DEFAULT_ICON : form.get("pair");
    if (!isAppIcon(icon)) return data({ error: "Choose a handshake." }, 400);
    const cookie = icon === DEFAULT_ICON
      ? `${ICON_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
      : `${ICON_COOKIE}=${icon}${flags}`;
    const headers = { "Set-Cookie": cookie, "Cache-Control": "private, no-store" };
    if (isDocumentPost(request)) {
      return redirect(form.get("return") === "account" ? "/app/account#app-icon" : "/icon", { status: 303, headers });
    }
    return data({ ok: true }, { headers });
  }
  const preset = markPalette(form.get("preset"));
  if (form.has("preset") && !preset) return data({ error: "Choose a palette from the fan." }, 400);
  const headers = new Headers();
  if (preset && await getUser(request)) {
    try {
      const saved = await saveAccountAppearance(request, { account_theme: preset.theme, appearance: preset.mode });
      if (!saved) return data({ error: "Your account couldn’t save that palette. Try again." }, 503);
    } catch (err) {
      return data(formError(err), 400);
    }
  }
  // Cookies too when signed in, so the choice survives signing out. Older theme forms submit only the display mode.
  const mode = form.get("theme");
  const appearance = preset?.mode ?? (isAppearanceMode(mode) ? mode : "system");
  headers.append("Set-Cookie", `wm_theme=${appearance}${flags}`);
  if (preset) headers.append("Set-Cookie", `wm_palette=${preset.theme}${flags}`);
  // A palette takes the place of a theme this browser was using.
  if (preset && themesOn(request) && guestThemeId(request)) headers.append("Set-Cookie", clearGuestThemeCookie(request));
  if (isDocumentPost(request) || request.headers.get("accept")?.includes("text/html")) {
    const ref = request.headers.get("referer");
    const back = ref ? new URL(ref) : new URL("/", request.url);
    return redirect(safeNext(back.pathname + back.search, "/"), { status: 303, headers });
  }
  return data({ ok: true }, { headers });
}

export function loader() {
  return redirect("/");
}

export default function ThemeResult() {
  const result = useActionData<{ error?: string }>();
  return <div className="wrap py-12"><h1>Choose a palette</h1><p role="alert">{result?.error}</p><Link className="link" to="/">Return home</Link></div>;
}
