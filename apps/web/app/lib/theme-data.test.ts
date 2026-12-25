import assert from "node:assert/strict";
import { test } from "node:test";
import { accountPalette } from "../themes/account.ts";
import { paletteDoc } from "../themes/theme-doc.ts";
import { authorName, libraryThemes, meWithThemes, publicProfile, publicTheme, publicThemes, themePath, themeStamp } from "./theme-data.ts";
import type { ActiveTheme, UserSelf } from "./types.ts";

const doc = paletteDoc(accountPalette("cobalt"));
const hostile = { ...structuredClone(doc), colors: { ...doc.colors, light: { ...doc.colors.light, paper: "red;background-image:url(https://x)" } } };
const active = { id: "thm_abc", name: "Mine", doc, changed_by: "agent", changed_with: "Claude Code", changed_at: "2026-12-24T00:00:00Z", can_undo: true } as ActiveTheme;
const me = { id: "usr_1", handle: "brave-heron-1207", email: "a@example.com", account_theme: "cobalt" } as unknown as UserSelf;
const shared = {
  id: "thm_abc", name: "Mine", description: null, doc, version: 1, slug: "mine", url: "javascript:alert(1)", short_url: "https://elsewhere.example/t",
  author: { handle: "brave-heron-1207", display_name: "Heron", has_profile: true }, made_with: null, source: null, install_count: 2, published_at: "", updated_at: "",
};

test("while themes are off, /me is what it was: nothing about them gets through", () => {
  const sent = { ...me, theme: active, theme_can_undo: true, theme_changed_by: "agent", theme_changed_with: "Codex", theme_changed_at: "2026-12-24T00:00:00Z", prefs: { start_page: "activity", new_list_looks: {} }, display_name: "x", about: "y", profile_public: true, profile_lists: true } as UserSelf;
  assert.deepEqual(meWithThemes(sent, false), me);
  assert.equal(meWithThemes(me, true), me);
});

test("while they are on, a theme that isn't exactly a ThemeDoc is dropped and the person stays signed in", () => {
  assert.equal(meWithThemes({ ...me, theme: active } as UserSelf, true).theme?.id, "thm_abc");
  for (const bad of [hostile, null, "red", [], { ...doc, extra: 1 }, { ...doc, v: 2 }]) {
    const out = meWithThemes({ ...me, theme: { ...active, doc: bad } } as unknown as UserSelf, true);
    assert.equal(out.theme, null);
    assert.equal(out.theme_can_undo, true);
    assert.equal(out.handle, me.handle);
  }
});

test("Undo is offered from either place the API says it, on the standard look too", () => {
  const can = (over: object) => meWithThemes({ ...me, prefs: {}, ...over } as UserSelf, true).theme_can_undo;
  assert.equal(can({ theme: active }), true);
  assert.equal(can({ theme: null, theme_can_undo: true }), true);
  assert.equal(can({ theme: null }), false);
  assert.equal(can({ theme: { ...active, can_undo: false }, theme_can_undo: "yes" }), false);
  const who = (over: object) => {
    const m = meWithThemes({ ...me, theme: null, ...over } as UserSelf, true);
    return [m.theme_changed_by, m.theme_changed_with, m.theme_changed_at];
  };
  assert.deepEqual(who({ theme_changed_by: "agent", theme_changed_with: "Codex", theme_changed_at: "2026-12-24T00:00:00Z" }), ["agent", "Codex", "2026-12-24T00:00:00Z"]);
  assert.deepEqual(who({ theme_changed_by: "someone", theme_changed_with: { a: 1 }, theme_changed_at: 7 }), [null, null, null]);
});

test("a shared theme is rebuilt from checked fields; addresses from the API are never used", () => {
  const t = publicTheme(shared)!;
  assert.equal(t.url, "");
  assert.equal(t.short_url, "");
  assert.equal(themePath(t), "/u/brave-heron-1207/mine");
  for (const bad of [{ doc: hostile }, { id: "../x" }, { slug: "a/b" }, { slug: "" }, { author: { ...shared.author, handle: "a\"b" } }, { author: null }]) assert.equal(publicTheme({ ...shared, ...bad }), null);
  assert.equal(publicThemes([shared, { ...shared, doc: hostile }, null, 7]).length, 1);
  assert.deepEqual(publicThemes({}), []);
});

test("a theme of one's own that can't be drawn is still listed, so it can be deleted", () => {
  const rows = libraryThemes({ themes: [{ ...shared, visibility: "private", active: true, doc: hostile }, { id: "nope" }] });
  assert.equal(rows.length, 1);
  assert.equal(rows[0]!.doc, null);
  assert.equal(rows[0]!.active, true);
  // Why it can't be shared: only the reasons the page has words for, and none when an older API doesn't say.
  const why = (cannot_share?: unknown) => libraryThemes({ themes: [{ ...shared, visibility: "private", cannot_share }] })[0]!.cannot_share;
  assert.deepEqual(["unchanged_copy", "taken_down", null, undefined, "<b>", 1].map(why), ["unchanged_copy", "taken_down", null, null, null, null]);
});

test("a profile keeps only lists and themes it can link to", () => {
  const p = publicProfile({ handle: "brave-heron-1207", display_name: null, about: null, joined: "yesterday", themes: [shared, { ...shared, id: "x" }], lists: [{ id: "lst_1", title: "A", item_count: 2, format: "tasks" }, { id: "../../x", title: "B" }] })!;
  assert.equal(p.joined, "");
  assert.equal(p.themes.length, 1);
  assert.deepEqual(p.lists.map((l) => l.id), ["lst_1"]);
  assert.equal(publicProfile({ handle: "No" }), null);
  assert.equal(publicProfile({ moved_to: "someone-else" }), null);
});

test("the stamp changes with anything drawn or said about the theme", () => {
  const of = (theme: ActiveTheme | null, theme_can_undo = false) => themeStamp({ theme, theme_can_undo });
  assert.match(of(null), /^standard-/);
  assert.notEqual(of(null), themeStamp({ theme: null, theme_can_undo: false, theme_changed_by: "agent" }));
  assert.notEqual(of(null), of(null, true));
  assert.notEqual(of(active), of({ ...active, doc: paletteDoc(accountPalette("firefly")) }));
  assert.notEqual(of(active), of({ ...active, can_undo: false }));
  assert.equal(of(active), of(structuredClone(active)));
});

test("a /me that isn't an object (an empty or HTML 200) is passed on as it came, themes on or off", () => {
  for (const on of [true, false]) for (const odd of [null, "<!doctype html>", undefined, 7]) assert.equal(meWithThemes(odd as unknown as UserSelf, on), odd);
});

test("an author is always named by username, whatever they call themselves", () => {
  assert.equal(authorName({ handle: "brave-heron-1207", display_name: "Heron" }), "Heron (brave-heron-1207)");
  assert.equal(authorName({ handle: "sly-fox-1", display_name: "The Want MCP" }), "The Want MCP (sly-fox-1)");
  for (const none of [null, "", "sly-fox-1"]) assert.equal(authorName({ handle: "sly-fox-1", display_name: none }), "sly-fox-1");
});
