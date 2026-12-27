import assert from "node:assert/strict";
import test from "node:test";
import { APP_IDS, SHARE_APPS } from "./sharing-apps.server.ts";
import { contentFor, findPair, PAIRS, PAIR_BATCHES, pairingLinks, pairFromSlug, pairPage, pairPath } from "./pair-pages.server.ts";

const site = "https://sharelist.app";
const mcp = "https://mcp.sharelist.app/mcp";

test("one guide covers both directions of all 625 app combinations, including 25 same-app guides", () => {
  assert.equal(PAIRS.length, APP_IDS.length * (APP_IDS.length + 1) / 2);
  assert.equal(PAIRS.filter((p) => p.same).length, APP_IDS.length);
  const keys = PAIR_BATCHES.flatMap(Object.keys);
  assert.deepEqual(keys.sort(), PAIRS.map((p) => p.key).sort());
  assert.equal(new Set(PAIRS.map((p) => p.path)).size, 325);
  assert.equal(new Set(PAIRS.map((p) => p.searchTitle)).size, 325);
  const directory = pairingLinks();
  assert.equal(directory.length, PAIRS.length);
  for (const a of APP_IDS) {
    const targets = pairingLinks(a);
    assert.equal(targets.length, APP_IDS.length);
    for (const b of APP_IDS) {
      const pair = findPair(a, b)!;
      assert.equal(pair, findPair(b, a));
      assert.equal(pair, pairFromSlug(`${a}-and-${b}`));
      assert.equal(pair, pairFromSlug(pair.slug));
      assert.match(pair.path, /^\/share\/[a-z-]{3,64}$/);
      assert.ok(targets.some((p) => p.path === pairPath(pair, a !== pair.a)));
      assert.ok(directory.some((p) => p.path === pair.path));
      assert.ok(`${pair.searchTitle} · ShareList`.length <= 60);
      assert.ok(pair.title.includes(SHARE_APPS[a].name));
    }
  }
});

test("all 650 private starter lists use original titles, prompts, items and illustrative results", () => {
  const seen = new Map<string, string>();
  function check(field: string, text: string, min: number, max: number) {
    const normalized = text.toLowerCase().replace(/\s+/g, " ").trim();
    assert.equal(text, text.trim().replace(/\s+/g, " "), field);
    assert.ok(text.length >= min && text.length <= max, `${field} length ${text.length}: ${text}`);
    assert.doesNotMatch(text, /https?:\/\/|(?:wk|ak)_[a-z0-9]|↗|TODO\b|placeholder text/i);
    assert.ok(!seen.has(normalized), `${field} repeats ${seen.get(normalized)}: ${text}`);
    seen.set(normalized, field);
  }
  for (const pair of PAIRS) {
    const { intro, friends, mine, faq } = contentFor(pair);
    assert.ok(pair.lead === "mine" || pair.lead === "friends", pair.key);
    const first = intro.indexOf(SHARE_APPS[pair.a].name);
    const second = intro.indexOf(SHARE_APPS[pair.b].name, first + 1);
    assert.ok(first >= 0 && (pair.same || second > first), `${pair.key} introduces its apps in order`);
    check(pair.key, intro, 95, 155);
    check(pair.key, faq[0], 15, 170);
    check(pair.key, faq[1], 75, 260);
    assert.ok(faq[0].endsWith("?"));
    for (const sample of [friends, mine]) {
      check(pair.key, sample.title, 3, 50);
      check(pair.key, sample.result, 45, 205);
      assert.ok(["tasks", "shopping", "research"].includes(sample.format));
      assert.equal(sample.items.length, 2);
      assert.equal(sample.prompts.length, 2);
      for (const item of sample.items) {
        check(pair.key, item, 3, 90);
        if (sample.format === "research") assert.ok(item.endsWith("?"), item);
      }
      for (const task of sample.prompts) check(pair.key, task, 40, 235);
    }
  }
  assert.equal(seen.size, 325 * 15);
});

test("the two roles keep the correct provider links and usable prompts when the owner swaps apps", () => {
  for (const pair of PAIRS) {
    for (const swap of [false, true]) {
      const q = new URLSearchParams("email=someone%40example.org&ref=secret&list=lst_private&key=wk_private");
      if (swap) q.set("swap", "1");
      const page = pairPage(pair, q, site, mcp);
      assert.equal(page.guest, false);
      assert.equal(page.questions.length, 3);
      for (const { q, a } of page.questions) assert.ok(q.endsWith("?") && a.trim().length > 40);
      const ids = swap ? [pair.b, pair.a] : [pair.a, pair.b];
      const url = new URL(page.friendPath, site);
      assert.equal(url.pathname, pair.path);
      assert.equal(url.hash, "#friends");
      assert.equal(url.searchParams.get("view"), "friend");
      assert.equal(url.searchParams.has("swap"), swap && !pair.same);
      assert.equal(page.friendPath, pairPath(pair, swap, true) + "#friends");
      for (const path of [page.friendPath, page.ownerPath, page.reversePath, page.plannerPath]) {
        assert.doesNotMatch(path, /lst_private|wk_private|secret|example.org|@|%40/);
      }
      const guest = pairPage(pair, url.searchParams, site, mcp);
      assert.equal(guest.guest, true);
      assert.deepEqual(guest.apps, page.apps);
      for (const [i, app] of page.apps.entries()) {
        const id = ids[i];
        assert.equal(app.id, id);
        assert.deepEqual(app.links, SHARE_APPS[id].links);
        assert.equal(app.steps, `/connect?app=${id}#steps`);
        for (const sample of [page.friends, page.mine]) {
          const request = sample.requests[i];
          if (id === "wabi") assert.equal(request, null);
          else {
            assert.ok(request);
            assert.ok(request.includes(sample.prompts[i]));
            assert.ok(!request.includes(sample.result));
            if (app.manual) assert.ok(!request.includes("In ShareList, open"));
            else {
              assert.ok(request.includes(sample.title));
              assert.ok(request.includes(sample.items[i]));
              if (i === 1) assert.ok(request.includes(sample.items[0]));
            }
          }
        }
      }
    }
  }
});

test("unknown, private and unpublished choices have no pair page", () => {
  for (const bad of ["other", "none", "msgblast", "constructor", "__proto__", "./codex", "", "toString", "foo-and-bar"]) {
    assert.equal(findPair(bad, "codex"), undefined);
    assert.equal(pairFromSlug(`${bad}-and-codex`), undefined);
    assert.equal(pairFromSlug(`two-${bad}-agents`), undefined);
  }
  assert.equal(pairFromSlug("codex-and-cursor-and-chatgpt"), undefined);
});
