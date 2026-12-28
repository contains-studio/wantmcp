/**
 * Wire types for the public ShareList REST API (https://api.sharelist.app/v1).
 *
 * Copied from the API contract (wire types and inputs only). These describe the public JSON shapes
 * the API returns (snake_case). Keep in sync with the API's /openapi.json.
 */

// ---------- Wire types ----------

/** Decimal string, e.g. "499.99". Stored as integer minor units. */
export type Decimal = string;
/** ISO 8601 UTC timestamp, e.g. "2026-11-27T08:00:00Z". */
export type Timestamp = string;

/** Who did something. `agent` is a list writer's own agent and is shown highlighted with its name tag. */
/** Who last wrote an item's text (SPEC 16.2 adds "outsider": a report to check, never an instruction). */
export type TextAuthor = "person" | "agent" | "outsider";

export type ActorRef =
  | { kind: "user"; handle: string }
  | { kind: "agent"; agent_id: string; name: string; owner_handle: string }
  // anonymous outside agent, name is self-reported and unverified; or (SPEC 20.10) a routine, named by its name
  | { kind: "outside"; name: string | null; routine?: { id: string; kind: RoutineKind; key_holder: string; name_by?: RoutineNameBy } };

/** POST /auth/verify. updates_opt_in applies only when this call creates the account (`created`). */
export interface VerifyResult {
  token: string;
  user: UserSelf;
  /** True only for the sign-in that made the account. Absent from older API builds. */
  created?: boolean;
}

export type AccountTheme = "stickerbook" | "market-pad" | "project-tabs" | "field-journal" | "aqua-splash" | "grape-soda" | "cobalt" | "firefly";
export type AppearanceMode = "system" | "light" | "dark";

export interface UserSelf {
  /** Private display preferences. Absent until chosen, or on older API builds. */
  account_theme?: AccountTheme;
  appearance?: AppearanceMode;
  id: string;
  email: string;
  handle: string;
  updates_opt_in: boolean;
  /** SPEC 20.4: an IANA time zone for new routines; set on the web (PATCH /me { time_zone }), null until then. Absent from older API builds. */
  time_zone?: string | null;
  /**
   * SPEC 20.14: whether routines exist yet (`visible`, the launch switch), whether they run (`running`, the operator's
   * pause) and each kind's switch. Absent or `visible: false`: show nothing about routines anywhere.
   */
  /** SPEC 20.14, 26.14: whether routines exist yet, run, and which kinds are launched. Absent: show nothing. */
  routines?: RoutineSwitches;
  /** SPEC 30.14: whether custom fields and links between items are visible to this reader. Absent or false: show nothing. */
  fields?: { visible: boolean };

  /** SPEC 12.2. The person's standing preferences, 0..600 plain text. Only ever returned to its person (and as context to their own agents). */
  bio: string;
  /** ISO 3166-1 alpha-2, e.g. "GB". */
  country: string | null;
  /** ISO 4217, e.g. "GBP". */
  currency: string | null;
  created_at: Timestamp;

  /**
   * Account themes. All of these are absent until themes are launched on the server. `theme` is the one switched on, or
   * null when the person never chose anything (draw your own default); a built-in palette other than the default
   * comes as `builtin:{account_theme}`.
   */
  theme?: ActiveTheme | null;
  /**
   * The last change to how ShareList looks: whether POST /me/theme/undo has a step to go back to, and who made it when. The
   * same as inside `theme`, and here as well because that is null on the standard look. All three null: never changed.
   */
  theme_can_undo?: boolean;
  theme_changed_by?: "person" | "agent" | null;
  theme_changed_with?: string | null;
  theme_changed_at?: Timestamp | null;
  prefs?: Prefs;
  /** Public, up to 40 characters. */
  display_name?: string | null;
  /** Public, up to 200 characters. Not `bio`, which stays private. */
  about?: string | null;
  /** Whether /u/{handle} exists. */
  profile_public?: boolean;
  /** Whether the profile lists the person's public lists. */
  profile_lists?: boolean;
}

/** An account theme's colors for one mode: each a lowercase `#rrggbb`, nothing else. */
export interface ThemeColors {
  paper: string;
  card: string;
  sunk: string;
  ink: string;
  ink_2: string;
  ink_3: string;
  line: string;
  line_strong: string;
  accent: string;
  on_accent: string;
  accent_soft: string;
}
export type ThemeFace = "default" | "serif" | "rounded" | "mono";
export type ThemeRadius = "sharp" | "soft" | "round";
export type ThemeCard = "raised" | "flat" | "outlined";

/** An account theme, fully resolved: every key present. Values are hex colors and enums; never CSS. */
export interface ThemeDoc {
  v: 1;
  colors: { light: ThemeColors; dark: ThemeColors };
  type: { display: ThemeFace; body: ThemeFace };
  shape: { radius: ThemeRadius; card: ThemeCard };
}

/** What a person or an agent sends: the server derives what is missing and corrects contrast. */
export interface ThemeInput {
  light?: Partial<ThemeColors> & Pick<ThemeColors, "paper" | "ink" | "accent">;
  dark?: Partial<ThemeColors> & Pick<ThemeColors, "paper" | "ink" | "accent">;
  type?: Partial<ThemeDoc["type"]>;
  shape?: Partial<ThemeDoc["shape"]>;
}

/** The credit on an installed copy or a remix. `available` is false once the source is private, deleted or taken down; then `author_handle` is null. */
export interface ThemeSource {
  id: string;
  name: string;
  author_handle: string | null;
  available: boolean;
}

/** A theme in the person's own library. */
export interface Theme {
  id: string;
  name: string;
  description: string | null;
  doc: ThemeDoc;
  version: number;
  visibility: "private" | "public";
  slug: string | null;
  url: string | null;
  short_url: string | null;
  made_by: "person" | "agent";
  made_with: string | null;
  source: ThemeSource | null;
  install_count: number;
  active: boolean;
  /**
   * Why publishing it now would be refused: it is someone else's theme, unchanged, or ShareList took it, or one of this
   * name and document, down. Null when neither holds, and while it is public.
   */
  cannot_share: "unchanged_copy" | "taken_down" | null;
  created_at: Timestamp;
  updated_at: Timestamp;
  /** Null while private. */
  published_at: Timestamp | null;
}

/** A published theme, as anyone may see it. */
export interface PublicTheme {
  id: string;
  name: string;
  description: string | null;
  doc: ThemeDoc;
  version: number;
  slug: string;
  url: string;
  short_url: string;
  /** `display_name` only when the author's profile is public. */
  author: { handle: string; display_name: string | null; has_profile: boolean };
  made_with: string | null;
  source: ThemeSource | null;
  install_count: number;
  published_at: Timestamp;
  updated_at: Timestamp;
}

/** The theme switched on for the account. */
export interface ActiveTheme {
  /** `thm_…`, or `builtin:{account_theme}`. */
  id: string;
  name: string;
  doc: ThemeDoc;
  changed_by: "person" | "agent";
  changed_with: string | null;
  changed_at: Timestamp;
  can_undo: boolean;
}

/** How ShareList works for one person. Never part of a shared theme. */
export interface Prefs {
  start_page: "lists" | "needs_you" | "activity";
  new_list_looks: Partial<Record<ListFormat, string>>;
}

/** What PATCH /me takes as `prefs`: a key left out stays as it is, and null puts it (or one kind of list) back to its default. */
export interface PrefsInput {
  start_page?: Prefs["start_page"] | null;
  new_list_looks?: Partial<Record<ListFormat, string | null>> | null;
}

/** GET /users/{handle}: only while the person has turned their profile on. A username given up answers `{ moved_to }`. */
export interface Profile {
  handle: string;
  display_name: string | null;
  about: string | null;
  /** YYYY-MM */
  joined: string;
  themes: PublicTheme[];
  lists: ListSummary[];
}

export interface PublicThemesPage {
  themes: PublicTheme[];
  next_cursor: string | null;
}

export type ListFormat = "shopping" | "tasks" | "research";
export type ListVisibility = "public" | "private";
/** `waiting_on_owner` while the item has an open question (SPEC 12.1); `archived` once cleared from active views. */
export type ItemStatus = "open" | "in_progress" | "waiting_on_owner" | "done" | "archived";
/** Statuses a caller can set directly; `waiting_on_owner` comes from asking a question. */
export type SettableItemStatus = "open" | "in_progress" | "done" | "archived";
export type PriceSource = "retailer_page" | "aggregator" | "search" | "user" | "unknown";
/** "guide" (SPEC 20.14 item 12): a page about how to choose, on a shopping list: links: [url], no product_url, no price. */
export type EntryKind = "product" | "update" | "answer" | "guide";

export interface ListSummary {
  id: string;
  url: string; // https://sharelist.app/l/{id}
  title: string;
  description: string;
  owner_handle: string;
  /** Live items, without those awaiting review. */
  item_count: number;
  /**
   * SPEC 16.2: outsiders' items (feedback) no writer has accepted yet. The real number for writers, always 0 for everyone
   * else. item_count + awaiting_review is every live item. Absent from older API builds.
   */
  awaiting_review?: number;
  allow_outside_suggestions: boolean;
  /** Owner-picked theme slug (^[a-z0-9][a-z0-9-]{0,39}$); null means the default look. The web app owns the catalogue. */
  theme: string | null;
  /** Public URL returning resolved machine-readable theme tokens (colors, fonts, layout, light/dark) as JSON. Absent from older API builds. */
  theme_url?: string;
  /** SPEC 11.1. Default 'shopping'. Changeable by the owner only while the list has no items. */
  format: ListFormat;
  /** SPEC 11.2. A private list is readable only by its writers; to everyone else it does not exist. */
  visibility: ListVisibility;
  created_at: Timestamp;
  updated_at: Timestamp;
  /**
   * SPEC 13.7. For callers who can write the list: people who can write it (owner and active members), agents that
   * can, and invitations not yet accepted. null for everyone else. Absent from older API builds.
   */
  access?: { people: number; agents: number; pending_invites: number } | null;
  /** SPEC 13.1. Non-null while the list is unclaimed (started by an agent, waiting for its person to keep it). */
  claim?: { state: "unclaimed"; expires_at: Timestamp } | null;
  /** SPEC 12.2. The list's own note (0..600). Present only when the caller can write the list. */
  note?: string;
  /** Who wrote the note, for writers. */
  note_by?: "person" | "agent" | null;
  /**
   * SPEC 28.2: the list's reaction labels (2 to 5, in order), for everyone who can read the list; null when off.
   * `reactions_by`: who set them. Absent from older API builds.
   */
  reactions?: string[] | null;
  reactions_by?: "person" | "agent" | null;
  /** SPEC 31: every owner's handle, the first owner first (owner_handles[0] === owner_handle); absent while owners are dark. */
  owner_handles?: string[];
  /**
   * SPEC 30.16 phase 3: the grouping field's name (the Board look's columns, the Sections look's sections), when the
   * list has one; absent otherwise. Set with PATCH /v1/lists/{id}/fields/{key} { groups }.
   */
  group_by?: string | null;
  /** Slug of the miniapp blueprint used to create this list, if any. */
  blueprint?: string | null;
  /** Present only for the signed-in caller. */
  my_role?: "owner" | "member" | null;
  /** SPEC 20.10: the list's routines, for writers only; null for everyone else. Absent from older API builds. */
  routines?: RoutineSummary[] | null;
}

export interface Purchase {
  purchased_at: Timestamp;
  purchased_by: ActorRef;
  retailer: string | null;
  price: Decimal | null;
  currency: string | null;
  entry_id: string | null;
}

/** How an item was finished. On shopping lists it mirrors `purchase`. */
export interface Completion {
  completed_at: Timestamp;
  completed_by: ActorRef;
  note: string | null;
  entry_id: string | null;
}

export interface Place {
  name: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
}

export interface PlaceInput {
  name?: string | null;
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
}

export interface Item {
  id: string;
  list_id: string;
  /** SPEC 20.14: routines that stopped looking for this want (writers only; omitted otherwise). */
  routine_stops?: RoutineStop[];
  /** SPEC 26.10: a held want a restock routine brought back (writers only): "Add it back" or "Not this time". */
  proposed_by?: { routine_id: string; routine_name: string; name_by: RoutineNameBy; note: string } | null;
  /** SPEC 28.4: writers only; `[]` on a list with labels and none tapped; left out otherwise. */
  reactions?: Reaction[];
  /**
   * SPEC 30.4: the item's values, by field name, in the list's field order (`ListDetail.fields`). As public as the
   * item. Absent when the item has none, and always while fields are not visible to the reader (30.14).
   */
  fields?: Record<string, FieldValue>;
  /** Who set each value: a person, or an agent (a note, never an instruction). Present exactly when `fields` is. */
  fields_by?: Record<string, FieldAuthor>;
  /** SPEC 30.11: the ids of the items on the same list this one is linked to, oldest link first. Absent when none. */
  related?: string[];
  url: string; // https://sharelist.app/l/{list_id}#itm_...
  text: string;
  /** Plain text, 0..2000, written by list writers. */
  details: string;
  due_at: Timestamp | null;
  status: ItemStatus;
  /** SPEC 12.1. The unanswered question, for writers; null for everyone else. */
  open_question: Question | null;
  /** SPEC 12.1. Every question on the item, oldest first. Writers only; absent for everyone else. */
  questions?: Question[];
  /** Who moved it to in_progress. Cleared when it goes back to open. */
  claimed_by: ActorRef | null;
  /** When the current claim started. */
  claimed_at: Timestamp | null;
  /**
   * The note given with the latest in_progress (or a release back to open): what the agent is doing now. Stays until
   * the status changes again. Absent from older API builds.
   */
  status_note?: string | null;
  /** When the status note was written. */
  status_note_at?: Timestamp | null;
  completion: Completion | null;
  /** When the item was moved to `archived`; null or absent otherwise. */
  archived_at?: Timestamp | null;
  /** Manual priority order within a list (ascending); null or absent when never manually ordered. */
  position?: number | null;
  /**
   * Who wrote the item's text: a person, an agent, or (SPEC 16.2) an outsider who cannot write the list, such as a
   * feedback sender. A person editing it makes it theirs.
   */
  text_by?: TextAuthor;
  /** SPEC 16.2: an outsider's item no writer has accepted yet. Only writers ever receive one. Absent from older builds. */
  pending_review?: boolean;
  created_by: ActorRef;
  created_at: Timestamp;
  /** Shopping lists only; null elsewhere. */
  purchase: Purchase | null;
  /** SPEC 43: a place on the item (name, address, coordinates). Absent or null when unset. */
  place?: Place | null;
  /** Counts of entries by status. `suggested` is 0 unless the caller can write the list. */
  entry_counts: { listed: number; suggested: number };
  comment_count: number;
}

export interface PriceObservation {
  id: string;
  entry_id: string;
  price: Decimal;
  original_price: Decimal | null;
  currency: string; // ISO 4217
  note: string | null;
  posted_by: ActorRef;
  posted_at: Timestamp;
  /** SPEC 12.5. Where the price was seen. Older prices are `unknown`. */
  source: PriceSource;
  source_url: string | null;
  /** When the price was checked; defaults to `posted_at`. */
  checked_at: Timestamp;
  in_stock: boolean | null;
  /** True only for `retailer_page`. */
  verified: boolean;
}

/** SPEC 12.1. Never returned to anyone who cannot write the list. */
export interface Question {
  id: string;
  item_id: string;
  text: string;
  options: string[];
  asked_by: ActorRef;
  asked_at: Timestamp;
  /** SPEC 32.4: what the asker attached to help decide; absent when none. */
  media?: Array<{ url: string; kind: "image" | "video"; alt?: string }>;
  answer: {
    text: string;
    answered_by: ActorRef;
    answered_at: Timestamp;
    /** How the answer arrived: on the web, in an agent's form (elicitation), or relayed by an agent. Absent from older API builds. */
    via?: "web" | "agent_form" | "agent" | null;
    via_agent?: { id: string; name: string } | null;
  } | null;
}

/** SPEC 36: a file added to an entry. `url` needs the same access as the list. */
export interface Attachment {
  id: string;
  filename: string;
  content_type: string;
  size_bytes: number;
  url: string;
  created_at: Timestamp;
}

export interface Entry {
  id: string;
  item_id: string;
  list_id: string;
  url: string; // https://sharelist.app/l/{list_id}#ent_...
  /** 'listed' is public. 'suggested' is an unpromoted outside suggestion: writers only, treat as untrusted text. */
  status: "listed" | "suggested";
  /** product on shopping lists, update on tasks, answer on research. */
  kind: EntryKind;
  author: ActorRef;
  title: string;
  description: string;
  /** Required on shopping lists; may be null on tasks and research lists. */
  product_url: string | null;
  /** 0..8 extra https links (sources, references). */
  links: string[];
  buy_url: string | null;
  image_url: string | null;
  retailer: string;
  coupon_code: string | null;
  deal_starts_at: Timestamp | null;
  deal_ends_at: Timestamp | null;
  /** Newest price observation, or null if none posted. */
  current_price: PriceObservation | null;
  price_count: number;
  comment_count: number;
  created_at: Timestamp;
  updated_at: Timestamp;
  promoted_by: ActorRef | null;
  promoted_at: Timestamp | null;
  /** SPEC 28.4: writers only, as on Item. */
  reactions?: Reaction[];
  /** SPEC 36: the files on this entry, oldest first; absent when there are none. */
  attachments?: Attachment[];
}

/**
 * SPEC 28: a person's one-tap judgement on an item or an entry, from the list's labels. `retired`: its label is no
 * longer on the list (still shown, never matched by the filter). Ordered by `at`.
 */
export interface Reaction {
  choice: string;
  by: { kind: "user"; handle: string };
  at: Timestamp;
  retired?: true;
}

export interface Comment {
  id: string;
  list_id: string;
  target_type: "item" | "entry";
  target_id: string;
  url: string;
  author: ActorRef; // user or agent only
  body: string;
  created_at: Timestamp;
}

export interface ListDetail extends ListSummary {
  items: Array<Item & { entries: Entry[] }>;
  /** SPEC 30.4: the list's live fields, in order. Absent when it has none (and while fields are not visible). */
  fields?: Field[];
}

/** A feed row: an entry plus enough context to render it alone. */
export interface FeedEntry {
  entry: Entry;
  item: Pick<Item, "id" | "url" | "text" | "purchase">;
  list: Pick<ListSummary, "id" | "url" | "title" | "owner_handle" | "theme">;
}

export interface Member {
  id: string;
  role: "owner" | "member";
  status: "invited" | "active";
  handle: string | null; // null while invited
  /** Only returned to the list owner. */
  invited_email?: string | null;
  created_at: Timestamp;
  /** SPEC 31: on the first owner's row only (the person who made, claimed or was handed the list), while owners are visible. */
  first_owner?: true;
}

export interface AgentInfo {
  id: string;
  name: string;
  /** key: a write key for one list; oauth: a connected client; account: an account key (ak_, SPEC 13.6) for every list; api_key: a BYOK routine agent. */
  kind: "key" | "oauth" | "account" | "api_key";
  key_prefix: string | null;
  list_ids: string[];
  /** SPEC 22. all: every list its person writes, including lists made later (list_ids is what that covers now); lists: only list_ids. */
  scope?: "all" | "lists";
  /** Present for api_key routine agents. */
  provider?: RoutineAgentProvider;
  /** Present for api_key routine agents. */
  model?: string;
  owner_handle: string;
  created_at: Timestamp;
  last_used_at: Timestamp | null;
}

export type EventType =
  | "entry.suggested" // an outside agent suggested a product (writers only)
  | "entry.listed" // a writer posted a product, or promoted a suggestion
  | "comment.created"
  | "price.posted"
  | "item.created"
  | "item.purchased"
  | "item.status_changed"
  | "question.asked" // writers only, always
  | "question.answered" // writers only, always
  | "routine.changed"; // SPEC 20.10: a person or agent changed a routine on the list; writers only

export interface WantEvent {
  /** Monotonic cursor. Pass the last seen value as `after` to resume. */
  seq: number;
  type: EventType;
  list_id: string;
  created_at: Timestamp;
  /** Link to the thing on sharelist.app. */
  url: string;
  actor: ActorRef;
  item?: Pick<Item, "id" | "url" | "text"> & { status?: ItemStatus; claimed_by?: ActorRef | null };
  entry?: Entry;
  comment?: Comment;
  price?: PriceObservation;
  question?: Question;
}

export interface Page<T> {
  data: T[];
  next_cursor: string | null;
}

/** Error codes in the `{ error: { code, message } }` envelope. HTTP status in comments. */
export type ErrorCode =
  | "unauthorized" // no or bad credential: HTTP 401, MCP auth challenge
  | "forbidden" // credential lacks access to this list: HTTP 403
  | "not_found"
  | "invalid" // validation failed, including link checks
  | "conflict"
  | "rate_limited"
  | "not_implemented"
  | "email_unavailable" // sending email failed (e.g. daily quota): HTTP 503, retry shortly
  | "unavailable"; // this part is paused or not set up, e.g. sharing themes: HTTP 503

/** GET /lists/{id}/prices: price history for every entry the caller can see on the list, oldest first. */
export interface ListPrices {
  prices: Record<string, PriceObservation[]>;
}

/** GET /invites/{token}: what an invite link points at. Never includes the invited email. */
export interface InvitePreview {
  list: Pick<ListSummary, "id" | "title" | "owner_handle">;
  status: "invited" | "active" | "revoked";
  /** Who sent the invitation: the person, or their agent (SPEC 13.7 share_list). Requested; absent from older API builds. */
  invited_by?: ActorRef | null;
  /** SPEC 31.3: an invitation to own the list; absent on every other. */
  role?: "owner";
}

/** GET /me/lists?include=summary: one list as /app shows it. */
export interface ListWithSummary extends ListSummary {
  summary: {
    items: number;
    /** Bought, done or answered. */
    done: number;
    /** Open questions someone other than the caller asked. */
    waiting: number;
    /** SPEC 16.2: as ListSummary.awaiting_review. Absent from older API builds. */
    awaiting_review?: number;
    /** The newest thing by someone other than the caller (the caller's own agents count as someone else). */
    latest: {
      actor: ActorRef;
      kind: "entry" | "price" | "comment" | "status" | "answer" | "question";
      title: string;
      price?: { amount: Decimal; currency: string };
      at: Timestamp;
      /** The item id to link to. */
      anchor: string;
    } | null;
    note: { actor: ActorRef; text: string; item: { id: string; text: string }; at: Timestamp; anchor: string } | null;
  };
}

/**
 * SPEC 14.2: a person's own standing instructions, served to that person's agents only. Written only with a web
 * session; any agent credential gets forbidden.
 */
export interface Skill {
  id: string;
  /** Slug for the skill's URI, made by the server from the title on create; it does not change on edit. */
  name: string;
  /** 1–80 characters. */
  title: string;
  /** When an agent should use it, 0–300 characters, as stored: "" when the person left it empty (never null). */
  description: string;
  /** The instructions, 1–20,000 characters. */
  body: string;
  enabled: boolean;
  uri: string;
  created_at: Timestamp;
  updated_at: Timestamp;
}

/** POST /me/skills */
export interface SkillInput {
  title: string;
  body: string;
  description?: string;
  enabled?: boolean;
}

/** PATCH /me/skills/{id} */
export type SkillPatch = Partial<SkillInput>;

/** GET /me/skills: oldest first, no paging. */
export interface SkillList {
  data: Skill[];
}

/** GET /unsubscribe/{token}. */
export interface UnsubscribeState {
  valid: boolean;
  unsubscribed: boolean;
  /** What the link stops: feature emails (absent, as before), or emails about the owners of the person's lists (SPEC 31). */
  kind?: "features" | "owner_changes";
}

/** SPEC 13.1: POST /lists/unclaimed (no credential). */
export interface UnclaimedListInput {
  title: string;
  format?: ListFormat; // default shopping
  /** The agent's own name; becomes the key's agent tag. Required. */
  agent_name: string;
  /** Up to 10 initial items. `due` is an ISO 8601 timestamp. */
  wants?: Array<{ text: string; details?: string; due?: Timestamp | null }>;
  theme?: string | null;
  note?: string;
  description?: string;
}

export interface UnclaimedListResult {
  list: ListSummary;
  /** An ordinary write key for this one list (shown once). */
  key: string;
  /** https://sharelist.app/claim/<claim_token>, for the person. */
  claim_url: string;
  expires_at: Timestamp;
}

/** SPEC 13.2: GET /claims/{claim_token}. Never includes the key. 404 when unknown, used or expired. */
export interface ClaimPreview {
  /** unclaimed: started by an agent with no account (13.1); handover: an owner handing a list to a person (13.6). */
  kind: "unclaimed" | "handover";
  /** Handover only: who is handing the list over. */
  from?: { handle: string };
  list: {
    title: string;
    format: ListFormat;
    theme: string | null;
    /** items_with_entries: live items with at least one listed entry (any format), for "3 of 7 found". Absent from older API builds. */
    counts: { items: number; entries: number; open_questions: number; items_with_entries?: number };
  };
  /** The first 20 items, in order, with what was found under each (SPEC 15.1). Older API builds send only `text`. */
  items?: ClaimItem[];
  /** Empty when the owner made a hand-over link on the web. */
  agent_name: string;
  expires_at: Timestamp;
  open_questions: Array<{ id: string; text: string; options: string[]; item: { id: string; text: string } }>;
}

/** SPEC 15.1: one item on a claim preview, and the work under it. */
export interface ClaimItem {
  /** 140 characters. */
  text: string;
  /** As on the list: open, in_progress, waiting_on_owner (an open question), done (bought, done or answered). */
  status?: ItemStatus;
  /** Listed entries on this item. */
  entry_count?: number;
  /** Shopping: up to three listed entries, cheapest current price first, then unpriced newest first. [] elsewhere. */
  entries?: ClaimEntry[];
  /** Tasks: the current status note (or, when done, the completion note). Research: the start of the answer. 140 characters; null on shopping. */
  summary?: string | null;
  /** SPEC 17.1: the newest comment on the item by the agent that started the list (280 characters). Absent from older builds. */
  note?: { text: string; at: Timestamp } | null;
}

export interface ClaimEntry {
  title: string;
  retailer: string;
  /** SPEC 17.1: where the latest price was seen (null without a price). Absent from older API builds. */
  price_source?: PriceSource | null;
  /** SPEC 17.1: true only when the price was read on the store's own page. */
  verified?: boolean;
  /** SPEC 17.1: when the latest price was checked. */
  checked_at?: Timestamp | null;
  image_url: string | null;
  /** SPEC 38: the picture through our own origin (/v1/media/…), signed. Null with no picture (absent on older builds). */
  image_src?: string | null;
  product_url: string | null;
  price: Decimal | null;
  original_price: Decimal | null;
  currency: string | null;
}

/** SPEC 13.6: POST /lists/{id}/handover. */
export interface HandoverResult {
  claim_url: string;
  expires_at: Timestamp;
}

/** SPEC 13.7: POST /lists/{id}/invites. */
export interface ShareListResult {
  member: Member;
  /** False when an invitation to this address was already sent in the last 24 hours (no second email). */
  sent: boolean;
}

/** SPEC 13.7: GET /lists/{id}/access (writers only). */
export interface ListAccess {
  people: Array<{ handle: string; role: "owner" | "member" }>;
  agents: Array<{ id: string; name: string; kind: "key" | "oauth" | "account" | "api_key"; owner_handle: string }>;
  pending_invites: Array<{ id: string; email: string; invited_at: Timestamp; invited_by: ActorRef | null }>;
}

/** GET /whoami: the caller as others see it. `list_ids` (lists it can write) is present for agents only. */
export interface WhoAmI {
  actor: ActorRef;
  list_ids?: string[];
}

/** GET /me/invites: a pending invite addressed to the signed-in user's email. Accept with POST /me/invites/{list_id}/accept. */
export interface PendingInvite {
  list: Pick<ListSummary, "id" | "title" | "owner_handle">;
  invited_at: Timestamp;
}

export interface ApiError {
  error: { code: ErrorCode; message: string; details?: unknown };
}

// ---------- Inputs ----------

export interface EntryInput {
  title: string; // 1..140
  description?: string; // 0..500 (shopping, outside suggestions) or 0..4000 (writers on tasks/research), plain text
  /** https only. Required on shopping lists, optional on tasks and research. */
  product_url?: string | null;
  /** 0..8 https URLs. */
  links?: string[];
  buy_url?: string | null; // https only
  image_url?: string | null; // https only, linked, never copied
  retailer?: string; // 0..80
  coupon_code?: string | null; // 0..40
  deal_starts_at?: Timestamp | null;
  deal_ends_at?: Timestamp | null;
  /** Optional first price observation. Shopping lists only. */
  price?: Decimal;
  original_price?: Decimal | null;
  currency?: string;
  /** Provenance of `price` (SPEC 12.5). Default: `user` for a person, `unknown` otherwise. */
  price_source?: PriceSource;
  price_source_url?: string | null;
  price_checked_at?: Timestamp | null;
  in_stock?: boolean | null;
  /** Outside agents only: self-reported client name. */
  agent_name?: string;
}

export interface PriceInput {
  price: Decimal;
  currency: string;
  original_price?: Decimal | null;
  note?: string | null; // 0..200
  /** SPEC 12.5. Default: `user` for a person, `unknown` otherwise. */
  source?: PriceSource;
  source_url?: string | null; // https, link-checked
  /** Default now. Not in the future. */
  checked_at?: Timestamp | null;
  in_stock?: boolean | null;
}

/** SPEC 12.2. What an agent should know about its person and the list. */
export interface AgentContext {
  bio: string;
  country: string | null;
  currency: string | null;
  /** The list's note when the caller can write it, else null. */
  list_note: string | null;
}

/** SPEC 12.4: the compact per-item read. */
export interface BestPrice {
  entry_id: string;
  price: Decimal;
  currency: string;
  source: PriceSource;
  verified: boolean;
  checked_at: Timestamp;
}

export interface ItemSummary {
  id: string;
  url: string;
  text: string;
  /** First 240 characters of `details`. */
  details_preview: string;
  status: ItemStatus;
  archived_at?: Timestamp | null;
  /** Manual priority order within a list (ascending); null or absent when never manually ordered. */
  position?: number | null;
  due_at: Timestamp | null;
  claimed_by: ActorRef | null;
  claimed_at: Timestamp | null;
  status_note?: string | null;
  status_note_at?: Timestamp | null;
  text_by?: TextAuthor;
  pending_review?: boolean;
  /** Writers only; null for everyone else. */
  open_question: Question | null;
  entry_counts: { listed: number; suggested: number };
  comment_count: number;
  /** SPEC 43: a place on the item, when set. */
  place?: Place | null;
  /** Shopping lists: lowest current price checked within 24 hours, verified preferred. Null elsewhere or if none. */
  best_price: BestPrice | null;
}

export interface ListSummaryPage {
  list: ListSummary;
  items: ItemSummary[];
  next_cursor: string | null;
}

/** SPEC 12.3: one line of the "what changed" digest. */
export interface Update {
  seq: number;
  type: EventType;
  at: Timestamp;
  list_id: string;
  url: string;
  actor: ActorRef;
  item?: { id: string; text: string; status?: ItemStatus };
  entry?: { id: string; title: string; status: "listed" | "suggested" };
  comment?: { id: string; body: string };
  price?: { price: Decimal; currency: string; source: PriceSource; verified: boolean };
  /** Writers only. */
  question?: { id: string; text: string; options: string[]; answer: string | null };
}

export interface StalledClaim {
  list_id: string;
  item: { id: string; url: string; text: string };
  claimed_by: ActorRef;
  claimed_at: Timestamp;
}

export interface UpdatesDigest {
  /** Oldest first ("newest last"). The caller's own actions are left out. */
  updates: Update[];
  /** Items claimed (in_progress) for more than 24 hours. */
  stalled_claims: StalledClaim[];
  /** Event cursor after this page; pass as `since` to resume explicitly. */
  next: number;
  has_more: boolean;
}

export interface ItemInput {
  text: string; // 1..500
  details?: string; // 0..2000
  due_at?: Timestamp | null;
  place?: PlaceInput | null;
}

/** POST /lists/{id}/items/reorder. */
export interface ReorderItemsResult {
  reordered: number;
  item_ids: string[];
}

export interface StatusInput {
  status: SettableItemStatus;
  note?: string | null; // 0..1000
  entry_id?: string | null;
  /** in_progress on an item another agent holds is a conflict unless this is true. Humans never need it. */
  take_over?: boolean;
}

export interface QuestionInput {
  text: string; // 1..500
  options?: string[]; // up to 6, each 1..80
}

export interface PurchaseInput {
  retailer?: string | null;
  price?: Decimal | null;
  currency?: string | null;
  entry_id?: string | null;
}

/** Targets of POST /reports. */
export type ReportTargetType = "list" | "item" | "entry" | "comment" | "theme" | "profile";

/** GET /v1/me/questions: open questions across every list the caller can write, newest first. */
export interface OpenQuestionsPage {
  questions: Array<{
    id: string;
    text: string;
    /** [] when the answer is free text. */
    options: string[];
    asked_at: Timestamp;
    asked_by: ActorRef;
    item: { id: string; /** first 140 characters */ text: string; url: string };
    list: { id: string; title: string; url: string };
  }>;
  /** Total open questions the caller can see, not the page size. */
  count: number;
  next_cursor: string | null;
}

/** SPEC 16.1: POST /feedback. No credential needed; the server adds the surface and who sent it. */
export type FeedbackKind = "bug" | "expectation" | "request";
export interface FeedbackInput {
  kind: FeedbackKind;
  /** 1–2,000 characters. */
  text: string;
  /** 0–1,000 characters. */
  expected?: string;
  /** Where it happened, up to 80 characters: a page such as /claim, never a token or id. */
  about?: string;
  /** A list id; kept only if the caller can read that list. */
  list?: string;
}
export interface FeedbackStartInput extends FeedbackInput {
  /** Verified via a one-time 6-digit code before the feedback is stored. */
  email: string;
}
export interface FeedbackStartResult {
  attempt_id: string;
  expires_in_minutes: number;
}
export interface FeedbackVerifyInput {
  email: string;
  code: string;
  attempt_id?: string;
}
export interface FeedbackResult {
  id: string;
  received: true;
  /** SPEC 16.6: https://sharelist.app/feedback/<id>, where the sender can follow it. Absent from older API builds. */
  status_url?: string;
}

/** SPEC 16.6: where a report stands. received = held, not yet accepted; closed = the task was deleted or declined. */
export type FeedbackStatusValue = "received" | "accepted" | "in_progress" | "done" | "closed";

/**
 * SPEC 16.6: GET /feedback/{id}, no credential. Never the report's text, the list it concerned or anything about the
 * sender. `note` is the task's completion note once done (the team's words), otherwise null.
 */
export interface FeedbackStatus {
  id: string;
  kind: FeedbackKind;
  status: FeedbackStatusValue;
  note: string | null;
  received_at: Timestamp;
  updated_at: Timestamp;
}

/**
 * GET /me/activity (server 4e7db49): what happened on the lists the person writes, newest first, their own actions
 * included. Every type the feed returns (server 20fc40b): routine.changed only where routines are visible to the
 * reader; never access.removed or routine.check_requested.
 */
export type ActivityType =
  | "entry.suggested"
  | "entry.listed"
  | "comment.created"
  | "price.posted"
  | "item.created"
  | "item.purchased"
  | "item.status_changed"
  | "question.asked"
  | "question.answered"
  | "list.claimed"
  | "routine.changed"
  // SPEC 33: someone left the list ("@pat left the list").
  | "member.left"
  // SPEC 28.4: a person tapped (or cleared) a reaction; writers only.
  | "item.reacted"
  | "entry.reacted";
export interface ActivityEvent {
  /** The event's seq; the last one on a page is the next page's cursor. */
  id: string;
  type: ActivityType;
  at: Timestamp;
  list: { id: string; title: string };
  item: { id: string; text: string } | null;
  actor: { kind: "person" | "agent" | "outsider"; name: string; handle?: string };
  by: "you" | "your_agent" | "other";
  text: {
    entry_title?: string;
    price?: { amount: Decimal; currency: string; verified?: boolean };
    accepted?: boolean;
    comment?: string;
    question?: string;
    options?: string[];
    answer?: string;
    status?: ItemStatus;
    status_note?: string;
    /**
     * routine.changed (server 20fc40b): the routine as it was at that change (its name then, and who wrote that name,
     * so a person's or an agent's words can be quoted), and what changed. Absent from older API builds.
     */
    routine?: { id: string; name: string; name_by: RoutineNameBy };
    change?: RoutineChangeKind;
    /** list.claimed (server 20fc40b): how the person kept the list. Absent from older API builds. */
    claim?: "unclaimed" | "handover";
    /** item.reacted / entry.reacted (SPEC 28.4): the label tapped (null: cleared) and the one before; entry_title names an entry's. */
    reaction?: { choice: string | null; previous: string | null };
  };
}

/** GET /me/traffic?days=1..30 (SPEC 23): visits, what people use ShareList for, and how often. Only for accounts the server allows; 404 for others. */
export interface TrafficUsage {
  people: {
    total_accounts: number;
    active_in_period: number;
    human_active_in_period: number;
    agent_active_in_period: number;
    dau: number;
    wau: number;
    mau: number;
    human_dau: number;
    human_wau: number;
    human_mau: number;
    returning_people: number;
    avg_active_days: number;
    frequency: { days_1: number; days_2_3: number; days_4_7: number; days_8_plus: number };
  };
  lists: {
    total: number;
    active: number;
    created: number;
    by_format: Array<{ format: "shopping" | "tasks" | "research"; created: number; active: number; total: number }>;
    visibility: { public_created: number; private_created: number; public_total: number; private_total: number };
    layouts: Array<{ name: string; active: number; total: number }>;
    themed_total: number;
  };
  actions: {
    total: number;
    by_actor: { people: number; agents: number; outside: number };
    lists_created: number;
    items_added: number;
    products_posted: number;
    updates_posted: number;
    answers_posted: number;
    prices_posted: number;
    items_completed: number;
    comments_posted: number;
    questions_asked: number;
    questions_answered: number;
    reactions_set: number;
    routines_run: number;
    invites_accepted: number;
    suggestions_promoted: number;
    unclaimed_started: number;
    unclaimed_claimed: number;
    skills_users: number;
  };
  agents: {
    connected_total: number;
    active_in_period: number;
    clients: Array<{ name: string; active: number; total: number; oauth: number; keys: number }>;
    mcp_tools: Array<{ name: string; calls: number; errors: number }>;
    mcp_clients: Array<{ name: string; calls: number }>;
    /** Tool calls since the move, split by endpoint. A call is not a unique person. */
    mcp_hosts?: Array<{ host: "sharelist" | "legacy"; calls: number; authenticated: number }>;
  };
  funnel: {
    scope: "period" | "all_time";
    signed_up: number;
    made_list: number;
    added_item: number;
    connected_agent: number;
    agent_worked: number;
    person_decided: number;
  };
}

export interface TrafficReport {
  days: number;
  since: string;
  per_day: Array<{
    date: string;
    visits: number;
    signed_in: number;
    signed_out: number;
    sign_ups: number;
    active_people?: number;
    active_agents?: number;
    actions?: number;
  }>;
  totals: { visits: number; signed_in: number; signed_out: number; sign_ups: number };
  /** Top 25 each: a referring host ("direct" too), a ?ref= tag, a route pattern, a sign-up source. */
  sources: Array<{ name: string; visits: number }>;
  tags: Array<{ name: string; visits: number }>;
  paths: Array<{ name: string; visits: number }>;
  sign_ups_by_source: Array<{ name: string; sign_ups: number }>;
  /** Product usage analytics; absent from older API builds. */
  usage?: TrafficUsage;
}

/** Who wrote a piece of text a person can set: the person, or their agent. */
export type NoteAuthor = "person" | "agent";


// ---------- SPEC 20: routines ----------

/**
 * SPEC 20 and 26. A client that doesn't know a kind shows its name and status line and offers only Pause, Resume and
 * Delete (26.2): new kinds arrive without breaking old clients.
 */
export type RoutineKind =
  | "exa_search"
  | "due_reminders"
  | "countdown"
  | "target_price"
  | "restock"
  | "weekly_summary"
  | "agent_check"
  | "list_changes"
  // SPEC 29: "Tell me when something is added" (ahead of the server's shapes; adjust when they arrive).
  | "new_items"
  | "field_watch"
  | "back_in_stock"
  | "price_drop"
  | "list_watch"
  | "notion_sync"
  | "chase_claims";
/**
 * The kinds that can exist (SPEC 26.20 item 3: `chase_claims` is reserved, never built: no routine nudges another
 * member). Every kind list (switches, "New routine") uses these.
 */
export type OfferedRoutineKind = Exclude<RoutineKind, "chase_claims">;

/** schedule: on a clock; date: from a date (a want's due date, the routine's date); event: when something happens. */
export type RoutineStart = "schedule" | "date" | "event";
export type Weekday = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

/** SPEC 20.4. `anchor` (a local date, YYYY-MM-DD) is set by the server when the schedule is saved. */
export interface Schedule {
  every: "day" | "week" | "month";
  /** 1-4 */
  interval: number;
  /** week only: one or more days. */
  days?: Weekday[];
  /** month only: 1-28, or "last". */
  day_of_month?: number | "last";
  /** A whole hour, "00:00"-"23:00". */
  time: string;
  /** IANA name. */
  time_zone: string;
  anchor: string;
}

/**
 * What clients send. Omitted parts take the defaults of 20.4 (every week, on today's weekday, at 09:00, in the
 * person's time zone). Agents never send time_zone (the person's own is used); nobody sends anchor.
 */
export interface ScheduleInput {
  every: Schedule["every"];
  interval?: number;
  days?: Weekday[];
  day_of_month?: number | "last";
  time?: string;
  time_zone?: string;
}

/**
 * Who wrote a routine's name (SPEC 20.10): its person, an agent, or the server (the default name, "Search the web for
 * these wants", is our own words: no quotes, no "named by" chip).
 */
export type RoutineNameBy = NoteAuthor | "server";

/**
 * SPEC 26.2 item 5 adds: `finished` (its job is over: its want bought, done or deleted, or its date passed; lifts
 * itself when that is undone), `agent_gone` (the agent an agent_check leaves notes for no longer writes the list),
 * `agent_not_looking` (that agent hasn't looked for 3 notes; lifts the next time it looks).
 */
/**
 * SPEC 26.21.6 adds: `url_failing` (its URL stopped answering: 5 failed calls in a row, or a 410; lifts when the
 * endpoint answers the handshake again), `url_removed` (its endpoint was removed; lifts when the holder points it at
 * another), `url_holder_left` (the URL holder no longer writes the list; doesn't lift).
 */
export type BlockReason = "key_missing" | "key_refused" | "out_of_credit" | "key_holder_left" | "all_rejected" | "unattended" | "by_admin" | "finished" | "agent_gone" | "agent_not_looking" | "url_failing" | "url_removed" | "url_holder_left" | "field_removed" | "notion_refused" | "notion_removed" | "notion_holder_left" | "notion_target_gone";

export type RoutineRunState = "queued" | "running" | "ok" | "partial" | "skipped" | "blocked" | "failed";

export interface RoutineRun {
  id: string;
  trigger: "schedule" | "run_now" | "event";
  /** Who pressed Run now; null for a scheduled run. */
  run_by: ActorRef | null;
  state: RoutineRunState;
  attempts: number;
  queued_at: Timestamp;
  started_at: Timestamp | null;
  finished_at: Timestamp | null;
  /** Updated as each want finishes, not only at the end (SPEC 20.14 item 10). */
  wants_searched: number;
  suggestions_posted: number;
  searches_used: number;
  /** How many wants this run set out to search: known once it starts, null while queued (SPEC 20.14 item 10). */
  wants_total: number | null;
  /** The want being searched now, or null (queued, between wants, finished). Its text is the item's, one line. */
  current: { item_id: string; text: string } | null;
  /**
   * SPEC 26.2 item 8: what a run of another kind did, by name ({ notices: 3 }, { wants_checked: 5 }); {} for
   * exa_search, whose own fields above stay (and are 0 for other kinds).
   */
  counts: Record<string, number>;
  /** One line in our words. */
  note: string | null;
}

/** A routine as one reader sees it (SPEC 20.10). */
export interface Routine {
  id: string;
  /** null for a person's own routine (`weekly_summary`, SPEC 26.12), which belongs to no list. */
  list_id: string | null;
  /** The one want a target_price or restock routine is about (SPEC 26.2 item 4); null for the others. */
  item_id: string | null;
  kind: RoutineKind;
  /** The kind's own choices, checked per kind (SPEC 26.6-26.12; target_price: TargetPriceSettings); {} for exa_search. */
  settings: Record<string, unknown>;
  start: RoutineStart;
  /** 1-60, one line. */
  name: string;
  /** Who wrote the name: agents' names are agents' text (text_by=agent in agent-facing text). */
  name_by: RoutineNameBy;
  /** null for `date` and `event` routines, which don't run on a clock (SPEC 26.2 item 3). */
  schedule: Schedule | null;
  /** What starts it, in plain words, made by the server ("Every Friday at 9:00", "Whenever a price is posted"). */
  schedule_text: string;
  paused: { by: ActorRef; at: Timestamp } | null;
  blocked: { reason: BlockReason; at: Timestamp } | null;
  next_run_at: Timestamp | null;
  last_run: RoutineRun | null;
  /** The run that is queued or running now, or null (SPEC 20.14 item 10): the web asks for it until it ends. */
  live_run: RoutineRun | null;
  /** "Last ran … · Next: …", or the reason it can't run. Same words on the web and for agents. */
  status_text: string;
  /** The person whose key it runs on; null for kinds that spend nothing. */
  key_holder: { handle: string } | null;
  created: { by: ActorRef; at: Timestamp };
  changed: { by: ActorRef; at: Timestamp };
  // Worked out for each reader; never stored in an event.
  uses_my_key: boolean;
  run_now_left_today: number;
  /**
   * The person_asked of the latest change, only for the person whose agent made it, on the web (else absent). Never
   * filled for an agent.
   */
  reported_words?: string | null;
  /** SPEC 26.3 and 26.4: how many people follow it (nobody: it tells nobody), and this reader's own follow, or null. */
  followers: number;
  my_follow: RoutineFollow | null;
  /**
   * SPEC 26.20 item 4: the other addresses this reader added to this routine, with their state. Only for the person
   * who added them, on the web; absent for everyone else and for every agent.
   */
  my_recipients?: RoutineRecipient[];
  /**
   * agent_check only (SPEC 26.20 item 5): what we can observe about reaching its agent. `listening`: a live
   * `events/subscribe` webhook for that agent on this list (it is told the moment the check is due); otherwise it sees
   * the request the next time it looks, and `last_seen_at` is the last time it called us at all.
   */
  agent_reach?: {
    agent: { id: string; name: string };
    mode?: "api_key";
    provider?: RoutineAgentProvider;
    model?: string;
    listening: boolean;
    last_seen_at: Timestamp | null;
    /** The card's sentence, written on the server: "Claude is listening: …" or "Claude sees this the next time it looks (last seen 1 hour ago). …". */
    text: string;
  };
  /**
   * list_changes only (SPEC 26.21.4), the same for every reader: whose URL it calls (never the URL, its host or the
   * endpoint's name), ids only or in full, and which changes. Absent for every other kind.
   */
  calls_url?: { holder: { handle: string }; content: ListChangesContent; types: ListChangeType[] } | null;
  /** notion_sync only: whose Notion connection it uses (never exposes target_id or target_url to non-holders). */
  syncs_notion?: { holder: { handle: string }; direction: NotionSyncDirection; target_kind: NotionTargetKind; target_title: string | null } | null;
  /** Summary of learned state for stateful routines (only present when stateful routines are enabled). */
  state_summary?: {
    rev: number;
    updated_at: Timestamp | null;
    updated_by: ActorRef | null;
    counts: { slots: number; ruled_out: number; queries: number; focus: number };
    last_agent_run?: {
      agent_name: string;
      finished_at: Timestamp;
      items_checked: number;
      fields_updated: number;
      entries_posted: number;
      prices_posted: number;
      questions_asked: number;
      outcome: RoutineAgentRun["state"];
    } | null;
  } | null;
}

/** Learned memory kept between runs of a stateful agent_check routine. */
export interface AgentRoutineState {
  slots: Record<string, string | number | boolean | null>;
  ruled_out: Array<{ key: string; reason: string; item_id: string | null; at: Timestamp; expires_at: Timestamp | null }>;
  queries_tried: Array<{ query: string; outcome: "found" | "empty" | "blocked" | "stale"; at: Timestamp }>;
  next_focus: { item_ids: string[]; note: string | null };
  watermarks: Record<string, number>;
}

/** System-maintained memory for built-in routines such as exa_search. */
export interface RoutineSystemState {
  stopped_items?: string[];
  searched?: Record<string, { at: number; text: string }>;
  offers_count?: number;
  searched_count?: number;
  last_searched_at?: Timestamp | null;
  unseen_rounds?: number;
  offered_links_count?: number;
  [key: string]: unknown;
}

/** GET /v1/routines/{id}/state and PATCH /v1/routines/{id}/state response. */
export interface RoutineStateView {
  routine_id: string;
  kind: RoutineKind;
  rev: number;
  bytes?: number;
  agent_state?: AgentRoutineState | null;
  system_state?: RoutineSystemState | null;
  updated_by: ActorRef | null;
  updated_at: Timestamp | null;
  reset_at: Timestamp | null;
  skill?: { id?: string; name: string; title: string; uri: string } | null;
  instruction?: { text: string; by: "person" | "agent" | "other_member" } | null;
}

/** PATCH /v1/routines/{id}/state body. */
export interface RoutineStatePatch {
  ruled_out_remove?: string[];
  clear_slots?: string[];
}

/** DELETE /v1/routines/{id}/state response. */
export interface RoutineStateResetResult {
  reset: true;
  rev: number;
  cleared: string[];
}

/** Structured run ledger entry for an agent_check routine (GET /v1/routines/{id}/agent-runs). */
export interface RoutineAgentRun {
  id: string;
  routine_id: string;
  list_id: string | null;
  check_id: string;
  idempotency_key: string;
  agent: ActorRef;
  state: "claimed" | "completed" | "partial" | "skipped" | "failed";
  started_at: Timestamp;
  finished_at: Timestamp | null;
  items_checked: number;
  fields_updated: number;
  entries_posted: number;
  questions_asked: number;
  prices_posted: number;
  state_rev_before: number;
  state_rev_after: number;
  summary: string | null;
}

// ---------- SPEC 26.21: routines that call a URL ----------

/** The changes a list_changes routine can send (SPEC 26.21.4); never routine.* or access.removed. */
export type ListChangeType =
  | "item.created"
  | "entry.listed"
  | "entry.suggested"
  | "price.posted"
  | "item.status_changed"
  | "item.purchased"
  | "question.asked"
  | "question.answered"
  | "comment.created"
  | "list.claimed";

/** "ids": only which things changed. "full": what changed, in full (SPEC 26.21.7; gated by routine.url.full.enabled, requires content_ack). */
export type ListChangesContent = "ids" | "full";

/**
 * SPEC 26.21.4: `settings` of a list_changes routine. `endpoint_id` is the URL holder's own endpoint; only the holder
 * sees it (everyone else gets `{ types, content }`). Default types: item.created, entry.listed, price.posted,
 * item.status_changed, item.purchased.
 */
export interface ListChangesSettings {
  endpoint_id: string;
  types: ListChangeType[];
  content: ListChangesContent;
  /** Optional field/label filter scoping which items trigger this routine. */
  field_trigger?: FieldTrigger | null;
}

export type RoutineEndpointState = "unverified" | "ok" | "failing";

/** SPEC 26.21.2: a person's saved URL, to its owner only (web). Never the URL itself after it is saved; never the secret. */
export interface RoutineEndpoint {
  id: string;
  /** The person's own label, 1-40 characters ("My n8n"). */
  name: string;
  /** The URL's host ("hooks.n8n.cloud"): its owner only. */
  host: string;
  state: RoutineEndpointState;
  verified_at: Timestamp | null;
  last_ok_at: Timestamp | null;
  last_fail_at: Timestamp | null;
  /**
   * When its last call didn't succeed: what happened, in our words, always about the URL ("The URL did not answer
   * the handshake: it answered 530."), never as a fault of ours. Null after a success.
   */
  last_problem: string | null;
  used_by: Array<{ routine: { id: string; name: string }; list: { id: string; title: string } | null; as: "follow" | "list_changes" }>;
}

/** POST /v1/me/endpoints. */
export interface RoutineEndpointInput {
  name: string;
  url: string;
}

/** PATCH /v1/me/endpoints/{id}: a new URL keeps the secret, and needs the handshake again. */
export interface RoutineEndpointPatch {
  name?: string;
  url?: string;
}

/** POST /v1/me/endpoints answers with the secret once (`whsec_` + base64 of 32 bytes); never shown again. */
export interface RoutineEndpointCreated {
  endpoint: RoutineEndpoint;
  secret: string;
}

/** One call to an endpoint (SPEC 26.21.11): an endpoint's history, and a list_changes routine's. Kept 30 days. */
export interface RoutineUrlCall {
  id: string;
  endpoint_id: string;
  routine_id: string | null;
  what: "notice" | "changes" | "verify" | "test" | "gap";
  queued_at: Timestamp;
  sent_at: Timestamp | null;
  /** The HTTP status; null when nothing was sent or it timed out. */
  status: number | null;
  /** How long the answer took. */
  ms: number | null;
  /** How many changes it carried (0 for verify and test). */
  changes: number;
  /**
   * ok (a 2xx; for verify, the challenge echoed); failed (no 2xx); timeout; redirect (a 3xx: give the final address);
   * refused (the address is not public, or breaks the address rules: nothing was sent); gone (a 410).
   */
  outcome: "ok" | "failed" | "timeout" | "redirect" | "refused" | "gone";
}

/** The bodies we post (SPEC 26.21.7, 26.21.2). Each carries `type`. */
export interface ListChangesBody {
  type: "list.changes";
  routine_id: string;
  list_id: string;
  changes: Array<{ event_id: string; type: ListChangeType; at: Timestamp; item_id?: string; entry_id?: string; comment_id?: string; question_id?: string }>;
  cursor: string;
  more: boolean;
  /** Where to read them, with the receiver's own credential (a write key or account key for the list). */
  fetch: string;
}
export interface ListChangesGapBody {
  type: "gap";
  routine_id: string;
  list_id: string;
  from_cursor: string;
  to_cursor: string;
  fetch: string;
}
export interface EndpointVerificationBody {
  type: "verification";
  challenge: string;
}
export interface EndpointTestBody {
  type: "test";
}

/**
 * SPEC 26.20 item 4: another address a follower asked to get this routine's email. `email` is shown only to the
 * person who added it, and kept only while the ask or the Yes is live (null after a No, a stop or a removal).
 */
export interface RoutineRecipient {
  id: string;
  email: string | null;
  state: "asked" | "yes" | "no" | "stopped" | "removed";
  /** When it reached this state. */
  since: Timestamp;
}

/** POST /v1/routines/{id}/recipients. `show_list_name`: name the list in the ask (always "a list on ShareList" otherwise for a private list). */
export interface RoutineRecipientInput {
  email: string;
  show_list_name?: boolean;
}

/** What an ask link (or a "Stop these" link) shows the address: our words, the asker's handle, the list maybe. Never acts on open. */
export interface RecipientAskView {
  /** "@sam on ShareList" */
  from: string;
  /** The list's title as allowed in the message, or "a list on ShareList". */
  list: string;
  /** What these emails are, in our words ("reminders before things on it are due"). */
  what: string;
  state: "asked" | "yes" | "no" | "stopped";
}

/** SPEC 26.8: what a target_price routine watches for. */
export interface TargetPriceSettings {
  /** A decimal amount in the currency's major unit, e.g. "380.00". */
  target: string;
  /** ISO 4217, e.g. "GBP". Prices in another currency are never counted (we don't convert). */
  currency: string;
  /** Count prices not checked on the store's page (labelled so in the notice). Default true. */
  unverified: boolean;
}

/** SPEC 26.6: what a due_reminders routine tells, and when. */
export interface DueRemindersSettings {
  /** Days before the due date: 1 to 6 unique whole numbers from 0..30 (0 = on the day). Default [7, 1]. */
  lead_days: number[];
  /** Overdue wants: not at all, once, or every day for up to 7 days. Default "once". */
  overdue: "off" | "once" | "daily";
  /** Optional field/label filter scoping which items trigger reminders. */
  field_trigger?: FieldTrigger | null;
}

/** Settings for an exa_search routine. */
export interface ExaSearchSettings {
  /** Optional field/label filter scoping which items are searched. */
  field_trigger?: FieldTrigger | null;
}

/** Settings for a new_items routine. */
export interface NewItemsSettings {
  /** Optional field/label filter scoping which new items trigger notices. */
  field_trigger?: FieldTrigger | null;
}

/** SPEC 26.7: a countdown to a day (or a window of days), with order-by dates on shopping lists. */
export interface CountdownSettings {
  /** YYYY-MM-DD, the day (or the window's first day). Filled from `occasion` (or the list's theme) when left out. */
  date: string;
  date_end?: string;
  /** Days before: any of 28, 14, 7, 3, 1. Default [14, 7, 1]. */
  milestones: number[];
  /** Shopping lists: tell the last day to order each want. Default { on: true, delivery_days: 5 } (1-30). */
  order_by: { on: boolean; delivery_days: number };
  /** An occasions slug ("christmas"), naming the day in its messages. */
  occasion?: string;
}

/** Operators supported by field triggers, by field type. */
export type FieldTriggerOp =
  | "lte"
  | "gte"
  | "lt"
  | "gt"
  | "eq"
  | "is"
  | "is_not"
  | "in"
  | "within_days"
  | "overdue_days"
  | "before"
  | "after"
  | "present"
  | "missing"
  | "stale_days";

/** One predicate in a field trigger. */
export interface FieldPredicate {
  field: string;
  field_id?: string;
  op: FieldTriggerOp;
  value?: number | string;
  values?: string[];
  days?: number;
}

/** A field-based trigger combining 1 or 2 AND predicates. */
export interface FieldTrigger {
  all: [FieldPredicate] | [FieldPredicate, FieldPredicate];
  statuses?: Array<"open" | "in_progress">;
  cooldown_hours?: number;
}

/** Settings for a field_watch routine. */
export interface FieldWatchSettings {
  trigger: FieldTrigger;
  asking?: boolean;
  urgency_hint?: "daily" | "at_once";
}

/** Events that can wake an agent_check routine. */
export type AgentCheckEvent =
  | "item.created"
  | "question.answered"
  | "entry.suggested"
  | "item.reacted"
  | "entry.reacted"
  | "comment.created";

/** Events a list_watch routine can watch for. */
export type ListWatchEvent =
  | "entry.listed"
  | "entry.suggested"
  | "item.purchased"
  | "item.status_changed"
  | "comment.created"
  | "member.left";

/** Settings for a back_in_stock routine (optional item_id on the routine for single-want or omit for list-wide; start: "event"). */
export interface BackInStockSettings {
  /** Count stock reports not checked on the store's own page. Default true. */
  unverified?: boolean;
  /** Optional field/label filter scoping which items trigger this routine. */
  field_trigger?: FieldTrigger | null;
}

/** Settings for a price_drop routine (optional item_id on the routine for single-want or omit for list-wide; start: "event"). */
export interface PriceDropSettings {
  /** Integer 5..90 (default 10), or null. At least one of drop_percent or rise_percent must be non-null. */
  drop_percent?: number | null;
  /** Integer 5..200 (default null), or null. At least one of drop_percent or rise_percent must be non-null. */
  rise_percent?: number | null;
  /** Count prices not checked on the store's own page. Default true. */
  unverified?: boolean;
  /** Optional field/label filter scoping which items trigger this routine. */
  field_trigger?: FieldTrigger | null;
}

/** Settings for a list_watch routine (1 to 6 events; default ["entry.listed", "item.purchased", "item.status_changed"]; start: "event"). */
export interface ListWatchSettings {
  events?: ListWatchEvent[];
  /** Optional field/label filter scoping which items trigger this routine. */
  field_trigger?: FieldTrigger | null;
}

/** SPEC 26.9: which agent an agent_check asks (one of the person's own agents on the list, or "any"), and what to check. */
export interface AgentCheckSettings {
  /** An agent id, "any" for any of the person's own agents, or "me" when an agent makes it for itself. */
  agent_id: string | "any";
  /** Re-check prices last checked longer ago than this (1-30 days, default 3), or null not to. */
  prices_older_than_days: number | null;
  /** Wants with nothing posted for this long (1-60 days, default 7), or null not to. */
  stuck_after_days: number | null;
  /** Optional personal skill id to attach to this routine. */
  skill_id?: string | null;
  /** Optional standing instruction for this routine. */
  instruction?: string | null;
  /** Who wrote the instruction. */
  instruction_by?: "person" | "agent" | null;
  /** Whether this routine keeps learned state between runs. */
  stateful?: boolean;
  /** Optional field trigger that wakes this agent_check. */
  field_trigger?: FieldTrigger | null;
  /** What wakes this agent_check when a field trigger is attached. */
  wake_on?: "schedule" | "field_trigger" | "both";
  /** Optional list events that wake this agent_check. */
  on_events?: AgentCheckEvent[] | null;
}

/** SPEC 26.12: which of the person's lists a weekly summary covers ("all" they write when it runs, or chosen ones). */
export interface WeeklySummarySettings {
  lists: "all" | string[];
}

/** SPEC 26.10: when a restock routine brings a bought want back (always asking first, in this step). */
export interface RestockSettings {
  /** 1-52 weeks or 1-12 months after it was bought. Default { unit: "week", count: 4 }. */
  after: { unit: "week" | "month"; count: number };
}

/** SPEC 26.7: a day the admin keeps for countdowns to start from (GET/PUT /v1/admin/occasions). */
export interface Occasion {
  slug: string;
  year: number;
  /** YYYY-MM-DD */
  date: string;
  date_end: string | null;
  label: string;
}

/**
 * SPEC 26.4: one person's own choice for one routine. Following is the app (notices in "For you"); `email` and
 * `at_once` (target_price only) are stored now and used once the email rules are built: until then nothing of step 2
 * is ever emailed.
 */
export interface RoutineFollow {
  routine_id: string;
  email: boolean;
  at_once: boolean;
  /** SPEC 26.21.3: its notices are also posted to one of the follower's own URLs (never the URL here). */
  url?: boolean;
}

/** `url_failing` (SPEC 26.21.6): the person's own URL stopped answering; in the app only, to its owner. */
export type RoutineNoticeWhat = "due_soon" | "overdue" | "countdown" | "order_by" | "at_price" | "summary" | "agent_looked" | "agent_not_looking" | "agent_ran" | "chase" | "url_failing" | "new_items" | "field_matched" | "back_in_stock" | "price_drop" | "list_watch" | "notion_failing";

/**
 * SPEC 26.3: one thing a routine tells one person, in the app ("For you"). The text is ours, with only the list's own
 * want texts and its writers' facts in it; never a stranger's words.
 */
export interface RoutineNotice {
  id: string;
  routine: { id: string; name: string; name_by: RoutineNameBy; kind: RoutineKind };
  list: { id: string; title: string } | null;
  item: { id: string; text: string } | null;
  what: RoutineNoticeWhat;
  text: string;
  /** Where to act (a page on the web). */
  link: string;
  /** The local date it is about (YYYY-MM-DD), or null. */
  due_on: string | null;
  created_at: Timestamp;
  seen: boolean;
}

/** ListSummary.routines entries (writers only). */
export interface RoutineSummary {
  id: string;
  name: string;
  name_by: RoutineNameBy;
  kind: RoutineKind;
  schedule_text: string;
  paused: boolean;
  blocked_reason: BlockReason | null;
  key_holder: { handle: string } | null;
}

/** "settings" (SPEC 26.15): a change to the kind's own choices, with an Undo like any other. */
export type RoutineChangeKind = "created" | "renamed" | "rescheduled" | "paused" | "resumed" | "deleted" | "restored" | "run_now" | "settings" | "state_reset";

/**
 * SPEC 20.14 item 2: one change a person's agent made, for "For you" (GET /me/routine-changes, the person's own web
 * session only). Deleted routines are included (Undo brings them back).
 */
export interface RoutineChange {
  id: string;
  routine: { id: string; name: string; name_by: RoutineNameBy; deleted: boolean; list: { id: string; title: string } };
  change: RoutineChangeKind;
  by: ActorRef;
  at: Timestamp;
  /** What the agent reported the person said; only ever in that person's own web session. */
  reported_words: string | null;
  /** Within 7 days, and the routine can still be restored to how it was. */
  can_undo: boolean;
}

/**
 * SPEC 20.14 item 1. visible: the launch switch (routine.visible); running: visible and routine.all.enabled; a kind:
 * running and its own switch. Absent or visible false: show nothing about routines.
 */
export interface RoutineSwitches {
  visible: boolean;
  running: boolean;
  /** Per kind: running for this reader (visible to them, and not paused by us). */
  kinds: Record<OfferedRoutineKind, boolean>;
  /**
   * SPEC 26.14: per kind, whether it is launched for this reader (`routine.<kind>.visible`; preview accounts see every
   * kind). A kind not visible is not offered under "New routine" and its routines don't run.
   */
  kinds_visible: Record<OfferedRoutineKind, boolean>;
  /** What each kind is, for the web's wording (SPEC 20.14 item 12): the numbers are written once, on the server. */
  about: {
    exa_search: RoutineKindAbout;
    /**
     * SPEC 26.4: how many at-once target-price emails one person may get a week
     * (`email.routine_at_once_per_recipient_per_week`), for "Up to 5 a week. Any more come in your daily email."
     */
    target_price: { at_once_per_week: number };
  };
  /**
   * SPEC 26.21.3 and 26.21.7, as the web needs them (proposed to the server, 29 Nov 2026; the name is a guess):
   * `routine.url.follow_calls.enabled` and `routine.url.full.enabled`. Absent: both off, and the web offers neither.
   */
  url?: { follow_calls: boolean; full: boolean };
  /** Whether stateful routines (memory inspector, reset, structured agent runs, pool/skill/instruction setup) are enabled. */
  stateful?: boolean;
  /** Whether field_watch routines and field triggers on agent_check are enabled. */
  field_watch?: boolean;
  /** Whether miniapp blueprints (list templates) are enabled. */
  blueprints?: boolean;
}

/** SPEC 20.14 item 12: roughly what a routine kind costs on the person's own key, in US dollars. */
export interface RoutineKindAbout {
  /** One search of one want, by the list's format (shopping pages are classified, which costs more). */
  cost_per_search_usd: Record<ListFormat, number>;
  /** Checking a key: one bare search. */
  key_check_usd: number;
}

/** The routine.changed event's fixed fields (SPEC 20.10). */
export interface RoutineChangedPayload {
  routine: {
    id: string;
    list_id: string;
    kind: RoutineKind;
    name: string;
    name_by: RoutineNameBy;
    /** null for date and event routines (SPEC 26.2 item 9). */
    schedule: Schedule | null;
    paused: boolean;
    blocked_reason: BlockReason | null;
    key_holder_handle: string | null;
    /** list_changes (SPEC 26.21.11): whose URL and ids or in full; the same for every reader. Absent for other kinds. */
    calls_url?: { holder_handle: string; content: ListChangesContent } | null;
    /** notion_sync only: whose Notion connection it uses and direction; the same for every reader. Absent for other kinds. */
    syncs_notion?: { holder_handle: string; direction: NotionSyncDirection } | null;
  };
  change: RoutineChangeKind;
  key_holder_changed: boolean;
}

// ---------- Notion connection, import, export & sync ----------

export type NotionAuthKind = "token" | "oauth";
export type NotionTargetKind = "data_source" | "page";
export type NotionSyncDirection = "push" | "pull" | "two_way";
export type NotionSyncEventType =
  | "item.created"
  | "entry.listed"
  | "price.posted"
  | "item.status_changed"
  | "item.purchased"
  | "question.answered"
  | "item.decided"
  | "item.fields_changed";

export type NotionColumnRole =
  | "title"
  | "status"
  | "checkbox"
  | "due_at"
  | "details"
  | "product_url"
  | "field"
  | "best_price"
  | "top_url"
  | "decision"
  | "top_answer"
  | "want_link"
  | "ignore";

export interface NotionColumnMapping {
  notion_name: string;
  notion_type: string;
  role: NotionColumnRole;
  field_key?: string;
  field_type?: FieldType;
}

export interface NotionConnection {
  connected: true;
  auth_kind: NotionAuthKind;
  last4: string;
  workspace_id: string | null;
  workspace_name: string | null;
  workspace_icon: string | null;
  status: "ok" | "refused";
  status_at: Timestamp;
  created_at: Timestamp;
  updated_at: Timestamp;
  syncs: Array<{ id: string; name: string; list: { id: string; title: string } }>;
}

export interface NotionConnectionStatus {
  oauth_available: boolean;
  connection: NotionConnection | null;
}

export interface NotionSourceSummary {
  id: string;
  kind: NotionTargetKind;
  title: string;
  icon: string | null;
  url: string;
  last_edited_time: string;
  database_id?: string | null;
  property_count?: number;
}

export interface NotionSourcePreview {
  source: NotionSourceSummary;
  recommended_format: ListFormat;
  columns: NotionColumnMapping[];
  sample_items: Array<{
    text: string;
    details: string;
    status: ItemStatus;
    due_at: Timestamp | null;
    product_url: string | null;
    fields: Record<string, FieldValue>;
  }>;
  total_sampled: number;
  has_more: boolean;
}

export interface NotionImportInput {
  source_kind: NotionTargetKind;
  source_id: string;
  list_id?: string;
  title?: string;
  description?: string;
  format?: ListFormat;
  visibility?: ListVisibility;
  columns?: NotionColumnMapping[];
  max_items?: number;
  create_sync_routine?: boolean;
  sync_direction?: NotionSyncDirection;
  write_findings_to_body?: boolean;
}

export interface NotionImportResult {
  list: ListSummary;
  imported: number;
  updated: number;
  skipped: number;
  remaining: number;
  fields_created: string[];
  routine?: Routine | null;
}

export interface NotionExportInput {
  parent_page_id: string;
  title?: string;
  include_archived?: boolean;
  create_sync_routine?: boolean;
  sync_direction?: NotionSyncDirection;
  write_findings_to_body?: boolean;
}

export interface NotionExportResult {
  database_id: string;
  data_source_id: string;
  url: string;
  title: string;
  exported: number;
  remaining: number;
  routine?: Routine | null;
}

export interface NotionSyncSettings {
  target_kind: NotionTargetKind;
  target_id: string;
  target_title?: string | null;
  target_url?: string | null;
  direction: NotionSyncDirection;
  types: NotionSyncEventType[];
  create_missing_rows?: boolean;
  write_findings_to_body?: boolean;
  column_map?: NotionColumnMapping[];
  field_trigger?: FieldTrigger | null;
}

/** POST /lists/{id}/routines. `person_asked` (1-200) is required on every write by an agent. */
export interface RoutineInput {
  kind: RoutineKind;
  name?: string;
  /**
   * Kinds that start by a schedule only. Parts left out take the kind's defaults (agent_check: every Friday at 9:00;
   * weekly_summary: every Sunday at the email hour); a weekly default's days never come along to "every day" or
   * "every month". On PATCH, parts left out keep the routine's own (its time and interval; its days or day of the
   * month only while `every` stays the same).
   */
  schedule?: ScheduleInput;
  /** target_price and restock: the want (SPEC 26.2 item 4). */
  item_id?: string;
  /** The kind's own choices, checked per kind; unknown keys are refused, naming the allowed ones. */
  settings?: Record<string, unknown>;
  /**
   * SPEC 26.4: a person on the web follows what they make, and must say how (`email` and `at_once` stored, not yet
   * sent). Agents never send it: their person follows in the app only.
   */
  follow?: { email: boolean; at_once?: boolean };
  person_asked?: string;
}

/** PATCH /routines/{id}. */
export interface RoutinePatch {
  name?: string;
  schedule?: ScheduleInput;
  /** The kind's own choices (SPEC 26.15), checked per kind; a "settings" change with an Undo. */
  settings?: Record<string, unknown>;
  /** true: the person's pause. */
  paused?: boolean;
  /** true: clear the person's pause and any block a person may clear, and become the key holder (20.2). */
  resume?: boolean;
  person_asked?: string;
}

/**
 * What a write returns through Services: the routine and the 20.2 sentence for the person ("New routine on …"), so
 * the web and agents say the same thing. REST returns `routine` alone.
 */
export interface RoutineWrite {
  routine: Routine;
  tell_your_person: string;
}

/** SPEC 20.7: what a routine-ask link shows; no stranger's text. */
export interface RoutineAskView {
  routine: { name: string; list_title: string };
  /** True once the link was used. */
  done: boolean;
  /**
   * Which choice was made last, or null before any (SPEC 20.14 item 7): afterwards the page offers the other choice,
   * which works once. Answering the same choice again changes nothing.
   */
  answered: "keep" | "pause" | null;
}

/**
 * For get_updates' needs_you.target_price_reached (an agent of a person who follows a target_price routine, on a list
 * that agent writes): the price that person was waiting for is reached. Only the list's own facts: the want's text,
 * the price and where (a writer's or their agent's retailer name, else the page's host). Stays until the routine's
 * next check finds the price above the target, the want is bought, or the routine is deleted.
 */
export interface TargetPriceReached {
  list_id: string;
  item: { id: string; text: string };
  entry_id: string;
  price: Decimal;
  currency: string;
  retailer: string;
  /** Checked on the store's page. */
  verified: boolean;
  reached_at: Timestamp;
}

/** For get_updates' needs_you.routines_blocked: routines on the agent's person's key that their person can fix. */
export interface RoutineBlockedForPerson {
  list: { id: string; title: string };
  routine: { id: string; name: string; name_by: RoutineNameBy };
  reason: BlockReason;
  fix_url: string;
}

/** SPEC 20.5. Never the key: its last 4 characters and status only. */
export interface ServiceKey {
  service: "exa";
  last4: string;
  status: "ok" | "refused" | "out_of_credit";
  status_at: Timestamp;
  /** Searches per UTC calendar month, 10-5000. */
  monthly_cap: number;
  used_this_month: number;
  routines: Array<{ id: string; name: string; list: { id: string; title: string } }>;
}

/** PUT /me/service-keys/exa. */
export interface ServiceKeyInput {
  key: string;
  /** Default true: one bare search for a fixed harmless query (RoutineKindAbout.key_check_usd of the person's credit). */
  check?: boolean;
}

/** Supported providers for BYOK API-key routine agents. */
export type RoutineAgentProvider = "anthropic" | "openai" | "gemini" | "openai_compatible";

/** A saved BYOK API-key routine agent (GET /me/routine-agents). Never returns the plaintext key or full base_url. */
export interface RoutineAgent {
  id: string;
  name: string;
  provider: RoutineAgentProvider;
  model: string;
  base_host: string | null;
  last4: string;
  status: "ok" | "refused" | "out_of_credit";
  status_at: Timestamp;
  monthly_cap: number;
  used_this_month: number;
  created_at: Timestamp;
  updated_at: Timestamp;
  routines: Array<{ id: string; name: string; list: { id: string; title: string } }>;
}

/** POST /me/routine-agents. */
export interface RoutineAgentInput {
  provider: RoutineAgentProvider;
  model: string;
  key: string;
  name?: string;
  base_url?: string | null;
  monthly_cap?: number;
  check?: boolean;
}

/** PATCH /me/routine-agents/{id}. */
export interface RoutineAgentPatch {
  name?: string;
  model?: string;
  base_url?: string;
  monthly_cap?: number;
  key?: string;
  check?: boolean;
}

/** SPEC 20.8. */
/**
 * SPEC 20.8 and 26.4: the person's routine email kinds, their email hour, and every routine they follow.
 * `routine_digest`: one email a day at `email_hour` with their followed-by-email routines' notices (default on; sent
 * only while some followed routine has email ticked). `routine_at_once`: a target_price notice at once for those
 * who ticked it (default on).
 */
export interface EmailPrefs {
  /** owner_changes (SPEC 31): emails about other owners of the person's lists; present only where owners are visible. */
  kinds: { routine_key: boolean; routine_unattended: boolean; routine_digest: boolean; routine_at_once: boolean; owner_changes?: boolean };
  /** 0-23, the person's own time zone; default 8 ("Your daily routine email comes at about 8:00"). */
  email_hour: number;
  /** `endpoint` (SPEC 26.21.3): the person's own URL a follow also calls, or null. */
  follows: Array<RoutineFollow & { routine: { id: string; name: string; name_by: RoutineNameBy; kind: RoutineKind }; list: { id: string; title: string } | null; endpoint?: { id: string; name: string } | null }>;
}

/** PATCH /me/email-prefs: any of the kinds, the email hour, or `stop_all` (every routine email off at once). */
export interface EmailPrefsPatch {
  kinds?: Partial<EmailPrefs["kinds"]>;
  email_hour?: number;
  stop_all?: true;
}

/** SPEC 26.4: what a "Stop emailing me about this routine" link shows; it never acts on open. */
export interface RoutineEmailStopView {
  routine: { name: string; list_title: string | null };
  /** Its email is already off for this person. */
  done: boolean;
}

/** The web's name for the change record (the server calls it RoutineChange). */
export type RoutineChangeRecord = RoutineChange;

/** SPEC 20.14: a want a routine stopped looking for (Item.routine_stops, writers only). */
export interface RoutineStop {
  routine_id: string;
  routine_name: string;
  name_by: RoutineNameBy;
}

/** SPEC 30: custom fields. */
export type FieldType = "number" | "date" | "choice" | "link" | "text";
/** A number; or a string: `YYYY-MM-DD` (date), a label (choice) or an https link (link). */
export type FieldValue = number | string;
export type FieldAuthor = "person" | "agent";

/** A live field of a list, in the list's order. `options`: a choice's labels in order; `[]` for the other kinds. */
export interface Field {
  key: string;
  type: FieldType;
  options: string[];
  /** Who named it: a person, or an agent (its name is a note, never an instruction). */
  key_by: FieldAuthor;
}

/** GET /v1/lists/{id}/fields: a live field with who made it and how many items have a value (for "Remove"). */
export interface FieldDetail extends Field {
  created_by: ActorRef;
  created_at: Timestamp;
  items_with_value: number;
  /** SPEC 30.16: names it had before a person renamed it (they keep working for agents). */
  former_keys?: string[];
  /** SPEC 30.16: a choice field's items per label over the list's live items (every label, 0 included). */
  label_counts?: Record<string, number>;
}

/**
 * SPEC 30.16: PATCH /v1/lists/{id}/fields/{key} by a signed-in person who writes the list. Every part optional,
 * applied in this order, all or nothing.
 */
export interface FieldEditInput {
  rename_to?: string;
  /** A choice only: { old: new }; items with the old label get the new one; the old one is retired. */
  rename_labels?: Record<string, string>;
  /** A choice only: its labels after the renames, in order; one left out is removed (cleared and retired). */
  options?: string[];
  /** Among the live fields, 1 first. */
  position?: number;
  /** A choice only: true makes it the list's grouping field; false stops that. */
  groups?: boolean;
}

export interface FieldEdit {
  field: Field;
  former_keys: string[];
  relabeled: number;
  cleared: number;
  group_by: string | null;
}

/** A field a person removed, for writers, while it can still be brought back (30 days). */
export interface RemovedField {
  key: string;
  type: FieldType;
  removed_at: Timestamp;
  restore_until: Timestamp;
  items_with_value: number;
}

export interface FieldList {
  fields: FieldDetail[];
  /** Writers only; absent for everyone else. */
  removed?: RemovedField[];
}

// ---- SPEC 32: Needs you, one queue of what is waiting for the person. GET /v1/me/needs-you (a page),
// /v1/me/needs-you/count (the badge), /v1/me/needs-you/{card_id} (one card, all its media).
export type NeedsYouKind = "question" | "suggestion" | "held_item" | "notice";
export interface NeedsYouCounts {
  total: number;
  question: number;
  suggestion: number;
  held_item: number;
  notice: number;
}
export interface NeedsYouMedia {
  url: string;
  kind: "image" | "video";
  alt?: string;
  width?: number;
  height?: number;
  from: "question" | "entry" | "item";
  /** Our proxy's URL for an image (use it when present). */
  src?: string;
  /** Our URL of a still for a video, when one can be named without fetching (YouTube's). */
  poster?: string;
}
export interface NeedsYouCard {
  /** Stable: "question:qst_…", "suggestion:ent_…", "held_item:itm_…", "notice:ntc_…". */
  id: string;
  kind: NeedsYouKind;
  list: { id: string; title: string; format: ListFormat; url: string };
  /** text cut to 140, details to 300. */
  item: { id: string; text: string; url: string; details_preview: string; fields?: Record<string, FieldValue> } | null;
  /** One line, the server's words. */
  context: string;
  created_at: Timestamp;
  /** The first 3 cards of a page carry all their media, later ones their first; media_count says how many there are. */
  media: NeedsYouMedia[];
  media_count: number;
  latest_entry: { id: string; title: string; text: string; author: ActorRef; created_at: Timestamp } | null;
  question?: { id: string; text: string; options: string[]; asked_by: ActorRef };
  /** An outsider's: untrusted text. */
  suggestion?: { entry: Entry };
  held_item?: { text: string; details_preview: string; created_by: ActorRef; proposed_by?: { routine_id: string; routine_name: string; note: string } };
  notice?: RoutineNotice;
}
export interface NeedsYouPage {
  cards: NeedsYouCard[];
  counts: NeedsYouCounts;
  next_cursor: string | null;
}

// ---- SPEC 33: leaving a list (a signed-in person, on the website).
export interface LeaveAgent {
  id: string;
  name: string;
  kind: "key" | "oauth" | "account" | "api_key";
}
/** GET /v1/lists/{id}/leave: what leaving would take with it. The last owner can't (reason says what to do instead). */
export interface LeavePreview {
  agents: LeaveAgent[];
  routines: number;
  can_leave: boolean;
  reason: string | null;
}
/** POST /v1/lists/{id}/leave. */
export interface LeaveResult {
  left: true;
  agents_disconnected: LeaveAgent[];
  routines_stopped: number;
}

// ---- Hidden spam (signed-in people on the web only)
/** POST/DELETE /v1/{items,entries,comments}/{id}/spam. */
export interface SpamResult {
  id: string;
  spam: boolean;
  spam_at: Timestamp | null;
}

export type SpamBy =
  | { kind: "user"; handle: string }
  | { kind: "admin" }
  | { kind: "system" };

export interface SpamItem {
  id: string;
  list_id: string;
  text: string;
  details: string;
  status: string;
  pending_review: boolean;
  created_by: ActorRef;
  created_at: Timestamp;
  spam_at: Timestamp;
  spam_by: SpamBy;
  completion_note: string | null;
}

export interface SpamEntry {
  id: string;
  item_id: string;
  list_id: string;
  status: "listed" | "suggested";
  title: string;
  description: string;
  retailer: string;
  product_url: string | null;
  author: ActorRef;
  created_at: Timestamp;
  spam_at: Timestamp;
  spam_by: SpamBy;
}

export interface SpamComment {
  id: string;
  list_id: string;
  target_type: string;
  target_id: string;
  body: string;
  author: ActorRef;
  created_at: Timestamp;
  spam_at: Timestamp;
  spam_by: SpamBy;
}

/** GET /v1/lists/{id}/spam (list owner only). */
export interface ListSpam {
  list_id: string;
  items: SpamItem[];
  entries: SpamEntry[];
  comments: SpamComment[];
}

// ---- Miniapp blueprints (list templates) ----

export interface MiniappBlueprintField {
  key: string;
  type: FieldType;
  options?: string[];
}

export interface MiniappBlueprintRoutine {
  kind: RoutineKind;
  name?: string;
  schedule?: ScheduleInput | null;
  settings?: Record<string, unknown>;
  default_paused?: boolean;
}

export interface MiniappBlueprintSkillStarter {
  title: string;
  description: string;
  body_template: string;
}

export interface MiniappBlueprintSeedItem {
  text: string;
  details?: string;
  fields?: Record<string, FieldValue>;
}

export interface MiniappBlueprintSummary {
  slug: string;
  version: number;
  name: string;
  tagline: string;
  format: ListFormat;
  theme: string | null;
  group_by: string | null;
  reactions: string[] | null;
  field_count: number;
  routine_count: number;
  has_skill_starter: boolean;
  seed_item_count: number;
  source?: "curated" | "custom";
  visibility?: ListVisibility;
  owner_handle?: string | null;
  mine?: boolean;
  install_count?: number;
}

export interface MiniappBlueprint {
  slug: string;
  version: number;
  name: string;
  tagline: string;
  format: ListFormat;
  theme: string | null;
  group_by: string | null;
  reactions: string[] | null;
  fields: MiniappBlueprintField[];
  routines: MiniappBlueprintRoutine[];
  skill_starter?: MiniappBlueprintSkillStarter;
  seed_items?: MiniappBlueprintSeedItem[];
  source?: "curated" | "custom";
  visibility?: ListVisibility;
  owner_handle?: string | null;
  mine?: boolean;
  install_count?: number;
}

export interface SaveListTemplateInput {
  name: string;
  tagline?: string;
  visibility?: ListVisibility;
  include_routines?: boolean;
  include_seed_items?: boolean;
}

export interface UpdateTemplateInput {
  name?: string;
  tagline?: string;
  visibility?: ListVisibility;
}

export interface BlueprintInstallOptions {
  follow?: { email: boolean; at_once?: boolean; endpoint_id?: string | null };
  add_starter_skill?: boolean;
  include_seed_items?: boolean;
}

export interface BlueprintInstallResult {
  slug: string;
  version: number;
  fields_created: number;
  routines_created: Array<{ id: string; kind: RoutineKind; name: string; paused: boolean }>;
  seed_items_created: number;
  skill_created?: { id: string; name: string; title: string } | null;
  starter_skill_url?: string | null;
}

/** POST /lists input. */
export interface CreateListInput {
  title: string;
  description?: string;
  format?: ListFormat;
  visibility?: ListVisibility;
  theme?: string | null;
  note?: string;
  blueprint?: string;
  blueprint_options?: BlueprintInstallOptions;
}
