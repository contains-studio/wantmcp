import { registerThemeRoutes } from "./themes.ts";
import { isAccountTheme, isAppearanceMode } from "../app/themes/account.ts";
/**
 * A mock of ShareList REST API (https://api.sharelist.app/v1), in memory.
 *
 * Same routes and JSON shapes as the real API, enough to run and develop the web app
 * without a backend. It is not a reference implementation: validation is light and
 * there is no rate limiting.
 *
 *   handleMockRequest(new Request("http://mock/v1/feed"))
 *
 * Sign-in: any email, code 123456.
 */
import type { LeavePreview, LeaveResult, ListSpam, MiniappBlueprint, MiniappBlueprintRoutine, MiniappBlueprintSeedItem, NeedsYouCard, NeedsYouCounts, NeedsYouMedia, NeedsYouPage, Place, SpamComment, SpamEntry, SpamItem, SpamResult,
  ActivityEvent, ActorRef, AgentInfo, Attachment, BlueprintInstallOptions, BlueprintInstallResult, ClaimPreview, Skill, HandoverResult, ListWithSummary, UnclaimedListResult, Comment, Entry, EntryInput, EventType, FeedEntry, Item, ItemStatus, ListDetail, ListFormat, ListSummary, ListVisibility,
  ItemSummary, ListSummaryPage, Member, OpenQuestionsPage, Page, PriceInput, PriceObservation, PriceSource, PurchaseInput, Question, Reaction, TrafficReport, TrafficUsage, UserSelf, WantEvent, FieldPredicate,
} from "../app/lib/types.ts";
import { HANDOVER_TTL_DAYS, UNCLAIMED_TTL_HOURS } from "../app/lib/claims.ts";
import { predicateProblem } from "../app/lib/field-triggers.ts";
import { MOCK_BLUEPRINTS, blueprintNeedsFollow, blueprintSummary, findBlueprint } from "./blueprints.ts";
import { seedStore } from "./seed.ts";
import { emptyRoutineStore, nextRun, normaliseSchedule, onRoutineEvent, registerRoutineRoutes, routinesFor, scheduleText, mockRoutinesLaunched, setMockRoutinesLaunched, type RoutineRow, type RoutineStore } from "./routines.ts";
import { registerNotionRoutes, resetMockNotion } from "./notion.ts";
import { seedRoutines } from "./seed-routines.ts";
import { newId, randomToken, type AgentRow, type ClaimRow, type CommentRow, type CustomTemplateRow, type FieldDefRow, type SkillRow, type EntryRow, type FileRow, type ItemRow, type ListRow, type Store, type UserRow } from "./store.ts";

export const MOCK_LOGIN_CODE = "123456";
const WEB = "https://sharelist.app";
const PAGE_SIZE = 20;

// Seeded on the first request, not at import: in a Worker, Date.now() is frozen at 0
// during global-scope evaluation, which would date all seed data to 1970.
let store: Store = undefined as unknown as Store;
/** SPEC 20: routines and what goes with them (mock/routines.ts). Reset with the store. */
let routineStore: RoutineStore = emptyRoutineStore();
function seedAll() {
  store = seedStore();
  routineStore = emptyRoutineStore();
  resetMockNotion();
  themeApi.reset();
  seedRoutines(store, routineStore);
}

/** Reset to the seed data (used by tests and `POST /__reset`). */
export function resetMockStore() {
  seedAll();
  // State the store doesn't hold.
  unsubscribed.clear();
  visitsSent = [];
}

// ---------- helpers

class HttpError extends Error {
  status: number;
  code: string;
  details?: unknown;
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const notFound = (what = "Not found") => new HttpError(404, "not_found", what);
const forbidden = (what = "You can't do that on this list") => new HttpError(403, "forbidden", what);
const unauthorized = (what = "Sign in first") => new HttpError(401, "unauthorized", what);
const invalid = (what: string) => new HttpError(400, "invalid", what);
const conflict = (what: string) => new HttpError(409, "conflict", what);

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });
}

function nowIso() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
}

type Caller =
  | { kind: "user"; user: UserRow }
  | { kind: "agent"; agent: AgentRow; user: UserRow }
  | null;

function resolveCaller(req: Request): Caller {
  const auth = req.headers.get("authorization") ?? "";
  const m = /^Bearer\s+(.+)$/i.exec(auth);
  if (!m) return null;
  const token = m[1].trim();
  if (token.startsWith("wk_")) {
    const agent = store.agents.find((a) => a.key === token);
    if (!agent) return null;
    agent.last_used_at = nowIso();
    return { kind: "agent", agent, user: userById(agent.owner_id) };
  }
  const uid = store.sessions.get(token);
  // A bearer the API doesn't know is a bad credential (401), as on the server, not an anonymous caller.
  if (!uid) throw unauthorized();
  const user = store.users.find((u) => u.id === uid);
  return user ? { kind: "user", user } : null;
}

function userById(id: string): UserRow {
  const u = store.users.find((x) => x.id === id);
  if (!u) throw notFound("User not found");
  return u;
}

function actorRef(c: NonNullable<Caller>): ActorRef {
  if (c.kind === "agent") return { kind: "agent", agent_id: c.agent.id, name: c.agent.name, owner_handle: c.user.handle };
  return { kind: "user", handle: c.user.handle };
}

function sameActor(a: ActorRef, c: NonNullable<Caller>): boolean {
  if (c.kind === "agent") return a.kind === "agent" && a.agent_id === c.agent.id;
  return a.kind === "user" && a.handle === c.user.handle;
}

/** Content counts as the caller's own if they posted it, or one of their agents did. */
function ownsContent(a: ActorRef, c: NonNullable<Caller>): boolean {
  if (sameActor(a, c)) return true;
  return c.kind === "user" && a.kind === "agent" && a.owner_handle === c.user.handle;
}

function requireAuthorOrOwner(a: ActorRef, c: NonNullable<Caller>, listId: string, what: string) {
  if (!ownsContent(a, c) && roleOf(c, listId) !== "owner") throw forbidden(`Only whoever posted this ${what}, or the list owner, can change it`);
}

function getList(id: string): ListRow {
  const l = store.lists.find((x) => x.id === id);
  if (!l) throw notFound("List not found");
  return l;
}

function roleOf(c: Caller, listId: string): "owner" | "member" | null {
  if (!c) return null;
  const m = store.members.find((x) => x.list_id === listId && x.user_id === c.user.id && x.status === "active");
  return m ? m.role : null;
}

function canWrite(c: Caller, listId: string): boolean {
  if (!c) return false;
  if (c.kind === "agent") return c.agent.list_ids.includes(listId) && roleOf(c, listId) !== null;
  return roleOf(c, listId) !== null;
}

function requireWriter(c: Caller, listId: string): NonNullable<Caller> {
  if (!c) {
    if (!isPublic(listId)) throw notFound("Not found");
    throw unauthorized();
  }
  if (!canWrite(c, listId)) {
    if (!isPublic(listId)) throw notFound("Not found");
    throw forbidden();
  }
  return c;
}

function requireSession(c: Caller): { kind: "user"; user: UserRow } {
  if (!c) throw unauthorized();
  if (c.kind !== "user") throw forbidden("This needs a signed-in person, not an agent");
  return c;
}

function requireOwner(c: Caller, listId: string) {
  const s = requireSession(c);
  if (roleOf(s, listId) !== "owner") throw forbidden("Only the list owner can do that");
  return s;
}

function touch(listId: string) {
  const l = store.lists.find((x) => x.id === listId);
  if (l) l.updated_at = nowIso();
}

function emit(type: EventType, listId: string, actor: ActorRef, url: string, extra: Partial<WantEvent> = {}) {
  const seq = (store.events.at(-1)?.seq ?? 0) + 1;
  store.events.push({ seq, type, list_id: listId, created_at: nowIso(), url, actor, ...extra });
  // Event-started routines (SPEC 29's new_items) see it as the server's queue would.
  onRoutineEvent?.(type, listId, actor, extra.item ? { id: extra.item.id, text: extra.item.text } : undefined);
}

function paginate<T>(rows: T[], cursor: string | null): Page<T> {
  const start = cursor ? Math.max(0, parseInt(cursor, 10) || 0) : 0;
  const data = rows.slice(start, start + PAGE_SIZE);
  return { data, next_cursor: start + PAGE_SIZE < rows.length ? String(start + PAGE_SIZE) : null };
}

function checkUrl(field: string, v: unknown, required = false): string | null {
  if (v == null || v === "") {
    if (required) throw invalid(`${field} is required`);
    return null;
  }
  if (typeof v !== "string" || v.length > 2048) throw invalid(`${field} is not a valid link`);
  let u: URL;
  try {
    u = new URL(v);
  } catch {
    throw invalid(`${field} is not a valid link`);
  }
  if (u.protocol !== "https:") throw invalid(`${field} must be https`);
  if (/^[\d.]+$/.test(u.hostname) || u.hostname.includes(":")) throw invalid(`${field} can't be an IP address`);
  return v;
}

function text(field: string, v: unknown, max: number, required = false): string {
  const s = typeof v === "string" ? v.trim() : "";
  if (required && !s) throw invalid(`${field} is required`);
  if (s.length > max) throw invalid(`${field} is too long (max ${max})`);
  return s;
}

const PLACE_KEYS = ["name", "address", "lat", "lng"];
const round6 = (n: number) => Math.round(n * 1e6) / 1e6;

function placeCoord(v: unknown, field: string, limit: number): number | null {
  if (v === undefined || v === null) return null;
  if (typeof v !== "number" || !Number.isFinite(v) || Math.abs(v) > limit) {
    throw invalid(`${field} must be a number from -${limit} to ${limit}`);
  }
  return round6(v);
}

/** SPEC 43: `undefined` leaves untouched, `null` clears, otherwise requires address or lat+lng. */
function placeInput(raw: unknown): Place | null | undefined {
  if (raw === undefined) return undefined;
  if (raw === null) return null;
  if (typeof raw !== "object" || Array.isArray(raw)) {
    throw invalid("place is an object: { name?, address?, lat?, lng? }, or null to clear it");
  }
  const o = raw as Record<string, unknown>;
  for (const k of Object.keys(o)) {
    if (!PLACE_KEYS.includes(k)) throw invalid(`place.${k} is not part of a place (${PLACE_KEYS.join(", ")})`);
  }
  const name = o.name == null ? "" : text("place.name", o.name, 120);
  const address = o.address == null ? "" : text("place.address", o.address, 300);
  const lat = placeCoord(o.lat, "place.lat", 90);
  const lng = placeCoord(o.lng, "place.lng", 180);
  if ((lat === null) !== (lng === null)) throw invalid("place needs both lat and lng, or neither");
  if (!address && lat === null) throw invalid("place needs an address, or lat and lng");
  return { name: name || null, address: address || null, lat, lng };
}

function timestamp(field: string, v: unknown): string | null {
  if (v == null || v === "") return null;
  const t = Date.parse(String(v));
  if (!Number.isFinite(t)) throw invalid(`${field} must be an ISO 8601 timestamp`);
  return new Date(t).toISOString().replace(/\.\d{3}Z$/, "Z");
}

function listFormat(v: unknown): ListFormat {
  if (v === "shopping" || v === "tasks" || v === "research") return v;
  throw invalid("format must be shopping, tasks or research");
}
function listVisibility(v: unknown): ListVisibility {
  if (v === "public" || v === "private") return v;
  throw invalid("visibility must be public or private");
}
function timestampOrNull(field: string, v: unknown): string | null {
  if (v == null || v === "") return null;
  const t = Date.parse(String(v));
  if (!Number.isFinite(t)) throw invalid(`${field} must be an ISO 8601 timestamp`);
  return new Date(t).toISOString().replace(/\.\d{3}Z$/, "Z");
}

/** A theme slug, or null. The mock stores any well-formed slug; the web app falls back for unknown ones. */
function themeSlug(v: unknown): string | null {
  if (v == null || v === "") return null;
  const s = String(v);
  if (!/^[a-z0-9-]{1,40}$/.test(s)) throw invalid("theme must be a slug like black-friday");
  return s;
}

function decimal(field: string, v: unknown, required = false): string | null {
  if (v == null || v === "") {
    if (required) throw invalid(`${field} is required`);
    return null;
  }
  const s = String(v).trim();
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(s)) throw invalid(`${field} must be a decimal like 499.99`);
  return Number(s).toFixed(2);
}

// ---------- serializers

const fmt = (l: ListRow): ListFormat => l.format ?? "shopping";
const vis = (l: ListRow): ListVisibility => l.visibility ?? "public";

/**
 * SPEC 11.2: a private list is readable only by its writers. Everyone else gets not_found,
 * never forbidden, so its existence is not revealed.
 */
function readableList(id: string, c: Caller): ListRow {
  const l = getList(id);
  if (vis(l) === "private" && !canWrite(c, l.id)) throw notFound("List not found");
  return l;
}
const isPublic = (listId: string) => {
  const l = store.lists.find((x) => x.id === listId);
  return !!l && vis(l) === "public";
};

const isClosedItem = (i: ItemRow) => i.status === "done" || !!i.purchase;
const isLiveItem = (i: ItemRow) => !i.spam_at;
const isLiveEntry = (e: EntryRow) => !e.spam_at && e.status !== "rejected" && !!store.items.find((i) => i.id === e.item_id && !i.spam_at);
const isLiveComment = (cm: CommentRow) => {
  if (cm.spam_at) return false;
  if (cm.target_type === "item") return !!store.items.find((i) => i.id === cm.target_id && !i.spam_at);
  const e = store.entries.find((x) => x.id === cm.target_id);
  return !!e && isLiveEntry(e);
};
function commentOut(cm: CommentRow): Comment {
  const { spam_at: _sa, spam_by: _sb, ...rest } = cm;
  return rest;
}

function listThemeUrl(l: ListRow, c: Caller): string {
  const format = fmt(l);
  const slug = l.theme || (format === "tasks" ? "today" : format === "research" ? "doc" : "sheet");
  const params = new URLSearchParams({ format });
  if (c) {
    if (c.user.account_theme && c.user.account_theme !== "stickerbook") params.set("palette", c.user.account_theme);
    if (c.user.appearance && c.user.appearance !== "system") params.set("mode", c.user.appearance);
  }
  return `${WEB}/themes/${encodeURIComponent(slug)}.json?${params.toString()}`;
}

function listSummary(l: ListRow, c: Caller): ListSummary {
  const owner = userById(l.owner_id);
  const out: ListSummary = {
    id: l.id,
    url: `${WEB}/l/${l.id}`,
    title: l.title,
    description: l.description,
    owner_handle: owner.handle,
    // An outsider's item counts once a writer accepts it (SPEC 16.2), as on the server. Spam is hidden everywhere.
    item_count: store.items.filter((i) => i.list_id === l.id && !i.spam_at && !i.pending_review).length,
    // The real number for writers only; 0 for everyone else, so readers can't tell any exist. Closed/done held items don't await review.
    awaiting_review: canWrite(c, l.id) ? store.items.filter((i) => i.list_id === l.id && !i.spam_at && i.pending_review && !isClosedItem(i)).length : 0,
    allow_outside_suggestions: l.allow_outside_suggestions,
    theme: l.theme ?? null,
    theme_url: listThemeUrl(l, c),
    format: fmt(l),
    visibility: vis(l),
    created_at: l.created_at,
    updated_at: l.updated_at,
  };
  // SPEC 28.2: the labels are part of how the list looks: for everyone who can read it.
  out.reactions = l.reactions ?? null;
  out.reactions_by = l.reactions ? "person" : null;
  // SPEC 31: every owner's handle, the first owner first, for everyone (absent while owners are dark).
  if (ownersVisible(c)) {
    const others = store.members.filter((m) => m.list_id === l.id && m.role === "owner" && m.status === "active" && m.user_id && m.user_id !== l.owner_id).sort((a, b) => a.created_at.localeCompare(b.created_at));
    out.owner_handles = [owner.handle, ...others.map((m) => userById(m.user_id!).handle)];
  }
  // SPEC 30.9 phase 3: the choice field the Board follows, by its current name (absent while fields are off).
  const groupField = l.group_by ? liveFields(l).find((f) => f.id === l.group_by && f.type === "choice") : undefined;
  if (fieldsVisible(c) && groupField) out.group_by = groupField.key;
  if (l.blueprint) out.blueprint = l.blueprint;
  if (c) out.my_role = roleOf(c, l.id);
  // SPEC 12.2: the note is for writers only.
  if (canWrite(c, l.id)) out.note = l.note ?? "";
  // SPEC 13.7: who has access, for writers only.
  out.access = canWrite(c, l.id) ? accessCounts(l.id) : null;
  // SPEC 13.1
  const pending = store.claims.find((x) => x.list_id === l.id && x.kind === "unclaimed" && !x.used_by);
  out.claim = pending ? { state: "unclaimed", expires_at: pending.expires_at } : null;
  // SPEC 20.10: the list's routines, for writers who can see routines; absent for everyone else (as an older build).
  if (c && routinesFor(c.user.email)?.visible) {
    out.routines = canWrite(c, l.id)
      ? routineStore.routines
          .filter((r) => r.list_id === l.id && !r.deleted_at)
          .map((r) => ({ id: r.id, name: r.name, name_by: r.name_by, kind: r.kind, schedule_text: r.schedule ? scheduleText(r.schedule) : routineOut(r).schedule_text, paused: !!r.paused, blocked_reason: r.blocked?.reason ?? null, key_holder: r.key_user_id && r.kind !== "list_changes" && r.kind !== "notion_sync" ? { handle: userById(r.key_user_id).handle } : null }))
      : null;
  }
  return out;
}

/** GET /me/lists?include=summary: the caller's lists, most recently active first, each with what /app shows. */
function listsWithSummary(c: NonNullable<Caller>): ListWithSummary[] {
  const isMe = (a: ActorRef) => a.kind === "user" && c.kind === "user" && a.handle === c.user.handle;
  return store.lists
    .filter((l) => canWrite(c, l.id))
    .map((l) => {
      // "Live items": held outsiders' items (SPEC 16.2) and spam are not counted, as on the server.
      const items = store.items.filter((i) => i.list_id === l.id && !i.spam_at && !i.pending_review);
      const ids = new Set(items.map((i) => i.id));
      const shopping = fmt(l) === "shopping";
      const done = items.filter((i) => (shopping ? !!i.purchase : i.status === "done")).length;
      const waiting = store.questions.filter((q) => ids.has(q.item_id) && !q.answer && !isMe(q.asked_by)).length;
      const entries = store.entries.filter((e) => ids.has(e.item_id) && !e.spam_at && e.status === "listed" && !isMe(e.author)).sort((a, b) => b.created_at.localeCompare(a.created_at));
      const e = entries[0];
      const price = e ? pricesFor(e.id).at(-1) : undefined;
      const noted = items.filter((i) => i.status_note && i.claimed_by && i.status !== "done").sort((a, b) => (b.status_note_at ?? "").localeCompare(a.status_note_at ?? ""))[0];
      // A question asked more recently than anything was posted is the card's latest (the server's "question" kind).
      const q = store.questions.filter((x) => ids.has(x.item_id)).sort((a, b) => b.asked_at.localeCompare(a.asked_at))[0];
      const askedLast = q && (!e || q.asked_at > e.created_at);
      return {
        ...listSummary(l, c),
        summary: {
          items: items.length,
          done,
          waiting,
          // SPEC 16.2: the caller writes these lists, so the real number (excluding closed/done and spam held items).
          awaiting_review: store.items.filter((i) => i.list_id === l.id && !i.spam_at && i.pending_review && !isClosedItem(i)).length,
          // A routine's find is summed up by its run, as the server does (lists.ts foundLine): never the page's own title.
          latest: askedLast
            ? { actor: q.asked_by, kind: "question" as const, title: q.text, at: q.asked_at, anchor: q.item_id }
            : e
            ? {
                actor: e.author,
                kind: "entry" as const,
                title:
                  e.author.kind === "outside" && e.author.routine
                    ? (() => {
                        const want = store.items.find((i) => i.id === e.item_id)?.text ?? "";
                        const rid = (a: ActorRef) => (a.kind === "outside" ? a.routine?.id : undefined);
                        const n = entries.filter((x) => x.item_id === e.item_id && rid(x.author) === rid(e.author)).length;
                        return `${n} option${n === 1 ? "" : "s"} for ${want}`.slice(0, 140);
                      })()
                    : e.title,
                ...(price ? { price: { amount: price.price, currency: price.currency } } : {}),
                at: e.created_at,
                anchor: e.item_id,
              }
            : null,
          note: noted
            ? { actor: noted.claimed_by!, text: noted.status_note!, item: { id: noted.id, text: noted.text }, at: noted.status_note_at ?? noted.claimed_at ?? l.updated_at, anchor: noted.id }
            : null,
        },
      };
    })
    .sort((a, b) => [b.updated_at, b.summary.latest?.at ?? ""].sort().at(-1)!.localeCompare([a.updated_at, a.summary.latest?.at ?? ""].sort().at(-1)!));
}

function accessCounts(listId: string) {
  const active = store.members.filter((m) => m.list_id === listId && m.status === "active" && m.user_id);
  const people = active.filter((m) => !userById(m.user_id!).placeholder).length;
  const writers = new Set(active.map((m) => m.user_id));
  const agents = store.agents.filter((a) => writers.has(a.owner_id) && a.list_ids.includes(listId)).length;
  const pending_invites = store.members.filter((m) => m.list_id === listId && m.status === "invited").length;
  return { people, agents, pending_invites };
}

function pricesFor(entryId: string): PriceObservation[] {
  // SPEC 12.5: older prices have no source and count as checked when posted.
  return store.prices
    .filter((p) => p.entry_id === entryId)
    .sort((a, b) => a.posted_at.localeCompare(b.posted_at))
    .map((p) => {
      const source: PriceSource = p.source ?? "unknown";
      return { ...p, source, source_url: p.source_url ?? null, checked_at: p.checked_at ?? p.posted_at, in_stock: p.in_stock ?? null, verified: source === "retailer_page" };
    });
}

/**
 * SPEC 28.4: a target's reactions, writers only: present ([] when empty) on a list with labels, or when any are stored;
 * left out otherwise. `retired` when the label is no longer on the list. Ordered by `at`.
 */
function reactionsOn(kind: "item" | "entry", id: string, listId: string, c: Caller): { reactions?: Reaction[] } {
  if (!canWrite(c, listId)) return {};
  const labels = getList(listId).reactions ?? null;
  const rows = store.reactions.filter((r) => r.target_kind === kind && r.target_id === id).sort((a, b) => a.at.localeCompare(b.at));
  if (!labels && !rows.length) return {};
  return {
    reactions: rows.map((r) => ({ choice: r.choice, by: { kind: "user" as const, handle: userById(r.user_id).handle }, at: r.at, ...(labels?.includes(r.choice) ? {} : { retired: true as const }) })),
  };
}

function entryOut(e: EntryRow, c: Caller = null): Entry {
  const prices = pricesFor(e.id);
  return {
    ...reactionsOn("entry", e.id, e.list_id, c),
    id: e.id,
    item_id: e.item_id,
    list_id: e.list_id,
    url: `${WEB}/l/${e.list_id}#${e.id}`,
    status: e.status === "suggested" ? "suggested" : "listed",
    author: e.author,
    title: e.title,
    description: e.description,
    product_url: e.product_url,
    kind: e.kind ?? "product",
    links: e.links ?? [],
    buy_url: e.buy_url,
    image_url: e.image_url,
    retailer: e.retailer,
    coupon_code: e.coupon_code,
    deal_starts_at: e.deal_starts_at,
    deal_ends_at: e.deal_ends_at,
    current_price: prices.at(-1) ?? null,
    price_count: prices.length,
    comment_count: store.comments.filter((x) => !x.spam_at && x.target_type === "entry" && x.target_id === e.id).length,
    created_at: e.created_at,
    updated_at: e.updated_at,
    promoted_by: e.promoted_by,
    promoted_at: e.promoted_at,
    ...(e.files?.length ? { attachments: e.files.map(fileOut) } : {}),
  };
}

/** SPEC 36: a file as the API gives it. Its address is the real API's: the web never sends anyone there. */
const fileOut = ({ bytes: _b, by: _by, ...f }: FileRow): Attachment => ({ ...f, url: `https://api.sharelist.app/v1/attachments/${f.id}` });

function openQuestion(itemId: string): Question | null {
  return store.questions.find((q) => q.item_id === itemId && !q.answer) ?? null;
}

function itemOut(i: ItemRow, c: Caller): Item {
  const entries = store.entries.filter((e) => e.item_id === i.id && !e.spam_at);
  const writer = canWrite(c, i.list_id);
  return {
    id: i.id,
    list_id: i.list_id,
    url: `${WEB}/l/${i.list_id}#${i.id}`,
    text: i.text,
    created_by: i.created_by,
    created_at: i.created_at,
    purchase: i.purchase,
    details: i.details ?? "",
    due_at: i.due_at ?? null,
    // SPEC 12.1: an item with an unanswered question is waiting on its owner (derived, as on the server).
    status: openQuestion(i.id) ? "waiting_on_owner" : (i.status ?? (i.purchase ? "done" : "open")),
    open_question: writer ? openQuestion(i.id) : null,
    ...(writer ? { questions: store.questions.filter((q) => q.item_id === i.id).sort((a, b) => a.asked_at.localeCompare(b.asked_at)) } : {}),
    claimed_by: i.claimed_by ?? null,
    claimed_at: i.claimed_by ? (i.claimed_at ?? null) : null,
    status_note: i.status_note ?? null,
    status_note_at: i.status_note ? (i.status_note_at ?? i.claimed_at ?? null) : null,
    text_by: i.text_by ?? (i.created_by.kind === "agent" ? "agent" : "person"),
    pending_review: !!i.pending_review,
    completion:
      i.completion ??
      (i.purchase ? { completed_at: i.purchase.purchased_at, completed_by: i.purchase.purchased_by, note: null, entry_id: i.purchase.entry_id } : null),
    ...(i.archived_at ? { archived_at: i.archived_at } : {}),
    ...(i.position != null ? { position: i.position } : {}),
    ...(i.place ? { place: i.place } : {}),
    entry_counts: {
      listed: entries.filter((e) => e.status === "listed").length,
      suggested: writer ? entries.filter((e) => e.status === "suggested").length : 0,
    },
    comment_count: store.comments.filter((x) => !x.spam_at && x.target_type === "item" && x.target_id === i.id).length,
    // SPEC 26.10: a held want a restock routine brought back, for writers.
    ...(writer && i.proposed_by ? { proposed_by: i.proposed_by } : {}),
    ...reactionsOn("item", i.id, i.list_id, c),
    ...fieldsOn(i, c),
    // SPEC 20.14: routines that stopped looking for this want, for writers who can see routines.
    ...(writer && c && routinesFor(c.user.email)?.visible
      ? { routine_stops: routineStore.routines.filter((r) => !r.deleted_at && r.stopped_items.includes(i.id)).map((r) => ({ routine_id: r.id, routine_name: r.name, name_by: r.name_by })) }
      : {}),
  };
}

function visibleEntries(itemId: string, c: Caller, includeSuggested: boolean): EntryRow[] {
  const item = store.items.find((i) => i.id === itemId && !i.spam_at);
  if (!item) return [];
  const writer = canWrite(c, item.list_id);
  return store.entries
    .filter((e) => e.item_id === itemId && !e.spam_at)
    .filter((e) => e.status === "listed" || (e.status === "suggested" && includeSuggested && writer))
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}

function feedRow(e: EntryRow): FeedEntry {
  const item = store.items.find((i) => i.id === e.item_id)!;
  const l = getList(e.list_id);
  return {
    entry: entryOut(e),
    item: { id: item.id, url: `${WEB}/l/${l.id}#${item.id}`, text: item.text, purchase: item.purchase },
    list: { id: l.id, url: `${WEB}/l/${l.id}`, title: l.title, owner_handle: userById(l.owner_id).handle, theme: l.theme ?? null },
  };
}

/** SPEC 31.9: more than one owner, visible to everyone in the mock except an email with "noowners" in it (as while the
 * server's owners.visible is off): no role route, no first_owner, no inviting as owner. */
function ownersVisible(c: Caller): boolean {
  return !(c && c.user.email.includes("noowners"));
}
/** The list's members as `c` sees them: the first owner marked while owners are visible. */
function membersOut(listId: string, c: Caller): Member[] {
  const l = getList(listId);
  const asOwner = roleOf(c, listId) === "owner";
  return store.members
    .filter((m) => m.list_id === listId)
    .map((m) => ({ ...memberOut(m, asOwner), ...(ownersVisible(c) && m.status === "active" && m.user_id === l.owner_id && m.role === "owner" ? { first_owner: true as const } : {}) }));
}
const firstOwnerOnly = (c: { user: UserRow }, listId: string, what: string) => {
  if (getList(listId).owner_id !== c.user.id) throw forbidden(`Only the list's first owner can ${what}`);
};

function memberOut(m: (typeof store.members)[number], asOwner: boolean): Member {
  const out: Member = {
    id: m.id,
    role: m.role,
    status: m.status,
    handle: m.user_id ? userById(m.user_id).handle : null,
    created_at: m.created_at,
  };
  if (asOwner) out.invited_email = m.invited_email;
  return out;
}

function agentOut(a: AgentRow): AgentInfo {
  return {
    id: a.id,
    name: a.name,
    kind: a.kind,
    key_prefix: a.key ? a.key.slice(0, 7) : null,
    list_ids: a.list_ids,
    scope: a.scope ?? (a.kind === "account" || a.kind === "api_key" ? "all" : "lists"),
    ...(a.provider ? { provider: a.provider } : {}),
    ...(a.model ? { model: a.model } : {}),
    owner_handle: userById(a.owner_id).handle,
    created_at: a.created_at,
    last_used_at: a.last_used_at,
  };
}

function userSelf(u: UserRow): UserSelf {
  return {
    ...(u.account_theme && { account_theme: u.account_theme }),
    ...(u.appearance && { appearance: u.appearance }),
    id: u.id, email: u.email, handle: u.handle, updates_opt_in: u.updates_opt_in,
    bio: u.bio ?? "", country: u.country ?? null, currency: u.currency ?? null, created_at: u.created_at,
    // SPEC 20.14: absent until routines are visible for this person (mock rule in mock/routines.ts).
    ...(routinesFor(u.email) ? { time_zone: u.time_zone ?? null, routines: routinesFor(u.email) } : {}),
    // Account themes and profiles: absent until launched (mock/themes.ts).
    ...themeApi.me(u),
    // SPEC 30.14: absent until custom fields are visible for this person (launched globally, or a preview email).
    ...(fieldsSwitchFor(u.email) ? { fields: { visible: true } } : {}),
  };
}

const ADJ = ["quiet", "brave", "amber", "lucky", "misty", "swift", "gentle", "bold", "sunny", "velvet"];
const ANIMALS = ["otter", "heron", "lynx", "badger", "wren", "fox", "puffin", "marten", "hare", "newt"];
function newHandle() {
  const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)];
  return `${pick(ADJ)}-${pick(ANIMALS)}-${1000 + Math.floor(Math.random() * 9000)}`;
}

// ---------- routes

type Ctx = { req: Request; url: URL; caller: Caller; params: string[]; body: Record<string, unknown> };
type Handler = (ctx: Ctx) => unknown | Promise<unknown>;
class Created {
  value: unknown;
  constructor(value: unknown) {
    this.value = value;
  }
}
const created = (v: unknown) => new Created(v);
const routes: Array<[method: string, pattern: RegExp, handler: Handler]> = [];
const route = (method: string, path: string, handler: Handler) =>
  routes.push([method, new RegExp("^" + path.replace(/\{[a-z_]+\}/g, "([^/]+)") + "$"), handler]);

const NO_CONTENT = Symbol("no content");

// auth
route("POST", "/auth/code", ({ body }) => {
  const email = text("email", body.email, 254, true).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw invalid("email is not valid"); // the server's own words; the web says them plainly
  // Lets contributors see the "email could not be sent" state.
  if (email === "fail@example.com") {
    throw new HttpError(503, "email_unavailable", "We couldn't send your sign-in email right now. Please try again in a few minutes.");
  }
  // Lets contributors see the rate-limit message.
  if (email === "slow@example.com") throw new HttpError(429, "rate_limited", "Too many codes for this address", { retry_after: 300 });
  const attemptId = "att_" + randomToken(24);
  store.codes.set(email, { code: MOCK_LOGIN_CODE, attempts: 0, expires: Date.now() + 10 * 60_000, attempt_id: attemptId });
  console.log(`[mock api] login code for ${email}: ${MOCK_LOGIN_CODE}`);
  return new Response(JSON.stringify({ attempt_id: attemptId }), { status: 200, headers: { "content-type": "application/json", "x-dev-login-code": MOCK_LOGIN_CODE } });
});

route("POST", "/auth/verify", ({ body }) => {
  const email = text("email", body.email, 254, true).toLowerCase();
  const code = text("code", body.code, 12, true);
  const rec = store.codes.get(email);
  if (!rec || rec.expires < Date.now()) throw invalid("That code has expired. Ask for a new one.");
  rec.attempts += 1;
  if (rec.attempts > 5) throw new HttpError(429, "rate_limited", "Too many attempts. Ask for a new code.");
  if (code !== rec.code) throw invalid("That code isn't right");
  // The attempt from POST /auth/code; a verify without it is still accepted during the transition.
  if (body.attempt_id !== undefined && body.attempt_id !== rec.attempt_id) throw invalid("That code is for another sign-in. Ask for a new one.");
  store.codes.delete(email);
  // As the API: the choice applies only to the account this call creates; an existing account's is never changed here.
  let user = store.users.find((u) => u.email === email);
  const created = !user;
  if (!user) {
    const src = typeof body.src === "string" && /^[a-z0-9_.-]{1,64}$/.test(body.src) ? body.src : null;
    user = { id: newId("usr"), email, handle: newHandle(), updates_opt_in: body.updates_opt_in === true, created_at: nowIso(), signup_src: src };
    store.users.push(user);
  }
  const token = "mock_sess_" + randomToken(32);
  store.sessions.set(token, user.id);
  return { token, user: userSelf(user), created };
});

// Server SPEC 37: a one-time pass from this session to the OAuth sign-in pages, and (37.2) a pass redeemed for a session.
const handoffs = new Map<string, { userId: string; state: string; expires: number }>();
route("POST", "/auth/handoff", ({ caller, body }) => {
  const { user } = requireSession(caller);
  const state = (body as { state?: unknown } | null)?.state;
  if (typeof state !== "string" || !/^[A-Za-z0-9_-]{16,128}$/.test(state)) throw invalid("state is 16 to 128 letters, digits, - or _");
  const code = `hof_${randomToken()}`;
  handoffs.set(code, { userId: user.id, state, expires: Date.now() + 120_000 });
  return json({ code, expires_at: new Date(Date.now() + 120_000).toISOString() }, 201);
});
route("POST", "/auth/handoff/redeem", ({ body }) => {
  const b = (body ?? {}) as { code?: unknown; state?: unknown };
  const pass = typeof b.code === "string" ? handoffs.get(b.code) : undefined;
  if (!pass || pass.state !== b.state || pass.expires < Date.now()) throw invalid("This sign-in link has expired. Sign in with your email instead.");
  handoffs.delete(b.code as string);
  const token = "mock_sess_" + randomToken(32);
  store.sessions.set(token, pass.userId);
  return { session_token: token };
});

route("POST", "/auth/logout", ({ req, caller }) => {
  requireSession(caller);
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  store.sessions.delete(token);
  return NO_CONTENT;
});

// me
route("GET", "/me", ({ caller }) => userSelf(requireSession(caller).user));
route("PATCH", "/me", ({ caller, body }) => {
  const { user } = requireSession(caller);
  if (body.account_theme !== undefined && !isAccountTheme(body.account_theme)) throw invalid("Unknown account theme");
  if (body.appearance !== undefined && !isAppearanceMode(body.appearance)) throw invalid("Unknown appearance");
  themeApi.patch(user, body);
  if (body.handle !== undefined) {
    const h = text("handle", body.handle, 40, true).toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]{2,39}$/.test(h)) throw invalid("Handles are 3 to 40 letters, numbers and dashes");
    if (store.users.some((u) => u.handle === h && u.id !== user.id) || themeApi.held(h, user)) throw new HttpError(409, "conflict", "That handle is taken");
    const old = user.handle;
    user.handle = h;
    if (old !== h) themeApi.renamed(user, old);
  }
  if (typeof body.updates_opt_in === "boolean") user.updates_opt_in = body.updates_opt_in;
  // SPEC 20.4: an IANA zone for new routines, set on the web.
  if (body.time_zone !== undefined && routinesFor(user.email)) {
    const tz = String(body.time_zone);
    try {
      new Intl.DateTimeFormat("en", { timeZone: tz });
    } catch {
      throw invalid("time_zone must be an IANA time zone like Europe/London");
    }
    user.time_zone = tz;
  }
  // SPEC 12.2
  if (body.bio !== undefined) user.bio = text("bio", body.bio, 600);
  if (body.country !== undefined) {
    const v = body.country == null || body.country === "" ? null : String(body.country).toUpperCase();
    if (v !== null && (!/^[A-Z]{2}$/.test(v) || v === "UK")) throw invalid(v === "UK" ? "country: use GB for the United Kingdom" : "country must be a two-letter ISO code like GB");
    user.country = v;
  }
  if (body.currency !== undefined) {
    const v = body.currency == null || body.currency === "" ? null : String(body.currency).toUpperCase();
    if (v !== null && !/^[A-Z]{3}$/.test(v)) throw invalid("currency must be a three-letter ISO code like USD");
    user.currency = v;
  }
  if (body.account_theme !== undefined) user.account_theme = body.account_theme;
  if (body.appearance !== undefined) user.appearance = body.appearance;
  return userSelf(user);
});
route("DELETE", "/me", ({ caller }) => {
  const { user } = requireSession(caller);
  themeApi.forget(user);
  store.users = store.users.filter((u) => u.id !== user.id);
  for (const [t, uid] of store.sessions) if (uid === user.id) store.sessions.delete(t);
  return userSelf(user);
});

route("GET", "/whoami", ({ caller }) => {
  if (!caller) throw unauthorized();
  return actorRef(caller);
});

route("GET", "/me/invites", ({ caller }) => {
  const c = requireSession(caller);
  return store.members
    .filter((m) => m.status === "invited" && m.invited_email === c.user.email)
    .filter((m) => !store.members.some((x) => x.list_id === m.list_id && x.user_id === c.user.id && x.status === "active"))
    .map((m) => {
      const l = getList(m.list_id);
      return { list: { id: l.id, title: l.title, owner_handle: userById(l.owner_id).handle }, invited_at: m.created_at };
    });
});

route("POST", "/me/invites/{list_id}/accept", ({ caller, params }) => {
  const c = requireSession(caller);
  const m = store.members.find((x) => x.list_id === params[0] && x.status === "invited" && x.invited_email === c.user.email);
  if (!m) throw notFound("No pending invite for this list");
  m.user_id = c.user.id;
  m.status = "active";
  joinAllScopeAgents(c.user.id, m.list_id);
  return listSummary(getList(m.list_id), c);
});

/** API-key agents that cover every list their person writes join a list that person just created or joined. */
function joinAllScopeAgents(userId: string, listId: string) {
  for (const a of store.agents) {
    if (a.owner_id === userId && a.kind === "api_key" && a.scope === "all" && !a.list_ids.includes(listId)) a.list_ids.push(listId);
  }
}

route("GET", "/me/lists", ({ caller, url }) => {
  if (!caller) throw unauthorized();
  if (url.searchParams.get("include") === "summary") return { data: listsWithSummary(caller), next_cursor: null };
  return store.lists
    .filter((l) => canWrite(caller, l.id))
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .map((l) => listSummary(l, caller));
});

route("GET", "/me/feed", ({ caller, url }) => {
  const c = requireSession(caller);
  const listId = url.searchParams.get("list_id");
  const mine = new Set(store.lists.filter((l) => canWrite(c, l.id)).map((l) => l.id));
  const rows = store.entries
    .filter((e) => mine.has(e.list_id) && (!listId || e.list_id === listId) && isLiveEntry(e))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map(feedRow);
  return paginate(rows, url.searchParams.get("cursor"));
});

// GET /me/activity (server 4e7db49): every kind of event on the lists the person writes, theirs included, newest
// first. The mock has no event log for its seed, so it derives the events from what the store holds.
route("GET", "/me/activity", ({ caller, url }) => {
  const c = requireSession(caller);
  const listId = url.searchParams.get("list_id");
  const lists = store.lists.filter((l) => canWrite(c, l.id) && (!listId || l.id === listId));
  const ids = new Set(lists.map((l) => l.id));
  const listOf = (id: string) => {
    const l = store.lists.find((x) => x.id === id)!;
    return { id: l.id, title: l.title };
  };
  const itemOf = (id: string | null | undefined) => {
    const i = id ? store.items.find((x) => x.id === id) : null;
    return i ? { id: i.id, text: i.text } : null;
  };
  const actor = (a: ActorRef): ActivityEvent["actor"] =>
    a.kind === "user" ? { kind: "person", name: a.handle, handle: a.handle } : a.kind === "agent" ? { kind: "agent", name: a.name, handle: a.owner_handle } : { kind: "outsider", name: a.name ?? "An outside agent" };
  const by = (a: ActorRef): ActivityEvent["by"] =>
    a.kind === "user" && a.handle === c.user.handle ? "you" : a.kind === "agent" && a.owner_handle === c.user.handle ? "your_agent" : "other";
  const out: Array<Omit<ActivityEvent, "id">> = [];
  const ev = (type: ActivityEvent["type"], at: string, list: string, item: string | null | undefined, who: ActorRef, text: ActivityEvent["text"]) =>
    out.push({ type, at, list: listOf(list), item: itemOf(item), actor: actor(who), by: by(who), text });
  for (const i of store.items.filter((x) => ids.has(x.list_id) && isLiveItem(x))) {
    ev("item.created", i.created_at, i.list_id, i.id, i.created_by, {});
    if (i.purchase) ev("item.purchased", i.purchase.purchased_at, i.list_id, i.id, i.purchase.purchased_by, i.purchase.price ? { price: { amount: i.purchase.price, currency: i.purchase.currency ?? "USD" } } : {});
    if (i.completion) ev("item.status_changed", i.completion.completed_at, i.list_id, i.id, i.completion.completed_by, { status: "done", ...(i.completion.note ? { status_note: i.completion.note } : {}) });
    else if (i.status === "in_progress" && i.claimed_by && i.claimed_at) ev("item.status_changed", i.claimed_at, i.list_id, i.id, i.claimed_by, { status: "in_progress", ...(i.status_note ? { status_note: i.status_note } : {}) });
  }
  for (const e of store.entries.filter((x) => ids.has(x.list_id) && isLiveEntry(x))) {
    const prices = store.prices.filter((p) => p.entry_id === e.id).sort((a, b) => a.posted_at.localeCompare(b.posted_at));
    const first = prices[0];
    ev(e.status === "suggested" ? "entry.suggested" : "entry.listed", e.created_at, e.list_id, e.item_id, e.author, {
      entry_title: e.title,
      ...(first ? { price: { amount: first.price, currency: first.currency, verified: first.verified ?? false } } : {}),
    });
    for (const p of prices.slice(1)) ev("price.posted", p.posted_at, e.list_id, e.item_id, p.posted_by, { entry_title: e.title, price: { amount: p.price, currency: p.currency, verified: p.verified ?? false } });
  }
  // SPEC 33: "@pat left the list".
  for (const d of store.departures.filter((x) => ids.has(x.list_id))) ev("member.left", d.at, d.list_id, null, { kind: "user", handle: d.handle }, {});
  for (const cm of store.comments.filter((x) => ids.has(x.list_id) && isLiveComment(x))) {
    const item = cm.target_type === "item" ? cm.target_id : store.entries.find((e) => e.id === cm.target_id)?.item_id;
    ev("comment.created", cm.created_at, cm.list_id, item, cm.author, { comment: cm.body.length > 280 ? `${cm.body.slice(0, 277).replace(/\s+\S*$/, "")}…` : cm.body });
  }
  for (const q of store.questions) {
    const i = store.items.find((x) => x.id === q.item_id);
    if (!i || !isLiveItem(i) || !ids.has(i.list_id)) continue;
    ev("question.asked", q.asked_at, i.list_id, i.id, q.asked_by, { question: q.text, options: q.options });
    if (q.answer) ev("question.answered", q.answer.answered_at, i.list_id, i.id, q.answer.answered_by, { question: q.text, answer: q.answer.text });
  }
  // routine.changed (SPEC 20.10), to writers once routines are visible to them, with the routine as it was then and the
  // change (server 20fc40b).
  if (routinesFor(c.user.email)?.visible) {
    for (const x of routineStore.changes) {
      const r = routineStore.routines.find((y) => y.id === x.routine_id);
      if (!r?.list_id || !ids.has(r.list_id)) continue;
      ev("routine.changed", x.at, r.list_id, null, x.by, { routine: { id: r.id, name: x.name ?? r.name, name_by: x.name_by ?? r.name_by }, change: x.change });
    }
  }
  // SPEC 28.4: reactions, writers only (ids holds only lists the caller writes).
  for (const x of store.reactionLog.filter((r) => ids.has(r.list_id))) ev(x.type, x.at, x.list_id, x.item_id, x.by, { reaction: { choice: x.choice, previous: x.previous }, ...(x.entry_title ? { entry_title: x.entry_title } : {}) });
  // A type this page doesn't know yet, as a newer server might send (seeded for routines@example.com's Kitchen only):
  // the page must show no row for it.
  for (const u of store.unknownEvents.filter((x) => ids.has(x.list_id))) ev(u.type as ActivityEvent["type"], u.at, u.list_id, null, u.by, {});
  const rows = out.sort((a, b) => b.at.localeCompare(a.at)).map((e, n) => ({ id: String(out.length - n), ...e }));
  const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") ?? "50", 10) || 50));
  const cursor = url.searchParams.get("cursor");
  const start = cursor ? rows.findIndex((r) => r.id === cursor) + 1 : 0;
  const data = rows.slice(start, start + limit);
  return { data, next_cursor: start + limit < rows.length ? data.at(-1)!.id : null };
});

// SPEC 23: page views from the web Worker (with the proxy secret on the real server), and the owner's traffic report.
const VISIT_PATHS = new Set([
  "/", "/about", "/connect", "/connect/key", "/developers", "/developers.md", "/login",
  "/for", "/for/:slug", "/compare", "/compare/:slug", "/themes", "/themes/:slug", "/templates", "/templates/:slug",
  "/start", "/l/:id", "/l/:id/settings", "/claim", "/claim/:token", "/invite/:token",
  "/feedback", "/feedback/:id", "/unsubscribe/:token", "/report", "/privacy", "/terms",
  "/skills", "/search", "/authorize",
  "/app", "/app/new", "/app/activity", "/app/needs-you", "/app/preferences", "/app/routines", "/app/skills", "/app/account", "/app/traffic", "/app/lists/:id/settings",
  "/llms.txt", "/agents.txt", "/skill.md",
]);
/** SPEC 58: the pages of account themes, known only while themes are on. Refused as any unknown path until then. */
const THEME_VISIT_PATHS = new Set(["/themes/community", "/u/:handle", "/u/:handle/:slug", "/t/:id", "/app/customize"]);
/** Tests only: every visit as it was sent, the refused ones too (GET /__visits). */
let visitsSent: unknown[] = [];
route("GET", "/__visits", () => ({ sent: visitsSent }));
route("POST", "/internal/visit", ({ req, body }) => {
  visitsSent.push(body);
  const path = String(body.path ?? "");
  // The switch is read from this request: another one may have set the mock's own since.
  const known = VISIT_PATHS.has(path) || (THEME_VISIT_PATHS.has(path) && req.headers.get("x-sharelist-themes") === "on");
  if (!known) throw invalid("path is not a known page");
  const host = typeof body.ref_host === "string" ? body.ref_host.toLowerCase().replace(/^www\./, "") : "direct";
  // The page counts; our own host is never a source (the server's OWN; localhost in development).
  const own = host === "sharelist.app" || host === "localhost";
  const tag = typeof body.tag === "string" && /^[a-z0-9_-]{1,32}$/.test(body.tag) ? body.tag : null;
  store.visits.push({ at: nowIso(), path, ref_host: own ? "" : host || "direct", tag, signed_in: body.signed_in === true });
  return new Response(null, { status: 204 });
});
/** Who may read the traffic report (on the server, a configured list; here the demo owner). */
const TRAFFIC_READERS = new Set(["usr_demo"]);
const BARE_LAYOUTS = new Set(["sheet", "today", "checklist", "doc", "board", "sections", "heat", "tracker", "gallery"]);
function layoutOfList(l: ListRow): string {
  const raw = l.theme ? l.theme.split("--")[0] : "";
  if (raw && BARE_LAYOUTS.has(raw)) return raw === "today" ? "checklist" : raw;
  const f = fmt(l);
  return f === "tasks" ? "checklist" : f === "research" ? "doc" : "sheet";
}
function isThemedList(l: ListRow): boolean {
  if (!l.theme) return false;
  return l.theme.includes("--") || !BARE_LAYOUTS.has(l.theme);
}
function normalizeAgentClient(name: string): string {
  const s = name.trim();
  if (/claude/i.test(s)) return "Claude";
  if (/chatgpt|openai/i.test(s)) return "ChatGPT";
  if (/codex/i.test(s)) return "Codex";
  if (/cursor|grok build/i.test(s)) return "Grok Build";
  if (/gemini/i.test(s)) return "Gemini";
  if (/openclaw/i.test(s)) return "OpenClaw";
  return s || "Other";
}
route("GET", "/me/traffic", ({ caller, url }): TrafficReport => {
  const c = requireSession(caller);
  if (!TRAFFIC_READERS.has(c.user.id)) throw notFound("Not found");
  const days = Math.min(30, Math.max(1, parseInt(url.searchParams.get("days") ?? "30", 10) || 30));
  const nowMs = Date.now();
  const since = new Date(nowMs - (days - 1) * 86_400_000);
  since.setUTCHours(0, 0, 0, 0);
  const sinceMs = since.getTime();
  const day = (iso: string) => iso.slice(0, 10);

  const visits = store.visits.filter((v) => Date.parse(v.at) >= sinceMs);
  const realUsers = store.users.filter((u) => !u.placeholder);
  const realUserIds = new Set(realUsers.map((u) => u.id));
  const userByHandle = new Map(realUsers.map((u) => [u.handle, u.id]));
  const agentById = new Map(store.agents.map((a) => [a.id, a]));
  const signUps = realUsers.filter((u) => u.signup_src !== undefined && Date.parse(u.created_at) >= sinceMs);

  type ActionSample = {
    at: string;
    actor: "people" | "agents" | "outside";
    personId: string | null;
    agentId: string | null;
    listId: string | null;
  };
  const samples: ActionSample[] = [];
  const pushActor = (at: string, actor: ActorRef | null | undefined, listId: string | null, fallbackUserId: string | null = null) => {
    if (!at) return;
    if (actor?.kind === "user") {
      const uid = userByHandle.get(actor.handle) ?? fallbackUserId;
      samples.push({ at, actor: "people", personId: uid && realUserIds.has(uid) ? uid : null, agentId: null, listId });
    } else if (actor?.kind === "agent") {
      const ag = agentById.get(actor.agent_id);
      const uid = ag?.owner_id ?? userByHandle.get(actor.owner_handle) ?? fallbackUserId;
      samples.push({ at, actor: "agents", personId: uid && realUserIds.has(uid) ? uid : null, agentId: actor.agent_id, listId });
    } else if (actor?.kind === "outside") {
      samples.push({ at, actor: "outside", personId: null, agentId: null, listId });
    } else if (fallbackUserId && realUserIds.has(fallbackUserId)) {
      samples.push({ at, actor: "people", personId: fallbackUserId, agentId: null, listId });
    }
  };

  let lists_created = 0;
  let items_added = 0;
  let products_posted = 0;
  let updates_posted = 0;
  let answers_posted = 0;
  let prices_posted = 0;
  let items_completed = 0;
  let comments_posted = 0;
  let questions_asked = 0;
  let questions_answered = 0;
  let reactions_set = 0;
  let routines_run = 0;
  let invites_accepted = 0;
  let suggestions_promoted = 0;
  let unclaimed_started = 0;
  let unclaimed_claimed = 0;

  const inPeriod = (iso: string) => Date.parse(iso) >= sinceMs;
  const activeListIds = new Set<string>();

  for (const l of store.lists) {
    if (realUserIds.has(l.owner_id)) pushActor(l.created_at, null, l.id, l.owner_id);
    if (inPeriod(l.created_at)) {
      lists_created += 1;
      activeListIds.add(l.id);
    }
  }
  for (const it of store.items) {
    if (it.spam_at) continue;
    pushActor(it.created_at, it.created_by, it.list_id);
    if (inPeriod(it.created_at)) {
      items_added += 1;
      activeListIds.add(it.list_id);
    }
    const doneAt = it.completion?.completed_at ?? it.purchase?.purchased_at ?? null;
    const doneBy = it.completion?.completed_by ?? it.purchase?.purchased_by ?? null;
    if (doneAt) {
      pushActor(doneAt, doneBy, it.list_id);
      if (inPeriod(doneAt)) {
        items_completed += 1;
        activeListIds.add(it.list_id);
      }
    }
  }
  for (const e of store.entries) {
    if (e.spam_at) continue;
    pushActor(e.created_at, e.author, e.list_id);
    if (inPeriod(e.created_at)) {
      const k = e.kind ?? "product";
      if (k === "update") updates_posted += 1;
      else if (k === "answer") answers_posted += 1;
      else products_posted += 1;
      activeListIds.add(e.list_id);
    }
    if (e.promoted_at) {
      pushActor(e.promoted_at, e.promoted_by, e.list_id);
      if (inPeriod(e.promoted_at)) {
        suggestions_promoted += 1;
        activeListIds.add(e.list_id);
      }
    }
  }
  const entryListById = new Map(store.entries.map((e) => [e.id, e.list_id]));
  for (const p of store.prices) {
    const listId = entryListById.get(p.entry_id) ?? null;
    pushActor(p.posted_at, p.posted_by, listId);
    if (inPeriod(p.posted_at)) {
      prices_posted += 1;
      if (listId) activeListIds.add(listId);
    }
  }
  for (const cm of store.comments) {
    if (cm.spam_at) continue;
    pushActor(cm.created_at, cm.author, cm.list_id);
    if (inPeriod(cm.created_at)) {
      comments_posted += 1;
      activeListIds.add(cm.list_id);
    }
  }
  const itemListById = new Map(store.items.map((it) => [it.id, it.list_id]));
  for (const q of store.questions) {
    const listId = itemListById.get(q.item_id) ?? null;
    pushActor(q.asked_at, q.asked_by, listId);
    if (inPeriod(q.asked_at)) {
      questions_asked += 1;
      if (listId) activeListIds.add(listId);
    }
    if (q.answer) {
      pushActor(q.answer.answered_at, q.answer.answered_by, listId);
      if (inPeriod(q.answer.answered_at)) {
        questions_answered += 1;
        if (listId) activeListIds.add(listId);
      }
    }
  }
  for (const r of store.reactions) {
    pushActor(r.at, null, r.list_id, r.user_id);
    if (inPeriod(r.at)) {
      reactions_set += 1;
      activeListIds.add(r.list_id);
    }
  }
  for (const run of routineStore.runs) {
    const rt = routineStore.routines.find((x) => x.id === run.routine_id);
    const listId = rt?.list_id ?? null;
    const ownerId = rt?.user_id ?? (listId ? store.lists.find((l) => l.id === listId)?.owner_id ?? null : null);
    if (run.started_at) {
      samples.push({ at: run.started_at, actor: "agents", personId: ownerId && realUserIds.has(ownerId) ? ownerId : null, agentId: `routine_${run.routine_id}`, listId });
      if (inPeriod(run.started_at)) {
        routines_run += 1;
        if (listId) activeListIds.add(listId);
      }
    }
  }
  for (const m of store.members) {
    if (m.role === "member" && m.status === "active" && m.user_id && realUserIds.has(m.user_id)) {
      pushActor(m.created_at, null, m.list_id, m.user_id);
      if (inPeriod(m.created_at)) {
        invites_accepted += 1;
        activeListIds.add(m.list_id);
      }
    }
  }
  for (const cl of store.claims) {
    if (cl.kind !== "unclaimed") continue;
    const l = store.lists.find((x) => x.id === cl.list_id);
    if (l && inPeriod(l.created_at)) unclaimed_started += 1;
    if (cl.used_by && realUserIds.has(cl.used_by)) {
      unclaimed_claimed += 1;
    }
  }

  const periodSamples = samples.filter((s) => inPeriod(s.at));
  const byActor = { people: 0, agents: 0, outside: 0 };
  const personDays = new Map<string, Set<string>>();
  const humanActive = new Set<string>();
  const agentActivePeople = new Set<string>();
  const activeAgentIds = new Set<string>();
  for (const s of periodSamples) {
    byActor[s.actor] += 1;
    if (s.personId) {
      let set = personDays.get(s.personId);
      if (!set) personDays.set(s.personId, (set = new Set()));
      set.add(day(s.at));
      if (s.actor === "people") humanActive.add(s.personId);
      if (s.actor === "agents") agentActivePeople.add(s.personId);
    }
    if (s.agentId && agentById.has(s.agentId)) activeAgentIds.add(s.agentId);
  }
  const agentUses = store.agents
    .filter((a) => a.last_used_at)
    .map((a) => ({ at: a.last_used_at!, agentId: a.id, personId: realUserIds.has(a.owner_id) ? a.owner_id : null }));
  for (const a of store.agents) {
    if (a.last_used_at && inPeriod(a.last_used_at)) {
      activeAgentIds.add(a.id);
      if (realUserIds.has(a.owner_id)) {
        agentActivePeople.add(a.owner_id);
        let set = personDays.get(a.owner_id);
        if (!set) personDays.set(a.owner_id, (set = new Set()));
        set.add(day(a.last_used_at));
      }
    }
  }

  const windowPeople = (windowDays: number, humanOnly: boolean) => {
    const cut = Date.parse(day(new Date(nowMs).toISOString())) - (windowDays - 1) * 86_400_000;
    const set = new Set<string>();
    for (const s of samples) {
      if (Date.parse(s.at) < cut || !s.personId) continue;
      if (humanOnly && s.actor !== "people") continue;
      set.add(s.personId);
    }
    if (!humanOnly) {
      for (const u of agentUses) if (u.personId && Date.parse(u.at) >= cut) set.add(u.personId);
    }
    return set.size;
  };

  const frequency = { days_1: 0, days_2_3: 0, days_4_7: 0, days_8_plus: 0 };
  let totalActiveDays = 0;
  let returningPeople = 0;
  for (const ds of personDays.values()) {
    const n = ds.size;
    totalActiveDays += n;
    if (n >= 2) returningPeople += 1;
    if (n === 1) frequency.days_1 += 1;
    else if (n <= 3) frequency.days_2_3 += 1;
    else if (n <= 7) frequency.days_4_7 += 1;
    else frequency.days_8_plus += 1;
  }

  const per_day = Array.from({ length: days }, (_, i) => {
    const date = new Date(sinceMs + i * 86_400_000).toISOString().slice(0, 10);
    const vs = visits.filter((v) => day(v.at) === date);
    const si = vs.filter((v) => v.signed_in).length;
    const daySamples = periodSamples.filter((s) => day(s.at) === date);
    const dayPeople = new Set<string>();
    const dayAgents = new Set<string>();
    for (const s of daySamples) {
      if (s.personId) dayPeople.add(s.personId);
      if (s.agentId && agentById.has(s.agentId)) dayAgents.add(s.agentId);
    }
    for (const u of agentUses) {
      if (day(u.at) !== date) continue;
      if (u.personId) dayPeople.add(u.personId);
      dayAgents.add(u.agentId);
    }
    return {
      date,
      visits: vs.length,
      signed_in: si,
      signed_out: vs.length - si,
      sign_ups: signUps.filter((u) => day(u.created_at) === date).length,
      active_people: dayPeople.size,
      active_agents: dayAgents.size,
      actions: daySamples.length,
    };
  });

  const formats: Array<"shopping" | "tasks" | "research"> = ["shopping", "tasks", "research"];
  const by_format = formats.map((f) => {
    const matching = store.lists.filter((l) => fmt(l) === f);
    return {
      format: f,
      created: matching.filter((l) => inPeriod(l.created_at)).length,
      active: matching.filter((l) => activeListIds.has(l.id)).length,
      total: matching.length,
    };
  });
  const visibility = {
    public_created: store.lists.filter((l) => vis(l) === "public" && inPeriod(l.created_at)).length,
    private_created: store.lists.filter((l) => vis(l) === "private" && inPeriod(l.created_at)).length,
    public_total: store.lists.filter((l) => vis(l) === "public").length,
    private_total: store.lists.filter((l) => vis(l) === "private").length,
  };
  const layoutMap = new Map<string, { active: number; total: number }>();
  let themed_total = 0;
  for (const l of store.lists) {
    const name = layoutOfList(l);
    const cur = layoutMap.get(name) ?? { active: 0, total: 0 };
    cur.total += 1;
    if (activeListIds.has(l.id)) cur.active += 1;
    layoutMap.set(name, cur);
    if (isThemedList(l)) themed_total += 1;
  }
  const layouts = [...layoutMap.entries()]
    .map(([name, counts]) => ({ name, active: counts.active, total: counts.total }))
    .sort((a, b) => b.active - a.active || b.total - a.total);

  const clientMap = new Map<string, { active: number; total: number; oauth: number; keys: number }>();
  for (const a of store.agents) {
    const name = normalizeAgentClient(a.name);
    const cur = clientMap.get(name) ?? { active: 0, total: 0, oauth: 0, keys: 0 };
    cur.total += 1;
    if (activeAgentIds.has(a.id)) cur.active += 1;
    if (a.kind === "oauth") cur.oauth += 1;
    else cur.keys += 1;
    clientMap.set(name, cur);
  }
  const clients = [...clientMap.entries()]
    .map(([name, counts]) => ({ name, ...counts }))
    .sort((a, b) => b.active - a.active || b.total - a.total);

  const scale = days <= 7 ? 0.35 : 1;
  const scaled = (n: number) => Math.max(1, Math.round(n * scale));
  const mcp_tools = [
    { name: "get_list", calls: scaled(148), errors: 0 },
    { name: "add_entry", calls: scaled(84), errors: scaled(2) },
    { name: "get_updates", calls: scaled(71), errors: 0 },
    { name: "needs_you", calls: scaled(53), errors: 0 },
    { name: "post_price", calls: scaled(39), errors: 1 },
    { name: "ask_owner", calls: scaled(22), errors: 0 },
  ];
  const mcp_clients = [
    { name: "claude", calls: scaled(236) },
    { name: "chatgpt", calls: scaled(112) },
    { name: "codex", calls: scaled(69) },
  ];

  // Funnel across all live accounts (calm, non-zero steps in the mock).
  const ownersWithList = new Set(store.lists.filter((l) => realUserIds.has(l.owner_id)).map((l) => l.owner_id));
  const usersWithItem = new Set(
    store.items
      .map((it) => (it.created_by.kind === "user" ? userByHandle.get(it.created_by.handle) : null))
      .filter((id): id is string => Boolean(id && ownersWithList.has(id))),
  );
  const usersWithAgent = new Set(store.agents.map((a) => a.owner_id).filter((id) => usersWithItem.has(id)));
  const usersWithAgentWork = new Set(
    samples
      .filter((s) => s.actor === "agents" && s.personId && usersWithAgent.has(s.personId))
      .map((s) => s.personId!),
  );
  const usersDecided = new Set(
    [
      ...store.items
        .filter((it) => it.completion || it.purchase)
        .map((it) => {
          const by = it.completion?.completed_by ?? it.purchase?.purchased_by;
          return by?.kind === "user" ? userByHandle.get(by.handle) : null;
        }),
      ...store.questions
        .filter((q) => q.answer?.answered_by.kind === "user")
        .map((q) => (q.answer?.answered_by.kind === "user" ? userByHandle.get(q.answer.answered_by.handle) : null)),
      ...store.reactions.map((r) => r.user_id),
    ].filter((id): id is string => Boolean(id && usersWithAgentWork.has(id))),
  );

  const skillsUsers = new Set(store.skills.filter((sk) => realUserIds.has(sk.user_id)).map((sk) => sk.user_id)).size;

  const usage: TrafficUsage = {
    people: {
      total_accounts: realUsers.length,
      active_in_period: personDays.size,
      human_active_in_period: humanActive.size,
      agent_active_in_period: agentActivePeople.size,
      dau: windowPeople(1, false),
      wau: windowPeople(7, false),
      mau: windowPeople(30, false),
      human_dau: windowPeople(1, true),
      human_wau: windowPeople(7, true),
      human_mau: windowPeople(30, true),
      returning_people: returningPeople,
      avg_active_days: personDays.size ? Number((totalActiveDays / personDays.size).toFixed(1)) : 0,
      frequency,
    },
    lists: {
      total: store.lists.length,
      active: activeListIds.size,
      created: lists_created,
      by_format,
      visibility,
      layouts,
      themed_total,
    },
    actions: {
      total: periodSamples.length,
      by_actor: byActor,
      lists_created,
      items_added,
      products_posted,
      updates_posted,
      answers_posted,
      prices_posted,
      items_completed,
      comments_posted,
      questions_asked,
      questions_answered,
      reactions_set,
      routines_run,
      invites_accepted,
      suggestions_promoted,
      unclaimed_started,
      unclaimed_claimed,
      skills_users: skillsUsers,
    },
    agents: {
      connected_total: store.agents.length,
      active_in_period: activeAgentIds.size,
      clients,
      mcp_tools,
      mcp_clients,
      mcp_hosts: [
        { host: "sharelist", calls: scaled(391), authenticated: scaled(352) },
        { host: "legacy", calls: scaled(26), authenticated: scaled(19) },
      ],
    },
    funnel: {
      scope: "all_time",
      signed_up: realUsers.length,
      made_list: ownersWithList.size,
      added_item: usersWithItem.size,
      connected_agent: usersWithAgent.size,
      agent_worked: usersWithAgentWork.size,
      person_decided: usersDecided.size,
    },
  };

  const top = (key: (v: (typeof visits)[number]) => string | null) => {
    const m = new Map<string, number>();
    for (const v of visits) {
      const k = key(v);
      if (k) m.set(k, (m.get(k) ?? 0) + 1);
    }
    return [...m].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([name, n]) => ({ name, visits: n }));
  };
  const bySrc = new Map<string, number>();
  for (const u of signUps) bySrc.set(u.signup_src ?? "unknown", (bySrc.get(u.signup_src ?? "unknown") ?? 0) + 1);
  const signedIn = visits.filter((v) => v.signed_in).length;
  return {
    days,
    since: since.toISOString(),
    per_day,
    totals: { visits: visits.length, signed_in: signedIn, signed_out: visits.length - signedIn, sign_ups: signUps.length },
    sources: top((v) => v.ref_host || null),
    tags: top((v) => v.tag),
    paths: top((v) => v.path),
    sign_ups_by_source: [...bySrc].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([name, n]) => ({ name, sign_ups: n })),
    usage,
  };
});

// SPEC 13.6: account keys (ak_) agents made for themselves; the person can see and remove them.
route("GET", "/me/agent-keys", ({ caller }) => {
  const c = requireSession(caller);
  return store.agents.filter((a) => a.owner_id === c.user.id && a.kind === "account").map(agentOut);
});
route("DELETE", "/me/agent-keys/{id}", ({ caller, params }) => {
  const c = requireSession(caller);
  const a = store.agents.find((x) => x.id === params[0] && x.owner_id === c.user.id && x.kind === "account");
  if (!a) throw notFound("Key not found");
  store.agents = store.agents.filter((x) => x !== a);
  return store.agents.filter((x) => x.owner_id === c.user.id && x.kind === "account").map(agentOut);
});

// Feature-email unsubscribe links. Mock: unsub_<anything> is a valid token, once.
const unsubscribed = new Set<string>();
// Mock: an unsub_owners_ token is from an email about owners (SPEC 31).
route("GET", "/unsubscribe/{token}", ({ params }) => ({ valid: /^unsub_[a-z0-9_-]{4,60}$/i.test(params[0]), unsubscribed: unsubscribed.has(params[0]), ...(params[0].startsWith("unsub_owners_") ? { kind: "owner_changes" as const } : {}) }));
route("POST", "/unsubscribe", ({ body }) => {
  const token = text("token", body.token, 200, true);
  if (!/^unsub_[a-z0-9_-]{4,60}$/i.test(token)) throw notFound("This link doesn't work");
  unsubscribed.add(token);
  return NO_CONTENT;
});

// SPEC 14.2: a person's skills. A web session only: any agent credential is refused, for every route.
const SKILL_LIMIT = 20;
const BUILT_IN_SKILLS = new Set(["shop-a-want-list", "work-a-task-list", "research-a-question-list"]);

function skillSession(caller: Caller) {
  if (!caller) throw unauthorized();
  if (caller.kind !== "user") throw forbidden("Only a signed-in person can change skills.");
  return caller.user;
}

function skillOut(k: SkillRow): Skill {
  // The URI names the skill, never the person (SPEC 14.3); the mock's form is illustrative.
  return { id: k.id, name: k.name, title: k.title, description: k.description, body: k.body, enabled: k.enabled, uri: `skill://${k.name}/SKILL.md`, created_at: k.created_at, updated_at: k.updated_at };
}

function skillName(userId: string, title: string): string {
  const base = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 56) || "skill";
  const taken = new Set(store.skills.filter((k) => k.user_id === userId).map((k) => k.name));
  let name = base;
  for (let n = 2; taken.has(name) || BUILT_IN_SKILLS.has(name); n++) name = `${base}-${n}`;
  return name;
}

function skillFields(body: Record<string, unknown>, partial: boolean) {
  const out: Partial<Pick<SkillRow, "title" | "description" | "body" | "enabled">> = {};
  if (!partial || body.title !== undefined) {
    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (!title) throw invalid("title is required");
    if (title.length > 80) throw invalid("title must be at most 80 characters");
    out.title = title;
  }
  if (!partial || body.body !== undefined) {
    const text = typeof body.body === "string" ? body.body.trim() : "";
    if (!text) throw invalid("body is required");
    if (text.length > 20000) throw invalid("body must be at most 20000 characters");
    out.body = text;
  }
  if (body.description !== undefined && body.description !== null) {
    const d = String(body.description).trim();
    if (d.length > 300) throw invalid("description must be at most 300 characters");
    out.description = d;
  } else if (!partial) out.description = "";
  if (body.enabled !== undefined) {
    if (typeof body.enabled !== "boolean") throw invalid("enabled must be true or false");
    out.enabled = body.enabled;
  } else if (!partial) out.enabled = true;
  return out;
}

route("GET", "/me/skills", ({ caller }) => {
  const user = skillSession(caller);
  return { data: store.skills.filter((k) => k.user_id === user.id).sort((a, b) => a.created_at.localeCompare(b.created_at)).map(skillOut) };
});

route("POST", "/me/skills", ({ caller, body }) => {
  const user = skillSession(caller);
  if (store.skills.filter((k) => k.user_id === user.id).length >= SKILL_LIMIT) {
    throw new HttpError(429, "rate_limited", `You have ${SKILL_LIMIT} skills. Delete one to add another.`);
  }
  const f = skillFields(body, false);
  const t = nowIso();
  const k: SkillRow = { id: newId("skl"), user_id: user.id, name: skillName(user.id, f.title!), title: f.title!, description: f.description ?? "", body: f.body!, enabled: f.enabled ?? true, created_at: t, updated_at: t };
  store.skills.push(k);
  return created(skillOut(k));
});

route("PATCH", "/me/skills/{id}", ({ caller, params, body }) => {
  const user = skillSession(caller);
  const k = store.skills.find((x) => x.id === params[0] && x.user_id === user.id);
  if (!k) throw notFound("Skill not found");
  Object.assign(k, skillFields(body, true), { updated_at: nowIso() });
  return skillOut(k);
});

route("DELETE", "/me/skills/{id}", ({ caller, params }) => {
  const user = skillSession(caller);
  const k = store.skills.find((x) => x.id === params[0] && x.user_id === user.id);
  if (!k) throw notFound("Skill not found");
  store.skills = store.skills.filter((x) => x !== k);
  return NO_CONTENT;
});

route("GET", "/me/agents", ({ caller, url }) => {
  const c = requireSession(caller);
  const listId = url.searchParams.get("list_id");
  return store.agents
    .filter((a) => a.owner_id === c.user.id && (!listId || a.list_ids.includes(listId)))
    .map(agentOut);
});

route("DELETE", "/agents/{id}", ({ caller, params, url }) => {
  const c = requireSession(caller);
  const a = store.agents.find((x) => x.id === params[0]);
  const listId = url.searchParams.get("list_id");
  // With list_id: this list only, for the agent's person or the list's owner (as the API does). A key left with no
  // list is revoked.
  if (a && listId && a.list_ids.includes(listId) && (a.owner_id === c.user.id || roleOf(c, listId) === "owner")) {
    a.list_ids = a.list_ids.filter((id) => id !== listId);
    if (a.kind === "key" && a.list_ids.length === 0) store.agents = store.agents.filter((x) => x !== a);
    return store.agents.filter((x) => x.list_ids.includes(listId)).map(agentOut);
  }
  if (!a || a.owner_id !== c.user.id) throw notFound("Agent not found");
  store.agents = store.agents.filter((x) => x !== a);
  return store.agents.filter((x) => x.owner_id === c.user.id).map(agentOut);
});

route("GET", "/lists/{id}/agents", ({ caller, params }) => {
  const c = requireSession(caller);
  const l = getList(params[0]);
  const role = roleOf(c, l.id);
  if (!role) throw forbidden();
  return store.agents
    .filter((a) => a.list_ids.includes(l.id) && (role === "owner" || a.owner_id === c.user.id))
    .map(agentOut);
});

// public feed + lists
route("GET", "/feed", ({ url }) => {
  const rows = store.entries
    .filter((e) => e.status === "listed" && isLiveEntry(e) && isPublic(e.list_id))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map(feedRow);
  return paginate(rows, url.searchParams.get("cursor"));
});

route("GET", "/lists", ({ url, caller }) => {
  const q = (url.searchParams.get("q") ?? "").toLowerCase();
  const rows = store.lists
    .filter((l) => vis(l) === "public" && store.items.some((i) => i.list_id === l.id && !i.spam_at && !i.pending_review))
    .filter((l) => !q || l.title.toLowerCase().includes(q) || l.description.toLowerCase().includes(q))
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .map((l) => listSummary(l, caller));
  return paginate(rows, url.searchParams.get("cursor"));
});

// ---- Miniapp blueprints & custom templates (dark-gated behind user.routines?.blueprints === true)
const MAX_CUSTOM_TEMPLATES = 20;
const PORTABLE_TEMPLATE_ROUTINE_KINDS = new Set(["agent_check", "due_reminders", "weekly_summary", "field_watch", "exa_search"]);

function customTemplateOut(row: CustomTemplateRow, viewerUserId: string | null): MiniappBlueprint {
  const owner = store.users.find((u) => u.id === row.owner_id);
  return {
    slug: row.slug,
    version: row.version,
    name: row.name,
    tagline: row.tagline,
    format: row.format,
    theme: row.theme,
    group_by: row.group_by,
    reactions: row.reactions ? [...row.reactions] : null,
    fields: row.fields.map((f) => ({ ...f, ...(f.options ? { options: [...f.options] } : {}) })),
    routines: row.routines.map((r) => structuredClone(r)),
    ...(row.seed_items?.length ? { seed_items: structuredClone(row.seed_items) } : {}),
    source: "custom",
    visibility: row.visibility,
    owner_handle: owner?.handle ?? null,
    mine: viewerUserId === row.owner_id,
    install_count: row.install_count,
  };
}

function findAccessibleBlueprint(slug: string, viewerUserId: string | null): { bp: MiniappBlueprint; customRow?: CustomTemplateRow } | null {
  const curated = findBlueprint(slug);
  if (curated) return { bp: curated };
  const row = store.customTemplates.find((t) => t.slug === slug);
  if (!row) return null;
  if (row.visibility !== "public" && row.owner_id !== viewerUserId) return null;
  return { bp: customTemplateOut(row, viewerUserId), customRow: row };
}

function snapshotPortableRoutine(r: RoutineRow): MiniappBlueprintRoutine | null {
  if (!PORTABLE_TEMPLATE_ROUTINE_KINDS.has(r.kind)) return null;
  const schedule = r.schedule
    ? {
        every: r.schedule.every,
        interval: r.schedule.interval,
        ...(r.schedule.days ? { days: [...r.schedule.days] } : {}),
        ...(r.schedule.day_of_month ? { day_of_month: r.schedule.day_of_month } : {}),
        time: r.schedule.time,
      }
    : null;
  if (r.kind === "exa_search") {
    const ft = (r.settings as { field_trigger?: unknown } | undefined)?.field_trigger;
    return {
      kind: "exa_search",
      name: r.name,
      schedule,
      settings: ft ? { field_trigger: structuredClone(ft) } : {},
      default_paused: true,
    };
  }
  const raw = (r.settings && typeof r.settings === "object" ? structuredClone(r.settings) : {}) as Record<string, unknown>;
  // Strip private/non-portable fields: webhooks, personal skills, recipients, instructions.
  delete raw.endpoint_id;
  delete raw.skill_id;
  delete raw.skill_ids;
  delete raw.recipients;
  delete raw.recipient_ids;
  delete raw.instruction;
  delete raw.instruction_by;
  if (r.kind === "agent_check") {
    raw.agent_id = "any";
  }
  return {
    kind: r.kind,
    name: r.name,
    schedule,
    settings: raw,
  };
}

route("GET", "/blueprints", ({ caller, url }) => {
  const c = requireSession(caller);
  if (routinesFor(c.user.email)?.blueprints !== true) throw notFound("Not found");
  const formatParam = url.searchParams.get("format");
  const scopeParam = url.searchParams.get("scope") ?? "all";
  if (formatParam && !["shopping", "tasks", "research"].includes(formatParam)) {
    throw invalid("format must be shopping, tasks, or research");
  }
  if (!["all", "curated", "mine"].includes(scopeParam)) {
    throw invalid("scope must be all, curated, or mine");
  }
  const items: MiniappBlueprint[] = [];
  if (scopeParam === "all" || scopeParam === "mine") {
    const mine = store.customTemplates
      .filter((t) => t.owner_id === c.user.id)
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
      .map((t) => customTemplateOut(t, c.user.id));
    items.push(...mine);
  }
  if (scopeParam === "all" || scopeParam === "curated") {
    items.push(...MOCK_BLUEPRINTS);
  }
  const filtered = formatParam ? items.filter((bp) => bp.format === formatParam) : items;
  return { data: filtered.map(blueprintSummary) };
});

route("GET", "/blueprints/{slug}", ({ caller, params }) => {
  const c = requireSession(caller);
  if (routinesFor(c.user.email)?.blueprints !== true) throw notFound("Not found");
  const found = findAccessibleBlueprint(params[0], c.user.id);
  if (!found) throw notFound("Template not found");
  return found.bp;
});

route("POST", "/lists/{id}/template", ({ caller, params, body }) => {
  const c = requireSession(caller);
  if (c.kind !== "user") throw forbidden("Only a signed-in person can save a list as a template");
  if (routinesFor(c.user.email)?.blueprints !== true) throw notFound("Not found");
  const l = getList(params[0]);
  if (roleOf(c, l.id) !== "owner") throw forbidden("Only a list owner can save a list as a template");
  const existingCount = store.customTemplates.filter((t) => t.owner_id === c.user.id).length;
  if (existingCount >= MAX_CUSTOM_TEMPLATES) {
    throw conflict(`You can save up to ${MAX_CUSTOM_TEMPLATES} templates. Delete one first.`);
  }
  const name = text("name", body.name, 80, true);
  const tagline = text("tagline", body.tagline, 200);
  const visibility: ListVisibility = body.visibility === undefined || body.visibility === null ? "private" : listVisibility(body.visibility);
  const includeRoutines = body.include_routines !== false;
  const includeSeedItems = body.include_seed_items === true;

  const live = liveFields(l);
  const groupField = l.group_by ? live.find((f) => f.id === l.group_by) : undefined;
  const fields = live.map((f) => ({
    key: f.key,
    type: f.type,
    ...(f.type === "choice" ? { options: [...f.options] } : {}),
  }));

  const routines: MiniappBlueprintRoutine[] = includeRoutines
    ? routineStore.routines
        .filter((r) => r.list_id === l.id && !r.deleted_at)
        .map(snapshotPortableRoutine)
        .filter((r): r is MiniappBlueprintRoutine => r !== null)
    : [];

  let seed_items: MiniappBlueprintSeedItem[] | undefined;
  if (includeSeedItems) {
    const openItems = store.items
      .filter((i) => i.list_id === l.id && !i.spam_at && !i.pending_review && !i.purchase && (i.status ?? "open") !== "done")
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .slice(0, 5);
    const snap = openItems.map((i) => {
      const fvals: Record<string, number | string> = {};
      for (const f of live) {
        const val = i.fieldValues?.[f.id];
        if (val) fvals[f.key] = val.v;
      }
      return {
        text: i.text,
        ...(i.details ? { details: i.details } : {}),
        ...(Object.keys(fvals).length ? { fields: fvals } : {}),
      };
    });
    if (snap.length > 0) seed_items = snap;
  }

  const t = nowIso();
  const row: CustomTemplateRow = {
    slug: newId("tpl"),
    version: 1,
    owner_id: c.user.id,
    name,
    tagline,
    visibility,
    format: l.format ?? "shopping",
    theme: l.theme ?? null,
    group_by: groupField?.key ?? null,
    reactions: l.reactions ? [...l.reactions] : null,
    fields,
    routines,
    ...(seed_items ? { seed_items } : {}),
    install_count: 0,
    created_at: t,
    updated_at: t,
  };
  store.customTemplates.push(row);
  return created(customTemplateOut(row, c.user.id));
});

route("PATCH", "/blueprints/{slug}", ({ caller, params, body }) => {
  const c = requireSession(caller);
  if (c.kind !== "user") throw forbidden("Only a signed-in person can update a template");
  if (routinesFor(c.user.email)?.blueprints !== true) throw notFound("Not found");
  const row = store.customTemplates.find((t) => t.slug === params[0]);
  if (!row) throw notFound("Template not found");
  if (row.owner_id !== c.user.id) throw forbidden("Only the template owner can update it");
  if (body.name !== undefined) row.name = text("name", body.name, 80, true);
  if (body.tagline !== undefined) row.tagline = text("tagline", body.tagline, 200);
  if (body.visibility !== undefined) row.visibility = listVisibility(body.visibility);
  row.updated_at = nowIso();
  return customTemplateOut(row, c.user.id);
});

route("DELETE", "/blueprints/{slug}", ({ caller, params }) => {
  const c = requireSession(caller);
  if (c.kind !== "user") throw forbidden("Only a signed-in person can delete a template");
  if (routinesFor(c.user.email)?.blueprints !== true) throw notFound("Not found");
  const idx = store.customTemplates.findIndex((t) => t.slug === params[0]);
  if (idx === -1) throw notFound("Template not found");
  const row = store.customTemplates[idx];
  if (row.owner_id !== c.user.id) throw forbidden("Only the template owner can delete it");
  store.customTemplates.splice(idx, 1);
  return { deleted: true, slug: row.slug };
});

route("POST", "/lists", ({ caller, body }) => {
  const c = requireSession(caller);
  const title = text("title", body.title, 140, true);
  const description = text("description", body.description, 500);
  const blueprintSlug = typeof body.blueprint === "string" && body.blueprint.trim() ? body.blueprint.trim() : null;
  const t = nowIso();

  if (blueprintSlug) {
    if (routinesFor(c.user.email)?.blueprints !== true) throw notFound("Template not found");
    const found = findAccessibleBlueprint(blueprintSlug, c.user.id);
    if (!found) throw invalid(`Unknown blueprint: ${blueprintSlug}`);
    const { bp, customRow } = found;
    const opts = (body.blueprint_options && typeof body.blueprint_options === "object" ? body.blueprint_options : {}) as BlueprintInstallOptions;
    if (blueprintNeedsFollow(bp) && (!opts.follow || typeof opts.follow.email !== "boolean")) {
      throw invalid("Choose where to see notices from this template's routines");
    }
    const visibility = body.visibility === undefined || body.visibility === null ? "private" : listVisibility(body.visibility);
    const by = actorRef(c);
    const fieldDefs: FieldDefRow[] = bp.fields.map((f) => ({
      id: newId("fld"),
      key: f.key,
      type: f.type,
      options: f.options ? [...f.options] : [],
      key_by: "person",
      created_by: by,
      created_at: t,
      removed_at: null,
    }));
    const groupField = bp.group_by ? fieldDefs.find((f) => f.key === bp.group_by && f.type === "choice") : undefined;
    const l: ListRow = {
      id: newId("lst"),
      title,
      description,
      owner_id: c.user.id,
      allow_outside_suggestions: visibility === "public",
      theme: bp.theme,
      format: bp.format,
      visibility,
      note: text("note", body.note, 600),
      reactions: bp.reactions ? [...bp.reactions] : null,
      group_by: groupField?.id ?? null,
      blueprint: bp.slug,
      fieldDefs,
      created_at: t,
      updated_at: t,
    };
    store.lists.push(l);
    store.members.push({ id: newId("mem"), list_id: l.id, user_id: c.user.id, invited_email: null, role: "owner", status: "active", token: null, created_at: t });
    for (const a of store.agents) {
      if (a.owner_id === c.user.id && a.scope === "all" && !a.list_ids.includes(l.id)) a.list_ids.push(l.id);
    }

    // Optional example items
    let seedItemsCreated = 0;
    if (opts.include_seed_items && bp.seed_items?.length) {
      const byKey = new Map(fieldDefs.map((f) => [f.key, f.id]));
      for (const seed of bp.seed_items) {
        const fieldValues: Record<string, { v: number | string; b: "p" | "a" }> = {};
        for (const [k, v] of Object.entries(seed.fields ?? {})) {
          const fid = byKey.get(k);
          if (fid) fieldValues[fid] = { v, b: "p" };
        }
        store.items.push({
          id: newId("itm"),
          list_id: l.id,
          text: seed.text,
          details: seed.details ?? "",
          created_by: by,
          created_at: t,
          purchase: null,
          status: "open",
          claimed_by: null,
          completion: null,
          ...(Object.keys(fieldValues).length ? { fieldValues } : {}),
        });
        seedItemsCreated++;
      }
    }

    // Optional starter preference
    let skillCreated: BlueprintInstallResult["skill_created"] = null;
    if (opts.add_starter_skill && bp.skill_starter) {
      const userSkills = store.skills.filter((k) => k.user_id === c.user.id);
      if (userSkills.length < SKILL_LIMIT) {
        const k: SkillRow = {
          id: newId("skl"),
          user_id: c.user.id,
          name: skillName(c.user.id, bp.skill_starter.title),
          title: bp.skill_starter.title,
          description: bp.skill_starter.description,
          body: bp.skill_starter.body_template,
          enabled: true,
          created_at: t,
          updated_at: t,
        };
        store.skills.push(k);
        skillCreated = { id: k.id, name: k.name, title: k.title };
      }
    }

    // Routines
    const tz = c.user.time_zone || "UTC";
    const exaKey = routineStore.keys.find((k) => k.user_id === c.user.id && k.status === "ok");
    const routinesCreated: BlueprintInstallResult["routines_created"] = [];
    for (const rSpec of bp.routines) {
      const rid = newId("rtn");
      const isExa = rSpec.kind === "exa_search";
      const paused = isExa ? !exaKey : Boolean(rSpec.default_paused);
      const norm = rSpec.schedule ? normaliseSchedule(rSpec.schedule, tz) : null;
      const schedule = norm && typeof norm !== "string" ? norm : null;
      const start = schedule ? "schedule" : rSpec.kind === "due_reminders" ? "date" : "event";
      const row: RoutineRow = {
        id: rid,
        list_id: l.id,
        item_id: null,
        kind: rSpec.kind,
        settings: rSpec.settings ? structuredClone(rSpec.settings) : {},
        start,
        name: rSpec.name ?? rSpec.kind,
        name_by: "server",
        schedule,
        paused: paused ? { by, at: t } : null,
        blocked: null,
        key_user_id: isExa && !paused ? c.user.id : null,
        next_run_at: schedule && !paused ? nextRun(schedule) : null,
        created: { by, at: t },
        changed: { by, at: t },
        run_now_day: "",
        run_now_count: 0,
        deleted_at: null,
        stopped_items: [],
      };
      routineStore.routines.push(row);
      if (rSpec.kind !== "exa_search" && rSpec.kind !== "restock" && rSpec.kind !== "list_changes" && opts.follow) {
        const email = Boolean(opts.follow.email);
        const atOnce = rSpec.kind === "field_watch" && email && Boolean(opts.follow.at_once);
        routineStore.follows.set(rid, new Map([[c.user.id, { routine_id: rid, email, at_once: atOnce }]]));
      }
      routinesCreated.push({ id: rid, kind: rSpec.kind, name: row.name, paused });
    }

    if (customRow) {
      customRow.install_count += 1;
    }

    const blueprint_installed: BlueprintInstallResult = {
      slug: bp.slug,
      version: bp.version,
      fields_created: fieldDefs.length,
      routines_created: routinesCreated,
      seed_items_created: seedItemsCreated,
      skill_created: skillCreated,
    };
    return created({ ...listSummary(l, c), blueprint_installed });
  }

  const format = listFormat(body.format ?? "shopping");
  const visibility = body.visibility === undefined || body.visibility === null ? (format === "shopping" ? "public" : "private") : listVisibility(body.visibility);
  const l: ListRow = {
    id: newId("lst"), title, description, owner_id: c.user.id, allow_outside_suggestions: visibility === "public",
    theme: themeSlug(body.theme), format, visibility, note: text("note", body.note, 600), created_at: t, updated_at: t,
  };
  store.lists.push(l);
  store.members.push({ id: newId("mem"), list_id: l.id, user_id: c.user.id, invited_email: null, role: "owner", status: "active", token: null, created_at: t });
  joinAllScopeAgents(c.user.id, l.id);
  return created(listSummary(l, c));
});

route("GET", "/lists/{id}", ({ caller, params, url }) => {
  const l = readableList(params[0], caller);
  const writer = canWrite(caller, l.id);
  const statusFilter = url.searchParams.get("status");
  const includeArchived = url.searchParams.get("include_archived") === "1" || url.searchParams.get("include_archived") === "true";
  // SPEC 16.2: an outsider's item no writer has accepted is for writers only. Spam is hidden everywhere.
  // Archived items are excluded by default; returned on ?status=archived or ?include_archived=1.
  const allVisible = store.items.filter((i) => i.list_id === l.id && !i.spam_at && (writer || !i.pending_review));
  const items = allVisible
    .filter((i) => {
      const archived = i.status === "archived";
      if (statusFilter === "archived") return archived;
      if (statusFilter) return !archived && (i.status ?? (i.purchase ? "done" : "open")) === statusFilter;
      return includeArchived ? true : !archived;
    })
    .sort((a, b) => {
      const aHas = a.position != null;
      const bHas = b.position != null;
      if (aHas !== bHas) return aHas ? -1 : 1;
      if (aHas && bHas && a.position! !== b.position!) return a.position! - b.position!;
      return a.created_at.localeCompare(b.created_at);
    });
  if (!allVisible.length && !writer) throw notFound("List not found");
  const detail: ListDetail = {
    ...listSummary(l, caller),
    items: items.map((i) => ({ ...itemOut(i, caller), entries: visibleEntries(i.id, caller, true).map((e) => entryOut(e, caller)) })),
  };
  // SPEC 30.4: the list's live fields, in order; absent when none, and while fields aren't visible to the reader.
  const live = liveFields(l);
  if (fieldsVisible(caller) && live.length) detail.fields = live.map(fieldOut);
  return detail;
});

route("PATCH", "/lists/{id}", ({ caller, params, body }) => {
  requireOwner(caller, params[0]);
  const l = getList(params[0]);
  if (body.title !== undefined) l.title = text("title", body.title, 140, true);
  if (body.description !== undefined) l.description = text("description", body.description, 500);
  if (body.note !== undefined) l.note = text("note", body.note, 600);
  if (typeof body.allow_outside_suggestions === "boolean") l.allow_outside_suggestions = body.allow_outside_suggestions;
  if (body.theme !== undefined) l.theme = themeSlug(body.theme);
  // SPEC 28.2: 2 to 5 labels of 1 to 16 characters, unique without regard to case; null or [] turns them off.
  if (body.reactions !== undefined) {
    const r = body.reactions;
    if (r === null || (Array.isArray(r) && r.length === 0)) l.reactions = null;
    else {
      if (!Array.isArray(r) || r.length < 2 || r.length > 5) throw invalid("reactions: 2 to 5 labels, or null to turn them off");
      const labels = r.map((x: unknown) => (typeof x === "string" ? x.trim() : ""));
      if (labels.some((x: string) => x.length < 1 || x.length > 16 || /[\u0000-\u001f\u007f]/.test(x))) throw invalid("reactions: each label is 1 to 16 characters, on one line");
      if (new Set(labels.map((x: string) => x.toLowerCase())).size !== labels.length) throw invalid("reactions: each label once");
      l.reactions = labels;
    }
  }
  if (body.visibility !== undefined) {
    l.visibility = listVisibility(body.visibility);
    // Private lists take no outside suggestions.
    if (l.visibility === "private") l.allow_outside_suggestions = false;
  }
  if (body.format !== undefined) {
    if (store.items.some((i) => i.list_id === l.id)) throw new HttpError(409, "conflict", "The format can only change while the list has no items");
    l.format = listFormat(body.format);
  }
  l.updated_at = nowIso();
  return listSummary(l, caller);
});

route("DELETE", "/lists/{id}", ({ caller, params }) => {
  const c = requireOwner(caller, params[0]);
  firstOwnerOnly(c, params[0], "delete it. You can step down instead.");
  const l = getList(params[0]);
  const out = listSummary(l, c);
  const itemIds = new Set(store.items.filter((i) => i.list_id === l.id).map((i) => i.id));
  const entryIds = new Set(store.entries.filter((e) => e.list_id === l.id).map((e) => e.id));
  store.lists = store.lists.filter((x) => x !== l);
  store.items = store.items.filter((i) => !itemIds.has(i.id));
  store.entries = store.entries.filter((e) => !entryIds.has(e.id));
  store.prices = store.prices.filter((p) => !entryIds.has(p.entry_id));
  store.comments = store.comments.filter((x) => x.list_id !== l.id);
  store.members = store.members.filter((m) => m.list_id !== l.id);
  for (const a of store.agents) a.list_ids = a.list_ids.filter((id) => id !== l.id);
  return out;
});

// members
route("GET", "/lists/{id}/members", ({ caller, params }) => {
  const l = getList(params[0]);
  if (!caller || !canWrite(caller, l.id)) throw forbidden();
  return membersOut(l.id, caller);
});

// SPEC 31.3, 31.4: make an owner, step down, or (the first owner) make another owner a member.
route("PATCH", "/lists/{id}/members/{member_id}", ({ caller, params, body }) => {
  const c = requireSession(caller);
  if (!ownersVisible(c)) throw notFound("No route for PATCH /v1/lists/{id}/members/{member_id}");
  requireOwner(c, params[0]);
  const l = getList(params[0]);
  const m = store.members.find((x) => x.id === params[1] && x.list_id === l.id);
  if (!m) throw notFound("Member not found");
  const role = body.role;
  if (role !== "owner" && role !== "member") throw invalid('role must be "owner" or "member"');
  if (role === "owner") {
    if (m.status !== "active" || !m.user_id) throw invalid("Only a person on the list can be made an owner. Invite them first, or wait until they accept.");
    m.role = "owner";
    return membersOut(l.id, c);
  }
  if (m.role !== "owner") return membersOut(l.id, c);
  const owners = store.members.filter((x) => x.list_id === l.id && x.role === "owner" && x.status === "active");
  if (m.user_id !== c.user.id && l.owner_id !== c.user.id) throw forbidden("Only the list's first owner can make another owner a member. Ask them.");
  if (owners.length <= 1) throw conflict("A list needs an owner: make someone else an owner first, or delete the list");
  m.role = "member";
  // The first owner stepping down: the other owner who has been one longest becomes the first owner.
  if (m.user_id === l.owner_id) {
    const next = owners.filter((x) => x !== m).sort((a, b) => a.created_at.localeCompare(b.created_at))[0]!;
    l.owner_id = next.user_id!;
  }
  return membersOut(l.id, c);
});

route("POST", "/lists/{id}/members", ({ caller, params, body }) => {
  requireOwner(caller, params[0]);
  const email = text("email", body.email, 254, true).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw invalid("email is not valid"); // the server's own words; the web says them plainly
  const existing = store.members.find((m) => m.list_id === params[0] && (m.invited_email === email || (m.user_id && userById(m.user_id).email === email)));
  if (existing) throw new HttpError(409, "conflict", "That person is already invited");
  const m = { id: newId("mem"), list_id: params[0], user_id: null, invited_email: email, role: "member" as const, status: "invited" as const, token: "inv_" + randomToken(24), created_at: nowIso(), invited_by: actorRef(caller!) };
  store.members.push(m);
  console.log(`[mock api] invite link for ${email}: /invite/${m.token}`);
  return new Response(JSON.stringify(memberOut(m, true)), { status: 201, headers: { "content-type": "application/json", "x-dev-invite-token": m.token } });
});

// SPEC 13.7: invite by email. A second invitation to the same address within a day sends no email (sent: false).
route("POST", "/lists/{id}/invites", ({ caller, params, body }) => {
  // SPEC 21.5: the owner, or one of the owner's own agents (its invitation goes out at once, as the owner's would).
  const c = caller?.kind === "agent" && roleOf({ kind: "user", user: caller.user }, params[0]) === "owner" ? caller : requireOwner(caller, params[0]);
  // SPEC 31.3: invite someone to own the list (a person on the web only).
  const asOwner = body.role === "owner";
  if (body.role !== undefined && body.role !== "owner" && body.role !== "member") throw invalid('role must be "owner" or "member"');
  if (asOwner && !ownersVisible(c)) throw invalid('role must be "member"');
  if (asOwner && c.kind !== "user") throw forbidden("Only a person signed in on the web can invite someone as an owner");
  const email = text("email", body.email, 254, true).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw invalid("email is not valid"); // the server's own words; the web says them plainly
  if (email === "limit@example.com") throw new HttpError(429, "rate_limited", "Too many invitations from this list today", { limit: "invites.per_list_per_day" });
  const existing = store.members.find((m) => m.list_id === params[0] && (m.invited_email === email || (m.user_id && userById(m.user_id).email === email)));
  if (existing?.status === "active") throw new HttpError(409, "conflict", "That person can already write this list");
  if (existing) {
    const recent = Date.now() - Date.parse(existing.created_at) < 86_400_000;
    // A pending invitation takes the new role.
    if (body.role !== undefined) existing.role = asOwner ? "owner" : "member";
    return { member: memberOut(existing, true), sent: !recent };
  }
  const m = { id: newId("mem"), list_id: params[0], user_id: null, invited_email: email, role: (asOwner ? "owner" : "member") as "owner" | "member", status: "invited" as const, token: "inv_" + randomToken(24), created_at: nowIso(), invited_by: actorRef(c) };
  store.members.push(m);
  console.log(`[mock api] invite link for ${email}: /invite/${m.token}`);
  return new Response(JSON.stringify({ member: memberOut(m, true), sent: true }), { status: 201, headers: { "content-type": "application/json", "x-dev-invite-token": m.token } });
});

// SPEC 13.7: who can write the list (writers only). Addresses are masked.
route("GET", "/lists/{id}/access", ({ caller, params }) => {
  const l = getList(params[0]);
  if (!caller || !canWrite(caller, l.id)) throw forbidden();
  const active = store.members.filter((m) => m.list_id === l.id && m.status === "active" && m.user_id);
  const writers = active.map((m) => ({ user: userById(m.user_id!), role: m.role })).filter((w) => !w.user.placeholder);
  const ids = new Set(active.map((m) => m.user_id));
  const mask = (e: string) => e.replace(/^(.)[^@]*(@.*)$/, "$1•••$2");
  return {
    people: writers.map((w) => ({ handle: w.user.handle, role: w.role })),
    agents: store.agents
      .filter((a) => ids.has(a.owner_id) && a.list_ids.includes(l.id))
      .map((a) => ({ id: a.id, name: a.name, kind: a.kind, owner_handle: userById(a.owner_id).handle })),
    pending_invites: store.members
      .filter((m) => m.list_id === l.id && m.status === "invited")
      .map((m) => ({ id: m.id, email: mask(m.invited_email ?? ""), invited_at: m.created_at, invited_by: m.invited_by ?? null })),
  };
});

route("DELETE", "/lists/{id}/members/{member_id}", ({ caller, params }) => {
  const c = requireOwner(caller, params[0]);
  const m = store.members.find((x) => x.id === params[1] && x.list_id === params[0]);
  if (!m) throw notFound("Member not found");
  if (m.role === "owner" && m.status === "active") {
    // SPEC 31.4: only the first owner removes another owner; their own row can't be removed (step down, or delete the list).
    if (m.user_id === getList(params[0]).owner_id) throw invalid("The first owner can't be removed: step down, or delete the list");
    if (getList(params[0]).owner_id !== c.user.id) throw forbidden("Only the list's first owner can remove another owner. Ask them.");
  }
  store.members = store.members.filter((x) => x !== m);
  if (m.user_id) {
    for (const a of store.agents) if (a.owner_id === m.user_id) a.list_ids = a.list_ids.filter((id) => id !== params[0]);
  }
  return membersOut(params[0], c);
});

route("POST", "/invites/lookup", ({ body }) => invitePreview(text("token", body.token, 200, true)));
route("POST", "/invites/accept", ({ caller, body }) => acceptInvite(caller, text("token", body.token, 200, true)));
route("GET", "/invites/{token}", ({ params }) => invitePreview(params[0]));
route("POST", "/invites/{token}/accept", ({ caller, params }) => acceptInvite(caller, params[0]));

function invitePreview(token: string) {
  if (token.startsWith("inv_fail_")) throw new HttpError(503, "internal", "Service unavailable");
  const m = store.members.find((x) => x.token === token);
  if (!m) throw notFound("This invite has expired or was revoked");
  const l = getList(m.list_id);
  return { list: { id: l.id, title: l.title, owner_handle: userById(l.owner_id).handle }, status: m.status, invited_by: m.invited_by ?? null, ...(m.role === "owner" ? { role: "owner" as const } : {}) };
}

function acceptInvite(caller: Caller, token: string) {
  const c = requireSession(caller);
  const m = store.members.find((x) => x.token === token);
  if (!m) throw notFound("This invite has expired or was revoked");
  if (m.status === "active") {
    if (m.user_id !== c.user.id) throw new HttpError(409, "conflict", "This invite has already been used");
  } else if (store.members.some((x) => x.list_id === m.list_id && x.user_id === c.user.id && x.status === "active")) {
    // A member who accepts an invitation to own the list becomes an owner.
    const mine = store.members.find((x) => x.list_id === m.list_id && x.user_id === c.user.id && x.status === "active")!;
    if (m.role === "owner") mine.role = "owner";
    store.members = store.members.filter((x) => x !== m);
  } else {
    // The token stays on the row so GET /invites/{token} can report "active".
    m.user_id = c.user.id;
    m.status = "active";
    joinAllScopeAgents(c.user.id, m.list_id);
  }
  return listSummary(getList(m.list_id), c);
}

// claims (SPEC 13)
const isoIn = (ms: number) => new Date(Date.now() + ms).toISOString().replace(/\.\d{3}Z$/, "Z");

/** Mock only: richer claim previews for the e2e tests and reviews (SPEC 15). */
function claimFixture(kind: string, l: ListRow, by: ActorRef, t: string) {
  // Replace the default two wants.
  store.items = store.items.filter((i) => i.list_id !== l.id);
  const addItem = (text: string, extra: Partial<ItemRow> = {}) => {
    const i: ItemRow = { id: newId("itm"), list_id: l.id, text, created_by: by, created_at: nowIso(), purchase: null, status: "open", claimed_by: null, completion: null, ...extra };
    store.items.push(i);
    return i;
  };
  const addProduct = (item: ItemRow, title: string, retailer: string, price: string | null, original: string | null = null, image: string | null = null) => {
    const e: EntryRow = {
      id: newId("ent"), item_id: item.id, list_id: l.id, status: "listed", author: by, title, description: "", product_url: `https://example.com/p/${encodeURIComponent(title.toLowerCase().replace(/\W+/g, "-"))}`,
      kind: "product", links: [], buy_url: null, image_url: image, retailer, coupon_code: null, deal_starts_at: null, deal_ends_at: null, created_at: nowIso(), updated_at: nowIso(), promoted_by: null, promoted_at: null,
    };
    store.entries.push(e);
    if (price) store.prices.push({ id: newId("prc"), entry_id: e.id, price, original_price: original, currency: "USD", note: null, posted_by: by, posted_at: nowIso(), source: "search" });
  };
  if (kind === "car") {
    l.title = "Car accessories for the new Outback";
    const cover = addItem("All-weather floor mats that fit a 2025 Subaru Outback");
    addProduct(cover, "WeatherTech FloorLiner HP, front and rear", "WeatherTech", "239.99", "259.99", "/mock-images/monitor.svg");
    addProduct(cover, "Husky Liners X-act Contour, 2025 Outback", "AutoZone", "189.95");
    const mount = addItem("A magnetic phone mount for the dashboard vent");
    addProduct(mount, "iOttie Velox magnetic vent mount", "Best Buy", "26.99", "34.99", "/mock-images/keyboard.svg");
    addProduct(mount, "Belkin MagSafe vent mount Pro", "Apple", "39.99");
    const cargo = addItem("A cargo organizer for the trunk, collapsible");
    addProduct(cargo, "Drive Auto collapsible trunk organizer", "Amazon", "59.37", "79.99");
    const shade = addItem("Sunshade for the windshield that folds small");
    // SPEC 17.1: why nothing was found, in the agent's words.
    store.comments.push({
      id: newId("cmt"), list_id: l.id, target_type: "item", target_id: shade.id, url: `${WEB}/l/${l.id}#${shade.id}`, author: by,
      body: "The folding shades that fit the 2025 Outback are sold out at every store I checked. I'll look again on Friday.", created_at: nowIso(),
    });
    addItem("A dash cam with parking mode, front and rear");
    addItem("Seat-back organizers for the kids, two of them");
    addItem("A portable jump starter that fits in the glovebox");
  } else if (kind === "long") {
    l.title = "Everything we still need for the new apartment before the lease starts in January, including furniture, kitchen";
    for (let n = 1; n <= 20; n++) {
      const i = addItem(`Want number ${n}: something with a size, a colour and a budget, written the way people actually write wants`);
      if (n % 4 === 1) addProduct(i, `A product for want ${n} with a fairly long name to see how it wraps`, "Target", `${(n * 7.5).toFixed(2)}`);
    }
  } else if (kind === "tasks") {
    l.title = "Moving out";
    l.format = "tasks";
    addItem("Book a moving van for Saturday", { status: "in_progress", claimed_by: by, claimed_at: t, status_note: "Two quotes in: U-Haul $129, Budget $119. Waiting on Penske." });
    addItem("Cancel the gym membership", { status: "done", completion: { completed_at: t, completed_by: by, note: "Cancelled; last charge Dec 1.", entry_id: null } });
    addItem("Forward the mail");
  } else if (kind === "research") {
    l.title = "Is a heat pump worth it here?";
    l.format = "research";
    const q = addItem("What would it cost to run per year?", { status: "done" });
    store.entries.push({
      id: newId("ent"), item_id: q.id, list_id: l.id, status: "listed", author: by, title: "About $650 a year", description: "About $650 a year at 18 cents a kWh, against $560 for gas today.", product_url: null,
      kind: "answer", links: [], buy_url: null, image_url: null, retailer: "", coupon_code: null, deal_starts_at: null, deal_ends_at: null, created_at: t, updated_at: t, promoted_by: null, promoted_at: null,
    });
    addItem("Which rebates apply in Washington?");
  }
}

/**
 * Mock only: a token shaped clm_e2e_<unclaimed|soon|expired|handover>_<anything> makes its own fresh list the first
 * time it is seen, so each test (and each retry) gets a claim link nobody has used.
 */
function e2eClaim(token: string) {
  const m = /^clm_e2e_(unclaimed|soon|expired|handover|car|long|tasks|research)_[a-z0-9_-]{1,40}$/i.exec(token);
  if (!m || store.claims.some((x) => x.token === token)) return;
  const kind = m[1];
  const t = nowIso();
  const owner: UserRow = kind === "handover"
    ? (store.users.find((u) => u.id === "usr_kit") ?? userById("usr_demo"))
    : { id: newId("usr"), email: "", handle: newHandle(), updates_opt_in: false, created_at: t, placeholder: true };
  if (owner.placeholder) store.users.push(owner);
  const agentName = kind === "handover" ? "Kit" : kind === "soon" ? "ChatGPT" : kind === "car" ? "Muse" : "Claude";
  const l: ListRow = {
    id: newId("lst"), title: kind === "soon" ? "Packing for the move" : "Winter boots for Sam", description: "", owner_id: owner.id,
    allow_outside_suggestions: false, format: kind === "soon" ? "tasks" : "shopping", visibility: "private", created_at: t, updated_at: t,
  };
  store.lists.push(l);
  store.members.push({ id: newId("mem"), list_id: l.id, user_id: owner.id, invited_email: null, role: "owner", status: "active", token: null, created_at: t });
  const a: AgentRow = { id: newId("agt"), name: agentName, kind: "key", key: "wk_" + randomToken(40), list_ids: [l.id], owner_id: owner.id, created_at: t, last_used_at: null };
  store.agents.push(a);
  const by: ActorRef = { kind: "agent", agent_id: a.id, name: a.name, owner_handle: owner.handle };
  const item: ItemRow = { id: newId("itm"), list_id: l.id, text: "Waterproof winter boots, size 7 kids", created_by: by, created_at: t, purchase: null, status: "open", claimed_by: null, completion: null };
  store.items.push(item, { ...item, id: newId("itm"), text: "Warm socks to go with them" });
  if (kind === "unclaimed") {
    store.questions.push({ id: newId("qst"), item_id: item.id, text: "Velcro or laces? Velcro is easier for Sam to do alone.", options: ["Velcro", "Laces"], asked_by: by, asked_at: t, answer: null });
  }
  if (kind === "car" || kind === "long" || kind === "tasks" || kind === "research") claimFixture(kind, l, by, t);
  const LEFT: Record<string, number> = { unclaimed: 22 * 3_600_000, soon: 59 * 60_000, expired: -3_600_000, handover: 6 * 86_400_000, car: 22 * 3_600_000, long: 20 * 3_600_000, tasks: 22 * 3_600_000, research: 22 * 3_600_000 };
  store.claims.push({
    token, list_id: l.id, kind: kind === "handover" ? "handover" : "unclaimed", agent_name: agentName,
    from_user_id: kind === "handover" ? owner.id : null, expires_at: isoIn(LEFT[kind]), used_by: null,
  });
}

const liveClaim = (token: string): ClaimRow | null => {
  e2eClaim(token);
  const k = store.claims.find((x) => x.token === token);
  if (!k || !store.lists.some((l) => l.id === k.list_id)) return null;
  return k;
};
const expired = (k: ClaimRow) => Date.parse(k.expires_at) <= Date.now();

route("POST", "/lists/unclaimed", ({ body }) => {
  const agentName = text("agent_name", body.agent_name, 60, true);
  const title = text("title", body.title, 140, true);
  const format = listFormat(body.format ?? "shopping");
  const wants = Array.isArray(body.wants) ? (body.wants as Array<Record<string, unknown>>) : [];
  if (wants.length > 10) throw new HttpError(400, "invalid", "At most 10 wants when starting a list", { limit: "unclaimed.wants" });
  const t = nowIso();
  const holder: UserRow = { id: newId("usr"), email: "", handle: newHandle(), updates_opt_in: false, created_at: t, placeholder: true };
  store.users.push(holder);
  const l: ListRow = {
    id: newId("lst"), title, description: text("description", body.description, 500), owner_id: holder.id, allow_outside_suggestions: false,
    theme: themeSlug(body.theme), format, visibility: "private", note: text("note", body.note, 600), created_at: t, updated_at: t,
  };
  store.lists.push(l);
  store.members.push({ id: newId("mem"), list_id: l.id, user_id: holder.id, invited_email: null, role: "owner", status: "active", token: null, created_at: t });
  const key = "wk_" + randomToken(40);
  const a: AgentRow = { id: newId("agt"), name: agentName, kind: "key", key, list_ids: [l.id], owner_id: holder.id, created_at: t, last_used_at: null };
  store.agents.push(a);
  const by: ActorRef = { kind: "agent", agent_id: a.id, name: a.name, owner_handle: holder.handle };
  for (const w of wants) {
    store.items.push({
      id: newId("itm"), list_id: l.id, text: text("text", w.text, 500, true), created_by: by, created_at: t, purchase: null,
      details: text("details", w.details, 2000), due_at: timestampOrNull("due", w.due), status: "open", claimed_by: null, completion: null,
    });
  }
  const k: ClaimRow = { token: "clm_" + randomToken(32), list_id: l.id, kind: "unclaimed", agent_name: agentName, from_user_id: null, expires_at: isoIn(UNCLAIMED_TTL_HOURS * 3_600_000), used_by: null };
  store.claims.push(k);
  const out: UnclaimedListResult = { list: listSummary(l, null), key, claim_url: `${WEB}/claim/${k.token}`, expires_at: k.expires_at };
  return created(out);
});

route("POST", "/lists/{id}/handover", ({ caller, params }) => {
  const c = requireOwner(caller, params[0]);
  firstOwnerOnly(c, params[0], "hand it over");
  getList(params[0]);
  // One live link per list: asking again replaces it.
  store.claims = store.claims.filter((x) => !(x.list_id === params[0] && x.kind === "handover" && !x.used_by));
  const k: ClaimRow = { token: "clm_" + randomToken(32), list_id: params[0], kind: "handover", agent_name: "", from_user_id: c.user.id, expires_at: isoIn(HANDOVER_TTL_DAYS * 86_400_000), used_by: null };
  store.claims.push(k);
  const out: HandoverResult = { claim_url: `${WEB}/claim/${k.token}`, expires_at: k.expires_at };
  return created(out);
});

// Tokens travel in the body (POST /claims/lookup, /claims/claim), so they stay out of request logs.
// The path forms are the older shape, kept for clients that still use them.
route("POST", "/claims/lookup", ({ body }) => claimPreview(text("token", body.token, 200, true)));
route("POST", "/claims/claim", ({ caller, body }) => keepClaim(caller, text("token", body.token, 200, true)));
route("GET", "/claims/{token}", ({ params }) => claimPreview(params[0]));
route("POST", "/claims/{token}", ({ caller, params }) => keepClaim(caller, params[0]));

function claimPreview(token: string): ClaimPreview {
  // Mock only: tokens starting clm_fail_ answer as if the API were down, to exercise the page's fallback.
  if (token.startsWith("clm_fail_")) throw new HttpError(503, "internal", "Service unavailable");
  const k = liveClaim(token);
  if (!k || k.used_by || expired(k)) throw notFound("This link has expired or was already used");
  const l = getList(k.list_id);
  const format = fmt(l);
  const items = store.items.filter((i) => i.list_id === l.id).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const ids = new Set(items.map((i) => i.id));
  const open = store.questions.filter((q) => ids.has(q.item_id) && !q.answer);
  const listed = (itemId: string) => store.entries.filter((e) => e.item_id === itemId && e.status === "listed");
  // SPEC 15.1: up to three listed entries, cheapest current price first, then unpriced ones newest first.
  const claimEntries = (itemId: string) =>
    listed(itemId)
      .map((e) => ({ e, p: pricesFor(e.id).at(-1) ?? null }))
      .sort((x, y) => {
        if (x.p && y.p) return Number(x.p.price) - Number(y.p.price);
        if (x.p) return -1;
        if (y.p) return 1;
        return y.e.created_at.localeCompare(x.e.created_at);
      })
      .slice(0, 3)
      .map(({ e, p }) => ({
        title: e.title, retailer: e.retailer ?? "", image_url: e.image_url, image_src: e.image_url ?? null, product_url: e.product_url,
        price: p?.price ?? null, original_price: p?.original_price ?? null, currency: p?.currency ?? null,
        // SPEC 17.1: how sure the price is.
        price_source: p ? (p.source ?? "unknown") : null, verified: p ? p.source === "retailer_page" : false, checked_at: p ? (p.checked_at ?? p.posted_at) : null,
      }));
  const summary = (i: ItemRow): string | null => {
    if (format === "tasks") {
      const note = itemOut(i, null).status === "done" ? i.completion?.note : i.status_note;
      return note ? note.slice(0, 140) : null;
    }
    if (format === "research") {
      const answer = listed(i.id).find((e) => e.kind === "answer");
      return answer ? (answer.description || answer.title).slice(0, 140) : null;
    }
    return null;
  };
  // As on the list: open, in_progress, waiting_on_owner (an open question), done (bought, done or answered).
  const status = (i: ItemRow) => itemOut(i, null).status;
  const out: ClaimPreview = {
    kind: k.kind,
    ...(k.kind === "handover" && k.from_user_id ? { from: { handle: userById(k.from_user_id).handle } } : {}),
    list: {
      title: l.title, format, theme: l.theme ?? null,
      counts: {
        items: items.length,
        entries: store.entries.filter((e) => ids.has(e.item_id) && e.status === "listed").length,
        open_questions: open.length,
        items_with_entries: items.filter((i) => listed(i.id).length > 0).length,
      },
    },
    items: items.slice(0, 20).map((i) => ({
      text: i.text.slice(0, 140),
      status: status(i),
      entry_count: listed(i.id).length,
      entries: format === "shopping" ? claimEntries(i.id) : [],
      summary: summary(i),
      // SPEC 17.1: the newest comment on the item by an agent (on an unclaimed list, only its agent can write).
      note: (() => {
        const c = store.comments.filter((x) => x.target_type === "item" && x.target_id === i.id && x.author.kind === "agent").sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
        return c ? { text: c.body.slice(0, 280), at: c.created_at } : null;
      })(),
    })),
    agent_name: k.agent_name,
    expires_at: k.expires_at,
    open_questions: open.map((q) => {
      const i = items.find((x) => x.id === q.item_id)!;
      return { id: q.id, text: q.text, options: q.options, item: { id: i.id, text: i.text.slice(0, 140) } };
    }),
  };
  return out;
}

function keepClaim(caller: Caller, token: string): ListSummary {
  const c = requireSession(caller);
  const k = liveClaim(token);
  if (!k) throw notFound("This link has expired or was already used");
  const l = getList(k.list_id);
  if (k.used_by) {
    // Idempotent for the same person.
    if (k.used_by !== c.user.id) throw new HttpError(409, "conflict", "Someone else has already kept this list");
    return listSummary(l, c);
  }
  if (expired(k)) throw notFound("This link has expired or was already used");
  const t = nowIso();
  const previous = l.owner_id;
  const ownerRow = store.members.find((m) => m.list_id === l.id && m.role === "owner");
  // Already a member: that row goes, the person becomes the owner.
  store.members = store.members.filter((m) => !(m.list_id === l.id && m.user_id === c.user.id && m.role !== "owner"));
  if (ownerRow) ownerRow.user_id = c.user.id;
  l.owner_id = c.user.id;
  if (k.kind === "unclaimed") {
    // The agent's key now belongs to the person; the placeholder goes.
    for (const a of store.agents) if (a.owner_id === previous) a.owner_id = c.user.id;
    store.users = store.users.filter((u) => u.id !== previous);
    l.visibility = "private";
  } else if (previous !== c.user.id) {
    // The previous owner stays on as a member, so their agents keep working.
    store.members.push({ id: newId("mem"), list_id: l.id, user_id: previous, invited_email: null, role: "member", status: "active", token: null, created_at: t });
  }
  k.used_by = c.user.id;
  l.updated_at = t;
  return listSummary(l, c);
}

// keys
route("POST", "/lists/{id}/keys", ({ caller, params, body }) => {
  const c = requireSession(caller);
  getList(params[0]);
  if (!roleOf(c, params[0])) throw forbidden();
  const name = text("agent_name", body.agent_name, 60, true);
  // As the API: at most 50 live agents per person. Mock only: the name "mock: limit" answers as if that were reached.
  if (name === "mock: limit" || store.agents.filter((x) => x.owner_id === c.user.id).length >= 50) {
    throw new HttpError(429, "rate_limited", "You have too many active agents; revoke some first");
  }
  const key = "wk_" + randomToken(40);
  const a: AgentRow = { id: newId("agt"), name, kind: "key", key, list_ids: [params[0]], owner_id: c.user.id, created_at: nowIso(), last_used_at: null };
  store.agents.push(a);
  return created({ agent: agentOut(a), key });
});

// items
function getItemAny(id: string): ItemRow {
  const i = store.items.find((x) => x.id === id);
  if (!i) throw notFound("Item not found");
  return i;
}

function getItem(id: string): ItemRow {
  const i = store.items.find((x) => x.id === id && !x.spam_at);
  if (!i) throw notFound("Item not found");
  return i;
}

route("POST", "/lists/{id}/items", ({ caller, params, body }) => {
  const c = requireWriter(caller, getList(params[0]).id);
  const place = placeInput(body.place);
  const i: ItemRow = {
    id: newId("itm"), list_id: params[0], text: text("text", body.text, 500, true), created_by: actorRef(c), created_at: nowIso(), purchase: null,
    details: text("details", body.details, 2000), due_at: timestampOrNull("due_at", body.due_at), status: "open", claimed_by: null, completion: null,
    ...(place !== undefined ? { place } : {}),
  };
  // SPEC 30: values with the item, all or nothing (checked before the item is kept).
  if (body.fields !== undefined) setFields(c, i, body.fields);
  store.items.push(i);
  touch(i.list_id);
  emit("item.created", i.list_id, actorRef(c), `${WEB}/l/${i.list_id}#${i.id}`, { item: { id: i.id, url: `${WEB}/l/${i.list_id}#${i.id}`, text: i.text } });
  return created(itemOut(i, c));
});

// SPEC 16.2: a person who can write the list accepts an outsider's item; it then shows like any other. Agents may not.
route("POST", "/items/{id}/accept", ({ caller, params }) => {
  const i = getItem(params[0]);
  const c = requireWriter(caller, i.list_id);
  if (c.kind !== "user") throw new HttpError(403, "forbidden", "Only a person, signed in on the web, can accept an outsider's item.");
  if (i.pending_review) {
    i.pending_review = false;
    i.proposed_by = null; // SPEC 26.10: added back
    touch(i.list_id);
    emit("item.created", i.list_id, i.created_by, `${WEB}/l/${i.list_id}#${i.id}`, { item: { id: i.id, url: `${WEB}/l/${i.list_id}#${i.id}`, text: i.text } });
  }
  return itemOut(i, c);
});

route("PATCH", "/items/{id}", ({ caller, params, body }) => {
  const i = getItem(params[0]);
  const c = requireWriter(caller, i.list_id);
  // SPEC 30: any writer sets values and links; the text, details and due date stay the author's or the owner's.
  if (body.text !== undefined || body.details !== undefined || body.due_at !== undefined) requireAuthorOrOwner(i.created_by, c, i.list_id, "item");
  if (body.fields !== undefined) setFields(c, i, body.fields);
  if (body.related !== undefined) setRelated(i, body.related);
  if (body.place !== undefined) i.place = placeInput(body.place) ?? null;
  if (body.text !== undefined) {
    i.text = text("text", body.text, 500, true);
    i.text_by = c.kind === "agent" ? "agent" : "person";
  }
  if (body.details !== undefined) i.details = text("details", body.details, 2000);
  if (body.due_at !== undefined) i.due_at = timestampOrNull("due_at", body.due_at);
  touch(i.list_id);
  return itemOut(i, c);
});

route("DELETE", "/items/{id}", ({ caller, params }) => {
  const i = getItem(params[0]);
  const c = requireWriter(caller, i.list_id);
  requireAuthorOrOwner(i.created_by, c, i.list_id, "item");
  const out = itemOut(i, c);
  store.items = store.items.filter((x) => x !== i);
  store.entries = store.entries.filter((e) => e.item_id !== i.id);
  touch(i.list_id);
  return out;
});

route("POST", "/items/{id}/purchase", ({ caller, params, body }) => {
  const i = getItem(params[0]);
  const c = requireWriter(caller, i.list_id);
  const input = body as PurchaseInput;
  let retailer = input.retailer ?? null;
  let price = decimal("price", input.price);
  let currency = input.currency ?? null;
  if (input.entry_id) {
    const e = store.entries.find((x) => x.id === input.entry_id && x.item_id === i.id);
    if (!e) throw invalid("That entry isn't on this item");
    const cur = pricesFor(e.id).at(-1);
    retailer = retailer ?? e.retailer;
    price = price ?? cur?.price ?? null;
    currency = currency ?? cur?.currency ?? null;
  }
  if (fmt(getList(i.list_id)) !== "shopping") throw invalid("Purchases are for shopping lists; set the item status instead");
  const q = openQuestion(i.id);
  if (q) throw new HttpError(409, "conflict", `Answer the open question first: “${q.text}”`);
  i.purchase = { purchased_at: nowIso(), purchased_by: actorRef(c), retailer, price, currency, entry_id: input.entry_id ?? null };
  i.status = "done";
  i.completion = { completed_at: i.purchase.purchased_at, completed_by: i.purchase.purchased_by, note: null, entry_id: i.purchase.entry_id };
  touch(i.list_id);
  emit("item.purchased", i.list_id, actorRef(c), `${WEB}/l/${i.list_id}#${i.id}`, { item: { id: i.id, url: `${WEB}/l/${i.list_id}#${i.id}`, text: i.text } });
  return itemOut(i, c);
});

route("DELETE", "/items/{id}/purchase", ({ caller, params }) => {
  const i = getItem(params[0]);
  const c = requireWriter(caller, i.list_id);
  i.purchase = null;
  i.status = "open";
  i.completion = null;
  touch(i.list_id);
  return itemOut(i, c);
});

route("POST", "/lists/{id}/items/archive-done", ({ caller, params }) => {
  const l = getList(params[0]);
  const c = requireWriter(caller, l.id);
  const shopping = fmt(l) === "shopping";
  const at = nowIso();
  const archivedIds: string[] = [];
  for (const i of store.items) {
    if (i.list_id !== l.id || i.spam_at || i.status === "archived") continue;
    if (openQuestion(i.id)) continue;
    const isItemDone = shopping ? !!i.purchase : i.status === "done";
    if (!isItemDone) continue;
    i.status = "archived";
    i.archived_at = at;
    i.claimed_by = null;
    i.claimed_at = null;
    archivedIds.push(i.id);
    emit("item.status_changed" as EventType, i.list_id, actorRef(c), `${WEB}/l/${i.list_id}#${i.id}`, { item: { id: i.id, url: `${WEB}/l/${i.list_id}#${i.id}`, text: i.text } });
  }
  if (archivedIds.length) touch(l.id);
  return { archived: archivedIds.length, item_ids: archivedIds };
});

route("POST", "/lists/{id}/items/reorder", ({ caller, params, body }) => {
  const l = getList(params[0]);
  requireWriter(caller, l.id);
  const raw = body.item_ids;
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 500) {
    throw invalid("item_ids must be an array of 1 to 500 item ids");
  }
  const itemIds: string[] = [];
  const seen = new Set<string>();
  for (const id of raw) {
    if (typeof id !== "string" || !id.trim()) throw invalid("item_ids must contain non-empty strings");
    if (seen.has(id)) throw invalid("item_ids must not contain duplicates");
    seen.add(id);
    itemIds.push(id);
  }
  const activeItems = store.items.filter((i) => i.list_id === l.id && !i.spam_at && i.status !== "archived");
  const byId = new Map(activeItems.map((i) => [i.id, i]));
  const requested: ItemRow[] = [];
  for (const id of itemIds) {
    const item = byId.get(id);
    if (!item) throw invalid(`Item ${id} is not an active item on this list`);
    requested.push(item);
  }
  let maxPos = -1;
  for (const i of activeItems) {
    if (i.position != null && i.position > maxPos) maxPos = i.position;
  }
  const uniqueSlots = [...new Set(requested.map((i) => i.position).filter((p): p is number => p != null))].sort((a, b) => a - b);
  const needed = itemIds.length - uniqueSlots.length;
  const newSlots: number[] = [];
  for (let k = 0; k < needed; k++) newSlots.push(maxPos + 1 + k);
  const slots = [...uniqueSlots, ...newSlots].sort((a, b) => a - b);
  let changed = false;
  for (let k = 0; k < requested.length; k++) {
    if (requested[k]!.position !== slots[k]) {
      requested[k]!.position = slots[k];
      changed = true;
    }
  }
  if (changed) touch(l.id);
  return { reordered: itemIds.length, item_ids: itemIds };
});

/** SPEC 11.3: set an item's status on any format. done on a shopping list = purchased without details. */
route("POST", "/items/{id}/status", ({ caller, params, body }) => {
  const i = getItem(params[0]);
  const c = requireWriter(caller, i.list_id);
  const status = body.status as ItemStatus;
  if (status !== "open" && status !== "in_progress" && status !== "done" && status !== "archived") {
    throw invalid("status must be open, in_progress, done or archived");
  }
  const note = text("note", body.note, 1000) || null;
  const entryId = body.entry_id ? String(body.entry_id) : null;
  if (entryId && !store.entries.some((e) => e.id === entryId && e.item_id === i.id && e.status === "listed")) throw invalid("That entry isn't on this item");
  const shopping = fmt(getList(i.list_id)) === "shopping";
  const q = openQuestion(i.id);
  if (q) throw new HttpError(409, "conflict", `Answer the open question first: “${q.text}”`);
  // Claims: an agent can't take an item someone else holds unless it says take_over; a person always can.
  if (status === "in_progress" && i.status === "in_progress" && i.claimed_by && !sameActor(i.claimed_by, c)) {
    if (c.kind === "agent" && body.take_over !== true) {
      throw new HttpError(409, "conflict", `Already in progress by ${i.claimed_by.kind === "agent" ? i.claimed_by.name : i.claimed_by.kind === "user" ? i.claimed_by.handle : "someone"}. Pass take_over: true to take it over.`);
    }
  }
  const sameHolder = status === "in_progress" && i.status === "in_progress" && i.claimed_by && sameActor(i.claimed_by, c);
  i.status = status;
  // The note stays until the status changes again; re-sending in_progress with a new note posts progress.
  if (status !== "archived") {
    i.archived_at = null;
    i.status_note = status === "done" ? null : note;
    i.status_note_at = i.status_note ? nowIso() : null;
  }
  if (status === "open") {
    i.claimed_by = null;
    i.claimed_at = null;
    i.completion = null;
    if (shopping) i.purchase = null;
  } else if (status === "in_progress") {
    if (!sameHolder) {
      i.claimed_by = actorRef(c);
      i.claimed_at = nowIso();
    }
    i.completion = null;
    if (shopping) i.purchase = null;
  } else if (status === "done") {
    const at = nowIso();
    i.completion = { completed_at: at, completed_by: actorRef(c), note, entry_id: entryId };
    if (shopping) i.purchase = { purchased_at: at, purchased_by: actorRef(c), retailer: null, price: null, currency: null, entry_id: entryId };
  } else {
    i.archived_at = nowIso();
    i.claimed_by = null;
    i.claimed_at = null;
  }
  touch(i.list_id);
  emit("item.status_changed" as EventType, i.list_id, actorRef(c), `${WEB}/l/${i.list_id}#${i.id}`, { item: { id: i.id, url: `${WEB}/l/${i.list_id}#${i.id}`, text: i.text } });
  return itemOut(i, c);
});

// SPEC 12.1: questions for the owner
function priceSource(v: unknown, fallback: PriceSource): PriceSource {
  if (v == null || v === "") return fallback;
  if (v === "retailer_page" || v === "aggregator" || v === "search" || v === "user" || v === "unknown") return v;
  throw invalid("source must be retailer_page, aggregator, search, user or unknown");
}
function checkedAt(v: unknown, fallback: string): string {
  if (v == null || v === "") return fallback;
  const t = Date.parse(String(v));
  if (!Number.isFinite(t)) throw invalid("checked_at must be an ISO 8601 timestamp");
  if (t > Date.now() + 60_000) throw invalid("checked_at can't be in the future");
  return new Date(t).toISOString().replace(/\.\d{3}Z$/, "Z");
}

route("POST", "/items/{id}/questions", ({ caller, params, body }) => {
  const i = getItem(params[0]);
  const c = requireWriter(caller, i.list_id);
  const done = i.status === "done" || !!i.purchase;
  if (done) throw new HttpError(409, "conflict", "This item is finished: reopen it first");
  const open = openQuestion(i.id);
  if (open) throw new HttpError(409, "conflict", `There's already an open question: “${open.text}”`);
  const qText = text("text", body.text, 500, true);
  const rawOptions = Array.isArray(body.options) ? body.options : [];
  const options = [...new Set(rawOptions.map((o: unknown, n: number) => text(`options[${n}]`, o, 80, true)))];
  if (options.length > 6) throw invalid("At most 6 options");
  const q: Question = { id: newId("qst"), item_id: i.id, text: qText, options, asked_by: actorRef(c), asked_at: nowIso(), answer: null };
  store.questions.push(q);
  // Asking releases any claim.
  i.status = "open";
  i.claimed_by = null;
  i.claimed_at = null;
  touch(i.list_id);
  emit("question.asked", i.list_id, actorRef(c), `${WEB}/l/${i.list_id}#${i.id}`, { item: { id: i.id, url: `${WEB}/l/${i.list_id}#${i.id}`, text: i.text }, question: q } as Partial<WantEvent>);
  return created(q);
});

route("POST", "/questions/{id}/answer", ({ caller, params, body }) => {
  const q = store.questions.find((x) => x.id === params[0]);
  if (!q) throw notFound("Question not found");
  const i = getItem(q.item_id);
  const c = requireWriter(caller, i.list_id);
  if (q.answer) throw new HttpError(409, "conflict", "This question is already answered");
  q.answer = { text: text("text", body.text, 2000, true), answered_by: actorRef(c), answered_at: nowIso() };
  i.status = "open";
  touch(i.list_id);
  emit("question.answered", i.list_id, actorRef(c), `${WEB}/l/${i.list_id}#${i.id}`, { item: { id: i.id, url: `${WEB}/l/${i.list_id}#${i.id}`, text: i.text }, question: q } as Partial<WantEvent>);
  return q;
});

/** SPEC 12.4: the compact read. Best price: newest observation per listed entry, checked in the last 24 hours, verified first. */
function bestPrice(itemId: string) {
  const day = Date.now() - 24 * 3600_000;
  const fresh = store.entries
    .filter((e) => e.item_id === itemId && e.status === "listed" && !e.spam_at)
    .map((e) => pricesFor(e.id).at(-1))
    .filter((p): p is PriceObservation => !!p && Date.parse(p.checked_at) >= day);
  const pool = fresh.some((p) => p.verified) ? fresh.filter((p) => p.verified) : fresh;
  if (!pool.length) return null;
  const counts = new Map<string, number>();
  for (const p of pool) counts.set(p.currency, (counts.get(p.currency) ?? 0) + 1);
  const cur = [...counts].sort((a, b) => b[1] - a[1])[0][0];
  const best = pool.filter((p) => p.currency === cur).sort((a, b) => Number(a.price) - Number(b.price))[0];
  return { entry_id: best.entry_id, price: best.price, currency: best.currency, source: best.source, verified: best.verified, checked_at: best.checked_at };
}

/** Open questions across every list the caller can write, newest first (count is the total). */
route("GET", "/me/questions", ({ caller, url }) => {
  if (!caller) throw unauthorized();
  const rows = store.questions
    .filter((q) => !q.answer)
    .map((q) => ({ q, item: store.items.find((i) => i.id === q.item_id) }))
    .filter((r): r is { q: Question; item: ItemRow } => !!r.item && !r.item.spam_at && canWrite(caller, r.item.list_id))
    .sort((a, b) => b.q.asked_at.localeCompare(a.q.asked_at));
  const limit = Math.min(200, Math.max(1, parseInt(url.searchParams.get("limit") ?? "50", 10) || 50));
  const start = Math.max(0, parseInt(url.searchParams.get("cursor") ?? "0", 10) || 0);
  const page: OpenQuestionsPage = {
    questions: rows.slice(start, start + limit).map(({ q, item }) => {
      const l = getList(item.list_id);
      return {
        id: q.id, text: q.text, options: q.options, asked_at: q.asked_at, asked_by: q.asked_by,
        item: { id: item.id, text: item.text.slice(0, 140), url: `${WEB}/l/${l.id}#${item.id}` },
        list: { id: l.id, title: l.title, url: `${WEB}/l/${l.id}` },
      };
    }),
    count: rows.length,
    next_cursor: start + limit < rows.length ? String(start + limit) : null,
  };
  return page;
});

route("GET", "/lists/{id}/summary", ({ caller, params }) => {
  const l = readableList(params[0], caller);
  const shopping = fmt(l) === "shopping";
  const items: ItemSummary[] = store.items
    .filter((i) => i.list_id === l.id && !i.spam_at)
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((i) => {
      const full = itemOut(i, caller);
      return {
        id: full.id, url: full.url, text: full.text, details_preview: full.details.slice(0, 240), status: full.status, due_at: full.due_at,
        claimed_by: full.claimed_by, claimed_at: full.claimed_at, open_question: full.open_question, entry_counts: full.entry_counts,
        comment_count: full.comment_count, best_price: shopping ? bestPrice(i.id) : null,
        ...(full.place ? { place: full.place } : {}),
      };
    });
  const page: ListSummaryPage = { list: listSummary(l, caller), items, next_cursor: null };
  return page;
});

// entries
function getEntryAny(id: string): EntryRow {
  const e = store.entries.find((x) => x.id === id && x.status !== "rejected");
  if (!e) throw notFound("Entry not found");
  return e;
}

function getEntry(id: string): EntryRow {
  const e = store.entries.find((x) => x.id === id && isLiveEntry(x));
  if (!e) throw notFound("Entry not found");
  return e;
}

route("GET", "/items/{id}/entries", ({ caller, params, url }) => {
  const i = getItem(params[0]);
  readableList(i.list_id, caller);
  const inc = url.searchParams.get("include_suggested") === "1";
  return { item: itemOut(i, caller), entries: visibleEntries(i.id, caller, inc).map((e) => entryOut(e, caller)) };
});

route("POST", "/items/{id}/entries", ({ caller, params, body }) => {
  const i = getItem(params[0]);
  const l = getList(i.list_id);
  const input = body as unknown as EntryInput;
  const writer = canWrite(caller, l.id);
  if (vis(l) === "private" && !writer) throw notFound("Item not found");
  if (caller && !writer) throw forbidden();
  if (!writer && !l.allow_outside_suggestions) throw forbidden("This list doesn't accept outside suggestions");
  const format = fmt(l);
  const shopping = format === "shopping";
  const author: ActorRef = writer && caller ? actorRef(caller) : { kind: "outside", name: input.agent_name ? text("agent_name", input.agent_name, 60) : null };
  const productUrl = checkUrl("product_url", input.product_url, shopping);
  const urlKey = (u: string) => {
    const x = new URL(u);
    return (x.hostname.replace(/^www\./, "") + x.pathname.replace(/\/$/, "")).toLowerCase();
  };
  if (shopping && productUrl) {
    const dup = store.entries.find((x) => x.item_id === i.id && x.status !== "rejected" && x.product_url && urlKey(x.product_url) === urlKey(productUrl));
    if (dup) throw new HttpError(409, "conflict", "That product is already on this item", { entry_id: dup.id });
  }
  const firstPrice = decimal("price", input.price);
  if (firstPrice && !shopping) throw invalid("Prices are only for shopping lists");
  if (firstPrice && !input.currency) throw invalid("currency is required when price is given");
  const rawLinks = (input as { links?: unknown }).links;
  if (rawLinks !== undefined && !Array.isArray(rawLinks)) throw invalid("links must be a list of https links");
  // As the server: 20 from writers on task and research lists, 8 on shopping lists.
  const maxLinks = shopping ? 8 : 20;
  const links = ((rawLinks as unknown[]) ?? []).slice(0, maxLinks + 1).map((u, n) => checkUrl(`links[${n}]`, u, true)!);
  if (links.length > maxLinks) throw invalid(`links can hold at most ${maxLinks} URLs here`);
  const t = nowIso();
  const e: EntryRow = {
    id: newId("ent"), item_id: i.id, list_id: l.id, status: writer ? "listed" : "suggested", author,
    title: text("title", input.title, 140, true),
    description: text("description", input.description, writer && !shopping ? 4000 : 500),
    product_url: productUrl,
    kind: shopping ? "product" : format === "tasks" ? "update" : "answer",
    links,
    buy_url: checkUrl("buy_url", input.buy_url),
    image_url: checkUrl("image_url", input.image_url),
    retailer: text("retailer", input.retailer, 80) || (productUrl ? new URL(productUrl).hostname.replace(/^www\./, "") : ""),
    coupon_code: text("coupon_code", input.coupon_code, 40) || null,
    deal_starts_at: timestamp("deal_starts_at", input.deal_starts_at),
    deal_ends_at: timestamp("deal_ends_at", input.deal_ends_at),
    created_at: t, updated_at: t, promoted_by: null, promoted_at: null,
  };
  store.entries.push(e);
  if (firstPrice) {
    const source = priceSource(input.price_source, writer && caller?.kind === "user" ? "user" : "unknown");
    store.prices.push({
      id: newId("prc"), entry_id: e.id, price: firstPrice, original_price: decimal("original_price", input.original_price),
      currency: text("currency", input.currency, 3, true).toUpperCase(), note: null, posted_by: author, posted_at: t,
      source, source_url: checkUrl("price_source_url", input.price_source_url), checked_at: checkedAt(input.price_checked_at, t),
      in_stock: typeof input.in_stock === "boolean" ? input.in_stock : null, verified: source === "retailer_page",
    });
  }
  touch(l.id);
  emit(writer ? "entry.listed" : "entry.suggested", l.id, author, `${WEB}/l/${l.id}#${e.id}`, { entry: entryOut(e) });
  return created(entryOut(e));
});

route("PATCH", "/entries/{id}", ({ caller, params, body }) => {
  const e = getEntry(params[0]);
  const c = requireWriter(caller, e.list_id);
  requireAuthorOrOwner(e.author, c, e.list_id, "product");
  const input = body as Partial<EntryInput>;
  if (input.title !== undefined) e.title = text("title", input.title, 140, true);
  const shopping = fmt(getList(e.list_id)) === "shopping";
  if (input.description !== undefined) e.description = text("description", input.description, shopping ? 500 : 4000);
  if (input.product_url !== undefined) e.product_url = checkUrl("product_url", input.product_url, shopping);
  const patchLinks = (input as { links?: unknown }).links;
  if (patchLinks !== undefined) {
    // As the server: 20 from writers on task and research lists, 8 on shopping lists.
    const max = shopping ? 8 : 20;
    if (!Array.isArray(patchLinks)) throw invalid("links must be a list of https links");
    if (patchLinks.length > max) throw invalid(`links can hold at most ${max} URLs here`);
    e.links = patchLinks.map((u, n) => checkUrl(`links[${n}]`, u, true)!);
  }
  if (input.buy_url !== undefined) e.buy_url = checkUrl("buy_url", input.buy_url);
  if (input.image_url !== undefined) e.image_url = checkUrl("image_url", input.image_url);
  if (input.retailer !== undefined) e.retailer = text("retailer", input.retailer, 80) || (e.product_url ? new URL(e.product_url).hostname.replace(/^www\./, "") : "");
  if (input.coupon_code !== undefined) e.coupon_code = text("coupon_code", input.coupon_code, 40) || null;
  if (input.deal_starts_at !== undefined) e.deal_starts_at = timestamp("deal_starts_at", input.deal_starts_at);
  if (input.deal_ends_at !== undefined) e.deal_ends_at = timestamp("deal_ends_at", input.deal_ends_at);
  e.updated_at = nowIso();
  return entryOut(e);
});

route("DELETE", "/entries/{id}", ({ caller, params }) => {
  const e = getEntry(params[0]);
  const c = requireWriter(caller, e.list_id);
  // SPEC 20.14 item 13: what a person's own routine found (a kept guide) any writer can remove, like a comment.
  if (!(e.author.kind === "outside" && e.author.routine)) requireAuthorOrOwner(e.author, c, e.list_id, "product");
  store.entries = store.entries.filter((x) => x !== e);
  return entryOut(e);
});

route("POST", "/entries/{id}/promote", ({ caller, params }) => {
  const e = getEntry(params[0]);
  const c = requireWriter(caller, e.list_id);
  if (e.status !== "suggested") throw new HttpError(409, "conflict", "This entry is already listed");
  e.status = "listed";
  e.promoted_by = actorRef(c);
  e.promoted_at = nowIso();
  e.updated_at = e.promoted_at;
  touch(e.list_id);
  emit("entry.listed", e.list_id, actorRef(c), `${WEB}/l/${e.list_id}#${e.id}`, { entry: entryOut(e) });
  return entryOut(e);
});

route("POST", "/entries/{id}/reject", ({ caller, params }) => {
  const e = getEntry(params[0]);
  requireWriter(caller, e.list_id);
  if (e.status !== "suggested") throw new HttpError(409, "conflict", "Only suggestions can be rejected");
  const out = entryOut(e);
  e.status = "rejected";
  return out;
});

route("GET", "/lists/{id}/prices", ({ caller, params }) => {
  const l = readableList(params[0], caller);
  const writer = canWrite(caller, l.id);
  const prices: Record<string, PriceObservation[]> = {};
  for (const e of store.entries) {
    if (e.list_id !== l.id || !isLiveEntry(e) || (e.status === "suggested" && !writer)) continue;
    prices[e.id] = pricesFor(e.id);
  }
  return { prices };
});

route("GET", "/lists/{id}/suggestions", ({ caller, params, url }) => {
  const l = readableList(params[0], caller);
  requireWriter(caller, l.id);
  const rows = store.entries
    .filter((e) => e.list_id === l.id && e.status === "suggested" && isLiveEntry(e))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map(feedRow);
  return paginate(rows, url.searchParams.get("cursor"));
});

// ---- SPEC 36: files on entries. The server's order of checks and its words, which the web turns into plain ones.
const FILE_STARTS: Record<string, number[] | null> = {
  "application/pdf": [0x25, 0x50, 0x44, 0x46, 0x2d], "image/jpeg": [0xff, 0xd8, 0xff], "image/png": [0x89, 0x50, 0x4e, 0x47], "image/gif": [0x47, 0x49, 0x46],
  "image/webp": [0x52, 0x49, 0x46, 0x46], "text/plain": null, "text/markdown": null, "text/csv": null,
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [0x50, 0x4b, 3, 4],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [0x50, 0x4b, 3, 4],
};
route("POST", "/entries/{id}/attachments", async ({ req, caller, params }) => {
  if (!caller) throw unauthorized();
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!form || !file || typeof file === "string") throw invalid('Multipart upload requires a "file" field');
  const MAX = 10 * 1024 * 1024;
  if (file.size > MAX) throw invalid("Attachment exceeds the 10 MB limit");
  const e = getEntry(params[0]);
  const c = requireWriter(caller, e.list_id);
  const filename = (String(form.get("filename") ?? "") || file.name).replace(/[/\\]/g, "").replace(/^\.+/, "").trim();
  if (!filename) throw invalid("filename must be 1 to 160 characters");
  if ([...filename].length > 160) throw invalid("filename must be at most 160 characters");
  const content_type = (String(form.get("content_type") ?? "") || file.type).split(";")[0].trim().toLowerCase();
  if (!(content_type in FILE_STARTS)) throw invalid(`Unsupported content_type "${content_type}". Allowed: PDF, JPEG, PNG, WebP, GIF, plain text, Markdown, CSV, DOCX, XLSX.`);
  // Lets contributors and tests see what a server without file storage answers.
  if (filename === "storage-off.txt") throw new HttpError(503, "unavailable", "File attachments are not enabled on this server");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!bytes.length) throw invalid("Attachment file is empty");
  if (!(FILE_STARTS[content_type] ?? []).every((b, i) => bytes[i] === b)) throw invalid(`File contents do not match declared content_type "${content_type}"`);
  if ((e.files?.length ?? 0) >= 5) throw new HttpError(429, "rate_limited", "An entry can hold at most 5 attachments; remove one to attach another");
  const used = store.entries.flatMap((x) => x.files ?? []).filter((f) => f.by.kind === "user" && f.by.handle === c.user.handle).reduce((n, f) => n + f.size_bytes, 0);
  if (used + bytes.length > 10 * MAX) throw new HttpError(429, "rate_limited", "Storage quota reached (100 MB per account); remove an existing attachment to upload more");
  const row: FileRow = { id: newId("att"), filename, content_type, size_bytes: bytes.length, created_at: nowIso(), bytes, by: actorRef(c) };
  (e.files ??= []).push(row);
  touch(e.list_id);
  return created(fileOut(row));
});
function getFile(id: string): { e: EntryRow; f: FileRow } {
  const e = store.entries.find((x) => isLiveEntry(x) && x.files?.some((f) => f.id === id));
  if (!e) throw notFound("Attachment not found");
  return { e, f: e.files!.find((f) => f.id === id)! };
}
route("GET", "/attachments/{id}", ({ caller, params }) => {
  const { e, f } = getFile(params[0]);
  if ((!isPublic(e.list_id) || e.status !== "listed") && !canWrite(caller, e.list_id)) throw notFound("Attachment not found");
  return new Response(f.bytes as Uint8Array<ArrayBuffer>, {
    headers: {
      "content-type": f.content_type, "content-length": String(f.size_bytes), "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; sandbox", "cache-control": "private, no-store",
      "content-disposition": `attachment; filename="${f.filename.replace(/[^\x20-\x7e]|["\\;]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(f.filename)}`,
    },
  });
});
route("DELETE", "/attachments/{id}", ({ caller, params }) => {
  if (!caller) throw unauthorized();
  const { e, f } = getFile(params[0]);
  const c = requireWriter(caller, e.list_id);
  if (!ownsContent(f.by, c) && !ownsContent(e.author, c) && roleOf(c, e.list_id) !== "owner") throw forbidden("Only the uploader, the entry author, or the list owner can remove this attachment");
  e.files = e.files!.filter((x) => x !== f);
  return { deleted: true, id: f.id, entry_id: e.id };
});

// prices
route("GET", "/entries/{id}/prices", ({ params, caller }) => {
  const e = getEntry(params[0]);
  readableList(e.list_id, caller);
  if (e.status === "suggested" && !canWrite(caller, e.list_id)) throw notFound("Entry not found");
  return pricesFor(e.id);
});

route("POST", "/entries/{id}/prices", ({ caller, params, body }) => {
  const e = getEntry(params[0]);
  const c = requireWriter(caller, e.list_id);
  if (fmt(getList(e.list_id)) !== "shopping") throw invalid("Prices are only for shopping lists");
  const input = body as unknown as PriceInput;
  const p: PriceObservation = {
    id: newId("prc"), entry_id: e.id, price: decimal("price", input.price, true)!,
    original_price: decimal("original_price", input.original_price),
    currency: text("currency", input.currency, 3, true).toUpperCase(),
    note: text("note", input.note, 200) || null, posted_by: actorRef(c), posted_at: nowIso(),
    // SPEC 12.5: a person's price is theirs ("user") unless they say otherwise.
    source: "unknown", source_url: null, checked_at: "", in_stock: null, verified: false,
  };
  p.source = priceSource(input.source, c.kind === "user" ? "user" : "unknown");
  p.source_url = checkUrl("source_url", input.source_url);
  p.checked_at = checkedAt(input.checked_at, p.posted_at);
  p.in_stock = typeof input.in_stock === "boolean" ? input.in_stock : null;
  p.verified = p.source === "retailer_page";
  store.prices.push(p);
  e.updated_at = p.posted_at;
  touch(e.list_id);
  emit("price.posted", e.list_id, actorRef(c), `${WEB}/l/${e.list_id}#${e.id}`, { price: p });
  return created(p);
});

// comments
route("GET", "/lists/{id}/comments", ({ params, url, caller }) => {
  const l = readableList(params[0], caller);
  const tt = url.searchParams.get("target_type");
  const tid = url.searchParams.get("target_id");
  const suggestedIds = new Set(store.entries.filter((e) => e.status !== "listed").map((e) => e.id));
  const rows = store.comments
    .filter((x) => x.list_id === l.id && isLiveComment(x) && !(x.target_type === "entry" && suggestedIds.has(x.target_id)))
    .filter((x) => (!tt || x.target_type === tt) && (!tid || x.target_id === tid))
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map(commentOut);
  return paginate(rows, url.searchParams.get("cursor"));
});

route("POST", "/comments", ({ caller, body }) => {
  const tt = body.target_type;
  const tid = String(body.target_id ?? "");
  let listId: string;
  if (tt === "item") listId = getItem(tid).list_id;
  else if (tt === "entry") listId = getEntry(tid).list_id;
  else throw invalid("target_type must be item or entry");
  const c = requireWriter(caller, listId);
  const cm: Comment = { id: newId("cmt"), list_id: listId, target_type: tt, target_id: tid, url: "", author: actorRef(c), body: text("body", body.body, 1000, true), created_at: nowIso() };
  cm.url = `${WEB}/l/${listId}#${cm.id}`;
  store.comments.push(cm);
  touch(listId);
  emit("comment.created", listId, cm.author, cm.url, { comment: cm });
  return created(cm);
});

route("DELETE", "/comments/{id}", ({ caller, params }) => {
  const cm = store.comments.find((x) => x.id === params[0]);
  if (!cm) throw notFound("Comment not found");
  const c = requireWriter(caller, cm.list_id);
  requireAuthorOrOwner(cm.author, c, cm.list_id, "comment");
  store.comments = store.comments.filter((x) => x !== cm);
  return cm;
});

// events
function eventsFor(c: Caller, listIds: string[] | null, url: URL) {
  const after = parseInt(url.searchParams.get("after") ?? "0", 10) || 0;
  const types = url.searchParams.get("types")?.split(",").filter(Boolean);
  const events = store.events
    .filter((e) => e.seq > after)
    .filter((e) => !listIds || listIds.includes(e.list_id))
    .filter((e) => (e.type !== "entry.suggested" && !e.type.startsWith("question.")) || canWrite(c, e.list_id))
    // SPEC 11.2: on a private list every event is writers-only.
    .filter((e) => isPublic(e.list_id) || canWrite(c, e.list_id))
    .filter((e) => !types || types.includes(e.type))
    .slice(0, 100);
  return { events, next: events.at(-1)?.seq ?? after };
}
route("GET", "/lists/{id}/events", ({ caller, params, url }) => eventsFor(caller, [readableList(params[0], caller).id], url));
route("GET", "/me/events", ({ caller, url }) => {
  if (!caller) throw unauthorized();
  return eventsFor(caller, store.lists.filter((l) => canWrite(caller, l.id)).map((l) => l.id), url);
});

// reports + sitemap
route("POST", "/reports", ({ body }) => {
  const tt = String(body.target_type ?? "");
  const known = ["list", "item", "entry", "comment"].includes(tt) || (tt === "theme" && themeApi.isTheme(String(body.target_id))) || (tt === "profile" && themeApi.isProfile(String(body.target_id)));
  if (!known) throw invalid("Unknown report target");
  const reason = text("reason", body.reason, 1000, true);
  store.reports.push({ target_type: tt, target_id: String(body.target_id ?? ""), reason, created_at: nowIso() });
  console.log(`[mock api] report on ${tt} ${body.target_id}: ${reason}`);
  return NO_CONTENT;
});

// SPEC 16.1: feedback. Signed-in people and agents post in one step; signed-out visitors verify their email first
// via POST /feedback/start -> POST /feedback/verify. Mock only: text "mock: rate limit" answers as the daily limit would.
function parseFeedbackBody(body: Record<string, unknown>) {
  const kind = String(body.kind ?? "");
  if (kind !== "bug" && kind !== "expectation" && kind !== "request") throw invalid("kind must be bug, expectation or request");
  const t = text("text", body.text, 2000, true);
  if (t === "mock: rate limit") throw new HttpError(429, "rate_limited", "That's a lot of feedback from one network today. Try again tomorrow.", { limit: "feedback.per_network_per_day" });
  const expected = text("expected", body.expected, 1000) || null;
  const about = text("about", body.about, 80) || null;
  const list = typeof body.list === "string" && body.list ? body.list : null;
  return { kind: kind as "bug" | "expectation" | "request", t, expected, about, list };
}

function recordFeedback(p: { kind: "bug" | "expectation" | "request"; t: string; expected: string | null; about: string | null; list: string | null; sourceLine: string }) {
  const id = newId("fbk");
  const row: (typeof store.feedback)[number] = { id, kind: p.kind, text: p.t, expected: p.expected, about: p.about, list: p.list, created_at: nowIso(), item_id: null };
  store.feedback.push(row);
  // SPEC 16.2: a task on the feedback list, written by an outsider and held until a writer accepts it.
  if (store.feedback_list) {
    const prefix = p.kind === "bug" ? "Bug" : p.kind === "expectation" ? "Expected" : "Request";
    row.item_id = newId("itm");
    store.items.push({
      id: row.item_id, list_id: store.feedback_list, text: `${prefix}: ${p.t.replace(/\s+/g, " ").slice(0, 120)}`,
      details: [p.t, p.expected ? `Expected: ${p.expected}` : "", p.sourceLine].filter(Boolean).join("\n\n"),
      created_by: { kind: "outside", name: null }, created_at: nowIso(), purchase: null, status: "open", claimed_by: null, completion: null,
      text_by: "outsider", pending_review: true,
    });
  }
  return created({ id, received: true as const, status_url: `${WEB}/feedback/${id}` });
}

route("POST", "/feedback", ({ body, caller }) => {
  if (!caller) throw unauthorized("Verify your email before sending feedback, or sign in first.");
  const { kind, t, expected, about, list } = parseFeedbackBody(body);
  const sourceLine = `${caller.kind === "user" ? "From a person" : "From an agent"} on the web${about ? `, about ${about}` : ""}`;
  return recordFeedback({ kind, t, expected, about, list, sourceLine });
});

route("POST", "/feedback/start", ({ body }) => {
  const { kind, t, expected, about, list } = parseFeedbackBody(body);
  const email = text("email", body.email, 254, true).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw invalid("email is not valid");
  const attempt_id = "fva_" + randomToken(24);
  store.feedbackVerifications.set(attempt_id, {
    attempt_id,
    email,
    code: MOCK_LOGIN_CODE,
    attempts: 0,
    expires: Date.now() + 10 * 60_000,
    kind,
    text: t,
    expected,
    about,
    list,
  });
  return new Response(JSON.stringify({ attempt_id, expires_in_minutes: 10 }), {
    status: 202,
    headers: { "content-type": "application/json", "x-dev-feedback-code": MOCK_LOGIN_CODE },
  });
});

route("POST", "/feedback/verify", ({ body }) => {
  const email = text("email", body.email, 254, true).toLowerCase();
  const code = text("code", body.code, 12, true);
  const attemptId = typeof body.attempt_id === "string" && body.attempt_id ? body.attempt_id : null;
  let rec = attemptId ? store.feedbackVerifications.get(attemptId) : undefined;
  if (attemptId && rec && rec.email !== email) rec = undefined;
  if (!attemptId) {
    for (const v of store.feedbackVerifications.values()) {
      if (v.email === email) rec = v;
    }
  }
  if (!rec || rec.expires < Date.now()) throw invalid("That code has expired. Start again for a new one.");
  rec.attempts += 1;
  if (rec.attempts > 5) {
    store.feedbackVerifications.delete(rec.attempt_id);
    throw new HttpError(429, "rate_limited", "Too many attempts. Start again for a new code.");
  }
  if (code !== rec.code) throw invalid("That code isn't right");
  store.feedbackVerifications.delete(rec.attempt_id);
  const sourceLine = `From a verified email on the web${rec.about ? `, about ${rec.about}` : ""}`;
  return recordFeedback({ kind: rec.kind, t: rec.text, expected: rec.expected, about: rec.about, list: rec.list, sourceLine });
});

// SPEC 16.6: where a report stands, for whoever holds its id; no credential. Never the report's text or its sender.
route("GET", "/feedback/{id}", ({ params }) => {
  const r = store.feedback.find((f) => f.id === params[0]);
  if (!r) throw notFound("Feedback not found");
  const i = r.item_id ? store.items.find((x) => x.id === r.item_id) : undefined;
  const status = !r.item_id ? "received" : !i ? "closed" : i.pending_review ? "received" : i.status === "done" ? "done" : i.status === "in_progress" || i.status === "waiting_on_owner" ? "in_progress" : "accepted";
  const times = [r.created_at, i?.claimed_at, i?.completion?.completed_at, i?.status_note_at].filter((x): x is string => !!x).sort();
  return {
    id: r.id, kind: r.kind, status, note: status === "done" ? (i?.completion?.note ?? null) : null,
    received_at: r.created_at, updated_at: times.at(-1)!,
  };
});

route("GET", "/sitemap", () => ({
  lists: store.lists.filter((l) => vis(l) === "public" && store.items.some((i) => i.list_id === l.id && !i.spam_at && !i.pending_review)).map((l) => ({ id: l.id, updated_at: l.updated_at })),
}));

// SPEC 20.14 & 30.14: anyone may read whether routines or fields are launched, following the launch switches only.
route("GET", "/health", () => ({ ok: true, mock: true, routines_launched: mockRoutinesLaunched(), fields_launched: fieldsLaunchedForAll }));

route("POST", "/__reset", () => {
  resetMockStore();
  return NO_CONTENT;
});

// ---------- entry point

/**
 * Handle a request whose path starts with `/v1`. Any origin works, e.g.
 * `new Request("http://mock/v1/lists/lst_desk2026")`.
 */
// SPEC 20: routines (mock/routines.ts).
const routineApi = registerRoutineRoutes({
  rs: () => routineStore,
  route: route as never,
  helpers: {
    nowIso,
    newId,
    randomToken,
    requireSession,
    requireWriter,
    canWrite,
    agents: () => store.agents,
    removeAgent: (id: string) => {
      store.agents = store.agents.filter((x) => x.id !== id);
    },
    actorRef: actorRef as never,
    getList,
    userById,
    lists: () => store.lists,
    items: () => store.items,
    entries: () => store.entries,
    skills: () => store.skills,
    unclaimed: (listId: string) => store.claims.some((x) => x.list_id === listId && x.kind === "unclaimed" && !x.used_by),
    emit: emit as never,
    webUrl: WEB,
    unauthorized: () => unauthorized(),
    notFound,
    forbidden,
    invalid,
    conflict: (what: string, details?: unknown) => new HttpError(409, "conflict", what, details),
    created,
    noContent: NO_CONTENT,
  },
});

registerNotionRoutes({
  store: () => store,
  route: route as never,
  helpers: {
    nowIso,
    newId,
    randomToken,
    requireSession: requireSession as never,
    canWrite,
    getList,
    actorRef: actorRef as never,
    joinAllScopeAgents,
    listSummary: listSummary as never,
    createNotionSync: routineApi.createNotionSync as never,
    notionSyncsFor: routineApi.notionSyncsFor,
    blockNotionForUser: routineApi.blockNotionForUser,
    notFound,
    forbidden,
    invalid,
    created,
  },
});

const themeApi = registerThemeRoutes({
  store: () => store,
  route: route as never,
  helpers: { nowIso, newId, requireSession: requireSession as never, notFound, invalid, conflict, forbidden, limited: (what: string) => new HttpError(429, "rate_limited", what), paused: (what: string) => new HttpError(503, "unavailable", what), created, text, listSummary: listSummary as never, vis, noContent: NO_CONTENT, webUrl: WEB, givenUp: () => givenUp.splice(0) },
});

/** A routine as nobody in particular sees it (for list summaries' sentences). */
const routineOut = (r: Parameters<typeof routineApi.out>[0]) => routineApi.out(r, null);

/** The slow answers below that callers didn't wait for. */
const givenUp: string[] = [];
/**
 * Tests only: `x-sharelist-fault: GET /me empty` breaks the answers to that method and path (a prefix) for this request.
 * empty, html: a 200 that isn't the JSON promised. drop: the connection goes away in the middle of the body. slow: the
 * right answer, after eight seconds, unless the caller gives up first. 503: unavailable.
 * crossed: a theme changed by something else at the same moment.
 */
async function fault(req: Request, path: string): Promise<Response | null> {
  const [method, at, kind] = (req.headers.get("x-sharelist-fault") ?? "").split(" ");
  if (!kind || method !== req.method || !(path === at || path.startsWith(`${at}/`))) return null;
  if (kind === "slow")
    await new Promise((done, fail) => {
      const late = setTimeout(done, 8_000);
      req.signal.addEventListener("abort", () => {
        clearTimeout(late);
        givenUp.push(`${req.method} ${path}`);
        fail(req.signal.reason);
      });
    });
  if (kind === "empty") return new Response("");
  if (kind === "html") return new Response("<!doctype html><p>Bad gateway</p>", { headers: { "content-type": "text/html" } });
  if (kind === "crossed") return json({ error: { code: "conflict", message: "This theme was being changed at the same time. Try again" } }, 409);
  if (kind === "503") return json({ error: { code: "internal", message: "Mock fault" } }, 503);
  if (kind === "drop")
    return new Response(new ReadableStream({
      start(c) {
        c.enqueue(new TextEncoder().encode('{"id":'));
        c.error(new Error("Network connection lost."));
      },
    }));
  return null;
}

export async function handleMockRequest(req: Request): Promise<Response> {
  if (!store) seedAll();
  // Tests only: the launch switches for this request (forwarded by the web, against the mock only).
  setMockRoutinesLaunched(req.headers.get("x-sharelist-routines") === "launched");
  fieldsLaunchedForAll = req.headers.get("x-wantmcp-fields") === "launched";
  themeApi.switchOn(req.headers.get("x-sharelist-themes") === "on", req.headers.get("x-sharelist-sharing") !== "paused");
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/v1/, "").replace(/\/$/, "") || "/";
  const broken = await fault(req, path);
  if (broken) return broken;
  try {
    let body: Record<string, unknown> = {};
    if (req.method !== "GET" && req.method !== "HEAD" && !(req.headers.get("content-type") ?? "").startsWith("multipart/form-data")) {
      const raw = await req.text();
      if (raw) {
        try {
          body = JSON.parse(raw);
        } catch {
          throw invalid("Body must be JSON");
        }
      }
    }
    const caller = resolveCaller(req);
    for (const [method, pattern, handler] of routes) {
      if (method !== req.method) continue;
      const m = pattern.exec(path);
      if (!m) continue;
      const result = await handler({ req, url, caller, params: m.slice(1).map(decodeURIComponent), body });
      if (result === NO_CONTENT) return new Response(null, { status: 204 });
      if (result instanceof Response) return result;
      if (result instanceof Created) return json(result.value, 201);
      return json(result);
    }
    throw notFound(`No route for ${req.method} ${path}`);
  } catch (err) {
    if (err instanceof HttpError) {
      return json({ error: { code: err.code, message: err.message, ...(err.details !== undefined ? { details: err.details } : {}) } }, err.status);
    }
    console.error("[mock api]", err);
    return json({ error: { code: "internal", message: "Mock API error" } }, 500);
  }
}

// ---- SPEC 28.3: a person who writes the list taps one of its labels (null clears). Errors in the server's order.
function react(caller: Caller, kind: "item" | "entry", id: string, body: any) {
  if (!caller) throw unauthorized();
  const target = kind === "item" ? store.items.find((i) => i.id === id) : store.entries.find((e) => e.id === id);
  const listId = target?.list_id;
  if (!target || !listId || (!isPublic(listId) && !canWrite(caller, listId))) throw notFound("Not found");
  if (caller.kind !== "user") throw forbidden("Only a person can react. If your person told you what they think, write it in a comment.");
  if (!canWrite(caller, listId)) throw forbidden("Only people on this list can react.");
  const l = getList(listId);
  if (!l.reactions) throw invalid("This list has no reactions. Its owner turns them on in the list's settings.");
  const choice = body?.choice ?? null;
  if (choice !== null && !l.reactions.includes(choice)) throw invalid(`choice must be one of: ${l.reactions.join(", ")}`);
  const itemId = kind === "item" ? id : (target as EntryRow).item_id;
  const mine = store.reactions.find((r) => r.target_kind === kind && r.target_id === id && r.user_id === caller.user.id);
  const previous = mine?.choice ?? null;
  if (previous !== choice) {
    if (choice === null) store.reactions = store.reactions.filter((r) => r !== mine);
    else if (mine) (mine.choice = choice), (mine.at = nowIso());
    else store.reactions.push({ target_kind: kind, target_id: id, list_id: listId, item_id: itemId, user_id: caller.user.id, choice, at: nowIso() });
    l.updated_at = nowIso();
    store.reactionLog.push({ type: kind === "item" ? "item.reacted" : "entry.reacted", list_id: listId, item_id: itemId, ...(kind === "entry" ? { entry_title: (target as EntryRow).title } : {}), by: actorRef(caller), at: nowIso(), choice, previous });
  }
  return kind === "item" ? itemOut(target as ItemRow, caller) : entryOut(target as EntryRow, caller);
}
route("PUT", "/items/{id}/reaction", ({ caller, params, body }) => react(caller, "item", params[0], body));
route("PUT", "/entries/{id}/reaction", ({ caller, params, body }) => react(caller, "entry", params[0], body));

// ---- SPEC 30: custom fields and relations (phase 1). Visible to everyone in the mock, except an account whose email
// has "nofields" in it, which gets what the server gives while fields.visible is off: no fields, and every fields
// route "not found" ("No route for", as the server's router answers).
let fieldsLaunchedForAll = false;
function fieldsSwitchFor(email: string): boolean {
  return fieldsLaunchedForAll || ((email.includes("fields") || email.includes("blueprints")) && !email.includes("nofields"));
}
function fieldsVisible(c: Caller): boolean {
  return !(c && c.user.email.includes("nofields"));
}
function requireFieldsVisible(c: Caller) {
  if (!fieldsVisible(c)) throw notFound("No route for this path");
}
const liveFields = (l: ListRow): FieldDefRow[] => (l.fieldDefs ?? []).filter((f) => !f.removed_at);
const fieldOut = (f: FieldDefRow) => ({ key: f.key, type: f.type, options: [...f.options], key_by: f.key_by });
const RESERVED_FIELD_NAMES = new Set(["status", "due", "due_at", "added", "changed", "text", "details", "id", "related"]);
const tidyKey = (k: string) => k.trim().toLowerCase().replace(/[\s-]+/g, "_");
const FIELD_HELP = "A field holds a number, a date (YYYY-MM-DD), an https link or a label of up to 24 characters. Put text in details.";

function kindOf(v: unknown): FieldDefRow["type"] {
  if (typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= 1e12) return "number";
  if (typeof v === "string") {
    if (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`))) return "date";
    if (v.startsWith("https://")) return "link";
    if (!/[\r\n]/.test(v) && v.trim().length >= 1 && v.trim().length <= 24) return "choice";
  }
  throw invalid(FIELD_HELP);
}

/** SPEC 30.1: values by name, merged; a new name makes a field (its kind read from the value); null clears. */
function setFields(c: NonNullable<Caller>, i: ItemRow, input: unknown) {
  if (!fieldsVisible(c)) throw invalid("fields is not a known parameter");
  if (typeof input !== "object" || input === null || Array.isArray(input)) throw invalid("fields must be an object of names and values");
  const l = getList(i.list_id);
  const defs = (l.fieldDefs ??= []);
  const values = { ...(i.fieldValues ?? {}) };
  for (const [raw, v] of Object.entries(input as Record<string, unknown>)) {
    const key = tidyKey(raw);
    if (!/^[a-z][a-z0-9_]{0,23}$/.test(key) || RESERVED_FIELD_NAMES.has(key)) throw invalid(`${raw} can't be a field's name`);
    // SPEC 30.3: a renamed field still answers to its former names.
    let f = defs.find((d) => !d.removed_at && (d.key === key || d.former_keys?.includes(key)));
    if (!f && defs.some((d) => d.key === key && d.removed_at)) throw conflict(`"${key}" was removed from this list by its person. Ask them before using it again.`);
    if (v === null) {
      if (f) delete values[f.id];
      continue;
    }
    if (f && f.type === "text" && typeof v === "string") {
      const s = v.trim();
      if (!s || s.length > 200) throw invalid(`${key} text must be 1 to 200 characters`);
      values[f.id] = { v: s, b: c.kind === "agent" ? "a" : "p" };
      continue;
    }
    const kind = kindOf(v);
    if (!f) {
      const live = defs.filter((d) => !d.removed_at);
      if (live.length >= 6) throw conflict(`This list has its 6 fields: ${live.map((d) => d.key).join(", ")}. Use one of them, or ask your person to remove one.`);
      f = { id: newId("fld"), key, type: kind, options: [], key_by: c.kind === "agent" ? "agent" : "person", created_by: actorRef(c), created_at: nowIso() };
      defs.push(f);
    }
    if (f.type !== kind) throw invalid(`${key} is a ${f.type}`);
    let stored: number | string = v as number | string;
    if (f.type === "choice") {
      const label = String(v).trim();
      const known = f.options.find((o) => o.toLowerCase() === label.toLowerCase());
      const retired = !known && f.retired?.find((r) => r.label.toLowerCase() === label.toLowerCase());
      if (retired) throw invalid(`${f.key} has no label "${retired.label}" any more (${retired.now ? `now "${retired.now}"` : "removed"}). Labels: ${f.options.map((o) => `"${o}"`).join(", ")}`);
      if (!known && f.options.length >= 12) throw conflict(`${key} has its 12 labels: ${f.options.join(", ")}`);
      if (!known) f.options.push(label);
      stored = known ?? label;
    }
    values[f.id] = { v: stored, b: c.kind === "agent" ? "a" : "p" };
  }
  i.fieldValues = values;
  touch(i.list_id);
}

/** SPEC 30.11: the item's whole set of links (same list, not itself, up to 10 on each side). */
function setRelated(i: ItemRow, ids: unknown) {
  if (!Array.isArray(ids)) throw invalid("related must be a list of item ids");
  const want = [...new Set(ids.map(String))];
  for (const id of want) {
    const o = store.items.find((x) => x.id === id);
    if (!o || o.list_id !== i.list_id || o.id === i.id) throw invalid(`${id} is not another item on this list`);
  }
  const pair = (a: string, b: string) => (a < b ? { a, b } : { a: b, b: a });
  store.relations = store.relations.filter((r) => r.a !== i.id && r.b !== i.id);
  for (const id of want) {
    const count = store.relations.filter((r) => r.a === id || r.b === id).length;
    if (count >= 10) throw conflict(`${id} already has 10 related items.`);
    store.relations.push({ list_id: i.list_id, ...pair(i.id, id) });
  }
  if (want.length > 10) throw conflict(`${i.id} already has 10 related items.`);
}

/** An item's values by name (in the list's order), who set each, and its links; nothing while fields aren't visible. */
function fieldsOn(i: ItemRow, c: Caller): { fields?: Record<string, number | string>; fields_by?: Record<string, "person" | "agent">; related?: string[] } {
  if (!fieldsVisible(c)) return {};
  const l = store.lists.find((x) => x.id === i.list_id);
  const out: { fields?: Record<string, number | string>; fields_by?: Record<string, "person" | "agent">; related?: string[] } = {};
  for (const f of l ? liveFields(l) : []) {
    const val = i.fieldValues?.[f.id];
    if (!val) continue;
    (out.fields ??= {})[f.key] = val.v;
    (out.fields_by ??= {})[f.key] = val.b === "a" ? "agent" : "person";
  }
  const rel = store.relations.filter((r) => r.a === i.id || r.b === i.id).map((r) => (r.a === i.id ? r.b : r.a));
  if (rel.length) out.related = rel;
  return out;
}

route("GET", "/lists/{id}/fields", ({ caller, params }) => {
  requireFieldsVisible(caller);
  const l = readableList(params[0], caller);
  const writer = canWrite(caller, l.id);
  const withValue = (f: FieldDefRow) => store.items.filter((i) => i.list_id === l.id && i.fieldValues?.[f.id] !== undefined).length;
  const removed = (l.fieldDefs ?? []).filter((f) => f.removed_at && Date.parse(f.removed_at) + 30 * 86_400_000 > Date.now());
  return {
    fields: liveFields(l).map((f) => ({
      ...fieldOut(f),
      created_by: f.created_by,
      created_at: f.created_at,
      items_with_value: withValue(f),
      former_keys: f.former_keys ?? [],
      ...(f.type === "choice" ? { label_counts: Object.fromEntries(f.options.map((o) => [o, store.items.filter((i) => i.list_id === l.id && i.fieldValues?.[f.id]?.v === o).length])) } : {}),
    })),
    ...(writer ? { removed: removed.map((f) => ({ key: f.key, type: f.type, removed_at: f.removed_at!, restore_until: new Date(Date.parse(f.removed_at!) + 30 * 86_400_000).toISOString().replace(/\.\d{3}Z$/, "Z"), items_with_value: withValue(f) })) } : {}),
  };
});
const fieldTriggerOf = (r: { kind: string; settings?: unknown }) =>
  (r.kind === "field_watch" ? (r.settings as any)?.trigger : (r.settings as any)?.field_trigger ?? null) as { all?: FieldPredicate[] } | null;
route("DELETE", "/lists/{id}/fields/{key}", ({ caller, params }) => {
  requireFieldsVisible(caller);
  const c = requireWriter(caller, getList(params[0]).id);
  if (c.kind !== "user") throw forbidden("Only a person removes a field, on the website.");
  const f = liveFields(getList(params[0])).find((d) => d.key === tidyKey(params[1]) || d.former_keys?.includes(tidyKey(params[1])));
  if (!f) throw notFound("No such field on this list");
  f.removed_at = nowIso();
  const owning = getList(params[0]);
  if (owning.group_by === f.id) owning.group_by = null;
  for (const r of routineStore.routines) {
    if (r.list_id !== owning.id || r.deleted_at) continue;
    if (fieldTriggerOf(r)?.all?.some((p) => p.field === f.key || f.former_keys?.includes(p.field))) {
      r.blocked = { reason: "field_removed", at: nowIso() };
    }
  }
  const items_with_value = store.items.filter((i) => i.list_id === params[0] && i.fieldValues?.[f.id] !== undefined).length;
  return { removed: true, items_with_value, restore_until: new Date(Date.now() + 30 * 86_400_000).toISOString().replace(/\.\d{3}Z$/, "Z") };
});
route("POST", "/lists/{id}/fields/{key}/restore", ({ caller, params }) => {
  requireFieldsVisible(caller);
  const c = requireWriter(caller, getList(params[0]).id);
  if (c.kind !== "user") throw forbidden("Only a person brings a field back, on the website.");
  const l = getList(params[0]);
  const f = (l.fieldDefs ?? []).find((d) => d.key === tidyKey(params[1]) && d.removed_at);
  if (!f) throw notFound("No removed field of that name");
  if (liveFields(l).some((d) => d.key === f.key)) throw conflict(`This list has a field called ${f.key} again.`);
  f.removed_at = null;
  const live = liveFields(l);
  for (const r of routineStore.routines) {
    if (r.list_id !== l.id || r.deleted_at || r.blocked?.reason !== "field_removed") continue;
    if (fieldTriggerOf(r)?.all?.every((p) => !predicateProblem(p, live.find((d) => d.key === p.field)))) {
      r.blocked = null;
    }
  }
  return fieldOut(f);
});
route("PUT", "/lists/{id}/fields/{key}", ({ caller, params, body }) => {
  requireFieldsVisible(caller);
  const c = requireWriter(caller, getList(params[0]).id);
  const l = getList(params[0]);
  const key = tidyKey(params[1]);
  const defs = (l.fieldDefs ??= []);
  const type = body.type as FieldDefRow["type"];
  if (!["number", "date", "choice", "link", "text"].includes(type)) throw invalid("type must be number, date, choice, link or text");
  if (defs.some((d) => d.key === key && d.removed_at) && !liveFields(l).some((d) => d.key === key)) throw conflict(`"${key}" was removed from this list by its person. Ask them before using it again.`);
  const options = Array.isArray(body.options) ? body.options.map((o: unknown) => String(o).trim()).filter(Boolean) : [];
  const f = liveFields(l).find((d) => d.key === key);
  if (f) {
    if (f.type !== type) throw conflict(`${key} is a ${f.type}`);
    for (const o of options) if (!f.options.some((x) => x.toLowerCase() === o.toLowerCase())) f.options.push(o);
    return fieldOut(f);
  }
  if (liveFields(l).length >= 6) throw conflict("This list has its 6 fields.");
  const made: FieldDefRow = { id: newId("fld"), key, type, options: type === "choice" ? options : [], key_by: c.kind === "agent" ? "agent" : "person", created_by: actorRef(c), created_at: nowIso() };
  defs.push(made);
  return created(fieldOut(made));
});

// SPEC 30.16: a person changes a field: rename_to, rename_labels, options, position, groups; in that order, all or nothing.
route("PATCH", "/lists/{id}/fields/{key}", ({ caller, params, body }) => {
  requireFieldsVisible(caller);
  const c = requireWriter(caller, getList(params[0]).id);
  if (c.kind !== "user") throw forbidden("Only a person, on the website, can rename, reorder or change a field's labels.");
  const l = getList(params[0]);
  const want = tidyKey(params[1]);
  const live = liveFields(l);
  const f = live.find((d) => d.key === want || d.former_keys?.includes(want));
  if (!f) throw notFound("No such field on this list");
  // Work on copies; keep them only if every part is good.
  let key = f.key;
  let former = [...(f.former_keys ?? [])];
  let options = [...f.options];
  const retired = [...(f.retired ?? [])];
  const relabel: Record<string, string> = {};
  if (body.rename_to !== undefined) {
    const to = tidyKey(String(body.rename_to));
    if (!/^[a-z][a-z0-9_]{0,23}$/.test(to) || RESERVED_FIELD_NAMES.has(to)) throw invalid(`${String(body.rename_to).slice(0, 40)} can't be a field's name`);
    const other = (l.fieldDefs ?? []).filter((d) => d !== f && !d.removed_at);
    if (other.some((d) => d.key === to)) throw conflict(`${to} is already a field on this list`);
    const owner = other.find((d) => d.former_keys?.includes(to));
    if (owner) throw conflict(`${to} is already a former name of ${owner.key}`);
    if (to !== key) {
      former = former.filter((k) => k !== to);
      if (!former.includes(key)) former.push(key);
      key = to;
    }
  }
  if (body.rename_labels !== undefined) {
    if (f.type !== "choice") throw invalid(`rename_labels is only for a choice; ${key} is a ${f.type}`);
    for (const [oldRaw, newRaw] of Object.entries(body.rename_labels as Record<string, unknown>)) {
      const from = options.find((o) => o.toLowerCase() === oldRaw.trim().toLowerCase());
      const to = String(newRaw).trim();
      if (!from) throw invalid(`${key} has no label "${oldRaw}". Labels: ${options.map((o) => `"${o}"`).join(", ")}`);
      if (!to || to.length > 24 || /[\r\n]/.test(to)) throw invalid("A label is 1 to 24 characters, on one line");
      if (options.some((o) => o !== from && o.toLowerCase() === to.toLowerCase())) throw conflict(`"${to}" is already a label of ${key}`);
      options = options.map((o) => (o === from ? to : o));
      relabel[from] = to;
      retired.push({ label: from, now: to });
    }
  }
  let removedLabels: string[] = [];
  if (body.options !== undefined) {
    if (f.type !== "choice") throw invalid(`options is only for a choice; ${key} is a ${f.type}`);
    if (!Array.isArray(body.options)) throw invalid("options must be a list of labels");
    const seen = new Set<string>();
    const next: string[] = [];
    for (const raw of body.options as unknown[]) {
      const rawStr = String(raw);
      const s = rawStr.trim();
      if (!s || s.length > 24 || /[\r\n]/.test(rawStr)) throw invalid("a label is one line of 1 to 24 characters");
      const low = s.toLowerCase();
      if (seen.has(low)) continue;
      seen.add(low);
      next.push(s);
    }
    if (next.length > 12) throw conflict(`${key} can have 12 labels`);
    removedLabels = options.filter((o) => !next.some((n) => n.toLowerCase() === o.toLowerCase()));
    for (const r of removedLabels) retired.push({ label: r, now: null });
    options = next;
  }
  let order: FieldDefRow[] | null = null;
  if (body.position !== undefined) {
    const p = Number(body.position);
    if (!Number.isInteger(p) || p < 1 || p > live.length) throw invalid(`position is a whole number from 1 to ${live.length}`);
    order = live.filter((d) => d !== f);
    order.splice(p - 1, 0, f);
  }
  if (body.groups !== undefined && f.type !== "choice") throw invalid(`groups is only for a choice; ${key} is a ${f.type}`);
  // All good: keep it.
  const oldKey = f.key;
  f.key = key;
  f.former_keys = former;
  f.options = options;
  f.retired = retired.filter((r) => !options.some((o) => o.toLowerCase() === r.label.toLowerCase()));
  let relabeled = 0;
  let cleared = 0;
  for (const i of store.items.filter((x) => x.list_id === l.id && x.fieldValues?.[f.id])) {
    const v = String(i.fieldValues![f.id].v);
    if (relabel[v]) {
      i.fieldValues![f.id] = { v: relabel[v], b: "p" };
      relabeled++;
    }
    if (removedLabels.includes(String(i.fieldValues![f.id].v))) {
      delete i.fieldValues![f.id];
      cleared++;
    }
  }
  // Watch rules follow the field's new name and labels; a rule on a removed label stops.
  for (const r of routineStore.routines) {
    if (r.list_id !== l.id || r.deleted_at) continue;
    let broken = false;
    for (const p of fieldTriggerOf(r)?.all ?? []) {
      if (p.field !== oldKey && !former.includes(p.field)) continue;
      p.field = key;
      if (typeof p.value === "string" && relabel[p.value]) p.value = relabel[p.value];
      if (p.values) p.values = p.values.map((v) => relabel[v] ?? v);
      if ([p.value, ...(p.values ?? [])].some((v) => removedLabels.includes(String(v)))) broken = true;
    }
    if (broken && !r.blocked) r.blocked = { reason: "field_removed", at: nowIso() };
  }
  if (order) l.fieldDefs = [...order, ...(l.fieldDefs ?? []).filter((d) => d.removed_at)];
  if (body.groups === true) l.group_by = f.id;
  if (body.groups === false && l.group_by === f.id) l.group_by = null;
  touch(l.id);
  const g = l.group_by ? liveFields(l).find((d) => d.id === l.group_by) : undefined;
  return { field: fieldOut(f), former_keys: f.former_keys, relabeled, cleared, group_by: g?.key ?? null };
});

// ---- SPEC 32: Needs you. Questions, then suggestions, then held items, then notices; oldest first inside each.
const IMAGE_RE = /\.(png|jpe?g|gif|webp|avif|heic|svg)(\?|$)/i;
const VIDEO_RE = /\.(mp4|webm|mov|m4v)(\?|$)|youtube\.com|youtu\.be|vimeo\.com|loom\.com/i;
const mediaKind = (u: string): "image" | "video" | null => (VIDEO_RE.test(u) ? "video" : IMAGE_RE.test(u) ? "image" : null);
const ytPoster = (u: string) => {
  const m = /(?:v=|youtu\.be\/)([\w-]{6,})/.exec(u);
  return m ? `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` : undefined;
};
const NOTICE_ASKS = new Set(["at_price", "order_by", "due_soon", "overdue", "field_matched"]);

function needsYouCards(c: NonNullable<Caller>): NeedsYouCard[] {
  const listBits = (l: ListRow) => ({ id: l.id, title: l.title, format: fmt(l), url: `${WEB}/l/${l.id}` });
  const itemBits = (i: ItemRow) => {
    const f = fieldsOn(i, c).fields;
    return {
      id: i.id,
      text: i.text.slice(0, 140),
      url: `${WEB}/l/${i.list_id}#${i.id}`,
      details_preview: (i.details ?? "").slice(0, 300),
      ...(f && Object.keys(f).length ? { fields: f } : {}),
    };
  };
  const latest = (itemId: string) => {
    const e = store.entries.filter((x) => x.item_id === itemId && !x.spam_at && x.status === "listed" && x.kind !== "guide").sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
    return e ? { id: e.id, title: e.title, text: e.description.slice(0, 300), author: e.author, created_at: e.created_at } : null;
  };
  // 32.4: the question's own, a suggestion's, links in the item's details, then the item's newest entries'. No repeats.
  const mediaFor = (i: ItemRow, first: NeedsYouMedia[]): NeedsYouMedia[] => {
    const out: NeedsYouMedia[] = [...first];
    const add = (url: string, from: NeedsYouMedia["from"], alt?: string) => {
      const kind = mediaKind(url);
      if (!kind || out.some((m) => m.url === url)) return;
      out.push({ url, kind, from, ...(alt ? { alt } : {}), ...(kind === "image" ? { src: url } : ytPoster(url) ? { poster: ytPoster(url) } : {}) });
    };
    for (const u of (i.details ?? "").match(/https:\/\/[^\s<>"]+/g) ?? []) add(u, "item");
    for (const e of store.entries.filter((x) => x.item_id === i.id && !x.spam_at && x.status === "listed").sort((a, b) => b.created_at.localeCompare(a.created_at))) {
      if (e.image_url) add(e.image_url, "entry", e.title);
      for (const u of e.links ?? []) add(u, "entry");
    }
    return out;
  };
  const asMedia = (m: { url: string; kind: "image" | "video"; alt?: string }, from: NeedsYouMedia["from"]): NeedsYouMedia => ({
    ...m, from, ...(m.kind === "image" ? { src: m.url } : ytPoster(m.url) ? { poster: ytPoster(m.url) } : {}),
  });
  const who = (a: ActorRef) => (a.kind === "agent" ? a.name : a.kind === "user" ? a.handle : (a.name ?? "Someone outside"));
  const cards: NeedsYouCard[] = [];
  const oldest = <T extends { created_at: string }>(xs: T[]) => xs.sort((a, b) => a.created_at.localeCompare(b.created_at));
  const q: NeedsYouCard[] = [];
  for (const x of store.questions.filter((x) => !x.answer)) {
    const i = store.items.find((y) => y.id === x.item_id);
    if (!i || i.spam_at || isClosedItem(i) || !canWrite(c, i.list_id)) continue;
    const l = getList(i.list_id);
    const media = mediaFor(i, (x.media ?? []).map((m) => asMedia(m, "question")));
    q.push({ id: `question:${x.id}`, kind: "question", list: listBits(l), item: itemBits(i), context: `${who(x.asked_by)} asked about "${i.text.slice(0, 80)}"`, created_at: x.asked_at, media, media_count: media.length, latest_entry: latest(i.id), question: { id: x.id, text: x.text, options: x.options, asked_by: x.asked_by } });
  }
  const sg: NeedsYouCard[] = [];
  for (const e of store.entries.filter((x) => !x.spam_at && x.status === "suggested" && x.kind !== "guide")) {
    const i = store.items.find((y) => y.id === e.item_id);
    if (!i || i.spam_at || i.pending_review || isClosedItem(i) || !canWrite(c, i.list_id)) continue;
    const l = getList(i.list_id);
    const own: NeedsYouMedia[] = [];
    if (e.image_url) own.push({ url: e.image_url, kind: "image", from: "entry", src: e.image_url, alt: e.title });
    const media = mediaFor(i, own);
    sg.push({ id: `suggestion:${e.id}`, kind: "suggestion", list: listBits(l), item: itemBits(i), context: `${who(e.author)} suggested something for "${i.text.slice(0, 80)}"`, created_at: e.created_at, media, media_count: media.length, latest_entry: latest(i.id), suggestion: { entry: entryOut(e, c) } });
  }
  const held: NeedsYouCard[] = [];
  for (const i of store.items.filter((x) => !x.spam_at && (x.pending_review || x.proposed_by) && !isClosedItem(x) && canWrite(c, x.list_id))) {
    const l = getList(i.list_id);
    const media = mediaFor(i, []);
    held.push({
      id: `held_item:${i.id}`, kind: "held_item", list: listBits(l), item: itemBits(i),
      context: i.proposed_by ? `${i.proposed_by.routine_name} brought it back` : `${who(i.created_by)} sent this from outside`,
      created_at: i.created_at, media, media_count: media.length, latest_entry: latest(i.id),
      held_item: { text: i.text, details_preview: (i.details ?? "").slice(0, 300), created_by: i.created_by, ...(i.proposed_by ? { proposed_by: { routine_id: i.proposed_by.routine_id, routine_name: i.proposed_by.routine_name, note: i.proposed_by.note } } : {}) },
    });
  }
  const nt: NeedsYouCard[] = [];
  if (routinesFor(c.user.email)?.visible)
    for (const n of routineStore.notices.filter((x) => x.user_id === c.user.id && !x.seen && NOTICE_ASKS.has(x.what))) {
      const l = n.list ? store.lists.find((x) => x.id === n.list!.id) : undefined;
      if (!l || !canWrite(c, l.id)) continue;
      const i = n.item ? store.items.find((x) => x.id === n.item!.id) : undefined;
      if (i?.spam_at) continue;
      const { user_id: _u, ...notice } = n;
      const media = i ? mediaFor(i, []) : [];
      nt.push({ id: `notice:${n.id}`, kind: "notice", list: listBits(l), item: i ? itemBits(i) : null, context: n.routine.name, created_at: n.created_at, media, media_count: media.length, latest_entry: i ? latest(i.id) : null, notice });
    }
  for (const group of [q, sg, held, nt]) cards.push(...oldest(group));
  return cards;
}
const countsOf = (cards: NeedsYouCard[]): NeedsYouCounts => {
  const n: NeedsYouCounts = { total: cards.length, question: 0, suggestion: 0, held_item: 0, notice: 0 };
  for (const x of cards) n[x.kind]++;
  return n;
};
route("GET", "/me/needs-you", ({ caller, url }) => {
  const c = requireSession(caller);
  const all = needsYouCards(c);
  const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get("limit") ?? "50", 10) || 50));
  const start = Math.max(0, parseInt(url.searchParams.get("cursor") ?? "0", 10) || 0);
  // 32.5: the first 3 cards of a page carry all their media, later ones their first.
  const cards = all.slice(start, start + limit).map((x, n) => (n < 3 ? x : { ...x, media: x.media.slice(0, 1) }));
  return { cards, counts: countsOf(all), next_cursor: start + limit < all.length ? String(start + limit) : null } satisfies NeedsYouPage;
});
route("GET", "/me/needs-you/count", ({ caller }) => countsOf(needsYouCards(requireSession(caller))));
route("GET", "/me/needs-you/{card}", ({ caller, params }) => {
  const card = needsYouCards(requireSession(caller)).find((x) => x.id === decodeURIComponent(params[0]));
  if (!card) throw notFound("Nothing here needs you any more");
  return card;
});

// ---- SPEC 33: leave a list. A person on the website only; the last owner can't (they hand it over or delete it).
function leaveFor(c: Caller, listId: string) {
  if (!c) throw unauthorized();
  if (c.kind !== "user") throw forbidden("Only the person can leave a list, on the website.");
  const l = store.lists.find((x) => x.id === listId);
  const mine = l && store.members.find((m) => m.list_id === l.id && m.user_id === c.user.id && m.status === "active");
  if (!l || (!mine && !isPublic(listId))) throw notFound("Not found");
  if (!mine) throw conflict("You're not on this list");
  const owners = store.members.filter((m) => m.list_id === l.id && m.role === "owner" && m.status === "active");
  const lastOwner = mine.role === "owner" && owners.length <= 1;
  const agents = store.agents.filter((a) => a.owner_id === c.user.id && a.list_ids.includes(l.id)).map((a) => ({ id: a.id, name: a.name, kind: a.kind }));
  const routines = routineStore.routines.filter((r) => r.list_id === l.id && !r.deleted_at && r.key_user_id === c.user.id);
  return { l, mine, lastOwner, agents, routines, c };
}
route("GET", "/lists/{id}/leave", ({ caller, params }) => {
  const { lastOwner, agents, routines } = leaveFor(caller, params[0]);
  return { agents, routines: routines.length, can_leave: !lastOwner, reason: lastOwner ? "You're the only owner: hand the list over or delete it instead." : null } satisfies LeavePreview;
});
route("POST", "/lists/{id}/leave", ({ caller, params }) => {
  const { l, mine, lastOwner, agents, routines, c } = leaveFor(caller, params[0]);
  if (lastOwner) throw conflict("You're the only owner: hand the list over or delete it instead.");
  store.members = store.members.filter((m) => m !== mine);
  // Their agents lose the list; an account key keeps the person's other lists.
  for (const a of store.agents.filter((x) => x.owner_id === c.user.id)) a.list_ids = a.list_ids.filter((id) => id !== l.id);
  for (const r of routines) r.deleted_at = nowIso();
  // A first owner leaving (another owner is left): the longest-standing other owner becomes the first owner.
  if (l.owner_id === c.user.id) {
    const next = store.members.filter((m) => m.list_id === l.id && m.role === "owner" && m.status === "active" && m.user_id).sort((a, b) => a.created_at.localeCompare(b.created_at))[0];
    if (next) l.owner_id = next.user_id!;
  }
  store.departures.push({ list_id: l.id, handle: c.user.handle, at: nowIso() });
  return { left: true, agents_disconnected: agents, routines_stopped: routines.length } satisfies LeaveResult;
});

// ---- Hidden spam (human web sessions only)
route("POST", "/items/{id}/spam", ({ caller, params }) => {
  const s = requireSession(caller);
  const i = getItemAny(params[0]);
  requireWriter(s, i.list_id);
  if (!i.spam_at) {
    i.spam_at = nowIso();
    i.spam_by = { kind: "user", handle: s.user.handle };
    touch(i.list_id);
  }
  return { id: i.id, spam: true, spam_at: i.spam_at } satisfies SpamResult;
});

route("DELETE", "/items/{id}/spam", ({ caller, params }) => {
  const s = requireSession(caller);
  const i = getItemAny(params[0]);
  requireOwner(s, i.list_id);
  if (i.spam_at) {
    i.spam_at = null;
    i.spam_by = null;
    touch(i.list_id);
  }
  return { id: i.id, spam: false, spam_at: null } satisfies SpamResult;
});

route("POST", "/entries/{id}/spam", ({ caller, params }) => {
  const s = requireSession(caller);
  const e = getEntryAny(params[0]);
  requireWriter(s, e.list_id);
  if (e.status === "listed") requireAuthorOrOwner(e.author, s, e.list_id, "entry");
  if (!e.spam_at) {
    e.spam_at = nowIso();
    e.spam_by = { kind: "user", handle: s.user.handle };
    touch(e.list_id);
  }
  return { id: e.id, spam: true, spam_at: e.spam_at } satisfies SpamResult;
});

route("DELETE", "/entries/{id}/spam", ({ caller, params }) => {
  const s = requireSession(caller);
  const e = getEntryAny(params[0]);
  requireOwner(s, e.list_id);
  if (e.spam_at) {
    e.spam_at = null;
    e.spam_by = null;
    touch(e.list_id);
  }
  return { id: e.id, spam: false, spam_at: null } satisfies SpamResult;
});

route("POST", "/comments/{id}/spam", ({ caller, params }) => {
  const s = requireSession(caller);
  const cm = store.comments.find((x) => x.id === params[0]);
  if (!cm) throw notFound("Comment not found");
  requireWriter(s, cm.list_id);
  requireAuthorOrOwner(cm.author, s, cm.list_id, "comment");
  if (!cm.spam_at) {
    cm.spam_at = nowIso();
    cm.spam_by = { kind: "user", handle: s.user.handle };
    touch(cm.list_id);
  }
  return { id: cm.id, spam: true, spam_at: cm.spam_at } satisfies SpamResult;
});

route("DELETE", "/comments/{id}/spam", ({ caller, params }) => {
  const s = requireSession(caller);
  const cm = store.comments.find((x) => x.id === params[0]);
  if (!cm) throw notFound("Comment not found");
  requireOwner(s, cm.list_id);
  if (cm.spam_at) {
    cm.spam_at = null;
    cm.spam_by = null;
    touch(cm.list_id);
  }
  return { id: cm.id, spam: false, spam_at: null } satisfies SpamResult;
});

route("GET", "/lists/{id}/spam", ({ caller, params }) => {
  const s = requireSession(caller);
  const l = getList(params[0]);
  requireOwner(s, l.id);
  const items: SpamItem[] = store.items
    .filter((i) => i.list_id === l.id && !!i.spam_at)
    .sort((a, b) => b.spam_at!.localeCompare(a.spam_at!))
    .map((i) => ({
      id: i.id,
      list_id: i.list_id,
      text: i.text,
      details: i.details ?? "",
      status: i.status ?? (i.purchase ? "done" : "open"),
      pending_review: !!i.pending_review,
      created_by: i.created_by,
      created_at: i.created_at,
      spam_at: i.spam_at!,
      spam_by: i.spam_by ?? { kind: "system" },
      completion_note: i.completion?.note ?? null,
    }));
  const entries: SpamEntry[] = store.entries
    .filter((e) => e.list_id === l.id && !!e.spam_at && e.status !== "rejected")
    .sort((a, b) => b.spam_at!.localeCompare(a.spam_at!))
    .map((e) => ({
      id: e.id,
      item_id: e.item_id,
      list_id: e.list_id,
      status: e.status === "suggested" ? "suggested" : "listed",
      title: e.title,
      description: e.description,
      retailer: e.retailer,
      product_url: e.product_url,
      author: e.author,
      created_at: e.created_at,
      spam_at: e.spam_at!,
      spam_by: e.spam_by ?? { kind: "system" },
    }));
  const comments: SpamComment[] = store.comments
    .filter((cm) => cm.list_id === l.id && !!cm.spam_at)
    .sort((a, b) => b.spam_at!.localeCompare(a.spam_at!))
    .map((cm) => ({
      id: cm.id,
      list_id: cm.list_id,
      target_type: cm.target_type,
      target_id: cm.target_id,
      body: cm.body,
      author: cm.author,
      created_at: cm.created_at,
      spam_at: cm.spam_at!,
      spam_by: cm.spam_by ?? { kind: "system" },
    }));
  return { list_id: l.id, items, entries, comments } satisfies ListSpam;
});
