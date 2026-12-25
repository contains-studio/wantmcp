/**
 * Whether a GET comes from a page of this site at `path` (its own form without JavaScript), not from a link elsewhere.
 * `Sec-Fetch-Site` decides; a browser without it is asked for a same-origin `Origin` or `Referer`. A referrer naming
 * another page of ours is a no as well: signing in would otherwise pass on, as its own, an address made up elsewhere.
 */
export function askedOnPage(request: Request, path: string): boolean {
  const here = new URL(request.url).origin;
  const from = (name: string) => {
    try {
      return new URL(request.headers.get(name) ?? "");
    } catch {
      return null;
    }
  };
  const site = request.headers.get("sec-fetch-site");
  const referer = from("referer");
  if (site ? site !== "same-origin" : (from("origin") ?? referer)?.origin !== here) return false;
  return !referer || (referer.origin === here && referer.pathname === path);
}
