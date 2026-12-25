import { data } from "react-router";
import { api, ApiError, formError, toRouteError } from "./api.server";
import { themesOn } from "./config.server";
import { clearGuestThemeCookie, guestThemeId, notKeptCookie } from "./session.server";
import { activeTheme, publicTheme } from "./theme-data";
import { isPaused, notKept, themeError, themeField, type ThemeField } from "./theme-errors";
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

/** How long a page waits for the API about a theme before it goes on without it. */
const PATIENCE = 1_500;
class TooSlow extends Error {}
/** `answer`, or a TooSlow error when it takes longer than a page can wait. */
async function soon<T>(answer: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TooSlow()), PATIENCE);
  });
  try {
    return await Promise.race([answer, late]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * The theme a signed-out browser is using, for every page it opens: slow, broken or missing, the page is drawn in the
 * standard palette instead. `gone`: the API said, with a 404, that it isn't public any more. Nothing else means that.
 */
export async function guestTheme(request: Request): Promise<{ theme: PublicTheme | null; gone: boolean }> {
  const id = guestThemeId(request);
  if (!id) return { theme: null, gone: false };
  try {
    return { theme: publicTheme(await soon(api<unknown>(request, `/themes/${id}`, { anonymous: true }))), gone: false };
  } catch (err) {
    return { theme: null, gone: err instanceof ApiError && err.status === 404 };
  }
}

/** Install a public theme to the account behind this request, or behind `token` (a sign-in that has no cookie yet). */
export async function installTheme(request: Request, id: string, token?: string) {
  if (!isThemeId(id)) throw new ApiError(404, "not_found", "Theme not found");
  await api(request, `/themes/${id}/install`, { method: "POST", body: { apply: true }, ...(token ? { token } : {}) });
}

/**
 * Right after signing in: the theme this browser was using becomes the account's. Tried once, and the cookie goes either
 * way: kept for the next sign-in, it could replace a theme chosen since on a phone or by an agent. Signing in never
 * fails or waits long over it; when it didn't work, the next page says so and why.
 */
export async function keepGuestTheme(request: Request, token: string, headers: Headers) {
  const id = themesOn(request) ? guestThemeId(request) : null;
  if (!id) return;
  headers.append("set-cookie", clearGuestThemeCookie(request));
  try {
    await soon(installTheme(request, id, token));
  } catch (err) {
    headers.append("set-cookie", notKeptCookie(request, notKept(err)));
  }
}

/**
 * For the answer to any choice made while signed in: a theme this browser still kept for the account, because signing in
 * couldn't install it, must not come back over that choice at the next sign-in.
 */
export const guestThemeOver = (request: Request): { headers?: { "Set-Cookie": string } } => (themesOn(request) && guestThemeId(request) ? { headers: { "Set-Cookie": clearGuestThemeCookie(request) } } : {});

/**
 * One step back: whichever theme or palette, and whichever version of it, was on before the last change. Answers the
 * name of the theme when the same step stopped sharing it, because as it was before it can't be shared; else null.
 */
export async function undoTheme(request: Request): Promise<string | null> {
  const back = await api<{ theme?: unknown; made_private?: unknown } | null>(request, "/me/theme/undo", { method: "POST", body: {} });
  return back?.made_private === true ? (activeTheme(back.theme)?.name ?? "Your theme") : null;
}
/** The standard look itself, not whichever built-in palette was on before the theme. */
export const backToStandard = (request: Request) => api(request, "/me", { method: "PATCH", body: { active_theme_id: null, account_theme: "stickerbook" } });

/** What a form about themes says when the API refuses it. A session that ended still leads to signing in. */
export const themeFormError = (err: unknown, intent: string): { error: string; field?: ThemeField } => (err instanceof ApiError && err.status !== 401 ? { error: themeError(err, intent), field: themeField(err) } : formError(err));

/** For a page of something shared: null while sharing is paused (draw SharingPaused); any other failure is the page's own. */
export async function unlessPaused<T>(answer: Promise<T>): Promise<T | null> {
  return answer.catch((err) => (err instanceof ApiError && isPaused(err) ? null : toRouteError(err)));
}
/** A shared theme for its page. "gone": not shared, taken down, or never there, which are one and the same to a visitor. */
export async function sharedTheme(request: Request, path: string): Promise<PublicTheme | "paused" | "gone"> {
  try {
    return publicTheme(await api<unknown>(request, path, { anonymous: true })) ?? "gone";
  } catch (err) {
    if (err instanceof ApiError && isPaused(err)) return "paused";
    if (err instanceof ApiError && (err.status === 404 || err.status === 403)) return "gone";
    return toRouteError(err);
  }
}
/** The loader's answer for one that is gone: a page that says so, and still a 404. */
export const gone = () => data({ paused: false as const, gone: true as const }, { status: 404, headers: GONE });
/** The loader's answer while sharing is paused: a page that says so, asked for again later, and kept by no cache. */
export const paused = () => data({ paused: true as const }, { status: 503, headers: { "Cache-Control": "private, no-store", "Retry-After": "3600" } });
