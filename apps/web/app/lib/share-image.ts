/** One URL for every page that shares the site artwork. A new version refreshes crawler caches. */
export function siteShareImage(origin: string) {
  const url = `${origin}/og/home.png?v=16`;
  const alt = "The Want MCP. The todo list for Agents & Humans. ChatGPT, Claude and Muse work together on a camping list.";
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
