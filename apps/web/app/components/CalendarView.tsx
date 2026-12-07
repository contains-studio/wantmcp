import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useFetcher, useLocation } from "react-router";
import { closeMenuOf, Menu } from "~/components/Actions";
import { ChecklistBox, type ItemWithEntries } from "~/components/ListView";
import {
  buildMonthGrid,
  dayAccessibleLabel,
  dayHeading,
  defaultCalendarMonth,
  defaultSelectedDay,
  extractCalendarEntries,
  monthLabel,
  monthShortName,
  parseDayParam,
  parseMonthParam,
  relativeDayHeading,
  rescheduleDueAt,
  shiftDay,
  shiftMonth,
  sortDayEntries,
  toDayKey,
  WEEKDAYS_NARROW,
  WEEKDAYS_SHORT,
  type CalendarEntry,
  type CalendarItemLike,
} from "~/lib/calendar";
import { stampTzOffset } from "~/lib/due";
import { dueInputParts, formatDueTime, plural } from "~/lib/format";
import type { FormatInfo } from "~/lib/formats";
import { useHydrated, useNow } from "~/lib/hooks";
import type { Field } from "~/lib/types";

export interface CalendarReminderPreset {
  name: string;
  lead_days: number[];
  overdue: "once" | "daily" | "off";
}

export interface CalendarRemindersData {
  active: { id: string; name: string; paused?: boolean } | null;
  presets: CalendarReminderPreset[];
}

export interface CalendarViewProps<T extends CalendarItemLike> {
  items: T[];
  fields?: Field[];
  isDone: (item: T) => boolean;
  monthParam: string | null;
  dayParam: string | null;
  mode?: "tab" | "layout";
  listId?: string;
  fi?: FormatInfo;
  isWriter?: boolean;
  preview?: boolean;
  thumbnail?: boolean;
  viewingArchived?: boolean;
  doneWord?: string;
  reminders?: CalendarRemindersData | null;
}

export function CalendarView<T extends CalendarItemLike>({
  items,
  fields,
  isDone,
  monthParam,
  dayParam,
  mode = "tab",
  listId,
  fi,
  isWriter = false,
  preview = false,
  thumbnail = false,
  viewingArchived = false,
  doneWord,
  reminders = null,
}: CalendarViewProps<T>) {
  const isLayout = mode === "layout";
  useEscapeCloses(isLayout);
  const location = useLocation();
  const calUrl = (month: string, day?: string | null): string => {
    const params = new URLSearchParams(location.search);
    if (mode === "tab") params.set("view", "calendar");
    else params.delete("view");
    params.set("month", month);
    if (day) params.set("day", day);
    else params.delete("day");
    return `?${params.toString()}`;
  };

  const now = useNow();
  const hydrated = useHydrated();
  const todayKey = toDayKey(now, { local: hydrated });
  const currentMonth = todayKey.slice(0, 7);
  const tomorrowKey = shiftDay(todayKey, 1);

  const { entries, undatedCount, undatedItems, overdueEntries } = useMemo(
    () => extractCalendarEntries(items, fields, { now, isDone, local: hydrated, includeArchived: viewingArchived }),
    [items, fields, now, isDone, hydrated, viewingArchived],
  );

  const activeMonth = parseMonthParam(monthParam) ?? defaultCalendarMonth(entries, now, { local: hydrated });
  const parsedDay = parseDayParam(dayParam);
  const selectedDay = isLayout
    ? parsedDay && parsedDay.slice(0, 7) === activeMonth
      ? parsedDay
      : defaultSelectedDay(entries, activeMonth, todayKey)
    : parsedDay && parsedDay.slice(0, 7) === activeMonth
      ? parsedDay
      : null;

  const cells = useMemo(() => buildMonthGrid(activeMonth), [activeMonth]);

  const byDay = useMemo(() => {
    const map = new Map<string, CalendarEntry[]>();
    for (const e of entries) {
      const list = map.get(e.dayKey);
      if (list) list.push(e);
      else map.set(e.dayKey, [e]);
    }
    for (const [k, list] of map) {
      map.set(k, sortDayEntries(list));
    }
    return map;
  }, [entries]);

  const monthEntries = useMemo(() => {
    const inMonth = entries.filter((e) => e.dayKey.slice(0, 7) === activeMonth);
    const days = [...new Set(inMonth.map((e) => e.dayKey))].sort();
    return days.flatMap((d) => byDay.get(d) ?? []);
  }, [entries, activeMonth, byDay]);

  const dayEntries = selectedDay ? (byDay.get(selectedDay) ?? []) : monthEntries;

  const prevMonth = shiftMonth(activeMonth, -1);
  const nextMonth = shiftMonth(activeMonth, 1);
  const heading = monthLabel(activeMonth);
  const shortMonth = monthShortName(activeMonth);
  const itemHref = (itemId: string) => (isLayout ? `#${itemId}` : `?view=list#${itemId}`);
  const canEdit = isLayout && isWriter && !preview && !thumbnail;
  const resolvedDoneWord = doneWord ?? fi?.done ?? "done";

  const dayPanelHead = isLayout && selectedDay ? relativeDayHeading(selectedDay, todayKey) : null;
  const stillOpenEarlier = isLayout && selectedDay === todayKey ? overdueEntries.filter((e) => e.dayKey !== selectedDay) : [];

  return (
    <section id={isLayout ? "list-index" : undefined} aria-labelledby="cal-month-h" className={`cal-view ${isLayout ? "cal-layout" : ""} grid gap-4`}>
      <div className="cal-bar">
        <h2 id="cal-month-h" className="cal-month-title">
          {heading}
        </h2>
        <div className="cal-bar-actions">
          <nav aria-label="Month navigation" className="cal-nav">
            <Link
              to={calUrl(prevMonth)}
              replace
              preventScrollReset
              className="cal-nav-btn"
              aria-label={`Previous month (${monthLabel(prevMonth)})`}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M10 3.5L5.5 8 10 12.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="cal-nav-label">Previous</span>
            </Link>
            <Link
              to={calUrl(currentMonth, isLayout ? todayKey : undefined)}
              replace
              preventScrollReset
              className={`cal-nav-btn ${activeMonth === currentMonth && (isLayout ? selectedDay === todayKey : !selectedDay) ? "is-current" : ""}`}
              aria-current={activeMonth === currentMonth && (isLayout ? selectedDay === todayKey : !selectedDay) ? "date" : undefined}
            >
              Today
            </Link>
            <Link
              to={calUrl(nextMonth)}
              replace
              preventScrollReset
              className="cal-nav-btn"
              aria-label={`Next month (${monthLabel(nextMonth)})`}
            >
              <span className="cal-nav-label">Next</span>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M6 3.5L10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </nav>
          {canEdit && listId && reminders && <CalendarRemindersMenu listId={listId} reminders={reminders} />}
        </div>
      </div>

      <div className={isLayout ? "cal-layout-split" : "contents"}>
        <div className={isLayout ? "cal-grid-col" : "contents"}>
          {/* Desktop 7-column month grid (>= 640px) */}
          <div className="cal-desktop" role="region" aria-label={`${heading} calendar`}>
            <div className="cal-weekdays" aria-hidden="true">
              {WEEKDAYS_SHORT.map((w) => (
                <div key={w} className="cal-weekday">
                  {w}
                </div>
              ))}
            </div>
            <div className="cal-grid">
              {cells.map((cell) => {
                const cellItems = byDay.get(cell.dayKey) ?? [];
                const isToday = cell.dayKey === todayKey;
                const isSelected = isLayout && cell.dayKey === selectedDay;
                const countText = cellItems.length > 0 ? `, ${plural(cellItems.length, "item")}` : "";
                return (
                  <div
                    key={cell.dayKey}
                    className={`cal-cell${cell.inMonth ? "" : " is-outside"}${isToday ? " is-today" : ""}${isSelected ? " is-selected" : ""}`}
                    data-day={cell.dayKey}
                  >
                    <div className="cal-cell-head">
                      {isLayout ? (
                        <Link
                          to={calUrl(cell.dayKey.slice(0, 7), cell.dayKey)}
                          replace
                          preventScrollReset
                          aria-label={`${dayAccessibleLabel(cell.dayKey)}${countText}`}
                          aria-current={isSelected ? "date" : undefined}
                          className={`cal-day-btn${isToday ? " is-today" : ""}${isSelected ? " is-selected" : ""}`}
                        >
                          {cell.dayNum}
                        </Link>
                      ) : (
                        <span className={`cal-day-num${isToday ? " is-today" : ""}`} aria-label={dayAccessibleLabel(cell.dayKey)}>
                          {cell.dayNum}
                        </span>
                      )}
                    </div>
                    {cellItems.length > 0 && (
                      <ul className="cal-events">
                        {cellItems.map((e) => {
                          const eventClass = `cal-event${e.overdue ? " is-overdue" : ""}${e.done ? " is-done" : ""}`;
                          const content = (
                            <>
                              {e.hasTime && e.dueAt && (
                                <span className="cal-event-time">{formatDueTime(e.dueAt, { local: hydrated })}</span>
                              )}
                              <span className="cal-event-title">{e.text}</span>
                              {(e.fieldLabel || e.otherLabels.length > 0) && (
                                <span className="cal-event-tags">
                                  {e.fieldLabel && <span className="cal-tag">{e.fieldLabel}</span>}
                                  {e.otherLabels.map((lbl) => (
                                    <span key={lbl} className="cal-tag">
                                      {lbl}
                                    </span>
                                  ))}
                                </span>
                              )}
                            </>
                          );
                          return (
                            <li key={e.id}>
                              {isLayout ? (
                                <a href={`#${e.itemId}`} className={eventClass}>
                                  {content}
                                </a>
                              ) : (
                                <Link to={itemHref(e.itemId)} className={eventClass}>
                                  {content}
                                </Link>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mobile compact 7-column grid (< 640px) */}
          <div className="cal-mobile">
            <div className="cal-m-weekdays" aria-hidden="true">
              {WEEKDAYS_NARROW.map((w, i) => (
                <div key={i} className="cal-m-weekday">
                  {w}
                </div>
              ))}
            </div>
            <div className="cal-m-grid" role="group" aria-label={`${heading} days`}>
              {cells.map((cell) => {
                const cellItems = byDay.get(cell.dayKey) ?? [];
                const isToday = cell.dayKey === todayKey;
                const isSelected = cell.dayKey === selectedDay;
                const targetMonth = cell.dayKey.slice(0, 7);
                const href = !isLayout && isSelected ? calUrl(activeMonth) : calUrl(targetMonth, cell.dayKey);
                const countText = cellItems.length > 0 ? `, ${plural(cellItems.length, "item")}` : "";
                return (
                  <Link
                    key={cell.dayKey}
                    to={href}
                    replace
                    preventScrollReset
                    aria-label={`${dayAccessibleLabel(cell.dayKey)}${countText}`}
                    aria-current={isSelected ? "date" : undefined}
                    className={`cal-m-day${cell.inMonth ? "" : " is-outside"}${isToday ? " is-today" : ""}${isSelected ? " is-selected" : ""}`}
                    data-day={cell.dayKey}
                  >
                    <span className="cal-m-num">{cell.dayNum}</span>
                    <span className="cal-m-dots" aria-hidden="true">
                      {cellItems.slice(0, 3).map((e) => (
                        <span
                          key={e.id}
                          className={`cal-m-dot${e.overdue ? " is-overdue" : e.done ? " is-done" : ""}`}
                        />
                      ))}
                    </span>
                  </Link>
                );
              })}
            </div>

            {!isLayout && (
              <section aria-labelledby="cal-agenda-h" className="cal-agenda">
                <div className="cal-agenda-head">
                  <h3 id="cal-agenda-h" className="cal-agenda-title">
                    {selectedDay ? dayHeading(selectedDay) : `All in ${shortMonth}`}
                    <span className="cal-agenda-count">{dayEntries.length}</span>
                  </h3>
                  {selectedDay ? (
                    <Link to={calUrl(activeMonth)} replace preventScrollReset className="cal-agenda-toggle">
                      All in {shortMonth}
                    </Link>
                  ) : (
                    todayKey.slice(0, 7) === activeMonth && (
                      <Link to={calUrl(activeMonth, todayKey)} replace preventScrollReset className="cal-agenda-toggle">
                        Today only
                      </Link>
                    )
                  )}
                </div>

                {dayEntries.length === 0 ? (
                  <p className="cal-agenda-empty">
                    {selectedDay ? (
                      <>
                        Nothing scheduled for {dayHeading(selectedDay)}.{" "}
                        <Link to={calUrl(activeMonth)} replace preventScrollReset className="link">
                          Show all in {shortMonth}
                        </Link>
                      </>
                    ) : (
                      `Nothing scheduled in ${heading}.`
                    )}
                  </p>
                ) : (
                  <ul className="cal-agenda-list">
                    {dayEntries.map((e) => (
                      <li key={e.id}>
                        <Link
                          to={itemHref(e.itemId)}
                          className={`cal-agenda-item${e.overdue ? " is-overdue" : ""}${e.done ? " is-done" : ""}`}
                        >
                          <div className="cal-agenda-meta">
                            {!selectedDay && <span className="cal-agenda-day">{dayHeading(e.dayKey)}</span>}
                            <span className="cal-agenda-time">
                              {e.hasTime && e.dueAt ? formatDueTime(e.dueAt, { local: hydrated }) : "All day"}
                            </span>
                            {e.overdue && <span className="chip chip-warn cal-agenda-chip">Overdue</span>}
                            {e.done && <span className="chip chip-live cal-agenda-chip">Done</span>}
                            {e.fieldLabel && <span className="cal-tag">{e.fieldLabel}</span>}
                          </div>
                          <span className="cal-agenda-text">{e.text}</span>
                          {e.otherLabels.length > 0 && (
                            <div className="cal-agenda-tags">
                              {e.otherLabels.map((lbl) => (
                                <span key={lbl} className="cal-tag">
                                  {lbl}
                                </span>
                              ))}
                            </div>
                          )}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </div>
        </div>

        {isLayout && selectedDay && dayPanelHead && (
          <section aria-labelledby="cal-day-h" className="cal-day-panel">
            <div className="cal-day-head">
              <h3 id="cal-day-h" className="cal-day-title">
                <span className={selectedDay === todayKey ? "text-want" : ""}>{dayPanelHead.primary}</span>
                <span className="cal-day-sub">{dayPanelHead.secondary}</span>
                <span className="cal-agenda-count">{dayEntries.length}</span>
              </h3>
            </div>

            {dayEntries.length === 0 ? (
              <p className="cal-day-empty">Nothing planned for {dayHeading(selectedDay)}.</p>
            ) : (
              <ul className="cal-day-list">
                {dayEntries.map((e) => (
                  <CalendarLayoutRow
                    key={e.id}
                    entry={e}
                    fi={fi}
                    doneWord={resolvedDoneWord}
                    canWrite={canEdit}
                    todayKey={todayKey}
                    tomorrowKey={tomorrowKey}
                    hydrated={hydrated}
                    href={itemHref(e.itemId)}
                  />
                ))}
              </ul>
            )}

            {canEdit && !viewingArchived && listId && fi && (
              <AddToDayForm key={selectedDay} listId={listId} dayKey={selectedDay} fi={fi} />
            )}

            {stillOpenEarlier.length > 0 && !thumbnail && (
              <div className="cal-overdue-group">
                <h4 className="cal-subhead">
                  <span>Still open from before</span>
                  <span className="cal-agenda-count">{stillOpenEarlier.length}</span>
                </h4>
                <ul className="cal-day-list">
                  {stillOpenEarlier.map((e) => (
                    <CalendarLayoutRow
                      key={e.id}
                      entry={e}
                      fi={fi}
                      doneWord={resolvedDoneWord}
                      canWrite={canEdit}
                      todayKey={todayKey}
                      tomorrowKey={tomorrowKey}
                      hydrated={hydrated}
                      href={itemHref(e.itemId)}
                      showOriginalDay
                    />
                  ))}
                </ul>
              </div>
            )}

            {undatedItems.length > 0 && !thumbnail && (
              <details className="cal-tray group" open={entries.length === 0 || undefined}>
                <summary className="cal-tray-sum">
                  <span className="cal-tray-chev" aria-hidden="true">
                    ›
                  </span>
                  <span>No date</span>
                  <span className="cal-agenda-count">{undatedItems.length}</span>
                </summary>
                <ul className="cal-day-list mt-2">
                  {undatedItems.map((item) => {
                    const done = isDone(item);
                    const entry: CalendarEntry = {
                      id: `${item.id}:undated`,
                      itemId: item.id,
                      text: item.text,
                      dayKey: "",
                      dueAt: item.due_at,
                      hasTime: false,
                      sortMs: Number.POSITIVE_INFINITY,
                      overdue: false,
                      done,
                      fieldKey: null,
                      fieldLabel: null,
                      otherLabels: [],
                      pendingReview: Boolean(item.pending_review),
                    };
                    return (
                      <CalendarLayoutRow
                        key={item.id}
                        entry={entry}
                        fi={fi}
                        doneWord={resolvedDoneWord}
                        canWrite={canEdit}
                        todayKey={todayKey}
                        tomorrowKey={tomorrowKey}
                        hydrated={hydrated}
                        href={itemHref(item.id)}
                      />
                    );
                  })}
                </ul>
              </details>
            )}
          </section>
        )}
      </div>

      {!isLayout && undatedCount > 0 && (
        <p className="cal-undated">
          {plural(undatedCount, "undated item")} —{" "}
          <Link to="?view=list" replace preventScrollReset className="link">
            view in List
          </Link>
        </p>
      )}
    </section>
  );
}

function CalendarLayoutRow({
  entry,
  fi,
  doneWord,
  canWrite,
  todayKey,
  tomorrowKey,
  hydrated,
  href,
  showOriginalDay = false,
}: {
  entry: CalendarEntry;
  fi?: FormatInfo;
  doneWord: string;
  canWrite: boolean;
  todayKey: string;
  tomorrowKey: string;
  hydrated: boolean;
  href: string;
  showOriginalDay?: boolean;
}) {
  const shopping = fi?.format === "shopping";
  const showCheck = Boolean(fi && !entry.pendingReview);
  const showMove = canWrite && !entry.pendingReview;
  return (
    <li className={`cal-row${entry.overdue ? " is-overdue" : ""}${entry.done ? " is-done" : ""}`}>
      {showCheck && (
        <div className="cal-row-check">
          <ChecklistBox
            itemId={entry.itemId}
            text={entry.text}
            bought={entry.done}
            canWrite={canWrite}
            shopping={shopping}
            doneWord={doneWord}
          />
        </div>
      )}
      <a href={href} className="cal-row-link">
        <span className="cal-row-title">{entry.text}</span>
        {(entry.hasTime || showOriginalDay || entry.overdue || entry.fieldLabel || entry.otherLabels.length > 0) && (
          <span className="cal-row-meta">
            {showOriginalDay && entry.dayKey && (
              <span className="cal-row-day">{dayHeading(entry.dayKey)}</span>
            )}
            {entry.hasTime && entry.dueAt && (
              <span className="cal-agenda-time">{formatDueTime(entry.dueAt, { local: hydrated })}</span>
            )}
            {entry.overdue && !showOriginalDay && <span className="chip chip-warn cal-agenda-chip">Overdue</span>}
            {entry.fieldLabel && <span className="cal-tag">{entry.fieldLabel}</span>}
            {entry.otherLabels.map((lbl) => (
              <span key={lbl} className="cal-tag">
                {lbl}
              </span>
            ))}
          </span>
        )}
      </a>
      {showMove && (
        <div className="cal-row-act">
          <CalendarMoveMenu
            entry={entry}
            todayKey={todayKey}
            tomorrowKey={tomorrowKey}
            hydrated={hydrated}
          />
        </div>
      )}
    </li>
  );
}

function CalendarMoveMenu({
  entry,
  todayKey,
  tomorrowKey,
  hydrated,
}: {
  entry: CalendarEntry;
  todayKey: string;
  tomorrowKey: string;
  hydrated: boolean;
}) {
  const fetcher = useFetcher<{ ok?: boolean; error?: string }>();
  const wrapRef = useRef<HTMLDivElement>(null);
  const busy = fetcher.state !== "idle";
  const wasBusy = useRef(false);

  useEffect(() => {
    if (busy) {
      wasBusy.current = true;
      return;
    }
    if (wasBusy.current && fetcher.data?.ok) {
      wasBusy.current = false;
      closeMenuOf(wrapRef.current);
    }
  }, [busy, fetcher.data]);

  const weekLaterKey = shiftDay(entry.dayKey || todayKey, 7);
  const isCustomField = entry.fieldKey !== null;
  const dueParts = entry.dueAt ? dueInputParts(entry.dueAt, { local: hydrated }) : { date: "", time: "" };
  const dateInputId = `cal-pick-day-${entry.id.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
  const timeInputId = `cal-pick-time-${entry.id.replace(/[^a-zA-Z0-9_-]/g, "-")}`;

  const quickFields = (targetDay: string | null) => {
    if (isCustomField) {
      return {
        intent: "set-field",
        item_id: entry.itemId,
        key: entry.fieldKey!,
        value: targetDay ?? "",
      };
    }
    const patch = rescheduleDueAt(entry.dueAt, targetDay, { local: hydrated });
    return {
      intent: "edit-item",
      item_id: entry.itemId,
      due_at: patch.due_at,
      due_time: patch.due_time,
      due_tz_offset: patch.due_tz_offset,
    };
  };

  return (
    <Menu label={`Move date for ${entry.text}`} trigger="Move" triggerClass="cal-move-btn" sheetTitle={entry.text} wide>
      <div ref={wrapRef} className="grid gap-1 p-2">
        {entry.dayKey !== todayKey && (
          <fetcher.Form method="post">
            {Object.entries(quickFields(todayKey)).map(([k, v]) => (
              <input key={k} type="hidden" name={k} value={v} />
            ))}
            <button className="menu-item w-full" disabled={busy}>
              Today
            </button>
          </fetcher.Form>
        )}
        {entry.dayKey !== tomorrowKey && (
          <fetcher.Form method="post">
            {Object.entries(quickFields(tomorrowKey)).map(([k, v]) => (
              <input key={k} type="hidden" name={k} value={v} />
            ))}
            <button className="menu-item w-full" disabled={busy}>
              Tomorrow
            </button>
          </fetcher.Form>
        )}
        <fetcher.Form method="post">
          {Object.entries(quickFields(weekLaterKey)).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          <button className="menu-item w-full" disabled={busy}>
            +1 week
          </button>
        </fetcher.Form>

        <fetcher.Form
          method="post"
          className="mt-1 grid gap-2 border-t border-line px-2 pt-2.5 pb-1"
          onSubmit={(e) => {
            if (!isCustomField) stampTzOffset(e.currentTarget);
          }}
        >
          <input type="hidden" name="intent" value={isCustomField ? "set-field" : "edit-item"} />
          <input type="hidden" name="item_id" value={entry.itemId} />
          {isCustomField ? (
            <input type="hidden" name="key" value={entry.fieldKey!} />
          ) : (
            <input type="hidden" name="due_tz_offset" value="0" />
          )}
          <label htmlFor={dateInputId} className="field">
            <span className="label">Pick a day</span>
            <input
              id={dateInputId}
              name={isCustomField ? "value" : "due_at"}
              type="date"
              defaultValue={entry.dayKey || todayKey}
              required
              className="input input-sm"
            />
          </label>
          {!isCustomField && (
            <label htmlFor={timeInputId} className="field">
              <span className="label">Time (optional)</span>
              <input
                id={timeInputId}
                name="due_time"
                type="time"
                defaultValue={dueParts.time}
                className="input input-sm"
              />
            </label>
          )}
          <button className="btn btn-sm w-fit" disabled={busy}>
            {busy ? "Saving…" : "Move"}
          </button>
        </fetcher.Form>

        {entry.dayKey && (
          <fetcher.Form method="post" className="border-t border-line pt-1">
            {Object.entries(quickFields(null)).map(([k, v]) => (
              <input key={k} type="hidden" name={k} value={v} />
            ))}
            <button className="menu-item w-full text-danger" disabled={busy}>
              Clear date
            </button>
          </fetcher.Form>
        )}
        {fetcher.data?.error && (
          <p className="form-error px-2 pt-1" role="alert">
            {fetcher.data.error}
          </p>
        )}
      </div>
    </Menu>
  );
}

function AddToDayForm({ listId, dayKey, fi }: { listId: string; dayKey: string; fi: FormatInfo }) {
  const fetcher = useFetcher<{ ok?: boolean; error?: string }>();
  const formRef = useRef<HTMLFormElement>(null);
  const inputId = `cal-add-${dayKey}`;
  const busy = fetcher.state !== "idle";
  const wasBusy = useRef(false);

  useEffect(() => {
    if (busy) {
      wasBusy.current = true;
      return;
    }
    if (wasBusy.current && fetcher.data?.ok) {
      wasBusy.current = false;
      formRef.current?.reset();
    }
  }, [busy, fetcher.data]);

  return (
    <div className="cal-day-add-wrap">
      <fetcher.Form
        ref={formRef}
        method="post"
        className="cal-day-add"
        onSubmit={(e) => {
          stampTzOffset(e.currentTarget);
        }}
      >
        <input type="hidden" name="intent" value="add-item" />
        <input type="hidden" name="list_id" value={listId} />
        <input type="hidden" name="due_at" value={dayKey} />
        <input type="hidden" name="due_tz_offset" value="0" />
        <label htmlFor={inputId} className="sr-only">
          Add a {fi.item} for {dayHeading(dayKey)}
        </label>
        <input
          id={inputId}
          name="text"
          required
          maxLength={500}
          placeholder={`Add a ${fi.item} for ${dayHeading(dayKey)}…`}
          className="input flex-1"
        />
        <button className="btn btn-want" disabled={busy}>
          {busy ? "Adding…" : "Add"}
        </button>
      </fetcher.Form>
      {fetcher.data?.error && (
        <p className="form-error mt-1.5" role="alert">
          {fetcher.data.error}
        </p>
      )}
    </div>
  );
}

function CalendarRemindersMenu({ listId, reminders }: { listId: string; reminders: CalendarRemindersData }) {
  const fetcher = useFetcher<{ ok?: boolean; error?: string; message?: string }>();
  const wrapRef = useRef<HTMLDivElement>(null);
  const busy = fetcher.state !== "idle";
  const wasBusy = useRef(false);
  const lastIntent = useRef<string | null>(null);
  const active = reminders.active;
  const isOn = Boolean(active && !active.paused);
  const [status, setStatus] = useState("");
  const submittedIntent = fetcher.formData?.get("intent");

  useEffect(() => {
    if (busy) {
      wasBusy.current = true;
      if (typeof submittedIntent === "string") lastIntent.current = submittedIntent;
      return;
    }
    if (wasBusy.current && fetcher.data?.ok) {
      wasBusy.current = false;
      setStatus(fetcher.data.message ?? (lastIntent.current === "routine-delete" ? "Reminders turned off." : "Reminders turned on."));
      closeMenuOf(wrapRef.current);
    }
  }, [busy, fetcher.data, submittedIntent]);

  const bell = (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
      {isOn ? (
        <path
          d="M8 1.5a.75.75 0 0 1 .75.75v.55A4.25 4.25 0 0 1 12.25 7v2.9l1.05 1.4a.5.5 0 0 1-.4.8H3.1a.5.5 0 0 1-.4-.8L3.75 9.9V7A4.25 4.25 0 0 1 7.25 2.8v-.55A.75.75 0 0 1 8 1.5ZM6.5 13a1.5 1.5 0 0 0 3 0h-3Z"
          fill="currentColor"
        />
      ) : (
        <>
          <path
            d="M8 2v.75M4.25 7a3.75 3.75 0 1 1 7.5 0v3.1l1.1 1.4H3.15l1.1-1.4V7Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.45"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M6.4 12.5a1.6 1.6 0 0 0 3.2 0" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
        </>
      )}
    </svg>
  );

  return (
    <>
      <Menu
        label={isOn ? `Due reminders on: ${active!.name}` : active?.paused ? `Due reminders paused: ${active.name}` : "Due reminders"}
        trigger={
          <>
            {bell}
            <span className="cal-reminders-label">{isOn ? "Reminders on" : "Reminders"}</span>
          </>
        }
        triggerClass={`cal-nav-btn cal-reminders-btn${isOn ? " is-on" : ""}`}
        sheetTitle="Due reminders"
        wide
      >
        <div ref={wrapRef} className="grid gap-2 p-3 text-[0.9rem]">
          {active ? (
            <>
              <p className="font-medium text-ink">{active.paused ? `${active.name} (paused)` : active.name}</p>
              <div className="flex flex-wrap items-center gap-2">
                {active.paused && (
                  <fetcher.Form method="post">
                    <input type="hidden" name="intent" value="routine-resume" />
                    <input type="hidden" name="routine_id" value={active.id} />
                    <button className="btn btn-sm w-fit" disabled={busy}>
                      {busy ? "Resuming…" : "Resume reminders"}
                    </button>
                  </fetcher.Form>
                )}
                <fetcher.Form method="post">
                  <input type="hidden" name="intent" value="routine-delete" />
                  <input type="hidden" name="routine_id" value={active.id} />
                  <button className="btn btn-sm btn-danger w-fit" disabled={busy}>
                    {busy ? "Turning off…" : "Turn off reminders"}
                  </button>
                </fetcher.Form>
              </div>
            </>
          ) : (
            <>
              <p className="text-[0.84rem] text-ink-3">Get app notices before due dates:</p>
              <div className="grid gap-1">
                {reminders.presets.map((preset) => (
                  <fetcher.Form key={preset.name} method="post">
                    <input type="hidden" name="intent" value="routine-create" />
                    <input type="hidden" name="list_id" value={listId} />
                    <input type="hidden" name="kind" value="due_reminders" />
                    <input type="hidden" name="follow" value="app" />
                    <input type="hidden" name="name" value={preset.name} />
                    <input type="hidden" name="overdue" value={preset.overdue} />
                    {preset.lead_days.map((d) => (
                      <input key={d} type="hidden" name="lead_days" value={String(d)} />
                    ))}
                    <button className="menu-item w-full text-left" disabled={busy}>
                      {preset.name}
                    </button>
                  </fetcher.Form>
                ))}
              </div>
            </>
          )}
          {fetcher.data?.error && (
            <p className="form-error" role="alert">
              {fetcher.data.error}
            </p>
          )}
        </div>
      </Menu>
      <span className="sr-only" role="status" aria-live="polite">
        {status}
      </span>
    </>
  );
}

function useEscapeCloses(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const hash = window.location.hash;
      if (!hash || hash === "#list-index") return;
      const target = document.getElementById(hash.slice(1));
      if (target?.closest(".ix-panel")) {
        e.preventDefault();
        window.location.hash = "list-index";
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled]);
}
