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
  return { key, slug, path: `/share/${slug}`, a, b, same, name, title, searchTitle, lead: content.lead, example: content.friends.title };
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
  shopping: "Add what you found to the item. Include the price and link if you have them. Don’t buy anything.",
  research: "Save your answer under the question. Include any sources you used. Let me decide.",
  tasks: "Add a note to the task with what you found. Leave it open.",
};

function promptFor(example: PairExample, i: number, id: NamedApp) {
  const app = SHARE_APPS[id];
  const task = example.prompts[i];
  if (id === "wabi") return null;
  if (app.manual) {
    return i === 0 ? task : `Here’s what I asked first. “${example.prompts[0]}” Ask me for the answer if you need it. Now help me with the next part. ${task}`;
  }
  const prior = i ? `First, read the details and answer under “${example.items[0]}”. Ask me if anything is missing. ` : "";
  return `In ShareList, open “${example.title}” and find “${example.items[i]}”. ${prior}${task} ${after[example.format]} If you can’t open the list, reply here.`;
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
    ? `With ${manual.join(" and ")}, share only public details and paste the answer into the list yourself.`
    : "When you connect your apps, give them access to just this list.";
  const next = apps[1].manual ? `Give ${apps[1].name} just the public details it needs. Paste its answer back into the list.`
    : apps[1].id === "wabi" ? "Open the list in Wabi or your browser and use that answer for the next step."
    : `Ask ${apps[1].name} to read it before starting the next step. If the app can’t open the list, paste in just what it needs.`;
  const left = SHARE_APPS[a].name;
  const right = SHARE_APPS[b].name;
  const questions = [
    { q: faq[0], a: faq[1] },
    {
      q: same ? `Can a friend and I use ${left} on the same list?` : `How can two friends share a list between ${left} and ${right}?`,
      a: `One of you starts the list. In the list’s Settings, open Sharing and invite your friend by email. Once they accept, you can both add to the list. ${how}`,
    },
    {
      q: same ? `How do I continue in a second ${left} session?` : `Can I use both ${left} and ${right} on my own?`,
      a: `Use the same ShareList account for both steps. Save the first answer under “${mine.items[0]}”. ${next}`,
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
