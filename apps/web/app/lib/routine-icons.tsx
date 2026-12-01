/**
 * One icon per kind of routine (owner, 29 Nov 2026, approach A: "a grid of soft tiles, each a coloured rounded-square
 * icon"), so a routine looks the same everywhere: the home page's tiles, the New routine chooser and the routine cards.
 * A white line drawing on the kind's colour. Decoration only: always aria-hidden, the words beside it say what it is.
 */
import type { RoutineKind } from "./types";

type Icon = { color: string; paths: React.ReactNode };

const ICONS: Partial<Record<RoutineKind, Icon>> = {
  exa_search: {
    color: "#3d8cf0",
    paths: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="M20 20l-4.8-4.8" />
        <path d="M10.5 7.5v6M7.5 10.5h6" />
      </>
    ),
  },
  target_price: {
    color: "#2fb350",
    paths: (
      <>
        <path d="M3 12.5V4h8.5L21 13.5 13.5 21z" />
        <circle cx="7.5" cy="8" r="1.3" />
        <path d="M14 10v6m0 0l-2.3-2.3M14 16l2.3-2.3" />
      </>
    ),
  },
  countdown: {
    color: "#f08c00",
    paths: (
      <>
        <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
        <path d="M3.5 10h17M8 3v4M16 3v4" />
        <path d="M12 13v3l2 1.3" />
      </>
    ),
  },
  due_reminders: {
    color: "#ec5a50",
    paths: (
      <>
        <path d="M6 17V11a6 6 0 0112 0v6l1.5 2h-15z" />
        <path d="M10 21.5h4" />
      </>
    ),
  },
  restock: {
    color: "#21a9c4",
    paths: (
      <>
        <path d="M4 12a8 8 0 0113.7-5.6L20 9" />
        <path d="M20 4v5h-5" />
        <path d="M20 12a8 8 0 01-13.7 5.6L4 15" />
        <path d="M4 20v-5h5" />
      </>
    ),
  },
  agent_check: {
    color: "#a64fe0",
    paths: (
      <>
        <path d="M4 5.5h16v10H10l-4.5 4v-4H4z" />
        <path d="M8.5 10.5l2.2 2.2 4.8-4.7" />
      </>
    ),
  },
  new_items: {
    color: "#e8559a",
    paths: (
      <>
        <path d="M5 6h9M5 11h9M5 16h5" />
        <circle cx="17.5" cy="16.5" r="4" />
        <path d="M17.5 14.5v4M15.5 16.5h4" />
      </>
    ),
  },
  list_changes: {
    color: "#7c7c84",
    paths: (
      <>
        <path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1" />
        <path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" />
      </>
    ),
  },
  weekly_summary: {
    color: "#d9a400",
    paths: (
      <>
        <rect x="4.5" y="3.5" width="15" height="17" rx="2.5" />
        <path d="M8 8h8M8 12h8M8 16h5" />
      </>
    ),
  },
  field_watch: {
    color: "#0d9488",
    paths: (
      <>
        <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" />
        <circle cx="12" cy="12" r="2.8" />
      </>
    ),
  },
  back_in_stock: {
    color: "#16a34a",
    paths: (
      <>
        <path d="M4.5 9.5L12 5l7.5 4.5v7L12 21l-7.5-4.5z" />
        <path d="M4.5 9.5L12 14l7.5-4.5" />
        <path d="M12 14v7" />
        <path d="M9.2 8.2l2.2 1.5 3.6-2.8" />
      </>
    ),
  },
  price_drop: {
    color: "#e06324",
    paths: (
      <>
        <path d="M4 7l6 6 3.5-3.5L20 16" />
        <path d="M15 16h5v-5" />
      </>
    ),
  },
  list_watch: {
    color: "#5b6be1",
    paths: (
      <>
        <path d="M4 12h3.5l2-5 3 10 2-5H20" />
      </>
    ),
  },
};

/** The routine's icon; nothing for a kind this build doesn't know (its name and status still say what it is). */
export function RoutineIcon({ kind, size = 44, className = "" }: { kind: RoutineKind | (string & {}); size?: number; className?: string }) {
  const icon = ICONS[kind as RoutineKind];
  if (!icon) return null;
  const glyph = Math.round(size * 0.55);
  return (
    <span aria-hidden="true" className={`routine-icon ${className}`} style={{ width: size, height: size, borderRadius: Math.round(size * 0.27), background: icon.color }}>
      <svg width={glyph} height={glyph} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
        {icon.paths}
      </svg>
    </span>
  );
}

/**
 * Every kind's name and one line, in the home page's words (owner, 29 Nov 2026: "Keep the headlines to 2 words… Should
 * just be Find Options, Get Notifications etc"). One place, so the home page, the chooser, the cards and Notifications
 * can't drift apart.
 */
export const ROUTINE_KINDS: Partial<Record<RoutineKind, { name: string; line: string }>> = {
  exa_search: { name: "Find options", line: "Searches the web on a schedule you set." },
  target_price: { name: "Watch prices", line: "Alerts you at your target price." },
  countdown: { name: "Count down", line: "Shows the last day to order each thing." },
  due_reminders: { name: "Get reminders", line: "A few days before something is due." },
  restock: { name: "Restock essentials", line: "Puts things back after you buy them." },
  agent_check: { name: "Agent checks", line: "Rechecks old prices and stuck wants." },
  new_items: { name: "Get notifications", line: "When someone adds to the list." },
  list_changes: { name: "Send changes", line: "To your own tools and automations." },
  weekly_summary: { name: "Weekly summary", line: "Once a week, what changed on your lists." },
  field_watch: { name: "Watch a field", line: "Alerts you when an item's field matches a rule." },
  back_in_stock: { name: "Back in stock", line: "Alerts when a sold-out item returns." },
  price_drop: { name: "Price drops", line: "Alerts when a price drops or rises." },
  list_watch: { name: "Watch activity", line: "Alerts on list activity you pick." },
};

/** A kind's two-word name; null for one this build doesn't know. */
export const kindName = (kind: string): string | null => ROUTINE_KINDS[kind as RoutineKind]?.name ?? null;

/** The home page's tiles, in this order. */
const HOME_ORDER: RoutineKind[] = ["exa_search", "target_price", "countdown", "due_reminders", "restock", "agent_check", "new_items", "list_changes"];
export const ROUTINE_TILES: Array<{ kind: RoutineKind; title: string; line: string }> = HOME_ORDER.map((kind) => ({ kind, title: ROUTINE_KINDS[kind]!.name, line: ROUTINE_KINDS[kind]!.line }));
