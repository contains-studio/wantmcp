import { useMemo } from "react";
import { Link } from "react-router";
import {
  buildMonthGrid,
  dayAccessibleLabel,
  dayHeading,
  defaultCalendarMonth,
  extractCalendarEntries,
  monthLabel,
  monthShortName,
  parseDayParam,
  parseMonthParam,
  shiftMonth,
  sortDayEntries,
  toDayKey,
  WEEKDAYS_NARROW,
  WEEKDAYS_SHORT,
  type CalendarEntry,
  type CalendarItemLike,
} from "~/lib/calendar";
import { formatDueTime, plural } from "~/lib/format";
import { useHydrated, useNow } from "~/lib/hooks";
import type { Field } from "~/lib/types";

export interface CalendarViewProps<T extends CalendarItemLike> {
  items: T[];
  fields?: Field[];
  isDone: (item: T) => boolean;
  monthParam: string | null;
  dayParam: string | null;
}

function calUrl(month: string, day?: string | null): string {
  const params = new URLSearchParams({ view: "calendar", month });
  if (day) params.set("day", day);
  return `?${params.toString()}`;
}

export function CalendarView<T extends CalendarItemLike>({
  items,
  fields,
  isDone,
  monthParam,
  dayParam,
}: CalendarViewProps<T>) {
  const now = useNow();
  const hydrated = useHydrated();
  const todayKey = toDayKey(now, { local: hydrated });
  const currentMonth = todayKey.slice(0, 7);

  const { entries, undatedCount } = useMemo(
    () => extractCalendarEntries(items, fields, { now, isDone, local: hydrated }),
    [items, fields, now, isDone, hydrated],
  );

  const activeMonth = parseMonthParam(monthParam) ?? defaultCalendarMonth(entries, now, { local: hydrated });
  const parsedDay = parseDayParam(dayParam);
  const selectedDay = parsedDay && parsedDay.slice(0, 7) === activeMonth ? parsedDay : null;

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

  const agendaEntries = selectedDay ? (byDay.get(selectedDay) ?? []) : monthEntries;

  const prevMonth = shiftMonth(activeMonth, -1);
  const nextMonth = shiftMonth(activeMonth, 1);
  const heading = monthLabel(activeMonth);
  const shortMonth = monthShortName(activeMonth);

  return (
    <section aria-labelledby="cal-month-h" className="cal-view grid gap-4">
      <div className="cal-bar">
        <h2 id="cal-month-h" className="cal-month-title">
          {heading}
        </h2>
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
            to={calUrl(currentMonth)}
            replace
            preventScrollReset
            className={`cal-nav-btn ${activeMonth === currentMonth && !selectedDay ? "is-current" : ""}`}
            aria-current={activeMonth === currentMonth && !selectedDay ? "date" : undefined}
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
      </div>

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
            const dayItems = byDay.get(cell.dayKey) ?? [];
            const isToday = cell.dayKey === todayKey;
            return (
              <div
                key={cell.dayKey}
                className={`cal-cell${cell.inMonth ? "" : " is-outside"}${isToday ? " is-today" : ""}`}
                data-day={cell.dayKey}
              >
                <div className="cal-cell-head">
                  <span className={`cal-day-num${isToday ? " is-today" : ""}`} aria-label={dayAccessibleLabel(cell.dayKey)}>
                    {cell.dayNum}
                  </span>
                </div>
                {dayItems.length > 0 && (
                  <ul className="cal-events">
                    {dayItems.map((e) => (
                      <li key={e.id}>
                        <Link
                          to={`?view=list#${e.itemId}`}
                          className={`cal-event${e.overdue ? " is-overdue" : ""}${e.done ? " is-done" : ""}`}
                        >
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
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile compact 7-column grid + chronological Agenda (< 640px) */}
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
            const dayItems = byDay.get(cell.dayKey) ?? [];
            const isToday = cell.dayKey === todayKey;
            const isSelected = cell.dayKey === selectedDay;
            const targetMonth = cell.dayKey.slice(0, 7);
            const href = isSelected ? calUrl(activeMonth) : calUrl(targetMonth, cell.dayKey);
            const countText = dayItems.length > 0 ? `, ${plural(dayItems.length, "item")}` : "";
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
                  {dayItems.slice(0, 3).map((e) => (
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

        <section aria-labelledby="cal-agenda-h" className="cal-agenda">
          <div className="cal-agenda-head">
            <h3 id="cal-agenda-h" className="cal-agenda-title">
              {selectedDay ? dayHeading(selectedDay) : `All in ${shortMonth}`}
              <span className="cal-agenda-count">{agendaEntries.length}</span>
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

          {agendaEntries.length === 0 ? (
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
              {agendaEntries.map((e) => (
                <li key={e.id}>
                  <Link
                    to={`?view=list#${e.itemId}`}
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
      </div>

      {undatedCount > 0 && (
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
