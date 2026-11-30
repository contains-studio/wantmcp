import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatPredicate, formatTriggerSummary, formatWakeOn, opInputKind, opsForFieldType, triggerFromForm } from "./field-triggers.ts";
import { rawFieldParts } from "./fields.ts";

describe("field-triggers helpers", () => {
  it("returns field-type-aware operators", () => {
    assert.deepEqual(
      opsForFieldType("number").map((o) => o.op),
      ["lte", "gte", "lt", "gt", "eq", "missing", "stale_days"],
    );
    assert.deepEqual(
      opsForFieldType("choice").map((o) => o.op),
      ["is", "is_not", "in", "missing", "stale_days"],
    );
    assert.deepEqual(
      opsForFieldType("date").map((o) => o.op),
      ["within_days", "overdue_days", "before", "after", "missing", "stale_days"],
    );
    assert.deepEqual(
      opsForFieldType("link").map((o) => o.op),
      ["present", "missing", "stale_days"],
    );
  });

  it("maps operators to input kinds", () => {
    assert.equal(opInputKind("present"), "none");
    assert.equal(opInputKind("missing"), "none");
    assert.equal(opInputKind("lte"), "number");
    assert.equal(opInputKind("is"), "choice");
    assert.equal(opInputKind("in"), "choices");
    assert.equal(opInputKind("before"), "date");
    assert.equal(opInputKind("within_days"), "days");
    assert.equal(opInputKind("stale_days"), "days");
  });

  it("formats predicates and trigger summaries", () => {
    assert.equal(formatPredicate({ field: "rent", op: "lte", value: 2800 }), "rent <= 2800");
    assert.equal(formatPredicate({ field: "stage", op: "in", values: ["Touring", "Shortlist"] }), "stage in Touring, Shortlist");
    assert.equal(formatPredicate({ field: "move_in", op: "within_days", days: 14 }), "move_in within 14d");
    assert.equal(formatPredicate({ field: "listing", op: "present" }), "listing is present");
    assert.equal(
      formatTriggerSummary({
        all: [
          { field: "rent", op: "lte", value: 2800 },
          { field: "stage", op: "is", value: "Touring" },
        ],
      }),
      "rent <= 2800 · stage is Touring",
    );
    assert.equal(formatWakeOn("field_trigger"), "Wakes on field match only");
    assert.equal(formatWakeOn("both"), "Wakes on schedule and field match");
  });

  it("parses 1 or 2 predicates and cooldown from FormData", () => {
    const fd = new FormData();
    fd.set("fw_field_0", "rent");
    fd.set("fw_op_0", "lte");
    fd.set("fw_value_0", "2800");
    fd.set("fw_has_1", "1");
    fd.set("fw_field_1", "stage");
    fd.set("fw_op_1", "in");
    fd.append("fw_values_1", "Touring");
    fd.append("fw_values_1", "Shortlist");
    fd.set("fw_cooldown_hours", "12");

    const parsed = triggerFromForm(fd, "fw_");
    assert.deepEqual(parsed, {
      all: [
        { field: "rent", op: "lte", value: 2800 },
        { field: "stage", op: "in", values: ["Touring", "Shortlist"] },
      ],
      cooldown_hours: 12,
    });
  });

  it("formats rawFieldParts for Needs you cards", () => {
    const parts = rawFieldParts({
      rent: 2750,
      stage: "Touring",
      move_in: "2026-12-15",
      listing: "https://apartments.example.com/oak-2br",
    });
    assert.deepEqual(
      parts.map((p) => p.text),
      ["Rent 2,750", "Touring", "Move in 15 Dec", "apartments.example.com"],
    );
  });
});
