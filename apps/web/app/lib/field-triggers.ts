/**
 * Helpers for field_watch routines and agent_check field triggers:
 * field-type-aware operator lists, form-to-trigger parsing (works with and without JS),
 * and human-readable predicate/trigger summaries.
 */
import type { FieldPredicate, FieldTrigger, FieldTriggerOp, FieldType } from "./types";

export type OpOption = { op: FieldTriggerOp; label: string };

const NUMBER_OPS: OpOption[] = [
  { op: "lte", label: "at or under (<=)" },
  { op: "gte", label: "at or over (>=)" },
  { op: "lt", label: "under (<)" },
  { op: "gt", label: "over (>)" },
  { op: "eq", label: "equals (=)" },
  { op: "missing", label: "is missing" },
  { op: "stale_days", label: "stale for (days)" },
];

const CHOICE_OPS: OpOption[] = [
  { op: "is", label: "is" },
  { op: "is_not", label: "is not" },
  { op: "in", label: "is one of" },
  { op: "missing", label: "is missing" },
  { op: "stale_days", label: "stale for (days)" },
];

const DATE_OPS: OpOption[] = [
  { op: "within_days", label: "within next (days)" },
  { op: "overdue_days", label: "overdue by (days)" },
  { op: "before", label: "before date" },
  { op: "after", label: "after date" },
  { op: "missing", label: "is missing" },
  { op: "stale_days", label: "stale for (days)" },
];

const LINK_OPS: OpOption[] = [
  { op: "present", label: "is present" },
  { op: "missing", label: "is missing" },
  { op: "stale_days", label: "stale for (days)" },
];

export const MAX_IN_VALUES = 6;

export function opsForFieldType(type: FieldType): OpOption[] {
  switch (type) {
    case "number":
      return NUMBER_OPS;
    case "choice":
      return CHOICE_OPS;
    case "date":
      return DATE_OPS;
    case "link":
      return LINK_OPS;
  }
}

export type OpInputKind = "none" | "number" | "choice" | "choices" | "date" | "days";

export function opInputKind(op: FieldTriggerOp): OpInputKind {
  switch (op) {
    case "present":
    case "missing":
      return "none";
    case "within_days":
    case "overdue_days":
    case "stale_days":
      return "days";
    case "in":
      return "choices";
    case "is":
    case "is_not":
      return "choice";
    case "before":
    case "after":
      return "date";
    case "lte":
    case "gte":
    case "lt":
    case "gt":
    case "eq":
      return "number";
  }
}

export function formatPredicate(p: FieldPredicate): string {
  switch (p.op) {
    case "lte":
      return `${p.field} <= ${p.value ?? ""}`.trim();
    case "gte":
      return `${p.field} >= ${p.value ?? ""}`.trim();
    case "lt":
      return `${p.field} < ${p.value ?? ""}`.trim();
    case "gt":
      return `${p.field} > ${p.value ?? ""}`.trim();
    case "eq":
      return `${p.field} = ${p.value ?? ""}`.trim();
    case "is":
      return `${p.field} is ${p.value ?? ""}`.trim();
    case "is_not":
      return `${p.field} is not ${p.value ?? ""}`.trim();
    case "in":
      return `${p.field} in ${(p.values ?? []).join(", ")}`.trim();
    case "within_days":
      return `${p.field} within ${p.days ?? 0}d`;
    case "overdue_days":
      return `${p.field} overdue ${p.days ?? 0}d`;
    case "before":
      return `${p.field} before ${p.value ?? ""}`.trim();
    case "after":
      return `${p.field} after ${p.value ?? ""}`.trim();
    case "present":
      return `${p.field} is present`;
    case "missing":
      return `${p.field} is missing`;
    case "stale_days":
      return `${p.field} stale ${p.days ?? 0}d`;
  }
}

export function formatTriggerSummary(trigger: FieldTrigger): string {
  return trigger.all.map(formatPredicate).join(" · ");
}

export function formatWakeOn(wakeOn?: "schedule" | "field_trigger" | "both"): string {
  switch (wakeOn) {
    case "field_trigger":
      return "Wakes on field match only";
    case "schedule":
      return "Wakes on schedule only";
    default:
      return "Wakes on schedule and field match";
  }
}

function parsePredicate(form: FormData, prefix: string, index: 0 | 1): FieldPredicate | null {
  const field = String(form.get(`${prefix}field_${index}`) ?? "").trim();
  const op = String(form.get(`${prefix}op_${index}`) ?? "").trim() as FieldTriggerOp;
  if (!field || !op) return null;

  const kind = opInputKind(op);
  if (kind === "none") {
    return { field, op };
  }
  if (kind === "days") {
    const raw = String(form.get(`${prefix}days_${index}`) ?? "").trim();
    const days = raw === "" ? NaN : Number(raw);
    const min = op === "stale_days" ? 1 : 0;
    return { field, op, days: Number.isFinite(days) && days >= min ? Math.min(90, Math.round(days)) : min };
  }
  if (kind === "choices") {
    const values = form
      .getAll(`${prefix}values_${index}`)
      .map((v) => String(v).trim())
      .filter(Boolean)
      .slice(0, MAX_IN_VALUES);
    return { field, op, values };
  }
  if (kind === "number") {
    const raw = String(form.get(`${prefix}value_${index}`) ?? "").trim();
    const num = Number(raw);
    return { field, op, value: raw !== "" && Number.isFinite(num) ? num : raw };
  }
  const value = String(form.get(`${prefix}value_${index}`) ?? "").trim();
  return { field, op, value };
}

/** Parse a FieldTrigger from form data (supports 1 or 2 AND predicates and optional cooldown_hours). */
export function triggerFromForm(form: FormData, prefix: string): FieldTrigger | null {
  const first = parsePredicate(form, prefix, 0);
  if (!first) return null;
  const hasSecond = form.get(`${prefix}has_1`) === "1";
  const second = hasSecond ? parsePredicate(form, prefix, 1) : null;
  const all: FieldTrigger["all"] = second ? [first, second] : [first];
  const rawCooldown = String(form.get(`${prefix}cooldown_hours`) ?? "").trim();
  const cooldown = rawCooldown ? Number(rawCooldown) : NaN;
  return {
    all,
    ...(Number.isFinite(cooldown) && cooldown > 0 ? { cooldown_hours: Math.round(cooldown) } : {}),
  };
}
