import assert from "node:assert/strict";
import test from "node:test";
import { appSlug, pairPath } from "./share-paths.ts";
import { APP_IDS, SHARE_APPS } from "./sharing-apps.server.ts";
import { findPair, PAIRS, pairingLinks, pairFromSlug, pairPage, pairOptions } from "./pair-pages.server.ts";

const site = "https://sharelist.app";
const mcp = "https://mcp.sharelist.app/mcp";

// A URL is either a line on its own or a (possibly quoted) command argument.
const destinations = (text: string) => new Set(text.split(/[\s"]+/).filter((token) => /^https:\/\//.test(token)));

test("all 625 orders lead to 325 unique setup guides, including 25 same-app guides", () => {
  assert.equal(PAIRS.length, APP_IDS.length * (APP_IDS.length + 1) / 2);
  assert.equal(PAIRS.filter((p) => p.same).length, APP_IDS.length);
  assert.equal(PAIRS.filter((p) => p.manual.length).length, 94);
  assert.equal(PAIRS.filter((p) => p.tested).length, 21);
  for (const field of ["path", "title", "searchTitle", "intro"] as const) {
    assert.equal(new Set(PAIRS.map((p) => p[field])).size, 325, field);
  }
  const directory = pairingLinks();
  assert.equal(directory.length, PAIRS.length);
  for (const a of APP_IDS) {
    const targets = pairingLinks(a);
    assert.equal(targets.length, APP_IDS.length);
    for (const b of APP_IDS) {
      const pair = findPair(a, b)!;
      assert.equal(pair, findPair(b, a));
      assert.equal(pair, pairFromSlug(pair.slug));
      for (const slug of [a + "-and-" + b, appSlug(a) + "-and-" + appSlug(b)]) {
        assert.equal(pair, pairFromSlug(slug));
        assert.equal(pairOptions(pair, slug, new URLSearchParams()).swapped, pair.a !== a);
      }
      if (a === b) assert.equal(pairFromSlug("two-" + a + "-agents"), pair);
      assert.match(pair.path, /^\/share\/[a-z-]{3,64}$/);
      assert.ok(targets.some((p) => p.path === pairPath(pair, a !== pair.a)));
      assert.ok(directory.some((p) => p.path === pair.path));
      assert.ok((pair.searchTitle + " · ShareList").length <= 60, pair.searchTitle);
      assert.ok(pair.intro.length <= 165, pair.intro);
      assert.ok(pair.title.includes(SHARE_APPS[a].name));
      assert.doesNotMatch([pair.path, pair.title, pair.intro, pair.summary].join(" "), /cursor|expected moves|↗/i);
      if (pair.manual.length) assert.doesNotMatch(pair.title, /connect/i);
    }
  }
});

test("the 25 Grok Build pages use the new slugs and retain old role and friend links", () => {
  assert.equal(PAIRS.filter((p) => p.path.includes("grok-build")).length, 25);
  const pair = pairFromSlug("codex-and-cursor")!;
  assert.equal(pair.path, "/share/codex-and-grok-build");
  assert.equal(pair.title, "Connect Codex and Grok Build");
  for (const slug of ["codex-and-cursor", "cursor-and-codex", "grok-build-and-codex"]) {
    const query = new URLSearchParams("swap=1&mode=friends&codex=terminal");
    assert.deepEqual(pairOptions(pair, slug, query), { swapped: slug === "codex-and-cursor", mode: "friends", cli: true });
  }
  assert.equal(pairFromSlug("two-cursor-agents")!.path, "/share/two-grok-build-agents");
});

test("all personal, owner and guest views preserve order, provider links and private boundaries", () => {
  const unsafe = /lst_private|wk_private|private_ref|example\.org|@|%40/;
  for (const pair of PAIRS) {
    for (const swap of pair.same ? [false] : [false, true]) {
      const ids = swap ? [pair.b, pair.a] : [pair.a, pair.b];
      for (const mode of ["mine", "friends", "guest"] as const) {
        const url = new URL(pairPath(pair, swap, mode), site);
        const query = new URLSearchParams(url.search);
        const input = new URLSearchParams("email=someone%40example.org&ref=private_ref&list=lst_private&key=wk_private");
        for (const [k, v] of input) query.set(k, v);
        const page = pairPage(pair, query, site, mcp);
        assert.equal(page.mode, mode);
        assert.equal(page.guest, mode === "guest");
        assert.equal(page.swapped, swap);
        assert.deepEqual(page.apps.map((app) => app.id), ids);
        assert.doesNotMatch(JSON.stringify(page), unsafe);
        assert.equal(page.questions.length, 3);
        for (const { q, a } of page.questions) assert.ok(q.endsWith("?") && a.trim().length > 40);
        assert.equal(page.friendPath, pairPath(pair, swap, "guest"));
        assert.equal(!!page.invite, mode === "friends");
        if (page.invite) {
          const urls = destinations(page.invite);
          assert.ok(urls.has(site + page.friendPath));
          assert.ok(page.invite.includes(SHARE_APPS[ids[1]].name));
          assert.ok(SHARE_APPS[ids[1]].links.some(([, href]) => urls.has(href)));
          assert.doesNotMatch(page.invite, /\*\*|undefined|\/l\/lst_|\/invite\//);
          assert.equal(urls.has(mcp), !SHARE_APPS[ids[1]].manual);
        }
        for (const app of page.apps) {
          assert.equal(app.steps, "/connect?app=" + appSlug(app.id) + "#steps");
          const shown = [...app.help, ...(app.direct ? [app.direct] : [])].map(([, href]) => href);
          const expected = SHARE_APPS[app.id].links.map(([, href]) => href);
          assert.ok(shown.length && shown.every((href) => expected.includes(href)));
          if (app.id !== "codex") assert.deepEqual(shown.sort(), expected.sort());
          assert.equal(app.instructions.some((step) => destinations(step.value ?? "").has(mcp)), !app.manual);
          assert.equal(!!app.caveat, !app.manual && app.status !== "confirmed");
          if (app.manual) assert.equal(app.install, null);
        }
        const active = mode === "guest" ? [page.apps[1]] : page.apps;
        assert.equal(!!page.check.question, active.some((app) => !app.manual && app.id !== "wabi"));
      }
    }
  }
});

test("terminal setup survives the friend link and copies commands only for the right app", () => {
  const pair = findPair("codex", "cursor")!;
  const query = new URLSearchParams("mode=friends&swap=1&codex=terminal");
  const page = pairPage(pair, query, site, mcp);
  const lines = new Set(page.invite?.split("\n"));
  assert.ok(lines.has("codex mcp add sharelist --url " + mcp));
  assert.ok(lines.has("codex mcp login sharelist"));
  assert.doesNotMatch(page.invite!, /cursor:\/\/|Grok Build/);
  const guest = pairPage(pair, new URL(page.friendPath, site).searchParams, site, mcp);
  assert.equal(guest.guest && guest.cli && guest.swapped, true);
  assert.equal(guest.apps[1].id, "codex");
});

test("unknown, private and unpublished choices have no pair page", () => {
  for (const bad of ["other", "none", "msgblast", "constructor", "__proto__", "./codex", "", "toString", "foo-and-bar"]) {
    assert.equal(findPair(bad, "codex"), undefined);
    assert.equal(pairFromSlug(`${bad}-and-codex`), undefined);
    assert.equal(pairFromSlug(`two-${bad}-agents`), undefined);
  }
  assert.equal(pairFromSlug("codex-and-cursor-and-chatgpt"), undefined);
});
