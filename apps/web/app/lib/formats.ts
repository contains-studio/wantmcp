import type { ListFormat, ListSummary, ListVisibility } from "./types";

/**
 * What a list is for (SPEC 11.1). The format drives the wording, the forms, item status and
 * the default theme. Everything that differs between formats in the UI comes from here.
 */
export interface FormatInfo {
  format: ListFormat;
  label: string;
  /** One line for the picker. */
  blurb: string;
  /** Example uses, for the picker. */
  examples: string;
  item: string; // "want" / "task" / "question"
  items: string;
  entry: string; // "product" / "update" / "answer"
  entries: string;
  /** Past participle for a finished item: "bought" / "done" / "answered". */
  done: string;
  doneGroup: string;
  addItemTitle: string;
  addItemFirst: string;
  addItemHint: string;
  itemPlaceholder: string;
  detailsPlaceholder: string;
  /** The light prompt after adding an item: what an agent would need. */
  detailsPrompt: string;
  addEntryLabel: string;
  waiting: string;
  waitingWriter: string;
  /** The theme used when the owner hasn't picked one. */
  defaultTheme: string;
  defaultVisibility: ListVisibility;
  /** Themes that suit the format (the picker offers them first); `sheet` is shopping-only. */
  suits: string[];
}

export const FORMATS: Record<ListFormat, FormatInfo> = {
  shopping: {
    format: "shopping",
    label: "Shopping",
    blurb: "Things to buy. Agents find products with prices and coupons.",
    examples: "Black Friday, gifts, a new apartment",
    item: "want",
    items: "wants",
    entry: "product",
    entries: "products",
    done: "bought",
    doneGroup: "Bought",
    addItemTitle: "Add something you want",
    addItemFirst: "Add the first thing you want",
    addItemHint: "Describe it in your own words. Your agents read this and go shopping.",
    // Short enough to show whole in a phone-width box (clean-eyes review F8: cut at "apartmen").
    itemPlaceholder: "e.g. A quiet dehumidifier",
    detailsPlaceholder: "Sizes, colors, must-haves, where to ship…",
    detailsPrompt: "Budget, size, color, where to ship",
    addEntryLabel: "Add a product",
    waiting: "Nothing found yet.",
    waitingWriter: "Waiting for an agent to find something. Ask one of your connected agents to shop for this.",
    defaultTheme: "sheet",
    defaultVisibility: "private",
    suits: ["sheet", "board", "tracker", "gallery"],
  },
  tasks: {
    format: "tasks",
    label: "Tasks",
    blurb: "Things to get done. Agents take them on and post updates.",
    examples: "Moving, planning a trip, paperwork",
    item: "task",
    items: "tasks",
    entry: "update",
    entries: "updates",
    done: "done",
    doneGroup: "Done",
    addItemTitle: "Add a task",
    addItemFirst: "Add the first task",
    addItemHint: "Say what needs doing. Your agents read this as your instructions.",
    itemPlaceholder: "e.g. Get three moving quotes",
    detailsPlaceholder: "Context, constraints, who to contact, what done looks like…",
    detailsPrompt: "Where, by when, who to contact",
    addEntryLabel: "Post an update",
    waiting: "No updates yet.",
    waitingWriter: "No updates yet. Ask one of your connected agents to take this on.",
    defaultTheme: "today",
    defaultVisibility: "private",
    suits: ["agenda", "calendar", "board", "sections", "today", "heat"],
  },
  research: {
    format: "research",
    label: "Research",
    blurb: "Questions to answer. Agents answer with sources.",
    examples: "Before a big purchase, a trip, a decision",
    item: "question",
    items: "questions",
    entry: "answer",
    entries: "answers",
    done: "answered",
    doneGroup: "Answered",
    addItemTitle: "Ask a question",
    addItemFirst: "Ask the first question",
    addItemHint: "Ask it plainly. Add what you already know so agents don't repeat it.",
    itemPlaceholder: "e.g. Is a heat pump worth it?",
    detailsPlaceholder: "What you already know, sources to check, how detailed the answer should be…",
    detailsPrompt: "What you already know, how detailed",
    addEntryLabel: "Post an answer",
    waiting: "No answers yet.",
    waitingWriter: "No answers yet. Ask one of your connected agents to research this.",
    defaultTheme: "doc",
    defaultVisibility: "private",
    suits: ["doc", "sections", "board"],
  },
};

export function formatOf(list: Pick<ListSummary, "format"> | null | undefined): ListFormat {
  const f = list?.format;
  return f === "tasks" || f === "research" ? f : "shopping";
}

export function visibilityOf(list: Pick<ListSummary, "visibility"> | null | undefined): ListVisibility {
  return list?.visibility === "private" ? "private" : "public";
}

export function formatInfo(list: Pick<ListSummary, "format"> | null | undefined): FormatInfo {
  return FORMATS[formatOf(list)];
}

/** Titles for iOS/external layouts preserved across web settings edits (`BoardLook.swift`). */
export const EXTERNAL_LAYOUT_TITLES: Record<string, string> = {
  groceries: "Groceries",
  orders: "Orders and returns",
  renewals: "Renewals",
  compare: "Compare",
  map: "Map",
  shelf: "Things I own",
};

/** List kind labels by layout slug (`BoardLook.kinds` in `BoardLook.swift`). */
export const LOOK_KINDS: Record<string, string> = {
  groceries: "Groceries",
  renewals: "Subscriptions",
  orders: "Orders",
  compare: "Compare",
  shelf: "Things I own",
  map: "Places",
};

export interface ListCountWords {
  done: string;
  doneGroup: string;
  open: string;
  one: string;
  many: string;
  empty?: string;
}

/** Custom count words by layout slug (`BoardLook.countWords` in `BoardLook.swift`). */
export const LOOK_COUNT_WORDS: Record<string, ListCountWords> = {
  map: {
    done: "been there",
    doneGroup: "Been there",
    open: "to go",
    one: "place",
    many: "places",
    empty: "No places yet",
  },
};

const DRESSING_ONLY_SLUGS = new Set([
  "hanukkah",
  "black-friday",
  "cyber-monday",
  "chanukah",
  "christmas",
  "kwanzaa",
  "new-year",
  "valentines",
  "halloween",
  "birthday",
  "ocean",
  "forest",
  "clay",
  "mono",
  "citrus",
  "plum",
  "rose",
  "slate",
  "sand",
  "mint",
  "ember",
  "lagoon",
]);

/** Extract the stored layout slug (`board`, `map`, `calendar`) from a theme slug, or null for dressing-only/default/empty. */
export function layoutSlugOf(themeSlug: string | null | undefined): string | null {
  const raw = (themeSlug ?? "").trim().toLowerCase();
  if (!raw) return null;
  const parts = raw.split("--");
  const first = parts[0] === "checklist" ? "today" : (parts[0] ?? "");
  if (!first || first === "default") return null;
  if (parts.length === 1 && (DRESSING_ONLY_SLUGS.has(first) || first.startsWith("c-"))) return null;
  if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(first)) return null;
  return first;
}

/** Human-readable title for a preserved external/iOS layout slug (`BoardLook.title`). */
export function externalLayoutTitle(slug: string): string {
  if (slug in EXTERNAL_LAYOUT_TITLES) return EXTERNAL_LAYOUT_TITLES[slug]!;
  if (slug === "today") return "Checklist";
  return slug
    .split("-")
    .filter(Boolean)
    .map((w) => w[0]!.toUpperCase() + w.slice(1))
    .join(" ");
}

/** Shared list kind label from a list's stored theme slug (`BoardLook.kind`), or null for default format wording. */
export function listKind(list: Pick<ListSummary, "theme"> | null | undefined): string | null {
  const layout = layoutSlugOf(list?.theme);
  return layout ? (LOOK_KINDS[layout] ?? null) : null;
}

/** Shared item count words from a list's theme and format (`BoardLook.countWords`). */
export function listCountWords(list: Pick<ListSummary, "format" | "theme"> | null | undefined): ListCountWords {
  const layout = layoutSlugOf(list?.theme);
  if (layout && LOOK_COUNT_WORDS[layout]) return LOOK_COUNT_WORDS[layout]!;
  const fi = formatInfo(list);
  return {
    done: fi.done,
    doneGroup: fi.doneGroup,
    open: "open",
    one: fi.item,
    many: fi.items,
  };
}
