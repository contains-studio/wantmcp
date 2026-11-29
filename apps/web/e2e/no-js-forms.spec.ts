import { expect, test, type Page } from "@playwright/test";
import { resetMock } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeEach(resetMock);

/**
 * Every form a signed-out person can reach, posted the way the browser does it before the page is live (a tap before
 * JavaScript has loaded, or none at all). Each post must carry the page's own Origin and go through: a page whose
 * referrer policy is no-referrer makes the browser send `Origin: null`, which React Router refuses with a 400 (found
 * by the flaky start-ways test, 29 Nov 2026). And no such page asks anything of another site: the ones with a token in
 * the address must never hand it to a script, an image or a font from elsewhere.
 */
test.use({ javaScriptEnabled: false });

const n = Date.now().toString(36);
/** The pages whose address carries a secret: the same list as secretInAddress in app/lib/csp.ts (e2e can't import it). */
const secretInAddress = (path: string) => /^\/(claim|invite|unsubscribe|routine-asks|routine-email-stops|recipient-asks|recipient-stops|feedback|connect\/key)(\/|$)/.test(path);
/** [what, address, how to get to the form if not straight there] */
const PAGES: Array<[string, string, ((p: Page) => Promise<void>)?]> = [
  ["sign in: email", "/login"],
  [
    "sign in: the code",
    "/login?next=/app",
    async (p) => {
      await p.getByLabel("Email", { exact: true }).fill(`nojs-forms-${n}@example.com`);
      await p.getByRole("button", { name: "Email me a code" }).click();
      await p.getByLabel("Code").waitFor();
    },
  ],
  ["start a season's list", "/start?occasion=christmas"],
  ["a /for page's start", "/for/back-to-school-supply-list"],
  ["report a public list", "/l/lst_desk2026"],
  ["a routine's ask", "/routine-asks/ask_seed_kitchen?action=pause"],
  ["stop a routine's emails", "/routine-email-stops/resmockgarden0000000000000"],
  ["a recipient's ask", "/recipient-asks/rcpmockasked00000000000000?answer=no"],
  ["a recipient's stop", "/recipient-stops/rcpmockyes0000000000000000"],
  ["keep a list", `/claim/clm_e2e_unclaimed_forms${n}`],
  ["unsubscribe", "/unsubscribe/unsub_e2e_token_1"],
  ["feedback", "/feedback"],
];

/** Fill what the first post form needs (closed folds opened, first choice of each group), then send it natively. */
async function sendFirstForm(page: Page) {
  await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
  const form = page.locator('form[method="post" i]').first();
  const groups = new Set<string>();
  for (const el of await form.locator("input[required], textarea[required]").all()) {
    const type = await el.getAttribute("type");
    const name = (await el.getAttribute("name")) ?? "";
    if (type === "hidden") continue;
    if (type === "radio" || type === "checkbox") {
      if (!groups.has(name)) await el.check({ force: true });
      groups.add(name);
    } else if (type === "email") await el.fill(`nojs-forms-${n}@example.com`);
    else if (name === "code") await el.fill("123456");
    else await el.fill("Sent before the page was live.");
  }
  const res = page.waitForResponse((r) => r.request().method() === "POST");
  // As a tap on its first button: the button's own name and value go with it.
  await form.evaluate((f: HTMLFormElement) => f.requestSubmit(f.querySelector<HTMLButtonElement>("button:not([type=button]), input[type=submit]")));
  const r = await res;
  return { status: r.status(), origin: r.request().headers()["origin"] ?? null };
}

for (const [what, path, before] of PAGES) {
  test(`without JavaScript, ${what} posts with this site's origin and goes through (and a page with a token asks nothing of another site)`, async ({ page, baseURL }) => {
    const own = new URL(baseURL!).origin;
    const elsewhere: string[] = [];
    page.on("request", (r) => {
      if (!r.url().startsWith(own) && !r.url().startsWith("data:")) elsewhere.push(r.url());
    });
    const res = await page.goto(path);
    if (before) await before(page);
    if (!before) expect(res!.headers()["referrer-policy"], path).not.toBe("no-referrer");
    await expect(page.locator('meta[name="referrer"][content="no-referrer"]')).toHaveCount(0);
    const sent = await sendFirstForm(page);
    expect(sent.origin, path).toBe(own);
    expect(sent.status, path).toBeLessThan(400);
    // A public list hotlinks its products' images; a page with a token in its address asks nothing of another site.
    if (secretInAddress(new URL(path, own).pathname)) expect(elsewhere, path).toEqual([]);
  });
}
