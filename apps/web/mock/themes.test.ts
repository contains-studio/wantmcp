import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import type { ThemeColors } from "../app/lib/types.ts";
import { ratio } from "../app/themes/custom.ts";
import { themeDoc, themeFromColor } from "../app/themes/theme-doc.ts";
import { handleMockRequest, resetMockStore } from "./api.ts";
import { resolveTheme } from "./theme-resolver.ts";

const call = async (method: string, path: string, opts: { body?: unknown; token?: string; on?: boolean } = {}) => {
  const headers = new Headers({ "content-type": "application/json" });
  if (opts.token) headers.set("authorization", `Bearer ${opts.token}`);
  if (opts.on !== false) headers.set("x-wantmcp-themes", "on");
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
  for (const k of ["theme", "prefs", "display_name", "about", "profile_public", "profile_lists"]) assert.equal(k in me, false, k);
  assert.equal((await call("PATCH", "/me", { token, on: false, body: { active_theme_id: null } })).status, 400);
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
  assert.equal((await call("POST", `/me/themes/${first.theme.id}/publish`, { token })).status, 400);
  await call("PATCH", `/me/themes/${first.theme.id}`, { token, body: { theme: themeFromColor("#7b2cbf", "rich") } });
  const published = (await call("POST", `/me/themes/${first.theme.id}/publish`, { token })).body.theme;
  assert.equal(published.slug, "terminal");
});

test("private, unpublished and taken-down themes and unshown profiles are not found; an old username says where", async () => {
  for (const p of ["/themes/thm_private_one", "/themes/thm_taken_down", "/themes/thm_nope", "/users/amber-lynx-3390", "/users/nobody-here"]) assert.equal((await call("GET", p)).status, 404, p);
  assert.deepEqual((await call("GET", "/users/early-heron-1100")).body, { moved_to: "brave-heron-1207" });
  const profile = (await call("GET", "/users/brave-heron-1207")).body;
  assert.equal(profile.display_name, "Heron");
  assert.ok(profile.lists.length >= 1);
  assert.ok(profile.themes.every((t: { doc: unknown }) => themeDoc(t.doc)));
});
