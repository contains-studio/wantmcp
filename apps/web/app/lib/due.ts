const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^(\d{2}):(\d{2})(?::(\d{2}))?$/;
const ISO_TS_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/i;

/** The browser's `getTimezoneOffset()` at the chosen local date and time, so DST is that day's, not today's. */
export function localTzOffset(day: string, time?: string | null): number {
  const dm = day.trim().match(DATE_RE);
  if (!dm) return new Date().getTimezoneOffset();
  const tm = (time ?? "").trim().match(TIME_RE);
  return new Date(Number(dm[1]), Number(dm[2]) - 1, Number(dm[3]), tm ? Number(tm[1]) : 12, tm ? Number(tm[2]) : 0).getTimezoneOffset();
}

/** Fill a form's hidden `due_tz_offset` from its own `due_at` / `due_time` fields. */
export function stampTzOffset(form: HTMLFormElement) {
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement | null;
  const out = field("due_tz_offset");
  if (out) out.value = String(localTzOffset(field("due_at")?.value ?? "", field("due_time")?.value));
}

/**
 * Parse a due date (and optional time + browser timezone offset) into a UTC ISO 8601 string.
 *
 * - Empty `value` clears the due date (returns `null`).
 * - Date-only (`YYYY-MM-DD` with empty `time`) writes `${value}T23:59:59Z`.
 * - Date + `time` (`HH:MM`) + `tzOffset` (minutes from `Date.prototype.getTimezoneOffset()`,
 *   defaulting to 0 / UTC) computes the real UTC ISO 8601 timestamp and avoids colliding with the
 *   date-only sentinels (`T23:59:59Z` normalized to `:00`, `T00:00:00Z` normalized to `:01`).
 * - Explicit ISO 8601 timestamps are accepted and normalized to UTC ISO 8601.
 */
export function dueDate(value: string, time?: string | null, tzOffset?: string | number | null): string | null {
  const raw = value.trim();
  if (!raw) return null;

  const rawTime = (time ?? "").trim();

  // Explicit full ISO 8601 timestamp
  if (ISO_TS_RE.test(raw) && !rawTime) {
    const ms = Date.parse(raw);
    if (Number.isNaN(ms)) return null;
    return new Date(ms).toISOString().replace(/\.000Z$/, "Z");
  }

  const dm = raw.match(DATE_RE);
  if (!dm) return null;
  const year = Number(dm[1]);
  const month = Number(dm[2]);
  const day = Number(dm[3]);

  // Verify it is a real calendar date (e.g. reject 2026-02-30)
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    return null;
  }

  if (!rawTime) {
    return `${raw}T23:59:59Z`;
  }

  const tm = rawTime.match(TIME_RE);
  if (!tm) return `${raw}T23:59:59Z`;
  const hh = Number(tm[1]);
  const mm = Number(tm[2]);
  const ss = tm[3] ? Number(tm[3]) : 0;
  if (hh > 23 || mm > 59 || ss > 59) return `${raw}T23:59:59Z`;

  let offsetMin = 0;
  if (tzOffset !== undefined && tzOffset !== null && String(tzOffset).trim() !== "") {
    const parsed = Number(tzOffset);
    if (Number.isInteger(parsed) && parsed >= -840 && parsed <= 840) {
      offsetMin = parsed;
    }
  }

  const utcMs = Date.UTC(year, month - 1, day, hh, mm, ss) + offsetMin * 60_000;
  const d = new Date(utcMs);

  // Avoid colliding with date-only sentinels (T23:59:59Z and T00:00:00Z) when an explicit time was chosen.
  if (d.getUTCHours() === 23 && d.getUTCMinutes() === 59 && d.getUTCSeconds() === 59) {
    d.setUTCSeconds(0, 0);
  } else if (d.getUTCHours() === 0 && d.getUTCMinutes() === 0 && d.getUTCSeconds() === 0) {
    d.setUTCSeconds(1, 0);
  }

  return d.toISOString().replace(/\.000Z$/, "Z");
}
