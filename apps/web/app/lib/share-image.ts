/** One URL for every page that shares the site artwork. A new version refreshes crawler caches. */
export function siteShareImage(origin: string) {
  const url = `${origin}/og/home.png?v=19`;
  const alt = "ShareList at sharelist.app. One list for you, your friends and AI. A person and a robot clasp hands above stickers for shopping, tasks and research.";
  return shareImage(url, alt);
}

/** The tags for a page's own 1200x630 card. */
export function shareImage(url: string, alt: string) {
  return [
    { property: "og:site_name", content: "ShareList" },
    { property: "og:image", content: url },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: alt },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:image", content: url },
    { name: "twitter:image:alt", content: alt },
  ];
}
