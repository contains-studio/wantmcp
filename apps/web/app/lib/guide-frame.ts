import { GUIDE_FRAME } from "./guide-analytics.ts";
import { skipVisit } from "./visits.ts";

const FIXTURE_ID = "G-TEST123ABC";

/** Measurement IDs are public. Keep preview sites, workspace frames and mocks away from live reporting. */
export function guideMeasurementId(id: string | undefined, url: URL, mock: boolean) {
  if (!id || !/^G-[A-Z0-9]{6,16}$/.test(id)) return null;
  if (mock) {
    return id === FIXTURE_ID && ["localhost", "127.0.0.1"].includes(url.hostname) ? id : null;
  }
  return url.origin === "https://sharelist.app" && id !== FIXTURE_ID ? id : null;
}

/**
 * A separate document keeps the Google tag and its history listeners off the router's document.
 * It has no other content, no parent referrer, no user-supplied URL fields and a separate, narrow CSP.
 * The application creates it only after permission and removes it when leaving the guide surface.
 */
export function guideFrame(request: Request, id: string | null): Response {
  const url = new URL(request.url);
  const headers = new Headers({
    "X-Robots-Tag": "noindex, nofollow",
    "Cache-Control": "private, no-store",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
    "Cross-Origin-Resource-Policy": "same-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  });
  if (!id || !/^G-[A-Z0-9]{6,16}$/.test(id) || request.method !== "GET" || url.search || url.pathname !== GUIDE_FRAME ||
      request.headers.get("sec-fetch-dest") !== "iframe" || request.headers.get("sec-fetch-site") !== "same-origin" ||
      request.headers.get("sec-gpc") === "1" || request.headers.get("dnt") === "1" ||
      (id !== FIXTURE_ID && skipVisit(request.headers))) {
    return new Response(null, { status: 404, headers });
  }
  const nonce = crypto.randomUUID();
  const targets = "https://www.google-analytics.com https://region1.google-analytics.com https://analytics.google.com https://www.googletagmanager.com";
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set("Content-Security-Policy", [
    "default-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'self'",
    `script-src 'nonce-${nonce}' https://www.googletagmanager.com`, `connect-src ${targets}`, `img-src ${targets}`,
  ].join("; "));
  // Never initialize from a direct frame visit. The consenting parent supplies the first public page.
  return new Response(`<!doctype html><html lang="en"><head><title>ShareList guide measurement</title></head>
<body><script nonce="${nonce}">
let started = false;
window.dataLayer = [];
function gtag(){dataLayer.push(arguments)}
window.sendGuide = function(json) {
  const { event, params } = JSON.parse(json);
  if (!started) {
    started = true;
    gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    // The linked Google container can initialize a destination on the js command.
    // Apply the same privacy and page settings before that first initialization.
    const settings = {
      send_page_view:false, allow_google_signals:false, allow_ad_personalization_signals:false,
      page_location:params.page_location, page_referrer:params.page_referrer, page_title:params.page_title,
      ...(params.campaign_source && {campaign_source:params.campaign_source,campaign_medium:params.campaign_medium}),
      cookie_path:'${GUIDE_FRAME}', cookie_domain:'none', cookie_prefix:'slguide', cookie_expires:0, cookie_update:false,
      cookie_flags:'SameSite=Strict;Secure'
    };
    gtag('set',settings);
    gtag('js',new Date());
    gtag('config','${id}',settings);
    const tag = document.createElement('script');
    tag.async=true;
    tag.referrerPolicy='no-referrer';
    tag.src='https://www.googletagmanager.com/gtag/js?id=${id}';
    document.head.appendChild(tag);
  }
  gtag('event',event,{...params,send_to:'${id}'});
};
</script></body></html>`, { headers });
}
