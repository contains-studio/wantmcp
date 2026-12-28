const BASE = "https://same-origin.invalid";
// Control characters (including tab and newline), backslashes and whitespace are never part of a path we send people to.
const UNSAFE = /[\u0000-\u001f\u007f\\\s]/;

/**
 * Only allow a same-site path as a redirect target: one leading `/`, no `//`, no backslash, no control
 * characters or whitespace (raw or percent-encoded), no scheme. Anything else becomes `fallback`.
 */
export function safeNext(value: string | null | undefined, fallback = "/app"): string {
  if (!value || value.length > 512) return fallback;
  let decoded: string;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return fallback;
  }
  for (const v of [value, decoded]) {
    if (!v.startsWith("/") || v.startsWith("//") || UNSAFE.test(v)) return fallback;
  }
  try {
    const url = new URL(value, BASE);
    if (url.origin !== BASE) return fallback;
    // Resolving dot segments can leave a path that starts with `//` ("/.//host"), which a browser reads as another site.
    return url.pathname.startsWith("//") ? fallback : url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}

/**
 * The page's own address (path and query) for a request made on its behalf. On a navigation inside the site React Router
 * asks for `/app/account.data?_routes=…`, which nobody can be sent back to: the same rule as its own getNormalizedPath
 * (`/_.data` is a path ending in a slash), and the `index` marker a form post may carry goes too. The query is rewritten only
 * when there is something to remove, because URLSearchParams.delete re-encodes the rest.
 */
export function pageAddress(requestUrl: string): string {
  const url = new URL(requestUrl);
  const path = url.pathname.endsWith("/_.data") ? url.pathname.replace(/_\.data$/, "") : url.pathname.replace(/\.data$/, "");
  for (const own of ["_routes", "index"]) if (url.searchParams.has(own)) url.searchParams.delete(own);
  return path + url.search;
}

/**
 * Addresses a page asks for in the background (a fetcher, or its own fetch): they answer with data and are no page to come
 * back to. url.test.ts goes through routes.ts, so a new one can't be left out.
 */
const NO_PAGE = [/^\/app\/needs-you\/(count|card\/[^/]+)$/, /^\/app\/routines\/[^/]+\/runs\/[^/]+$/, /^\/l\/[^/]+\/comments$/, /^\/(live|waiting)$/];
export function hasNoPage(pathname: string): boolean {
  return NO_PAGE.some((re) => re.test(pathname));
}

/**
 * Where to come back to after signing in again: the page's own address. For a post, or a request made in the background,
 * that is the page it was made from (this site's only). Never a claim link's page: its token stays out of other addresses.
 */
export function returnAddress(request: Pick<Request, "method" | "url" | "headers">): string {
  const back = backTo(request);
  return /^\/claim\//.test(back) ? "/app" : back;
}

function backTo(request: Pick<Request, "method" | "url" | "headers">): string {
  const here = pageAddress(request.url);
  const background = hasNoPage(here.split("?")[0]!);
  const ref = request.headers.get("referer");
  if ((request.method !== "GET" || background) && ref && URL.canParse(ref)) {
    const from = new URL(ref);
    if (from.origin === new URL(request.url).origin) return from.pathname + from.search;
  }
  return background ? "/app" : here;
}
