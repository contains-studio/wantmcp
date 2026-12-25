/** One URL for every page that shares the site artwork. A new version refreshes crawler caches. */
export function siteShareImage(origin: string) {
  const url = `${origin}/og/home.png?v=17`;
  const alt = "What Do You Want? Three stickers read To buy, To get done, and To research. Tell your agent “set up wantmcp.com for the things I want” and it will take care of the rest.";
  return shareImage(url, alt);
}

/** The tags for a page's own 1200x630 card. */
export function shareImage(url: string, alt: string) {
  return [
    { property: "og:image", content: url },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: alt },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:image", content: url },
    { name: "twitter:image:alt", content: alt },
  ];
}
