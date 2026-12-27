import { installLink, type Connection } from "./connections.ts";
import { APP_IDS, connectionFor, isNamedApp, setupPath, SHARE_APPS, type Choice, type NamedApp } from "./sharing-apps.server.ts";
import { EXAMPLES, EXAMPLE_IDS, type ExampleId } from "./sharing-examples.server.ts";
import { GUIDES } from "./sharing-guides.server.ts";

export interface Plan {
  mode: "friends" | "mine";
  you: Choice;
  with: Choice;
  third: Choice | "skip";
  list: ExampleId;
}

const choice = (s: string | null, fallback: Choice) => s === "none" || s === "other" || isNamedApp(s) ? s : fallback;

/** Only public app and example identifiers survive. Never echo an arbitrary list URL, email, token, or referral. */
export function readPlan(query: URLSearchParams, app?: NamedApp): Plan {
  const guide = app && GUIDES[app];
  const requested = query.get("list");
  const list = requested && Object.hasOwn(EXAMPLES, requested) ? requested as ExampleId : guide?.example ?? "brunch";
  const [first, second] = EXAMPLES[list].apps;
  const third = query.get("third");
  return {
    mode: query.get("mode") === "mine" ? "mine" : "friends",
    you: app ?? choice(query.get("you"), first),
    with: choice(query.get("with"), guide?.partner ?? second),
    third: third === "other" || third === "none" || isNamedApp(third) ? third : "skip",
    list,
  };
}

export function planPath(plan: Plan, section = "plan", forFriend = false) {
  const q = new URLSearchParams({ mode: plan.mode, you: plan.you, with: plan.with, list: plan.list });
  if (plan.third !== "skip") q.set("third", plan.third);
  if (forFriend && plan.mode === "friends") q.set("view", "friend");
  return `/share?${q}#${section}`;
}

export function examplePlan(id: ExampleId): Plan {
  const { apps: [you, partner, third], mine } = EXAMPLES[id];
  return { mode: mine ? "mine" : "friends", you, with: partner, third: third ?? "skip", list: id };
}

export function planForExample(slug: string) {
  const id = EXAMPLE_IDS.find((i) => EXAMPLES[i].slug === slug);
  if (!id) return null;
  const plan = examplePlan(id);
  const apps = [...new Set(EXAMPLES[id].apps)].filter(isNamedApp);
  return {
    href: planPath(plan),
    apps: apps.map((id) => ({ id, name: SHARE_APPS[id].name, link: SHARE_APPS[id].links[0] })),
  };
}

function status(app: Connection) {
  if (app.manual) return "Manual entry";
  if (app.status === "confirmed") return "Checked by ShareList";
  if (app.status === "partial") return "Sign-in and posting untested";
  if (app.status === "generic") return "Check your app";
  return "Untested with ShareList";
}

export const DIRECTORY = APP_IDS.map((id) => {
  const connection = SHARE_APPS[id];
  return { id, name: connection.name, status: status(connection), link: connection.links[0], href: `/share/${id}` };
});

export function connectionCard(id: Choice, mcp: string) {
  if (id === "none") return null;
  const app = connectionFor(id)!;
  return {
    ...app,
    id,
    label: status(app),
    install: installLink(id, mcp),
    steps: setupPath(id),
    guide: isNamedApp(id) ? `/share/${id}` : null,
  };
}

const FRIENDS = ["List owner", "Friend", "Second friend"];
const MINE = ["First step", "Second step", "Third step"];
const write = {
  tasks: "Add the result as an update on the matching task. Leave completion to us.",
  research: "Post your answer and source on the matching question. Leave the decision to us.",
  shopping: "Add the product, price and source to the matching item. Don’t order anything.",
};

export function buildRoles(plan: Plan, title: string, format: keyof typeof write, mcp: string) {
  const ids: Choice[] = [plan.you, plan.with];
  if (plan.third !== "skip") ids.push(plan.third);
  return ids.map((id, index) => {
    const app = connectionCard(id, mcp);
    const job = EXAMPLES[plan.list].jobs[index];
    const manual = !app || app.manual || id === "wabi";
    const attribution = plan.list === "seats" ? " Ask my name and include it in the answer title." : "";
    const prompt = manual ? null :
      `Read “${title}” in ShareList. Ask me for missing details. ${job}${attribution} ${write[format]} If you can’t post, show me the result here.`;
    const action = !app ? "Use ShareList in your browser" :
      id === "wabi" ? "Check in Wabi or your browser" :
      app.manual ? "Ask about public details only" : "Try this after connecting";
    return {
      role: (plan.mode === "mine" ? MINE : FRIENDS)[index],
      id, app, action, prompt, job, sameApp: !!app && !app.manual && ids.indexOf(id) < index,
    };
  });
}

/** A question specific to the selected people and tools, including the directions that need a human handoff. */
export function handoffQuestion(plan: Plan, title: string) {
  const friends = plan.mode === "friends";
  const apps = [connectionFor(plan.you), connectionFor(plan.with)];
  if (plan.third !== "skip") apps.push(connectionFor(plan.third));
  const names = [...new Set(apps.map((a) => a?.name).filter((s): s is string => Boolean(s)))];
  const label = new Intl.ListFormat("en").format(names);
  if (!names.length) return {
    q: friends ? "Can we share the list entirely in the browser?" : "Can I use the sample without connecting an app?",
    a: friends ? "Yes. Only the owner needs to create a copy. Once each friend accepts the invitation, everyone can add items and update the same list from a phone or computer." :
      "Yes. Start a private copy and work through the steps yourself. An assistant is optional.",
  };
  const manual = [...new Set(apps.flatMap((app) => app?.manual ? [app.name] : []))];
  const method = manual.length ? `For ${new Intl.ListFormat("en").format(manual)}, enter the result by hand. ` : "";
  const q = names.length > 1
    ? `How ${friends ? "do friends" : "do I"} share a list between ${label}?`
    : apps.includes(null)
      ? `How can ${friends ? "we" : "I"} use ${label} alongside a browser?`
      : friends ? `Can friends use ${label} on the same list?` : `Can I pick up a list in another ${label} session?`;
  const accounts = friends ? "Invite each person to one list. Each member uses their own ShareList account." : "Use one ShareList account for each step.";
  return { q, a: `${accounts} ${method}Save the first result on “${title}” before starting the next check. If an app can’t read the list, give it just the public details it needs.` };
}
