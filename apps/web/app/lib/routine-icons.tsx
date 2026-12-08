import { Sticker, type StickerName } from "~/components/Sticker";
import type { RoutineKind } from "./types";

const ICONS: Partial<Record<RoutineKind, StickerName>> = {
  exa_search: "find-options",
  target_price: "watch-prices",
  countdown: "countdown",
  due_reminders: "due-reminders",
  restock: "restock",
  agent_check: "agent-checks",
  new_items: "new-item-notifications",
  list_changes: "send-changes",
  notion_sync: "send-changes",
  weekly_summary: "weekly-summary",
  field_watch: "watch-field",
  back_in_stock: "restock",
  price_drop: "price-history",
  list_watch: "activity",
};

export function RoutineIcon({ kind, size = 44, className = "", matchCard = false }: { kind: RoutineKind | (string & {}); size?: number; className?: string; matchCard?: boolean }) {
  const name = ICONS[kind as RoutineKind];
  if (!name) return null;
  if (matchCard) {
    return (
      <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 40 40" className={`sticker routine-icon ${className}`}>
        <use href={`/stickers/${name}.svg#sticker`} width="40" height="40" />
      </svg>
    );
  }
  return <Sticker name={name} size={size} className={`routine-icon ${className}`} />;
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
  notion_sync: { name: "Sync with Notion", line: "Keep a Notion database or page in sync." },
  weekly_summary: { name: "Weekly summary", line: "Once a week, what changed on your lists." },
  field_watch: { name: "Watch a field", line: "Alerts you when an item's field matches a rule." },
  back_in_stock: { name: "Back in stock", line: "Alerts when a sold-out item returns." },
  price_drop: { name: "Price drops", line: "Alerts when a price drops or rises." },
  list_watch: { name: "Watch activity", line: "Alerts on list activity you pick." },
};

/** A kind's two-word name; null for one this build doesn't know. */
export const kindName = (kind: string): string | null => ROUTINE_KINDS[kind as RoutineKind]?.name ?? null;

/** The home page's tiles, in this order. */
const HOME_ORDER: RoutineKind[] = ["exa_search", "target_price", "countdown", "due_reminders", "restock", "agent_check", "new_items", "list_changes", "notion_sync"];
export const ROUTINE_TILES: Array<{ kind: RoutineKind; title: string; line: string }> = HOME_ORDER.map((kind) => ({ kind, title: ROUTINE_KINDS[kind]!.name, line: ROUTINE_KINDS[kind]!.line }));
