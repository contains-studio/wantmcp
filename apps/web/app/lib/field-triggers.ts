/**
 * Helpers for field_watch routines and agent_check field triggers:
 * field-type-aware operator lists, form-to-trigger parsing (works with and without JS),
 * and human-readable predicate/trigger summaries.
 */
import type {
  FieldPredicate,
  FieldTrigger,
  FieldTriggerOp,
  FieldType,
  TypedFieldPredicate,
} from "./types";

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
    case "text":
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

/**
 * Narrow a wire FieldPredicate into a discriminated TypedFieldPredicate when its value/values/days match its operator.
 * Returns null if the predicate is structurally malformed for its operator.
 */
export function toTypedPredicate(p: FieldPredicate): TypedFieldPredicate | null {
  const base = p.field_id ? { field: p.field, field_id: p.field_id } : { field: p.field };
  switch (p.op) {
    case "lte":
    case "gte":
    case "lt":
    case "gt":
    case "eq":
      return typeof p.value === "number" && Number.isFinite(p.value) ? { ...base, op: p.op, value: p.value } : null;
    case "is":
    case "is_not":
      return typeof p.value === "string" && p.value.length > 0 ? { ...base, op: p.op, value: p.value } : null;
    case "in":
      return Array.isArray(p.values) && p.values.length >= 1 && p.values.length <= MAX_IN_VALUES && p.values.every((v) => typeof v === "string" && v.length > 0)
        ? { ...base, op: p.op, values: p.values }
        : null;
    case "before":
    case "after":
      return typeof p.value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(p.value) ? { ...base, op: p.op, value: p.value } : null;
    case "within_days":
    case "overdue_days":
    case "stale_days": {
      const min = p.op === "stale_days" ? 1 : 0;
      return typeof p.days === "number" && Number.isInteger(p.days) && p.days >= min && p.days <= 90 ? { ...base, op: p.op, days: p.days } : null;
    }
    case "present":
    case "missing":
      return { ...base, op: p.op };
    default:
      return null;
  }
}

export function isTypedFieldPredicate(p: FieldPredicate): p is TypedFieldPredicate {
  return toTypedPredicate(p) !== null;
}

/** Why a predicate can never match its field (unknown field, wrong operator, bad value or label), or null when it can. */
export function predicateProblem(p: FieldPredicate, field: { type: FieldType; options: string[] } | undefined): string | null {
  if (!field) return `Unknown field "${p.field ?? ""}" on this list`;
  if (!opsForFieldType(field.type).some((o) => o.op === p.op)) return `"${p.op}" doesn't work on ${p.field}, a ${field.type}`;
  const hasLabel = (v: unknown) => field.options.length === 0 || field.options.includes(String(v));
  const typed = toTypedPredicate(p);
  switch (opInputKind(p.op)) {
    case "number":
      return typed && (typed.op === "lte" || typed.op === "gte" || typed.op === "lt" || typed.op === "gt" || typed.op === "eq")
        ? null
        : `${p.field} needs a number`;
    case "choice":
      return typed && (typed.op === "is" || typed.op === "is_not") && hasLabel(typed.value)
        ? null
        : `${p.field} has no label "${p.value ?? ""}"`;
    case "choices": {
      if (!typed || typed.op !== "in") return `Pick 1 to ${MAX_IN_VALUES} labels for 'is one of'`;
      const bad = typed.values.find((v) => !hasLabel(v));
      return bad === undefined ? null : `${p.field} has no label "${bad}"`;
    }
    case "date":
      return typed && (typed.op === "before" || typed.op === "after") ? null : `${p.field} needs a date`;
    case "days": {
      const min = p.op === "stale_days" ? 1 : 0;
      return typed && (typed.op === "within_days" || typed.op === "overdue_days" || typed.op === "stale_days")
        ? null
        : `days: ${min} to 90`;
    }
    case "none":
      return null;
  }
}

export function formatPredicate(p: FieldPredicate | TypedFieldPredicate): string {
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
    default: {
      const _exhaustive: never = p;
      return String(_exhaustive);
    }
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
    const num = Number(raw.replace(/[,\s]/g, ""));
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
