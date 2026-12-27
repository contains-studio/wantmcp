import { Sticker } from "~/components/Sticker";
import { useContext } from "react";
import { useFetcher } from "react-router";
import { HeadingBase, headingTag } from "./preview";
import { dealState, discountPercent, formatMoney, plural } from "~/lib/format";
import { useNow } from "~/lib/hooks";
import type { Comment, Entry, PriceObservation } from "~/lib/types";
import { ActorTag } from "./ActorTag";
import { CommentForm, CommentList } from "./Comments";
import { ReactionRow } from "./Reactions";
import { CopyButton } from "./CopyButton";
import { ExtLink } from "./ExtLink";
import { PriceSparkline, PriceTable } from "./PriceHistory";
import { ProductImage } from "./ProductImage";
import { LOWEST_VERIFIED_NOTE } from "~/lib/prices";
import { ReportMenuItem } from "./Report";
import { Menu, MenuRemove, MenuSpam, MenuSub } from "./Actions";
import { Provenance } from "./Provenance";
import { Time } from "./Time";
import { AddFileMenuItem, EntryFiles, useEntryFiles } from "./EntryFiles";
import { EntryForm, PostPrice } from "./WriteTools";

export function PriceBlock({ price, size = "lg" }: { price: PriceObservation | null; size?: "lg" | "md" }) {
  if (!price) return <p className="text-sm text-ink-3">No price yet</p>;
  const pct = discountPercent(price);
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span className={`price ${size === "lg" ? "text-[2rem]" : "text-[1.45rem]"}`}>{formatMoney(price.price, price.currency)}</span>
      {pct !== null && (
        <>
          <span className="price-was text-[0.95rem]">
            <span className="sr-only">was </span>
            {formatMoney(price.original_price, price.currency)}
          </span>
          <span className="save">−{pct}%<span className="sr-only"> off</span></span>
        </>
      )}
    </div>
  );
}

export function DealBadge({ entry }: { entry: Pick<Entry, "deal_starts_at" | "deal_ends_at"> }) {
  const now = useNow();
  const d = dealState(entry.deal_starts_at, entry.deal_ends_at, now);
  if (!d) return null;
  const cls = d.tone === "ending" ? "chip chip-warn" : d.tone === "live" ? "chip chip-live" : "chip";
  return (
    <span className={cls}>
      {d.tone === "ending" && <span aria-hidden="true">⏱</span>}
      {d.label}
    </span>
  );
}

export interface EntryCardProps {
  entry: Entry;
  prices: PriceObservation[] | null;
  comments: Comment[];
  isLowest: boolean;
  /** The chip's words when this is the lowest: "Lowest", or "Lowest verified" when a cheaper unverified price exists. */
  lowestText?: "Lowest" | "Lowest verified";
  boughtThis: boolean;
  itemPurchased: boolean;
  canWrite: boolean;
  /** May edit or remove this entry (its author, their own person, or the list owner). */
  canEdit?: boolean;
  canDeleteComment: (c: Comment) => boolean;
  eagerImage?: boolean;
  /** Carries the #ent_… anchor. False where another element (the Sheet row) holds it. */
  anchor?: boolean;
}

/** One product found for an item. Price first, then deal details, then who found it. */
export function EntryCard({ entry, prices, comments, isLowest, lowestText = "Lowest", boughtThis, itemPurchased, canWrite, canEdit, canDeleteComment, eagerImage, anchor = true }: EntryCardProps) {
  const now = useNow();
  const cur = entry.current_price;
  const titleId = `${entry.id}-title${anchor ? "" : "-detail"}`;
  const H3 = headingTag(useContext(HeadingBase), 2);
  const files = useEntryFiles(entry, canWrite);
  return (
    <article
      {...files.dropProps}
      id={anchor ? entry.id : undefined}
      aria-labelledby={titleId}
      // Opened under a row (anchor off), the photo stays about 200px beside the details on a wide screen, so the price and
      // who posted it are in view (review F11: a 548×411 photo pushed them below the fold).
      className={`entry-card card relative grid scroll-mt-24 content-start gap-3 p-3 ${
        anchor ? "grid-cols-[6.5rem_1fr] sm:grid-cols-1 sm:grid-rows-[auto_1fr_auto] sm:gap-0 sm:p-0" : "grid-cols-[6.5rem_1fr] sm:grid-cols-[12.5rem_1fr] sm:gap-4"
      } ${
        boughtThis ? "outline-2 outline-deal" : ""
      } ${isLowest && !itemPurchased ? "ring-1 ring-ink" : ""}`}
    >
      <div className={anchor ? "sm:p-3 sm:pb-0" : ""}>
        <ProductImage src={entry.image_url} alt={entry.title} eager={eagerImage} />
      </div>

      <div className={`flex min-w-0 flex-col gap-2 ${anchor ? "sm:p-4 sm:pt-3" : ""}`}>
        <div className="flex items-start justify-between gap-2">
          {/* The store in full, wrapping if it must (clean-eyes review T1: "HARBOR ELECT…"). */}
          <p className="min-w-0 break-words text-[0.78rem] font-semibold uppercase tracking-[0.06em] text-ink-3">{entry.retailer || "Retailer not given"}</p>
          {boughtThis ? (
            <span className="stamp shrink-0">Bought</span>
          ) : isLowest ? (
            <span className="lowest shrink-0" title={lowestText === "Lowest verified" ? LOWEST_VERIFIED_NOTE : undefined}>
              {lowestText}
            </span>
          ) : null}
        </div>

        <H3 id={titleId} className="font-sans text-[0.98rem] font-semibold leading-snug tracking-normal">
          {entry.product_url ? (
            <ExtLink href={entry.product_url} className="link tap-44 inline-block">
              {entry.title}
              <span className="sr-only"> (opens retailer site in a new tab)</span>
            </ExtLink>
          ) : entry.title}
        </H3>

        <PriceBlock price={cur} />
        <Provenance price={cur} author={entry.author} />

        {(entry.coupon_code || entry.deal_starts_at || entry.deal_ends_at) && (
          <div className="flex flex-wrap items-center gap-2">
            {entry.coupon_code && (
              <span className="coupon">
                <Sticker name="coupons-deals" size={23} />
                <span className="sr-only">Coupon code </span>
                {entry.coupon_code}
                <CopyButton text={entry.coupon_code} label="Copy" ariaLabel={`Copy coupon code ${entry.coupon_code}`} className="textlink-btn text-[0.75rem]" />
              </span>
            )}
            <DealBadge entry={entry} />
          </div>
        )}

        {entry.description && <p className="entry-desc line-clamp-3 text-[0.86rem] text-ink-2">{entry.description}</p>}

        {prices && prices.length > 1 && <PriceSparkline prices={prices} now={now} />}

        <div className="entry-meta flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.78rem] text-ink-3">
          <ActorTag actor={entry.author} />
          <Time ts={entry.created_at} />
          {entry.promoted_by && (
            <span>
              · promoted by {entry.promoted_by.kind === "agent" ? entry.promoted_by.name : entry.promoted_by.kind === "user" ? entry.promoted_by.handle : "a writer"}
            </span>
          )}
        </div>

        {/* SPEC 28.1: a shopping list reacts on the options agents found. */}
        {/* Opened under a Sheet row (anchor off), the row above already carries them. */}
        {anchor && <ReactionRow target={{ kind: "entry", id: entry.id, itemId: entry.item_id }} reactions={entry.reactions} buttons label={`Your reaction to “${entry.title}”`} />}
        <div className="mt-auto flex flex-wrap items-center gap-1 border-t border-line pt-2">
          {entry.buy_url && (
            <ExtLink href={entry.buy_url} className="btn-quiet">
              Buy<span className="sr-only"> {entry.title} (new tab)</span>
            </ExtLink>
          )}
          <span className="ml-auto flex items-center gap-1">
            {canWrite && !itemPurchased && <MarkBought itemId={entry.item_id} entryId={entry.id} />}
            <Menu label={`More actions for “${entry.title}”`}>
              {canWrite && (
                <MenuSub label="Post a new price" id={anchor ? `${entry.id}-price` : `${entry.id}-price-detail`}>
                  <PostPrice entry={entry} />
                </MenuSub>
              )}
              {canWrite && (
                <MenuSub label="Comment">
                  <CommentForm targetType="entry" targetId={entry.id} label="Comment on this product" />
                </MenuSub>
              )}
              <AddFileMenuItem files={files} />
              {canEdit && (
                <MenuSub label="Edit product">
                  <EntryForm itemId={entry.item_id} entry={entry} />
                </MenuSub>
              )}
              <ReportMenuItem type="entry" id={entry.id} author={entry.author} />
              {canEdit && <MenuSpam intent="mark-spam-entry" fields={{ entry_id: entry.id }} />}
              {canEdit && (
                <MenuRemove
                  intent="delete-entry"
                  fields={{ entry_id: entry.id }}
                  label="Remove product"
                  confirmText={`Remove “${entry.title}” from this item? Its price history and comments go too.`}
                />
              )}
            </Menu>
          </span>
        </div>
      </div>

      {/* Under the whole card, away from the product's picture. */}
      <EntryFiles files={files} className={`col-span-2 ${anchor ? "sm:col-span-1 sm:mx-4 sm:mb-3" : ""}`} />

      {((prices && prices.length > 1) || comments.length > 0) && (
        <div className={`entry-tools col-span-2 grid gap-1 border-t border-line pt-2 ${anchor ? "sm:col-span-1 sm:mx-4 sm:mb-4" : ""}`}>
          {prices && prices.length > 1 && (
            <details className="group">
              <summary className="textlink-btn gap-1.5 text-[0.8rem] no-underline">
                <span className="underline decoration-line-strong underline-offset-[3px]">{plural(prices.length, "price")} posted</span>
                <span aria-hidden="true" className="inline-block w-[0.6em] text-center transition group-open:rotate-90">
                  ›
                </span>
              </summary>
              <div className="mt-2">
                <PriceTable prices={prices} />
              </div>
            </details>
          )}
          {comments.length > 0 && (
            <details className="group">
              <summary className="textlink-btn gap-1.5 text-[0.8rem] no-underline">
                <Sticker name="comments" size={19} />
                <span className="underline decoration-line-strong underline-offset-[3px]">{plural(comments.length, "comment")}</span>
                <span aria-hidden="true" className="inline-block w-[0.6em] text-center transition group-open:rotate-90">
                  ›
                </span>
              </summary>
              <div className="mt-2 grid gap-3">
                <CommentList comments={comments} canDelete={canDeleteComment} />
                {canWrite && <CommentForm targetType="entry" targetId={entry.id} label="Comment on this product" />}
              </div>
            </details>
          )}
        </div>
      )}
    </article>
  );
}

/** "Bought this": the API copies the price and retailer from the entry. */
export function MarkBought({ itemId, entryId }: { itemId: string; entryId?: string }) {
  const fetcher = useFetcher();
  return (
    <fetcher.Form method="post">
      <input type="hidden" name="intent" value="purchase" />
      <input type="hidden" name="item_id" value={itemId} />
      {entryId && <input type="hidden" name="entry_id" value={entryId} />}
      <button className="btn-quiet" disabled={fetcher.state !== "idle"}>
        <Sticker name="mark-bought" size={19} />
        {fetcher.state !== "idle" ? "Saving…" : entryId ? "Bought this" : "Mark bought"}
      </button>
    </fetcher.Form>
  );
}
