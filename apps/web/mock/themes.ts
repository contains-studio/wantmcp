/**
 * Mock account themes, sharing and profiles. Dark (every route "not found", nothing on /me) unless the request
 * carries `x-wantmcp-themes: on`, as the server is with its launch switch off.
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
  /** Taken down by the operator: out of every public route, and it can't be published again. */
  down?: boolean;
  created_at: string;
  updated_at: string;
  published_at: string | null;
}
interface Was { active: string | null; palette: UserSelf["account_theme"]; doc: ThemeDoc | null }
interface Settings {
  active: string | null;
  by: "person" | "agent";
  with: string | null;
  at: string;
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
  created(v: unknown): unknown;
  text(field: string, v: unknown, max: number, required?: boolean): string;
  listSummary(l: ListRow, c: null): ListSummary;
  vis(l: ListRow): string;
  noContent: symbol;
  webUrl: string;
}
type Ctx = { req: Request; url: URL; caller: { kind: string; user: UserRow } | null; params: string[]; body: Record<string, unknown> };
type Route = (method: string, path: string, handler: (ctx: Ctx) => unknown) => void;

const MAX = 50;
/** What PATCH /me takes only while themes are on. */
const ME_KEYS = ["active_theme_id", "prefs", "display_name", "about", "profile_public", "profile_lists"];

export function registerThemeRoutes({ store, route, helpers: h }: { store: () => Store; route: Route; helpers: Helpers }) {
  let on = false;
  let themes: ThemeRow[] = [];
  let settings = new Map<string, Settings>();
  let installs = new Map<string, Set<string>>();
  let gaveUp = new Map<string, string>();
  /** Documents served exactly as given, whatever they hold (tests of what the site does with a hostile one). */
  let raw = new Map<string, unknown>();

  const user = (id: string) => store().users.find((u) => u.id === id);
  const of = (u: UserRow): Settings => {
    let s = settings.get(u.id);
    if (!s) settings.set(u.id, (s = { active: null, by: "person", with: null, at: u.created_at, undo: null, prefs: { start_page: "lists", new_list_looks: {} }, display_name: null, about: null, profile_public: false, profile_lists: true }));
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
      changed_by: s.by, changed_with: s.by === "agent" ? s.with : null, changed_at: s.at, can_undo: !!s.undo,
    };
  }

  /** Note what is on now, before changing it: one step back. */
  function change(u: UserRow, agent: string | null, to: () => void) {
    const s = of(u);
    const t = s.active ? themes.find((x) => x.id === s.active) : undefined;
    s.undo = { active: s.active, palette: u.account_theme, doc: t ? structuredClone(t.doc) : null };
    to();
    s.by = agent ? "agent" : "person";
    s.with = agent;
    s.at = h.nowIso();
  }

  const source = (t: ThemeRow): Theme["source"] => {
    if (!t.source) return null;
    const s = themes.find((x) => x.id === t.source!.id);
    return { id: t.source.id, name: t.source.name, author_handle: user(t.source.author_id)?.handle ?? null, available: live(s) };
  };
  const count = (t: ThemeRow) => (live(t) ? (installs.get(t.id)?.size ?? 0) : 0);
  function out(t: ThemeRow): Theme {
    const u = user(t.owner_id)!;
    const shown = live(t);
    return {
      id: t.id, name: t.name, description: t.description, doc: served(t), version: t.version, visibility: t.public ? "public" : "private", slug: t.slug,
      url: shown ? `${h.webUrl}/u/${u.handle}/${t.slug}` : null, short_url: shown ? `${h.webUrl}/t/${t.id}` : null,
      made_by: t.made_by, made_with: t.made_by === "agent" ? t.made_with : null, source: source(t), install_count: count(t), active: of(u).active === t.id,
      created_at: t.created_at, updated_at: t.updated_at, published_at: t.public ? t.published_at : null,
    };
  }
  function publicOut(t: ThemeRow): PublicTheme {
    const u = user(t.owner_id)!, s = of(u), src = source(t);
    return {
      id: t.id, name: t.name, description: t.description, doc: served(t), version: t.version, slug: t.slug!, url: `${h.webUrl}/u/${u.handle}/${t.slug}`, short_url: `${h.webUrl}/t/${t.id}`,
      author: { handle: u.handle, display_name: s.display_name, has_profile: s.profile_public },
      made_with: t.made_by === "agent" ? t.made_with : null, source: src?.available ? src : null, install_count: count(t), published_at: t.published_at!, updated_at: t.updated_at,
    };
  }

  const words = (field: string, v: unknown, max: number, required = false): string => {
    const s = h.text(field, v, max, required);
    if (/https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|co|dev|app)\b/i.test(s)) throw h.invalid(`${field} can't contain a link`);
    return s.replace(/\s+/g, " ");
  };
  const resolve = (v: unknown) => {
    try {
      return resolveTheme(v);
    } catch (err) {
      if (err instanceof ThemeInputError) throw h.invalid(err.message);
      throw err;
    }
  };

  function make(u: UserRow, agent: string | null, p: { name: string; description?: string | null; doc: ThemeDoc; source?: ThemeRow["source"]; at?: string; id?: string }): ThemeRow {
    if (themes.filter((t) => t.owner_id === u.id).length >= MAX) throw h.invalid(`You have ${MAX} themes. Delete one first.`);
    const now = p.at ?? h.nowIso();
    const t: ThemeRow = {
      id: p.id ?? h.newId("thm"), owner_id: u.id, name: p.name, description: p.description ?? null, doc: p.doc, version: 1, public: false, slug: null,
      made_by: agent ? "agent" : "person", made_with: agent, source: p.source ?? null, created_at: now, updated_at: now, published_at: null,
    };
    themes.unshift(t);
    return t;
  }
  function publish(t: ThemeRow) {
    if (t.down) throw h.forbidden("This theme was taken down and can't be published again.");
    if (t.source && t.source.author_id !== t.owner_id && t.source.doc === JSON.stringify(t.doc)) throw h.invalid("This is someone else's theme, unchanged. Change it before you publish it.");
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

  gated("GET", "/me/themes", ({ caller }) => {
    const { user: u } = h.requireSession(caller);
    return { themes: themes.filter((t) => t.owner_id === u.id).map(out), limit: MAX };
  });
  gated("POST", "/me/themes", ({ caller, body }) => {
    const { user: u } = h.requireSession(caller);
    const name = words("name", body.name, 40, true);
    const description = words("description", body.description, 160) || null;
    const { doc, adjusted } = resolve(body.theme);
    const src = body.source_theme_id ? themes.find((t) => t.id === body.source_theme_id) : undefined;
    const t = make(u, null, { name, description, doc, source: src && (live(src) || src.owner_id === u.id) ? { id: src.id, name: src.name, author_id: src.owner_id, doc: JSON.stringify(src.doc) } : null });
    if (body.apply !== false) change(u, null, () => (of(u).active = t.id));
    return h.created({ theme: out(t), adjusted });
  });
  gated("PATCH", "/me/themes/{id}", ({ caller, params, body }) => {
    const { user: u } = h.requireSession(caller);
    const t = mine(u, params[0]!);
    if (body.name !== undefined) t.name = words("name", body.name, 40, true);
    if (body.description !== undefined) t.description = words("description", body.description, 160) || null;
    let adjusted: string[] = [];
    if (body.theme !== undefined) {
      const r = resolve(body.theme);
      adjusted = r.adjusted;
      const set = () => {
        t.doc = r.doc;
        t.version++;
        t.made_by = "person";
        t.made_with = null;
      };
      if (of(u).active === t.id) change(u, null, set);
      else set();
    }
    t.updated_at = h.nowIso();
    return { theme: out(t), adjusted };
  });
  gated("DELETE", "/me/themes/{id}", ({ caller, params }) => {
    const { user: u } = h.requireSession(caller);
    const t = mine(u, params[0]!);
    const s = of(u);
    if (s.active === t.id) Object.assign(s, { active: null, by: "person", with: null, at: h.nowIso() });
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
    if (!s.undo) throw h.invalid("There is nothing to undo.");
    const was = s.undo;
    const t = was.active ? themes.find((x) => x.id === was.active) : undefined;
    s.active = t ? t.id : null;
    u.account_theme = was.palette;
    if (t && was.doc && JSON.stringify(was.doc) !== JSON.stringify(t.doc)) {
      t.doc = was.doc;
      t.version++;
    }
    Object.assign(s, { undo: null, by: "person", with: null, at: h.nowIso() });
    return { theme: active(u) };
  });

  gated("GET", "/themes", ({ url }) => {
    const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
    const sort = url.searchParams.get("sort") ?? "popular";
    if (sort !== "popular" && sort !== "new") throw h.invalid("sort must be popular or new");
    const limit = Math.min(48, Math.max(1, Number(url.searchParams.get("limit")) || 24));
    const start = Math.max(0, Number(url.searchParams.get("cursor")) || 0);
    const rows = themes
      .filter((t) => live(t) && (!q || [t.name, t.description ?? "", user(t.owner_id)!.handle].some((x) => x.toLowerCase().includes(q))))
      .sort((a, b) => (sort === "popular" ? count(b) - count(a) : 0) || b.published_at!.localeCompare(a.published_at!));
    return { themes: rows.slice(start, start + limit).map(publicOut), next_cursor: start + limit < rows.length ? String(start + limit) : null };
  });
  const shown = (t: ThemeRow | undefined) => {
    if (!t || !live(t)) throw h.notFound("Theme not found");
    return t;
  };
  gated("GET", "/themes/{id}", ({ params }) => publicOut(shown(themes.find((t) => t.id === params[0]))));
  gated("GET", "/users/{handle}/themes/{slug}", ({ params }) => publicOut(shown(themes.find((t) => t.slug === params[1] && user(t.owner_id)?.handle === params[0]))));
  gated("GET", "/users/{handle}", ({ params }): Profile | { moved_to: string } => {
    const u = store().users.find((x) => x.handle === params[0]);
    if (!u) {
      const now = user(gaveUp.get(params[0]!) ?? "");
      if (now) return { moved_to: now.handle };
    }
    if (!u || !of(u).profile_public) throw h.notFound("Profile not found");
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
    const src = shown(themes.find((t) => t.id === id));
    let t = src;
    let already = true;
    if (src.owner_id !== u.id) {
      const was = JSON.stringify(src.doc);
      const copy = themes.find((x) => x.owner_id === u.id && x.source?.id === src.id);
      already = !!copy;
      if (copy && copy.source!.doc === JSON.stringify(copy.doc)) Object.assign(copy, { doc: structuredClone(src.doc) }), (copy.source!.doc = was);
      t = copy ?? make(u, null, { name: src.name, description: src.description, doc: structuredClone(src.doc), source: { id: src.id, name: src.name, author_id: src.owner_id, doc: was } });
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
    const u = store().users.find((x) => x.email === body.email || x.handle === body.handle);
    if (!u) throw h.notFound("No such person");
    const agent = typeof body.agent === "string" ? body.agent : null;
    if (typeof body.install === "string") return install(u, body.install, true, agent);
    const doc = body.theme ? resolve(body.theme).doc : paletteDoc(ACCOUNT_PALETTES[6]!);
    let t = body.id ? mine(u, String(body.id)) : undefined;
    if (t) {
      const set = () => Object.assign(t!, { doc, version: t!.version + 1, made_by: agent ? "agent" : "person", made_with: agent });
      if (of(u).active === t.id) change(u, agent, set);
      else set();
    } else {
      t = make(u, agent, { name: String(body.name ?? "A theme"), doc });
      if (body.apply !== false) change(u, agent, () => (of(u).active = t!.id));
    }
    if ("raw" in body) raw.set(t.id, body.raw);
    if (body.publish) publish(t);
    if (body.down) t.down = true;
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
    down.down = true;
    Object.assign(of(heron), { display_name: "Heron", about: "I like independent shops, long walks and very dark greens.", profile_public: true });
    gaveUp.set("early-heron-1100", heron.id);
  }

  return {
    switchOn: (v: boolean) => (on = v),
    reset() {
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
      return { theme: active(u), prefs: s.prefs, display_name: s.display_name, about: s.about, profile_public: s.profile_public, profile_lists: s.profile_lists };
    },
    /** PATCH /me's part. Runs before the rest of the route changes anything. */
    patch(u: UserRow, body: Record<string, unknown>) {
      if (!on) {
        const k = ME_KEYS.find((x) => body[x] !== undefined);
        if (k) throw h.invalid(`Unknown field ${k}`);
        return;
      }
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
        if (p.new_list_looks !== undefined) s.prefs = { ...s.prefs, new_list_looks: (p.new_list_looks ?? {}) as Partial<Record<ListFormat, string>> };
      }
      const id = body.active_theme_id;
      if (id !== undefined) {
        if (id !== null) mine(u, String(id));
        if (id !== s.active) change(u, null, () => (s.active = id as string | null));
      } else if (body.account_theme !== undefined && (s.active || body.account_theme !== builtin(u).id)) change(u, null, () => (s.active = null));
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
