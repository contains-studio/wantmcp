/**
 * Mock account themes, sharing and profiles. Dark (every route "not found", nothing on /me) unless the request
 * carries `x-sharelist-themes: on`, as the server is with its launch switch off. `x-sharelist-sharing: paused` beside it is
 * the server's second switch: nothing shared can be read, used or published.
 */
import type { ActiveTheme, ListFormat, ListSummary, Prefs, Profile, PublicTheme, Theme, ThemeDoc, ThemeInput, UserSelf } from "../app/lib/types.ts";
import { ACCOUNT_PALETTES, accountPalette } from "../app/themes/account.ts";
import { paletteDoc, themeFromColor } from "../app/themes/theme-doc.ts";
import type { ListRow, Store, UserRow } from "./store.ts";
import { resolveTheme, ThemeInputError } from "./theme-resolver.ts";

interface ThemeRow {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  doc: ThemeDoc;
  version: number;
  public: boolean;
  slug: string | null;
  made_by: "person" | "agent";
  made_with: string | null;
  source: { id: string; name: string; author_id: string; doc: string } | null;
  /** Made by "Use this theme": asked for again, it is the same copy. */
  installed?: boolean;
  /** Taken down by the operator: out of every public route, and it can't be published again. */
  down?: boolean;
  created_at: string;
  updated_at: string;
  published_at: string | null;
}
interface Was { active: string | null; palette: UserSelf["account_theme"]; doc: ThemeDoc | null; made_by?: ThemeRow["made_by"]; made_with?: string | null }
interface Settings {
  active: string | null;
  by: "person" | "agent";
  with: string | null;
  /** Null: never changed. */
  at: string | null;
  undo: Was | null;
  prefs: Prefs;
  display_name: string | null;
  about: string | null;
  profile_public: boolean;
  profile_lists: boolean;
}

interface Helpers {
  nowIso(): string;
  newId(prefix: string): string;
  requireSession(c: unknown): { kind: "user"; user: UserRow };
  notFound(what?: string): Error;
  invalid(what: string): Error;
  conflict(what: string): Error;
  forbidden(what?: string): Error;
  limited(what: string): Error;
  paused(what: string): Error;
  created(v: unknown): unknown;
  text(field: string, v: unknown, max: number, required?: boolean): string;
  listSummary(l: ListRow, c: null): ListSummary;
  vis(l: ListRow): string;
  noContent: symbol;
  webUrl: string;
  /** The slow answers callers gave up on since this was last asked. */
  givenUp(): string[];
}
type Ctx = { req: Request; url: URL; caller: { kind: string; user: UserRow } | null; params: string[]; body: Record<string, unknown> };
type Route = (method: string, path: string, handler: (ctx: Ctx) => unknown) => void;

const MAX = 50;

const TAKEN_DOWN = "ShareList took this theme down, so it can't be published again. You can still use it";
const PAUSED = "Sharing themes is paused for now. Nothing was changed; try again later";

export function registerThemeRoutes({ store, route, helpers: h }: { store: () => Store; route: Route; helpers: Helpers }) {
  let on = false;
  let sharing = true;
  let themes: ThemeRow[] = [];
  let settings = new Map<string, Settings>();
  let installs = new Map<string, Set<string>>();
  let gaveUp = new Map<string, string>();
  /** Documents served exactly as given, whatever they hold (tests of what the site does with a hostile one). */
  let raw = new Map<string, unknown>();

  const user = (id: string) => store().users.find((u) => u.id === id);
  const of = (u: UserRow): Settings => {
    let s = settings.get(u.id);
    if (!s) settings.set(u.id, (s = { active: null, by: "person", with: null, at: null, undo: null, prefs: { start_page: "lists", new_list_looks: {} }, display_name: null, about: null, profile_public: false, profile_lists: true }));
    return s;
  };
  const builtin = (u: UserRow) => accountPalette(u.account_theme);
  const served = (t: ThemeRow) => (raw.has(t.id) ? raw.get(t.id) : t.doc) as ThemeDoc;
  const live = (t: ThemeRow | undefined) => !!t && t.public && !t.down;

  function active(u: UserRow): ActiveTheme | null {
    const s = of(u);
    const t = s.active ? themes.find((x) => x.id === s.active) : undefined;
    const p = builtin(u);
    if (!t && p.id === "stickerbook") return null;
    return {
      ...(t ? { id: t.id, name: t.name, doc: served(t) } : { id: `builtin:${p.id}`, name: p.name, doc: paletteDoc(p) }),
      changed_by: s.by, changed_with: s.by === "agent" ? s.with : null, changed_at: s.at ?? u.created_at, can_undo: !!s.undo,
    };
  }

  /** Note what is on now, before changing it: one step back. */
  function change(u: UserRow, agent: string | null, to: () => void) {
    const s = of(u);
    const t = s.active ? themes.find((x) => x.id === s.active) : undefined;
    s.undo = { active: s.active, palette: u.account_theme, doc: t ? structuredClone(t.doc) : null, made_by: t?.made_by, made_with: t?.made_with };
    to();
    s.by = agent ? "agent" : "person";
    s.with = agent;
    s.at = h.nowIso();
  }

  const source = (t: ThemeRow): Theme["source"] => {
    if (!t.source) return null;
    const available = live(themes.find((x) => x.id === t.source!.id));
    // The name stays for the credit; whose it was does not.
    return { id: t.source.id, name: t.source.name, author_handle: available ? (user(t.source.author_id)?.handle ?? null) : null, available };
  };
  const count = (t: ThemeRow) => (live(t) ? (installs.get(t.id)?.size ?? 0) : 0);
  function out(t: ThemeRow): Theme {
    const u = user(t.owner_id)!;
    const shown = live(t);
    return {
      id: t.id, name: t.name, description: t.description, doc: served(t), version: t.version, visibility: t.public ? "public" : "private", slug: t.slug,
      url: shown ? `${h.webUrl}/u/${u.handle}/${t.slug}` : null, short_url: shown ? `${h.webUrl}/t/${t.id}` : null,
      made_by: t.made_by, made_with: t.made_by === "agent" ? t.made_with : null, source: source(t), install_count: count(t), active: of(u).active === t.id, cannot_share: cannotShare(t),
      created_at: t.created_at, updated_at: t.updated_at, published_at: t.public ? t.published_at : null,
    };
  }
  function publicOut(t: ThemeRow): PublicTheme {
    const u = user(t.owner_id)!, s = of(u), src = source(t);
    return {
      id: t.id, name: t.name, description: t.description, doc: served(t), version: t.version, slug: t.slug!, url: `${h.webUrl}/u/${u.handle}/${t.slug}`, short_url: `${h.webUrl}/t/${t.id}`,
      author: { handle: u.handle, display_name: s.profile_public ? s.display_name : null, has_profile: s.profile_public },
      made_with: t.made_by === "agent" ? t.made_with : null, source: src?.available ? src : null, install_count: count(t), published_at: t.published_at!, updated_at: t.updated_at,
    };
  }

  const words = (field: string, v: unknown, max: number, required = false): string => {
    // What nobody could see goes first (but not what joins an emoji), then any "word.word" is a web address ("Node.js" is not: no address ends in "js").
    const s = h.text(field, typeof v === "string" ? v.replace(/(?![\u200d\ufe0e\ufe0f\n\t])[\p{Cf}\p{Cc}]/gu, "") : v, max, required);
    if (/:\/\/|www\.|[\p{L}\p{N}\p{Extended_Pictographic}]\.(?!js(?![\p{L}\p{N}-]|\.[\p{L}\p{N}]))\p{L}{2,}/iu.test(s.normalize("NFKC"))) throw h.invalid(`${field} can't contain a link or a web address. If this isn't a web address, put a space after the dot.`);
    return s.replace(/\s+/g, " ").trim();
  };
  const resolve = (v: unknown) => {
    try {
      return resolveTheme(v);
    } catch (err) {
      if (err instanceof ThemeInputError) throw h.invalid(err.message);
      throw err;
    }
  };

  function make(u: UserRow, agent: string | null, p: { name: string; description?: string | null; doc: ThemeDoc; source?: ThemeRow["source"]; installed?: boolean; at?: string; id?: string }): ThemeRow {
    if (themes.filter((t) => t.owner_id === u.id).length >= MAX) throw h.limited(`You have ${MAX} themes, which is as many as an account can keep. Delete one to add another (themes.max_per_account)`);
    const now = p.at ?? h.nowIso();
    const t: ThemeRow = {
      id: p.id ?? h.newId("thm"), owner_id: u.id, name: p.name, description: p.description ?? null, doc: p.doc, version: 1, public: false, slug: null,
      made_by: agent ? "agent" : "person", made_with: agent, source: p.source ?? null, installed: p.installed, created_at: now, updated_at: now, published_at: null,
    };
    themes.unshift(t);
    return t;
  }
  /** Someone else's theme with nothing changed, whatever it is called. */
  const theirs = (t: ThemeRow, doc = t.doc) => {
    if (!t.source || t.source.author_id === t.owner_id) return false;
    const now = themes.find((x) => x.id === t.source!.id);
    return [t.source.doc, now && JSON.stringify(now.doc)].includes(JSON.stringify(doc));
  };
  const nameKey = (name: string) => name.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "") || name;
  /** Taken down itself, or the same as one of this person's that was: the same name and the same document. */
  const takenDown = (t: ThemeRow) => t.down || themes.some((x) => x.down && x.owner_id === t.owner_id && nameKey(x.name) === nameKey(t.name) && JSON.stringify(x.doc) === JSON.stringify(t.doc));
  /** Why publishing it as it is would be refused: said beforehand too. */
  function cannotShare(t: ThemeRow): Theme["cannot_share"] {
    if (t.public) return null;
    if (t.down) return "taken_down";
    if (theirs(t)) return "unchanged_copy";
    return takenDown(t) ? "taken_down" : null;
  }
  function publish(t: ThemeRow) {
    if (t.public) return;
    // Why this theme can't be shared comes before a pause, which will end.
    const why = cannotShare(t);
    if (why) throw h.forbidden(why === "taken_down" ? TAKEN_DOWN : "This is someone else's theme, unchanged. Change its colors, type or shape first, then publish it as your own; it keeps a credit to theirs");
    if (!sharing) throw h.paused(PAUSED);
    if (!t.slug) {
      const base = t.name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 36) || "theme";
      const taken = (s: string) => themes.some((x) => x.owner_id === t.owner_id && x.slug === s);
      t.slug = base;
      for (let n = 2; taken(t.slug) && themes.find((x) => x.slug === t.slug && x.owner_id === t.owner_id) !== t; n++) t.slug = `${base}-${n}`;
    }
    t.public = true;
    t.published_at ??= h.nowIso();
  }

  const mine = (u: UserRow, id: string) => {
    const t = themes.find((x) => x.id === id && x.owner_id === u.id);
    if (!t) throw h.notFound("Theme not found");
    return t;
  };
  /** Every route here is "not found" while the switch is off, before anything else is looked at. */
  const gated: Route = (method, path, handler) =>
    route(method, path, (ctx) => {
      if (!on) throw h.notFound(`No route for ${method} ${path}`);
      return handler(ctx);
    });

  /** The same, for what other people shared: closed as well while sharing is paused. */
  const open: Route = (method, path, handler) =>
    gated(method, path, (ctx) => {
      if (!sharing) throw h.paused(PAUSED);
      return handler(ctx);
    });
  /** Where a new theme started. Someone else's stays credited through any number of the person's own copies of it. */
  const startFrom = (u: UserRow, id: unknown): ThemeRow["source"] => {
    const from = themes.find((t) => t.id === id && (t.owner_id === u.id || live(t)));
    if (!from) throw h.notFound("Theme not found");
    if (from.owner_id !== u.id && !sharing) throw h.paused(PAUSED);
    if (from.owner_id === u.id && from.source && from.source.author_id !== u.id) return { ...from.source };
    return { id: from.id, name: from.name, author_id: from.owner_id, doc: JSON.stringify(from.doc) };
  };

  gated("GET", "/me/themes", ({ caller }) => {
    const { user: u } = h.requireSession(caller);
    return { themes: themes.filter((t) => t.owner_id === u.id).map(out), limit: MAX };
  });
  gated("POST", "/me/themes", ({ caller, body }) => {
    const { user: u } = h.requireSession(caller);
    const name = words("name", body.name, 40, true);
    const description = words("description", body.description, 160) || null;
    const { doc, adjusted } = resolve(body.theme);
    const t = make(u, null, { name, description, doc, source: body.source_theme_id == null ? null : startFrom(u, body.source_theme_id) });
    if (body.apply !== false) change(u, null, () => (of(u).active = t.id));
    return h.created({ theme: out(t), adjusted });
  });
  gated("PATCH", "/me/themes/{id}", ({ caller, params, body }) => {
    const { user: u } = h.requireSession(caller);
    const t = mine(u, params[0]!);
    const name = body.name !== undefined ? words("name", body.name, 40, true) : t.name;
    const description = body.description !== undefined ? words("description", body.description, 160) || null : t.description;
    let adjusted: string[] = [];
    if (body.theme !== undefined) {
      const r = resolve(body.theme);
      adjusted = r.adjusted;
      if (t.public && theirs(t, r.doc)) throw h.forbidden("This theme is public, and that would make it someone else's theme, unchanged. Keep a change of your own in it, or stop sharing it first");
      const set = () => {
        t.doc = r.doc;
        t.version++;
        t.made_by = "person";
        t.made_with = null;
      };
      const s = of(u);
      if (s.active === t.id) change(u, null, set);
      else {
        set();
        // Undo goes back to this theme as it now is, so the edit is never lost.
        if (s.undo?.active === t.id) Object.assign(s.undo, { doc: structuredClone(t.doc), made_by: t.made_by, made_with: t.made_with });
      }
    }
    Object.assign(t, { name, description, updated_at: h.nowIso() });
    return { theme: out(t), adjusted };
  });
  gated("DELETE", "/me/themes/{id}", ({ caller, params }) => {
    const { user: u } = h.requireSession(caller);
    const t = mine(u, params[0]!);
    const s = of(u);
    if (s.active === t.id) Object.assign(s, { active: null, undo: null, by: "person", with: null, at: h.nowIso() });
    if (s.undo?.active === t.id) s.undo = null;
    themes = themes.filter((x) => x !== t);
    return h.noContent;
  });
  gated("POST", "/me/themes/{id}/publish", ({ caller, params }) => {
    const t = mine(h.requireSession(caller).user, params[0]!);
    publish(t);
    return { theme: out(t) };
  });
  gated("POST", "/me/themes/{id}/unpublish", ({ caller, params }) => {
    const t = mine(h.requireSession(caller).user, params[0]!);
    t.public = false;
    return { theme: out(t) };
  });
  gated("POST", "/me/theme/undo", ({ caller }) => {
    const { user: u } = h.requireSession(caller);
    const s = of(u);
    if (!s.undo) throw h.conflict("There is nothing to undo: only the last change can be put back, once");
    const was = s.undo;
    const t = was.active ? themes.find((x) => x.id === was.active) : undefined;
    s.active = t ? t.id : null;
    u.account_theme = was.palette;
    const shared = t?.public;
    if (t && was.doc && JSON.stringify(was.doc) !== JSON.stringify(t.doc)) {
      Object.assign(t, { doc: was.doc, version: t.version + 1, made_by: was.made_by, made_with: was.made_with });
      // Undoing the only change leaves someone else's theme: it can't stay public as this person's.
      if (theirs(t) || takenDown(t)) t.public = false;
    }
    Object.assign(s, { undo: null, by: "person", with: null, at: h.nowIso() });
    return { theme: active(u), made_private: !!shared && !t!.public };
  });

  open("GET", "/themes", ({ url }) => {
    const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
    const sort = url.searchParams.get("sort") ?? "popular";
    if (sort !== "popular" && sort !== "new") throw h.invalid("sort must be popular or new");
    const limit = Math.min(48, Math.max(1, Number(url.searchParams.get("limit")) || 24));
    const start = Math.max(0, Number(url.searchParams.get("cursor")) || 0);
    const rows = themes
      .filter((t) => live(t) && (!q || [t.name, t.description ?? "", user(t.owner_id)!.handle, of(user(t.owner_id)!).profile_public ? (of(user(t.owner_id)!).display_name ?? "") : ""].some((x) => x.toLowerCase().includes(q))))
      .sort((a, b) => (sort === "popular" ? count(b) - count(a) : 0) || b.published_at!.localeCompare(a.published_at!));
    return { themes: rows.slice(start, start + limit).map(publicOut), next_cursor: start + limit < rows.length ? String(start + limit) : null };
  });
  const shown = (t: ThemeRow | undefined) => {
    if (!t || !live(t)) throw h.notFound("Theme not found");
    return t;
  };
  open("GET", "/themes/{id}", ({ params }) => publicOut(shown(themes.find((t) => t.id === params[0]))));
  /** Whose username this is, or was until they gave it up. */
  const holder = (handle: string) => store().users.find((x) => x.handle === handle) ?? user(gaveUp.get(handle) ?? "");
  open("GET", "/users/{handle}/themes/{slug}", ({ params }) => {
    const u = holder(params[0]!);
    return publicOut(shown(themes.find((t) => t.slug === params[1] && t.owner_id === u?.id)));
  });
  open("GET", "/users/{handle}", ({ params }): Profile | { moved_to: string } => {
    const u = holder(params[0]!);
    // That two names are one person is told only of someone who is public under the new one.
    if (u && u.handle !== params[0] && (of(u).profile_public || themes.some((t) => t.owner_id === u.id && live(t)))) return { moved_to: u.handle };
    if (!u || u.handle !== params[0] || !of(u).profile_public) throw h.notFound("Profile not found");
    const s = of(u);
    return {
      handle: u.handle, display_name: s.display_name, about: s.about, joined: u.created_at.slice(0, 7),
      themes: themes.filter((t) => t.owner_id === u.id && live(t)).sort((a, b) => b.published_at!.localeCompare(a.published_at!)).slice(0, 50).map(publicOut),
      lists: s.profile_lists ? store().lists.filter((l) => l.owner_id === u.id && h.vis(l) === "public").map((l) => h.listSummary(l, null)) : [],
    };
  });
  gated("POST", "/themes/{id}/install", ({ caller, params, body }) => {
    const { user: u } = h.requireSession(caller);
    return install(u, params[0]!, body.apply !== false, null);
  });
  function install(u: UserRow, id: string, apply: boolean, agent: string | null) {
    const found = themes.find((t) => t.id === id);
    if (found?.owner_id !== u.id && !sharing) throw h.paused(PAUSED);
    const src = found?.owner_id === u.id ? found : shown(found);
    let t = src;
    let already = true;
    if (src.owner_id !== u.id) {
      const was = JSON.stringify(src.doc);
      const copy = themes.find((x) => x.owner_id === u.id && x.installed && x.source?.id === src.id);
      already = !!copy;
      if (copy && copy.source!.doc === JSON.stringify(copy.doc)) Object.assign(copy, { doc: structuredClone(src.doc), made_by: src.made_by, made_with: src.made_with }), (copy.source!.doc = was);
      t = copy ?? make(u, src.made_by === "agent" ? src.made_with : null, { installed: true, name: src.name, description: src.description, doc: structuredClone(src.doc), source: { id: src.id, name: src.name, author_id: src.owner_id, doc: was } });
      if (raw.has(src.id)) raw.set(t.id, raw.get(src.id));
      (installs.get(src.id) ?? installs.set(src.id, new Set()).get(src.id)!).add(u.id);
    }
    if (apply && of(u).active !== t.id) change(u, agent, () => (of(u).active = t.id));
    return { theme: out(t), already_installed: already };
  }

  /**
   * Tests only (reached through /__test/theme): what an agent with the person's account would do, and documents the
   * real server would never store. `raw` is served back exactly as sent.
   */
  route("POST", "/__themes", ({ body }) => {
    if (body.given_up) return { given_up: h.givenUp() };
    const u = store().users.find((x) => x.email === body.email || x.handle === body.handle);
    if (!u) throw h.notFound("No such person");
    const agent = typeof body.agent === "string" ? body.agent : null;
    if (typeof body.install === "string") return install(u, body.install, true, agent);
    if (body.standard) {
      change(u, agent, () => {
        of(u).active = null;
        u.account_theme = "stickerbook";
      });
      return {};
    }
    const doc = body.theme ? resolve(body.theme).doc : paletteDoc(ACCOUNT_PALETTES[6]!);
    let t = body.id ? mine(u, String(body.id)) : undefined;
    if (t) {
      const set = () => Object.assign(t!, { doc, version: t!.version + 1, made_by: agent ? "agent" : "person", made_with: agent });
      if (of(u).active === t.id) change(u, agent, set);
      else set();
      if (typeof body.name === "string") t.name = body.name;
    } else {
      t = make(u, agent, { name: String(body.name ?? "A theme"), doc });
      if (body.apply !== false) change(u, agent, () => (of(u).active = t!.id));
    }
    if ("raw" in body) raw.set(t.id, body.raw);
    if (body.publish) publish(t);
    if (body.down) Object.assign(t, { down: true, public: false });
    return out(t);
  });

  function seed() {
    const heron = user("usr_heron"), lynx = user("usr_lynx"), demo = user("usr_demo"), wren = user("usr_wren");
    if (!heron || !lynx || !demo || !wren) return;
    const day = 86_400_000;
    const ago = (days: number) => new Date(Date.now() - days * day).toISOString().replace(/\.\d{3}Z$/, "Z");
    const add = (u: UserRow, id: string, name: string, description: string | null, input: ThemeInput, days: number, agent: string | null, by: string[]) => {
      const t = make(u, agent, { id, name, description, doc: resolveTheme(input).doc, at: ago(days) });
      publish(t);
      t.published_at = ago(days);
      installs.set(id, new Set(by));
      return t;
    };
    const color = (accent: string, tint: "none" | "soft" | "rich", type?: ThemeInput["type"], shape?: ThemeInput["shape"]) => themeFromColor(accent, tint, type, shape);
    const garden = add(heron, "thm_midnight_garden", "Midnight Garden", "Deep green, moonlight and one bright moth.", {
      light: { paper: "#f1f4ea", card: "#fbfcf5", ink: "#1d2a22", accent: "#2f6b46", accent_soft: "#d6e8cf" },
      dark: { paper: "#0f1a16", card: "#18271f", ink: "#e9f2e4", accent: "#e6d27a", accent_soft: "#2f3a22" },
      type: { display: "serif" }, shape: { radius: "round", card: "flat" },
    }, 6, "Claude Code", ["usr_lynx", "usr_demo", "usr_wren", "usr_kit"]);
    add(heron, "thm_solar_desk", "Solar Desk", "Warm paper and a steady blue.", { light: { paper: "#fdf6e3", ink: "#073642", accent: "#1f6fa8" } }, 20, null, ["usr_demo", "usr_lynx"]);
    add(lynx, "thm_terminal", "Terminal", "Green on black, day and night.", (() => {
      const dark = { paper: "#0b0f0b", card: "#121812", ink: "#d7f5d3", accent: "#6fe07a" };
      return { light: dark, dark, type: { display: "mono", body: "mono" }, shape: { radius: "sharp", card: "outlined" } } as ThemeInput;
    })(), 2, "Codex", ["usr_demo"]);
    add(lynx, "thm_peach_soda", "Peach Soda", null, color("#c0582b", "rich", { display: "rounded", body: "rounded" }, { radius: "round", card: "raised" }), 11, "Cursor", []);
    add(wren, "thm_quiet_ink", "Quiet Ink", "Nearly nothing: black, white and room.", color("#3a3a3c", "none", undefined, { radius: "sharp", card: "outlined" }), 30, null, ["usr_heron"]);
    const remix = make(wren, "Claude Code", { id: "thm_garden_noon", name: "Garden at Noon", description: "Midnight Garden with the lights on.", doc: resolveTheme(color("#2d6a4f", "soft", { display: "serif" })).doc, source: { id: garden.id, name: garden.name, author_id: heron.id, doc: JSON.stringify(garden.doc) }, at: ago(1) });
    publish(remix);
    remix.published_at = ago(1);
    make(heron, null, { id: "thm_private_one", name: "Not shared", doc: garden.doc, at: ago(3) });
    const down = make(lynx, null, { id: "thm_taken_down", name: "Taken down", doc: garden.doc, at: ago(4) });
    publish(down);
    Object.assign(down, { down: true, public: false });
    Object.assign(of(heron), { display_name: "Heron", about: "I like independent shops, long walks and very dark greens.", profile_public: true });
    gaveUp.set("early-heron-1100", heron.id);
  }

  return {
    switchOn(v: boolean, share: boolean) {
      on = v;
      sharing = share;
    },
    reset() {
      sharing = true;
      themes = [];
      settings = new Map();
      installs = new Map();
      gaveUp = new Map();
      raw = new Map();
      seed();
    },
    /** What /me carries for this person: nothing at all while the switch is off. */
    me(u: UserRow): Partial<UserSelf> {
      if (!on) return {};
      const s = of(u);
      const t = active(u);
      const changed = t ?? (s.at ? { changed_by: s.by, changed_with: s.by === "agent" ? s.with : null, changed_at: s.at } : null);
      return { theme: t, theme_can_undo: !!s.undo, theme_changed_by: changed?.changed_by ?? null, theme_changed_with: changed?.changed_with ?? null, theme_changed_at: changed?.changed_at ?? null, prefs: s.prefs, display_name: s.display_name, about: s.about, profile_public: s.profile_public, profile_lists: s.profile_lists };
    },
    /** PATCH /me's part. Runs before the rest of the route changes anything. */
    patch(u: UserRow, body: Record<string, unknown>) {
      // Off, these are fields the server doesn't know, and it passes those over.
      if (!on) return;
      const s = of(u);
      if (body.display_name !== undefined) s.display_name = words("display_name", body.display_name, 40) || null;
      if (body.about !== undefined) s.about = words("about", body.about, 200) || null;
      if (typeof body.profile_public === "boolean") s.profile_public = body.profile_public;
      if (typeof body.profile_lists === "boolean") s.profile_lists = body.profile_lists;
      if (body.prefs !== undefined) {
        const p = body.prefs as Record<string, unknown>;
        if (p.start_page !== undefined) {
          const v = p.start_page ?? "lists";
          if (v !== "lists" && v !== "needs_you" && v !== "activity") throw h.invalid("prefs.start_page must be lists, needs_you or activity");
          s.prefs = { ...s.prefs, start_page: v };
        }
        // One kind of list at a time: a look replaces it, null removes it. Null for the whole field removes them all.
        if (p.new_list_looks !== undefined) {
          const looks = p.new_list_looks === null ? {} : { ...s.prefs.new_list_looks, ...(p.new_list_looks as Partial<Record<ListFormat, string | null>>) };
          s.prefs = { ...s.prefs, new_list_looks: Object.fromEntries(Object.entries(looks).filter(([, v]) => v !== null)) as Prefs["new_list_looks"] };
        }
      }
      const id = body.active_theme_id;
      if (id === undefined && body.account_theme === undefined) return;
      if (id != null) mine(u, String(id));
      const to = (id ?? null) as string | null;
      // The palette under a theme that stays on isn't on show, so changing only that is nothing to undo.
      const same = to === s.active && (to !== null || (body.account_theme ?? builtin(u).id) === builtin(u).id);
      if (!same) change(u, null, () => (s.active = to));
    },
    renamed(u: UserRow, old: string) {
      gaveUp.set(old, u.id);
      gaveUp.delete(u.handle);
    },
    held: (handle: string, u: UserRow) => on && gaveUp.has(handle) && gaveUp.get(handle) !== u.id,
    isTheme: (id: string) => on && themes.some((t) => t.id === id && live(t)),
    isProfile: (handle: string) => on && store().users.some((u) => u.handle === handle && of(u).profile_public),
    forget(u: UserRow) {
      themes = themes.filter((t) => t.owner_id !== u.id);
      settings.delete(u.id);
    },
  };
}
