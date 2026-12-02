import { productsOf } from "~/lib/routines";
import { useContext, useEffect, useRef, useState } from "react";
import { useFetcher } from "react-router";
import { useBoardDrag } from "~/components/BoardDrag";
import { applyMove, columnMove, columnOf, moveForm, type ColumnMove } from "~/lib/board";
import { applyOptimisticOrder } from "~/lib/reorder";
import { PreviewContext } from "~/components/preview";
import { DueChip } from "~/components/ItemWork";
import { ReactionMark } from "~/components/Reactions";
import { CardFields, FieldsContext } from "~/components/Fields";
import { fieldName } from "~/lib/fields";
import { adderMark, oneAdder } from "~/lib/cards";
import { Time } from "~/components/Time";
import { ChecklistBox, type ItemWithEntries } from "~/components/ListView";
import { agentHue, formatMoney, plural } from "~/lib/format";
import type { FormatInfo } from "~/lib/formats";
import type { ActorRef } from "~/lib/types";

type Kind = "sections" | "heat" | "board" | "gallery";

/**
 * A compact index of a list's items, used by the Sections, Heat and (for tasks and research)
 * Board layouts. Each row, bar or card links to the item's own #itm_ anchor; the full item
 * opens in a panel (`.ix-panel`, shown with :target, so it works without JavaScript).
 * Group names are not headings: the page keeps the same heading order in every theme.
 */
export function ItemIndex({
  kind,
  items,
  fi,
  isWriter,
  isDone,
  ownerHandle,
  onList = false,
}: {
  kind: Kind;
  items: ItemWithEntries[];
  fi: FormatInfo;
  isWriter: boolean;
  isDone: (i: ItemWithEntries) => boolean;
  ownerHandle?: string;
  /** The viewer is the list's owner or a member. */
  onList?: boolean;
}) {
  useEscapeCloses();
  const preview = useContext(PreviewContext);
  const { groupBy } = useContext(FieldsContext);
  // Dragging a card to another column (lib/board.ts, components/BoardDrag.ts): writers, tasks and research, on the
  // Board and Sections looks. The move shows at once; if the server refuses, the card goes back with its words.
  // Within-group priority reordering also works on shopping Sections.
  const canMove = isWriter && !preview && fi.format !== "shopping" && (kind === "board" || kind === "sections");
  const canReorder = isWriter && !preview && (kind === "board" || kind === "sections");
  const mover = useFetcher<{ ok?: boolean; error?: string }>();
  const reorderer = useFetcher<{ ok?: boolean; error?: string; item_ids?: string[] }>();
  const [moves, setMoves] = useState<Record<string, ColumnMove>>({});
  const [pendingOrders, setPendingOrders] = useState<string[][]>([]);
  const [moveError, setMoveError] = useState<string | null>(null);
  const [reorderError, setReorderError] = useState<string | null>(null);
  const moving = useRef<string | null>(null);
  const reordering = useRef(false);
  useEffect(() => {
    if (mover.state !== "idle" || !moving.current || !mover.data) return;
    const id = moving.current;
    moving.current = null;
    if (mover.data.error) setMoveError(mover.data.error);
    // Refused: back where it was. Done: the page's own data has it now.
    setMoves((m) => {
      const { [id]: _gone, ...rest } = m;
      return rest;
    });
  }, [mover.state, mover.data]);
  useEffect(() => {
    if (reorderer.state !== "idle" || !reordering.current || !reorderer.data) return;
    reordering.current = false;
    if (reorderer.data.error) setReorderError(reorderer.data.error);
    setPendingOrders([]);
  }, [reorderer.state, reorderer.data]);
  items = pendingOrders
    .reduce((acc, ids) => applyOptimisticOrder(acc, ids), items)
    .map((i) => (moves[i.id] ? applyMove(i, moves[i.id]!) : i));
  const boardRef = useRef<HTMLElement>(null);
  const dragging = useBoardDrag(boardRef, {
    enabled: canReorder,
    canCrossColumn: canMove,
    onDrop: (itemId, key) => {
      if (!canMove) return;
      const item = items.find((i) => i.id === itemId);
      const move = columnMove(key, groupBy);
      if (!item || !move || columnOf(item, groupBy) === key) return;
      setMoveError(null);
      moving.current = itemId;
      setMoves((m) => ({ ...m, [itemId]: move }));
      mover.submit(moveForm(itemId, move), { method: "post" });
    },
    onReorder: (_groupKey, itemIds) => {
      setReorderError(null);
      setPendingOrders((prev) => [...prev, itemIds]);
      reordering.current = true;
      reorderer.submit({ intent: "reorder-items", item_ids: JSON.stringify(itemIds) }, { method: "post" });
    },
  });
  const dropKey = (key: string) =>
    canMove ? (columnMove(key, groupBy) ? key : undefined) : canReorder && key !== "waiting" ? key : undefined;
  const dragError = moveError ?? reorderError;
  // Who added a card, only when it tells the reader something (lib/cards.ts).
  const sameAdder = oneAdder(items.map((i) => i.created_by));
  const markOf = (a: ActorRef) => adderMark(a, { ownerHandle, onList, oneAdder: sameAdder });
  const shopping = fi.format === "shopping";
  const statusOf = (i: ItemWithEntries) =>
    isDone(i) ? "done" : i.status === "waiting_on_owner" ? "waiting_on_owner" : shopping ? "open" : (i.status ?? "open");
  const waiting = items.filter((i) => statusOf(i) === "waiting_on_owner");
  const waitingName = isWriter ? "Waiting on you" : "Waiting on owner";
  const working = items.filter((i) => statusOf(i) === "in_progress");
  const open = items.filter((i) => statusOf(i) === "open");
  const done = items.filter((i) => statusOf(i) === "done");
  const names =
    fi.format === "tasks"
      ? { working: "In progress", open: "Open", done: "Done" }
      : fi.format === "research"
        ? { working: "In progress", open: "Open", done: "Answered" }
        : { working: "In progress", open: "Open", done: fi.doneGroup };
  const groups = [
    // SPEC 12.1: shown only when something is waiting.
    ...(waiting.length ? [{ key: "waiting", name: waitingName, items: waiting }] : []),
    ...(shopping ? [] : [{ key: "working", name: names.working, items: working }]),
    { key: "open", name: names.open, items: open },
    { key: "done", name: names.done, items: done },
  ];
  // Board keeps every column (an empty column is information); Sections hides empty groups.
  const byKey = (k: string) => groups.find((g) => g.key === k);
  // SPEC 30.9 phase 3: grouped by a choice field, one column (or section) per label in the field's order, then the
  // items without a value last (only when there are some: an always-empty "No stage" column says nothing).
  const fieldGroups = groupBy
    ? [
        ...groupBy.options.map((o, n) => ({ key: `f${n}`, name: o, items: items.filter((i) => i.fields?.[groupBy.key] === o) })),
        { key: "fnone", name: `No ${fieldName(groupBy.key).toLowerCase()}`, items: items.filter((i) => { const v = i.fields?.[groupBy.key]; return v === undefined || v === null || !groupBy.options.includes(String(v)); }) },
      ].filter((g) => g.key !== "fnone" || g.items.length > 0)
    : null;
  const shown = fieldGroups
    ? kind === "board"
      ? fieldGroups
      : fieldGroups.filter((g) => g.items.length > 0)
    : kind === "board"
      ? ([byKey("waiting"), byKey("open"), byKey("working"), byKey("done")].filter(Boolean) as typeof groups)
      : groups.filter((g) => g.items.length > 0);
  const addIn = fieldGroups ? shown[0]?.key : "open";

  if (kind === "gallery") {
    // Open first (what's waiting on you leads), then the done ones, dimmed, at the end.
    const ordered = [...waiting, ...working, ...open, ...done];
    return (
      <nav id={preview ? undefined : "list-index"} aria-label={`${fi.items[0].toUpperCase()}${fi.items.slice(1)}`} className="ix ix-gallery scroll-mt-24">
        <ol className="gal-grid">
          {ordered.map((item, i) => (
            <GalleryCard key={item.id} item={item} fi={fi} status={statusOf(item)} waitingName={waitingName} working={names.working} doneName={names.done} eager={i < 4} />
          ))}
        </ol>
      </nav>
    );
  }

  if (kind === "heat") {
    const ordered = [...waiting, ...working, ...open];
    return (
      <nav id={preview ? undefined : "list-index"} aria-label={`${fi.items[0].toUpperCase()}${fi.items.slice(1)}`} className="ix ix-heat scroll-mt-24">
        <ol className="ix-bars">
          {ordered.map((item, i) => (
            <li key={item.id} className="ix-bar" style={{ ["--i" as string]: i, ["--n" as string]: Math.max(ordered.length - 1, 1) }}>
              <a href={`#${item.id}`} className="ix-link">
                <span className="ix-title">{item.text}</span>
                <span className="ix-sub">
                  {statusOf(item) === "waiting_on_owner" && <span className="ix-pill">{waitingName}</span>}
                  {statusOf(item) === "in_progress" && <span className="ix-pill">{names.working}</span>}
                  {countLabel(item, fi)}
                  <ReactionMark reactions={item.reactions} />
                </span>
                <CardFields item={item} max={3} budget={44} />
              </a>
            </li>
          ))}
          {done.map((item) => (
            <li key={item.id} className="ix-bar is-done">
              <a href={`#${item.id}`} className="ix-link">
                <span className="ix-title">
                  <span className="sr-only">{fi.done[0].toUpperCase() + fi.done.slice(1)}: </span>
                  {item.text}
                </span>
                <span className="ix-sub">{countLabel(item, fi)}</span>
              </a>
            </li>
          ))}
        </ol>
        {items.length === 0 && <p className="ix-empty">{isWriter ? fi.addItemFirst : `No ${fi.items} yet.`}</p>}
      </nav>
    );
  }

  if (kind === "board") {
    return (
      <nav ref={boardRef} id={preview ? undefined : "list-index"} aria-label="Board" className={`ix ix-board scroll-mt-24 ${fieldGroups ? "is-by-field" : ""} ${canReorder ? "can-move" : ""}`}>
        {dragError && (
          <p className="form-error" role="alert">
            {dragError}
          </p>
        )}
        {/* On a phone the columns scroll sideways: each one is a tap away, with its count, in the board's own order;
            while a card is held, they are where it can be dropped. */}
        {!preview && (shown.filter((g) => g.items.length > 0).length > 1 || dragging) && <ColumnJumps groups={shown} dropKey={dropKey} all={!!dragging} />}
        <div className="ix-columns">
          {shown.map((g) => (
            <section key={g.key} id={preview ? undefined : `col-${g.key}`} data-drop={dropKey(g.key)} className={`ix-column is-${g.key} ${fieldGroups ? "is-field" : ""}`} aria-label={`${g.name}, ${g.items.length}`}>
              <p className="ix-column-head">
                <span>{g.name}</span> <span className="ix-count">{g.items.length}</span>
              </p>
              <ul className="ix-cards">
                {g.items.map((item) => (
                  <li key={item.id} data-drag={canReorder ? item.id : undefined} className={`ix-card ${g.key === "done" || (fieldGroups && statusOf(item) === "done") ? "is-done" : ""}`}>
                    <a href={`#${item.id}`} className="ix-link" draggable={canReorder ? false : undefined}>
                      <span className="ix-title">
                        {fieldGroups && statusOf(item) === "done" && <span className="sr-only">{names.done}: </span>}
                        {item.text}
                      </span>
                      {/* Grouped by a field, the columns no longer say the status: a card that is waiting or being worked on says so. */}
                      {fieldGroups && (statusOf(item) === "waiting_on_owner" || statusOf(item) === "in_progress") && (
                        <span className={`ix-status ${statusOf(item) === "waiting_on_owner" ? "is-warn" : ""}`}>{statusOf(item) === "waiting_on_owner" ? waitingName : names.working}</span>
                      )}
                      {/* SPEC 30.15: two values at most, then the latest update and when, so the board reads at a glance.
                          The column's own label is not said again on its cards. */}
                      <CardFields item={item} omit={groupBy?.key} />
                      {!shopping && <LatestUpdate item={item} />}
                      <span className="ix-foot">
                        <span className="ix-chips">
                          <DueChip due={item.due_at} done={g.key === "done"} />
                          <span className="ix-meta">{countLabel(item, fi)}</span>
                          <ReactionMark reactions={item.reactions} />
                        </span>
                        <Avatars actors={[item.claimed_by ?? null, markOf(item.created_by)]} />
                      </span>
                    </a>
                  </li>
                ))}
                {g.items.length === 0 && <li className="ix-none">Nothing here</li>}
              </ul>
              {isWriter && g.key === addIn && (
                <a href="#add-item" className="ix-add">
                  <span aria-hidden="true">+</span> {fi.addItemTitle}
                </a>
              )}
            </section>
          ))}
        </div>
      </nav>
    );
  }

  // Sections
  return (
    <nav ref={boardRef} id={preview ? undefined : "list-index"} aria-label={`${fi.items[0].toUpperCase()}${fi.items.slice(1)}`} className={`ix ix-sections scroll-mt-24 ${isWriter ? "" : "is-readonly"} ${canReorder ? "can-move" : ""}`}>
      {dragError && (
        <p className="form-error" role="alert">
          {dragError}
        </p>
      )}
      <div className="ix-table-head" aria-hidden="true">
        <span>Name</span>
        <span>{shopping ? "Found" : "Agent"}</span>
        <span>Due</span>
        <span>Status</span>
      </div>
      {shown.map((g) => (
        <details key={g.key} data-drop={dropKey(g.key)} open={g.key !== "done" || shown.length === 1} className={`ix-group is-${g.key} ${fieldGroups ? "is-field" : ""}`}>
          <summary className="ix-group-head">
            <span className="ix-chevron" aria-hidden="true" />
            <span>{g.name}</span> <span className="ix-count">{g.items.length}</span>
          </summary>
          <ul className="ix-rows">
            {g.items.map((item) => {
              const st = statusOf(item);
              const who = item.claimed_by ?? item.completion?.completed_by ?? null;
              return (
                <li key={item.id} data-drag={canReorder ? item.id : undefined} className={`ix-row ${st === "done" ? "is-done" : ""}`}>
                  {/* The one-tap tick is the writer's (named "Mark “…” done" by ChecklistBox); visitors read the Status column. */}
                  {isWriter && (
                    <span className="ix-tick">
                      <ChecklistBox
                        itemId={item.id}
                        text={item.text}
                        bought={st === "done"}
                        canWrite
                        shopping={shopping}
                        doneWord={fi.done}
                        waiting={st === "waiting_on_owner"}
                      />
                    </span>
                  )}
                  <a href={`#${item.id}`} className="ix-link" draggable={canReorder ? false : undefined}>
                    <span className="ix-title">{item.text}</span>
                    <span className="ix-meta">{countLabel(item, fi)}</span>
                    <ReactionMark reactions={item.reactions} />
                    <CardFields item={item} max={3} budget={34} omit={groupBy?.key} />
                  </a>
                  {/* Table cells on wide screens; on phones one line under the title, without the empty cells,
                      the bare count (the line above says it) or the status (the group says it). */}
                  <span className="ix-cells">
                    <span className={`ix-cell ix-who ${shopping ? "is-count" : ""} ${(shopping ? productsOf(item.entries).length : who) ? "" : "is-empty"}`}>
                      {shopping ? productsOf(item.entries).length || "–" : who ? <Avatars actors={[who]} named /> : "–"}
                    </span>
                    <span className={`ix-cell ix-due ${item.due_at ? "" : "is-empty"}`}>{item.due_at ? <DueChip due={item.due_at} done={st === "done"} /> : "–"}</span>
                    <span className="ix-cell ix-status">
                      <span className={`ix-pill is-${st}`}>{item.status === "archived" ? "Archived" : st === "done" ? names.done : st === "in_progress" ? names.working : st === "waiting_on_owner" ? waitingName : "Open"}</span>
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
          {isWriter && g.key === addIn && (
            <a href="#add-item" className="ix-add">
              <span aria-hidden="true">+</span> {fi.addItemTitle}
            </a>
          )}
        </details>
      ))}
      {items.length === 0 && <p className="ix-empty">{isWriter ? fi.addItemFirst : `No ${fi.items} yet.`}</p>}
    </nav>
  );
}

/**
 * Phones (SPEC 30.9 phase 3): the Board's columns scroll sideways, so a long quiet column can hide the busy ones. A row
 * of the columns, each with its count, scrolls straight to one: the board keeps its order (a stage's order is its
 * meaning, and columns that moved whenever an agent posted would lose the eye's place), and every column is one tap
 * away. Links to each column's id, so it works without JavaScript; with it, only the board scrolls, not the page.
 */
function ColumnJumps({ groups, dropKey, all }: { groups: Array<{ key: string; name: string; items: unknown[] }>; dropKey: (key: string) => string | undefined; all: boolean }) {
  const jump = (e: React.MouseEvent<HTMLAnchorElement>, key: string) => {
    const col = document.getElementById(`col-${key}`);
    const strip = col?.parentElement;
    if (!col || !strip) return;
    e.preventDefault();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    strip.scrollTo({ left: col.offsetLeft - strip.offsetLeft, behavior: reduce ? "auto" : "smooth" });
    col.querySelector<HTMLElement>(".ix-link")?.focus({ preventScroll: true });
  };
  return (
    <ul className="ix-jumps" aria-label="Columns">
      {/* While a card is held, every column it can go to is listed, empty ones too. */}
      {groups
        .filter((g) => g.items.length > 0 || (all && dropKey(g.key)))
        .map((g) => (
          <li key={g.key} data-drop={dropKey(g.key)}>
            <a href={`#col-${g.key}`} className="ix-jump" onClick={(e) => jump(e, g.key)}>
              {g.name} <span className="ix-jump-count">{g.items.length}</span>
            </a>
          </li>
        ))}
    </ul>
  );
}

/** A task's or question's newest update or answer: its first line and how long ago. */
function LatestUpdate({ item }: { item: ItemWithEntries }) {
  const latest = item.entries.filter((e) => e.kind !== "guide").reduce<ItemWithEntries["entries"][number] | null>((a, e) => (!a || e.created_at > a.created_at ? e : a), null);
  if (!latest) return null;
  const line = (latest.title || latest.description).split("\n")[0].trim();
  if (!line) return null;
  return (
    <span className="ix-latest">
      <span className="ix-latest-text">{line}</span> · <Time ts={latest.created_at} className="ix-latest-when" />
    </span>
  );
}

function countLabel(item: ItemWithEntries, fi: FormatInfo) {
  // A shopping want's guides are not products: not counted, never "from $…" (SPEC 20.14 item 12).
  const own = fi.format === "shopping" ? productsOf(item.entries) : item.entries;
  const n = own.length;
  if (!n) return `No ${fi.entries} yet`;
  // Collapsed shopping rows: one "from $149.99" rather than a count.
  if (fi.format === "shopping") {
    const priced = own.map((e) => e.current_price).filter((p) => p != null);
    const cheapest = priced.sort((a, b) => Number(a.price) - Number(b.price))[0];
    if (cheapest) return `from ${formatMoney(cheapest.price, cheapest.currency)}`;
  }
  return plural(n, fi.entry);
}

function Avatars({ actors, named = false }: { actors: Array<ActorRef | null>; named?: boolean }) {
  const seen = new Set<string>();
  const list = actors.filter((a): a is ActorRef => {
    if (!a) return false;
    const key = a.kind === "agent" ? a.agent_id : a.kind === "user" ? a.handle : "outside";
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return (
    <span className="ix-avatars">
      {list.map((a, i) => {
        const name = a.kind === "agent" ? a.name : a.kind === "user" ? a.handle : (a.name ?? "Outside agent");
        const hue = a.kind === "agent" ? `var(--agent-${agentHue(a.name)})` : "var(--ink-3)";
        return (
          <span key={i} className="ix-avatar-wrap">
            <span className="ix-avatar" style={{ ["--hue" as string]: hue }} aria-hidden="true">
              {name.slice(0, 1).toUpperCase()}
            </span>
            {named ? <span className="ix-avatar-name">{name}</span> : <span className="sr-only">{name}</span>}
          </span>
        );
      })}
    </span>
  );
}

/** Escape closes an open item panel. */
function useEscapeCloses() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // A sheet or menu open over the item closes first (the browser does that); the item stays open.
      if (e.key !== "Escape" || !location.hash || document.querySelector(":popover-open, dialog[open]")) return;
      const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (target?.closest(".ix-panel")) {
        const id = target.closest(".item-section")?.id;
        location.hash = "list-index";
        if (id) document.querySelector<HTMLAnchorElement>(`.ix a[href="#${id}"]`)?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

/** The photos a want can lead with, in order: its best product's (the cheapest with a price), then the newest first. */
function galleryPick(item: ItemWithEntries) {
  const listed = productsOf(item.entries);
  const priced = listed.filter((e) => e.current_price).sort((a, b) => Number(a.current_price!.price) - Number(b.current_price!.price));
  const best = priced[0] ?? null;
  const newest = [...listed].filter((e) => e.image_url).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const photos = [...new Set([best?.image_url, ...newest.map((e) => e.image_url)].filter((u): u is string => !!u))];
  return { best, photos };
}

/** One card: the photo at its natural height (or none: a calm text card), the want, the best price and store, the count. */
function GalleryCard({
  item,
  fi,
  status,
  waitingName,
  working,
  doneName,
  eager,
}: {
  item: ItemWithEntries;
  fi: FormatInfo;
  status: string;
  waitingName: string;
  working: string;
  doneName: string;
  eager: boolean;
}) {
  const { best, photos } = galleryPick(item);
  // A photo that fails gives way to the next one; with none left, the card is a text card (never a hole).
  const [tried, setTried] = useState(0);
  const photo = photos[tried] ?? null;
  const failed = !photo;
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // Failed before hydration attached onError. A lazy image not fetched yet is "complete" with no size too: only one
    // that was fetched (currentSrc) counts.
    const el = img.current;
    if (el && el.complete && el.currentSrc && el.naturalWidth === 0) setTried((n) => n + 1);
  }, [photo]);
  const n = item.entries.length;
  // A bought want says what was paid and where, as every other look does; an open one, its best offer.
  const paid = item.purchase ?? null;
  const p = paid?.price ? { price: paid.price, currency: paid.currency ?? "USD" } : paid ? null : best?.current_price;
  const store = paid ? paid.retailer : best?.retailer;
  return (
    <li className={`gal-card ${failed ? "is-text" : ""} ${status === "done" ? "is-done" : ""}`}>
      <a href={`#${item.id}`} className="gal-link">
        {photo && (
          <img
            key={photo}
            ref={img}
            src={photo}
            alt=""
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            referrerPolicy="no-referrer"
            className="gal-img"
            onError={() => setTried((n) => n + 1)}
          />
        )}
        <span className="gal-body">
          {(status === "waiting_on_owner" || status === "in_progress" || status === "done") && (
            <span className={`gal-pill ${status === "waiting_on_owner" ? "is-warn" : ""}`}>
              {status === "waiting_on_owner" ? waitingName : status === "in_progress" ? working : doneName}
            </span>
          )}
          <span className="gal-title">{item.text}</span>
          {p && (
            <span className="gal-price">
              <strong>{formatMoney(p.price, p.currency)}</strong>
              {store && <span className="gal-store"> at {store}</span>}
            </span>
          )}
          {/* SPEC 30.2: a photo card has room for its first value only. */}
          <CardFields item={item} max={1} />
          <span className="gal-meta">{n ? plural(n, fi.entry) : `No ${fi.entries} yet`}</span>
        </span>
      </a>
    </li>
  );
}
