import assert from "node:assert/strict";
import { test } from "node:test";
import { fieldName, fieldParts, fieldsOn, fitLine, linkHost } from "./fields.ts";
import type { Field } from "./types.ts";

const F = (key: string, type: Field["type"], options: string[] = []): Field => ({ key, type, options, key_by: "agent" });
// SPEC 30.15: the owner's remodeling board.
const REMODEL: Field[] = [F("quote", "number"), F("stage", "choice", ["Reached out", "Quote requested", "Quote in"]), F("trade", "choice"), F("visit", "date"), F("website", "link")];
const RIDGELINE = { quote: 48500, stage: "Quote in", trade: "General contractor", visit: "2026-12-12", website: "https://www.ridgelinebuilders.com/about" };

test("names read with spaces and a capital; links as their host", () => {
  assert.equal(fieldName("launch_date"), "Launch date");
  assert.equal(fieldName("quote"), "Quote");
  assert.equal(linkHost("https://www.ridgelinebuilders.com/about"), "ridgelinebuilders.com");
});

test("values in the list's order: a number and a date carry the name, a label and a link speak for themselves", () => {
  assert.deepEqual(fieldParts(REMODEL, RIDGELINE).map((p) => p.text), ["Quote 48,500", "Quote in", "General contractor", "Visit 12 Dec", "ridgelinebuilders.com"]);
  assert.equal(fieldParts(REMODEL, RIDGELINE).at(-1)!.href, "https://www.ridgelinebuilders.com/about");
  // A field the item has no value for shows nothing; no fields at all, nothing.
  assert.deepEqual(fieldParts(REMODEL, { stage: "Reached out" }).map((p) => p.text), ["Reached out"]);
  assert.deepEqual(fieldParts(undefined, RIDGELINE), []);
  assert.deepEqual(fieldParts(REMODEL, undefined), []);
});

test("one line: what doesn't fit is counted for +N; a card takes two at most", () => {
  const parts = fieldParts(REMODEL, RIDGELINE);
  const line = fitLine(parts);
  assert.deepEqual(line.shown.map((p) => p.text), ["Quote 48,500", "Quote in", "General contractor"]);
  assert.equal(line.more, 2);
  assert.deepEqual(fitLine(parts, 44, 2).shown.length, 2);
  assert.equal(fitLine(parts, 44, 2).more, 3);
  // Always at least one, however long.
  assert.equal(fitLine([{ key: "x", text: "y".repeat(60) }]).shown.length, 1);
});

test("fieldsOn is true only when UserSelf.fields.visible is explicitly true", () => {
  assert.equal(fieldsOn(null), false);
  assert.equal(fieldsOn(undefined), false);
  assert.equal(fieldsOn({}), false);
  assert.equal(fieldsOn({ fields: { visible: false } }), false);
  assert.equal(fieldsOn({ fields: { visible: true } }), true);
});
