import assert from "node:assert/strict";
import { test } from "node:test";
import { isPaused, themeError } from "./theme-errors.ts";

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

test("only the server's own pause counts as paused", () => {
  assert.equal(isPaused({ status: 503, code: "unavailable" }), true);
  for (const e of [{ status: 503, code: "network" }, { status: 500, code: "internal" }, { status: 503, code: "email_unavailable" }]) assert.equal(isPaused(e), false);
});
