/**
 * SPEC 30.2: the quiet value line under an item. Values only, in the list's field order, joined by "·": a label and a
 * link speak for themselves ("Testing", "tiktok.com"); a number and a date carry their field's name ("Score 7",
 * "Launch 12 Dec"). Never more than one line: what doesn't fit ends in "+2", shown when the item is opened.
 */
import type { Field, FieldValue, UserSelf } from "./types";

/** SPEC 30.14: whether custom fields are visible to this signed-in reader (absent or false: show nothing). */
export function fieldsOn(user: Pick<UserSelf, "fields"> | null | undefined): boolean {
  return user?.fields?.visible === true;
}

/** "launch_date" → "Launch date": how the website shows a field's name. */
export function fieldName(key: string): string {
  const words = key.replace(/_/g, " ").trim();
  return words ? words[0].toUpperCase() + words.slice(1) : key;
}

/** A link's host, without "www.": what the line shows for a link. */
export function linkHost(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export type FieldPart = { key: string; text: string; href?: string };

/** One value as the line says it, or null when the item has none for that field. */
export function fieldPart(field: Field, value: FieldValue | undefined): FieldPart | null {
  if (value === undefined || value === null || value === "") return null;
  const name = fieldName(field.key);
  switch (field.type) {
    case "number":
      return { key: field.key, text: `${name} ${typeof value === "number" ? value.toLocaleString("en-US") : value}` };
    case "date": {
      const d = new Date(`${value}T12:00:00Z`);
      const day = Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
      return { key: field.key, text: `${name} ${day}` };
    }
    case "link":
      return { key: field.key, text: linkHost(String(value)), href: String(value) };
    default:
      return { key: field.key, text: String(value) };
  }
}

/** Every value the item has, in the list's field order. */
export function fieldParts(fields: Field[] | undefined, values: Record<string, FieldValue> | undefined): FieldPart[] {
  if (!fields?.length || !values) return [];
  return fields.map((f) => fieldPart(f, values[f.key])).filter((p): p is FieldPart => !!p);
}

/**
 * Format raw item field values when field definitions are not carried alongside the item (e.g. Needs you cards).
 * Mirrors fieldPart(): numbers and ISO dates carry their field name; links show their host; labels speak for themselves.
 */
export function rawFieldParts(values: Record<string, FieldValue> | undefined): FieldPart[] {
  if (!values) return [];
  const out: FieldPart[] = [];
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === null || value === "") continue;
    const name = fieldName(key);
    if (typeof value === "number") {
      out.push({ key, text: `${name} ${value.toLocaleString("en-US")}` });
    } else if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const d = new Date(`${value}T12:00:00Z`);
      const day = Number.isNaN(d.getTime()) ? value : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
      out.push({ key, text: `${name} ${day}` });
    } else if (value.startsWith("https://")) {
      out.push({ key, text: linkHost(value), href: value });
    } else {
      out.push({ key, text: value });
    }
  }
  return out;
}

/**
 * What fits on one line: the first values up to `budget` characters (at least one), at most `max` of them; the rest
 * are counted for "+N". A phone line (390 wide) holds about 46 characters of the small type.
 */
export function fitLine(parts: FieldPart[], budget = 44, max = 6): { shown: FieldPart[]; more: number } {
  const shown: FieldPart[] = [];
  let used = 0;
  for (const p of parts) {
    const cost = p.text.length + (shown.length ? 3 : 0);
    if (shown.length >= max || (shown.length > 0 && used + cost > budget)) break;
    shown.push(p);
    used += cost;
  }
  return { shown, more: parts.length - shown.length };
}
