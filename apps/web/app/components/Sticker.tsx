import type { ComponentPropsWithoutRef } from "react";
import type { ListFormat } from "~/lib/types";

export type StickerName =
  | "account"
  | "activity"
  | "add-item"
  | "agent-checks"
  | "agent-keys"
  | "agent-preferences"
  | "agent-skill"
  | "camping-tent"
  | "claim-handover"
  | "comments"
  | "compare-options"
  | "connect-agent"
  | "countdown"
  | "coupons-deals"
  | "custom-fields"
  | "developer-api"
  | "due-reminders"
  | "email-delivery"
  | "example-lists"
  | "feedback"
  | "find-options"
  | "layouts-themes"
  | "mark-bought"
  | "needs-you"
  | "new-item-notifications"
  | "new-list"
  | "price-history"
  | "private-list"
  | "public-list"
  | "reactions"
  | "research-lists"
  | "restock"
  | "routines"
  | "run-history"
  | "search-lists"
  | "send-changes"
  | "share-invite"
  | "shopping-lists"
  | "sourced-answers"
  | "suggestions"
  | "task-lists"
  | "task-progress"
  | "templates"
  | "traffic"
  | "watch-field"
  | "watch-prices"
  | "weekly-summary";

export const formatSticker = {
  shopping: "shopping-lists",
  tasks: "task-lists",
  research: "research-lists",
} satisfies Record<ListFormat, StickerName>;

export function Sticker({ name, size = 40, className = "" }: { name: StickerName; size?: number; className?: string }) {
  return <img src={`/stickers/${name}.svg`} alt="" aria-hidden="true" width={size} height={size} className={`sticker ${className}`} />;
}

/** The visible words remain the heading's accessible name. */
export function StickerHeading({ sticker, children, className = "", ...props }: ComponentPropsWithoutRef<"h1"> & { sticker: StickerName }) {
  return (
    <h1 {...props} className={`sticker-title ${className}`}>
      <Sticker name={sticker} size={52} />
      <span>{children}</span>
    </h1>
  );
}
