import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import type { ThemeColors } from "../app/lib/types.ts";
import { ratio } from "../app/themes/custom.ts";
import { themeDoc, themeFromColor } from "../app/themes/theme-doc.ts";
import { handleMockRequest, resetMockStore } from "./api.ts";
import { resolveTheme } from "./theme-resolver.ts";

const call = async (method: string, path: string, opts: { body?: unknown; token?: string; on?: boolean; paused?: boolean } = {}) => {
  const headers = new Headers({ "content-type": "application/json" });
  if (opts.token) headers.set("authorization", `Bearer ${opts.token}`);
  if (opts.on !== false) headers.set("x-sharelist-themes", "on");
  if (opts.paused) headers.set("x-sharelist-sharing", "paused");
  const res = await handleMockRequest(new Request(`http://mock/v1${path}`, { method, headers, body: opts.body === undefined ? undefined : JSON.stringify(opts.body) }));
  return { status: res.status, body: res.status === 204 ? null : ((await res.json()) as any) };
};
const signIn = async (email: string) => {
  await call("POST", "/auth/code", { body: { email } });
  return (await call("POST", "/auth/verify", { body: { email, code: "123456" } })).body.token as string;
};
beforeEach(() => resetMockStore());

const promise = (c: ThemeColors) => {
  for (const on of [c.paper, c.card, c.sunk]) {
    assert.ok(ratio(c.ink, on) >= 7);
    assert.ok(ratio(c.ink_2, on) >= 4.5);
    assert.ok(ratio(c.ink_3, on) >= 4.5);
  }
  for (const on of [c.paper, c.card, c.accent_soft]) assert.ok(ratio(c.accent, on) >= 4.5, `accent ${c.accent} on ${on}`);
  assert.ok(ratio(c.on_accent, c.accent) >= 4.5);
  assert.ok(ratio(c.line_strong, c.paper) >= 3);
};

test("the resolver keeps the contrast promise for whatever colors come in", () => {
  let x = 7;
  const any = () => `#${((x = (x * 1103515245 + 12345) & 0x7fffffff) % 0xffffff).toString(16).padStart(6, "0")}`;
  for (let i = 0; i < 400; i++) {
    const { doc } = resolveTheme({ light: { paper: any(), ink: any(), accent: any() }, ...(i % 2 ? { dark: { paper: any(), ink: any(), accent: any(), ink_3: any(), accent_soft: any(), card: any() } } : {}) });
    assert.ok(themeDoc(doc));
    promise(doc.colors.light);
    promise(doc.colors.dark);
  }
});

test("input is strict: a typo, a word or a function is refused by name", () => {
  for (const [theme, says] of [
    [{}, /light or dark/],
    [{ light: { paper: "#fff", ink: "#000" } }, /light\.accent is required/],
    [{ light: { paper: "red", ink: "#000", accent: "#00f" } }, /light\.paper must be a hex/],
    [{ light: { paper: "#fff", ink: "#000", accent: "#00f", papre: "#fff" } }, /light\.papre is not part/],
    [{ light: { paper: "#fff", ink: "#000", accent: "#00f" }, css: "x" }, /theme\.css is not part/],
    [{ light: { paper: "#fff", ink: "#000", accent: "#00f" }, type: { display: "comic" } }, /type\.display must be one of/],
  ] as const)
    assert.throws(() => resolveTheme(theme), says);
});

test("switched off, no route exists and /me says nothing new", async () => {
  const token = await signIn("off@example.com");
  for (const [m, p] of [["GET", "/me/themes"], ["POST", "/me/themes"], ["POST", "/me/theme/undo"], ["GET", "/themes"], ["GET", "/themes/thm_terminal"], ["GET", "/users/brave-heron-1207"], ["POST", "/themes/thm_terminal/install"]] as const)
    assert.equal((await call(m, p, { token, on: false, ...(m === "POST" ? { body: {} } : {}) })).status, 404, `${m} ${p}`);
  const me = (await call("GET", "/me", { token, on: false })).body;
  for (const k of ["theme", "theme_can_undo", "theme_changed_by", "theme_changed_with", "theme_changed_at", "prefs", "display_name", "about", "profile_public", "profile_lists"]) assert.equal(k in me, false, k);
  // Fields it doesn't know are passed over.
  assert.equal((await call("PATCH", "/me", { token, on: false, body: { active_theme_id: null, display_name: "X", profile_public: true } })).status, 200);
  const later = (await call("GET", "/me", { token })).body;
  assert.equal(later.display_name, null);
  assert.equal(later.profile_public, false);
});

test("making, switching, undoing and picking a built-in palette", async () => {
  const token = await signIn("make@example.com");
  assert.equal((await call("GET", "/me", { token })).body.theme, null);
  const a = await call("POST", "/me/themes", { token, body: { name: "One", theme: themeFromColor("#0a6fe0", "soft") } });
  assert.equal(a.status, 201);
  assert.equal(a.body.theme.active, true);
  await call("POST", "/me/themes", { token, body: { name: "Two", theme: themeFromColor("#c0582b", "rich") } });
  assert.equal((await call("GET", "/me", { token })).body.theme.name, "Two");
  assert.equal((await call("POST", "/me/theme/undo", { token })).body.theme.name, "One");
  assert.equal((await call("GET", "/me", { token })).body.theme.can_undo, false);
  const spent = await call("POST", "/me/theme/undo", { token });
  assert.deepEqual([spent.status, spent.body.error.code], [409, "conflict"]);
  const cobalt = (await call("PATCH", "/me", { token, body: { account_theme: "cobalt" } })).body;
  assert.equal(cobalt.theme.id, "builtin:cobalt");
  assert.equal((await call("POST", "/me/theme/undo", { token })).body.theme.name, "One");
});

test("installing copies once, credits the author, and an unchanged copy can't be republished", async () => {
  const token = await signIn("installer@example.com");
  const first = (await call("POST", "/themes/thm_terminal/install", { token, body: {} })).body;
  assert.equal(first.already_installed, false);
  assert.equal(first.theme.source.author_handle, "amber-lynx-3390");
  const again = (await call("POST", "/themes/thm_terminal/install", { token, body: {} })).body;
  assert.equal(again.already_installed, true);
  assert.equal(again.theme.id, first.theme.id);
  assert.equal((await call("GET", "/themes/thm_terminal")).body.install_count, 2);
  assert.equal((await call("POST", `/me/themes/${first.theme.id}/publish`, { token })).status, 403);
  // Said beforehand, and before a pause, which will end.
  assert.equal(first.theme.cannot_share, "unchanged_copy");
  assert.equal((await call("POST", `/me/themes/${first.theme.id}/publish`, { token, paused: true })).status, 403);
  // A copy of the copy is still someone else's.
  const copy = (await call("POST", "/me/themes", { token, body: { name: "Copy", theme: { ...first.theme.doc.colors, type: first.theme.doc.type, shape: first.theme.doc.shape }, source_theme_id: first.theme.id } })).body.theme;
  assert.equal(copy.source.id, "thm_terminal");
  assert.equal(copy.cannot_share, "unchanged_copy");
  const mine = (await call("PATCH", `/me/themes/${first.theme.id}`, { token, body: { theme: themeFromColor("#7b2cbf", "rich") } })).body.theme;
  assert.equal(mine.cannot_share, null);
  assert.equal((await call("POST", `/me/themes/${first.theme.id}/publish`, { token, paused: true })).status, 503);
  const published = (await call("POST", `/me/themes/${first.theme.id}/publish`, { token })).body.theme;
  assert.equal(published.slug, "terminal");
  assert.equal(published.cannot_share, null);
});

test("private, unpublished and taken-down themes and unshown profiles are not found; an old username says where", async () => {
  for (const p of ["/themes/thm_private_one", "/themes/thm_taken_down", "/themes/thm_nope", "/users/amber-lynx-3390", "/users/nobody-here"]) assert.equal((await call("GET", p)).status, 404, p);
  assert.deepEqual((await call("GET", "/users/early-heron-1100")).body, { moved_to: "brave-heron-1207" });
  // A theme by the old name is the theme, with where it is now.
  assert.match((await call("GET", "/users/early-heron-1100/themes/solar-desk")).body.url, /\/u\/brave-heron-1207\/solar-desk$/);
  const profile = (await call("GET", "/users/brave-heron-1207")).body;
  assert.equal(profile.display_name, "Heron");
  assert.ok(profile.lists.length >= 1);
  assert.ok(profile.themes.every((t: { doc: unknown }) => themeDoc(t.doc)));
});

test("going back to the standard look can be undone, and /me says so although it has no theme", async () => {
  const token = await signIn("standard@example.com");
  const first = (await call("GET", "/me", { token })).body;
  assert.deepEqual([first.theme_can_undo, first.theme_changed_by, first.theme_changed_with, first.theme_changed_at], [false, null, null, null]);
  await call("PATCH", "/me", { token, body: { account_theme: "cobalt" } });
  const me = (await call("PATCH", "/me", { token, body: { active_theme_id: null, account_theme: "stickerbook" } })).body;
  assert.equal(me.theme, null);
  assert.equal(me.theme_can_undo, true);
  assert.equal(me.theme_changed_by, "person");
  assert.ok(me.theme_changed_at);
  assert.equal((await call("POST", "/me/theme/undo", { token })).body.theme.id, "builtin:cobalt");
});

test("sharing paused: nothing shared can be read, used or published; one's own library and Stop sharing still work", async () => {
  const token = await signIn("paused@example.com");
  const theme = themeFromColor("#0a6fe0", "soft");
  const own = (await call("POST", "/me/themes", { token, paused: true, body: { name: "Own", theme } })).body.theme;
  for (const [m, p, body] of [
    ["GET", "/themes"], ["GET", "/themes/thm_terminal"], ["GET", "/themes/thm_nope"], ["GET", "/users/brave-heron-1207"], ["GET", "/users/brave-heron-1207/themes/solar-desk"],
    ["POST", "/themes/thm_terminal/install", {}], ["POST", `/me/themes/${own.id}/publish`, {}], ["POST", "/me/themes", { name: "From", theme, source_theme_id: "thm_terminal" }],
  ] as const) {
    const res = await call(m, p, { token, paused: true, body });
    assert.deepEqual([res.status, res.body.error.code], [503, "unavailable"], `${m} ${p}`);
  }
  await call("POST", `/me/themes/${own.id}/publish`, { token });
  const off = await call("POST", `/me/themes/${own.id}/unpublish`, { token, paused: true });
  assert.deepEqual([off.status, off.body.theme.visibility, off.body.theme.published_at], [200, "private", null]);
  assert.equal((await call("PATCH", "/me", { token, paused: true, body: { active_theme_id: null } })).status, 200);
});

test("who made a theme is said only as far as they are public", async () => {
  const token = await signIn("quiet@example.com");
  const own = (await call("POST", "/me/themes", { token, body: { name: "Quiet", theme: themeFromColor("#0a6fe0", "soft") } })).body.theme;
  await call("POST", `/me/themes/${own.id}/publish`, { token });
  await call("PATCH", "/me", { token, body: { display_name: "Robin" } });
  assert.equal((await call("GET", `/themes/${own.id}`)).body.author.display_name, null);
  await call("PATCH", "/me", { token, body: { profile_public: true } });
  assert.equal((await call("GET", `/themes/${own.id}`)).body.author.display_name, "Robin");

  const other = await signIn("other@example.com");
  await call("POST", `/themes/${own.id}/install`, { token: other, body: {} });
  await call("POST", `/me/themes/${own.id}/unpublish`, { token });
  const [copy] = (await call("GET", "/me/themes", { token: other })).body.themes;
  assert.deepEqual(copy.source, { id: own.id, name: "Quiet", author_handle: null, available: false });
});

test("a username given up points on only for someone who is public", async () => {
  const token = await signIn("mover@example.com");
  const old = (await call("GET", "/me", { token })).body.handle;
  await call("PATCH", "/me", { token, body: { handle: "mover-two" } });
  assert.equal((await call("GET", `/users/${old}`)).status, 404);
  await call("PATCH", "/me", { token, body: { profile_public: true } });
  assert.deepEqual((await call("GET", `/users/${old}`)).body, { moved_to: "mover-two" });
  const other = await signIn("wants-it@example.com");
  const res = await call("PATCH", "/me", { token: other, body: { handle: old } });
  assert.deepEqual([res.status, res.body.error.message], [409, "That handle is taken"]);
});

test("the look for new lists changes one kind at a time", async () => {
  const token = await signIn("looks@example.com");
  const set = async (new_list_looks: unknown) => (await call("PATCH", "/me", { token, body: { prefs: { new_list_looks } } })).body.prefs.new_list_looks;
  assert.deepEqual(await set({ shopping: "board" }), { shopping: "board" });
  assert.deepEqual(await set({ tasks: "today" }), { shopping: "board", tasks: "today" });
  assert.deepEqual(await set({ shopping: null }), { tasks: "today" });
  assert.deepEqual(await set(null), {});
});

test("a full library is a limit, not a mistake", async () => {
  const token = await signIn("full@example.com");
  const theme = themeFromColor("#0a6fe0", "soft");
  for (let i = 0; i < 50; i++) await call("POST", "/me/themes", { token, body: { name: `T${i}`, theme, apply: false } });
  const res = await call("POST", "/me/themes", { token, body: { name: "One more", theme } });
  assert.deepEqual([res.status, res.body.error.code], [429, "rate_limited"]);
});

test("a shared theme never becomes someone else's unchanged one: an edit is refused, and an undo makes it private", async () => {
  const token = await signIn("remixer@example.com");
  const { theme } = (await call("POST", "/themes/thm_terminal/install", { token, body: {} })).body;
  const same = { ...theme.doc.colors, type: theme.doc.type, shape: theme.doc.shape };
  await call("PATCH", `/me/themes/${theme.id}`, { token, body: { theme: themeFromColor("#7b2cbf", "rich") } });
  assert.equal((await call("POST", `/me/themes/${theme.id}/publish`, { token })).status, 200);
  assert.equal((await call("PATCH", `/me/themes/${theme.id}`, { token, body: { name: "Mine", theme: same } })).status, 403);
  const undone = await call("POST", "/me/theme/undo", { token });
  assert.deepEqual([undone.status, undone.body.made_private, undone.body.theme.name], [200, true, "Terminal"]);
  const now = (await call("GET", "/me/themes", { token })).body.themes[0];
  assert.deepEqual([now.name, now.visibility], ["Terminal", "private"]);
});

test("what strangers read holds no web address and nothing invisible", async () => {
  const token = await signIn("words@example.com");
  for (const about of ["see example.shop", "https://x", "ｅｘａｍｐｌｅ.com"]) {
    const res = await call("PATCH", "/me", { token, body: { about } });
    assert.equal(res.status, 400, about);
    assert.match(res.body.error.message, /^about /);
  }
  assert.equal((await call("PATCH", "/me", { token, body: { display_name: "Ro\u200bbin" } })).body.display_name, "Robin");
});
