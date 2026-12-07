import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  buildMonthGrid,
  dayAccessibleLabel,
  dayHeading,
  defaultCalendarMonth,
  defaultSelectedDay,
  extractCalendarEntries,
  hasDatedItems,
  monthLabel,
  parseDayParam,
  parseMonthParam,
  relativeDayHeading,
  rescheduleDueAt,
  shiftDay,
  shiftMonth,
  sortDayEntries,
  type CalendarItemLike,
} from "./calendar.ts";
import { dueDate } from "./due.ts";
import { dueInputParts, formatDue, formatDueTime, hasDueTime } from "./format.ts";
import type { Field } from "./types.ts";

const item = (overrides: Partial<CalendarItemLike> & { id: string; text: string }): CalendarItemLike => ({
  due_at: null,
  status: "open",
  purchase: null,
  fields: undefined,
  ...overrides,
});

const field = (key: string, type: Field["type"], options: string[] = []): Field => ({
  key,
  type,
  options,
  key_by: "agent",
});

describe("dueDate parsing", () => {
  test("empty value clears due_at", () => {
    assert.equal(dueDate(""), null);
    assert.equal(dueDate("   "), null);
    assert.equal(dueDate("", "14:30", 480), null);
  });

  test("date-only keeps end-of-day UTC sentinel", () => {
    assert.equal(dueDate("2026-12-15"), "2026-12-15T23:59:59Z");
    assert.equal(dueDate("2026-12-15", ""), "2026-12-15T23:59:59Z");
    assert.equal(dueDate("2026-12-15", "   ", 480), "2026-12-15T23:59:59Z");
  });

  test("date + time computes UTC ISO 8601 using timezone offset", () => {
    // UTC (offset 0)
    assert.equal(dueDate("2026-12-15", "14:30", 0), "2026-12-15T14:30:00Z");
    assert.equal(dueDate("2026-12-15", "14:30"), "2026-12-15T14:30:00Z");
    // PST (UTC-8 -> getTimezoneOffset() === 480): 14:30 PST === 22:30 UTC
    assert.equal(dueDate("2026-12-15", "14:30", 480), "2026-12-15T22:30:00Z");
    // CET (UTC+1 -> getTimezoneOffset() === -60): 09:15 CET === 08:15 UTC
    assert.equal(dueDate("2026-12-15", "09:15", "-60"), "2026-12-15T08:15:00Z");
    // Crossing midnight forward: 20:00 PST (offset 480) === 04:00 UTC next day
    assert.equal(dueDate("2026-12-15", "20:00", 480), "2026-12-16T04:00:00Z");
  });

  test("avoids colliding with T23:59:59Z and T00:00:00Z sentinels when explicit time is chosen", () => {
    const late = dueDate("2026-12-15", "23:59:59", 0);
    assert.equal(late, "2026-12-15T23:59:00Z");
    assert.equal(hasDueTime(late), true);

    const lateHHMM = dueDate("2026-12-15", "23:59", 0);
    assert.equal(lateHHMM, "2026-12-15T23:59:00Z");
    assert.equal(hasDueTime(lateHHMM), true);

    // 16:00 PST (offset 480) maps to 00:00 UTC next day -> normalized to 00:00:01Z so hasDueTime stays true
    const fourPmPst = dueDate("2026-12-15", "16:00", 480);
    assert.equal(fourPmPst, "2026-12-16T00:00:01Z");
    assert.equal(hasDueTime(fourPmPst), true);

    const midnightUtc = dueDate("2026-12-15", "00:00", 0);
    assert.equal(midnightUtc, "2026-12-15T00:00:01Z");
    assert.equal(hasDueTime(midnightUtc), true);
  });

  test("accepts explicit ISO 8601 timestamps and rejects invalid dates", () => {
    assert.equal(dueDate("2026-12-15T14:30:00-08:00"), "2026-12-15T22:30:00Z");
    assert.equal(dueDate("2026-12-15T23:59:59Z"), "2026-12-15T23:59:59Z");
    assert.equal(dueDate("2026-02-30"), null);
    assert.equal(dueDate("not-a-date"), null);
  });
});

describe("hasDueTime & formatting", () => {
  test("detects date-only sentinels vs explicit times", () => {
    assert.equal(hasDueTime(null), false);
    assert.equal(hasDueTime(undefined), false);
    assert.equal(hasDueTime("2026-12-15"), false);
    assert.equal(hasDueTime("2026-12-15T23:59:59Z"), false);
    assert.equal(hasDueTime("2026-12-15T23:59:59.000Z"), false);
    assert.equal(hasDueTime("2026-12-15T00:00:00Z"), false);
    assert.equal(hasDueTime("2026-12-15T00:00:00.000Z"), false);
    assert.equal(hasDueTime("2026-12-15T14:30:00Z"), true);
    assert.equal(hasDueTime("2026-12-15T23:59:00Z"), true);
    assert.equal(hasDueTime("2026-12-15T00:00:01Z"), true);
  });

  test("formatDue and formatDueTime format deterministically in UTC for SSR", () => {
    assert.equal(formatDueTime("2026-12-15T23:59:59Z"), "");
    assert.match(formatDueTime("2026-12-15T14:30:00Z"), /2:30\s*PM/i);
    assert.match(formatDue("2026-12-15T14:30:00Z"), /15 Dec.*2:30\s*PM/i);
    assert.equal(formatDue("2026-12-15T23:59:59Z"), "Tue 15 Dec");
    assert.deepEqual(dueInputParts("2026-12-15T23:59:59Z"), { date: "2026-12-15", time: "" });
    assert.deepEqual(dueInputParts("2026-12-15T14:30:00Z"), { date: "2026-12-15", time: "14:30" });
  });
});

describe("calendar month math", () => {
  test("shiftMonth crosses year boundaries cleanly", () => {
    assert.equal(shiftMonth("2026-12", 1), "2027-01");
    assert.equal(shiftMonth("2026-01", -1), "2025-12");
    assert.equal(shiftMonth("2026-06", 2), "2026-08");
  });

  test("parseMonthParam and parseDayParam validate inputs", () => {
    assert.equal(parseMonthParam("2026-12"), "2026-12");
    assert.equal(parseMonthParam("2026-13"), null);
    assert.equal(parseMonthParam("2026-00"), null);
    assert.equal(parseDayParam("2026-12-15"), "2026-12-15");
    assert.equal(parseDayParam("2026-02-30"), null);
    assert.equal(parseDayParam("bad"), null);
  });

  test("buildMonthGrid starts Sunday, ends Saturday, covers every day of the month", () => {
    // Dec 2026: Dec 1 is Tuesday (dow 2), 31 days -> 2 + 31 = 33 <= 35 -> 35 cells
    const dec = buildMonthGrid("2026-12");
    assert.equal(dec.length, 35);
    assert.equal(dec[0]!.weekday, 0);
    assert.equal(dec[0]!.dayKey, "2026-11-29");
    assert.equal(dec[0]!.inMonth, false);
    assert.equal(dec[2]!.dayKey, "2026-12-01");
    assert.equal(dec[2]!.inMonth, true);
    assert.equal(dec[32]!.dayKey, "2026-12-31");
    assert.equal(dec[32]!.inMonth, true);
    assert.equal(dec[34]!.weekday, 6);

    // Aug 2026: Aug 1 is Saturday (dow 6), 31 days -> 6 + 31 = 37 > 35 -> 42 cells
    const aug = buildMonthGrid("2026-08");
    assert.equal(aug.length, 42);
    assert.equal(aug.filter((c) => c.inMonth).length, 31);
    assert.equal(monthLabel("2026-12"), "December 2026");
  });
});

describe("smart default month & extraction", () => {
  const NOW = Date.parse("2026-12-02T18:00:00Z");

  test("hasDatedItems detects due_at and populated date custom fields", () => {
    const visitField = field("visit", "date");
    assert.equal(hasDatedItems([item({ id: "itm_1", text: "Plain" })], [visitField]), false);
    assert.equal(hasDatedItems([item({ id: "itm_1", text: "Due", due_at: "2026-12-10T23:59:59Z" })]), true);
    assert.equal(
      hasDatedItems([item({ id: "itm_1", text: "Visit", fields: { visit: "2026-12-12" } })], [visitField]),
      true,
    );
  });

  test("defaultCalendarMonth follows the 4-step priority", () => {
    const isDone = (i: CalendarItemLike) => i.status === "done";

    // 1. Current month if it has at least one dated item
    const current = extractCalendarEntries(
      [
        item({ id: "itm_1", text: "Dec", due_at: "2026-12-20T23:59:59Z" }),
        item({ id: "itm_2", text: "Jan", due_at: "2027-01-05T23:59:59Z" }),
      ],
      undefined,
      { now: NOW, isDone },
    ).entries;
    assert.equal(defaultCalendarMonth(current, NOW), "2026-12");

    // 2. Else earliest upcoming open dated item
    const upcoming = extractCalendarEntries(
      [
        item({ id: "itm_1", text: "Past", due_at: "2026-10-10T23:59:59Z" }),
        item({ id: "itm_2", text: "Feb", due_at: "2027-02-10T23:59:59Z" }),
        item({ id: "itm_3", text: "Jan done", due_at: "2027-01-05T23:59:59Z", status: "done" }),
        item({ id: "itm_4", text: "Mar", due_at: "2027-03-01T23:59:59Z" }),
      ],
      undefined,
      { now: NOW, isDone },
    ).entries;
    assert.equal(defaultCalendarMonth(upcoming, NOW), "2027-02");

    // 3. Else most recent dated item
    const pastOnly = extractCalendarEntries(
      [
        item({ id: "itm_1", text: "Sep", due_at: "2026-09-10T23:59:59Z" }),
        item({ id: "itm_2", text: "Nov", due_at: "2026-11-15T23:59:59Z" }),
      ],
      undefined,
      { now: NOW, isDone },
    ).entries;
    assert.equal(defaultCalendarMonth(pastOnly, NOW), "2026-11");

    // 4. Else current month
    assert.equal(defaultCalendarMonth([], NOW), "2026-12");
  });

  test("sortDayEntries puts timed items first chronologically, then all-day, then date custom fields", () => {
    const fields = [field("visit", "date"), field("stage", "choice", ["Quoted"])];
    const items: CalendarItemLike[] = [
      item({ id: "itm_1", text: "All day", due_at: "2026-12-15T23:59:59Z" }),
      item({ id: "itm_2", text: "Afternoon", due_at: "2026-12-15T15:00:00Z" }),
      item({ id: "itm_3", text: "Morning", due_at: "2026-12-15T09:30:00Z" }),
      item({ id: "itm_4", text: "Site visit", fields: { visit: "2026-12-15", stage: "Quoted" } }),
      item({ id: "itm_5", text: "Undated" }),
    ];
    const { entries, undatedCount } = extractCalendarEntries(items, fields, {
      now: NOW,
      isDone: (i) => i.status === "done",
    });
    assert.equal(undatedCount, 1);
    const sorted = sortDayEntries(entries);
    assert.deepEqual(
      sorted.map((e) => e.text),
      ["Morning", "Afternoon", "All day", "Site visit"],
    );
    assert.equal(sorted[3]!.fieldLabel, "Visit");
    assert.equal(sorted[3]!.fieldKey, "visit");
    assert.deepEqual(sorted[3]!.otherLabels, ["Quoted"]);
  });

  test("extractCalendarEntries excludes archived by default, tracks undatedItems & overdueEntries", () => {
    const visitField = field("visit", "date");
    const items: CalendarItemLike[] = [
      item({ id: "itm_arch", text: "Archived", status: "archived", due_at: "2026-12-05T23:59:59Z" }),
      item({ id: "itm_old_open", text: "Old open", due_at: "2026-11-28T23:59:59Z" }),
      item({ id: "itm_old_done", text: "Old done", status: "done", due_at: "2026-11-29T23:59:59Z" }),
      item({ id: "itm_visit", text: "Visit", fields: { visit: "2026-12-10" } }),
      item({ id: "itm_plain", text: "Undated" }),
    ];

    assert.equal(hasDatedItems([items[0]!], [visitField]), false);

    const def = extractCalendarEntries(items, [visitField], {
      now: NOW,
      isDone: (i) => i.status === "done",
    });
    assert.deepEqual(
      def.entries.map((e) => e.itemId),
      ["itm_old_open", "itm_old_done", "itm_visit"],
    );
    assert.equal(def.entries[2]!.fieldKey, "visit");
    assert.deepEqual(
      def.undatedItems.map((i) => i.id),
      ["itm_plain"],
    );
    assert.deepEqual(
      def.overdueEntries.map((e) => e.itemId),
      ["itm_old_open"],
    );

    const withArch = extractCalendarEntries(items, [visitField], {
      now: NOW,
      isDone: (i) => i.status === "done" || i.status === "archived",
      includeArchived: true,
    });
    assert.ok(withArch.entries.some((e) => e.itemId === "itm_arch"));
  });

  test("shiftDay, defaultSelectedDay, relativeDayHeading, and rescheduleDueAt", () => {
    assert.equal(shiftDay("2026-12-30", 3), "2027-01-02");
    assert.equal(shiftDay("2026-03-01", -1), "2026-02-28");

    const sampleEntries = extractCalendarEntries(
      [
        item({ id: "itm_1", text: "Jan done", status: "done", due_at: "2027-01-03T23:59:59Z" }),
        item({ id: "itm_2", text: "Jan open", due_at: "2027-01-12T23:59:59Z" }),
      ],
      undefined,
      { now: NOW, isDone: (i) => i.status === "done" },
    ).entries;
    assert.equal(defaultSelectedDay(sampleEntries, "2026-12", "2026-12-02"), "2026-12-02");
    assert.equal(defaultSelectedDay(sampleEntries, "2027-01", "2026-12-02"), "2027-01-12");
    assert.equal(defaultSelectedDay([], "2027-02", "2026-12-02"), "2027-02-01");

    assert.equal(dayHeading("2026-12-07"), "Mon 7 Dec");
    assert.equal(dayAccessibleLabel("2026-12-07"), "Monday, 7 December 2026");
    assert.equal(relativeDayHeading("2026-12-02", "2026-12-02").primary, "Today");
    assert.equal(relativeDayHeading("2026-12-03", "2026-12-02").primary, "Tomorrow");
    assert.equal(relativeDayHeading("2026-12-01", "2026-12-02").primary, "Yesterday");
    assert.deepEqual(relativeDayHeading("2026-12-15", "2026-12-02"), { primary: "Tuesday", secondary: "15 Dec" });
    assert.deepEqual(relativeDayHeading("2027-01-05", "2026-12-02"), { primary: "Tuesday", secondary: "5 Jan 2027" });

    assert.deepEqual(rescheduleDueAt("2026-12-02T14:30:00Z", "2026-12-10", { local: false }), {
      due_at: "2026-12-10",
      due_time: "14:30",
      due_tz_offset: "0",
    });
    assert.deepEqual(rescheduleDueAt("2026-12-02T23:59:59Z", "2026-12-10", { local: false }), {
      due_at: "2026-12-10",
      due_time: "",
      due_tz_offset: "",
    });
    assert.deepEqual(rescheduleDueAt("2026-12-02T14:30:00Z", null, { local: false }), {
      due_at: "",
      due_time: "",
      due_tz_offset: "",
    });
  });
});
