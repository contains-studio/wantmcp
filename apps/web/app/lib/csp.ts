/**
 * Content-Security-Policy for HTML documents. Scripts must carry this response's nonce.
 * Product images are hotlinked from arbitrary retailers, so img-src allows any https host.
 * Inline style attributes are allowed (agent tag colours, chart markers); style elements are not.
 */
/**
 * Pages whose address carries a secret (a claim, invite, unsubscribe or routine email's token, a feedback report's id)
 * or that can show a key. root.tsx never adds the analytics beacon to them (they don't opt in), but Cloudflare injects
 * its beacon into every page once Web Analytics is on in the dashboard, and a script can read the address: on these
 * pages the CSP refuses it.
 */
const SECRET_IN_ADDRESS = /^\/(claim|invite|unsubscribe|routine-asks|routine-email-stops|recipient-asks|recipient-stops|feedback|connect\/key)(\/|$)/;
export function secretInAddress(pathname: string): boolean {
  return SECRET_IN_ADDRESS.test(pathname);
}

export function contentSecurityPolicy(nonce: string, secure: boolean, frameAncestors: "'none'" | "'self'" = "'none'", pathname = "/", signinHandoff: string | null = null): string {
  // Cloudflare Web Analytics (SPEC 23): the owner turns it on in the dashboard and Cloudflare injects its beacon (or
  // root.tsx adds it when a token is set), so its two hosts are allowed, and nothing wider; never on a page whose
  // address carries a secret.
  const analytics = !secretInAddress(pathname);
  // OpenFreeMap + MapLibre GL JS run on list pages (`tpl-map`) only: widen tiles/sprites/workers nowhere else.
  const mapList = /^\/l\//.test(pathname);
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'${analytics ? " https://static.cloudflareinsights.com" : ""}`,
    "style-src 'self'",
    "style-src-attr 'unsafe-inline'",
    `img-src 'self' https: data:${mapList ? " blob:" : ""}`,
    "font-src 'self' data:", // Vite inlines small font subsets as data: URIs
    `connect-src 'self'${analytics ? " https://cloudflareinsights.com" : ""}${mapList ? " https://tiles.openfreemap.org" : ""}`,
    ...(mapList ? ["worker-src 'self' blob:"] : []),
    // A form posted by the browser itself (before JavaScript has loaded, or without it) can end at sign-in, and /login may
    // redirect on to the OAuth pages. Chromium applies form-action to every redirect after the post, so without that one
    // origin it cancels the navigation and the button does nothing.
    `form-action 'self'${signinHandoff ? ` ${signinHandoff}` : ""}`,
    // No page may be framed. The one exception is an exhibit frame of an exploration, which this site alone may frame (lib/exhibits.ts).
    `frame-ancestors ${frameAncestors}`,
    "base-uri 'none'",
    "object-src 'none'",
    "manifest-src 'self'",
    ...(secure ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}
