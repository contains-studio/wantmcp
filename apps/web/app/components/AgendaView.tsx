import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, useFetcher } from "react-router";
import { FieldsContext } from "~/components/Fields";
import { useListReorder, type ReorderMeta } from "~/components/ListReorder";
import { ChecklistBox, type ItemWithEntries } from "~/components/ListView";
import { PreviewContext } from "~/components/preview";
import {
  agendaPillTone,
  filterAndGroupAgenda,
  formatAgendaDuePill,
  itemChoiceLabels,
  pickCategoryField,
  type AgendaFilter,
} from "~/lib/agenda";
import { fieldName } from "~/lib/fields";
import type { FormatInfo } from "~/lib/formats";
import { useHydrated, useNow } from "~/lib/hooks";
import { applyOptimisticOrder } from "~/lib/reorder";

/**
 * Agenda To Do view: filter pills (All / Today (N) / Upcoming / Done), live search,
 * optional choice-field category filter, Clear done (N), and time-bucketed white rounded
 * task cards. Clicking a row's title/chevron opens the existing `#${item.id}` `.ix-panel`.
 */
export function AgendaView({
  items,
  fi,
  isWriter,
  isDone,
  thumbnail = false,
  archived = false,
}: {
  items: ItemWithEntries[];
  fi: FormatInfo;
  isWriter: boolean;
  isDone: (item: ItemWithEntries) => boolean;
  thumbnail?: boolean;
  archived?: boolean;
}) {
  useEscapeCloses();
  const preview = useContext(PreviewContext);
  const { fields, groupBy } = useContext(FieldsContext);
  const now = useNow();
  const hydrated = useHydrated();
  const shopping = fi.format === "shopping";
  const canReorder = isWriter && !preview && !thumbnail && !archived;

  const [filter, setFilter] = useState<AgendaFilter>("all");
  const [query, setQuery] = useState("");
  const [categoryValue, setCategoryValue] = useState("");

  const reorderFetcher = useFetcher<{ ok?: boolean; error?: string; item_ids?: string[] }>();
  const [pendingOrders, setPendingOrders] = useState<Record<string, string[]>>({});
  const [reorderError, setReorderError] = useState<string | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const inFlightRef = useRef<{ groupKey: string; ids: string[] } | null>(null);
  const queuedRef = useRef<Map<string, string[]>>(new Map());
  const submitRef = useRef(reorderFetcher.submit);
  submitRef.current = reorderFetcher.submit;

  const submitReorder = useCallback((groupKey: string, ids: string[]) => {
    inFlightRef.current = { groupKey, ids };
    submitRef.current(
      { intent: "reorder-items", item_ids: JSON.stringify(ids) },
      { method: "post" },
    );
  }, []);

  useEffect(() => {
    if (reorderFetcher.state !== "idle" || !inFlightRef.current) return;
    const done = inFlightRef.current;
    inFlightRef.current = null;
    if (reorderFetcher.data?.error) setReorderError(reorderFetcher.data.error);
    setPendingOrders((prev) => {
      if (prev[done.groupKey] !== done.ids) return prev;
      const next = { ...prev };
      delete next[done.groupKey];
      return next;
    });
    const nextQueued = queuedRef.current.entries().next();
    if (!nextQueued.done) {
      const [nextGroup, nextIds] = nextQueued.value;
      queuedRef.current.delete(nextGroup);
      submitReorder(nextGroup, nextIds);
    }
  }, [reorderFetcher.state, reorderFetcher.data, submitReorder]);

  const effectiveItems = useMemo(
    () => Object.values(pendingOrders).reduce((acc, ids) => applyOptimisticOrder(acc, ids), items),
    [items, pendingOrders],
  );

  const rootRef = useRef<HTMLDivElement>(null);
  const handleReorder = useCallback(
    (groupKey: string, nextIds: string[], meta: ReorderMeta) => {
      setReorderError(null);
      setPendingOrders((prev) => ({ ...prev, [groupKey]: nextIds }));
      const moved = effectiveItems.find((i) => i.id === meta.movedId);
      if (moved) {
        setLiveAnnouncement(`Moved “${moved.text}” to position ${meta.toIndex + 1} of ${meta.total}`);
      }
      if (reorderFetcher.state === "submitting" && inFlightRef.current && inFlightRef.current.groupKey !== groupKey) {
        queuedRef.current.set(groupKey, nextIds);
        return;
      }
      queuedRef.current.delete(groupKey);
      submitReorder(groupKey, nextIds);
    },
    [effectiveItems, reorderFetcher.state, submitReorder],
  );

  useListReorder(rootRef, {
    enabled: canReorder,
    rowDrag: true,
    onReorder: handleReorder,
  });

  const categoryField = useMemo(() => pickCategoryField(fields, groupBy?.key ?? null), [fields, groupBy]);
  const categoryOptions = useMemo(() => {
    if (!categoryField) return [];
    const seen = new Set<string>(categoryField.options);
    for (const item of effectiveItems) {
      const v = item.fields?.[categoryField.key];
      if (typeof v === "string" && v.trim()) seen.add(v.trim());
    }
    return [...seen];
  }, [categoryField, effectiveItems]);

  const { counts, groups } = useMemo(
    () =>
      filterAndGroupAgenda(effectiveItems, {
        now,
        isDone,
        filter,
        query,
        categoryField,
        categoryValue,
        local: hydrated,
      }),
    [effectiveItems, now, isDone, filter, query, categoryField, categoryValue, hydrated],
  );

  const doneItems = useMemo(() => effectiveItems.filter((it) => isDone(it) && it.status !== "archived"), [effectiveItems, isDone]);
  const clearFetcher = useFetcher<{ ok?: boolean; error?: string; archivedCount?: number }>();
  const clearing = clearFetcher.state !== "idle";
  const archivedNote = clearFetcher.state === "idle" && clearFetcher.data?.ok ? (clearFetcher.data.archivedCount ?? 0) : 0;

  const categoryAllLabel = useMemo(() => {
    if (!categoryField) return "All categories";
    const key = categoryField.key.toLowerCase();
    if (key === "category") return "All categories";
    const label = fieldName(categoryField.key).toLowerCase();
    return label.endsWith("s") ? `All ${label}` : `All ${label}s`;
  }, [categoryField]);

  const filterButtons: Array<{ key: AgendaFilter; label: string }> = [
    { key: "all", label: "All" },
    { key: "today", label: `Today (${counts.today})` },
    { key: "upcoming", label: "Upcoming" },
    { key: "done", label: "Done" },
  ];

  return (
    <div ref={rootRef} id={preview ? undefined : "list-index"} className="ag-view scroll-mt-24">
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </span>
      {!thumbnail && (
        <div className="ag-toolbar">
          <div role="group" aria-label="Filter tasks" className="ag-filters">
            {filterButtons.map((btn) => (
              <button
                key={btn.key}
                type="button"
                aria-pressed={filter === btn.key}
                className={`ag-filter-pill ${filter === btn.key ? "is-on" : ""}`}
                onClick={() => setFilter(btn.key)}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="ag-controls">
            <label className="ag-search-wrap">
              <span className="sr-only">Search {fi.items}</span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${fi.items}...`}
                className="ag-search-input"
              />
            </label>

            {categoryField && categoryOptions.length > 0 && (
              <label className="ag-select-wrap">
                <span className="sr-only">Filter by {fieldName(categoryField.key)}</span>
                <select
                  value={categoryValue}
                  onChange={(e) => setCategoryValue(e.target.value)}
                  className="ag-select"
                  aria-label={`Filter by ${fieldName(categoryField.key)}`}
                >
                  <option value="">{categoryAllLabel}</option>
                  {categoryOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {isWriter && !preview && doneItems.length > 0 && (
              <clearFetcher.Form method="post" className="ag-clear-form">
                <input type="hidden" name="intent" value="clear-done" />
                <button type="submit" className="ag-clear-btn" disabled={clearing}>
                  {clearing ? "Clearing…" : `Clear done (${doneItems.length})`}
                </button>
              </clearFetcher.Form>
            )}
          </div>
          {archivedNote > 0 && (
            <p className="ag-status-note" role="status">
              Archived {archivedNote} done {archivedNote === 1 ? fi.item : fi.items}.{" "}
              <Link to="?status=archived" className="link">
                View archived
              </Link>
            </p>
          )}
          {clearFetcher.data?.error && (
            <p className="form-error" role="alert">
              {clearFetcher.data.error}
            </p>
          )}
          {reorderError && (
            <p className="form-error" role="alert">
              {reorderError}
            </p>
          )}
        </div>
      )}

      {groups.length > 0 ? (
        <nav aria-label={`${fi.items[0].toUpperCase()}${fi.items.slice(1)}`} className="ag-groups">
          {groups.map((group) => {
            // A search or category filter hides some of the bucket, and reordering only the shown ones would sink the rest.
            const groupCanReorder =
              canReorder && !query.trim() && !categoryValue.trim() && group.key !== "done" && group.items.length > 1;
            return (
            <section key={group.key} className="ag-group" aria-label={`${group.label}, ${group.items.length}`}>
              <p className="ag-group-head">
                <span>{group.label}</span>
                <span aria-hidden="true">·</span>
                <span className="ag-group-count">{group.items.length}</span>
              </p>
              <ul className="ag-card" data-reorder-group={groupCanReorder ? group.key : undefined}>
                {group.items.map((item) => {
                  const done = isDone(item);
                  const isItemArchived = item.status === "archived";
                  const duePill = item.due_at ? formatAgendaDuePill(item.due_at, { now, done: done || isItemArchived, local: hydrated }) : null;
                  const labels = itemChoiceLabels(item, fields, categoryField?.key ?? null, 3);
                  const waiting = !done && !isItemArchived && item.status === "waiting_on_owner";
                  const hasPills = !!duePill || labels.length > 0 || waiting || isItemArchived;
                  const rowReorderable = groupCanReorder && !done && !isItemArchived;

                  return (
                    <li
                      key={item.id}
                      data-reorder-item={rowReorderable ? item.id : undefined}
                      className={`ag-row ${done || isItemArchived ? "is-done" : ""}`}
                    >
                      <span className="ag-row-check">
                        <ChecklistBox
                          itemId={item.id}
                          text={item.text}
                          bought={done || isItemArchived}
                          canWrite={isWriter && !preview}
                          shopping={shopping}
                          doneWord={fi.done}
                          waiting={waiting}
                        />
                      </span>
                      <a href={`#${item.id}`} className="ag-row-link" draggable={rowReorderable ? false : undefined}>
                        <span className="ag-row-body">
                          <span className="ag-row-title">{item.text}</span>
                          {hasPills && (
                            <span className="ag-row-pills">
                              {isItemArchived && <span className="ag-pill ag-due-pill">Archived</span>}
                              {duePill && (
                                <span className={`ag-pill ag-due-pill ${duePill.urgent ? "is-urgent" : ""}`}>
                                  {duePill.label}
                                </span>
                              )}
                              {labels.map((label) => (
                                <span key={label} className={`ag-pill ag-pill-${agendaPillTone(label)}`}>
                                  {label}
                                </span>
                              ))}
                              {waiting && (
                                <span className="ag-pill ag-due-pill is-urgent">
                                  {isWriter ? "Waiting on you" : "Waiting on owner"}
                                </span>
                              )}
                            </span>
                          )}
                        </span>
                      </a>
                      {rowReorderable && (
                        <button
                          type="button"
                          className="ag-drag-handle"
                          data-reorder-handle=""
                          aria-label={`Reorder “${item.text}”`}
                        >
                          <GripDots />
                        </button>
                      )}
                      <a href={`#${item.id}`} className="ag-chevron" aria-hidden="true" tabIndex={-1} draggable={rowReorderable ? false : undefined}>
                        ›
                      </a>
                    </li>
                  );
                })}
              </ul>
            </section>
            );
          })}
        </nav>
      ) : (
        <p className="ag-empty">
          {items.length === 0
            ? isWriter
              ? fi.addItemFirst
              : `No ${fi.items} yet.`
            : `No ${fi.items} match this view.`}
        </p>
      )}
    </div>
  );
}

/** Quiet 6-dot vertical grip icon for drag handles. */
function GripDots() {
  return (
    <svg width="14" height="18" viewBox="0 0 14 18" fill="currentColor" aria-hidden="true">
      <circle cx="4.5" cy="4" r="1.35" />
      <circle cx="9.5" cy="4" r="1.35" />
      <circle cx="4.5" cy="9" r="1.35" />
      <circle cx="9.5" cy="9" r="1.35" />
      <circle cx="4.5" cy="14" r="1.35" />
      <circle cx="9.5" cy="14" r="1.35" />
    </svg>
  );
}

/** Escape closes an open item panel, returning focus to the row link. */
function useEscapeCloses() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !location.hash || document.querySelector(":popover-open, dialog[open]")) return;
      const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (target?.closest(".ix-panel")) {
        const id = target.closest(".item-section")?.id;
        location.hash = "list-index";
        if (id) document.querySelector<HTMLAnchorElement>(`.ag-view a[href="#${id}"]`)?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
