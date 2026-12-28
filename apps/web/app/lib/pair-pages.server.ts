import { appId, appSlug, pairPath, type PairMode } from "./share-paths.ts";
import { APP_IDS, isNamedApp, SHARE_APPS, type NamedApp } from "./sharing-apps.server.ts";
import { friendSteps, listCheck, pairApp, type PairApp } from "./pair-steps.server.ts";

export const PAIR_DIRECTORY = "/share/pairs";
const keyFor = (a: NamedApp, b: NamedApp) => a <= b ? a + "-and-" + b : b + "-and-" + a;
const shortName = (a: NamedApp) => a === "github-copilot" ? "GitHub Copilot" : a === "jetbrains" ? "JetBrains AI" : SHARE_APPS[a].name;

function describe(a: NamedApp, b: NamedApp) {
  const same = a === b;
  const slug = same ? "two-" + appSlug(a) + "-agents" : appSlug(a) + "-and-" + appSlug(b);
  const left = SHARE_APPS[a].name;
  const right = SHARE_APPS[b].name;
  const name = same ? `Two ${left} sessions` : `${left} and ${right}`;
  const apps = (same ? [a] : [a, b]).map((id) => SHARE_APPS[id]);
  const manual = apps.filter((app) => app.manual).map((app) => app.name);
  const tested = apps.every((app) => app.status === "confirmed");
  const title = same ? `Use one list in two ${left} sessions` :
    manual.length ? `Use ${name} with one list` : `Connect ${name}`;
  const compact = same ? `Two ${shortName(a)} sessions` : `${shortName(a)} and ${shortName(b)}`;
  const searchTitle = title.length <= 48 ? title : manual.length ? compact + " · One list" : "Connect " + compact;
  const summary = manual.length === apps.length ? "Copy answers into the list yourself" :
    manual.length ? "Copy answers from " + manual[0] :
    tested ? "Tested with ShareList" : "Check access after setup";
  const intro = manual.length ? `Use ${same ? "two " + left + " sessions" : name} with one list. See what to copy by hand and how to share your list with a friend.` :
    same ? `Open the same list in two ${left} sessions. Set up ${left} once for yourself or invite a friend to use their own account.` :
    tested ? `Give ${name} access to the same list. Set up both apps yourself or invite a friend to connect theirs.` :
    `Follow the setup steps for ${name}. Check whether both apps can open the same list on your own or with a friend.`;
  return { slug, path: "/share/" + slug, a, b, same, name, title, searchTitle, intro, summary, tested, manual };
}

// Sort on stable IDs so renaming an app never changes which person goes first.
export const PAIRS = APP_IDS.flatMap((a) =>
  APP_IDS.filter((b) => a <= b).map((b) => describe(a, b)),
).sort((x, y) => x.name.localeCompare(y.name, "en"));

export type Pair = (typeof PAIRS)[number];
const byKey = new Map(PAIRS.map((p) => [keyFor(p.a, p.b), p]));

export function findPair(a: string | null | undefined, b: string | null | undefined) {
  return isNamedApp(a) && isNamedApp(b) ? byKey.get(keyFor(a, b)) : undefined;
}

/** Resolve both app orders and old names. A same-app pair has only one order. */
export function pairFromSlug(slug?: string) {
  if (!slug) return;
  const same = /^two-([a-z-]+)-agents$/.exec(slug);
  if (same) return findPair(appId(same[1]), appId(same[1]));
  const parts = slug.split("-and-");
  if (parts.length === 2) return findPair(appId(parts[0]), appId(parts[1]));
}

export function pairOptions(pair: Pair, slug: string, query: URLSearchParams) {
  const mode: PairMode = query.get("view") === "friend" ? "guest" : query.get("mode") === "friends" ? "friends" : "mine";
  const reversed = appId(slug.split("-and-")[0]) === pair.b;
  const swapped = !pair.same && reversed !== (query.get("swap") === "1");
  const cli = (pair.a === "codex" || pair.b === "codex") && query.get("codex") === "terminal";
  return { mode, swapped, cli };
}

export function pairingLinks(app?: NamedApp) {
  return PAIRS.filter((p) => !app || p.a === app || p.b === app).map((p) => ({
    name: app && !p.same ? SHARE_APPS[app === p.a ? p.b : p.a].name : p.name,
    path: pairPath(p, app === p.b), summary: p.summary,
  })).sort((x, y) => x.name.localeCompare(y.name, "en"));
}

function lead(pair: Pair, mode: PairMode, first: PairApp, second: PairApp) {
  if (mode === "guest") {
    if (second.manual) return `Accept your friend’s invitation, then copy answers from ${second.name} into the list yourself.`;
    return `Your friend uses ${first.name}. Here’s how to open the shared list with ${second.name}.`;
  }
  if (mode === "friends") return "You and your friend can work on the same list using your own accounts.";
  if (pair.manual.length) {
    if (pair.same) return `Keep the list open in your browser. Copy in the answers you want to keep from either ${first.name} session.`;
    if (pair.manual.length === 2) return "Keep ShareList open in your browser. Copy the answers you want to keep from each app into the list.";
    const [byHand, other] = first.manual ? [first, second] : [second, first];
    return `Set up ${other.name} for your list. Copy answers from ${byHand.name} into ShareList yourself.`;
  }
  if (pair.same) return `Set up ShareList in ${first.name}, then open the same list in another session.`;
  if (!pair.tested) return `Try these steps to see if ${first.name} and ${second.name} can open the same list in ShareList.`;
  if (first.id === "wabi" || second.id === "wabi") return `Use ShareList to keep one list up to date in ${first.name} and ${second.name}.`;
  return `Use ShareList to add a task in ${first.name} and pick it up in ${second.name}.`;
}

type Question = { q: string; a: string; link?: [string, string]; setup?: boolean };
function questionsFor(pair: Pair): Question[] {
  const { a, b, same, name, manual } = pair;
  const build = a === "cursor" || b === "cursor";
  const codexBuild = build && (a === "codex" || b === "codex");
  const questions: Question[] = [{
    q: "Why can’t I see my list?",
    a: "Check that you’re signed in to the right ShareList account. If a friend invited you, accept the invite with the email address they used." +
      (manual.length === (same ? 1 : 2) ? " Open the list in your browser to add an answer." :
        " In your list’s Settings, open Agents. If an app you connected is missing, reconnect it and select this list."),
    setup: true,
  }];
  if (codexBuild) questions.push({
    q: "Does this share my Codex chat too?",
    a: "No. Sharing a list keeps your chats and code separate. To continue a recent Codex session, open the project in the Grok Build terminal and type /resume-codex.",
    link: ["Grok Build commands", "https://docs.grok.com/build/modes-and-commands"],
  });
  else if (manual.length) questions.push({
    q: same ? `Can ${SHARE_APPS[a].name} read a private list?` : `Can ${name} both update my list directly?`,
    a: `We couldn’t verify a direct connection for ${manual.join(" or ")}. Ask about public information, check the answer and paste it into ShareList. Keep passwords and private links out of your question.`,
  });
  else if (same) questions.push({
    q: `Do I need to set up ${SHARE_APPS[a].name} twice?`,
    a: "If the second session can already open your list, you’re all set. If it can’t, connect it with the same ShareList account and choose the same list. A friend should use their own account.",
  });
  else questions.push({
    q: `Can ${name} see each other’s chats?`,
    a: "No. The apps work from what you save on the list. If you want to pick up where you left off, add a note to the item before switching apps.",
  });
  if (build) questions.push({
    q: "Is Grok Build the new name for Cursor?",
    a: "Yes. Grok Build still uses install links that start with cursor://. You can check the server address before you approve the connection.",
    link: ["Read the name change announcement", "https://forum.cursor.com/t/cursor-is-now-grok-build/179623"],
  });
  else questions.push({
    q: "Does sending the setup steps give my friend access?",
    a: "No. The steps only explain how to get set up. Open Settings on the list, choose Sharing and invite your friend by email. They’ll get access when they accept.",
  });
  return questions;
}

function verification(apps: PairApp[], mode: PairMode) {
  const guest = mode === "guest";
  const team = mode === "friends";
  const manual = apps.filter((app) => app.manual);
  const ask = apps.filter((app) => !app.manual && app.id !== "wabi");
  const wabi = apps.some((app) => app.id === "wabi");
  const both = apps.length === 2;
  const text = !ask.length ? (wabi ? "Open the list in Wabi." : "Open the list in ShareList and find the item you worked on.") :
    ask.length === 1 && both ? "Ask " + ask[0].name + " this question." :
    guest ? "Ask " + ask[0].name + " this question." :
    team ? "You and your friend can each ask your own app." :
    both ? "Ask both apps the same question." : "Ask this question in both sessions.";
  const result = manual.length ? (ask.length || wabi ? `Look for the list by name. Open it to check that the answer from ${manual[0].name} is there.` :
    guest || team ? "Check that you and your friend can both see the answer you saved." : both ? "Check that you saved both answers under the right item." : "You can keep adding answers from either session here.") :
    wabi && ask.length ? "Open the list in Wabi and check that the name matches the answer." :
    wabi ? "Check that the items match the ones you see in ShareList." :
    guest ? "Your friend’s list should appear in the answer." : "Your list should show up in both answers.";
  return { text, result, question: ask.length ? listCheck : null, app: ask.length === 1 ? ask[0].id : undefined };
}

export function pairPage(pair: Pair, query: URLSearchParams, origin: string, mcp: string) {
  const { mode, swapped, cli } = pairOptions(pair, pair.slug, query);
  const guest = mode === "guest";
  const first = pairApp(swapped ? pair.b : pair.a, mcp, cli);
  const second = pair.same ? first : pairApp(swapped ? pair.a : pair.b, mcp, cli);
  if (mode === "mine" && second.id === "cursor" && !pair.same && !first.manual) {
    second.instructions[second.instructions.length - 1] = { text: `Approve the connection and sign in to ShareList. Pick the same list you chose in ${first.name}.` };
  }
  const friendPath = pairPath(pair, swapped, "guest", cli);
  const visible = guest ? [second] : pair.same ? [first] : [first, second];
  return {
    kind: "pair" as const, pair, origin, apps: [first, second], mode, swapped, guest, cli,
    lead: lead(pair, mode, first, second), questions: questionsFor(pair),
    check: verification(visible, mode), showFallback: visible.some((app) => app.caveat),
    friendPath, invite: mode === "friends" ? friendSteps(second, origin + friendPath) : null,
  };
}

export type PairPageData = ReturnType<typeof pairPage>;
