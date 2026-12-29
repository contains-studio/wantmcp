/**
 * Error telemetry without personal data. Every line is built here, from an allowlist of fields,
 * each checked against a strict pattern: no emails, tokens, list or item ids, query strings or
 * free text ever reach a log. See telemetry.test.ts.
 */

/** Route patterns, covering every route in app/routes.ts plus Worker endpoints. A path is only ever logged as one of these. */
const ROUTES: Array<[RegExp, string]> = [
  [/^\/$/, "/"],
  [/^\/about$/, "/about"],
  [/^\/l\/[^/]+$/, "/l/:id"],
  [/^\/l\/[^/]+\/comments$/, "/l/:id/comments"],
  [/^\/l\/[^/]+\/files\/[^/]+$/, "/l/:id/files/:fileId"],
  [/^\/l\/[^/]+\/entries\/[^/]+\/files$/, "/l/:id/entries/:entryId/files"],
  [/^\/login$/, "/login"],
  [/^\/logout$/, "/logout"],
  [/^\/oauth\/(continue|accept)$/, "/oauth/$1"],
  [/^\/app$/, "/app"],
  [/^\/app\/(new|account|activity|agents|preferences|skills|traffic|routines)$/, "/app/$1"],
  [/^\/app\/places\/search$/, "/app/places/search"],
  [/^\/app\/import\/notion$/, "/app/import/notion"],
  [/^\/app\/integrations\/notion\/callback$/, "/app/integrations/notion/callback"],
  [/^\/app\/needs-you$/, "/app/needs-you"],
  [/^\/app\/needs-you\/count$/, "/app/needs-you/count"],
  [/^\/app\/needs-you\/card\/[^/]+$/, "/app/needs-you/card/:id"],
  [/^\/app\/routines\/[^/]+\/runs$/, "/app/routines/:id/runs"],
  [/^\/app\/routines\/[^/]+\/runs\/[^/]+$/, "/app/routines/:id/runs/:runId"],
  [/^\/app\/routines\/[^/]+\/state$/, "/app/routines/:id/state"],
  [/^\/app\/notices\/[^/]+\/open$/, "/app/notices/:id/open"],
  [/^\/app\/lists\/[^/]+\/settings$/, "/app/lists/:id/settings"],
  [/^\/__test\/reset$/, "/__test/reset"],
  [/^\/routine-asks\/[^/]+$/, "/routine-asks/:token"],
  [/^\/routine-email-stops\/[^/]+$/, "/routine-email-stops/:token"],
  [/^\/recipient-asks\/[^/]+$/, "/recipient-asks/:token"],
  [/^\/recipient-stops\/[^/]+$/, "/recipient-stops/:token"],
  [/^\/invite\/[^/]+$/, "/invite/:token"],
  [/^\/claim$/, "/claim"],
  [/^\/claim\/[^/]+$/, "/claim/:token"],
  [/^\/unsubscribe\/[^/]+$/, "/unsubscribe/:token"],
  [/^\/share$/, "/share"],
  [/^\/share\/pairs$/, "/share/pairs"],
  [/^\/share\/[^/]+$/, "/share/:app"],
  [/^\/connect$/, "/connect"],
  [/^\/connect\/key$/, "/connect/key"],
  [/^\/developers$/, "/developers"],
  [/^\/developers\.md$/, "/developers.md"],
  [/^\/themes\.json$/, "/themes.json"],
  [/^\/themes$/, "/themes"],
  [/^\/themes\/compare(?:\/.*)?$/, "/themes/compare/*"],
  [/^\/themes\/[^/]+\.json$/, "/themes/:slug.json"],
  [/^\/themes\/[^/]+$/, "/themes/:slug"],
  [/^\/templates$/, "/templates"],
  [/^\/templates\/[^/]+$/, "/templates/:slug"],
  [/^\/explorations$/, "/explorations"],
  [/^\/explorations\/redesigning-the-looks$/, "/explorations/redesigning-the-looks"],
  [/^\/explorations\/redesigning-the-looks\/frame\/[^/]+\/[^/]+$/, "/explorations/redesigning-the-looks/frame/:version/:slug"],
  [/^\/for$/, "/for"],
  [/^\/start$/, "/start"],
  [/^\/for\/task-list-for-multiple-coding-agents$/, "/for/task-list-for-multiple-coding-agents"],
  [/^\/for\/[^/]+$/, "/for/:slug"],
  [/^\/compare$/, "/compare"],
  [/^\/compare\/[^/]+$/, "/compare/:slug"],
  [/^\/feedback$/, "/feedback"],
  [/^\/feedback\/[^/]+$/, "/feedback/:id"],
  [/^\/(account|settings|agents)$/, "/$1"],
  [/^\/(privacy|terms|report|icon|theme|live|waiting|sitemap\.xml|robots\.txt|llms\.txt|agents\.txt|skill\.md|skill\.json|skill\.zip)$/, "/$1"],
  [/^\/skills\/sharelist\.zip$/, "/skills/sharelist.zip"],
  [/^\/reference\/[^/]+$/, "/reference/:file"],
  [/^\/og\/l\/[^/]+$/, "/og/l/:id"],
  [/^\/og\/share\.png$/, "/og/share.png"],
  [/^\/og\/share\/[^/]+$/, "/og/share/:app"],
  [/^\/og\/home\.png$/, "/og/home.png"],
  [/^\/og\/for\/[^/]+$/, "/og/for/:slug"],
  [/^\/og\/explorations\/[^/]+$/, "/og/explorations/:slug"],
  [/^\/telemetry\/error$/, "/telemetry/error"],
  [/^\/\.well-known\/(security\.txt|ai-catalog\.json)$/, "/.well-known/$1"],
];

/** The route pattern for a request path (query string ignored, single-fetch `.data` suffix removed). */
export function routePattern(pathname: string): string {
  const p = (pathname.split("?")[0] || "/").replace(/\.data$/, "").replace(/\/+$/, "") || "/";
  const clean = p === "/_root" ? "/" : p;
  for (const [re, pattern] of ROUTES) {
    if (re.test(clean)) return clean.replace(re, pattern);
  }
  return "(other)";
}

/** Allowed static `/v1/*` API resource and action path segments; every other segment is redacted to `:id`. */
const API_SEGMENTS = new Set([
  "v1",
  "me",
  "lists",
  "items",
  "entries",
  "questions",
  "comments",
  "agents",
  "members",
  "invites",
  "claims",
  "unclaimed",
  "handover",
  "unsubscribe",
  "skills",
  "auth",
  "feed",
  "reports",
  "prices",
  "events",
  "status",
  "purchase",
  "promote",
  "reject",
  "summary",
  "suggestions",
  "updates",
  "context",
  "whoami",
  "answer",
  "accept",
  "code",
  "verify",
  "logout",
  "access",
  "activity",
  "agent-keys",
  "agent-runs",
  "archive-done",
  "attachments",
  "blueprints",
  "check",
  "count",
  "email-prefs",
  "endpoints",
  "exa",
  "exchange",
  "export",
  "feedback",
  "fields",
  "follow",
  "handoff",
  "health",
  "import",
  "integrations",
  "internal",
  "keys",
  "leave",
  "needs-you",
  "notices",
  "notion",
  "oauth",
  "pending",
  "preview",
  "reaction",
  "reactions",
  "recipient-asks",
  "recipient-stops",
  "recipients",
  "redeem",
  "reorder",
  "restore",
  "resume",
  "rotate-secret",
  "routine-agents",
  "routine-asks",
  "routine-changes",
  "routine-email-stops",
  "routine-occasions",
  "routines",
  "run",
  "runs",
  "seen",
  "service-keys",
  "sitemap",
  "sources",
  "spam",
  "start",
  "state",
  "template",
  "templates",
  "test",
  "token",
  "traffic",
  "undo",
  "views",
  "visit",
]);

/** An API path with every id-like segment replaced: /lists/lst_x/items -> /lists/:id/items. */
export function apiPathPattern(path: string): string {
  return (path.split("?")[0] || "/")
    .split("/")
    .map((seg, i) => (i === 0 || seg === "" ? seg : API_SEGMENTS.has(seg) ? seg : ":id"))
    .join("/");
}

const REF = /^[a-z0-9]{6,16}$/;
const UPSTREAM = /^[A-Za-z0-9_-]{1,64}$/;
const BUILD = /^[A-Za-z0-9._-]{1,40}$/;
const NAME = /^[A-Za-z][A-Za-z0-9_]{0,59}$/;
const CODE = /^[a-z_]{1,40}$/;

export interface ErrorFields {
  kind: "server_error" | "client_error" | "upstream_error";
  ref: string;
  route: string;
  status: number;
  build: string;
  upstream_request_id?: string | null;
  /** Error class name (client), e.g. TypeError. */
  name?: string | null;
  /** Upstream error code, e.g. internal. */
  code?: string | null;
}

/** The one JSON line logged per error. Anything that doesn't match its pattern is dropped. */
export function errorLine(f: ErrorFields): string {
  const out: Record<string, string | number> = { event: f.kind };
  if (REF.test(f.ref)) out.ref = f.ref;
  // Accept only known patterns (a raw path never passes: it is re-mapped, which turns ids into :id).
  out.route = f.route.startsWith("/") || f.route === "(other)" ? (f.kind === "upstream_error" ? apiPathPattern(f.route) : routePattern(f.route)) : "(other)";
  if (Number.isInteger(f.status) && f.status >= 100 && f.status <= 599) out.status = f.status;
  if (BUILD.test(f.build)) out.build = f.build;
  if (f.upstream_request_id && UPSTREAM.test(f.upstream_request_id)) out.upstream_request_id = f.upstream_request_id;
  if (f.name && NAME.test(f.name)) out.name = f.name;
  if (f.code && CODE.test(f.code)) out.code = f.code;
  return JSON.stringify(out);
}

/** A short reference a person can read out or screenshot: 8 lowercase letters and digits. */
export function newRef(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => alphabet[b % alphabet.length]).join("");
}
