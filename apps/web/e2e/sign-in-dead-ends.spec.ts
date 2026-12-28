import { expect, test, type Page } from "@playwright/test";
import { createList, DEMO, enterCode, freshEmail, MOCK_CODE, resetMock, signIn } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

/** Ways a person signing in, or looking at something shown only once, used to lose their place. */

/** The page is live: React Router has hydrated it, and the guard in lib/build.ts is there (its own fetch in place of the browser's). */
async function live(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          !Function.prototype.toString.call(window.fetch).includes("[native code]") &&
          [...document.querySelectorAll("a[href]")].some((a) => Object.keys(a).some((k) => k.startsWith("__reactProps"))),
      ),
    )
    .toBe(true);
}

/** Before a press meant for the live page. Without JavaScript there is nothing to wait for. */
async function ready(page: Page) {
  if (await page.evaluate(() => "__reactRouterContext" in window)) await live(page);
}

/** The email form on the sign-in page, filled in and sent. */
async function askForCode(page: Page, email: string) {
  await page.getByLabel("Email", { exact: true }).waitFor();
  await ready(page);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByRole("button", { name: "Email me a code" }).click();
}

/** A newer build goes live: one of our own answers names it. The mark on the window is gone after a reload. */
async function makeStale(page: Page) {
  await live(page);
  const other = (url: URL) => url.pathname === "/login.data";
  await page.route(other, (route) => route.fulfill({ status: 204, headers: { "X-Build-Id": "another-build" } }));
  await page.evaluate(async () => {
    (window as unknown as { sameTab?: boolean }).sameTab = true;
    await fetch("/login.data");
  });
  await page.unroute(other);
}

/** The person comes back to the tab. From a timer, so a reload doesn't end the call that asked for it. */
async function comeBack(page: Page) {
  await page.evaluate(() => {
    setTimeout(() => {
      document.dispatchEvent(new Event("visibilitychange"));
      window.dispatchEvent(new Event("focus"));
    }, 0);
  });
}

const sameTab = (page: Page) => page.evaluate(() => (window as unknown as { sameTab?: boolean }).sameTab === true);

/** Long enough for a reload to have happened if one was coming. */
async function expectNoReload(page: Page) {
  await page.waitForTimeout(1000);
  expect(await sameTab(page)).toBe(true);
}

async function expectReload(page: Page) {
  await expect.poll(() => sameTab(page).catch(() => true)).toBe(false);
}

const skipToContent = async (page: Page) => {
  await page.getByRole("link", { name: "Skip to content" }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
  // React Router has dealt with the new address.
  await page.waitForTimeout(300);
};

const codeStep = (page: Page) => page.getByRole("heading", { name: "Check your email" });
const cookieNames = async (page: Page) => (await page.context().cookies()).map((c) => c.name);
/** The session ended on the server: the browser still has a cookie, which the API no longer knows. */
const endSession = (page: Page) => page.context().addCookies([{ name: "wm_session", value: "ended-on-the-server", url: new URL(page.url()).origin, httpOnly: true, sameSite: "Lax" }]);

/** Seeded with routines the mock can run, and URLs (e2e/routines.spec.ts). */
const RT = "routines@example.com";

/** Both ways a session ends for the two buttons on /connect/key. */
const KEY_STEP_ENDS = ["Create key", "Start a new list"].flatMap((button) => ["on the server", "cookie gone"].map((ended) => [button, ended] as const));

async function toCodeStep(page: Page) {
  await page.goto("/login?next=/app");
  await askForCode(page, freshEmail("dead-end"));
  await expect(codeStep(page)).toBeVisible();
  // The step shows a moment before the address follows (React Router loads the page's data in between).
  await expect(page).toHaveURL(/step=code/);
}

test("signing in again after the session ended comes back to the page that was asked for", async ({ page }) => {
  await signIn(page, freshEmail("again"));
  await live(page);
  await page.context().clearCookies({ name: "wm_session" });
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Account" }).click();
  await expect(page).toHaveURL(/\/login\?next=%2Fapp%2Faccount$/);
  await askForCode(page, freshEmail("again"));
  await enterCode(page, MOCK_CODE);
  await expect(page).toHaveURL(/\/app\/account$/);
  await expect(page.getByRole("heading", { level: 1, name: "Account" })).toBeVisible();
});

async function toFeedbackCodeStep(page: Page) {
  await page.goto("/feedback?from=%2Fclaim");
  await ready(page);
  await page.getByRole("radio", { name: "Something broke" }).check();
  await page.getByLabel("What happened?").fill("The page went back to the start while I fetched the code.");
  await page.getByLabel("Email", { exact: true }).fill(freshEmail("feedback"));
  await page.getByRole("button", { name: "Send code" }).click();
  await expect(codeStep(page)).toBeVisible();
  await expect(page).toHaveURL(/step=code/);
}

test("coming back with the code after a new version went live finds the code step, and it signs in", async ({ page }) => {
  await toCodeStep(page);
  await makeStale(page);
  await comeBack(page);
  await expectReload(page);
  await expect(codeStep(page)).toBeVisible();
  await enterCode(page, MOCK_CODE);
  await expect(page).toHaveURL(/\/app$/);
});

test("digits typed so far hold a tab from before a new version", async ({ page }) => {
  await toCodeStep(page);
  await makeStale(page);
  await page.getByLabel("Code").pressSequentially("123");
  await comeBack(page);
  await expectNoReload(page);
  await expect(page.getByLabel("Code")).toHaveValue("123");
});

test("a reload on the code step keeps it, after a wrong code too; then the code signs in and nothing is left", async ({ page }) => {
  await toCodeStep(page);
  const email = await page.locator("main strong").innerText();
  const res = await page.reload();
  expect(res?.headers()["cache-control"]).toContain("no-store");
  await expect(codeStep(page)).toBeVisible();
  await expect(page.getByText(email)).toBeVisible();
  // The address never goes in the page's own address.
  expect(decodeURIComponent(page.url())).not.toContain("@");
  // The data alone, as a move inside the site asks for it.
  const asData = await page.request.get("/login.data?step=code&wm_mcp=0");
  expect(await asData.text()).toContain(email);
  expect(asData.headers()["cache-control"]).toContain("no-store");
  await enterCode(page, "000000");
  await expect(page.getByRole("alert")).toBeVisible();
  await page.reload();
  await expect(codeStep(page)).toBeVisible();
  await enterCode(page, MOCK_CODE);
  await expect(page).toHaveURL(/\/app$/);
  expect(await cookieNames(page)).not.toContain("wm_login_step");
});

test("“Start again”, Back and a fresh visit all show the email form, and a reload there keeps it", async ({ page }) => {
  const form = page.getByRole("button", { name: "Email me a code" });
  await toCodeStep(page);
  await page.goBack();
  await expect(form).toBeVisible();
  await page.goForward();
  await expect(codeStep(page)).toBeVisible();
  await page.getByRole("link", { name: "Start again" }).click();
  await expect(form).toBeVisible();
  await page.reload();
  await expect(form).toBeVisible();
  await page.goto("/login");
  await expect(form).toBeVisible();
  await expect(codeStep(page)).toHaveCount(0);
});

test("an address that gets no code shows the form, and a reload doesn't bring back an earlier one's step", async ({ page }) => {
  await toCodeStep(page);
  await page.goBack();
  await askForCode(page, "slow@example.com");
  await expect(page.getByText("Too many tries for now.", { exact: false })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Email me a code" })).toBeVisible();
  // A second try from this address, which already has the marker: safe to leave at once.
  const second = freshEmail("second-try");
  await askForCode(page, second);
  await expect(codeStep(page)).toBeVisible();
  await page.reload();
  await expect(page.getByText(second)).toBeVisible();
});

/**
 * The email form posted by the browser itself from a page of the version before the code step had its marker: right after a
 * deploy, one still open posts to the address without it.
 */
async function postFromOlderPage(page: Page, path: "/login" | "/feedback") {
  await page.goto(path);
  await page.locator("main form").evaluate(
    (form: HTMLFormElement, { path, email }) => {
      form.action = path === "/login" ? "/login?next=%2Fapp&wm_mcp=0" : "/feedback";
      form.querySelector<HTMLInputElement>('[name="email"]')!.value = email;
      if (path === "/feedback") {
        form.querySelector<HTMLInputElement>('[name="kind"][value="bug"]')!.checked = true;
        form.querySelector<HTMLTextAreaElement>('[name="text"]')!.value = "It was slow.";
      }
      form.submit();
    },
    { path, email: freshEmail("older-page") },
  );
  await expect(codeStep(page)).toBeVisible();
  expect(page.url()).not.toContain("step=code");
}

/** The code is accepted: signed in, or the feedback sent. */
async function expectAccepted(page: Page, path: "/login" | "/feedback") {
  if (path === "/login") await expect(page).toHaveURL(/\/app$/);
  else await expect(page.getByRole("heading", { name: "Thanks. It's on our list." })).toBeVisible();
}

for (const path of ["/login", "/feedback"] as const) {
  test(`${path}: an email form sent from a page older than the marker shows the code step, which stays while codes are checked`, async ({ page }) => {
    await postFromOlderPage(page, path);
    await live(page);
    await page.evaluate(() => {
      const w = window as unknown as { left: boolean };
      w.left = false;
      new MutationObserver(() => {
        if (document.querySelector("main h1")?.textContent !== "Check your email") w.left = true;
      }).observe(document.body, { subtree: true, childList: true, characterData: true });
    });
    await enterCode(page, "000000");
    await expect(page.locator("main").getByRole("alert")).toBeVisible();
    await expect(page.getByLabel("Code")).toHaveValue("");
    // Everything after the answer has been loaded too.
    await expect(page).toHaveURL(/step=code/);
    expect(await page.evaluate(() => (window as unknown as { left: boolean }).left)).toBe(false);
    await page.reload();
    await expect(codeStep(page)).toBeVisible();
    await enterCode(page, MOCK_CODE);
    await expectAccepted(page, path);
  });

  test(`${path}: from such a page the right code works at once`, async ({ page }) => {
    await postFromOlderPage(page, path);
    await enterCode(page, MOCK_CODE);
    await expectAccepted(page, path);
  });
}

test.describe("without JavaScript, from a page older than the marker", () => {
  test.use({ javaScriptEnabled: false });
  for (const path of ["/login", "/feedback"] as const) {
    test(`${path}: the code step shows and the code works`, async ({ page }) => {
      await postFromOlderPage(page, path);
      await page.getByLabel("Code").fill(MOCK_CODE);
      await page.getByRole("button", { name: path === "/login" ? "Sign in" : "Verify and send" }).click();
      await expectAccepted(page, path);
    });
  }
});

/** What a person could see on the way, noted at every change of the page: the code step before its address, or the button back to idle. */
const watch = (page: Page, idle: string) =>
  page.evaluate((idle) => {
    const seen: string[] = [];
    (window as unknown as { seen: string[] }).seen = seen;
    let pressed = false;
    new MutationObserver(() => {
      const marked = location.search.includes("step=code");
      if (!marked && document.querySelector("main h1")?.textContent === "Check your email") seen.push("code step too early");
      const button = document.querySelector<HTMLButtonElement>("main form button.btn-want");
      if (button?.disabled) pressed = true;
      else if (pressed && button?.textContent === idle) seen.push("button idle again");
    }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
  }, idle);

for (const [path, idle, busy] of [["/login", "Email me a code", "Sending…"], ["/feedback", "Send code", "Sending code…"]] as const) {
  test(`${path}: the code step shows only once a reload would find it`, async ({ page }) => {
    await page.goto(path);
    await live(page);
    if (path === "/feedback") {
      await page.getByRole("radio", { name: "Something broke" }).check();
      await page.getByLabel("What happened?").fill("It was slow.");
    }
    await page.getByLabel("Email", { exact: true }).fill(freshEmail("slow-data"));
    await watch(page, idle);
    let letGo = () => {};
    const held = new Promise<void>((resolve) => (letGo = resolve));
    const data = (url: URL) => url.pathname === `${path}.data`;
    await page.route(data, async (route) => {
      if (route.request().method() === "GET") await held;
      await route.continue();
    });
    const asked = page.waitForRequest((r) => r.method() === "GET" && data(new URL(r.url())));
    await page.getByRole("button", { name: idle }).click();
    await asked;
    await page.waitForTimeout(300);
    await expect(codeStep(page)).toHaveCount(0);
    expect(page.url()).not.toContain("step=code");
    await expect(page.getByRole("button", { name: busy })).toBeDisabled();
    letGo();
    await codeStep(page).waitFor();
    expect(await page.evaluate(() => (window as unknown as { seen: string[] }).seen)).toEqual([]);
    await page.reload();
    await expect(codeStep(page)).toBeVisible();
  });

  test(`${path}: a code asked for before the page was live keeps its own address, not an earlier one's, after “Skip to content”`, async ({ page }) => {
    if (path === "/login") await toCodeStep(page);
    else await toFeedbackCodeStep(page);
    await page.getByRole("link", { name: "Start again" }).click();
    await page.getByLabel("Email", { exact: true }).waitFor();
    const second = freshEmail("second");
    const byBrowser = async (fields: Record<string, string>) => {
      await live(page);
      await page.locator("main form").evaluate((form: HTMLFormElement, fields) => {
        for (const [name, value] of Object.entries(fields)) {
          const el = form.querySelector<HTMLInputElement>(name === "kind" ? '[name="kind"][value="bug"]' : `[name="${name}"]`)!;
          if (name === "kind") el.checked = true;
          else el.value = value;
        }
        HTMLFormElement.prototype.submit.call(form);
      }, fields);
    };
    await byBrowser(path === "/login" ? { email: second } : { kind: "bug", text: "Too slow.", email: second });
    await expect(page.getByText(second)).toBeVisible();
    await live(page);
    await page.getByLabel("Code").pressSequentially("12");
    await skipToContent(page);
    await expect(codeStep(page)).toBeVisible();
    await expect(page.getByText(second)).toBeVisible();
    await expect(page.getByLabel("Code")).toHaveValue("12");
  });
}

test("feedback: a new version or a reload on the code step keeps it, and the code sends the feedback", async ({ page }) => {
  await toFeedbackCodeStep(page);
  await makeStale(page);
  await comeBack(page);
  await expectReload(page);
  await expect(codeStep(page)).toBeVisible();
  const email = await page.locator("main strong").innerText();
  await enterCode(page, "000000");
  await expect(page.getByRole("alert")).toBeVisible();
  const res = await page.reload();
  expect(res?.headers()["cache-control"]).toContain("no-store");
  await expect(codeStep(page)).toBeVisible();
  expect(decodeURIComponent(page.url())).not.toContain("@");
  const asData = await page.request.get("/feedback.data?step=code");
  expect(await asData.text()).toContain(email);
  expect(asData.headers()["cache-control"]).toContain("no-store");
  await enterCode(page, MOCK_CODE);
  await expect(page.getByRole("heading", { name: "Thanks. It's on our list." })).toBeVisible();
  expect(await cookieNames(page)).not.toContain("wm_fb_step");
});

test("feedback: “Start again” and Back show the form, and a reload there keeps it", async ({ page }) => {
  const send = page.getByRole("button", { name: "Send code" });
  await toFeedbackCodeStep(page);
  await page.goBack();
  await expect(send).toBeVisible();
  await page.goForward();
  await expect(codeStep(page)).toBeVisible();
  await page.getByRole("link", { name: "Start again" }).click();
  await expect(send).toBeVisible();
  await page.reload();
  await expect(send).toBeVisible();
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("a reload on the code step keeps it, and the code signs in", async ({ page }) => {
    await toCodeStep(page);
    // The address as such: a browser's own reload would post the form again.
    await page.goto(page.url());
    await expect(codeStep(page)).toBeVisible();
    await enterCode(page, MOCK_CODE);
    await expect(page).toHaveURL(/\/app$/);
    expect(await cookieNames(page)).not.toContain("wm_login_step");
  });

  for (const [button, ended] of KEY_STEP_ENDS) {
    test(`/connect/key: “${button}” after the session ended (${ended}) signs in and comes back to the step`, async ({ page }) => {
      const email = freshEmail("ended-plain");
      await signIn(page, email);
      if (button === "Create key") await createListPlain(page);
      await keyStepAfterSessionEnded(page, email, button, ended);
    });
  }
});

/** A list for the person signed in, without going through the page. */
async function createListPlain(page: Page, title = "Kitchen") {
  const res = await page.request.post("/connect/key?app=msgblast", { form: { intent: "new-list", title }, maxRedirects: 0 });
  expect(res.status()).toBe(302);
}

async function keyStepAfterSessionEnded(page: Page, email: string, button: string, ended: string) {
  await page.goto("/connect/key?app=msgblast");
  await expect(page.getByRole("button", { name: button })).toBeVisible();
  await ready(page);
  if (ended === "cookie gone") await page.context().clearCookies({ name: "wm_session" });
  else await endSession(page);
  await page.getByRole("button", { name: button }).click();
  await expect(page).toHaveURL(/\/login\?next=%2Fconnect%2Fkey%3Fapp%3Dmsgblast$/);
  expect(await cookieNames(page)).not.toContain("wm_session");
  await askForCode(page, email);
  await enterCode(page, MOCK_CODE);
  await expect(page).toHaveURL(/\/connect\/key\?app=msgblast$/);
  await expect(page.getByRole("button", { name: button })).toBeVisible();
}

for (const [button, ended] of KEY_STEP_ENDS) {
  test(`/connect/key: “${button}” after the session ended (${ended}) signs in and comes back to the step`, async ({ page }) => {
    const email = freshEmail("ended");
    await signIn(page, email);
    if (button === "Create key") await createListPlain(page);
    await keyStepAfterSessionEnded(page, email, button, ended);
  });
}

test("/connect/key: when the API can't answer for a moment, both buttons say so in place and work on the next press", async ({ page }) => {
  await signIn(page, freshEmail("brief"));
  const session = (await page.context().cookies()).find((c) => c.name === "wm_session")!;
  // The mock answers this session as if the API were down.
  const press = async (button: string, down: boolean) => {
    await page.context().addCookies([{ ...session, value: down ? "session_fail_api" : session.value }]);
    await page.getByRole("button", { name: button }).click();
  };
  await page.goto("/connect/key?app=msgblast");
  await live(page);
  await page.getByLabel("List name").fill("Garden shed");
  await press("Start a new list", true);
  await expect(page.locator("main").getByRole("alert")).toBeVisible();
  await expect(page.getByLabel("List name")).toHaveValue("Garden shed");
  await press("Start a new list", false);
  await expect(page.getByText("Garden shed", { exact: true })).toBeVisible();
  await press("Create key", true);
  await expect(page.locator("main").getByRole("alert")).toBeVisible();
  await press("Create key", false);
  await expect(page.getByLabel("Key for msgblast")).toHaveValue(/^wk_/);
});

for (const ended of ["on the server", "cookie gone"]) {
  const end = (page: Page) => (ended === "cookie gone" ? page.context().clearCookies({ name: "wm_session" }) : endSession(page));

  test(`a change in list settings after the session ended (${ended}): sign-in comes back to them`, async ({ page }) => {
    const email = freshEmail("settings-ended");
    await signIn(page, email);
    const id = await createList(page, { format: "Shopping", title: "Mine" });
    await page.goto(`/app/lists/${id}/settings`);
    await live(page);
    await end(page);
    await page.getByRole("button", { name: "Make a hand-over link" }).click();
    await expect(page).toHaveURL(new RegExp(`/login\\?next=%2Fapp%2Flists%2F${id}%2Fsettings$`));
    await askForCode(page, email);
    await enterCode(page, MOCK_CODE);
    await expect(page).toHaveURL(new RegExp(`/app/lists/${id}/settings$`));
  });

  test(`feedback written signed in, sent after the session ended (${ended}): asks for an email, keeps the words, and goes`, async ({ page }) => {
    await signIn(page, freshEmail("feedback-ended"));
    await page.goto("/feedback");
    await live(page);
    await page.getByRole("radio", { name: "Something broke" }).check();
    const words = page.getByLabel("What happened?");
    const email = page.getByLabel("Email", { exact: true });
    await words.fill("A long story.");
    await page.getByLabel(/What did you expect/).fill("A short one.");
    await expect(email).toHaveCount(0);
    await end(page);
    await page.getByRole("button", { name: "Send", exact: true }).click();
    await expect(page.locator("main").getByRole("alert")).toHaveText("You're signed out. Add your email and we'll send you a code.");
    await expect(words).toHaveValue("A long story.");
    await expect(page.getByLabel(/What did you expect/)).toHaveValue("A short one.");
    // Refused for another reason, the field stays.
    await email.fill("sam@example");
    await page.getByRole("button", { name: "Send code" }).click();
    await expect(page.locator("main").getByRole("alert")).toHaveText(/email address/);
    await email.fill(freshEmail("feedback-out"));
    await page.getByRole("button", { name: "Send code" }).click();
    await expect(codeStep(page)).toBeVisible();
    await enterCode(page, MOCK_CODE);
    await expect(page.getByRole("heading", { name: "Thanks. It's on our list." })).toBeVisible();
  });
}

test("/start after the session ended: sign-in, then back to the same step", async ({ page }) => {
  const email = freshEmail("start-ended");
  await signIn(page, email);
  await page.goto("/start?occasion=christmas");
  await live(page);
  await endSession(page);
  await page.getByRole("button", { name: "Start the list" }).click();
  await expect(page).toHaveURL(/\/login\?next=%2Fstart%3Foccasion%3Dchristmas$/);
  expect(await cookieNames(page)).not.toContain("wm_session");
  await askForCode(page, email);
  await enterCode(page, MOCK_CODE);
  await expect(page).toHaveURL(/\/start\?occasion=christmas$/);
});

test("/connect with a session that has ended is the signed-out page: sign in, not “make a list first”", async ({ page }) => {
  await signIn(page, DEMO);
  await endSession(page);
  await page.goto("/connect?app=grok-bot");
  await expect(page.locator("main").getByRole("link", { name: "Sign in to fill this in" })).toBeVisible();
  await expect(page.locator("main").getByRole("link", { name: "Make a list" })).toHaveCount(0);
});

test("keeping a claimed list after the session ended: the link's token stays out of every other address", async ({ page }) => {
  const token = `clm_e2e_unclaimed_${Date.now().toString(36)}`;
  const elsewhere: string[] = [];
  const note = (url: string) => {
    // Pages and their data. The router's own files (the route list, dev styles) name the page they are for on any visit.
    if (/^\/(claim\/|__manifest|@)/.test(new URL(url).pathname)) return;
    if (decodeURIComponent(decodeURIComponent(url)).includes(token)) elsewhere.push(url);
  };
  page.on("request", (r) => note(r.url()));
  page.on("framenavigated", (f) => note(f.url()));
  await page.goto(`/claim/${token}`);
  await live(page);
  await endSession(page);
  await page.getByRole("button", { name: "Keep this list" }).click();
  await expect(page).toHaveURL(/\/login\?next=(%2F|\/)claim$/);
  await expect(page.getByRole("heading", { name: "Keep your list" })).toBeVisible();
  expect(await cookieNames(page)).not.toContain("wm_session");
  // The step after sign-in, reached with a session that ended meanwhile, asks again and still has the token.
  await endSession(page);
  await page.goto("/claim");
  await expect(page).toHaveURL(/\/login\?next=(%2F|\/)claim$/);
  await askForCode(page, freshEmail("claim-ended"));
  await enterCode(page, MOCK_CODE);
  await expect(page).toHaveURL(/\/l\/lst_[a-z0-9]+$/);
  await expect(page.getByRole("heading", { level: 1, name: "Winter boots for Sam" })).toBeVisible();
  expect(elsewhere).toEqual([]);
});

test("a search on the lists page doesn't hold a tab from before a new version", async ({ page }) => {
  await signIn(page, freshEmail("search"));
  for (let i = 1; i <= 6; i++) await createListPlain(page, `List ${i}`);
  await page.goto("/app");
  await live(page);
  const find = page.getByLabel("Find a list");
  await find.pressSequentially("List 3");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/app\?q=List(\+|%20)3$/);
  await expect(find).toHaveValue("List 3");
  await makeStale(page);
  await comeBack(page);
  await expectReload(page);
});

test("feedback being written holds a tab from before a new version", async ({ page }) => {
  await page.goto("/feedback");
  await live(page);
  await page.getByLabel("What happened?").pressSequentially("It was slow");
  await makeStale(page);
  await comeBack(page);
  await expectNoReload(page);
  await expect(page.getByLabel("What happened?")).toHaveValue("It was slow");
});

test("a longer answer typed on a Needs you card holds a tab from before a new version", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/app/needs-you");
  await live(page);
  await page.locator(".ny-card .ny-skip").click();
  await expect(page.locator(".ny-card .ny-title")).toHaveText("Get three quotes from movers");
  await makeStale(page);
  const answer = page.locator(".ny-card").getByRole("textbox", { name: "Your answer" });
  await answer.pressSequentially("Book the second one, for the 14th.");
  await comeBack(page);
  await expectNoReload(page);
  await expect(answer).toHaveValue("Book the second one, for the 14th.");
  // Emptied again, there is nothing to lose.
  await answer.fill("");
  await comeBack(page);
  await expectReload(page);
});

test("the session ends while a routine's run is being watched: sign-in comes back to that page", async ({ page }) => {
  await signIn(page, RT);
  await page.goto("/app/routines");
  await live(page);
  const card = page.locator("#routine-rtn_kitchen");
  await card.getByRole("button", { name: /^Run now/ }).click();
  await expect(card.locator("[data-run-state] [role=status]")).toBeVisible();
  await endSession(page);
  await expect(page).toHaveURL(/\/login\?next=%2Fapp%2Froutines$/);
  await askForCode(page, RT);
  await enterCode(page, MOCK_CODE);
  await expect(page).toHaveURL(/\/app\/routines$/);
  await expect(card).toBeVisible();
});

test("a new agent key is still on the page after a new version went live", async ({ page }) => {
  await signIn(page, freshEmail("key"));
  await createList(page, { format: "Shopping", title: "Kitchen" });
  await page.goto("/connect/key?app=msgblast");
  await live(page);
  await page.getByRole("button", { name: "Create key" }).click();
  const field = page.getByLabel("Key for msgblast");
  await expect(field).toHaveValue(/^wk_/);
  const key = await field.inputValue();
  await makeStale(page);
  await comeBack(page);
  await expectNoReload(page);
  await expect(field).toHaveValue(key);
});

test("a key made with a tap before the page was live survives “Skip to content”", async ({ page }) => {
  await signIn(page, freshEmail("early-key"));
  await createList(page, { format: "Shopping", title: "Kitchen" });
  await page.goto("/connect/key?app=msgblast");
  // The browser's own post: the key comes back as the page's action data, then JavaScript loads.
  await page.locator("form", { has: page.getByRole("button", { name: "Create key" }) }).evaluate((form: HTMLFormElement) => form.submit());
  const field = page.getByLabel("Key for msgblast");
  await expect(field).toHaveValue(/^wk_/);
  const key = await field.inputValue();
  await live(page);
  await skipToContent(page);
  await expect(field).toHaveValue(key);
});

test("a key made in a list's own panel holds the tab while it shows, and no longer after Done", async ({ page }) => {
  await signIn(page, freshEmail("panel-key"));
  const id = await createList(page, { format: "Shopping", title: "Kitchen" });
  const panel = page.locator("section", { has: page.getByRole("heading", { name: "Share with an agent" }) });
  const makeKey = async (agent: RegExp) => {
    await page.goto(`/l/${id}?share=agent`);
    await live(page);
    await panel.locator("label", { hasText: agent }).click();
    await panel.getByRole("button", { name: "Create key and copy prompt" }).click();
    await expect(panel.getByText("The key is shown this once.")).toBeVisible();
  };
  await makeKey(/^Claude$/);
  await makeStale(page);
  await comeBack(page);
  await expectNoReload(page);
  await expect(panel.getByText("The key is shown this once.")).toBeVisible();
  // Done while the tab is still up to date: the page stays, and so does what its closed menus hold.
  await makeKey(/^Grok Bot$/);
  await panel.getByRole("link", { name: "Done" }).click();
  await expect(panel).toHaveCount(0);
  await makeStale(page);
  await comeBack(page);
  await expectReload(page);
});

test("a new signing secret stays when another answer comes, and holds the tab", async ({ page }) => {
  await signIn(page, RT);
  await page.goto("/app/account#urls");
  await live(page);
  const urls = page.getByRole("region", { name: "URLs" });
  const one = urls.getByRole("listitem").filter({ has: page.getByRole("button", { name: /^Send a test/ }) }).first();
  await one.getByRole("button", { name: /^New secret/ }).click();
  const secret = urls.getByLabel("Signing secret");
  await expect(secret).toHaveText(/^whsec_/);
  const text = await secret.textContent();
  const answered = page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/app/account.data");
  await one.getByRole("button", { name: /^Send a test/ }).click();
  await answered;
  await page.waitForTimeout(500);
  await expect(secret).toHaveText(text!);
  await makeStale(page);
  await comeBack(page);
  await expectNoReload(page);
  await expect(secret).toHaveText(text!);
});

test("a page with nothing shown once still picks up the new version when the person comes back", async ({ page }) => {
  await page.goto("/terms");
  await makeStale(page);
  expect(await sameTab(page)).toBe(true);
  await comeBack(page);
  await expect.poll(() => sameTab(page).catch(() => true)).toBe(false);
  await expect(page).toHaveURL(/\/terms$/);
});

for (const stale of [false, true]) {
  test(`“Skip to content” on the code step keeps the code step${stale ? ", in a tab from before a new version too" : ""}`, async ({ page }) => {
    await toCodeStep(page);
    if (stale) await makeStale(page);
    else await live(page);
    await skipToContent(page);
    await expect(codeStep(page)).toBeVisible();
    await enterCode(page, MOCK_CODE);
    await expect(page).toHaveURL(/\/app$/);
  });
}

test("a contents link in list settings keeps the hand-over link, opens its section and goes there", async ({ page }) => {
  await signIn(page, freshEmail("handover"));
  const id = await createList(page, { format: "Shopping", title: "For someone" });
  await page.goto(`/app/lists/${id}/settings`);
  await live(page);
  await page.getByRole("button", { name: "Make a hand-over link" }).click();
  const link = page.locator("code", { hasText: "/claim/clm_" });
  await expect(link).toBeVisible();
  const url = await link.textContent();
  // Folded away by hand: following the contents link opens it, as it does on any other day.
  const section = page.locator('[data-section="sharing-h"]');
  await section.evaluate((el: HTMLDetailsElement) => (el.open = false));
  await page.getByRole("navigation", { name: "Settings sections" }).getByRole("link", { name: "Sharing" }).click();
  await expect(page).toHaveURL(/#sharing-h$/);
  await expect(page.locator("#sharing-h")).toBeInViewport();
  await expect(section).toHaveAttribute("open", "");
  await expect(link).toHaveText(url!);
  await page.waitForTimeout(300);
  await expect(link).toHaveText(url!);
});

test("a hand-over link survives a refresh of the page's data, and another answer on the page", async ({ page }) => {
  await signIn(page, RT);
  await page.goto("/app/lists/lst_rt_garden/settings");
  await live(page);
  await page.getByRole("button", { name: "Make a hand-over link" }).click();
  const link = page.locator("code", { hasText: "/claim/clm_" });
  await expect(link).toBeVisible();
  const url = await link.textContent();
  // When a run ends, its card has React Router load the page's data again.
  const card = page.locator("#routine-rtn_garden");
  const refreshed = page.waitForResponse((r) => r.request().method() === "GET" && new URL(r.url()).pathname === "/app/lists/lst_rt_garden/settings.data");
  await card.getByRole("button", { name: /^Run now/ }).click();
  await refreshed;
  await expect(card.locator("[data-run-state] [role=status]")).toHaveText(/^Done/, { timeout: 20_000 });
  await page.waitForTimeout(500);
  await expect(link).toHaveText(url!);
  // Another list's settings never show it.
  await page.goto("/app/lists/lst_rt_kitchen/settings");
  await expect(link).toHaveCount(0);
});

test("“Skip to content” on an ordinary page still sets the address", async ({ page }) => {
  await page.goto("/terms");
  await live(page);
  await page.getByRole("link", { name: "Skip to content" }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/terms#main$/);
});

/** The key form on /connect, sent by the browser itself, as a tap before JavaScript has loaded does. */
const keyForm = (page: Page) => page.locator("form#app-key");
const postByBrowser = (page: Page) => keyForm(page).evaluate((form: HTMLFormElement) => form.submit());
/** Every write key a person can read on the page (the app's own notes say "wk_…"). */
const keysOnPage = async (page: Page) => (await page.locator("main").innerText()).match(/wk_[A-Za-z0-9_-]{8,}/g) ?? [];

test.describe("without JavaScript, a key made on /connect", () => {
  test.use({ javaScriptEnabled: false });

  // Grok Bot's form is in its steps; Hark's is folded under "Details and troubleshooting".
  for (const [app, slug] of [["Grok Bot", "grok-bot"], ["Hark", "hark"]] as const) {
    test(`for ${app} is shown once, on that app, with the list that was picked`, async ({ page }) => {
      await signIn(page, DEMO);
      await page.goto(`/connect?app=${slug}`);
      if (slug === "hark") await page.getByText("Details and troubleshooting").click();
      await keyForm(page).getByLabel("List").selectOption("lst_research");
      const answer = page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/connect");
      await page.getByRole("button", { name: `Create a key for ${app}` }).click();
      expect((await answer).headers()["cache-control"]).toContain("no-store");
      await expect(page.getByRole("heading", { level: 2, name: app, exact: true })).toBeVisible();
      const prompt = page.getByRole("region", { name: `Prompt for ${app}, with your new key` });
      await expect(prompt).toBeInViewport();
      await expect(prompt).toContainText("/l/lst_research");
      expect(await keysOnPage(page)).toHaveLength(1);
      expect(page.url()).not.toContain("wk_");
    });
  }

  test("for Wabi is shown once, in its own step", async ({ page }) => {
    await signIn(page, DEMO);
    await page.goto("/connect?app=wabi");
    await page.getByRole("button", { name: "Create a Wabi key" }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Wabi", exact: true })).toBeVisible();
    const key = page.getByLabel("Wabi key", { exact: true });
    await expect(key).toHaveText(/^wk_/);
    await expect(key).toBeInViewport();
    expect(await keysOnPage(page)).toHaveLength(1);
  });

  test("that can't be made says why in the same form", async ({ page }) => {
    await signIn(page, DEMO);
    for (const [slug, button] of [["hark", "Create a key for Hark"], ["wabi", "Create a Wabi key"]]) {
      await page.goto(`/connect?app=${slug}`);
      // The list went away since the page was opened.
      await keyForm(page).locator('[name="list_id"] option').first().evaluate((o: HTMLOptionElement) => (o.value = "lst_gone"));
      await keyForm(page).locator('[name="list_id"]').evaluate((el: HTMLSelectElement) => (el.selectedIndex = 0));
      await postByBrowser(page);
      await expect(keyForm(page).getByRole("alert")).toBeInViewport();
      await expect(page.getByRole("alert")).toHaveCount(1);
      await expect(page.getByRole("button", { name: button })).toBeVisible();
    }
  });
});

test("a key made on /connect before JavaScript loaded stays once it has, through a refresh of the page's data and “Skip to content”", async ({ page }) => {
  await signIn(page, freshEmail("early-connect"));
  await createList(page, { format: "Shopping", title: "Kitchen" });
  await page.goto("/connect?app=hark");
  await postByBrowser(page);
  const prompt = page.getByRole("region", { name: "Prompt for Hark, with your new key" });
  await expect(prompt).toBeVisible();
  const text = await prompt.textContent();
  await live(page);
  // Any change made in the header has React Router load the page's data again.
  const refreshed = page.waitForResponse((r) => r.request().method() === "GET" && new URL(r.url()).pathname === "/connect.data");
  await page.getByRole("button", { name: "Choose a color palette" }).click();
  await page.locator('#header-palette-options button[name="preset"]:not([aria-pressed="true"])').first().click();
  await refreshed;
  await skipToContent(page);
  await expect(prompt).toBeVisible();
  await expect(prompt).toHaveText(text!);
  await makeStale(page);
  await comeBack(page);
  await expectNoReload(page);
  await expect(prompt).toHaveText(text!);
});

test("a key made for one app never shows under another", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/connect?app=hark");
  await live(page);
  await page.getByText("Details and troubleshooting").click();
  await page.getByRole("button", { name: "Create a key for Hark" }).click();
  await expect(page.getByRole("region", { name: "Prompt for Hark, with your new key" })).toBeVisible();
  await page.getByRole("navigation", { name: "Pick your app" }).getByRole("link", { name: "Instinct" }).click();
  await expect(page.getByRole("button", { name: "Create a key for Instinct" })).toBeAttached();
  await expect(page.getByRole("region", { name: /with your new key/ })).toHaveCount(0);
  expect(await keysOnPage(page)).toHaveLength(0);
});
