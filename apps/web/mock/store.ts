import type { UserSelf } from "../app/lib/types.ts";
/**
 * In-memory state for the mock API. Everything resets when the process restarts.
 */
import type { ActorRef, Attachment, Comment, Completion, EntryKind, EventType, FieldType, ItemStatus, ListFormat, ListVisibility, MiniappBlueprintField, MiniappBlueprintRoutine, MiniappBlueprintSeedItem, Place, PriceObservation, Purchase, Question, RoutineAgentProvider, SpamBy, Timestamp, WantEvent } from "../app/lib/types.ts";

/** A stored price: older rows have no provenance yet (SPEC 12.5), the API fills it in. */
export type PriceRow = Omit<PriceObservation, "source" | "source_url" | "checked_at" | "in_stock" | "verified"> &
  Partial<Pick<PriceObservation, "source" | "source_url" | "checked_at" | "in_stock" | "verified">>;

export interface UserRow {
  account_theme?: UserSelf["account_theme"];
  appearance?: UserSelf["appearance"];
  id: string;
  /** SPEC 13.1: the hidden account holding an unclaimed list. Never shown as a person. */
  placeholder?: boolean;
  email: string;
  handle: string;
  updates_opt_in: boolean;
  /** SPEC 23: where the person first came from, set when the account was made (verify's src). */
  signup_src?: string | null;
  /** SPEC 12.2 */
  bio?: string;
  country?: string | null;
  currency?: string | null;
  /** SPEC 20.4 */
  time_zone?: string | null;
  created_at: Timestamp;
}

export interface ListRow {
  id: string;
  title: string;
  description: string;
  owner_id: string;
  allow_outside_suggestions: boolean;
  theme?: string | null;
  format?: ListFormat;
  visibility?: ListVisibility;
  /** SPEC 12.2: writers only. */
  note?: string;
  /** SPEC 28.2: the list's reaction labels (2 to 5), or null when off. */
  reactions?: string[] | null;
  /** SPEC 30.9 phase 3: the choice field's id the Board groups by; absent: by status. */
  group_by?: string | null;
  /** Miniapp blueprint slug used to create this list, if any. */
  blueprint?: string | null;
  /** SPEC 30.4: the list's fields, in order; a removed one keeps its row (it stops the name being made again). */
  fieldDefs?: FieldDefRow[];
  created_at: Timestamp;
  updated_at: Timestamp;
}

/** SPEC 30.4: one field of a list. */
export interface FieldDefRow {
  id: string;
  key: string;
  type: FieldType;
  options: string[];
  key_by: "person" | "agent";
  created_by: ActorRef;
  created_at: Timestamp;
  removed_at?: Timestamp | null;
  /** SPEC 30.3: names it had before a person renamed it; they keep working for agents. */
  former_keys?: string[];
  /** SPEC 30.16: labels renamed (to what) or removed (null): refused as values. */
  retired?: Array<{ label: string; now: string | null }>;
}

/** SPEC 28: one person's reaction on an item or an entry (one per person per target). */
export interface ReactionRow {
  target_kind: "item" | "entry";
  target_id: string;
  list_id: string;
  item_id: string;
  user_id: string;
  choice: string;
  at: Timestamp;
}

export interface MemberRow {
  id: string;
  list_id: string;
  user_id: string | null;
  invited_email: string | null;
  role: "owner" | "member";
  status: "invited" | "active";
  token: string | null;
  created_at: Timestamp;
  /** Who sent the invitation (SPEC 13.7). */
  invited_by?: ActorRef | null;
}

export interface AgentRow {
  id: string;
  name: string;
  kind: "key" | "oauth" | "account" | "api_key";
  key: string | null;
  list_ids: string[];
  /** SPEC 22: "all my lists, including new ones" (account keys and api_key agents are always all). */
  scope?: "all" | "lists";
  provider?: RoutineAgentProvider;
  model?: string;
  owner_id: string;
  created_at: Timestamp;
  last_used_at: Timestamp | null;
}

export interface ItemRow {
  id: string;
  list_id: string;
  text: string;
  created_by: ActorRef;
  created_at: Timestamp;
  purchase: Purchase | null;
  details?: string;
  due_at?: Timestamp | null;
  status?: ItemStatus;
  claimed_by?: ActorRef | null;
  claimed_at?: Timestamp | null;
  completion?: Completion | null;
  archived_at?: Timestamp | null;
  position?: number | null;
  status_note?: string | null;
  status_note_at?: Timestamp | null;
  text_by?: "person" | "agent" | "outsider";
  /** SPEC 16.2: an outsider's item (a feedback task) no writer has accepted yet. */
  pending_review?: boolean;
  /** SPEC 26.10: brought back by a restock routine, held until a writer adds it back. */
  proposed_by?: { routine_id: string; routine_name: string; name_by: "person" | "agent" | "server"; note: string } | null;
  /** SPEC 30.4: values by field id, and who set each ("p" a person, "a" an agent). */
  fieldValues?: Record<string, { v: number | string; b: "p" | "a" }>;
  /** SPEC 43: attached place (name, address, lat, lng). */
  place?: Place | null;
  spam_at?: Timestamp | null;
  spam_by?: SpamBy | null;
}

export interface EntryRow {
  id: string;
  item_id: string;
  list_id: string;
  status: "listed" | "suggested" | "rejected";
  author: ActorRef;
  title: string;
  description: string;
  product_url: string | null;
  kind?: EntryKind;
  links?: string[];
  buy_url: string | null;
  image_url: string | null;
  retailer: string;
  coupon_code: string | null;
  deal_starts_at: Timestamp | null;
  deal_ends_at: Timestamp | null;
  created_at: Timestamp;
  updated_at: Timestamp;
  promoted_by: ActorRef | null;
  promoted_at: Timestamp | null;
  spam_at?: Timestamp | null;
  spam_by?: SpamBy | null;
  /** SPEC 36: files, with their bytes and who added them. */
  files?: FileRow[];
}

export interface FileRow extends Omit<Attachment, "url"> {
  bytes: Uint8Array;
  by: ActorRef;
}

export interface CommentRow extends Comment {
  spam_at?: Timestamp | null;
  spam_by?: SpamBy | null;
}

/** SPEC 13: a claim link. Unclaimed lists are held by a hidden placeholder user until someone keeps them. */
export interface ClaimRow {
  token: string;
  list_id: string;
  kind: "unclaimed" | "handover";
  agent_name: string;
  /** Handover: the owner handing the list over. */
  from_user_id: string | null;
  expires_at: Timestamp;
  used_by: string | null;
}

/** SPEC 14.2 */
export interface SkillRow {
  id: string;
  user_id: string;
  name: string;
  title: string;
  description: string;
  body: string;
  enabled: boolean;
  created_at: Timestamp;
  updated_at: Timestamp;
}

/** User-saved custom list template (`tpl_...`). */
export interface CustomTemplateRow {
  slug: string;
  version: number;
  owner_id: string;
  name: string;
  tagline: string;
  visibility: ListVisibility;
  format: ListFormat;
  theme: string | null;
  group_by: string | null;
  reactions: string[] | null;
  fields: MiniappBlueprintField[];
  routines: MiniappBlueprintRoutine[];
  seed_items?: MiniappBlueprintSeedItem[];
  install_count: number;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface FeedbackVerificationRow {
  attempt_id: string;
  email: string;
  code: string;
  attempts: number;
  expires: number;
  kind: "bug" | "expectation" | "request";
  text: string;
  expected: string | null;
  about: string | null;
  list: string | null;
}

export interface Store {
  users: UserRow[];
  sessions: Map<string, string>; // token -> user id
  codes: Map<string, { code: string; attempts: number; expires: number; attempt_id?: string }>;
  lists: ListRow[];
  members: MemberRow[];
  agents: AgentRow[];
  items: ItemRow[];
  entries: EntryRow[];
  prices: PriceRow[];
  /** SPEC 12.1: never shown to anyone who cannot write the list. */
  questions: Question[];
  /** SPEC 33 (mock): who left which list, for Activity's member.left. */
  departures: Array<{ list_id: string; handle: string; at: string }>;
  comments: CommentRow[];
  events: WantEvent[];
  reports: Array<{ target_type: string; target_id: string; reason: string; created_at: Timestamp }>;
  /** SPEC 16.1: what POST /feedback received (mock only keeps it to test against). */
  /** SPEC 16.2: the list feedback lands on (set by the admin on the server). */
  feedback_list: string | null;
  feedback: Array<{ id: string; kind: string; text: string; expected: string | null; about: string | null; list: string | null; created_at: Timestamp; item_id?: string | null }>;
  feedbackVerifications: Map<string, FeedbackVerificationRow>;
  claims: ClaimRow[];
  skills: SkillRow[];
  /** SPEC 23: page views (route pattern, referring host, tag, signed in). */
  visits: Array<{ at: Timestamp; path: string; ref_host: string; tag: string | null; signed_in: boolean }>;
  /** Events of a type the web doesn't know, for GET /me/activity (a newer server can add types): seeded to test against. */
  unknownEvents: Array<{ type: string; list_id: string; at: Timestamp; by: ActorRef }>;
  /** SPEC 28. */
  reactions: ReactionRow[];
  /** SPEC 30.11: links between items on one list, one pair each (a < b). */
  relations: Array<{ list_id: string; a: string; b: string }>;
  /** SPEC 28.4: item.reacted and entry.reacted, as /me/activity reads them. */
  reactionLog: Array<{ type: "item.reacted" | "entry.reacted"; list_id: string; item_id: string; entry_title?: string; by: ActorRef; at: Timestamp; choice: string | null; previous: string | null }>;
  /** User-saved custom templates (`tpl_...`). */
  customTemplates: CustomTemplateRow[];
}

let counter = 0;
const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";

/** Short random-looking id with a type prefix, e.g. `lst_k3m9q2`. */
export function newId(prefix: string): string {
  counter += 1;
  let out = "";
  for (let i = 0; i < 10; i++) out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return `${prefix}_${out}`;
}

export function randomToken(len = 32): string {
  let out = "";
  for (let i = 0; i < len; i++) out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return out;
}

export function emptyStore(): Store {
  return {
    users: [],
    sessions: new Map(),
    codes: new Map(),
    lists: [],
    members: [],
    agents: [],
    items: [],
    entries: [],
    prices: [],
    questions: [],
    departures: [],
    comments: [],
    events: [],
    reports: [],
    feedback: [],
    feedback_list: null,
    feedbackVerifications: new Map(),
    claims: [],
    skills: [],
    visits: [],
    unknownEvents: [],
    reactions: [],
    relations: [],
    reactionLog: [],
    customTemplates: [],
  };
}

export type { EventType };
