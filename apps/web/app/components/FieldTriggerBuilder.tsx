/**
 * Reusable FieldTrigger builder for field_watch routines and agent_check field triggers.
 * Supports 1 or 2 AND-combined predicates with field-type-aware operators and inputs.
 * Works cleanly on mobile (390px) and submits standard form fields for progressive enhancement.
 */
import { useEffect, useState } from "react";
import { fieldName } from "~/lib/fields";
import { MAX_IN_VALUES, opInputKind, opsForFieldType } from "~/lib/field-triggers";
import type { Field, FieldPredicate, FieldTrigger, FieldTriggerOp } from "~/lib/types";

interface PredicateState {
  fieldKey: string;
  op: FieldTriggerOp;
  value: string;
  values: string[];
  days: string;
}

function initialPredicate(fields: Field[], preferIndex = 0): PredicateState {
  const f = fields[preferIndex] ?? fields[0];
  const op = f ? opsForFieldType(f.type)[0].op : "missing";
  return {
    fieldKey: f?.key ?? "",
    op,
    value: f?.type === "choice" ? (f.options[0] ?? "") : "",
    values: f?.type === "choice" && f.options[0] ? [f.options[0]] : [],
    days: "7",
  };
}

function predicateToState(pred: FieldPredicate | undefined, fields: Field[], preferIndex = 0): PredicateState {
  if (!pred) return initialPredicate(fields, preferIndex);
  const f = fields.find((x) => x.key === pred.field) ?? fields[preferIndex] ?? fields[0];
  const ops = f ? opsForFieldType(f.type) : [];
  const op = ops.some((o) => o.op === pred.op) ? pred.op : (ops[0]?.op ?? pred.op);
  return {
    fieldKey: f?.key ?? pred.field,
    op,
    value: pred.value !== undefined && pred.value !== null ? String(pred.value) : f?.type === "choice" ? (f.options[0] ?? "") : "",
    values: Array.isArray(pred.values) ? [...pred.values] : f?.type === "choice" && f.options[0] ? [f.options[0]] : [],
    days: pred.days !== undefined && pred.days !== null ? String(pred.days) : "7",
  };
}

export function FieldTriggerBuilder({
  fields,
  prefix,
  initial,
  required = false,
  showCooldown = true,
  idPrefix,
}: {
  fields: Field[];
  prefix: string;
  initial?: FieldTrigger | null;
  required?: boolean;
  showCooldown?: boolean;
  idPrefix: string;
}) {
  const [p0, setP0] = useState<PredicateState>(() => predicateToState(initial?.all?.[0], fields, 0));
  const [hasSecond, setHasSecond] = useState(() => Boolean(initial?.all?.[1]));
  const [p1, setP1] = useState<PredicateState>(() => predicateToState(initial?.all?.[1], fields, fields.length > 1 ? 1 : 0));

  // Keep selected field keys valid if the list's fields change.
  useEffect(() => {
    if (fields.length === 0) return;
    if (!fields.some((f) => f.key === p0.fieldKey)) setP0(initialPredicate(fields, 0));
    if (!fields.some((f) => f.key === p1.fieldKey)) setP1(initialPredicate(fields, fields.length > 1 ? 1 : 0));
  }, [fields]);

  if (fields.length === 0) return null;

  return (
    <div className="grid gap-3">
      <PredicateRow
        index={0}
        fields={fields}
        state={p0}
        onChange={setP0}
        prefix={prefix}
        idPrefix={idPrefix}
        required={required}
      />

      {hasSecond ? (
        <div className="grid gap-2 rounded-[10px] border border-line bg-sunk/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[0.8rem] font-semibold tracking-wide text-ink-3 uppercase">And</span>
            <button
              type="button"
              className="textlink-btn min-h-11 text-[0.85rem]"
              onClick={() => setHasSecond(false)}
            >
              Remove condition
            </button>
          </div>
          <input type="hidden" name={`${prefix}has_1`} value="1" />
          <PredicateRow
            index={1}
            fields={fields}
            state={p1}
            onChange={setP1}
            prefix={prefix}
            idPrefix={idPrefix}
            required={required}
          />
        </div>
      ) : (
        <button
          type="button"
          className="textlink-btn min-h-11 w-fit text-[0.88rem]"
          onClick={() => {
            setP1(initialPredicate(fields, fields.length > 1 ? 1 : 0));
            setHasSecond(true);
          }}
        >
          + Add condition
        </button>
      )}

      {showCooldown && (
        <label className="field w-fit">
          <span className="label">Cooldown (optional)</span>
          <div className="flex items-center gap-2">
            <input
              type="number"
              name={`${prefix}cooldown_hours`}
              className="input w-24"
              min={1}
              max={720}
              defaultValue={initial?.cooldown_hours ?? ""}
              placeholder="24"
              inputMode="numeric"
              aria-label="Cooldown hours"
            />
            <span className="text-[0.88rem] text-ink-2">hours between alerts per item</span>
          </div>
        </label>
      )}
    </div>
  );
}

function PredicateRow({
  index,
  fields,
  state,
  onChange,
  prefix,
  idPrefix,
  required,
}: {
  index: 0 | 1;
  fields: Field[];
  state: PredicateState;
  onChange: (next: PredicateState) => void;
  prefix: string;
  idPrefix: string;
  required: boolean;
}) {
  const field = fields.find((f) => f.key === state.fieldKey) ?? fields[0];
  const ops = opsForFieldType(field.type);
  const op = ops.some((o) => o.op === state.op) ? state.op : ops[0].op;
  const inputKind = opInputKind(op);
  const labelSuffix = index === 0 ? "" : " (condition 2)";

  const handleFieldChange = (newKey: string) => {
    const nextField = fields.find((f) => f.key === newKey) ?? fields[0];
    const nextOps = opsForFieldType(nextField.type);
    const nextOp = nextOps[0].op;
    onChange({
      fieldKey: nextField.key,
      op: nextOp,
      value: nextField.type === "choice" ? (nextField.options[0] ?? "") : "",
      values: nextField.type === "choice" && nextField.options[0] ? [nextField.options[0]] : [],
      days: state.days || "7",
    });
  };

  const handleOpChange = (nextOp: FieldTriggerOp) => {
    const nextKind = opInputKind(nextOp);
    onChange({
      ...state,
      op: nextOp,
      value:
        nextKind === "choice"
          ? (field.options.includes(state.value) ? state.value : (field.options[0] ?? ""))
          : nextKind === "number" || nextKind === "date"
            ? state.value
            : "",
      values: nextKind === "choices" ? (state.values.length ? state.values : field.options.slice(0, 1)) : state.values,
    });
  };

  const toggleChoice = (opt: string, checked: boolean) => {
    if (checked) {
      if (state.values.length >= MAX_IN_VALUES) return;
      onChange({ ...state, values: [...state.values, opt] });
    } else {
      onChange({ ...state, values: state.values.filter((v) => v !== opt) });
    }
  };

  return (
    <div className="grid gap-2.5">
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="field min-w-0">
          <span className="label">Field{labelSuffix}</span>
          <select
            id={`${idPrefix}-field-${index}`}
            name={`${prefix}field_${index}`}
            className="input"
            value={field.key}
            onChange={(e) => handleFieldChange(e.target.value)}
            required={required}
          >
            {fields.map((f) => (
              <option key={f.key} value={f.key}>
                {fieldName(f.key)}
              </option>
            ))}
          </select>
        </label>

        <label className="field min-w-0">
          <span className="label">Condition{labelSuffix}</span>
          <select
            id={`${idPrefix}-op-${index}`}
            name={`${prefix}op_${index}`}
            className="input"
            value={op}
            onChange={(e) => handleOpChange(e.target.value as FieldTriggerOp)}
            required={required}
          >
            {ops.map((o) => (
              <option key={o.op} value={o.op}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {inputKind === "number" && (
        <label className="field w-full sm:w-44">
          <span className="label">Value{labelSuffix}</span>
          <input
            id={`${idPrefix}-val-${index}`}
            name={`${prefix}value_${index}`}
            type="text"
            inputMode="decimal"
            className="input"
            placeholder="e.g. 2800"
            autoComplete="off"
            value={state.value}
            onChange={(e) => onChange({ ...state, value: e.target.value })}
            required={required}
          />
        </label>
      )}

      {inputKind === "choice" && (
        <label className="field min-w-0">
          <span className="label">Label{labelSuffix}</span>
          {field.options.length > 0 ? (
            <select
              id={`${idPrefix}-val-${index}`}
              name={`${prefix}value_${index}`}
              className="input"
              value={state.value}
              onChange={(e) => onChange({ ...state, value: e.target.value })}
              required={required}
            >
              {field.options.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          ) : (
            <input
              id={`${idPrefix}-val-${index}`}
              name={`${prefix}value_${index}`}
              type="text"
              className="input"
              placeholder="Label"
              autoComplete="off"
              value={state.value}
              onChange={(e) => onChange({ ...state, value: e.target.value })}
              required={required}
            />
          )}
        </label>
      )}

      {inputKind === "choices" && (
        <fieldset className="grid gap-1.5">
          <legend className="label mb-1">
            Labels{labelSuffix} <span className="font-normal text-ink-3">(up to {MAX_IN_VALUES})</span>
          </legend>
          <div className="flex flex-wrap gap-1.5">
            {field.options.map((opt) => {
              const checked = state.values.includes(opt);
              const atCap = !checked && state.values.length >= MAX_IN_VALUES;
              return (
                <label
                  key={opt}
                  className={`swatch-option rt-day ${checked ? "is-on" : ""}`}
                >
                  <input
                    type="checkbox"
                    name={`${prefix}values_${index}`}
                    value={opt}
                    className="swatch-input"
                    checked={checked}
                    disabled={atCap}
                    onChange={(e) => toggleChoice(opt, e.target.checked)}
                  />
                  {opt}
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      {inputKind === "date" && (
        <label className="field w-full sm:w-48">
          <span className="label">Date{labelSuffix}</span>
          <input
            id={`${idPrefix}-val-${index}`}
            name={`${prefix}value_${index}`}
            type="date"
            className="input"
            value={state.value}
            onChange={(e) => onChange({ ...state, value: e.target.value })}
            required={required}
          />
        </label>
      )}

      {inputKind === "days" && (
        <label className="field w-fit">
          <span className="label">Days{labelSuffix}</span>
          <div className="flex items-center gap-2">
            <input
              id={`${idPrefix}-days-${index}`}
              name={`${prefix}days_${index}`}
              type="number"
              min={op === "stale_days" ? 1 : 0}
              max={90}
              inputMode="numeric"
              className="input w-24"
              value={state.days}
              onChange={(e) => onChange({ ...state, days: e.target.value })}
              required={required}
            />
            <span className="text-[0.88rem] text-ink-2">days</span>
          </div>
        </label>
      )}
    </div>
  );
}
