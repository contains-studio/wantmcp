import { privacySignal, skipVisit } from "./visits.ts";

const SOURCE = /(?:^|;\s*)wm_src=/;

/** Only an explicit same-origin request can save the optional HttpOnly sign-up source.
 * A page load, a missing preference or a privacy signal must never set this cookie. */
export function sourcePreference(request: Request, enabled: boolean, mock: boolean) {
  const url = new URL(request.url);
  const headers = new Headers({ "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" });
  const reply = (status: number) => new Response(null, { status, headers });
  if (request.method !== "POST" || request.headers.get("origin") !== url.origin || url.search) return reply(403);
  const action = request.headers.get("X-ShareList-Cookies");
  const hadSource = SOURCE.test(request.headers.get("cookie") ?? "");
  const flags = "; Path=/; HttpOnly; SameSite=Lax" + (url.protocol === "https:" ? "; Secure" : "");
  if (action === "clear" || privacySignal(request.headers)) {
    if (hadSource) headers.set("Set-Cookie", "wm_src=; Max-Age=0" + flags);
    return reply(204);
  }
  if (action !== "remember" || !enabled || (!mock && skipVisit(request.headers))) return reply(403);
  const src = request.headers.get("X-ShareList-Source") ?? "";
  if (!/^[a-z0-9_.-]{1,64}$/.test(src)) return reply(400);
  if (!hadSource) headers.set("Set-Cookie", "wm_src=" + src + "; Max-Age=2592000" + flags);
  return reply(204);
}
