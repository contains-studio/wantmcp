/**
 * Pages for people with a particular job to get done (/for/<slug>). Each page is static data in
 * content/personas/<slug>.ts: a short intro and three sample lists, one per format.
 *
 * Writing rules (the persona test checks what it can):
 * - Address the job, not the person. Never assume or state anything about the reader's faith,
 *   health, disability, money or family. No stereotypes.
 * - Only claim what the product does: agents add products, prices, updates, files and sourced answers
 *   when someone asks them (or a schedule the person set up runs them). Routines can remind on due
 *   dates, watch posted prices and stock, run web searches on the person's Exa key, or wake a routine
 *   agent on their own AI API key; the service still never buys, books or pays. Visitors can read
 *   public lists; they cannot claim gifts or comment. Every new list starts private (shopping too,
 *   since 25 Nov 2026); its owner can make it public.
 * - US terms, USD prices, invented stores and products, example.com/example.org links.
 */
import type { SampleListSpec } from "./samples";

export type PersonaGroup =
  | "deals"
  | "gifts"
  | "home"
  | "school"
  | "moving"
  | "hobbies"
  | "events"
  | "sharing"
  | "delegating"
  | "work"
  | "research"
  | "agents"
  | "publishing"
  | "anywhere"
  | "compare";

export const PERSONA_GROUPS: Record<PersonaGroup, string> = {
  deals: "Deals and big purchases",
  gifts: "Gifts and holidays",
  home: "Home and family",
  school: "School and study",
  moving: "Moving and home projects",
  hobbies: "Hobbies and repairs",
  events: "Trips, weddings and events",
  sharing: "Friends and AI agents",
  delegating: "Handing off the legwork",
  work: "Work and small organizations",
  research: "Research and fact-checking",
  agents: "For people who build with agents",
  publishing: "Publishing and communities",
  anywhere: "Shopping from wherever you are",
  compare: "Compared with other tools",
};

export interface Persona {
  /** URL slug: lowercase words joined by hyphens. */
  slug: string;
  /** Display order, starting at 1. */
  order: number;
  group: PersonaGroup;
  /** The sample the page opens on: the kind of list its headline is about. Shopping when absent. */
  opens?: "shopping" | "tasks" | "research";
  /** The page title, 25 to 60 characters, without the site name. */
  title: string;
  /** The meta description, 110 to 160 characters. */
  description: string;
  /** The page heading. */
  h1: string;
  /** One or two short sentences under the heading. */
  intro: string;
  /** A short label for the index page, 2 to 6 words. */
  label: string;
  /**
   * The home page's card under the label (owner, 29 Nov 2026): one short concrete line, at most 48 characters, never
   * the label again ("You, Sam and both your agents"). Every page in the index has one.
   */
  card?: string;
  /** False keeps the page out of search engines (noindex) until the owner confirms it. */
  index: boolean;
  /** One sample list per format, each with at least three wants. */
  lists: { shopping: SampleListSpec; tasks: SampleListSpec; research: SampleListSpec };
  /** The page's address when it is not /for/<slug> (the comparison pages live under /compare). */
  path?: string;
  /** A page written for a question people type into a search box: see Guide. */
  guide?: Guide;
  /** Practical instructions for using this sample, without a third-party comparison. */
  howTo?: {
    questions: Array<{ q: string; a: string }>;
    /** A request that works with a private copy of the primary sample. */
    prompt: string;
    /** Other indexed examples that help with the next step, in reading order. */
    related: string[];
  };
}

/**
 * A guide: a /for page that also answers the questions people type, names other products and says when each is the
 * better choice. Rules (the persona test checks what it can):
 * - Every fact about another product is a link to that product's own page saying so, opened and read on `checked`.
 *   What could not be read there is left out.
 * - Every fact about us is something the product does today.
 * - One part says when the other tool is the better choice ("Use Todoist when"). With to-do apps and project tools we
 *   are the other choice and say so plainly; with AI apps (Claude, ChatGPT) we are something used with them.
 * - Short: an answer is two or three lines on a phone, a row is a few words and one line.
 */
export interface Guide {
  /** The first screen's one action. */
  action: GuideAction;
  /** The day every fact about another product was checked against the page it links to: "28 Nov 2026". */
  checked: string;
  sections: GuideSection[];
  /** The page's last step, as an instruction. */
  next: { h: string; line: string; primary: GuideAction; secondary?: GuideAction };
}

/** A button. `to` is a path on this site; "/app/new" goes through sign-in for someone signed out. */
export interface GuideAction {
  label: string;
  to: string;
}

/**
 * One question and its answer. `a` and each row's line may hold links as `[words](address)`: an address on this site
 * starts with "/", anything else is a source on another product's own site.
 */
export interface GuideSection {
  /** The heading: a question as people type it, or "Use <the other tool> when". */
  q: string;
  /** Two or three short lines. */
  a?: string;
  /** Short paired rows: a few words in bold, then one line. */
  rows?: Array<[lead: string, line: string]>;
}

/** Where a page lives: /for/<slug> unless it has an address of its own. */
export function personaPath(p: Pick<Persona, "slug" | "path">): string {
  return p.path ?? `/for/${p.slug}`;
}

/** Only slug filenames publish pages. A local editor or sync copy must not publish a second URL. */
export function isPersonaFile(filename: string): boolean {
  return /^[a-z0-9]+(-[a-z0-9]+)*\.ts$/.test(filename);
}

/** Follow editorial links in both directions. Fill any gaps with nearby examples in the same group. */
export function relatedPersonas(page: Persona, pages: Persona[]): Persona[] {
  const others = pages.filter((p) => p.index && p.slug !== page.slug);
  if (page.guide) return others.filter((p) => p.guide);
  if (page.howTo) {
    return page.howTo.related.flatMap((slug) => others.filter((p) => p.slug === slug));
  }
  const inbound = others.filter((p) => p.howTo?.related.includes(page.slug));
  const nearby = others.sort((a, b) => Math.abs(a.order - page.order) - Math.abs(b.order - page.order) || a.order - b.order);
  const peers = nearby.filter((p) => p.group === page.group);
  return [...new Set([...inbound, ...peers, ...nearby])].slice(0, 3);
}

const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;

/** A guide text cut into plain runs and links, in order. */
export function guideParts(text: string): Array<{ text: string; href?: string }> {
  const parts: Array<{ text: string; href?: string }> = [];
  let at = 0;
  for (const m of text.matchAll(LINK)) {
    if (m.index > at) parts.push({ text: text.slice(at, m.index) });
    parts.push({ text: m[1], href: m[2] });
    at = m.index + m[0].length;
  }
  if (at < text.length) parts.push({ text: text.slice(at) });
  return parts;
}

/** A guide text without its links' addresses (for structured data and lengths). */
export function guidePlain(text: string): string {
  return guideParts(text).map((p) => p.text).join("");
}

/** Every source a guide links to on another site, once each, in the order the page shows them. */
export function guideSources(g: Guide): string[] {
  const texts = g.sections.flatMap((s) => [s.a ?? "", ...(s.rows ?? []).map(([, line]) => line)]);
  return [...new Set(texts.flatMap((t) => guideParts(t).flatMap((p) => (p.href && !p.href.startsWith("/") ? [p.href] : []))))];
}
