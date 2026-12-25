import { data } from "react-router";
import { api, ApiError, apiOptional, formError, toRouteError } from "./api.server";
import { themesOn } from "./config.server";
import { clearGuestThemeCookie, guestThemeId } from "./session.server";
import { libraryThemes, publicTheme } from "./theme-data";
import { isPaused, themeError, themeField, type ThemeField } from "./theme-errors";
import type { PublicTheme, UserSelf } from "./types";
import { isThemeId } from "../themes/theme-doc";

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
  if (!isThemeId(id)) throw new ApiError(404, "not_found", "Theme not found");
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

/**
 * For the answer to any choice made while signed in: a theme this browser still kept for the account, because signing in
 * couldn't install it, must not come back over that choice at the next sign-in.
 */
export const guestThemeOver = (request: Request): { headers?: { "Set-Cookie": string } } => (themesOn(request) && guestThemeId(request) ? { headers: { "Set-Cookie": clearGuestThemeCookie(request) } } : {});

/** One step back: whichever theme or palette, and whichever version of it, was on before the last change. */
export const undoTheme = (request: Request) => api(request, "/me/theme/undo", { method: "POST", body: {} });
/**
 * The same, and the name of a shared theme that stopped being shared with it: undoing the only change to someone else's
 * theme leaves it theirs, and the API makes it private. Worked out from the library before and after; null when none did.
 */
export async function undoThemeSaying(request: Request): Promise<string | null> {
  const shared = async () => libraryThemes(await api<unknown>(request, "/me/themes").catch(() => null)).filter((t) => t.source && t.visibility === "public");
  const before = await shared();
  await undoTheme(request);
  if (!before.length) return null;
  // Asked again only now, and only believed when it answers.
  const after = await api<unknown>(request, "/me/themes").then(libraryThemes, () => null);
  return before.find((t) => after?.some((x) => x.id === t.id && x.visibility === "private"))?.name ?? null;
}
/** The standard look itself, not whichever built-in palette was on before the theme. */
export const backToStandard = (request: Request) => api(request, "/me", { method: "PATCH", body: { active_theme_id: null, account_theme: "stickerbook" } });

/** What a form about themes says when the API refuses it. A session that ended still leads to signing in. */
export const themeFormError = (err: unknown, intent: string): { error: string; field?: ThemeField } => (err instanceof ApiError && err.status !== 401 ? { error: themeError(err, intent), field: themeField(err) } : formError(err));

/** For a page of something shared: null while sharing is paused (draw SharingPaused); any other failure is the page's own. */
export async function unlessPaused<T>(answer: Promise<T>): Promise<T | null> {
  return answer.catch((err) => (err instanceof ApiError && isPaused(err) ? null : toRouteError(err)));
}
/** The loader's answer while sharing is paused: a page that says so, asked for again later, and kept by no cache. */
export const paused = () => data({ paused: true as const }, { status: 503, headers: { "Cache-Control": "private, no-store", "Retry-After": "3600" } });
