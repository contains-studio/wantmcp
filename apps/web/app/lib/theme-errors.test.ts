import assert from "node:assert/strict";
import { test } from "node:test";
import { isFull, isPaused, notKept, refusedShare, themeError, themeField, cannotShare } from "./theme-errors.ts";

const say = (status: number, code: string, message: string, intent: string, details?: unknown) => themeError({ status, code, message, details }, intent);

test("each refusal is a sentence a person can act on, with no field or setting names in it", () => {
  const said = [
    say(503, "unavailable", "Sharing themes is paused for now. Nothing was changed; try again later", "publish"),
    say(404, "not_found", "Theme not found", "use"),
    say(404, "not_found", "Theme not found", "rename"),
    say(409, "conflict", "There is nothing to undo: only the last change can be put back, once", "undo"),
    say(409, "conflict", "That handle is taken", "profile"),
    say(403, "forbidden", "The Want MCP took this theme down, so it can't be published again. You can still use it", "publish"),
    say(429, "rate_limited", "You have 50 themes, which is as many as an account can keep. Delete one to add another (themes.max_per_account)", "color"),
    say(429, "rate_limited", "Too many themes published today; try again tomorrow (themes.publishes_per_day)", "publish", { retry_after: 40_000 }),
    say(429, "rate_limited", "Too many themes added this hour; try again later (themes.installs_per_hour)", "use", { retry_after: 600 }),
    say(400, "invalid", "display_name can't contain a link or a web address", "public-profile"),
    say(400, "invalid", "name must be 1 to 40 characters", "rename"),
    say(500, "internal", "boom", "publish"),
  ];
  assert.equal(new Set(said).size, said.length);
  for (const s of said) {
    assert.match(s, /^[A-Z].*\.$/);
    assert.doesNotMatch(s, /_|themes\.|handle|not found|boom/);
  }
  assert.match(said[0]!, /paused/);
  assert.match(said[6]!, /Delete one/);
  assert.match(said[7]!, /tomorrow/);
  assert.match(said[8]!, /10 minutes/);
});

test("a refusal of one field is told apart, so it can stand beside it", () => {
  const field = (code: string, message: string) => themeField({ status: 400, code, message });
  assert.equal(field("invalid", "display_name can't contain a link or a web address"), "display_name");
  assert.equal(field("invalid", "name must be 1 to 40 characters"), "name");
  assert.equal(field("invalid", "names are odd"), undefined);
  assert.equal(field("forbidden", "name of a theme that was taken down"), undefined);
});

test("only the server's own pause counts as paused", () => {
  assert.equal(isPaused({ status: 503, code: "unavailable" }), true);
  for (const e of [{ status: 503, code: "network" }, { status: 500, code: "internal" }, { status: 503, code: "email_unavailable" }]) assert.equal(isPaused(e), false);
});

test("sharing refused: a copy that is still someone else's says what to do, a theme taken down says so in the page's words", () => {
  const unchanged = { status: 403, code: "forbidden", message: "This is someone else's theme, unchanged. Change its colors, type or shape first, then publish it as your own; it keeps a credit to theirs" };
  assert.equal(refusedShare(unchanged), "unchanged_copy");
  assert.equal(cannotShare("unchanged_copy", "brave-heron-1207"), "This is still brave-heron-1207's theme. Ask your agent to change its colors, type or corners, then you can share it.");
  assert.equal(themeError(unchanged, "publish"), cannotShare("unchanged_copy", null));
  const down = { status: 403, code: "forbidden", message: "The Want MCP took this theme down, so it can't be published again. You can still use it" };
  assert.equal(refusedShare(down), "taken_down");
  assert.equal(refusedShare({ status: 403, code: "forbidden", message: "Not yours" }), null);
  assert.equal(themeError(down, "publish"), "The Want MCP took this theme down, so it can't be shared again. You can still use it.");
});

test("words that look like a web address are refused in the server's own sentences, with the field as the page calls it", () => {
  const message = "display_name can't contain a link or a web address. If this isn't a web address, put a space after the dot.";
  assert.equal(say(400, "invalid", message, "public-profile"), "Display name can't contain a link or a web address. If this isn't a web address, put a space after the dot.");
});

test("two changes that crossed are said as that, whatever was being done", () => {
  for (const intent of ["rename", "publish", "undo"]) assert.equal(say(409, "conflict", "This theme was being changed at the same time. Try again", intent), "Something else changed this theme at the same moment. Look at it again, then try once more.");
});

test("a theme from before signing in that couldn't be kept: what and why, and no promise when nobody knows", () => {
  assert.equal(notKept({ status: 503, code: "unavailable", message: "x" }), "The theme you were using couldn't be kept. Sharing is paused for now.");
  assert.equal(notKept({ status: 404, code: "not_found", message: "x" }), "The theme you were using couldn't be kept. This theme isn't shared any more.");
  const full = { status: 429, code: "rate_limited", message: "You have 50 themes, which is as many as an account can keep (themes.max_per_account)" };
  assert.equal(isFull(full), true);
  assert.match(notKept(full), /couldn't be kept\. You have as many themes as an account can keep\. Delete one/);
  for (const err of [new Error("Network connection lost."), null]) assert.match(notKept(err), /may not be on/);
});
