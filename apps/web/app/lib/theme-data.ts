/**
 * What the site keeps of the API's answers about account themes. Every document goes through themeDoc() here, before it
 * can reach a loader's data, a style attribute or a share image; one that isn't exactly a ThemeDoc is dropped. Each
 * answer is rebuilt from the fields the pages use, so nothing unexpected travels to the browser with it.
 */
import type { ActiveTheme, ListSummary, Profile, PublicTheme, Theme, ThemeSource, UserSelf } from "./types.ts";
import { isThemeId, nameSeed, THEME_SLUG, themeDoc, USERNAME } from "../themes/theme-doc.ts";

const str = (v: unknown, max: number): string => (typeof v === "string" ? v.slice(0, max) : "");
const strOrNull = (v: unknown, max: number): string | null => str(v, max) || null;
const count = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const obj = (v: unknown): Record<string, unknown> => (typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {});

const BUILTIN = /^builtin:[a-z-]{1,40}$/;

export function activeTheme(v: unknown): ActiveTheme | null {
  const o = obj(v);
  const doc = themeDoc(o.doc);
  if (!doc || !(isThemeId(o.id) || (typeof o.id === "string" && BUILTIN.test(o.id)))) return null;
  return {
    id: o.id, name: str(o.name, 40), doc, changed_by: o.changed_by === "agent" ? "agent" : "person", changed_with: strOrNull(o.changed_with, 80),
    changed_at: str(o.changed_at, 40), can_undo: o.can_undo === true,
  };
}
export const isBuiltin = (t: Pick<ActiveTheme, "id">) => t.id.startsWith("builtin:");

const NEW_ON_ME = ["theme", "theme_can_undo", "theme_changed_by", "theme_changed_with", "theme_changed_at", "prefs", "display_name", "about", "profile_public", "profile_lists"] as const;

/** GET /me as the site uses it: without anything about themes while they are off, with a checked theme while on. */
export function meWithThemes(me: UserSelf, on: boolean): UserSelf {
  // A 200 with an empty body or a page of HTML reaches here as null or a string: left as it is, as it always was.
  if (typeof me !== "object" || me === null || !NEW_ON_ME.some((k) => k in me)) return me;
  const out = { ...me };
  if (on) {
    out.theme = activeTheme(me.theme);
    // Said beside `theme`, which is null on the standard look and when its document can't be drawn.
    const by = me.theme_changed_by;
    out.theme_can_undo = me.theme_can_undo === true || obj(me.theme).can_undo === true;
    out.theme_changed_by = by === "agent" || by === "person" ? by : null;
    out.theme_changed_with = strOrNull(me.theme_changed_with, 80);
    out.theme_changed_at = strOrNull(me.theme_changed_at, 40);
  } else for (const k of NEW_ON_ME) delete out[k];
  return out;
}

/**
 * Who made something, wherever strangers read it. The username is unique and always there; the display name is whatever
 * its person typed, so it never stands alone.
 */
export const authorName = (a: { handle: string; display_name: string | null }): string => (a.display_name && a.display_name !== a.handle ? `${a.display_name} (${a.handle})` : a.handle);

function source(v: unknown): ThemeSource | null {
  const o = obj(v);
  if (typeof o.id !== "string") return null;
  const handle = typeof o.author_handle === "string" && USERNAME.test(o.author_handle) ? o.author_handle : null;
  return { id: isThemeId(o.id) ? o.id : "", name: str(o.name, 40), author_handle: handle, available: o.available === true && isThemeId(o.id) };
}

export function publicTheme(v: unknown): PublicTheme | null {
  const o = obj(v), a = obj(o.author);
  const doc = themeDoc(o.doc);
  if (!doc || !isThemeId(o.id) || typeof o.slug !== "string" || !THEME_SLUG.test(o.slug) || typeof a.handle !== "string" || !USERNAME.test(a.handle)) return null;
  return {
    id: o.id, name: str(o.name, 40), description: strOrNull(o.description, 160), doc, version: count(o.version), slug: o.slug, url: "", short_url: "",
    author: { handle: a.handle, display_name: strOrNull(a.display_name, 40), has_profile: a.has_profile === true },
    made_with: strOrNull(o.made_with, 80), source: source(o.source), install_count: count(o.install_count), published_at: str(o.published_at, 40), updated_at: str(o.updated_at, 40),
  };
}
export const publicThemes = (v: unknown): PublicTheme[] => (Array.isArray(v) ? v.map(publicTheme).filter((t) => t !== null) : []);

/** A theme in the person's own library. One whose document can't be read is still listed, so it can be deleted. */
export type LibraryTheme = Omit<Theme, "doc" | "url" | "short_url"> & { doc: Theme["doc"] | null };
export function libraryThemes(v: unknown): LibraryTheme[] {
  const rows = obj(v).themes;
  if (!Array.isArray(rows)) return [];
  return rows.map(obj).filter((o) => isThemeId(o.id)).map((o) => ({
    id: o.id as string, name: str(o.name, 40), description: strOrNull(o.description, 160), doc: themeDoc(o.doc), version: count(o.version),
    visibility: o.visibility === "public" ? "public" : "private", slug: typeof o.slug === "string" && THEME_SLUG.test(o.slug) ? o.slug : null,
    made_by: o.made_by === "agent" ? "agent" : "person", made_with: strOrNull(o.made_with, 80), source: source(o.source), install_count: count(o.install_count),
    active: o.active === true, cannot_share: o.cannot_share === "unchanged_copy" || o.cannot_share === "taken_down" ? o.cannot_share : null, created_at: str(o.created_at, 40), updated_at: str(o.updated_at, 40), published_at: strOrNull(o.published_at, 40),
  }));
}

export type PublicProfile = Omit<Profile, "lists"> & { lists: Array<Pick<ListSummary, "id" | "title" | "description" | "item_count" | "format" | "updated_at">> };
export function publicProfile(v: unknown): PublicProfile | null {
  const o = obj(v);
  if (typeof o.handle !== "string" || !USERNAME.test(o.handle)) return null;
  const lists = Array.isArray(o.lists) ? o.lists.map(obj) : [];
  return {
    handle: o.handle, display_name: strOrNull(o.display_name, 40), about: strOrNull(o.about, 200), joined: typeof o.joined === "string" && /^\d{4}-\d{2}$/.test(o.joined) ? o.joined : "",
    themes: publicThemes(o.themes),
    lists: lists.filter((l) => typeof l.id === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(l.id)).map((l) => ({
      id: l.id as string, title: str(l.title, 200), description: str(l.description, 600), item_count: count(l.item_count),
      format: l.format === "tasks" || l.format === "research" ? l.format : "shopping", updated_at: str(l.updated_at, 40),
    })),
  };
}

export const themePath = (t: Pick<PublicTheme, "slug"> & { author: { handle: string } }) => `/u/${t.author.handle}/${t.slug}`;

/** Changes whenever what is drawn, who changed it, or whether it can be undone does. */
export const themeStamp = (me: Pick<UserSelf, "theme" | "theme_can_undo" | "theme_changed_by" | "theme_changed_with" | "theme_changed_at">): string =>
  `${me.theme?.id ?? "standard"}-${nameSeed(JSON.stringify([me.theme, me.theme_can_undo, me.theme_changed_by, me.theme_changed_with, me.theme_changed_at])).toString(36)}`;
