import assert from "node:assert/strict";
import test from "node:test";
import { GUIDE_FRAME, assistantSource, guideView, isGuideAction, measurement, measureGuideAction, publicReferrer, type GuideAction } from "./guide-analytics.ts";
import { guideFrame, guideMeasurementId } from "./guide-frame.ts";
import { APP_IDS } from "./sharing-apps.server.ts";
import { PAIRS, pairPage } from "./pair-pages.server.ts";

const site = "https://sharelist.app";
const id = "G-ABC1234567";
const fixture = "G-TEST123ABC";

test("all 625 app orders share 325 canonical page names, including friend views", () => {
  const paths = new Set<string>();
  const orders = new Set<string>();
  for (const pair of PAIRS) {
    for (const swap of pair.same ? [false] : [false, true]) {
      for (const guest of [false, true]) {
        const query = new URLSearchParams("token=wk_private&list=lst_private&email=nobody@example.com");
        if (guest) query.set("view", "friend");
        if (swap) query.set("swap", "1");
        const data = pairPage(pair, query, site, "https://mcp.sharelist.app/mcp");
        const view = guideView("routes/share", data)!;
        const { params } = measurement(view, { event: "page_view" }, "");
        assert.deepEqual(params, {
          page_location: site + pair.path, page_title: pair.title, page_referrer: "",
          content_group: pair.same ? "same_app" : "pair", first_app: swap ? pair.b : pair.a,
          second_app: swap ? pair.a : pair.b, guide_view: guest ? "friend" : "owner",
        });
        paths.add(params.page_location);
        orders.add(JSON.stringify([params.first_app, params.second_app]));
      }
    }
  }
  assert.equal(paths.size, 325);
  assert.equal(orders.size, 625);
});

test("the public catalog allows only named setup choices and known controls", () => {
  for (const app of APP_IDS) {
    assert.ok(isGuideAction({ event: "guide_setup", app }));
    const path = "/share/" + app;
    assert.equal(guideView("routes/share", { kind: "planner", primary: { id: app }, path, title: "Sharing" })?.first, app);
  }
  for (const invalid of [null, {}, { event: "wk_private" }, { event: "guide_prompt_copy", mode: "a name" },
      { event: "guide_setup", app: "personal" }, { event: "guide_setup", app: "__proto__" }]) {
    assert.equal(isGuideAction(invalid as GuideAction), false);
  }
  assert.equal(guideView("routes/home", {})?.path, "/");
  assert.equal(guideView("routes/home", { accountDeleted: true }), null);
  assert.equal(guideView("routes/for", {})?.path, "/for");
  assert.equal(guideView("routes/share-pairs", {})?.path, "/share/pairs");
  assert.equal(guideView("routes/share", { kind: "planner", path: "/share", title: "Sharing" })?.kind, "planner");
  const page = { path: "/for/a-guide", persona: { title: "A guide", index: true } };
  assert.equal(guideView("routes/for-persona", page)?.kind, "article");
  assert.equal(guideView("compare-page", { ...page, path: "/compare/todoist" })?.kind, "comparison");
  assert.equal(guideView("compare", { ...page, path: "/compare" })?.kind, "comparison");
  for (const route of ["app", "list", "invite", "claim", "connect", "login", "privacy", "settings", "workspace", "feedback"]) {
    assert.equal(guideView("routes/" + route, page), null);
  }
  assert.equal(guideView("routes/for-persona", { ...page, persona: { index: false } }), null);
  // Account themes and profiles are never eligible, whatever their loaders answer: usernames and theme ids stay here.
  for (const route of ["customize", "themes-community", "profile", "public-theme", "theme-short", "theme-change"]) {
    assert.equal(guideView("routes/" + route, page), null);
  }
  // Nor does a public page opened from one say so.
  for (const from of ["/u/brave-heron-1207/midnight-garden", "/t/thm_abc", "/app/customize?ask=anything"]) assert.equal(publicReferrer(site + from), "");
  assert.equal(guideView("routes/for-persona", { ...page, path: "/for/a-guide?key=private" }), null);
  assert.equal(guideView("routes/share", undefined), null);
  assert.equal(guideView("routes/share", { kind: "planner", path: "/share?token=private" }), null);
});

test("referral attribution keeps only known public origins", () => {
  assert.equal(assistantSource("?utm_source=ChatGPT.com&code=private"), "chatgpt.com");
  for (const value of ["private", "chatgpt.com/test", "claude.ai.invalid", "google.com", "nobody@example.com"]) {
    assert.equal(assistantSource("?utm_source=" + value), undefined);
  }
  assert.equal(publicReferrer("https://www.google.com/search?q=private#answer"), "https://google.com/");
  assert.equal(publicReferrer("https://chatgpt.com/c/123456?account=private"), "https://chatgpt.com/");
  assert.equal(publicReferrer("https://claude.ai/chat/abc"), "https://claude.ai/");
  for (const ref of ["https://mysubdomain.google.com", "https://google.com.evil.test", "file://google.com",
    "https://private.example.com", "https://sharelist.app/invite/id", "", "not a url"]) {
    assert.equal(publicReferrer(ref), "");
  }
});

test("the production tag cannot run on mocks, development workers, previews, alternate hosts or HTTP", () => {
  for (const origin of ["https://www.sharelist.app", "http://sharelist.app", "http://localhost:5190", "https://workspace.sharelist.app",
    "https://preview.workers.dev", "https://sharelist.app.example.com", "https://wantmcp.com"]) {
    assert.equal(guideMeasurementId(id, new URL(origin), false), null);
    assert.equal(guideMeasurementId(id, new URL(origin), true), null);
  }
  assert.equal(guideMeasurementId(id, new URL(site), false), id);
  assert.equal(guideMeasurementId(id, new URL(site), true), null);
  for (const value of [undefined, "", fixture, "UA-123", "G-TOO", "G-HELLO</script>", "G-abc123456"]) {
    assert.equal(guideMeasurementId(value, new URL(site), false), null);
  }
  assert.equal(guideMeasurementId(fixture, new URL("http://127.0.0.1:5190"), true), fixture);
  assert.equal(guideMeasurementId(fixture, new URL(site), true), null);
});

test("only a same-origin frame can load the isolated tag and it honors browser opt-outs", async () => {
  const frame = (override = {}, suffix = "", method = "GET", measurementId: string | null = id) => guideFrame(
    new Request(site + GUIDE_FRAME + suffix, { method, headers: {
      "User-Agent": "Mozilla/5.0", "Sec-Fetch-Dest": "iframe", "Sec-Fetch-Site": "same-origin", ...override,
    } }), measurementId,
  );
  for (const headers of [{ "Sec-Fetch-Dest": "document" }, { "Sec-Fetch-Site": "same-site" }, { "Sec-Fetch-Site": "cross-site" },
    { "Sec-GPC": "1" }, { DNT: "1" }, { "User-Agent": "Googlebot" }, { "x-sharelist-check": "1" }]) {
    assert.equal(frame(headers).status, 404);
  }
  assert.equal(frame({}, "?key=private").status, 404);
  assert.equal(frame({}, "", "POST").status, 404);
  assert.equal(frame({}, "", "GET", null).status, 404);
  const response = frame();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("Cache-Control")!, /no-store/);
  assert.equal(response.headers.get("Referrer-Policy"), "no-referrer");
  assert.match(response.headers.get("X-Robots-Tag")!, /noindex/);
  assert.equal(response.headers.get("Set-Cookie"), null);
  const csp = response.headers.get("content-security-policy")!;
  assert.match(csp, /frame-ancestors 'self'/);
  assert.doesNotMatch(csp, /unsafe-|doubleclick|googleadservices/);
  const html = await response.text();
  assert.match(html, /send_page_view:false/);
  assert.match(html, /ad_storage:'denied'/);
  assert.match(html, /cookie_expires:0/);
  assert.match(html, /allow_google_signals:false/);
  assert.ok(html.includes("gtag('set',settings)") && html.indexOf("gtag('set'") < html.indexOf("gtag('js'"));
  assert.ok(csp.includes("'nonce-" + html.match(/nonce="([^"]+)"/)![1] + "'"));
});

test("creation preserves form errors and redirects and reports only completed examples", async () => {
  const seen: unknown[] = [];
  const win = new EventTarget();
  win.addEventListener("sl-guide-event", (e) => seen.push((e as CustomEvent).detail));
  Object.defineProperty(globalThis, "window", { value: win, configurable: true });
  try {
    const failure = { error: "Not created", existing: "/l/lst_incomplete" };
    assert.equal(await measureGuideAction(async () => failure), failure);
    for (const [status, location] of [[302, "/login?next=/share"], [303, "/app"], [303, "/l/lst_partial"], [307, "/l/lst_test?new=1"],
      [303, "/l/lst_private?new=1&token=private"], [302, "/l/lst_sample?new=1"], [303, "/l/lst_example?new=1"]] as const) {
      const redirect = new Response(null, { status, headers: { Location: location } });
      await assert.rejects(measureGuideAction(async () => { throw redirect; }), (error: unknown) => error === redirect);
    }
    assert.equal(JSON.stringify(seen), '[{"event":"guide_list_created"},{"event":"guide_list_created"}]');
  } finally {
    Reflect.deleteProperty(globalThis, "window");
  }
});
