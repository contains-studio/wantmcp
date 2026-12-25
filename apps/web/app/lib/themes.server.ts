import { api, ApiError, apiOptional } from "./api.server";
import { themesOn } from "./config.server";
import { clearGuestThemeCookie, guestThemeId } from "./session.server";
import { publicTheme } from "./theme-data";
import type { PublicTheme, UserSelf } from "./types";
import { isThemeId, USERNAME } from "../themes/theme-doc";

const GONE = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" };
export const notFound = () => new Response("Not found", { status: 404, headers: GONE });

/** Themes are switched off: their pages don't exist. */
export function requireThemes(request: Request) {
  if (!themesOn(request)) throw notFound();
}

/** Signed in, on an API that has themes switched on (it says so by sending `prefs`). */
export const hasThemes = (request: Request, user: UserSelf | null): user is UserSelf => themesOn(request) && user?.prefs !== undefined;

/** The theme a signed-out browser is using. `gone`: it names one that isn't public any more. Never keeps a page from opening. */
export async function guestTheme(request: Request): Promise<{ theme: PublicTheme | null; gone: boolean }> {
  const id = guestThemeId(request);
  if (!id) return { theme: null, gone: false };
  try {
    const found = await apiOptional<unknown>(request, `/themes/${id}`, { anonymous: true });
    return { theme: publicTheme(found), gone: found === null };
  } catch (err) {
    if (err instanceof ApiError || err instanceof TypeError) return { theme: null, gone: false };
    throw err;
  }
}

/** Install a public theme to the account behind this request, or behind `token` (a sign-in that has no cookie yet). */
export async function installTheme(request: Request, id: string, token?: string) {
  if (!isThemeId(id)) throw new ApiError(404, "not_found", "This theme isn't shared any more.");
  await api(request, `/themes/${id}/install`, { method: "POST", body: { apply: true }, ...(token ? { token } : {}) });
}

/**
 * Right after signing in: the theme this browser was using becomes the account's, and the cookie goes. Signing in never
 * fails over it: when the API can't be reached the cookie stays, and the next sign-in tries again.
 */
export async function keepGuestTheme(request: Request, token: string, headers: Headers) {
  const id = themesOn(request) ? guestThemeId(request) : null;
  if (!id) return;
  try {
    await installTheme(request, id, token);
  } catch (err) {
    if (!(err instanceof ApiError) || err.status >= 500 || err.status === 429) return;
  }
  headers.append("set-cookie", clearGuestThemeCookie(request));
}

/** One step back: whichever theme or palette, and whichever version of it, was on before the last change. */
export const undoTheme = (request: Request) => api(request, "/me/theme/undo", { method: "POST", body: {} });
/** The standard look itself, not whichever built-in palette was on before the theme. */
export const backToStandard = (request: Request) => api(request, "/me", { method: "PATCH", body: { active_theme_id: null, account_theme: "stickerbook" } });

/** The username someone goes by now, when `handle` is one they gave up recently. */
export async function movedTo(request: Request, handle: string): Promise<string | null> {
  const r = await apiOptional<{ moved_to?: unknown }>(request, `/users/${handle}`, { anonymous: true }).catch(() => null);
  return typeof r?.moved_to === "string" && USERNAME.test(r.moved_to) && r.moved_to !== handle ? r.moved_to : null;
}
