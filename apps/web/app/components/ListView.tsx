import { Sticker, formatSticker } from "~/components/Sticker";
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { ReactionRow, ReactionsContext } from "./Reactions";
import { FieldLine, FieldSheet, FieldsContext, RelatedItems, sheetHref } from "./Fields";
import { columnOf, moveColumns, moveForm, type Column } from "~/lib/board";
import { ownersText } from "~/lib/owners";
import { SEASON, seasonActive } from "~/lib/season";
import { MetaLine, type MetaItem } from "~/components/MetaLine";
import { GiveToAgent } from "~/components/GiveToAgent";
import { ShareWithAgent } from "~/components/ShareWithAgent";
import { HeadingBase, headingTag } from "~/components/preview";
import { Form, Link, useFetcher, useLocation } from "react-router";
import { ActorTag } from "~/components/ActorTag";
import { CommentForm, CommentList } from "~/components/Comments";
import { CopyButton } from "~/components/CopyButton";
import { EntryCard } from "~/components/EntryCard";
import { EntrySheet, SheetSortSelect, SORT_FROM, type SheetSort } from "~/components/EntrySheet";
import { AgendaView } from "~/components/AgendaView";
import { CalendarView, type CalendarRemindersData } from "~/components/CalendarView";
import { MapView } from "~/components/MapView";
import { PlannerView, type PlannerCollection } from "~/components/PlannerView";
import { ItemIndex } from "~/components/ItemIndex";
import { useListReorder, type ReorderMeta } from "~/components/ListReorder";
import { agendaDateHeading } from "~/lib/agenda";
import { answersOrder, applyOptimisticOrder, type ReorderAnswer } from "~/lib/reorder";
import { hasDatedItems } from "~/lib/calendar";
import { fieldName } from "~/lib/fields";
import { stampTzOffset } from "~/lib/due";
import { LiveUpdates } from "~/components/LiveUpdates";
import { PreviewContext, ReportLink, ReportMenuItem } from "~/components/Report";
import { closeMenuOf, Icon, Menu, MenuRemove, MenuSpam, MenuSub } from "~/components/Actions";
import { Time } from "~/components/Time";
import { canManage, EditItem, EntryForm, MarkBoughtElsewhere, MarkBoughtForm } from "~/components/WriteTools";
import { InlineDate, InlineEdit, startInline } from "~/components/InlineEdit";
import { discountPercent, formatDate, formatMoney, plural, timeAgo } from "~/lib/format";
import { formatInfo, listCountWords, listKind, visibilityOf, type FormatInfo } from "~/lib/formats";
import { AcceptedAnswer, DueChip, ItemDetails, ItemStatusBar, OwnerQuestion, StatusOptions, TextEntryCard, TextEntryForm, UpdateComposer, useActorLabel } from "~/components/ItemWork";
import { BUILD_ID } from "~/lib/build";
import { itemCurrency, listCurrency } from "~/lib/currency";
import { lowestEntryId, lowestLabel } from "~/lib/prices";
import { moneyPlaceholder, useCurrency, useHydrated, useNow } from "~/lib/hooks";
import { useRootData } from "~/lib/hooks";
import type { Comment, Entry, Field, Item, ListAccess, ListSummary, Page, PriceObservation, RoutineSummary, UserSelf } from "~/lib/types";
import { agentWroteName, guidesOf, kindFlag, productsOf, routinesOn } from "~/lib/routines";
import { RoutineSuggestion } from "~/components/RoutineSuggestion";
import { GuideNotes } from "~/components/GuideNotes";
import type { Layout } from "~/themes/types";
import type { ThemeView } from "~/themes/view";

/** heldGuides: guides a routine found that no writer has kept or dismissed yet (writers only, SPEC 20.14 item 13). */
export type ItemWithEntries = Item & { entries: Entry[]; heldGuides?: Entry[] };


function sortByPrice(entries: Entry[]): Entry[] {
  return [...entries].sort((a, b) => {
    if (!a.current_price) return 1;
    if (!b.current_price) return -1;
    return Number(a.current_price.price) - Number(b.current_price.price);
  });
}

export interface ListViewProps {
  /** SPEC 30.4: `fields`, the list's live fields, when it has any (absent while fields are off). */
  list: ListSummary & { fields?: Field[] };
  items: ItemWithEntries[];
  suggestions: Array<{ entry: Entry; item: Pick<Item, "id" | "text"> }>;
  comments: Comment[];
  commentsCursor: string | null;
  prices: Record<string, PriceObservation[]>;
  isWriter: boolean;
  role: "owner" | "member" | null;
  origin: string;
  theme: ThemeView;
  /** Gallery and settings previews: no live updates, reporting, sharing or footer call-to-action. */
  preview?: boolean;
  /** Show only the first N wanted items (gallery tiles). */
  previewItems?: number;
  /** A miniature: the header is the title only (no counts, owner, description or sample note). */
  thumbnail?: boolean;
  /** A sample on a /for page: title, description and a quiet "Sample" tag; no counts, no owner. */
  sample?: boolean;
  /** The owner's next step while no agent works on the list (list page only). */
  handoff?: { focus: boolean; connectedName: string | null } | null;
  /** Who can write the list (writers only, list page only). */
  accessList?: ListAccess | null;
  /** An agent that can write the list and hasn't acted yet; `used` false: its key was never used (it hasn't connected). */
  idleAgent?: { name: string; used: boolean | null } | null;
  /** Just kept from a claim link: who made it. */
  kept?: { kind: "unclaimed" | "handover"; by: string } | null;
  /** Archived items for Planner's Archived sidebar view. */
  archivedItems?: ItemWithEntries[];
  /** Signed-in user's other lists for Planner's Collections sidebar (strictly null for signed-out viewers). */
  collections?: PlannerCollection[] | null;
  /** Due reminders presets and current state for first-class Calendar layout writers with routines visible. */
  calendarReminders?: CalendarRemindersData | null;
}

/** A want list, rendered in its theme. Used by the list page, the theme gallery and settings previews. */
export function ListView(props: ListViewProps) {
  const { list, items, suggestions, comments: firstComments, commentsCursor, prices, isWriter, role, origin, theme, preview = false, previewItems, thumbnail = false } = props;
  const { user } = useRootData();
  const base = useContext(HeadingBase);
  const H1 = headingTag(base, 0);
  const H2 = headingTag(base, 1);
  const listUrl = `${origin}/l/${list.id}`;
  // The list's own agents with keys, so "Share with an agent" can say when one already has a key.
  const agentNames = (props.accessList?.agents ?? []).filter((a) => a.kind === "key").map((a) => a.name);
  // Every agent on the list, signed in or with a key: when they are all one kind, the step starts with it picked (G3).
  const onList = (props.accessList?.agents ?? []).map((a) => a.name);
  // /l/<id>?share=agent (from a list card's ⋯ on /app): the same step, open on the page.
  const shareParam = new URLSearchParams(useLocation().search).get("share");
  const shareAgentOpen = isWriter && !preview && shareParam === "agent";
  const more = useMoreComments(list.id, commentsCursor);
  const comments = useMemo(() => {
    const seen = new Set(firstComments.map((c) => c.id));
    return [...firstComments, ...more.comments.filter((c) => !seen.has(c.id))];
  }, [firstComments, more.comments]);
  useDeepLinks();

  const commentsFor = (type: "item" | "entry", id: string) => comments.filter((c) => c.target_type === type && c.target_id === id);
  const canDeleteComment = (c: Comment) => canManage(c.author, user, role);

  const fi = formatInfo(list);
  const kind = listKind(list);
  const cw = listCountWords(list);
  // SPEC 20.14 item 13: guides waiting for a writer, counted apart from suggestions.
  const heldGuideCount = isWriter ? items.reduce((n, it) => n + (it.heldGuides?.length ?? 0), 0) : 0;
  const shopping = fi.format === "shopping";
  const isPrivate = visibilityOf(list) === "private";
  const isDone = (i: ItemWithEntries) => (shopping ? !!i.purchase || i.status === "archived" : i.status === "done" || i.status === "archived");
  // SPEC 16.2: outsiders' items waiting for a writer to accept them. They keep their place in the list (re-sorting on
  // Accept would slide the next one under the finger), and the connect card waits until after them.
  const openHeldCount = items.filter((i) => i.pending_review && !isDone(i)).length;
  const heldCount = isWriter ? (list.awaiting_review ?? openHeldCount) : 0;
  const [flatPendingOrder, setFlatPendingOrder] = useState<string[] | null>(null);
  const [flatReorderError, setFlatReorderError] = useState<string | null>(null);
  const [flatAnnouncement, setFlatAnnouncement] = useState("");
  const flatReorderFetcher = useFetcher<ReorderAnswer>();
  const flatInFlightRef = useRef<string[] | null>(null);
  useEffect(() => {
    if (flatReorderFetcher.state !== "idle" || !flatInFlightRef.current) return;
    const done = flatInFlightRef.current;
    if (!answersOrder(flatReorderFetcher.data, done)) return;
    flatInFlightRef.current = null;
    if (flatReorderFetcher.data?.error) setFlatReorderError(flatReorderFetcher.data.error);
    setFlatPendingOrder((prev) => (prev === done ? null : prev));
  }, [flatReorderFetcher.state, flatReorderFetcher.data]);

  const effectiveItems = useMemo(
    () => (flatPendingOrder ? applyOptimisticOrder(items, flatPendingOrder) : items),
    [items, flatPendingOrder],
  );
  const wanted = effectiveItems.filter((i) => !isDone(i)).slice(0, previewItems ?? Infinity);
  const openCount = Math.max(0, wanted.length - Math.min(heldCount, wanted.length));
  // Newest first, so what was just checked off sits at the top of the Done group (and isn't folded away).
  const doneAt = (i: ItemWithEntries) => i.purchase?.purchased_at ?? i.completion?.completed_at ?? "";
  const bought = previewItems ? [] : items.filter(isDone).sort((a, b) => doneAt(b).localeCompare(doneAt(a)));
  // The want just checked off, for "Bought “…”. Undo" (owner, 26 Nov 2026: check-offs on the Checklist look).
  const [justChecked, setJustChecked] = useState<JustChecked | null>(null);
  const listCurrencyHint = listCurrency(items);
  // Nobody else on it yet (owner, 26 Nov 2026): a private list with no other person, no pending invite and no agent.
  // Its owner gets "Share list" in words, with a soft ring. The moment someone joins or it's made public, the icon returns.
  const alone =
    role === "owner" && isPrivate && !preview && !!list.access && list.access.people <= 1 && list.access.agents === 0 && (list.access.pending_invites ?? 0) === 0;
  const productCount = items.reduce((n, i) => n + i.entries.length, 0);
  // Nothing posted on any want yet: one line for the list instead of one per want.
  const nothingYet = items.length > 0 && productCount === 0;
  // Has any agent done anything here (added, claimed, posted, noted)? Then "no agent has worked on this" would be false.
  const agentActive = items.some(
    (it) => it.created_by.kind === "agent" || it.claimed_by?.kind === "agent" || !!it.status_note || it.entries.some((e) => e.author.kind === "agent"),
  );
  const agentsCanWrite = list.access?.agents ?? 0;
  const idleAgent =
    isWriter && agentsCanWrite > 0 && !agentActive
      ? (props.idleAgent ?? (props.accessList?.agents[0] ? { name: props.accessList.agents[0].name, used: null } : null))
      : null;
  // The Sheet table compares prices, so it only applies to shopping lists.
  const layout: Layout = theme.layout === "sheet" && !shopping ? "list" : theme.layout;
  const isAgenda = layout === "agenda";
  const isPlanner = layout === "planner";
  const isCalendarLayout = layout === "calendar";
  const isMapLayout = layout === "map";
  // Sections, Heat, Gallery, Agenda and (for tasks and research) Board show a compact index; each item opens in a panel.
  const indexKind = layout === "sections" || layout === "heat" || layout === "gallery" || layout === "agenda" || (layout === "board" && !shopping) ? layout : null;
  const hasIndex = Boolean(indexKind || isCalendarLayout || isMapLayout);
  const className = `${theme.className.replace(/\blayout-\w+\b/, `layout-${layout}`)} format-${fi.format}${hasIndex ? " has-index" : ""}${previewItems ? "" : " list-page"}`;

  // Row 2 of the header: counts, and for anyone but the owner, whose list it is and (if over a day) its age.
  const now = useNow();
  const hydrated = useHydrated();
  // Zero counts say nothing: they're left out (except explicit layout empty words like "No places yet").
  const meta: MetaItem[] = props.sample ? [<span className="chip">Sample</span>] : [
    ...(kind ? [kind] : []),
    ...(items.length === 0 && !heldCount && cw.empty ? [cw.empty] : []),
    // Held reports (SPEC 16.2) are counted apart, as the API does: "2 open · 1 waiting for you to accept".
    ...(openCount > 0 ? [<>{openCount} {cw.open}</>] : []),
    ...(heldCount > 0 ? [<span className="font-medium text-warn">{heldCount} waiting for you to accept</span>] : []),
    ...(bought.length ? [<>{bought.length} {cw.done}</>] : []),
    // On a phone the products count is the one that goes, rather than wrap alone onto a second line.
    ...(productCount ? [{ node: <>{productCount} {productCount === 1 ? fi.entry : fi.entries}</>, className: "max-sm:hidden" }] : []),
  ];
  // SPEC 31: every owner's name (owner, 29 Nov 2026); one owner as today.
  if (role !== "owner" && !props.sample) meta.push(<>by {ownersText(list)}</>);
  if (!isWriter && !props.sample && now - Date.parse(list.updated_at) > 24 * 3600_000) meta.push(<>updated <Time ts={list.updated_at} /></>);

  // The title bar's actions, as this viewer has them: in the list's header, and again in the compact bar that takes the
  // top of the screen once the title has scrolled away (owner, 29 Nov 2026).
  const actionButtons = preview ? null : (
    <>
                {/* Public: the link carries ?ref=share so sign-ups from shared lists can be counted. Private: the plain link, and who can open it. */}
                {isWriter ? (
                  // A private list's link opens for no one else: Share says so and offers the two ways to change that.
                  <ShareInvite listId={list.id} on={alone}>
                  <Menu
                    label={alone ? "Share list" : "Share"}
                    triggerClass={alone ? `btn-tool share-invite${SHARE_PULSE_ALWAYS ? " pulse-always" : ""}` : "btn-tool"}
                    trigger={
                      alone ? (
                        <>
                          <Icon name="share" />
                          <span>Share list</span>
                        </>
                      ) : (
                        <>
                          <Icon name="share" />
                          <span className="btn-tool-label">Share</span>
                        </>
                      )
                    }
                    wide
                  >
                    <div className="grid gap-2 p-3 text-[0.9rem]">
                      {isPrivate && <p className="text-ink-2">Only you and people you invite can open this list.</p>}
                      {isPrivate && role === "owner" && (
                        <Form method="post" action={`/app/lists/${list.id}/settings`} onSubmit={(e) => !confirm("Make this list public? Anyone with the link will be able to read it, and search engines can find it.") && e.preventDefault()}>
                          <input type="hidden" name="intent" value="visibility" />
                          <input type="hidden" name="visibility" value="public" />
                          <input type="hidden" name="return" value={`/l/${list.id}`} />
                          <button className="menu-item w-full">Make it public…</button>
                        </Form>
                      )}
                      {/* A write key for one agent, and the prompt that sets it up: only this step's button creates one. */}
                      <MenuSub label="Share with an agent">
                        <ShareWithAgent listId={list.id} listUrl={listUrl} existing={agentNames} onList={onList} />
                      </MenuSub>
                      {/* Inviting is the owner's (the API refuses members). */}
                      {role === "owner" && (
                        <Link to={`/app/lists/${list.id}/settings#sharing-h`} className="menu-item">
                          Share with a person
                        </Link>
                      )}
                      <CopyButton text={isPrivate ? listUrl : `${listUrl}?ref=share`} label="Copy link" doneText="Link copied" className="menu-item" />
                    </div>
                  </Menu>
                  </ShareInvite>
                ) : (
                  <CopyButton
                    text={isPrivate ? listUrl : `${listUrl}?ref=share`}
                    label="Share"
                    labelClass="btn-tool-label"
                    doneText={isPrivate ? "Link copied. Only people with access can open it." : "Link copied"}
                    tooltip={isPrivate ? "Copy link (only people with access can open it)" : "Copy link"}
                    className="btn-tool"
                    icon={<Icon name="share" />}
                    shareTitle={list.title}
                  />
                )}
                {isWriter && (
                  <Link to={`/app/lists/${list.id}/settings`} className="btn-tool" title="List settings">
                    <Icon name="gear" />
                    <span className="btn-tool-label">Settings</span>
                  </Link>
                )}
                {!isWriter && !isPrivate && <ReportLink type="list" id={list.id} label="Report" />}
    </>
  );
  // Owner, 29 Nov 2026: the owner changes the title and description where they are (the API lets only the owner).
  const listInline = role === "owner" && !preview && !props.sample && !thumbnail;
  // SPEC 28: reactions, for writers on a list with labels (never on a preview or a sample).
  const reactCtx = isWriter && !preview && user?.handle && (list.reactions?.length ?? 0) >= 2 ? { labels: list.reactions!, me: user.handle } : null;
  // SPEC 30.2: the list's fields for every item's value line, and the items' text for their related items.
  // SPEC 30.2 phase 2: the one sheet, for the item whose values are being changed (?fields=<item> without JavaScript).
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const viewingArchived = !preview && !thumbnail && !props.sample && searchParams.get("status") === "archived";
  const canReorderFlat = isWriter && !preview && !thumbnail && !props.sample && !viewingArchived && !hasIndex && wanted.length > 1;
  const flatRef = useRef<HTMLDivElement>(null);
  const handleFlatReorder = useCallback(
    (_groupKey: string, nextIds: string[], meta: ReorderMeta) => {
      setFlatReorderError(null);
      flatInFlightRef.current = nextIds;
      setFlatPendingOrder(nextIds);
      const moved = effectiveItems.find((i) => i.id === meta.movedId);
      if (moved) {
        setFlatAnnouncement(`Moved “${moved.text}” to position ${meta.toIndex + 1} of ${meta.total}`);
      }
      flatReorderFetcher.submit(
        { intent: "reorder-items", item_ids: JSON.stringify(nextIds) },
        { method: "post" },
      );
    },
    [effectiveItems, flatReorderFetcher],
  );
  useListReorder(flatRef, {
    enabled: canReorderFlat,
    rowDrag: false,
    onReorder: handleFlatReorder,
  });
  const showCalendarTab = !preview && !thumbnail && !props.sample && !isCalendarLayout && !isMapLayout && (isAgenda || hasDatedItems(items, list.fields, { includeArchived: viewingArchived }));
  const isCalendar = showCalendarTab && searchParams.get("view") === "calendar";
  const showAddItem = isWriter && !viewingArchived && !isCalendar && !isCalendarLayout && !isMapLayout;
  const sideBySideControls = showCalendarTab && showAddItem && items.length > 0 && !isAgenda;
  const calMonthParam = searchParams.get("month");
  const calDayParam = searchParams.get("day");
  const [sheetFor, setSheetFor] = useState<string | null>(() => searchParams.get("fields"));
  const fieldsCtx = useMemo(() => {
    const fields = list.fields ?? [];
    return {
      openSheet: setSheetFor,
      fields,
      textOf: new Map(items.map((i) => [i.id, i.text])),
      // SPEC 30.9: the Board's columns follow this choice field; anything else (or none): by status.
      groupBy: fields.find((f) => f.key === list.group_by && f.type === "choice") ?? null,
      // SPEC 30.2 phase 2: people who write the list set values by tapping the line (never on a preview or a sample).
      editable: isWriter && !preview && !props.sample,
    };
  }, [list.fields, list.group_by, items, isWriter, preview, props.sample]);
  const sheetItem = fieldsCtx.editable && fieldsCtx.fields.length ? items.find((i) => i.id === sheetFor) : undefined;
  const closeSheet = () => {
    setSheetFor(null);
    // Opened from the address (no JavaScript at the time): take ?fields off, keep the item open.
    if (new URLSearchParams(window.location.search).has("fields")) window.history.replaceState(window.history.state, "", `${window.location.pathname}#${sheetFor ?? ""}`);
  };
  return (
    <FieldsContext.Provider value={fieldsCtx}>
    <PreviewContext.Provider value={preview}>
    <CheckedContext.Provider value={setJustChecked}>
    <ReactionsContext.Provider value={reactCtx}>
    <div
      className={className}
      style={{ ...theme.style, ["--list-progress" as string]: items.length - heldCount > 0 ? items.filter(isDone).length / (items.length - heldCount) : 0 } as React.CSSProperties}
      data-list-theme={theme.slug}
      data-list-format={fi.format}
      data-list-page={preview ? undefined : ""}
    >
      {/* Only what this look needs: its template's and its occasion's stylesheets (React hoists them into <head> and loads each once). */}
      {theme.stylesheets.map((href) => (
        <link key={href} rel="stylesheet" href={`${href}?v=${BUILD_ID}`} precedence="theme" />
      ))}
      {isPlanner ? (
        <>
          {!preview && <LiveUpdates query={`list=${encodeURIComponent(list.id)}`} />}
          <PlannerView
            list={list}
            items={previewItems ? items.slice(0, Math.max(previewItems, 4)) : items}
            archivedItems={props.archivedItems ?? []}
            collections={props.collections ?? null}
            commentsFor={commentsFor}
            canDeleteComment={canDeleteComment}
            fi={fi}
            isWriter={isWriter}
            isDone={isDone}
            thumbnail={thumbnail}
            actionButtons={actionButtons}
            monthParam={calMonthParam}
            dayParam={calDayParam}
            initialArchived={viewingArchived}
            initialCalendar={searchParams.get("view") === "calendar"}
          />
        </>
      ) : (
        <>
      {!preview && <ListBar title={list.title}>{actionButtons}</ListBar>}
      {/* data-year: the year ahead (from October on), for themes that print it. */}
      <section className="list-hero border-b border-line" data-year={yearAhead(list.created_at)}>
        <div className="wrap py-3 sm:py-4">
          {/* Two rows at most: the title with its icon-only actions, then one quiet line. */}
          <header className="list-titlebar">
            <H1 className="list-title max-w-4xl text-[1.6rem] font-semibold sm:text-[2.1rem]">
              {isAgenda ? null : !preview && !theme.occasion ? (
                <Sticker name={formatSticker[fi.format]} size={38} className="list-format-sticker" />
              ) : (
                <span className="list-title-mark" aria-hidden="true" />
              )}
              <span className="list-title-text">
                {isAgenda ? (
                  agendaDateHeading(now, { local: hydrated })
                ) : listInline ? (
                  <InlineEdit fields={{ intent: "edit-list" }} name="title" value={list.title} label="List title" required maxLength={140}>
                    {(v) => v}
                  </InlineEdit>
                ) : (
                  list.title
                )}
              </span>
            </H1>
            {!preview && (
              <div role="toolbar" aria-label="List" className="list-actions">
                {actionButtons}
              </div>
            )}
          </header>
          {isAgenda && (
            <p className="ag-list-subtitle">
              {listInline ? (
                <InlineEdit fields={{ intent: "edit-list" }} name="title" value={list.title} label="List title" required maxLength={140}>
                  {(v) => v}
                </InlineEdit>
              ) : (
                list.title
              )}
            </p>
          )}
          {!thumbnail && (
            <>
          {/* Each item draws its own leading dot; a dot that would start a wrapped line is clipped (app.css .meta-line). */}
          <MetaLine
            className="list-meta mt-1.5 text-[0.88rem] text-ink-3"
            items={[
              isPrivate && (
                <span className="inline-flex items-baseline gap-1 text-ink-2">
                  <LockIcon />
                  <span>Private</span>
                </span>
              ),
              isWriter && list.access && !preview && (list.access.people > 1 || list.access.agents > 0 || list.access.pending_invites > 0) && (
                <WhoHasAccess counts={list.access} who={props.accessList ?? null} listId={list.id} />
              ),
              ...(isAgenda ? (props.sample ? [<span className="chip">Sample</span>] : role !== "owner" ? [<>by {ownersText(list)}</>] : []) : meta),
            ]}
          />
          {listInline && !list.description && (
            // No description yet: the owner writes one here (Settings no longer has the form). Without JavaScript the link
            // goes to Settings › Details, which keeps the form for them.
            <p className="list-desc mt-3 max-w-2xl text-[0.98rem] text-ink-2">
              <InlineEdit id="list-desc-ie" fields={{ intent: "edit-list" }} name="description" value="" label="Description" multiline maxLength={500}>
                {(v) => v}
              </InlineEdit>
              <Link
                to={`/app/lists/${list.id}/settings#details-h`}
                className="list-desc-add hit link inline-flex min-h-6 items-center"
                onClick={(e) => {
                  e.preventDefault();
                  startInline("list-desc-ie");
                }}
              >
                Add a description
              </Link>
            </p>
          )}
          {list.description && (
            <p className="list-desc mt-3 max-w-2xl text-[0.98rem] text-ink-2">
              {listInline ? (
                // Emptied here, it goes (a new one is written in Settings › Details: the header stays two rows).
                <InlineEdit fields={{ intent: "edit-list" }} name="description" value={list.description} label="Description" multiline maxLength={500} emptyHidden={false}>
                  {(v) => v}
                </InlineEdit>
              ) : (
                list.description
              )}
            </p>
          )}
          {isWriter && !preview && <RoutineLine list={list} me={user?.handle ?? null} />}
            </>
          )}
        </div>
      </section>

      {!preview && <LiveUpdates query={`list=${encodeURIComponent(list.id)}`} />}
      <div className="wrap grid grid-cols-1 gap-5 py-4">
        {more.hasMore && (
          <div className="flex flex-wrap items-center gap-3 rounded-md border border-line bg-sunk px-4 py-3 text-[0.9rem]" role="status">
            <button type="button" className="btn btn-ghost btn-xs" onClick={more.loadMore} disabled={more.loading}>
              {more.loading ? "Loading…" : "Show more comments"}
            </button>
          </div>
        )}
        {props.kept && !preview && <KeptNote listId={list.id} kept={props.kept} isPrivate={isPrivate} />}
        {shareAgentOpen && <ShareAgentPanel listId={list.id} listUrl={listUrl} existing={agentNames} onList={onList} />}
        {/* With items waiting for the person to accept, those come first and this card follows the list. */}
        {props.handoff && !preview && heldCount === 0 && <GiveToAgent listId={list.id} listUrl={listUrl} focus={props.handoff.focus} connectedName={props.handoff.connectedName} />}
        {nothingYet && !preview && !props.handoff && (!isWriter || (!agentActive && agentsCanWrite === 0) || idleAgent) && (
          <p className="list-nothing-yet text-[0.95rem] text-ink-2">
            {idleAgent ? (
              // Connected only once it has been used; a key that was never used says so (review A3).
              idleAgent.used ? (
                <>{idleAgent.name} is connected. Tell it what to do next.</>
              ) : idleAgent.used === false ? (
                <>Key made for {idleAgent.name}. It hasn't connected yet: paste the prompt into it.</>
              ) : (
                <>{idleAgent.name} can work on this list. Nothing posted yet.</>
              )
            ) : isWriter ? (
              <>
                No agent has worked on this list yet.{" "}
                {/* This list's own share-with-an-agent step, not the general Connect page (review J1). */}
                <Link to={`/l/${list.id}?share=agent`} replace preventScrollReset className="hit link font-medium text-ink">
                  Connect one
                </Link>
              </>
            ) : (
              <>{fi.waiting}</>
            )}
          </p>
        )}
        {(showCalendarTab || showAddItem) && (
          <div className={`list-controls${sideBySideControls ? " has-both" : ""}`}>
            {showCalendarTab && (
              <nav aria-label="List view" className="view-switch">
                <Link
                  to={location.pathname}
                  replace
                  preventScrollReset
                  aria-current={!isCalendar ? "page" : undefined}
                  className={`view-tab ${!isCalendar ? "is-on" : ""}`}
                >
                  {isAgenda ? "To Do" : "List"}
                </Link>
                <Link
                  to="?view=calendar"
                  replace
                  preventScrollReset
                  aria-current={isCalendar ? "page" : undefined}
                  className={`view-tab ${isCalendar ? "is-on" : ""}`}
                >
                  Calendar
                </Link>
              </nav>
            )}
            {showAddItem && (
              <AddItem listId={list.id} empty={items.length === 0} fi={fi} isPrivate={isPrivate} currency={listCurrencyHint} agenda={isAgenda} fields={list.fields ?? []} />
            )}
          </div>
        )}

        {viewingArchived && (
          <div className="ag-archived-banner flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-card px-4 py-3 text-[0.9rem]" role="status">
            <span>Showing archived {fi.items}.</span>
            <Link to={location.pathname} className="link font-medium">
              Back to active list
            </Link>
          </div>
        )}

        {isCalendar ? (
          <CalendarView
            items={items}
            fields={list.fields}
            isDone={isDone}
            monthParam={calMonthParam}
            dayParam={calDayParam}
            viewingArchived={viewingArchived}
          />
        ) : (
        <>
        {!isWriter && !preview && !isCalendarLayout && !isMapLayout && items.length === 0 && (
          <p className="text-ink-3">{cw.empty ? `${cw.empty}.` : `No ${fi.items} yet.`}</p>
        )}

        {isMapLayout ? (
          <MapView
            list={list}
            items={previewItems ? effectiveItems.slice(0, Math.max(previewItems, 4)) : effectiveItems}
            fi={fi}
            doneWord={cw.done}
            isWriter={isWriter}
            isDone={isDone}
            viewerHandle={user?.handle ?? null}
            preview={preview}
            thumbnail={thumbnail}
            viewingArchived={viewingArchived}
            fixedDark={theme.scheme === "dark"}
          />
        ) : isCalendarLayout ? (
          <CalendarView
            mode="layout"
            listId={list.id}
            fi={fi}
            isWriter={isWriter}
            preview={preview}
            thumbnail={thumbnail}
            viewingArchived={viewingArchived}
            doneWord={cw.done}
            reminders={props.calendarReminders ?? null}
            items={previewItems ? effectiveItems.slice(0, Math.max(previewItems, 4)) : effectiveItems}
            fields={list.fields}
            isDone={isDone}
            monthParam={calMonthParam}
            dayParam={calDayParam}
          />
        ) : isAgenda ? (
          <AgendaView
            items={previewItems ? items.slice(0, Math.max(previewItems, 4)) : items}
            fi={fi}
            isWriter={isWriter}
            isDone={isDone}
            thumbnail={thumbnail}
            archived={viewingArchived}
          />
        ) : indexKind && indexKind !== "agenda" ? (
          <ItemIndex
            kind={indexKind}
            items={previewItems ? items.slice(0, Math.max(previewItems, 4)) : items}
            fi={fi}
            isWriter={isWriter}
            isDone={isDone}
            ownerHandle={list.owner_handle}
            onList={!!role}
          />
        ) : null}
        {!hasIndex && (
          <span className="sr-only" aria-live="polite" aria-atomic="true">
            {flatAnnouncement}
          </span>
        )}
        {!hasIndex && flatReorderError && (
          <p className="form-error" role="alert">
            {flatReorderError}
          </p>
        )}
        <div
          ref={flatRef}
          data-reorder-group={canReorderFlat ? "wanted" : undefined}
          className={`items-region grid grid-cols-1 gap-8 ${hasIndex ? "ix-panel" : ""}`}
        >
          {hasIndex && <a href="#list-index" className="ix-backdrop" tabIndex={-1} aria-hidden="true" />}
        {wanted.map((item, i) => (
          <ItemSection
            fi={fi}
            doneWord={cw.done}
            layout={layout}
            checklist={theme.checklist}
            key={item.id}
            n={i + 1}
            item={item}
            prices={prices}
            commentsFor={commentsFor}
            isWriter={isWriter}
            role={role}
            user={user}
            canDeleteComment={canDeleteComment}
            eager={i === 0}
            inPanel={hasIndex}
            ownerHandle={list.owner_handle}
            listCurrency={listCurrencyHint}
            quietEmpty={nothingYet}
            reorderable={canReorderFlat}
          />
        ))}

        {bought.length > 0 && (
          <section aria-labelledby={`${list.id}-bought-h`} className="bought-group grid content-start gap-10">
            <div className="bought-divider flex items-center gap-4">
              <H2 id={`${list.id}-bought-h`} className="text-2xl font-semibold">{cw.doneGroup}</H2>
              <div className="divider-dots flex-1" />
            </div>
            {(hasIndex ? bought : bought.slice(0, DONE_SHOWN)).map((item) => {
              const section = (
              <ItemSection
                fi={fi}
                doneWord={cw.done}
                layout={layout}
                checklist={theme.checklist}
                    key={item.id}
                item={item}
                prices={prices}
                commentsFor={commentsFor}
                isWriter={isWriter}
                role={role}
                user={user}
                canDeleteComment={canDeleteComment}
                inPanel={hasIndex}
                ownerHandle={list.owner_handle}
                listCurrency={listCurrencyHint}
              />
              );
              // Index layouts already show a done item as one compact row; elsewhere it collapses to one line, the rest behind it.
              return hasIndex ? section : (
                <DoneRow key={item.id} item={item} fi={fi} doneWord={cw.done} tick={theme.checklist && isWriter}>
                  {section}
                </DoneRow>
              );
            })}
            {/* After a few, the rest of the Done group folds (owner, 26 Nov 2026). */}
            {!hasIndex && bought.length > DONE_SHOWN && (
              <details className="done-more group">
                <summary className="textlink-btn text-[0.9rem]">
                  Show {bought.length - DONE_SHOWN} more {cw.done}
                </summary>
                <div className="mt-4 grid gap-10">
                  {bought.slice(DONE_SHOWN).map((item) => (
                    <DoneRow key={item.id} item={item} fi={fi} doneWord={cw.done} tick={theme.checklist && isWriter}>
                      <ItemSection
                        fi={fi}
                        doneWord={cw.done}
                        layout={layout}
                        checklist={theme.checklist}
                        item={item}
                        prices={prices}
                        commentsFor={commentsFor}
                        isWriter={isWriter}
                        role={role}
                        user={user}
                        canDeleteComment={canDeleteComment}
                        inPanel={false}
                        ownerHandle={list.owner_handle}
                        listCurrency={listCurrencyHint}
                      />
                    </DoneRow>
                  ))}
                </div>
              </details>
            )}
          </section>
        )}
        </div>
        {isWriter && justChecked && <UndoCheck key={justChecked.itemId} checked={justChecked} fi={fi} doneWord={cw.done} onDone={() => setJustChecked(null)} />}
        </>
        )}

        {props.handoff && !preview && heldCount > 0 && <GiveToAgent listId={list.id} listUrl={listUrl} focus={props.handoff.focus} connectedName={props.handoff.connectedName} />}

        {/* Outside suggestions come after the person's own list, never before it. */}
        {isWriter && heldGuideCount > 0 && suggestions.length === 0 && (
          <p className="text-[0.92rem] text-ink-2">{plural(heldGuideCount, "guide")} to look at, under their wants.</p>
        )}
        {isWriter && suggestions.length > 0 && <Suggestions suggestions={suggestions} routines={list.routines ?? null} me={user?.handle ?? null} shopping={shopping} guides={heldGuideCount} />}

        {!isWriter && !preview && (
          <aside aria-labelledby="own-h" className="card grid gap-3 p-6 sm:grid-cols-[1fr_auto] sm:items-center">
            <div>
              <h2 id="own-h" className="text-[1.05rem] font-semibold">
                Make your own list. Your AI agents work on it.
              </h2>
              {seasonActive(SEASON, now) && shopping && <p className="mt-1 text-[0.92rem] text-ink-2">{SEASON.heading}</p>}
            </div>
            <Link to="/?ref=share" className="btn btn-want">
              Start a list
            </Link>
          </aside>
        )}
      </div>
        </>
      )}
    </div>
    </ReactionsContext.Provider>
    </CheckedContext.Provider>
    </PreviewContext.Provider>
      {sheetItem && <FieldSheet item={sheetItem} onClose={closeSheet} closeHref={`${location.pathname}#${sheetItem.id}`} />}
    </FieldsContext.Provider>
  );
}

function ItemSection({
  item,
  n,
  prices,
  commentsFor,
  isWriter,
  role,
  user,
  canDeleteComment,
  eager,
  layout,
  checklist,
  fi,
  doneWord,
  inPanel = false,
  ownerHandle,
  listCurrency,
  quietEmpty = false,
  reorderable = false,
}: {
  /** Nothing on the whole list yet: the list says so once, so each empty want stays silent. */
  quietEmpty?: boolean;
  reorderable?: boolean;
  ownerHandle: string;
  listCurrency?: string;
  inPanel?: boolean;
  fi: FormatInfo;
  doneWord?: string;
  layout: Layout;
  checklist: boolean;
  item: ItemWithEntries;
  n?: number;
  prices: Record<string, PriceObservation[]>;
  commentsFor: (t: "item" | "entry", id: string) => Comment[];
  isWriter: boolean;
  role: "owner" | "member" | null;
  user: UserSelf | null;
  canDeleteComment: (c: Comment) => boolean;
  eager?: boolean;
}) {
  const canEditItem = canManage(item.created_by, user, role);
  const fieldsCtx = useContext(FieldsContext);
  // Owner, 29 Nov 2026: the text, details and due date change in place (the API: the author's or the owner's). Without
  // JavaScript, and until the page is live, the ⋯ menu's form does it.
  const live = useHydrated();
  const inPreview = useContext(PreviewContext);
  const inline = canEditItem && !inPreview;
  const itemFields = { intent: "edit-item", item_id: item.id };
  // A task opened in its panel: the update field is open (looks without a panel keep "Post an update", or a page of
  // tasks would be a page of text boxes).
  const composerOpen = isWriter && inPanel && fi.format === "tasks" && !item.pending_review;
  // Moving between the Board's columns (and the Sections look's groups): tasks and research, for writers.
  const canMoveHere = isWriter && inPanel && (layout === "board" || layout === "sections") && fi.format !== "shopping" && !item.pending_review;
  const who = useActorLabel();
  const base = useContext(HeadingBase);
  const H2 = headingTag(base, 1);
  const H3 = headingTag(base, 2);
  const now = useNow();
  // Guides are not products: never in the prices or the product rows, shown under them as guides (SPEC 20.14 item 12).
  // Target price is offered on a want once that kind is launched for this person (routines.kinds_visible).
  const targetPriceOn = !!kindFlag(routinesOn(useRootData().user)?.kinds_visible, "target_price");
  const entries = sortByPrice(productsOf(item.entries));
  const guides = guidesOf(item.entries);
  // A task's updates read newest first (the API gives them oldest first): the latest is what the person wants to see.
  const textEntries = fi.format === "tasks" ? [...productsOf(item.entries)].sort((a, b) => b.created_at.localeCompare(a.created_at)) : productsOf(item.entries);
  const lowest = lowestEntryId(entries, now);
  const lowestText = lowestLabel(entries, lowest, now);
  const itemComments = commentsFor("item", item.id);
  const shopping = fi.format === "shopping";
  const p = shopping ? item.purchase : null;
  const status = item.status ?? (item.purchase ? "done" : "open");
  const done = shopping ? !!item.purchase : status === "done";
  const acceptedId = !shopping && status === "done" ? item.completion?.entry_id ?? null : null;
  const accepted = acceptedId ? item.entries.find((e) => e.id === acceptedId) : undefined;
  const cheapest = entries.find((e) => e.current_price)?.current_price;
  const currencyHint = itemCurrency(item, listCurrency);
  // Older purchases may only record the entry; fall back to its price and retailer.
  const boughtEntry = p?.entry_id ? entries.find((e) => e.id === p.entry_id) : undefined;
  const boughtPrice = p?.price ? { price: p.price, currency: p.currency } : boughtEntry?.current_price ?? null;
  const boughtRetailer = p?.retailer ?? boughtEntry?.retailer ?? null;
  const inDoneRow = useContext(InDoneRow);
  const headingId = `${item.id}-h`;
  // SPEC 16.2: someone outside the list wrote it (a feedback task); held until a person who can write the list accepts it.
  const outsider = item.text_by === "outsider";
  const [sheetSort, setSheetSort] = useState<SheetSort>({ key: "price", dir: "asc" });
  const sortable = layout === "sheet" && shopping && entries.length >= SORT_FROM;
  // Reserve the space, but don't accept a selection that hydration would silently reset.
  const sortControl = (cls: string) =>
    sortable ? (
      <SheetSortSelect
        value={sheetSort}
        disabled={!live}
        onChange={setSheetSort}
        saving={entries.some((e) => discountPercent(e.current_price) !== null)}
        label={`Sort products for ${item.text.slice(0, 60)}`}
        className={cls}
      />
    ) : null;
  const held = !!item.pending_review;
  const isArchived = status === "archived";
  const showReorderHandle = reorderable && !done && !isArchived && isWriter && !inPreview;

  return (
    <section
      id={item.id}
      aria-labelledby={headingId}
      data-status={status}
      data-reorder-item={showReorderHandle ? item.id : undefined}
      className={`item-section grid scroll-mt-24 gap-3 ${done ? "is-bought" : ""}`}
    >
      {inPanel && (
        <a href="#list-index" className="ix-close btn-quiet justify-self-end">
          Close<span className="sr-only"> {item.text}</span>
        </a>
      )}
      <header className="grid gap-2">
        <div className="item-head flex items-start gap-3">
          {checklist ? (
            <ChecklistBox
              itemId={item.id}
              text={item.text}
              bought={done}
              canWrite={isWriter}
              shopping={shopping}
              doneWord={doneWord ?? fi.done}
              waiting={status === "waiting_on_owner"}
            />
          ) : (
            n !== undefined && (
              <span aria-hidden="true" className="item-number mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink font-display text-sm font-semibold text-paper">
                {n}
              </span>
            )
          )}
          <H2 id={headingId} tabIndex={-1} className={`item-title min-w-0 flex-1 text-[1.15rem] font-semibold sm:text-[1.35rem] ${done ? "text-ink-2" : ""} ${outsider ? "line-clamp-2" : ""}`}>
            {inline ? (
              <InlineEdit fields={itemFields} name="text" value={item.text} label={capitalize(fi.item)} required maxLength={500}>
                {(v) => v}
              </InlineEdit>
            ) : (
              item.text
            )}
          </H2>
          {/* The item's actions: at the right end of its title row. */}
          <span className="item-actions">
            {isWriter && shopping && !p && !checklist && <MarkBoughtElsewhere itemId={item.id} itemText={item.text} currency={currencyHint} />}
            {showReorderHandle && (
              <button
                type="button"
                className="reorder-handle"
                data-reorder-handle=""
                aria-label={`Reorder “${item.text}”`}
              >
                <svg width="14" height="18" viewBox="0 0 14 18" fill="currentColor" aria-hidden="true">
                  <circle cx="4.5" cy="4" r="1.35" />
                  <circle cx="9.5" cy="4" r="1.35" />
                  <circle cx="4.5" cy="9" r="1.35" />
                  <circle cx="9.5" cy="9" r="1.35" />
                  <circle cx="4.5" cy="14" r="1.35" />
                  <circle cx="9.5" cy="14" r="1.35" />
                </svg>
              </button>
            )}
            {/* Visitors: nothing here but Report, which the list's own flag in the header covers. */}
            {isWriter && (
            <Menu label={`More actions for “${item.text.slice(0, 60)}”`}>
              {isWriter && shopping && !p && !checklist && (
                // On phones "Mark bought" lives here, so the title keeps the row.
                <div className="sm:hidden">
                  <MenuSub label="Mark bought">
                    <MarkBoughtForm itemId={item.id} currency={currencyHint} />
                  </MenuSub>
                </div>
              )}
              {/* An opened task has its update field open under it; nowhere else to add one. */}
              {isWriter && entries.length === 0 && !(composerOpen) && (
                <MenuSub label={fi.addEntryLabel}>
                  {fi.format === "shopping" ? <EntryForm itemId={item.id} currency={currencyHint} /> : fi.format === "tasks" ? <UpdateComposer itemId={item.id} /> : <TextEntryForm itemId={item.id} fi={fi} />}
                </MenuSub>
              )}
              {isWriter && itemComments.length === 0 && (
                <MenuSub label="Comment">
                  <CommentForm targetType="item" targetId={item.id} label={`Comment on this ${fi.item}`} />
                </MenuSub>
              )}
              {isWriter && !shopping && status === "open" && !item.status_note && (
                // The status pill shows only once there is something to say (in progress, waiting, a note); until then
                // the status is changed here (review H3).
                <MenuSub label="Status">
                  <StatusOptions itemId={item.id} status="open" doneWord={fi.format === "research" ? "Answered" : "Done"} claimed={false} canTakeOver={false} outsider={outsider} />
                </MenuSub>
              )}
              {canEditItem && (!live || outsider) && (
                // Without JavaScript: the one small form. Live, the text itself is the field (an outsider's details aren't).
                <MenuSub label={`Edit ${fi.item}`}>
                  <EditItem item={item} onDone={() => closeMenuOf(document.getElementById(headingId)?.closest("section")?.querySelector(":popover-open"))} label={`Edit ${fi.item}`} />
                </MenuSub>
              )}
              {/* The keyboard's and screen reader's way to drag a card (owner, 29 Nov 2026): the columns it can go to. */}
              {canMoveHere && <MoveTo item={item} groupBy={fieldsCtx.groupBy} doneName={fi.format === "research" ? "Answered" : "Done"} />}
              {inline && live && !item.details && !outsider && (
                <button type="button" className="menu-item w-full" onClick={(e) => { closeMenuOf(e.currentTarget); startInline(`${item.id}-details-ie`); }}>
                  Add details
                </button>
              )}
              {inline && live && !item.due_at && (
                <button type="button" className="menu-item w-full" onClick={(e) => { closeMenuOf(e.currentTarget); startInline(`${item.id}-due-ie`); }}>
                  Add a due date
                </button>
              )}
              {/* SPEC 30.2 phase 2: the same rows as the value line's sheet; an item with no values yet has no line to tap. */}
              {fieldsCtx.editable && fieldsCtx.fields.length > 0 && (
                <a
                  href={sheetHref(item.id)}
                  className="menu-item"
                  aria-haspopup="dialog"
                  onClick={(e) => {
                    e.preventDefault();
                    closeMenuOf(document.getElementById(headingId)?.closest("section")?.querySelector(":popover-open"));
                    fieldsCtx.openSheet(item.id);
                  }}
                >
                  Fields
                </a>
              )}
              {/* SPEC 26.8: the most natural place to set a target price is the want itself. */}
              {isWriter && shopping && !p && targetPriceOn && (
                <Link to={`/app/lists/${encodeURIComponent(item.list_id)}/settings?new=target_price&item=${encodeURIComponent(item.id)}#routines`} className="menu-item">
                  Tell me when it's at my price
                </Link>
              )}
              <ReportMenuItem type="item" id={item.id} author={item.created_by} />
              {isWriter && <MenuSpam intent="mark-spam-item" fields={{ item_id: item.id }} />}
              {canEditItem && (
                <MenuRemove intent="delete-item" fields={{ item_id: item.id }} label="Remove" confirmText={`Remove “${item.text.slice(0, 80)}” and everything on it?`} />
              )}
            </Menu>
            )}
          </span>
        </div>
        <div className="item-meta item-indent flex flex-wrap items-center gap-x-3 gap-y-2 text-[0.85rem] text-ink-3 sm:pl-11">
          {/* Who added it, only when that tells the owner something: an agent or another person. Once a person rewrites an
              agent's want (text_by "person"), the words are theirs and the line goes. An outsider's item (SPEC 16.2, a
              feedback task) always says so, and while it is held, that readers can't see it yet and how to let them. */}
          {isWriter && item.proposed_by && !done ? (
            // SPEC 26.10: a restock routine brought it back; held until a writer adds it back.
            <RestockProposal itemId={item.id} itemText={item.text} proposal={item.proposed_by} />
          ) : outsider ? (
            <OutsiderLine held={held && !done && isWriter} itemId={item.id} itemText={item.text} headingId={headingId} />
          ) : !(item.created_by.kind === "user" && item.created_by.handle === ownerHandle) && !(item.text_by === "person" && item.created_by.kind === "agent") && (
            <span className="inline-flex items-baseline gap-1.5">
              <span>Added by</span> <ActorTag actor={item.created_by} compact /> <Time ts={item.created_at} />
            </span>
          )}
          {inline ? (
            <InlineDate id={`${item.id}-due-ie`} fields={itemFields} value={item.due_at ?? null} label={`Due date for “${item.text.slice(0, 60)}”`}>
              {(due) => <DueChip due={due} done={done} />}
            </InlineDate>
          ) : (
            <DueChip due={item.due_at} done={done} />
          )}
          {sortControl("is-inline")}
        </div>
        {/* SPEC 30.2: the item's values, quiet, before its reactions; nothing on a list without fields. */}
        <div className="item-indent sm:pl-11 empty:hidden">
          <FieldLine item={item} opened={inPanel} />
        </div>
        {/* SPEC 28.1: tasks and research lists react on the item; a shopping list's item shows only what was set on it. */}
        {!held && (
          <div className="item-indent sm:pl-11">
            <ReactionRow target={{ kind: "item", id: item.id, itemId: item.id }} reactions={item.reactions} buttons={!shopping} label={`Your reaction to “${item.text}”`} />
          </div>
        )}
        {p && (
          // In an opened done row, one plain line with Undo beside it, not a box (review F9).
          <div className={`item-indent mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.9rem] sm:ml-11 ${inDoneRow ? "" : "rounded-md border border-deal/40 bg-deal-soft px-4 py-3"}`}>
            <span className="text-ink">
              Bought{boughtPrice ? <> for <strong>{formatMoney(boughtPrice.price, boughtPrice.currency)}</strong></> : null}
              {boughtRetailer ? ` at ${boughtRetailer}` : ""} by{" "}
              {who(p.purchased_by)},{" "}
              <Time ts={p.purchased_at} />
            </span>
            {isWriter && <UndoPurchase itemId={item.id} />}
          </div>
        )}
        {outsider ? <OutsiderDetails details={item.details} title={item.text} /> : <ItemDetails details={item.details} fold={layout === "sheet"} edit={inline ? { id: `${item.id}-details-ie`, fields: itemFields } : undefined} />}
        <div className="item-indent sm:pl-11 empty:hidden">
          <RelatedItems item={item} />
        </div>
        {(!held || done) && (!shopping || status === "waiting_on_owner" || !!item.status_note) && (
          <ItemStatusBar
            itemId={item.id}
            status={status}
            claimedBy={item.claimed_by}
            claimedAt={item.claimed_at}
            completion={item.completion}
            statusNote={item.status_note}
            statusNoteAt={item.status_note_at}
            fi={fi}
            canWrite={isWriter}
            outsider={outsider}
          />
        )}
        {/* SPEC 12.1: questions and answers are for writers only, on public lists too. */}
        {isWriter && <OwnerQuestion question={item.open_question ?? null} history={item.questions ?? []} />}
        {isWriter && item.routine_stops?.map((st) => <RoutineStopped key={st.routine_id} itemId={item.id} stop={st} />)}
      </header>

      {accepted && <AcceptedAnswer entry={accepted} />}

      {composerOpen && (
        // Owner, 29 Nov 2026: in the opened task the update field is open, one field, "just a comment". Above the
        // updates (newest first), so what is posted appears right under it.
        <div className="item-indent sm:pl-11">
          <UpdateComposer itemId={item.id} />
        </div>
      )}

      {!shopping ? (
        entries.length > 0 ? (
          <div className="item-entries item-text-entries item-indent grid gap-3 sm:pl-11">
            {textEntries.map((e) => (
              <TextEntryCard
                key={e.id}
                entry={e}
                fi={fi}
                comments={commentsFor("entry", e.id)}
                canWrite={isWriter}
                canEdit={canManage(e.author, user, role)}
                canDeleteComment={canDeleteComment}
                accepted={e.id === acceptedId}
                itemDone={done}
              />
            ))}
          </div>
        ) : (
          // With the field open its placeholder says it: no "No updates yet." too.
          !held && !composerOpen && <EmptyEntries status={status} fi={fi} quiet={quietEmpty} />
        )
      ) : entries.length > 0 && layout === "sheet" ? (
        <div className="item-indent">
          {sortControl("is-above")}
          {/* Each product row opens in place: its details, price history and comments under it. */}
          <EntrySheet
            sort={sheetSort}
            entries={entries}
            lowestId={lowest}
            boughtId={p?.entry_id ?? null}
            itemText={item.text}
            renderDetail={(e) => (
              <div className="max-w-xl">
                <EntryCard
                  anchor={false}
                  entry={e}
                  prices={prices[e.id] ?? null}
                  comments={commentsFor("entry", e.id)}
                  isLowest={e.id === lowest}
                  lowestText={lowestText}
                  boughtThis={p?.entry_id === e.id}
                  itemPurchased={!!p}
                  canWrite={isWriter}
                  canEdit={canManage(e.author, user, role)}
                  canDeleteComment={canDeleteComment}
                />
              </div>
            )}
          />
        </div>
      ) : entries.length > 0 ? (
        <div className={`item-entries item-indent grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 sm:pl-11`}>
          {entries.map((e, i) => (
            <EntryCard
              key={e.id}
              entry={e}
              prices={prices[e.id] ?? null}
              comments={commentsFor("entry", e.id)}
              isLowest={e.id === lowest}
                  lowestText={lowestText}
              boughtThis={p?.entry_id === e.id}
              itemPurchased={!!p}
              canWrite={isWriter}
              canEdit={canManage(e.author, user, role)}
              canDeleteComment={canDeleteComment}
              eagerImage={eager && i < 3}
            />
          ))}
        </div>
      ) : (
        !held && <EmptyEntries status={status} fi={fi} quiet={quietEmpty} />
      )}

      {/* An empty want stays one row: adding the first product is in its ⋯ menu. Once it has some, the add link shows. */}
      {!composerOpen && isWriter && entries.length > 0 && (
        <div className="item-indent sm:pl-11">
          <AddEntry itemId={item.id} fi={fi} currency={currencyHint} />
        </div>
      )}

      {(itemComments.length > 0 || guides.length > 0 || (isWriter && (item.heldGuides?.length ?? 0) > 0)) && (
        <div className="item-comments item-indent grid gap-3 sm:pl-11">
          <H3 className="eyebrow">{itemComments.length ? "Comments" : "Notes"}</H3>
          {/* Guides read as part of the conversation under the want: notes beside the comments, never products. */}
          <GuideNotes held={item.heldGuides ?? []} kept={guides} canWrite={isWriter} canManageEntry={(e) => canManage(e.author, user, role)} />
          <CommentList comments={itemComments} canDelete={canDeleteComment} />
          {isWriter && <CommentForm targetType="item" targetId={item.id} label={`Comment on this ${fi.item}`} />}
        </div>
      )}
    </section>
  );
}

const capitalize = (w: string) => (w ? w[0].toUpperCase() + w.slice(1) : w);

/** A want with nothing on it yet: a short note for open wants only; the status chip speaks for the rest. */
function EmptyEntries({ status, fi, quiet }: { status: string; fi: FormatInfo; quiet: boolean }) {
  if (quiet || status !== "open") return null;
  return <p className="entries-empty item-indent text-[0.88rem] text-ink-3 sm:pl-11">{fi.waiting}</p>;
}

/**
 * SPEC 16.2: an outsider's item (a feedback task). Held: one quiet Accept, in the row, no menu to open. Accepted: the
 * words are still marked as someone else's.
 */
function OutsiderLine({ held, itemId, itemText, headingId }: { held: boolean; itemId: string; itemText: string; headingId: string }) {
  // Accepted while the page is open: "Accepted" takes the button's place, so the rows below don't move.
  const [wasHeld] = useState(held);
  return (
    <span className={`inline-flex flex-wrap items-center gap-x-2 gap-y-1 ${wasHeld ? "min-h-11" : ""}`}>
      <span className="chip chip-warn">From outside</span>
      {held ? (
        <>
          <span>· not public yet</span>
          <AcceptItem itemId={itemId} itemText={itemText} headingId={headingId} />
        </>
      ) : (
        wasHeld && <span role="status">· Accepted</span>
      )}
    </span>
  );
}

/** One quiet action, in the row (no menu to open): the held item becomes an ordinary one. */
function AcceptItem({ itemId, itemText, headingId }: { itemId: string; itemText: string; headingId: string }) {
  const fetcher = useFetcher<{ ok?: boolean; error?: string }>();
  const busy = fetcher.state !== "idle";
  // The button goes away once accepted: keep keyboard focus on this item rather than dropping it to the page.
  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data?.ok) document.getElementById(headingId)?.focus();
  }, [fetcher.state, fetcher.data, headingId]);
  return (
    <fetcher.Form method="post" className="inline-flex items-center gap-2">
      <input type="hidden" name="intent" value="accept-item" />
      <input type="hidden" name="item_id" value={itemId} />
      <button className="btn btn-sm" disabled={busy} aria-label={`Accept “${itemText.slice(0, 60)}”`}>
        {busy ? "Accepting…" : "Accept"}
      </button>
      {fetcher.data?.error && <span className="form-error text-[0.8rem]">{fetcher.data.error}</span>}
    </fetcher.Form>
  );
}

/**
 * Someone else's words: plain text, never links (SPEC 8 and 16.2). A feedback task's details begin with the full report
 * its title was cut from, so the folded row shows only what the title doesn't: the expectation and where it came from.
 * "Show all" opens the whole text.
 */
function OutsiderDetails({ details, title }: { details: string | undefined; title: string }) {
  const [open, setOpen] = useState(false);
  if (!details) return null;
  const flat = (t: string) => t.replace(/\s+/g, " ").trim();
  const paras = details.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const said = flat(title.replace(/^(Bug|Expected|Request):\s*/, "")).replace(/…$/, "");
  const repeats = paras.length > 0 && said.length > 0 && flat(paras[0]!).startsWith(said);
  const rest = repeats ? paras.slice(1) : paras;
  const folded = rest.join(" · ");
  if (open) {
    return (
      <div className="item-indent grid max-w-3xl justify-items-start gap-1 sm:pl-11">
        <p className="item-details whitespace-pre-line break-words text-[0.95rem] text-ink-2">{details}</p>
        <button type="button" className="textlink-btn min-h-11 text-[0.85rem] text-ink-3 sm:min-h-0" aria-expanded onClick={() => setOpen(false)}>
          Show less
        </button>
      </div>
    );
  }
  // Folded: what the title doesn't say, and "Show all" on the same line (the title is clamped, so it is always offered).
  return (
    <div className="item-indent flex max-w-3xl items-end gap-3 sm:pl-11">
      <p className="item-details line-clamp-2 min-w-0 flex-1 break-words text-[0.9rem] text-ink-3">{folded}</p>
      <button type="button" className="textlink-btn min-h-11 flex-none text-[0.85rem] text-ink-3 sm:min-h-0" aria-expanded={false} onClick={() => setOpen(true)}>
        Show all
      </button>
    </div>
  );
}

/** Share with an agent, opened on the page (from a list card's menu on /app): the same step as in the Share menu. */
function ShareAgentPanel({ listId, listUrl, existing, onList }: { listId: string; listUrl: string; existing: string[]; onList?: string[] }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
    heading.current?.scrollIntoView({ block: "nearest" });
  }, []);
  return (
    <section aria-labelledby="share-agent-h" className="card grid max-w-xl gap-2 p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 id="share-agent-h" ref={heading} tabIndex={-1} className="text-[1.15rem] font-semibold outline-none">
          Share with an agent
        </h2>
        <Link to={`/l/${listId}`} replace preventScrollReset className="btn btn-ghost btn-xs">
          Done
        </Link>
      </div>
      <ShareWithAgent listId={listId} listUrl={listUrl} existing={existing} onList={onList} />
      <noscript>
        <p className="text-[0.9rem] text-ink-2">
          This step needs JavaScript. You can make a key for an agent in <a href={`/app/lists/${listId}/settings#keys-h`} className="link">Settings › Agents</a>.
        </p>
      </noscript>
    </section>
  );
}

function UndoPurchase({ itemId }: { itemId: string }) {
  const fetcher = useFetcher();
  return (
    <fetcher.Form method="post" className="undo-purchase ml-auto">
      <input type="hidden" name="intent" value="unpurchase" />
      <input type="hidden" name="item_id" value={itemId} />
      <button className="btn-quiet" disabled={fetcher.state !== "idle"}>
        Undo
      </button>
    </fetcher.Form>
  );
}

function AddItem({
  listId,
  empty,
  fi,
  isPrivate,
  currency: hint,
  agenda = false,
  fields = [],
}: {
  listId: string;
  empty: boolean;
  fi: FormatInfo;
  isPrivate: boolean;
  currency?: string;
  agenda?: boolean;
  fields?: Field[];
}) {
  const currency = useCurrency(hint);
  const hydrated = useHydrated();
  const tzOffset = hydrated ? String(new Date().getTimezoneOffset()) : "";
  const fetcher = useFetcher<{ ok?: boolean; error?: string; itemId?: string }>();
  const busy = fetcher.state !== "idle";
  const added = fetcher.state === "idle" && fetcher.data?.ok && fetcher.data.itemId ? fetcher.data.itemId : null;
  const [promptFor, setPromptFor] = useState<string | null>(null);
  // Details already written on the add form: no need to ask again.
  const hadDetails = useRef(false);
  useEffect(() => {
    if (added && !hadDetails.current && !agenda) setPromptFor(added);
  }, [added, agenda]);

  if (agenda) {
    const hasCategory = fields.some((f) => f.type === "choice" && f.key.toLowerCase() === "category");
    const disclosureLabel = hasCategory
      ? "Add due date, category & notes"
      : fields.length > 0
        ? "Add due date, labels & notes"
        : "Add due date & notes";
    const placeholder = fi.format === "tasks" ? "Add a task…" : moneyPlaceholder(fi.itemPlaceholder, currency);
    return (
      <section id="add-item" aria-labelledby="add-item-h" className="add-item ag-add-card scroll-mt-24">
        <h2 id="add-item-h" className="sr-only">
          {empty ? fi.addItemFirst : fi.addItemTitle}
        </h2>
        <fetcher.Form
          method="post"
          className="grid gap-1"
          onSubmit={(e) => {
            const form = e.currentTarget;
            stampTzOffset(form);
            const d = form.elements.namedItem("details") as HTMLTextAreaElement | null;
            hadDetails.current = !!d?.value.trim();
            requestAnimationFrame(() => form.reset());
          }}
        >
          <input type="hidden" name="intent" value="add-item" />
          <input type="hidden" name="list_id" value={listId} />
          <input type="hidden" name="due_tz_offset" value={tzOffset} />
          <div className="ag-add-row">
            <label htmlFor="new-item" className="sr-only">
              {fi.addItemTitle}
            </label>
            <input id="new-item" name="text" required maxLength={500} placeholder={placeholder} className="ag-add-input" />
            <button className="ag-add-btn" disabled={busy}>
              {busy ? "Adding…" : "Add"}
            </button>
          </div>
          <details className="ag-add-disclosure group">
            <summary>
              <span>{disclosureLabel}</span>
              <span aria-hidden="true" className="inline-block w-[0.6em] text-center transition group-open:rotate-90">
                ›
              </span>
            </summary>
            <div className="ag-add-extra">
              <div className="ag-add-grid">
                <label className="field content-start" htmlFor="new-item-due">
                  <span className="label">Due date</span>
                  <input id="new-item-due" name="due_at" type="date" className="input" />
                </label>
                <label className="field content-start" htmlFor="new-item-due-time">
                  <span className="label">Time (optional)</span>
                  <input id="new-item-due-time" name="due_time" type="time" className="input" />
                </label>
                {fields.map((f) => {
                  const id = `new-item-field-${f.key}`;
                  const label = fieldName(f.key);
                  return (
                    <label key={f.key} className="field content-start" htmlFor={id}>
                      <span className="label">{label}</span>
                      <input type="hidden" name={`field_type_${f.key}`} value={f.type} />
                      {f.type === "choice" ? (
                        <select id={id} name={`field_${f.key}`} className="select" defaultValue="">
                          <option value="">None</option>
                          {f.options.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : f.type === "date" ? (
                        <input id={id} name={`field_${f.key}`} type="date" className="input" />
                      ) : f.type === "number" ? (
                        <input id={id} name={`field_${f.key}`} type="number" step="any" className="input" />
                      ) : (
                        <input id={id} name={`field_${f.key}`} type="url" placeholder="https://…" className="input" />
                      )}
                    </label>
                  );
                })}
              </div>
              <label className="field" htmlFor="new-item-details">
                <span className="label">Notes</span>
                <textarea id="new-item-details" name="details" maxLength={2000} placeholder={fi.detailsPlaceholder} className="textarea min-h-16" />
              </label>
            </div>
          </details>
        </fetcher.Form>
        {fetcher.data?.error && <p className="form-error mt-2" role="alert">{fetcher.data.error}</p>}
      </section>
    );
  }

  return (
    <section id="add-item" aria-labelledby="add-item-h" className={`add-item scroll-mt-24 ${empty ? "card p-5" : ""}`}>
      <h2 id="add-item-h" className={empty ? "text-xl font-semibold" : "sr-only"}>
        {empty ? fi.addItemFirst : fi.addItemTitle}
      </h2>
      {empty && (
        <p className="mt-1 text-[0.9rem] text-ink-3">
          {fi.addItemHint}
          {!isPrivate ? " The list becomes public once it has an item." : ""}
        </p>
      )}
      {promptFor && <DetailsPrompt itemId={promptFor} fi={fi} onDone={() => setPromptFor(null)} />}
      <fetcher.Form
        method="post"
        className={`${empty ? "mt-4" : ""} grid ${empty ? "gap-2" : "gap-1"}`}
        onSubmit={(e) => {
          const form = e.currentTarget;
          stampTzOffset(form);
          const d = form.elements.namedItem("details") as HTMLTextAreaElement | null;
          hadDetails.current = !!d?.value.trim();
          requestAnimationFrame(() => form.reset());
        }}
      >
        <input type="hidden" name="intent" value="add-item" />
        <input type="hidden" name="due_tz_offset" value={tzOffset} />
        <div className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="new-item" className="sr-only">
            {fi.addItemTitle}
          </label>
          <input id="new-item" name="text" required maxLength={500} placeholder={moneyPlaceholder(fi.itemPlaceholder, currency)} className="input flex-1" />
          {/* Blue even beside the agent card: the quiet style was near-black on black in dark mode (review H5). */}
          <button className="btn btn-want" disabled={busy}>
            {busy ? "Adding…" : `Add ${fi.item}`}
          </button>
        </div>
        <details className="group">
          <summary className="textlink-btn gap-1.5 text-[0.85rem] no-underline">
            <span className="underline decoration-line-strong underline-offset-[3px]">Add details or a due date</span>
            <span aria-hidden="true" className="inline-block w-[0.6em] text-center transition group-open:rotate-90">
              ›
            </span>
          </summary>
          <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_11rem_9rem]">
            <label className="field" htmlFor="new-item-details">
              <span className="label">Details</span>
              <textarea id="new-item-details" name="details" maxLength={2000} placeholder={fi.detailsPlaceholder} className="textarea min-h-20" />
            </label>
            <label className="field content-start" htmlFor="new-item-due">
              <span className="label">Due date</span>
              <input id="new-item-due" name="due_at" type="date" className="input" />
            </label>
            <label className="field content-start" htmlFor="new-item-due-time">
              <span className="label">Time (optional)</span>
              <input id="new-item-due-time" name="due_time" type="time" className="input" />
            </label>
          </div>
        </details>
      </fetcher.Form>
      {fetcher.data?.error && <p className="form-error mt-2" role="alert">{fetcher.data.error}</p>}
    </section>
  );
}

/** "Move to…": every other column, each a plain form post (the same a drag makes; works without JavaScript). */
function MoveTo({ item, groupBy, doneName }: { item: ItemWithEntries; groupBy: Field | null; doneName: string }) {
  const here = columnOf(item, groupBy);
  const columns = moveColumns(groupBy, { open: "Open", working: "In progress", done: doneName }).filter((c) => c.key !== here);
  return (
    <MenuSub label="Move to…">
      <div className="grid">
        {columns.map((c) => (
          <MoveButton key={c.key} itemId={item.id} column={c} />
        ))}
      </div>
    </MenuSub>
  );
}

function MoveButton({ itemId, column }: { itemId: string; column: Column }) {
  const fetcher = useFetcher<{ ok?: boolean; error?: string }>();
  return (
    <fetcher.Form method="post">
      {Object.entries(moveForm(itemId, column.move)).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <button className="menu-item w-full" disabled={fetcher.state !== "idle"}>
        {column.name}
      </button>
      {fetcher.data?.error && (
        <p className="form-error px-3" role="alert">
          {fetcher.data.error}
        </p>
      )}
    </fetcher.Form>
  );
}

function AddEntry({ itemId, fi, currency }: { itemId: string; fi: FormatInfo; currency?: string }) {
  return (
    <details className="add-entry w-full">
      <summary className="add-link">
        <Icon name="plus" />
        {fi.addEntryLabel}
      </summary>
      <div className="card mt-2 p-4">
        {fi.format === "shopping" ? <EntryForm itemId={itemId} currency={currency} /> : fi.format === "tasks" ? <UpdateComposer itemId={itemId} /> : <TextEntryForm itemId={itemId} fi={fi} />}
      </div>
    </details>
  );
}

/**
 * Outside suggestions. Untrusted third-party text: rendered as plain text only. No links,
 * no images loaded from their URLs. This section only renders for writers.
 */
function Suggestions({ suggestions, routines, me, shopping, guides = 0 }: { suggestions: Array<{ entry: Entry; item: Pick<Item, "id" | "text"> }>; routines: RoutineSummary[] | null; me: string | null; shopping: boolean; guides?: number }) {
  // SPEC 20.3: a routine's suggestions are not from outside agents; with any of them, the heading says only how many.
  const anyRoutine = suggestions.some((s) => routineOf(s.entry));
  const anyStranger = suggestions.some((s) => !routineOf(s.entry));
  const groups: Array<{ item: Pick<Item, "id" | "text">; entries: Entry[] }> = [];
  for (const s of suggestions) {
    const g = groups.find((x) => x.item.id === s.item.id);
    if (g) g.entries.push(s.entry);
    else groups.push({ item: s.item, entries: [s.entry] });
  }
  // The routines whose suggestions are here and that are running: "Pause this routine" once, at the foot.
  const ids = new Set(suggestions.map((s) => routineOf(s.entry)?.id).filter(Boolean));
  const active = (routines ?? []).filter((r) => ids.has(r.id) && !r.paused && !r.blocked_reason);
  return (
    <section aria-labelledby="sugg-h" className="untrusted grid gap-4 p-4 sm:p-6">
      <div>
        <h2 id="sugg-h" className="text-[1.15rem] font-semibold">
          <Sticker name="suggestions" size={30} />{" "}
          {plural(suggestions.length, "suggestion")}
          {guides > 0 ? ` and ${plural(guides, "guide")} to look at` : anyRoutine ? "" : " from outside agents"}
        </h2>
        <p className="mt-1 max-w-2xl text-[0.88rem] text-ink-2">
          {anyStranger ? "Only writers see these. Links from outside agents stay as text until you promote one." : "Only writers see these."}
        </p>
      </div>
      {/* Grouped under their want once (owner's real list, 28 Nov 2026: nine cards each said "For …"). */}
      {groups.map((g) => (
        <section key={g.item.id} aria-labelledby={`sugg-${g.item.id}`} className="grid gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h3 id={`sugg-${g.item.id}`} className="min-w-0 break-words text-[0.95rem] font-semibold">
              “{g.item.text}”
            </h3>
            <span className="text-[0.82rem] text-ink-3">{plural(g.entries.length, "suggestion")}</span>
          </div>
          <ul className="grid gap-2 lg:grid-cols-2">
            {g.entries.map((e) =>
              // The person's own search routine: shown as a thing (picture, title that opens, where from). A stranger's
              // suggestion stays text only, its link not clickable.
              routineOf(e) ? (
                <RoutineSuggestion key={e.id} entry={e} routines={routines} me={me} shopping={shopping} />
              ) : (
                <SuggestionCard key={e.id} entry={e} />
              ),
            )}
          </ul>
          {/* One tap clears a want's suggestions: also how a routine learns to stop looking for it. */}
          {g.entries.length > 1 && <RejectMany ids={g.entries.map((e) => e.id)} label={`Reject these ${g.entries.length}`} what={`the suggestions for “${g.item.text}”`} />}
        </section>
      ))}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-3">
        {active.map((r) => (
          <PauseRoutine key={r.id} routine={r} named={active.length > 1} />
        ))}
        {suggestions.length > 1 && groups.length > 1 && <RejectMany ids={suggestions.map((s) => s.entry.id)} label={`Reject all ${suggestions.length}`} what="every suggestion here" confirm />}
      </div>
    </section>
  );
}

/** "Pause this routine", once at the foot of the panel (per routine, named, when there are several). */
function PauseRoutine({ routine: r, named }: { routine: RoutineSummary; named: boolean }) {
  const f = useFetcher<{ ok?: boolean; error?: string }>();
  return (
    <f.Form method="post">
      <input type="hidden" name="intent" value="routine-pause" />
      <input type="hidden" name="routine_id" value={r.id} />
      <button className="textlink-btn text-[0.88rem]" disabled={f.state !== "idle"}>
        {f.state !== "idle" ? "Pausing…" : named ? `Pause “${r.name}”` : "Pause this routine"}
      </button>
      {f.data?.error && <span className="form-error ml-2">{f.data.error}</span>}
    </f.Form>
  );
}

/** Reject several suggestions in one tap (the existing reject, once each). The whole panel asks first. */
function RejectMany({ ids, label, what, confirm = false }: { ids: string[]; label: string; what: string; confirm?: boolean }) {
  const f = useFetcher<{ ok?: boolean; error?: string }>();
  const form = (text: string) => (
    <f.Form method="post" className="inline-flex">
      <input type="hidden" name="intent" value="reject-entries" />
      {ids.map((id) => (
        <input key={id} type="hidden" name="entry_id" value={id} />
      ))}
      <button className="btn-quiet" disabled={f.state !== "idle"}>
        {f.state !== "idle" ? "Rejecting…" : text}
        <span className="sr-only">: {what}</span>
      </button>
    </f.Form>
  );
  if (!confirm) return <div className="flex">{form(label)}{f.data?.error && <span className="form-error ml-2">{f.data.error}</span>}</div>;
  return (
    <details className="row-remove">
      <summary className="hit textlink-btn text-[0.88rem]">
        <span className="rr-closed">{label}</span>
        <span className="rr-open text-ink-2">Cancel</span>
      </summary>
      <div className="row-remove-body">
        <span className="text-[0.85rem] text-ink-2">Reject {what}?</span>
        {form("Yes, reject them")}
      </div>
    </details>
  );
}

function SuggestionCard({ entry: e }: { entry: Entry }) {
  const fetcher = useFetcher<{ ok?: boolean; error?: string }>();
  const pendingIntent = fetcher.formData?.get("intent");
  const doneIntent = fetcher.state === "idle" && fetcher.data?.ok ? "done" : null;
  if (doneIntent) return null;
  const p = e.current_price;
  return (
    <li className="card grid gap-2 p-4" aria-label={`Suggestion: ${e.title}`}>
      <p className="whitespace-pre-line break-words font-semibold">{e.title}</p>
      {p && (
        <p className="price text-[1.4rem]">
          {formatMoney(p.price, p.currency)}
          {p.original_price && <span className="price-was ml-2 font-sans text-[0.9rem] font-normal">{formatMoney(p.original_price, p.currency)}</span>}
        </p>
      )}
      {/* A routine's own "not checked" line is in its byline below: not said twice. */}
      {e.description && <p className="whitespace-pre-line break-words text-[0.88rem] text-ink-2">{e.description}</p>}
      <dl className="grid gap-1 text-[0.8rem]">
        {e.retailer && (
          <div className="flex gap-2">
            <dt className="text-ink-3">Retailer</dt>
            <dd className="break-words">{e.retailer}</dd>
          </div>
        )}
        <div className="grid gap-0.5">
          <dt className="text-ink-3">Link (not opened)</dt>
          <dd className="plain-url">{e.product_url}</dd>
        </div>
        {e.image_url && (
          <div className="grid gap-0.5">
            <dt className="text-ink-3">Image link (not loaded)</dt>
            <dd className="plain-url">{e.image_url}</dd>
          </div>
        )}
        {e.coupon_code && (
          <div className="flex gap-2">
            <dt className="text-ink-3">Coupon</dt>
            <dd className="font-mono">{e.coupon_code}</dd>
          </div>
        )}
      </dl>
      <div className="flex flex-wrap items-center gap-2 text-[0.8rem] text-ink-3">
        <ActorTag actor={e.author} /> <Time ts={e.created_at} />
      </div>
      <fetcher.Form method="post" className="mt-1 flex flex-wrap gap-2">
        <input type="hidden" name="entry_id" value={e.id} />
        <button name="intent" value="promote" className="btn btn-ghost btn-sm" disabled={fetcher.state !== "idle"}>
          {pendingIntent === "promote" ? "Promoting…" : "Promote to list"}
        </button>
        <button name="intent" value="reject" className="btn-quiet" disabled={fetcher.state !== "idle"}>
          {pendingIntent === "reject" ? "Rejecting…" : "Reject"}
        </button>
        <button name="intent" value="mark-spam-entry" className="btn-quiet min-h-11" disabled={fetcher.state !== "idle"}>
          {pendingIntent === "mark-spam-entry" ? "Marking…" : "Mark as spam"}
        </button>
      </fetcher.Form>
      {fetcher.data?.error && <p className="form-error" role="alert">{fetcher.data.error}</p>}
    </li>
  );
}

/** "Show more comments": loads further pages of the list's comments on demand. */
function useMoreComments(listId: string, initialCursor: string | null) {
  const fetcher = useFetcher<Page<Comment>>();
  const [comments, setComments] = useState<Comment[]>([]);
  const [cursor, setCursor] = useState<string | null>(initialCursor);

  // A fresh loader result (navigation or live revalidation) restarts from its cursor.
  useEffect(() => {
    setComments([]);
    setCursor(initialCursor);
  }, [listId, initialCursor]);

  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data) {
      const page = fetcher.data;
      setComments((prev) => [...prev, ...page.data]);
      setCursor(page.next_cursor);
    }
  }, [fetcher.state, fetcher.data]);

  const loadMore = useCallback(() => {
    if (cursor) fetcher.load(`/l/${encodeURIComponent(listId)}/comments?cursor=${encodeURIComponent(cursor)}`);
  }, [cursor, listId, fetcher]);

  return { comments, hasMore: Boolean(cursor), loading: fetcher.state !== "idle", loadMore };
}

/**
 * Deep links from agents and msgblast (#itm_…, #ent_…, #cmt_…): open any collapsed section
 * holding the target, scroll it below the sticky header and flash it briefly.
 */
function useDeepLinks() {
  const location = useLocation();
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!/^(itm|ent|cmt)_[A-Za-z0-9_-]+$/.test(id)) return;
    const el = document.getElementById(id);
    if (!el) return;
    for (let p = el.parentElement; p; p = p.parentElement) {
      if (p instanceof HTMLDetailsElement && !p.open) p.open = true;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() => {
      el.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
      el.classList.remove("deep-target");
      void el.offsetWidth; // restart the animation on repeat visits
      el.classList.add("deep-target");
    });
    const t = setTimeout(() => el.classList.remove("deep-target"), 2400);
    return () => clearTimeout(t);
  }, [location.hash, location.key]);
}

/**
 * Checklist style: a big box per item. Writers tick it to mark the item bought (shopping) or
 * done (tasks, research), and untick to undo.
 */
function yearAhead(iso: string) {
  const d = new Date(iso);
  return String(d.getUTCFullYear() + (d.getUTCMonth() >= 9 ? 1 : 0));
}

/**
 * After adding an item: one light, skippable prompt for what an agent would need (budget or size,
 * where and by when, context), stored in the item's details.
 */
export function DetailsPrompt({ itemId, fi, onDone }: { itemId: string; fi: FormatInfo; onDone: () => void }) {
  const fetcher = useFetcher<{ ok?: boolean; error?: string }>();
  const uid = useId();
  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data?.ok) onDone();
  }, [fetcher.state, fetcher.data, onDone]);
  return (
    <fetcher.Form method="post" className="mb-3 grid gap-2 rounded-md border border-line bg-sunk p-3">
      <input type="hidden" name="intent" value="add-details" />
      <input type="hidden" name="item_id" value={itemId} />
      <label htmlFor={`${uid}-d`} className="label">
        Added. Anything an agent needs?
      </label>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <textarea id={`${uid}-d`} name="details" maxLength={2000} rows={1} placeholder={fi.detailsPrompt} className="textarea textarea-line flex-1" autoFocus />
        <button className="btn btn-ghost" disabled={fetcher.state !== "idle"}>
          Save
        </button>
        <button type="button" className="btn-quiet" onClick={onDone}>
          Skip
        </button>
      </div>
      {fetcher.data?.error && <p className="form-error">{fetcher.data.error}</p>}
    </fetcher.Form>
  );
}

/**
 * The pulse of the lonely "Share list" button follows Reduce Motion: with it on, the ring is held still. Set this to true
 * to let the pulse run regardless (the one line to change; app.css .share-invite.pulse-always).
 */
const SHARE_PULSE_ALWAYS = false;

/**
 * Wraps the Share menu while the list has nobody else on it. Opening the menu once stops the pulse for this list, and
 * that is remembered on this browser (localStorage, when it's there).
 */
function ShareInvite({ listId, on, children }: { listId: string; on: boolean; children: React.ReactNode }) {
  const box = useRef<HTMLSpanElement>(null);
  const key = `share-seen:${listId}`;
  useEffect(() => {
    const el = box.current;
    if (!on || !el) return;
    const mark = () => el.querySelector(".share-invite")?.classList.add("is-seen");
    try {
      if (localStorage.getItem(key)) mark();
    } catch {
      // storage blocked: the pulse runs its few cycles and stops on its own
    }
    const pop = el.querySelector("[popover]");
    const onToggle = (e: Event) => {
      if ((e as ToggleEvent).newState !== "open") return;
      mark();
      try {
        localStorage.setItem(key, "1");
      } catch {
        // ignore
      }
    };
    pop?.addEventListener("toggle", onToggle);
    return () => pop?.removeEventListener("toggle", onToggle);
  }, [on, key]);
  return (
    <span ref={box} className="contents">
      {children}
    </span>
  );
}

type JustChecked = { itemId: string; text: string; shopping: boolean };
/** Set by a box the moment it's checked, so the list can offer Undo even as the row moves to the Done group. */
export const CheckedContext = createContext<((c: JustChecked | null) => void) | null>(null);
const DONE_SHOWN = 3;

/** "Bought “Wool socks”. Undo": right after a check-off, at the bottom of the screen, until undone or after a while. */
function UndoCheck({ checked, fi, doneWord, onDone }: { checked: JustChecked; fi: FormatInfo; doneWord?: string; onDone: () => void }) {
  const fetcher = useFetcher<{ ok?: boolean; error?: string }>();
  useEffect(() => {
    const t = setTimeout(onDone, 12_000);
    return () => clearTimeout(t);
  }, [onDone]);
  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data?.ok) onDone();
  }, [fetcher.state, fetcher.data, onDone]);
  const doneLabel = doneWord ?? fi.done;
  const word = doneLabel[0].toUpperCase() + doneLabel.slice(1);
  return (
    <div role="status" className="undo-check">
      <span className="min-w-0 flex-1 truncate">
        {word} “{checked.text}”.
      </span>
      <fetcher.Form method="post">
        {checked.shopping ? (
          <input type="hidden" name="intent" value="unpurchase" />
        ) : (
          <>
            <input type="hidden" name="intent" value="set-status" />
            <input type="hidden" name="status" value="open" />
          </>
        )}
        <input type="hidden" name="item_id" value={checked.itemId} />
        <button className="btn btn-sm" disabled={fetcher.state !== "idle"}>
          Undo<span className="sr-only"> {doneLabel.toLowerCase()} for {checked.text}</span>
        </button>
      </fetcher.Form>
      {fetcher.data?.error && <span className="form-error w-full">{fetcher.data.error}</span>}
    </div>
  );
}

export function ChecklistBox({
  itemId,
  text,
  bought,
  canWrite,
  shopping,
  doneWord,
  waiting = false,
}: {
  itemId: string;
  text: string;
  bought: boolean;
  canWrite: boolean;
  shopping: boolean;
  doneWord: string;
  /** The item has an open question: the server will refuse to finish it until it's answered. */
  waiting?: boolean;
}) {
  const fetcher = useFetcher<{ ok?: boolean; error?: string }>();
  const setJustChecked = useContext(CheckedContext);
  const busy = fetcher.state !== "idle";
  // No optimistic tick: the box shows what the server says. A refusal (an open question, a claim)
  // comes back as an error, shown next to the box with a way to the question.
  const checked = bought;
  const error = fetcher.state === "idle" ? fetcher.data?.error : undefined;
  // Refused (an open question, a claim): no Undo to offer.
  useEffect(() => {
    if (error) setJustChecked?.(null);
  }, [error, setJustChecked]);
  if (!canWrite) {
    // Visitors get a status mark, not something that looks tickable: a tick when done, a small dot while open.
    return checked ? (
      <span className="check-toggle is-checked" aria-hidden="true">
        ✓
      </span>
    ) : (
      <span className="check-toggle status-open" aria-hidden="true" />
    );
  }
  return (
    <fetcher.Form method="post" className="relative" onSubmit={() => setJustChecked?.(checked ? null : { itemId, text, shopping })}>
      {shopping ? (
        <input type="hidden" name="intent" value={checked ? "unpurchase" : "purchase"} />
      ) : (
        <>
          <input type="hidden" name="intent" value="set-status" />
          <input type="hidden" name="status" value={checked ? "open" : "done"} />
        </>
      )}
      <input type="hidden" name="item_id" value={itemId} />
      <button
        type="submit"
        role="checkbox"
        aria-checked={checked}
        aria-busy={busy || undefined}
        aria-label={checked ? `Mark “${text}” not ${doneWord}` : `Mark “${text}” ${doneWord}`}
        className={`check-toggle ${busy ? "opacity-60" : ""}`}
        disabled={busy}
      >
        {checked ? "✓" : ""}
      </button>
      {error && (
        <p role="alert" className="check-refusal">
          {error}{" "}
          {waiting && (
            <a href={`#${itemId}`} className="link font-medium">
              Answer the question
            </a>
          )}
        </p>
      )}
    </fetcher.Form>
  );
}

/** After keeping a list from a claim link: who made it, and where to share it. Shown once; "Got it" hides it now. */
function KeptNote({ listId, kept, isPrivate }: { listId: string; kept: { kind: "unclaimed" | "handover"; by: string }; isPrivate: boolean }) {
  const [shown, setShown] = useState(true);
  if (!shown) return null;
  return (
    <div role="status" className="card flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 text-[0.95rem]">
      <p className="min-w-0 flex-1">
        {kept.kind === "unclaimed" ? `This list was started by ${kept.by}.` : `${kept.by} made this list for you. It's yours now.`}
        {isPrivate ? " It is private." : ""} Share it or connect more agents in{" "}
        <Link to={`/app/lists/${listId}/settings`} className="link">
          Settings
        </Link>
        .
      </p>
      <button type="button" className="btn btn-ghost btn-xs" onClick={() => setShown(false)}>
        Got it
      </button>
    </div>
  );
}

/** Inside an opened done row: the row's summary already says the title, so the item says its status once (review F9, H6). */
const InDoneRow = createContext(false);

/** A finished want as one line ("Bought · $649.99 at Harbor Electronics · you, Tuesday"); the whole item opens under it. */
function DoneRow({ item, fi, doneWord, children, tick = false }: { item: ItemWithEntries; fi: FormatInfo; doneWord?: string; children: React.ReactNode; tick?: boolean }) {
  const who = useActorLabel();
  const now = useNow();
  const p = item.purchase;
  const c = item.completion;
  const at = p?.purchased_at ?? c?.completed_at ?? null;
  const by = p?.purchased_by ?? c?.completed_by ?? null;
  // The weekday in the visitor's time zone once hydrated; in UTC before, so the server's render matches (a mismatch
  // regenerates the whole page and loses an early tap on a menu).
  const hydrated = useHydrated();
  const when = at
    ? now - Date.parse(at) < 86_400_000
      ? timeAgo(at, now)
      : now - Date.parse(at) < 6 * 86_400_000
      ? new Date(at).toLocaleDateString("en-US", { weekday: "long", ...(hydrated ? {} : { timeZone: "UTC" }) })
      : formatDate(at)
    : null;
  const doneLabel = doneWord ?? fi.done;
  const word = doneLabel[0].toUpperCase() + doneLabel.slice(1);
  const detail = [
    word,
    p?.price ? `${formatMoney(p.price, p.currency ?? "USD", { cents: true })}${p.retailer ? ` at ${p.retailer}` : ""}` : p?.retailer ? `at ${p.retailer}` : null,
    by || when ? [by ? who(by) : null, when].filter(Boolean).join(", ") : null,
  ].filter(Boolean);
  const row = (
    <details className={`done-row group ${tick ? "min-w-0 flex-1" : ""}`}>
      <summary className="flex cursor-pointer items-start gap-3 rounded-md px-1 py-2">
        {!tick && (
          <span aria-hidden="true" className="mt-0.5 grid h-6 w-6 flex-none place-items-center rounded-full bg-deal text-[0.8rem] font-bold text-card">
            ✓
          </span>
        )}
        <span className="min-w-0 flex-1">
          {/* The whole title, wrapping (H6: "still cut"). */}
          <span className="block break-words text-ink-2 line-through decoration-ink-3/60">{item.text}</span>
          <span className="done-detail block text-[0.85rem] text-ink-3">{detail.join(" · ")}</span>
        </span>
        <span aria-hidden="true" className="mt-1 text-ink-3 transition group-open:rotate-90">
          ›
        </span>
      </summary>
      <div className="mt-2">
        <InDoneRow.Provider value={true}>{children}</InDoneRow.Provider>
      </div>
    </details>
  );
  if (!tick) return row;
  // A checklist's tick unticks (owner via review, 26 Nov 2026). It sits beside the summary, as on the open rows, never
  // inside it (a control inside a control).
  return (
    <div className="done-row-wrap flex items-start gap-3">
      <span className="done-row-tick mt-2 ml-3">
        <ChecklistBox itemId={item.id} text={item.text} bought canWrite shopping={fi.format === "shopping"} doneWord={doneLabel} />
      </span>
      {row}
    </div>
  );
}

/** "3 people · 2 agents": opens who they are. Counts for writers only (ListSummary.access). */
function WhoHasAccess({ counts, who, listId }: { counts: NonNullable<ListSummary["access"]>; who: ListAccess | null; listId: string }) {
  const { user } = useRootData();
  // "1 person" alone is just the viewer: left out, as are zero counts.
  const label = [
    ...(counts.people > 1 ? [plural(counts.people, "person", "people")] : []),
    ...(counts.agents ? [plural(counts.agents, "agent")] : []),
    ...(counts.pending_invites ? [`${counts.pending_invites} invited`] : []),
  ].join(" · ");
  const me = (handle: string) => (user?.handle === handle ? "you" : handle);
  return (
    <Menu label={`Who can write this list: ${label}`} triggerClass="textlink-btn text-ink-2" trigger={<>{label}</>} wide>
      <div className="grid gap-3 p-3 text-[0.88rem]">
        {who ? (
          <>
            <AccessGroup title="People" rows={who.people.map((p) => `${me(p.handle)}${p.role === "owner" ? " (owner)" : ""}`)} />
            <AccessGroup title="Agents" rows={who.agents.map((a) => `${a.name} · ${user?.handle === a.owner_handle ? "your agent" : `${a.owner_handle}'s agent`}`)} />
            <AccessGroup title="Invited" rows={who.pending_invites.map((i) => i.email)} />
          </>
        ) : null}
        <Link to={`/app/lists/${listId}/settings#members-h`} className="link w-fit">
          Sharing settings
        </Link>
      </div>
    </Menu>
  );
}

function AccessGroup({ title, rows }: { title: string; rows: string[] }) {
  if (!rows.length) return null;
  return (
    <div className="grid gap-1">
      <p className="label">{title}</p>
      <ul className="grid gap-0.5 text-ink-2">
        {rows.map((r, i) => (
          <li key={i} className="break-words">
            {r}
          </li>
        ))}
      </ul>
    </div>
  );
}

function LockIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true" className="flex-none self-center">
      <rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

/** Lock marker for private lists: a soft pill, or `bare` (icon and word) inside a meta line. */
export function PrivateBadge({ bare = false }: { bare?: boolean }) {
  if (bare)
    return (
      <span className="inline-flex items-baseline gap-1 text-ink-2">
        <LockIcon />
        <span>Private</span>
      </span>
    );
  return (
    <span className="chip font-sans text-[0.72rem] font-medium normal-case tracking-normal">
      <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true">
        <rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor" />
        <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" strokeWidth="1.6" />
      </svg>
      Private
    </span>
  );
}

/* ---------------------------------------------------------------- Routines (SPEC 20.3) */


/** The routine that posted a suggestion, when one did. */
function routineOf(e: Entry) {
  return e.author.kind === "outside" ? (e.author.routine ?? null) : null;
}

/**
 * One quiet line under the header while any routine on the list is active, for writers: its name, its schedule and
 * whose key, linking to the list's routines. Its name may be an agent's: shown in quotes, as a name.
 */
function RoutineLine({ list, me }: { list: ListSummary; me: string | null }) {
  const active = (list.routines ?? []).filter((r) => !r.paused && !r.blocked_reason);
  if (!active.length) return null;
  return (
    <ul className="mt-2 grid gap-0.5 text-[0.88rem] text-ink-3">
      {active.map((r) => (
        <li key={r.id}>
          <Link to={`/app/lists/${list.id}/settings#routines`} className="inline-block min-h-6 py-0.5 hover:text-ink hover:underline">
            {r.kind === "list_changes" || r.kind === "notion_sync" ? r.schedule_text : <>{agentWroteName(r) ? `“${r.name}”` : r.name} · {r.schedule_text}</>}
            {r.key_holder && <> · {r.key_holder.handle === me ? "your" : `@${r.key_holder.handle}'s`} {r.kind === "agent_check" ? "API key" : "Exa key"}</>}
          </Link>
        </li>
      ))}
    </ul>
  );
}


/** SPEC 20.6: a routine stopped looking for this want after two rejected rounds; any writer can ask it to look again. */
function RoutineStopped({ itemId, stop }: { itemId: string; stop: NonNullable<Item["routine_stops"]>[number] }) {
  const f = useFetcher<{ ok?: boolean; error?: string; message?: string }>();
  if (f.state === "idle" && f.data?.ok) return <p className="text-[0.85rem] text-ink-3" role="status">{f.data.message}</p>;
  return (
    <f.Form method="post" className="flex flex-wrap items-center gap-x-2 text-[0.85rem] text-ink-3">
      <input type="hidden" name="intent" value="routine-item-resume" />
      <input type="hidden" name="routine_id" value={stop.routine_id} />
      <input type="hidden" name="item_id" value={itemId} />
      <span className="w-full">This routine stopped looking for this: you rejected its last two rounds.</span>
      <button className="textlink-btn text-[0.85rem]" disabled={f.state !== "idle"} title={stop.routine_name}>
        Search again<span className="sr-only"> ({stop.routine_name})</span>
      </button>
      {f.data?.error && <span className="form-error w-full" role="alert">{f.data.error}</span>}
    </f.Form>
  );
}


/** "Add it back" (the existing accept) or "Not this time" (the held want deleted); two of those stop the routine. */
function RestockProposal({ itemId, itemText, proposal }: { itemId: string; itemText: string; proposal: NonNullable<Item["proposed_by"]> }) {
  const f = useFetcher<{ ok?: boolean; error?: string }>();
  const pending = f.formData?.get("intent");
  return (
    <div className="grid w-full gap-1.5">
      {/* The server's note ("Bought on … · brought back by your routine"): whole parts, never a line starting with a dot. */}
      <MetaLine as="p" className="text-ink-2" items={proposal.note.split(" · ")} />
      <f.Form method="post" className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="item_id" value={itemId} />
        <button name="intent" value="accept-item" className="btn btn-sm" disabled={f.state !== "idle"}>
          {pending === "accept-item" ? "Adding…" : "Add it back"}
          <span className="sr-only"> “{itemText.slice(0, 60)}”</span>
        </button>
        <button name="intent" value="delete-item" className="btn-quiet" disabled={f.state !== "idle"}>
          {pending === "delete-item" ? "…" : "Not this time"}
        </button>
      </f.Form>
      {f.data?.error && (
        <p className="form-error" role="alert">
          {f.data.error}
        </p>
      )}
    </div>
  );
}

/**
 * The list's own bar (owner, 29 Nov 2026: "the title of the list gets fixed to the top with share and settings"). The
 * site header scrolls away on a list page; once the list's title has scrolled out of view this compact bar is fixed to
 * the top: the title on one line (a button back to the top) and this viewer's header actions, in the list's look.
 * Server-rendered hidden, so without JavaScript there is none. Shown or not, never half: under Reduce Motion it just
 * appears (app.css fades it in briefly otherwise). Hidden, it is out of the tab order and the accessibility tree.
 */
function ListBar({ title, children }: { title: string; children: React.ReactNode }) {
  const bar = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const h1 = bar.current?.parentElement?.querySelector<HTMLElement>(".list-titlebar .list-title");
    if (!h1 || !("IntersectionObserver" in window)) return;
    // Shown once the whole title is above the top of the screen; hidden as soon as any of it is back.
    const io = new IntersectionObserver(([e]) => setShown(!e.isIntersecting && e.boundingClientRect.bottom <= 0), { threshold: 0 });
    io.observe(h1);
    return () => io.disconnect();
  }, []);
  const toTop = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };
  return (
    <div ref={bar} className="list-bar" hidden={!shown}>
      <div className="wrap list-bar-inner">
        <button type="button" className="list-bar-title" onClick={toTop}>
          <span className="list-bar-title-text">{title}</span>
          <span className="sr-only">, back to the top</span>
        </button>
        {/* Only while shown: hidden, the bar holds no second copy of the header's menus. */}
        {shown && children && (
          <div role="toolbar" aria-label="List" className="list-bar-actions">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}
