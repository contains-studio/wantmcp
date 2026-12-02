/**
 * The Board's columns (and the Sections look's groups) as places an item can be moved to (owner, 29 Nov 2026: "i want
 * to be able to drag cards from one section to another"). Grouped by status: Open, In progress, Done (never "Waiting on
 * you": only a question puts an item there). Grouped by a label field: each label, and "No <field>" (clears it).
 */
import type { Field, FieldValue, ItemStatus } from "./types";

export type ColumnMove = { status: "open" | "in_progress" | "done" } | { field: string; value: string | null };
export type Column = { key: string; name: string; move: ColumnMove };

type Movable = { status?: ItemStatus; purchase?: unknown; fields?: Record<string, FieldValue> };

/** Where a status column's key moves an item; null for one nothing can be moved into. */
export function columnMove(key: string, groupBy: Field | null): ColumnMove | null {
  if (groupBy) {
    if (key === "fnone") return { field: groupBy.key, value: null };
    const n = /^f(\d+)$/.exec(key);
    const label = n ? groupBy.options[Number(n[1])] : undefined;
    return label === undefined ? null : { field: groupBy.key, value: label };
  }
  return key === "open" ? { status: "open" } : key === "working" ? { status: "in_progress" } : key === "done" ? { status: "done" } : null;
}

/** Every column an item can be moved to, in the board's order. */
export function moveColumns(groupBy: Field | null, names: { open: string; working: string; done: string }): Column[] {
  if (groupBy)
    return [
      ...groupBy.options.map((o, n) => ({ key: `f${n}`, name: o, move: { field: groupBy.key, value: o } })),
      { key: "fnone", name: `No ${groupBy.key.replace(/_/g, " ")}`, move: { field: groupBy.key, value: null } },
    ];
  return [
    { key: "open", name: names.open, move: { status: "open" } },
    { key: "working", name: names.working, move: { status: "in_progress" } },
    { key: "done", name: names.done, move: { status: "done" } },
  ];
}

/** The column an item is in now. */
export function columnOf(item: Movable, groupBy: Field | null): string {
  if (groupBy) {
    const v = item.fields?.[groupBy.key];
    const n = v === undefined || v === null ? -1 : groupBy.options.indexOf(String(v));
    return n < 0 ? "fnone" : `f${n}`;
  }
  const s = item.status ?? "open";
  return s === "in_progress" ? "working" : s === "waiting_on_owner" ? "waiting" : s === "done" || s === "archived" ? "done" : "open";
}

/** The item as it will be once moved: shown at once, before the server answers. */
export function applyMove<T extends Movable>(item: T, move: ColumnMove): T {
  if ("status" in move) return { ...item, status: move.status };
  const fields = { ...(item.fields ?? {}) };
  if (move.value === null) delete fields[move.field];
  else fields[move.field] = move.value;
  return { ...item, fields };
}

/** The form a move posts (the same for a drag, the ⋯ menu, and without JavaScript). */
export function moveForm(itemId: string, move: ColumnMove): Record<string, string> {
  return "status" in move
    ? { intent: "set-status", item_id: itemId, status: move.status }
    : { intent: "set-field", item_id: itemId, key: move.field, value: move.value ?? "" };
}
