import { expect, test } from "@playwright/test";
import { resetMock } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

/**
 * The owner verified sharelist.app in Google Search Console and Bing Webmaster Tools with these two meta tags (28 Nov
 * 2026). Removing or changing either un-verifies the site, so the served home page must keep both, exactly.
 */
const TAGS: Array<[name: string, content: string]> = [
  ["google-site-verification", "UZ6RZPdhDFKDkPEAbnZqH5eClhRsC5hRH0LeuctUOD4"],
  ["msvalidate.01", "528C82300A827236857D5DECBAC7EB00"],
];

test("the home page's head keeps both search engine verification tags, unchanged", async ({ request }) => {
  const html = await (await request.get("/")).text();
  const head = html.slice(0, html.indexOf("</head>"));
  for (const [name, content] of TAGS) {
    expect(head, `<meta name="${name}"> is missing or changed`).toContain(`<meta name="${name}" content="${content}"/>`);
  }
});
