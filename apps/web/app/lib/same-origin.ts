/**
 * Whether a GET comes from a page of this site at `path` (its own form without JavaScript), not from a link. The browser
 * has to say which page it was: a link people post on a list hides that (`rel="noreferrer"`), and one that points back
 * here is still `Sec-Fetch-Site: same-origin`, so an address without a `Referer` counts as someone else's. So does one
 * from another page of ours: signing in would otherwise pass on, as its own, an address made up elsewhere.
 */
export function askedOnPage(request: Request, path: string): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return false;
  try {
    const from = new URL(request.headers.get("referer") ?? "");
    return from.origin === new URL(request.url).origin && from.pathname === path;
  } catch {
    return false;
  }
}
