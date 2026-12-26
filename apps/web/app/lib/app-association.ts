/**
 * Which app opens this site's theme links (/t/*, and nothing else of the site), for iOS to read. Only at the address the
 * links have: the plugin's workspace hosts and preview deployments run this same Worker, and get none. Null: answer the
 * request as if this didn't exist.
 */
export function appAssociation(url: URL, appIDs: string[]): Response | null {
  if (url.pathname !== "/.well-known/apple-app-site-association" || url.hostname !== "sharelist.app" || !appIDs.length) return null;
  return Response.json({ applinks: { details: [{ appIDs, components: [{ "/": "/t/*" }] }] } }, { headers: { "cache-control": "public, max-age=3600" } });
}
