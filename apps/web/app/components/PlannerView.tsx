import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Form, Link, useFetcher, useLocation } from "react-router";
import { ActorTag } from "~/components/ActorTag";
import { CalendarView } from "~/components/CalendarView";
import { CommentForm, CommentList } from "~/components/Comments";
import { EntryFiles, useEntryFiles } from "~/components/EntryFiles";
import { ExtLink, Linkify } from "~/components/ExtLink";
import { FieldsContext } from "~/components/Fields";
import { OwnerQuestion, UpdateComposer } from "~/components/ItemWork";
import { LabelIcon } from "~/components/LabelIcon";
import { useListReorder, type ReorderMeta } from "~/components/ListReorder";
import { ChecklistBox, type ItemWithEntries } from "~/components/ListView";
import { HeadingBase, headingTag, PreviewContext } from "~/components/preview";
import { Time } from "~/components/Time";
import { formatAgendaDuePill } from "~/lib/agenda";
import { toDayKey } from "~/lib/calendar";
import { localTzOffset } from "~/lib/due";
import { fieldName } from "~/lib/fields";
import { hasDueTime } from "~/lib/format";
import type { FormatInfo } from "~/lib/formats";
import { useHydrated, useNow } from "~/lib/hooks";
import {
  PLANNER_TIME_OPTIONS,
  computePlannerCounts,
  findPriorityField,
  findTimeField,
  highPriorityOption,
  isHighPriorityValue,
  isWaitingItem,
  itemFieldString,
  itemTimeLabel,
  plannerDateRange,
  plannerLabelTone,
  selectPlannerGroups,
  type PlannerFilterMode,
  type PlannerGroupBy,
  type PlannerNavSelection,
  type PlannerSmartView,
  type PlannerSort,
} from "~/lib/planner";
import { answersOrder, applyOptimisticOrder, type ReorderAnswer } from "~/lib/reorder";
import type { Comment, Entry, Field, ListSummary } from "~/lib/types";

export interface PlannerCollection {
  id: string;
  title: string;
  format?: ListSummary["format"];
  item_count?: number;
}

export interface PlannerViewProps {
  list: ListSummary & { fields?: Field[] };
  items: ItemWithEntries[];
  archivedItems: ItemWithEntries[];
  /** Strictly populated for signed-in users ONLY; null for signed-out/public viewers. */
  collections: PlannerCollection[] | null;
  commentsFor: (type: "item" | "entry", id: string) => Comment[];
  canDeleteComment: (c: Comment) => boolean;
  fi: FormatInfo;
  isWriter: boolean;
  isDone: (item: ItemWithEntries) => boolean;
  thumbnail?: boolean;
  actionButtons?: React.ReactNode;
  monthParam: string | null;
  dayParam: string | null;
  initialArchived?: boolean;
  initialCalendar?: boolean;
}

const SMART_VIEW_TITLES: Record<PlannerSmartView, string> = {
  inbox: "Inbox",
  today: "Today",
  week: "This Week",
  all: "All Tasks",
  high_priority: "High Priority",
  waiting: "Waiting On",
  someday: "Someday",
  completed: "Completed",
  archived: "Archived",
  calendar: "Calendar",
};

function dueParts(dueAt: string | null | undefined, local: boolean): { date: string; time: string } {
  if (!dueAt) return { date: "", time: "" };
  const ms = Date.parse(dueAt);
  if (Number.isNaN(ms)) return { date: "", time: "" };
  const timed = hasDueTime(dueAt);
  if (!timed) return { date: dueAt.slice(0, 10), time: "" };
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  if (local) {
    return {
      date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
    };
  }
  return {
    date: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
    time: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`,
  };
}

export function PlannerView({
  list,
  items,
  archivedItems,
  collections,
  commentsFor,
  canDeleteComment,
  fi,
  isWriter,
  isDone,
  thumbnail = false,
  actionButtons,
  monthParam,
  dayParam,
  initialArchived = false,
  initialCalendar = false,
}: PlannerViewProps) {
  const preview = useContext(PreviewContext);
  const { fields, groupBy: groupByField, editable: fieldsEditable } = useContext(FieldsContext);
  const base = useContext(HeadingBase);
  const H1 = headingTag(base, 0);
  const location = useLocation();
  const now = useNow();
  const hydrated = useHydrated();
  const shopping = fi.format === "shopping";
  const editable = isWriter && !preview && !thumbnail;

  const priorityField = useMemo(() => findPriorityField(fields), [fields]);
  const timeField = useMemo(() => findTimeField(fields), [fields]);
  const canCreateTimeField =
    editable &&
    fieldsEditable &&
    !shopping &&
    !timeField &&
    fields.length < 6 &&
    !fields.some((f) => f.key.toLowerCase() === "time");
  const extraChoiceFields = useMemo(
    () =>
      fields.filter(
        (f) =>
          f.type === "choice" &&
          f.key !== groupByField?.key &&
          f.key !== priorityField?.key &&
          f.key !== timeField?.key,
      ),
    [fields, groupByField, priorityField, timeField],
  );

  // Navigation state
  const [selection, setSelection] = useState<PlannerNavSelection>(() => {
    if (initialCalendar) return { kind: "smart", view: "calendar" };
    if (initialArchived) return { kind: "smart", view: "archived" };
    return { kind: "smart", view: "all" };
  });
  const [lastTaskSelection, setLastTaskSelection] = useState<PlannerNavSelection>({ kind: "smart", view: "all" });
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Controls state
  const [query, setQuery] = useState("");
  const [filterMode, setFilterMode] = useState<PlannerFilterMode>("all_open");
  const [sort, setSort] = useState<PlannerSort>("manual");
  const [groupBy, setGroupBy] = useState<PlannerGroupBy>(() => (groupByField ? "label" : "due"));
  const [showAll, setShowAll] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  // Inspector selection state (null when closed on mobile; defaults to first visible item on desktop if desired)
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const hashId = location.hash?.slice(1);
    if (hashId && items.some((i) => i.id === hashId)) return hashId;
    return items.find((i) => !isDone(i))?.id ?? items[0]?.id ?? null;
  });
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);

  // Inline label management state
  const [addingLabel, setAddingLabel] = useState(false);
  const [newLabelName, setNewLabelName] = useState("");
  const [editingLabels, setEditingLabels] = useState(false);
  const [renamingLabel, setRenamingLabel] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const labelFetcher = useFetcher<{ ok?: boolean; error?: string; intent?: string }>();

  // Drag-to-reorder state (reuses ListReorder.ts)
  const reorderFetcher = useFetcher<ReorderAnswer>();
  const [pendingOrders, setPendingOrders] = useState<Record<string, string[]>>({});
  const [reorderError, setReorderError] = useState<string | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const inFlightRef = useRef<{ groupKey: string; ids: string[] } | null>(null);
  const queuedRef = useRef<Map<string, string[]>>(new Map());
  const submitReorderRef = useRef(reorderFetcher.submit);
  submitReorderRef.current = reorderFetcher.submit;

  const submitReorder = useCallback((groupKey: string, ids: string[]) => {
    inFlightRef.current = { groupKey, ids };
    submitReorderRef.current(
      { intent: "reorder-items", item_ids: JSON.stringify(ids) },
      { method: "post" },
    );
  }, []);

  useEffect(() => {
    if (reorderFetcher.state !== "idle" || !inFlightRef.current) return;
    const done = inFlightRef.current;
    if (!answersOrder(reorderFetcher.data, done.ids)) return;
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

  useEffect(() => {
    if (labelFetcher.state === "idle" && labelFetcher.data?.ok) {
      if (labelFetcher.data.intent === "planner-label-add") {
        setNewLabelName("");
        setAddingLabel(false);
      } else if (labelFetcher.data.intent === "planner-label-rename") {
        setRenamingLabel(null);
        setRenameDraft("");
      }
    }
  }, [labelFetcher.state, labelFetcher.data]);

  const effectiveItems = useMemo(
    () => Object.values(pendingOrders).reduce((acc, ids) => applyOptimisticOrder(acc, ids), items),
    [items, pendingOrders],
  );

  const listRootRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const canReorder =
    editable &&
    sort === "manual" &&
    !query.trim() &&
    filterMode === "all_open" &&
    !(selection.kind === "smart" && (selection.view === "archived" || selection.view === "completed" || selection.view === "calendar"));

  const handleReorder = useCallback(
    (groupKey: string, nextIds: string[], meta: ReorderMeta) => {
      setReorderError(null);
      setPendingOrders((prev) => ({ ...prev, [groupKey]: nextIds }));
      const moved = effectiveItems.find((i) => i.id === meta.movedId);
      if (moved) {
        setLiveAnnouncement(`Moved “${moved.text}” to position ${meta.toIndex + 1} of ${meta.total}`);
      }
      if (inFlightRef.current && inFlightRef.current.groupKey !== groupKey) {
        queuedRef.current.set(groupKey, nextIds);
        return;
      }
      queuedRef.current.delete(groupKey);
      submitReorder(groupKey, nextIds);
    },
    [effectiveItems, submitReorder],
  );

  useListReorder(listRootRef, {
    enabled: canReorder,
    rowDrag: false,
    onReorder: handleReorder,
  });

  // Escape closes mobile drawer / inspector
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (document.querySelector(":popover-open, dialog[open]")) return;
      if (mobileInspectorOpen) {
        setMobileInspectorOpen(false);
      } else if (sidebarOpen) {
        setSidebarOpen(false);
      } else if (selectedId) {
        setSelectedId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileInspectorOpen, sidebarOpen, selectedId]);

  const counts = useMemo(
    () =>
      computePlannerCounts(effectiveItems, archivedItems, {
        now,
        local: hydrated,
        isDone,
        groupByField,
        priorityField,
      }),
    [effectiveItems, archivedItems, now, hydrated, isDone, groupByField, priorityField],
  );

  const { visible, groups, completedInScope, totalInScope } = useMemo(
    () =>
      selectPlannerGroups(effectiveItems, archivedItems, {
        selection,
        now,
        local: hydrated,
        isDone,
        fields,
        groupByField,
        priorityField,
        query,
        filterMode,
        showAll,
        sort,
        groupBy,
      }),
    [effectiveItems, archivedItems, selection, now, hydrated, isDone, fields, groupByField, priorityField, query, filterMode, showAll, sort, groupBy],
  );

  const allKnownItems = useMemo(() => {
    const map = new Map<string, ItemWithEntries>();
    for (const it of effectiveItems) map.set(it.id, it);
    for (const it of archivedItems) map.set(it.id, it);
    return map;
  }, [effectiveItems, archivedItems]);

  const selectedItem = selectedId ? (allKnownItems.get(selectedId) ?? null) : null;

  const isCalendarView = selection.kind === "smart" && selection.view === "calendar";
  const isArchivedView = selection.kind === "smart" && selection.view === "archived";

  const viewTitle =
    selection.kind === "label" ? selection.value : SMART_VIEW_TITLES[selection.view];
  const dateRange =
    selection.kind === "smart" ? plannerDateRange(selection.view, now, { local: hydrated }) : null;

  const progressPct = totalInScope > 0 ? Math.round((completedInScope / totalInScope) * 100) : 0;

  const selectNav = (next: PlannerNavSelection) => {
    setSelection(next);
    if (next.kind !== "smart" || next.view !== "calendar") {
      setLastTaskSelection(next);
    }
    setSidebarOpen(false);
  };

  const openInspector = (id: string) => {
    setSelectedId(id);
    setMobileInspectorOpen(true);
  };

  const closeInspector = () => {
    setMobileInspectorOpen(false);
    setSelectedId(null);
  };

  // Context-aware add defaults
  const todayKey = toDayKey(now, { local: hydrated });
  const contextAddLabel = selection.kind === "label" && groupByField ? selection.value : null;
  const contextAddDue =
    selection.kind === "smart" && (selection.view === "today" || selection.view === "week") ? todayKey : null;
  const contextAddPriority =
    selection.kind === "smart" && selection.view === "high_priority" ? highPriorityOption(priorityField) : null;

  // All label options for sidebar (configured options + any ad-hoc values on items)
  const labelOptions = useMemo(() => {
    if (!groupByField) return [];
    const seen = new Set<string>(groupByField.options);
    for (const it of effectiveItems) {
      const v = itemFieldString(it, groupByField.key);
      if (v) seen.add(v);
    }
    return [...seen];
  }, [groupByField, effectiveItems]);

  // Active due_reminders routine for the inspector Scheduling section
  const activeReminder = useMemo(
    () => (list.routines ?? []).find((r) => r.kind === "due_reminders" && !r.paused) ?? null,
    [list.routines],
  );

  // Quick-add fetcher
  const addFetcher = useFetcher<{ ok?: boolean; error?: string; itemId?: string }>();
  const addInputRef = useRef<HTMLInputElement>(null);
  const prevAddState = useRef(addFetcher.state);
  useEffect(() => {
    if (prevAddState.current !== "idle" && addFetcher.state === "idle" && addFetcher.data?.ok) {
      if (addInputRef.current) addInputRef.current.value = "";
      if (addFetcher.data.itemId) setSelectedId(addFetcher.data.itemId);
    }
    prevAddState.current = addFetcher.state;
  }, [addFetcher.state, addFetcher.data]);

  const smartViews: Array<{ key: PlannerSmartView; label: string; count?: number; icon: React.ReactNode }> = [
    { key: "inbox", label: "Inbox", count: counts.inbox, icon: <RailGlyph kind="inbox" /> },
    { key: "today", label: "Today", count: counts.today, icon: <RailGlyph kind="today" /> },
    { key: "week", label: "This Week", count: counts.week, icon: <LabelIcon name="calendar" size={15} /> },
    { key: "all", label: "All Tasks", count: counts.all, icon: <LabelIcon name="check" size={15} /> },
    ...(priorityField && (highPriorityOption(priorityField) !== null || counts.high_priority > 0)
      ? [{ key: "high_priority" as const, label: "High Priority", count: counts.high_priority, icon: <RailGlyph kind="flag" /> }]
      : []),
    { key: "waiting", label: "Waiting On", count: counts.waiting, icon: <LabelIcon name="clock" size={15} /> },
    { key: "someday", label: "Someday", count: counts.someday, icon: <LabelIcon name="sparkles" size={15} /> },
    { key: "calendar", label: "Calendar", icon: <LabelIcon name="calendar" size={15} /> },
  ];

  const isNavActive = (item: PlannerNavSelection) =>
    item.kind === "smart"
      ? selection.kind === "smart" && selection.view === item.view
      : selection.kind === "label" && selection.value === item.value;

  const focusSearch = () => {
    if (isCalendarView) setSelection(lastTaskSelection);
    setSidebarOpen(false);
    requestAnimationFrame(() => searchInputRef.current?.focus());
  };

  return (
    <div className={`pl-shell${selectedItem ? " has-inspector" : ""}${mobileInspectorOpen ? " is-inspector-open" : ""}${sidebarOpen ? " is-sidebar-open" : ""}`}>
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </span>

      {/* Far-left icon rail (desktop >= 1024px) */}
      <nav aria-label="Workspace" className="pl-rail">
        <button
          type="button"
          className={`pl-rail-btn${!isCalendarView ? " is-on" : ""}`}
          aria-label="Tasks"
          aria-current={!isCalendarView ? "page" : undefined}
          title="Tasks"
          onClick={() => selectNav(lastTaskSelection)}
        >
          <LabelIcon name="check" size={18} />
        </button>
        <button
          type="button"
          className={`pl-rail-btn${isCalendarView ? " is-on" : ""}`}
          aria-label="Calendar"
          aria-current={isCalendarView ? "page" : undefined}
          title="Calendar"
          onClick={() => selectNav({ kind: "smart", view: "calendar" })}
        >
          <LabelIcon name="calendar" size={18} />
        </button>
        <button
          type="button"
          className="pl-rail-btn"
          aria-label="Focus search"
          title="Search tasks"
          onClick={focusSearch}
        >
          <RailGlyph kind="search" />
        </button>
        {!preview && (
          <div className="pl-rail-foot">
            <Link to="/app" className="pl-rail-btn" aria-label="All lists" title="Your lists">
              <RailGlyph kind="lists" />
            </Link>
            {isWriter && (
              <Link to={`/app/lists/${list.id}/settings`} className="pl-rail-btn" aria-label="List settings" title="List settings">
                <RailGlyph kind="gear" />
              </Link>
            )}
          </div>
        )}
      </nav>

      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <button
          type="button"
          className="pl-backdrop"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left sidebar: Smart Views, My Labels, Collections (signed-in only), Completed & Archived */}
      <aside className="pl-sidebar" aria-label="Task views and labels">
        <div className="pl-side-head">
          <div className="pl-side-title-wrap">
            <span className="pl-side-list-title" title={list.title}>
              {list.title}
            </span>
          </div>
          <button
            type="button"
            className="pl-icon-btn pl-side-close"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
          >
            ×
          </button>
        </div>

        <div className="pl-side-scroll">
          {/* Smart Views */}
          <div className="pl-side-section">
            <p className="pl-side-eyebrow">Smart Views</p>
            <ul className="pl-side-list">
              {smartViews.map((sv) => {
                const active = isNavActive({ kind: "smart", view: sv.key });
                return (
                  <li key={sv.key}>
                    <button
                      type="button"
                      className={`pl-nav-item${active ? " is-on" : ""}`}
                      aria-current={active ? "page" : undefined}
                      onClick={() => selectNav({ kind: "smart", view: sv.key })}
                    >
                      <span className="pl-nav-icon">{sv.icon}</span>
                      <span className="pl-nav-label">{sv.label}</span>
                      {sv.count !== undefined && sv.count > 0 && (
                        <span className="pl-nav-count">{sv.count}</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* My Labels (never "My Lists") */}
          <div className="pl-side-section">
            <div className="pl-side-section-head">
              <p className="pl-side-eyebrow">My Labels</p>
              {editable && groupByField && (
                <div className="pl-side-section-actions">
                  <button
                    type="button"
                    className="pl-side-mini-btn"
                    aria-label="Add label"
                    title="Add label"
                    aria-expanded={addingLabel}
                    onClick={() => {
                      setAddingLabel((v) => !v);
                      setEditingLabels(false);
                    }}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    className={`pl-side-mini-btn${editingLabels ? " is-on" : ""}`}
                    aria-pressed={editingLabels}
                    onClick={() => {
                      setEditingLabels((v) => !v);
                      setAddingLabel(false);
                      setRenamingLabel(null);
                    }}
                  >
                    {editingLabels ? "Done" : "Edit"}
                  </button>
                </div>
              )}
            </div>

            {groupByField ? (
              <>
                {addingLabel && editable && (
                  <labelFetcher.Form method="post" className="pl-label-add-form">
                    <input type="hidden" name="intent" value="planner-label-add" />
                    <input type="hidden" name="key" value={groupByField.key} />
                    <input
                      type="text"
                      name="label"
                      value={newLabelName}
                      onChange={(e) => setNewLabelName(e.target.value)}
                      placeholder="New label…"
                      aria-label="New label name"
                      maxLength={24}
                      required
                      className="pl-label-input"
                      autoFocus
                    />
                    <button type="submit" className="pl-label-save-btn" disabled={labelFetcher.state !== "idle"}>
                      Add
                    </button>
                  </labelFetcher.Form>
                )}

                {labelFetcher.data?.error && (
                  <p className="pl-side-error" role="alert">
                    {labelFetcher.data.error}
                  </p>
                )}

                <ul className="pl-side-list">
                  {labelOptions.map((lbl, idx) => {
                    const active = isNavActive({ kind: "label", value: lbl });
                    const tone = plannerLabelTone(lbl);
                    const openN = counts.byLabel[lbl] ?? 0;
                    if (editingLabels && editable) {
                      return (
                        <li key={lbl} className="pl-label-edit-row">
                          {renamingLabel === lbl ? (
                            <labelFetcher.Form method="post" className="pl-label-rename-form">
                              <input type="hidden" name="intent" value="planner-label-rename" />
                              <input type="hidden" name="key" value={groupByField.key} />
                              <input type="hidden" name="from" value={lbl} />
                              <input
                                type="text"
                                name="to"
                                value={renameDraft}
                                onChange={(e) => setRenameDraft(e.target.value)}
                                aria-label={`Rename ${lbl}`}
                                maxLength={24}
                                required
                                className="pl-label-input"
                                autoFocus
                              />
                              <button type="submit" className="pl-label-save-btn">
                                Save
                              </button>
                            </labelFetcher.Form>
                          ) : (
                            <>
                              <span className={`pl-nav-icon pl-tone-icon-${tone}`}>
                                <LabelIcon label={lbl} size={15} />
                              </span>
                              <span className="pl-nav-label">{lbl}</span>
                              <div className="pl-label-edit-btns">
                                <button
                                  type="button"
                                  className="pl-side-mini-btn"
                                  aria-label={`Rename ${lbl}`}
                                  onClick={() => {
                                    setRenamingLabel(lbl);
                                    setRenameDraft(lbl);
                                  }}
                                >
                                  Rename
                                </button>
                                <labelFetcher.Form method="post" className="inline">
                                  <input type="hidden" name="intent" value="planner-label-move" />
                                  <input type="hidden" name="key" value={groupByField.key} />
                                  <input type="hidden" name="label" value={lbl} />
                                  <input type="hidden" name="dir" value="up" />
                                  <button
                                    type="submit"
                                    className="pl-side-mini-btn"
                                    aria-label={`Move ${lbl} up`}
                                    disabled={idx === 0}
                                  >
                                    ↑
                                  </button>
                                </labelFetcher.Form>
                                <labelFetcher.Form method="post" className="inline">
                                  <input type="hidden" name="intent" value="planner-label-move" />
                                  <input type="hidden" name="key" value={groupByField.key} />
                                  <input type="hidden" name="label" value={lbl} />
                                  <input type="hidden" name="dir" value="down" />
                                  <button
                                    type="submit"
                                    className="pl-side-mini-btn"
                                    aria-label={`Move ${lbl} down`}
                                    disabled={idx === labelOptions.length - 1}
                                  >
                                    ↓
                                  </button>
                                </labelFetcher.Form>
                              </div>
                            </>
                          )}
                        </li>
                      );
                    }
                    return (
                      <li key={lbl}>
                        <button
                          type="button"
                          className={`pl-nav-item${active ? " is-on" : ""}`}
                          aria-current={active ? "page" : undefined}
                          onClick={() => selectNav({ kind: "label", value: lbl })}
                        >
                          <span className={`pl-nav-icon pl-tone-icon-${tone}`}>
                            <LabelIcon label={lbl} size={15} />
                          </span>
                          <span className="pl-nav-label">{lbl}</span>
                          {openN > 0 && <span className="pl-nav-count">{openN}</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : editable ? (
              <div className="pl-setup-labels">
                <p className="pl-setup-note">Group tasks into Personal, Work, Home, Health, and Finances.</p>
                <labelFetcher.Form method="post">
                  <input type="hidden" name="intent" value="planner-setup-labels" />
                  <button type="submit" className="pl-setup-btn" disabled={labelFetcher.state !== "idle"}>
                    {labelFetcher.state !== "idle" ? "Creating…" : "Create Category labels"}
                  </button>
                </labelFetcher.Form>
              </div>
            ) : (
              <p className="pl-setup-note">No labels on this list.</p>
            )}
          </div>

          {/* Collections: strictly signed-in users ONLY */}
          {collections && collections.length > 0 && (
            <div className="pl-side-section">
              <p className="pl-side-eyebrow">Collections</p>
              <ul className="pl-side-list">
                {collections.map((c) => {
                  const isCurrent = c.id === list.id;
                  return (
                    <li key={c.id}>
                      <Link
                        to={`/l/${c.id}`}
                        className={`pl-nav-item${isCurrent ? " is-current-list" : ""}`}
                        aria-current={isCurrent ? "true" : undefined}
                      >
                        <span className="pl-nav-icon">
                          <RailGlyph kind="lists" />
                        </span>
                        <span className="pl-nav-label">{c.title}</span>
                        {typeof c.item_count === "number" && c.item_count > 0 && (
                          <span className="pl-nav-count">{c.item_count}</span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {/* Bottom: Completed & Archived */}
        <div className="pl-side-foot">
          <button
            type="button"
            className={`pl-nav-item${isNavActive({ kind: "smart", view: "completed" }) ? " is-on" : ""}`}
            aria-current={isNavActive({ kind: "smart", view: "completed" }) ? "page" : undefined}
            onClick={() => selectNav({ kind: "smart", view: "completed" })}
          >
            <span className="pl-nav-icon">
              <LabelIcon name="check" size={15} />
            </span>
            <span className="pl-nav-label">Completed</span>
            {counts.completed > 0 && <span className="pl-nav-count">{counts.completed}</span>}
          </button>
          <button
            type="button"
            className={`pl-nav-item${isNavActive({ kind: "smart", view: "archived" }) ? " is-on" : ""}`}
            aria-current={isNavActive({ kind: "smart", view: "archived" }) ? "page" : undefined}
            onClick={() => selectNav({ kind: "smart", view: "archived" })}
          >
            <span className="pl-nav-icon">
              <RailGlyph kind="archive" />
            </span>
            <span className="pl-nav-label">Archived</span>
            {counts.archived > 0 && <span className="pl-nav-count">{counts.archived}</span>}
          </button>
        </div>
      </aside>

      {/* Center pane */}
      <div className="pl-main" ref={listRootRef}>
        <header className="pl-main-head">
          <div className="pl-main-title-row">
            <button
              type="button"
              className="pl-icon-btn pl-menu-btn"
              aria-label="Open views and labels"
              aria-expanded={sidebarOpen}
              onClick={() => setSidebarOpen(true)}
            >
              <RailGlyph kind="menu" />
            </button>
            <div className="pl-main-heading-group">
              <H1 className="pl-view-title">{viewTitle}</H1>
              {dateRange && <span className="pl-date-range">{dateRange}</span>}
            </div>
            {!preview && actionButtons && (
              <div role="toolbar" aria-label="List" className="pl-main-actions">
                {actionButtons}
              </div>
            )}
          </div>

          {!isCalendarView && !isArchivedView && !thumbnail && (
            <div className="pl-progress-row">
              <div
                className="pl-progress-track"
                role="progressbar"
                aria-label="Task completion"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progressPct}
              >
                <div className="pl-progress-fill" style={{ width: `${progressPct}%` }} />
              </div>
              <span className="pl-progress-text">
                {completedInScope} of {totalInScope} {totalInScope === 1 ? "task" : "tasks"} completed · {progressPct}%
              </span>
            </div>
          )}
        </header>

        {isCalendarView ? (
          <div className="pl-cal-wrap">
            <CalendarView
              items={effectiveItems}
              fields={fields}
              isDone={isDone}
              monthParam={monthParam}
              dayParam={dayParam}
            />
          </div>
        ) : (
          <div className="pl-main-body">
            {/* Search & Add task bar */}
            {!thumbnail && (
              <div className="pl-top-bars">
                <label className="pl-search-wrap">
                  <span className="sr-only">Search tasks</span>
                  <RailGlyph kind="search" className="pl-search-icon" />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search tasks, notes, or labels…"
                    className="pl-search-input"
                  />
                </label>

                {editable && !isArchivedView && (
                  <addFetcher.Form method="post" className="pl-add-bar">
                    <input type="hidden" name="intent" value="add-item" />
                    <input type="hidden" name="list_id" value={list.id} />
                    {contextAddLabel && groupByField && (
                      <>
                        <input type="hidden" name={`field_${groupByField.key}`} value={contextAddLabel} />
                        <input type="hidden" name={`field_type_${groupByField.key}`} value="choice" />
                      </>
                    )}
                    {contextAddDue && (
                      <>
                        <input type="hidden" name="due_at" value={contextAddDue} />
                        <input type="hidden" name="due_tz_offset" value={String(new Date().getTimezoneOffset())} />
                      </>
                    )}
                    {contextAddPriority && priorityField && (
                      <>
                        <input type="hidden" name={`field_${priorityField.key}`} value={contextAddPriority} />
                        <input type="hidden" name={`field_type_${priorityField.key}`} value="choice" />
                      </>
                    )}
                    <label className="pl-add-field">
                      <span className="sr-only">Add a task</span>
                      <input
                        ref={addInputRef}
                        type="text"
                        name="text"
                        required
                        maxLength={240}
                        placeholder={
                          contextAddLabel
                            ? `Add a task to ${contextAddLabel}…`
                            : contextAddDue
                              ? `Add a task for ${viewTitle}…`
                              : "Add a task…"
                        }
                        className="pl-add-input"
                      />
                    </label>
                    <button type="submit" className="pl-add-btn" disabled={addFetcher.state !== "idle"}>
                      {addFetcher.state !== "idle" ? "Adding…" : "Add task"}
                    </button>
                  </addFetcher.Form>
                )}
                {addFetcher.data?.error && (
                  <p className="form-error" role="alert">
                    {addFetcher.data.error}
                  </p>
                )}
              </div>
            )}

            {/* Controls row: Filter, Sort, Group by, Show all */}
            {!thumbnail && !isArchivedView && (
              <div className="pl-controls-row" role="region" aria-label="View controls">
                <label className="pl-ctrl">
                  <span className="pl-ctrl-label">Filter</span>
                  <select
                    value={filterMode}
                    onChange={(e) => setFilterMode(e.target.value as PlannerFilterMode)}
                    className="pl-ctrl-select"
                    aria-label="Filter"
                  >
                    <option value="all_open">All</option>
                    <option value="quick_5">5 min</option>
                    <option value="quick_15">15 min</option>
                    <option value="overdue">Overdue</option>
                    <option value="waiting">Waiting on you</option>
                    <option value="has_due">With due date</option>
                  </select>
                </label>

                <label className="pl-ctrl">
                  <span className="pl-ctrl-label">Sort</span>
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value as PlannerSort)}
                    className="pl-ctrl-select"
                    aria-label="Sort"
                  >
                    <option value="manual">Manual</option>
                    <option value="due">Due date</option>
                    <option value="priority">Priority</option>
                    <option value="added">Added</option>
                  </select>
                </label>

                <label className="pl-ctrl">
                  <span className="pl-ctrl-label">Group by</span>
                  <select
                    value={groupBy}
                    onChange={(e) => setGroupBy(e.target.value as PlannerGroupBy)}
                    className="pl-ctrl-select"
                    aria-label="Group by"
                  >
                    <option value="label">Label</option>
                    <option value="due">Due date</option>
                    <option value="priority">Priority</option>
                    <option value="status">Status</option>
                    <option value="none">None</option>
                  </select>
                </label>

                {!(selection.kind === "smart" && selection.view === "completed") && (
                  <button
                    type="button"
                    className={`pl-toggle-btn${showAll ? " is-on" : ""}`}
                    aria-pressed={showAll}
                    onClick={() => setShowAll((v) => !v)}
                  >
                    Show all
                  </button>
                )}
              </div>
            )}

            {reorderError && (
              <p className="form-error" role="alert">
                {reorderError}
              </p>
            )}

            {/* Collapsible grouped task cards */}
            {groups.length > 0 ? (
              <div className="pl-groups">
                {groups.map((group) => {
                  const collapsed = !!collapsedGroups[group.key];
                  const groupCanReorder = canReorder && group.items.length > 1;
                  const isLabelGroup = groupBy === "label" && group.key.startsWith("label:") && group.key !== "label:__none__";
                  return (
                    <section key={group.key} className="pl-group" aria-label={`${group.label}, ${group.items.length}`}>
                      <button
                        type="button"
                        className="pl-group-head"
                        aria-expanded={!collapsed}
                        onClick={() =>
                          setCollapsedGroups((prev) => ({ ...prev, [group.key]: !prev[group.key] }))
                        }
                      >
                        <span className={`pl-group-caret${collapsed ? "" : " is-open"}`} aria-hidden="true">
                          ›
                        </span>
                        {isLabelGroup && (
                          <span className={`pl-tone-icon-${plannerLabelTone(group.label)}`}>
                            <LabelIcon label={group.label} size={14} />
                          </span>
                        )}
                        <span className="pl-group-title">{group.label}</span>
                        <span className="pl-group-count">{group.items.length}</span>
                      </button>

                      {!collapsed && (
                        <ul className="pl-group-card" data-reorder-group={groupCanReorder ? group.key : undefined}>
                          {group.items.map((item) => {
                            const done = isDone(item);
                            const archived = item.status === "archived";
                            const selected = selectedItem?.id === item.id;
                            const duePill = item.due_at
                              ? formatAgendaDuePill(item.due_at, { now, done: done || archived, local: hydrated })
                              : null;
                            const timeLabel = itemTimeLabel(item, fields);
                            const labelVal = itemFieldString(item, groupByField?.key);
                            const priorityVal = itemFieldString(item, priorityField?.key);
                            const highPrio = isHighPriorityValue(priorityVal, priorityField);
                            const waiting = !done && !archived && isWaitingItem(item);
                            const rowReorderable = groupCanReorder && !done && !archived;

                            return (
                              <li
                                key={item.id}
                                id={item.id}
                                data-reorder-item={rowReorderable ? item.id : undefined}
                                className={`pl-row${selected ? " is-selected" : ""}${done || archived ? " is-done" : ""}`}
                              >
                                {archived && editable ? (
                                  <RestoreButton itemId={item.id} text={item.text} />
                                ) : (
                                  <span className="pl-row-check">
                                    <ChecklistBox
                                      itemId={item.id}
                                      text={item.text}
                                      bought={done || archived}
                                      canWrite={editable && !archived}
                                      shopping={shopping}
                                      doneWord={fi.done}
                                      waiting={waiting}
                                    />
                                  </span>
                                )}

                                <button
                                  type="button"
                                  className="pl-row-select"
                                  aria-current={selected ? "true" : undefined}
                                  onClick={() => openInspector(item.id)}
                                >
                                  <span className="pl-row-title">{item.text}</span>
                                  {(duePill || timeLabel || labelVal || priorityVal || waiting || archived) && (
                                    <span className="pl-row-meta">
                                      {duePill && (
                                        <span className={`pl-pill pl-due-pill${duePill.urgent ? " is-urgent" : ""}`}>
                                          {duePill.label}
                                        </span>
                                      )}
                                      {timeLabel && (
                                        <span className="pl-pill pl-time-pill">
                                          <LabelIcon name="clock" size={12} />
                                          <span>{timeLabel}</span>
                                        </span>
                                      )}
                                      {labelVal && (
                                        <span className={`pl-pill pl-tone-${plannerLabelTone(labelVal)}`}>
                                          <LabelIcon label={labelVal} size={12} />
                                          <span>{labelVal}</span>
                                        </span>
                                      )}
                                      {priorityVal && (
                                        <span className={`pl-pill pl-prio-pill${highPrio ? " is-high" : ""}`}>
                                          <RailGlyph kind="flag" />
                                          <span>{priorityVal}</span>
                                        </span>
                                      )}
                                      {waiting && (
                                        <span className="pl-pill pl-due-pill is-urgent">
                                          {isWriter ? "Waiting on you" : "Waiting on owner"}
                                        </span>
                                      )}
                                      {archived && <span className="pl-pill pl-due-pill">Archived</span>}
                                    </span>
                                  )}
                                </button>

                                {rowReorderable && (
                                  <button
                                    type="button"
                                    className="pl-drag-handle"
                                    data-reorder-handle=""
                                    aria-label={`Reorder “${item.text}”`}
                                  >
                                    <GripDots />
                                  </button>
                                )}

                                <span className="pl-row-chevron" aria-hidden="true">
                                  ›
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </section>
                  );
                })}
              </div>
            ) : (
              <div className="pl-empty">
                <p>
                  {isArchivedView
                    ? "No archived tasks."
                    : visible.length === 0 && items.length === 0
                      ? isWriter
                        ? fi.addItemFirst
                        : `No ${fi.items} yet.`
                      : filterMode === "quick_5" && !query.trim() && totalInScope > 0
                        ? "Nothing fits in 5 minutes right now."
                        : filterMode === "quick_15" && !query.trim() && totalInScope > 0
                          ? "Nothing fits in 15 minutes right now."
                          : `No ${fi.items} in ${viewTitle}.`}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mobile inspector backdrop */}
      {mobileInspectorOpen && selectedItem && (
        <button
          type="button"
          className="pl-backdrop pl-inspector-backdrop"
          aria-label="Close task inspector"
          onClick={() => setMobileInspectorOpen(false)}
        />
      )}

      {/* Right detail inspector pane */}
      {selectedItem ? (
        <PlannerInspector
          key={selectedItem.id}
          item={selectedItem}
          listId={list.id}
          groupByField={groupByField}
          priorityField={priorityField}
          timeField={timeField}
          canCreateTimeField={canCreateTimeField}
          extraChoiceFields={extraChoiceFields}
          activeReminder={activeReminder}
          comments={commentsFor("item", selectedItem.id)}
          canDeleteComment={canDeleteComment}
          editable={editable}
          isWriter={isWriter}
          isDone={isDone(selectedItem)}
          shopping={shopping}
          onClose={closeInspector}
        />
      ) : (
        <aside className="pl-inspector pl-inspector-empty" aria-label="Task inspector">
          <p className="pl-inspector-placeholder">Select a task to inspect details, notes, and agent updates.</p>
        </aside>
      )}
    </div>
  );
}

function RestoreButton({ itemId, text }: { itemId: string; text: string }) {
  const fetcher = useFetcher();
  const busy = fetcher.state !== "idle";
  return (
    <fetcher.Form method="post" className="pl-restore-form">
      <input type="hidden" name="intent" value="set-status" />
      <input type="hidden" name="item_id" value={itemId} />
      <input type="hidden" name="status" value="open" />
      <button type="submit" className="pl-restore-btn" disabled={busy} aria-label={`Restore “${text}”`}>
        {busy ? "Restoring…" : "Restore"}
      </button>
    </fetcher.Form>
  );
}

function PlannerInspector({
  item,
  listId,
  groupByField,
  priorityField,
  timeField,
  canCreateTimeField,
  extraChoiceFields,
  activeReminder,
  comments,
  canDeleteComment,
  editable,
  isWriter,
  isDone,
  shopping,
  onClose,
}: {
  item: ItemWithEntries;
  listId: string;
  groupByField: Field | null;
  priorityField: Field | null;
  timeField: Field | null;
  canCreateTimeField: boolean;
  extraChoiceFields: Field[];
  activeReminder: { id: string; name: string; schedule_text: string } | null;
  comments: Comment[];
  canDeleteComment: (c: Comment) => boolean;
  editable: boolean;
  isWriter: boolean;
  isDone: boolean;
  shopping: boolean;
  onClose: () => void;
}) {
  const hydrated = useHydrated();
  const titleFetcher = useFetcher<{ ok?: boolean; error?: string }>();
  const notesFetcher = useFetcher<{ ok?: boolean; error?: string }>();
  const dueFetcher = useFetcher<{ ok?: boolean; error?: string }>();
  const fieldFetcher = useFetcher<{ ok?: boolean; error?: string }>();
  const statusFetcher = useFetcher<{ ok?: boolean; error?: string }>();

  const [title, setTitle] = useState(item.text);
  const [notes, setNotes] = useState(item.details ?? "");
  const [showFullNotes, setShowFullNotes] = useState(false);

  const initialDue = useMemo(() => dueParts(item.due_at, hydrated), [item.due_at, hydrated]);
  const [dueDateVal, setDueDateVal] = useState(initialDue.date);
  const [dueTimeVal, setDueTimeVal] = useState(initialDue.time);

  // Sync local state if server item updates externally
  useEffect(() => {
    setTitle(item.text);
  }, [item.text]);
  useEffect(() => {
    setNotes(item.details ?? "");
  }, [item.details]);
  useEffect(() => {
    const next = dueParts(item.due_at, hydrated);
    setDueDateVal(next.date);
    setDueTimeVal(next.time);
  }, [item.due_at, hydrated]);

  const fetchers = [titleFetcher, notesFetcher, dueFetcher, fieldFetcher, statusFetcher];
  const saving = fetchers.some((f) => f.state !== "idle");
  const saveError = fetchers.find((f) => f.data?.error)?.data?.error ?? null;

  const saveTitle = (nextTitle: string) => {
    const trimmed = nextTitle.trim();
    if (!editable || !trimmed || trimmed === item.text) return;
    titleFetcher.submit(
      { intent: "edit-item", item_id: item.id, text: trimmed },
      { method: "post" },
    );
  };

  const saveNotes = (nextNotes: string) => {
    if (!editable || nextNotes === (item.details ?? "")) return;
    notesFetcher.submit(
      { intent: "edit-item", item_id: item.id, details: nextNotes },
      { method: "post" },
    );
  };

  const saveDue = (nextDate: string, nextTime: string) => {
    if (!editable) return;
    const fd = new FormData();
    fd.set("intent", "edit-item");
    fd.set("item_id", item.id);
    fd.set("due_at", nextDate);
    if (nextDate && nextTime) {
      fd.set("due_time", nextTime);
      fd.set("due_tz_offset", String(localTzOffset(nextDate, nextTime)));
    }
    dueFetcher.submit(fd, { method: "post" });
  };

  const saveField = (key: string, value: string) => {
    if (!editable) return;
    fieldFetcher.submit(
      { intent: "set-field", item_id: item.id, key, value },
      { method: "post" },
    );
  };

  const saveTime = (value: string) => {
    if (!editable || (!timeField && !canCreateTimeField)) return;
    fieldFetcher.submit(
      {
        intent: "planner-set-time",
        list_id: listId,
        item_id: item.id,
        key: timeField?.key ?? "time",
        create_field: timeField ? "0" : "1",
        value,
      },
      { method: "post" },
    );
  };

  const saveStatus = (status: string) => {
    if (!editable) return;
    // Shopping completion is a purchase, not a status.
    if (shopping && item.status !== "archived" && (status === "done" || (status === "open" && item.purchase))) {
      statusFetcher.submit(
        { intent: status === "done" ? "purchase" : "unpurchase", item_id: item.id },
        { method: "post" },
      );
      return;
    }
    statusFetcher.submit(
      { intent: "set-status", item_id: item.id, status },
      { method: "post" },
    );
  };

  const savedNotes = item.details ?? "";
  const activeNotes = editable ? notes : savedNotes;
  const notesLong = activeNotes.length > 160 || activeNotes.split("\n").length > 3;
  const archived = item.status === "archived";
  const entries = useMemo(
    () => [...item.entries].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [item.entries],
  );

  return (
    <aside className="pl-inspector" aria-label="Task inspector">
      <div className="pl-insp-head">
        <span className="pl-insp-eyebrow">Task details</span>
        <button
          type="button"
          className="pl-icon-btn pl-insp-close"
          aria-label="Close inspector"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      <div className="pl-insp-scroll" tabIndex={0} role="region" aria-label="Task details">
        {/* Title & Notes */}
        <div className="pl-insp-block">
          <label className="pl-insp-field">
            <span className="sr-only">Task title</span>
            {editable ? (
              <textarea
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={() => saveTitle(title)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    e.currentTarget.blur();
                  }
                }}
                rows={2}
                maxLength={240}
                className="pl-insp-title-input"
              />
            ) : (
              <h2 className="pl-insp-title-text">{item.text}</h2>
            )}
          </label>

          <div className="pl-insp-notes-wrap">
            <label className="pl-insp-field">
              <span className="pl-insp-label">Notes</span>
              {editable ? (
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  onBlur={() => saveNotes(notes)}
                  rows={showFullNotes ? 7 : 3}
                  maxLength={2000}
                  placeholder="Add notes, links, or context for your agent…"
                  className="pl-insp-textarea"
                />
              ) : savedNotes ? (
                <p className={`pl-insp-notes-read${notesLong && !showFullNotes ? " line-clamp-3" : ""}`}>
                  <Linkify text={savedNotes} />
                </p>
              ) : (
                <p className="pl-insp-muted">No notes.</p>
              )}
            </label>
            {notesLong && (
              <button
                type="button"
                className="pl-text-btn"
                aria-expanded={showFullNotes}
                onClick={() => setShowFullNotes((v) => !v)}
              >
                {showFullNotes ? "Show less" : "Show full notes"}
              </button>
            )}
          </div>
        </div>

        {/* Scheduling */}
        <div className="pl-insp-block">
          <p className="pl-insp-section-title">Scheduling</p>
          <div className="pl-insp-grid">
            <label className="pl-insp-row-field">
              <span className="pl-insp-label">Due date</span>
              {editable ? (
                <div className="pl-due-inputs">
                  <input
                    type="date"
                    aria-label="Due date"
                    value={dueDateVal}
                    onChange={(e) => {
                      const next = e.target.value;
                      setDueDateVal(next);
                      if (!next) setDueTimeVal("");
                      saveDue(next, next ? dueTimeVal : "");
                    }}
                    className="pl-insp-input"
                  />
                  {dueDateVal && (
                    <input
                      type="time"
                      aria-label="Due time (optional)"
                      value={dueTimeVal}
                      onChange={(e) => {
                        const nextTime = e.target.value;
                        setDueTimeVal(nextTime);
                        saveDue(dueDateVal, nextTime);
                      }}
                      className="pl-insp-input pl-time-input"
                    />
                  )}
                  {dueDateVal && (
                    <button
                      type="button"
                      className="pl-text-btn"
                      onClick={() => {
                        setDueDateVal("");
                        setDueTimeVal("");
                        saveDue("", "");
                      }}
                    >
                      Clear
                    </button>
                  )}
                </div>
              ) : (
                <span className="pl-insp-val">{dueDateVal || "No date"}</span>
              )}
            </label>

            {(timeField || canCreateTimeField) && (
              <label className="pl-insp-row-field">
                <span className="pl-insp-label">{timeField ? fieldName(timeField.key) : "Time"}</span>
                {editable ? (
                  <select
                    aria-label={timeField ? fieldName(timeField.key) : "Time"}
                    value={timeField ? itemFieldString(item, timeField.key) : ""}
                    onChange={(e) => saveTime(e.target.value)}
                    className="pl-insp-select"
                  >
                    <option value="">None</option>
                    {(timeField ? timeField.options : PLANNER_TIME_OPTIONS).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="pl-insp-val">{(timeField ? itemFieldString(item, timeField.key) : "") || "None"}</span>
                )}
              </label>
            )}

            <div className="pl-insp-row-field">
              <span className="pl-insp-label">Reminder</span>
              {activeReminder ? (
                <div className="pl-reminder-box">
                  <span className="pl-reminder-name">{activeReminder.name}</span>
                  <span className="pl-reminder-sched">{activeReminder.schedule_text}</span>
                  {isWriter && (
                    <Link to={`/app/lists/${listId}/settings#routines-h`} className="pl-text-link">
                      Manage in Settings › Routines
                    </Link>
                  )}
                </div>
              ) : (
                <div className="pl-reminder-box">
                  <span className="pl-insp-muted">No due reminder routine active</span>
                  {isWriter && (
                    <Link to={`/app/lists/${listId}/settings#routines-h`} className="pl-text-link">
                      Set up in Settings › Routines
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Organization */}
        <div className="pl-insp-block">
          <p className="pl-insp-section-title">Organization</p>
          <div className="pl-insp-grid">
            {groupByField && (
              <label className="pl-insp-row-field">
                <span className="pl-insp-label">{fieldName(groupByField.key)}</span>
                {editable ? (
                  <select
                    aria-label={fieldName(groupByField.key)}
                    value={itemFieldString(item, groupByField.key)}
                    onChange={(e) => saveField(groupByField.key, e.target.value)}
                    className="pl-insp-select"
                  >
                    <option value="">None</option>
                    {groupByField.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="pl-insp-val">{itemFieldString(item, groupByField.key) || "None"}</span>
                )}
              </label>
            )}

            {priorityField && (
              <label className="pl-insp-row-field">
                <span className="pl-insp-label">{fieldName(priorityField.key)}</span>
                {editable ? (
                  <select
                    aria-label={fieldName(priorityField.key)}
                    value={itemFieldString(item, priorityField.key)}
                    onChange={(e) => saveField(priorityField.key, e.target.value)}
                    className="pl-insp-select"
                  >
                    <option value="">None</option>
                    {priorityField.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="pl-insp-val">{itemFieldString(item, priorityField.key) || "None"}</span>
                )}
              </label>
            )}

            <label className="pl-insp-row-field">
              <span className="pl-insp-label">Status</span>
              {editable ? (
                <select
                  aria-label="Status"
                  value={
                    shopping && item.purchase && item.status !== "archived"
                      ? "done"
                      : item.status === "waiting_on_owner"
                        ? "open"
                        : item.status
                  }
                  onChange={(e) => saveStatus(e.target.value)}
                  className="pl-insp-select"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In progress</option>
                  <option value="done">Done</option>
                  <option value="archived">Archived</option>
                </select>
              ) : (
                <span className="pl-insp-val">{item.status.replace(/_/g, " ")}</span>
              )}
            </label>

            {extraChoiceFields.map((f) => (
              <label key={f.key} className="pl-insp-row-field">
                <span className="pl-insp-label">{fieldName(f.key)}</span>
                {editable ? (
                  <select
                    aria-label={fieldName(f.key)}
                    value={itemFieldString(item, f.key)}
                    onChange={(e) => saveField(f.key, e.target.value)}
                    className="pl-insp-select"
                  >
                    <option value="">None</option>
                    {f.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="pl-insp-val">{itemFieldString(item, f.key) || "None"}</span>
                )}
              </label>
            ))}
          </div>
        </div>

        {/* Agent Work: open questions, recent entries/updates, attachments, comments — always visible */}
        {isWriter && (item.open_question || (item.questions && item.questions.length > 0)) && (
          <div className="pl-insp-block pl-insp-question">
            <p className="pl-insp-section-title">Needs your answer</p>
            <OwnerQuestion question={item.open_question} history={item.questions ?? []} compact />
          </div>
        )}

        <div className="pl-insp-block">
          <p className="pl-insp-section-title">
            Updates {entries.length > 0 ? `(${entries.length})` : ""}
          </p>
          {entries.length > 0 ? (
            <ul className="pl-insp-entries">
              {entries.map((entry) => (
                <PlannerEntryRow key={entry.id} entry={entry} canWrite={editable} />
              ))}
            </ul>
          ) : (
            <p className="pl-insp-muted">No agent updates yet.</p>
          )}
          {editable && !archived && (
            <div className="pl-insp-composer">
              <UpdateComposer itemId={item.id} />
            </div>
          )}
        </div>

        <div className="pl-insp-block">
          <p className="pl-insp-section-title">
            Comments {comments.length > 0 ? `(${comments.length})` : ""}
          </p>
          {comments.length > 0 ? (
            <CommentList comments={comments} canDelete={canDeleteComment} />
          ) : (
            <p className="pl-insp-muted">No comments yet.</p>
          )}
          {editable && (
            <div className="pl-insp-comment-form">
              <CommentForm targetType="item" targetId={item.id} label={`Comment on ${item.text}`} />
            </div>
          )}
        </div>
      </div>

      {/* Footer: save status + primary Mark done / Reopen / Restore button */}
      <footer className="pl-insp-foot">
        <span className="pl-save-status" role="status" aria-live="polite">
          {saveError ? (
            <span className="text-danger">{saveError}</span>
          ) : saving ? (
            "Saving…"
          ) : (
            "All changes saved"
          )}
        </span>
        {editable && (
          <Form
            method="post"
            onSubmit={(e) => {
              e.preventDefault();
              saveStatus(archived ? "open" : isDone ? "open" : "done");
            }}
          >
            <input
              type="hidden"
              name="intent"
              value={shopping && !archived ? (isDone ? "unpurchase" : "purchase") : "set-status"}
            />
            <input type="hidden" name="item_id" value={item.id} />
            <input type="hidden" name="status" value={archived ? "open" : isDone ? "open" : "done"} />
            <button type="submit" className="pl-done-btn" disabled={statusFetcher.state !== "idle"}>
              {archived ? "Restore task" : isDone ? "Reopen" : "✓ Mark done"}
            </button>
          </Form>
        )}
      </footer>
    </aside>
  );
}

function PlannerEntryRow({ entry, canWrite }: { entry: Entry; canWrite: boolean }) {
  const files = useEntryFiles(entry, canWrite);
  const links = entry.links?.length ? entry.links : entry.product_url ? [entry.product_url] : [];
  return (
    <li className="pl-entry-row" id={entry.id}>
      <div className="pl-entry-meta">
        <ActorTag actor={entry.author} />
        <span aria-hidden="true">·</span>
        <Time ts={entry.created_at} />
      </div>
      {entry.title && <p className="pl-entry-title">{entry.title}</p>}
      {entry.description && (
        <p className="pl-entry-body">
          <Linkify text={entry.description} />
        </p>
      )}
      {links.length > 0 && (
        <ul className="pl-entry-links">
          {links.map((href) => (
            <li key={href}>
              <ExtLink href={href} className="pl-text-link">
                {href.replace(/^https?:\/\//, "").slice(0, 48)}
              </ExtLink>
            </li>
          ))}
        </ul>
      )}
      <EntryFiles files={files} className="mt-1.5" />
    </li>
  );
}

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

function RailGlyph({ kind, className = "" }: { kind: "inbox" | "today" | "flag" | "search" | "lists" | "gear" | "archive" | "menu"; className?: string }) {
  const paths: Record<typeof kind, React.ReactNode> = {
    inbox: (
      <>
        <path d="M2.5 9.5V4a1.5 1.5 0 0 1 1.5-1.5h8A1.5 1.5 0 0 1 13.5 4v5.5" />
        <path d="M2.5 9.5h3l1.2 1.8h2.6l1.2-1.8h3V12a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 12V9.5Z" />
      </>
    ),
    today: (
      <>
        <circle cx="8" cy="8" r="3" />
        <path d="M8 2v1.5M8 12.5V14M2 8h1.5M12.5 8H14M3.8 3.8l1.1 1.1M11.1 11.1l1.1 1.1M12.2 3.8l-1.1 1.1M4.9 11.1l-1.1 1.1" />
      </>
    ),
    flag: <path d="M3.5 13.5v-11m0 .5h8.2l-1.5 3 1.5 3H3.5" />,
    search: (
      <>
        <circle cx="7.2" cy="7.2" r="4.5" />
        <path d="m10.7 10.7 2.8 2.8" />
      </>
    ),
    lists: <path d="M3 4.5h10M3 8h10M3 11.5h7" />,
    gear: (
      <>
        <circle cx="8" cy="8" r="2.2" />
        <path d="M8 2.2v1.4M8 12.4v1.4M2.2 8h1.4M12.4 8h1.4M3.9 3.9l1 1M11.1 11.1l1 1M12.1 3.9l-1 1M4.9 11.1l-1 1" />
      </>
    ),
    archive: (
      <>
        <rect x="2.25" y="3" width="11.5" height="3" rx="0.8" />
        <path d="M3.25 6v6.25a1.25 1.25 0 0 0 1.25 1.25h7a1.25 1.25 0 0 0 1.25-1.25V6" />
        <path d="M6.5 9h3" />
      </>
    ),
    menu: <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" />,
  };
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {paths[kind]}
    </svg>
  );
}
