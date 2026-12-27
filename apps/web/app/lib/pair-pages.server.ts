import { APP_IDS, isNamedApp, SHARE_APPS, type NamedApp } from "./sharing-apps.server.ts";
import type { PairBatch, PairCopy, PairExample, PairKey } from "./pair-content.ts";
import { connectionCard } from "./sharing.server.ts";
import set1 from "../../content/pairs/set-01.ts";
import set2 from "../../content/pairs/set-02.ts";
import set3 from "../../content/pairs/set-03.ts";
import set4 from "../../content/pairs/set-04.ts";
import set5 from "../../content/pairs/set-05.ts";
import set6 from "../../content/pairs/set-06.ts";
import set7 from "../../content/pairs/set-07.ts";
import set8 from "../../content/pairs/set-08.ts";
import set9 from "../../content/pairs/set-09.ts";
import set10 from "../../content/pairs/set-10.ts";
import set11 from "../../content/pairs/set-11.ts";
import set12 from "../../content/pairs/set-12.ts";
import set13 from "../../content/pairs/set-13.ts";
import set14 from "../../content/pairs/set-14.ts";
import set15 from "../../content/pairs/set-15.ts";
import set16 from "../../content/pairs/set-16.ts";
import set17 from "../../content/pairs/set-17.ts";
import set18 from "../../content/pairs/set-18.ts";

export const PAIR_DIRECTORY = "/share/pairs";
export const PAIR_BATCHES: PairBatch[] = [
  set1, set2, set3, set4, set5, set6, set7, set8, set9, set10, set11, set12, set13, set14, set15, set16, set17, set18,
];

const articles = Object.assign({}, ...PAIR_BATCHES) as PairBatch;
const keyFor = (a: NamedApp, b: NamedApp): PairKey => a <= b ? `${a}-and-${b}` : `${b}-and-${a}`;
const shortName = (a: NamedApp) => a === "github-copilot" ? "GitHub Copilot" : a === "jetbrains" ? "JetBrains AI" : SHARE_APPS[a].name;

function describe(a: NamedApp, b: NamedApp) {
  const key = keyFor(a, b);
  const content = articles[key];
  if (!content) throw new Error(`Missing pair guide ${key}`);
  const same = a === b;
  const slug = same ? `two-${a}-agents` : key;
  const left = SHARE_APPS[a].name;
  const right = SHARE_APPS[b].name;
  const name = same ? `Two ${left} sessions` : `${left} and ${right}`;
  const title = same ? `Share a list across two ${left} sessions` : `Share a list with ${name}`;
  const compact = same ? `Two ${shortName(a)} sessions` : `${shortName(a)} and ${shortName(b)}`;
  const searchTitle = title.length <= 48 ? title : same ? `Share a list in two ${shortName(a)} sessions` : `Share lists in ${compact}`;
  return { key, slug, path: `/share/${slug}`, a, b, same, name, title, searchTitle, example: content.friends.title };
}

export const PAIRS = [...APP_IDS].sort().flatMap((a) =>
  APP_IDS.filter((b) => a <= b).map((b) => describe(a, b)),
).sort((x, y) => x.name.localeCompare(y.name, "en"));

export type Pair = (typeof PAIRS)[number];
const byKey = new Map(PAIRS.map((p) => [p.key, p]));
const bySlug = new Map(PAIRS.map((p) => [p.slug, p]));

export function findPair(a: string | null | undefined, b: string | null | undefined) {
  return isNamedApp(a) && isNamedApp(b) ? byKey.get(keyFor(a, b)) : undefined;
}

/** The two app orders and same-app aliases resolve to one permanent article. */
export function pairFromSlug(slug?: string) {
  if (!slug) return;
  const primary = bySlug.get(slug);
  if (primary) return primary;
  const parts = slug.split("-and-");
  if (parts.length === 2) return findPair(parts[0], parts[1]);
}

export const contentFor = (pair: Pair): PairCopy => articles[pair.key]!;

export function pairingLinks(app?: NamedApp) {
  return PAIRS.filter((p) => !app || p.a === app || p.b === app).map((p) => ({
    name: app && !p.same ? SHARE_APPS[app === p.a ? p.b : p.a].name : p.name,
    path: pairPath(p, app === p.b), example: p.example, personal: contentFor(p).mine.title,
  })).sort((x, y) => x.name.localeCompare(y.name, "en"));
}

export function pairPath(pair: Pair, swapped = false, guest = false) {
  const q = new URLSearchParams();
  if (swapped && !pair.same) q.set("swap", "1");
  if (guest) q.set("view", "friend");
  return pair.path + (q.size ? "?" + q : "");
}

const after = {
  shopping: "Save the option, its source and the price if known. Don’t order anything.",
  research: "Add your answer to the question. Cite any sources you used. Leave the decision to me.",
  tasks: "Post your result as a task update. Leave the task open.",
};

function promptFor(example: PairExample, i: number, id: NamedApp) {
  const app = SHARE_APPS[id];
  const task = example.prompts[i];
  if (id === "wabi") return null;
  if (app.manual) {
    return i === 0 ? task : `The first request was “${example.prompts[0]}” Ask me for the relevant result if you need it. ${task}`;
  }
  const prior = i ? `Read the result on “${example.items[0]}” first. If it’s missing, ask me for it. ` : "";
  return `In ShareList, open “${example.title}” and find “${example.items[i]}”. ${prior}${task} ${after[example.format]} If you can’t access the list, show me the result here.`;
}

export function pairPage(pair: Pair, query: URLSearchParams, origin: string, mcp: string) {
  const { a, b, same } = pair;
  const swapped = !same && query.get("swap") === "1";
  const guest = query.get("view") === "friend";
  const first = swapped ? b : a;
  const second = swapped ? a : b;
  const apps = [connectionCard(first, mcp)!, connectionCard(second, mcp)!];
  const example = (e: PairExample) => ({ ...e, requests: [promptFor(e, 0, first), promptFor(e, 1, second)] });
  const { intro, mine, friends, faq } = contentFor(pair);
  const manual = [...new Set(apps.filter((app) => app.manual).map((app) => app.name))];
  const how = manual.length
    ? `For ${manual.join(" and ")}, use only public details and enter the result yourself.`
    : "If your app can sign in, select only this list. If it can’t, add the result yourself.";
  const next = apps[1].manual ? `Give ${apps[1].name} only the public facts it needs and add its answer by hand.`
    : apps[1].id === "wabi" ? "Open the saved result in Wabi or your browser to finish the second item."
    : `In ${apps[1].name}, use that result for the second item. If you can’t open the list there, copy over just the details you need.`;
  const left = SHARE_APPS[a].name;
  const right = SHARE_APPS[b].name;
  const questions = [
    { q: faq[0], a: faq[1] },
    {
      q: same ? `Can a friend and I use ${left} on the same list?` : `How can two friends share a list between ${left} and ${right}?`,
      a: `Only the owner starts “${friends.title}”. Invite the other person in Settings under Sharing. Once they accept with their own account, both of you can use the list. ${how}`,
    },
    {
      q: same ? `How do I continue in a second ${left} session?` : `Can I use both ${left} and ${right} on my own?`,
      a: `Use one ShareList account for “${mine.title}”. Save the first result on “${mine.items[0]}” before switching. ${next}`,
    },
  ];
  return {
    kind: "pair" as const, pair, origin, mcp, apps, guest, swapped, intro, questions,
    mine: example(mine), friends: example(friends),
    ownerPath: pairPath(pair, swapped),
    friendPath: pairPath(pair, swapped, true) + "#friends",
    reversePath: pairPath(pair, !swapped, guest),
    plannerPath: `/share?mode=friends&you=${first}&with=${second}#picker`,
  };
}

export type PairPageData = ReturnType<typeof pairPage>;
