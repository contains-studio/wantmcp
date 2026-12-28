/**
 * The API session token lives in an httpOnly cookie on the web origin. Only server code
 * (loaders and actions) reads it, and forwards it to the API as `Authorization: Bearer`.
 */
import { isThemeId } from "../themes/theme-doc";

const COOKIE = "wm_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) {
      try {
        return decodeURIComponent(part.slice(i + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function getSessionToken(request: Request): string | null {
  const t = readCookie(request, COOKIE);
  return t && /^[\x21-\x7e]{8,512}$/.test(t) ? t : null;
}

function secureFlag(request: Request) {
  // Always Secure in production. Plain-http localhost is allowed without it so Safari works in dev.
  const url = new URL(request.url);
  return url.protocol === "https:" || !["localhost", "127.0.0.1"].includes(url.hostname) ? "; Secure" : "";
}

export function sessionCookie(request: Request, token: string): string {
  return `${COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE}${secureFlag(request)}`;
}

/** Server SPEC 37.2: the browser's half of a pass from the OAuth pages, so a pass only works in the browser that asked. */
const ACCEPT = "wm_accept";
export function acceptStateCookie(request: Request, state: string): string {
  return `${ACCEPT}=${state}; Path=/; HttpOnly; SameSite=Lax; Max-Age=300${secureFlag(request)}`;
}
export function clearAcceptStateCookie(request: Request): string {
  return `${ACCEPT}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag(request)}`;
}
export function acceptState(request: Request): string | null {
  const s = readCookie(request, ACCEPT);
  return s && /^[A-Za-z0-9_-]{16,128}$/.test(s) ? s : null;
}

export function clearSessionCookie(request: Request): string {
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag(request)}`;
}

export { safeNext } from "./url";

/**
 * Reject cross-site form posts. SameSite=Lax already keeps the cookie off them;
 * this is a second check on the Origin header.
 */
export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return;
  if (origin !== new URL(request.url).origin) {
    throw new Response("Cross-site request blocked", { status: 403 });
  }
}

/** A one-line notice for the next page (e.g. "Deleted 'X'."), read once. Kept out of URLs because it can name private things. */
const FLASH_COOKIE = "wm_flash";

export function flashCookie(request: Request, message: string): string {
  return `${FLASH_COOKIE}=${encodeURIComponent(message.slice(0, 200))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=60${secureFlag(request)}`;
}

export function readFlash(request: Request): string | null {
  return readCookie(request, FLASH_COOKIE);
}

/**
 * SPEC 16.6: the status link the API gave for the report just sent, for the thanks screen (and a reload of it). Path /,
 * because the page data is fetched from /feedback.data; ten minutes; the URL carries only the id.
 */
const FEEDBACK_SENT_COOKIE = "wm_fb_sent";

export function feedbackSentCookie(request: Request, statusUrl: string): string {
  return `${FEEDBACK_SENT_COOKIE}=${encodeURIComponent(statusUrl.slice(0, 300))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600${secureFlag(request)}`;
}

export function readFeedbackSent(request: Request): string | null {
  return readCookie(request, FEEDBACK_SENT_COOKIE);
}

/**
 * The signed-out feedback verification attempt (POST /feedback/start returns { attempt_id }, sent back with the code).
 * Kept in an httpOnly cookie for the ten minutes a code lives, so it never appears in the page or a URL.
 */
const FEEDBACK_ATTEMPT_COOKIE = "wm_fb_attempt";

export function feedbackAttemptCookie(request: Request, attemptId: string): string {
  return `${FEEDBACK_ATTEMPT_COOKIE}=${encodeURIComponent(attemptId)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600${secureFlag(request)}`;
}

export function clearFeedbackAttemptCookie(request: Request): string {
  return `${FEEDBACK_ATTEMPT_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag(request)}`;
}

export function getFeedbackAttemptId(request: Request): string | null {
  const t = readCookie(request, FEEDBACK_ATTEMPT_COOKIE);
  return t && /^[A-Za-z0-9_-]{1,200}$/.test(t) ? t : null;
}

/**
 * A theme someone signed out is using (its public id), for this browser. Set and cleared only by a post; signing in
 * installs it to the account and clears it. In PERSONAL_COOKIE (workers/app.ts), so no page drawn with it is cached.
 */
const GUEST_THEME_COOKIE = "sl_theme_id";

export function guestThemeCookie(request: Request, id: string): string {
  return `${GUEST_THEME_COOKIE}=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${secureFlag(request)}`;
}
export function clearGuestThemeCookie(request: Request): string {
  return `${GUEST_THEME_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag(request)}`;
}
export function guestThemeId(request: Request): string | null {
  const id = readCookie(request, GUEST_THEME_COOKIE);
  return isThemeId(id) ? id : null;
}
/** This browser still sends the cookie, whatever is in it. */
export const hasGuestThemeCookie = (request: Request): boolean => new RegExp(`(?:^|;)\\s*${GUEST_THEME_COOKIE}\\s*=`).test(request.headers.get("cookie") ?? "");

/** Why the theme from before signing in isn't on: said once, on the first page after (app/root.tsx), then cleared. */
const NOT_KEPT_COOKIE = "sl_theme_not_kept";

export function notKeptCookie(request: Request, message: string): string {
  return `${NOT_KEPT_COOKIE}=${encodeURIComponent(message.slice(0, 200))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=60${secureFlag(request)}`;
}
export const readNotKept = (request: Request): string | null => readCookie(request, NOT_KEPT_COOKIE)?.slice(0, 200) || null;
export function clearNotKeptCookie(request: Request): string {
  return `${NOT_KEPT_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag(request)}`;
}

export function clearFlashCookie(request: Request): string {
  return `${FLASH_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag(request)}`;
}

/**
 * The one-time line after keeping a list ("This list was started by Claude…"): which list, how it came, and who made
 * it. Read once by the list page, then cleared.
 */
const KEPT_COOKIE = "wm_kept";
export type Kept = { listId: string; kind: "unclaimed" | "handover"; by: string };

export function keptCookie(request: Request, kept: Kept): string {
  const by = kept.by.replace(/[^\p{L}\p{N} ._'-]/gu, "").slice(0, 60);
  return `${KEPT_COOKIE}=${encodeURIComponent(JSON.stringify({ ...kept, by }))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=300${secureFlag(request)}`;
}

export function readKept(request: Request): Kept | null {
  try {
    const v = JSON.parse(readCookie(request, KEPT_COOKIE) ?? "null") as Kept | null;
    return v && typeof v.listId === "string" && (v.kind === "unclaimed" || v.kind === "handover") && typeof v.by === "string" ? v : null;
  } catch {
    return null;
  }
}

export function clearKeptCookie(request: Request): string {
  return `${KEPT_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag(request)}`;
}

/**
 * Lists whose "Give this list to your agent" step the person dismissed, on this device. Only list ids, at most 50.
 */
const HANDOFF_COOKIE = "wm_handoff_off";

export function dismissedHandoffs(request: Request): string[] {
  const v = readCookie(request, HANDOFF_COOKIE) ?? "";
  return v.split(",").filter((id) => /^[A-Za-z0-9_-]{1,64}$/.test(id));
}

export function dismissHandoffCookie(request: Request, listId: string): string {
  const ids = [listId, ...dismissedHandoffs(request).filter((id) => id !== listId)].slice(0, 50);
  return `${HANDOFF_COOKIE}=${ids.join(",")}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${secureFlag(request)}`;
}

/**
 * The sign-in attempt (SPEC: POST /auth/code returns { attempt_id }, sent back with the code). Kept in an
 * httpOnly cookie for the ten minutes a code lives, so it never appears in the page or a URL.
 */
const ATTEMPT_COOKIE = "wm_attempt";

export function attemptCookie(request: Request, attemptId: string): string {
  return `${ATTEMPT_COOKIE}=${encodeURIComponent(attemptId)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=900${secureFlag(request)}`;
}

export function clearAttemptCookie(request: Request): string {
  return `${ATTEMPT_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag(request)}`;
}

export function getAttemptId(request: Request): string | null {
  const t = readCookie(request, ATTEMPT_COOKIE);
  return t && /^[A-Za-z0-9_-]{1,200}$/.test(t) ? t : null;
}

/**
 * A claim link's token while its person signs in (SPEC 13.4). It stays out of the /login URL (and so out of
 * request logs and history) and is read only by the /claim pages. One hour is plenty for an emailed code.
 */
const CLAIM_COOKIE = "wm_claim";

export function claimCookie(request: Request, token: string): string {
  return `${CLAIM_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=3600${secureFlag(request)}`;
}

export function clearClaimCookie(request: Request): string {
  return `${CLAIM_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag(request)}`;
}

export function getClaimToken(request: Request): string | null {
  const t = readCookie(request, CLAIM_COOKIE);
  return t && /^[A-Za-z0-9_-]{8,200}$/.test(t) ? t : null;
}
