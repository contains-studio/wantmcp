import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

/**
 * A page with a form must never say no-referrer (as a header or in its meta tag): the browser then sends a post made
 * before the page is live with `Origin: null`, and React Router refuses it with a 400. Pages that keep a token in their
 * address use same-origin instead (lib/token-page.tsx). Images may still say no-referrer for themselves.
 */
test("no route with a form uses the no-referrer policy", () => {
  const dir = new URL("../routes/", import.meta.url);
  const offenders = readdirSync(dir)
    .filter((f) => f.endsWith(".tsx"))
    .filter((f) => {
      const src = readFileSync(new URL(f, dir), "utf8");
      const hasForm = /<(Form|form|\w+\.Form)\b/.test(src);
      const policy = /"Referrer-Policy":\s*"no-referrer"|name:\s*"referrer",\s*content:\s*"no-referrer"/.test(src);
      return hasForm && policy;
    });
  assert.deepEqual(offenders, []);
});
