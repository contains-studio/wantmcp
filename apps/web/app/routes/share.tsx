import { guideEvent, measureGuideAction } from "~/lib/guide-analytics";
import { Form, Link, redirect, useLocation, useNavigation } from "react-router";
import type { Route } from "./+types/share";
import { AppName, Setup } from "~/components/ShareSetup";
import { PairGuide, pairMeta } from "~/components/PairGuide";
import { findPair, pairFromSlug, pairPage, pairingLinks, pairOptions } from "~/lib/pair-pages.server";
import { appGuide, appId, appSlug, pairPath } from "~/lib/share-paths";
import { startPairList } from "~/lib/start-pair.server";
import { CopyButton } from "~/components/CopyButton";
import { guideFaq } from "~/components/Guide";
import { formatSticker, Sticker, StickerHeading } from "~/components/Sticker";
import { mcpUrl, siteOrigin } from "~/lib/config.server";
import { useHydrated } from "~/lib/hooks";
import { personaBySlug } from "~/lib/personas.server";
import { RefField } from "~/lib/ref";
import { isNamedApp } from "~/lib/sharing-apps.server";
import { EXAMPLES, EXAMPLE_IDS } from "~/lib/sharing-examples.server";
import { GUIDES, HUB } from "~/lib/sharing-guides.server";
import { buildRoles, connectionCard, DIRECTORY, examplePlan, handoffQuestion, planPath, readPlan } from "~/lib/sharing.server";

function withTags(path: string, query: URLSearchParams) {
  const tags = new URLSearchParams();
  const ref = query.get("ref");
  const source = query.get("utm_source");
  if (ref && /^[a-z0-9_-]{1,32}$/.test(ref)) tags.set("ref", ref);
  if (source && /^[a-z0-9.-]{1,64}$/i.test(source)) tags.set("utm_source", source);
  return tags.size ? path + (path.includes("?") ? "&" : "?") + tags : path;
}

export function loader({ request, params }: Route.LoaderArgs) {
  const app = appId(params.app ?? null) ?? undefined;
  const origin = siteOrigin(request);
  const mcp = mcpUrl();
  const query = new URL(request.url).searchParams;
  if (app !== undefined && !isNamedApp(app)) {
    const pair = pairFromSlug(app);
    if (!pair) throw new Response("Not found", { status: 404 });
    if (app !== pair.slug) {
      const { swapped, mode, cli } = pairOptions(pair, app, query);
      throw redirect(withTags(pairPath(pair, swapped, mode, cli), query), 301);
    }
    return pairPage(pair, query, origin, mcp);
  }
  if (app && params.app !== appSlug(app)) {
    const safe = new URLSearchParams();
    const plan = readPlan(query, app);
    if (query.has("mode")) safe.set("mode", plan.mode);
    if (query.has("with")) safe.set("with", appSlug(plan.with));
    if (plan.third !== "skip") safe.set("third", appSlug(plan.third));
    if (query.has("list") && query.get("list") === plan.list) safe.set("list", plan.list);
    if (query.get("view") === "friend") safe.set("view", "friend");
    throw redirect(withTags(appGuide(app) + (safe.size ? "?" + safe : ""), query), 301);
  }
  const page = app ? GUIDES[app] : HUB;
  const plan = readPlan(query, app);
  const joining = plan.mode === "friends" && query.get("view") === "friend";
  const examples = EXAMPLE_IDS.map((id) => {
    const persona = personaBySlug(EXAMPLES[id].slug)!;
    const format = persona.opens ?? "shopping";
    return { id, format, title: persona.lists[format].title, path: `/for/${persona.slug}`, label: persona.label };
  });
  const sample = examples.find((s) => s.id === plan.list)!;
  const roles = buildRoles(plan, sample.title, sample.format, mcp);
  const selected = plan.third === "skip" ? findPair(plan.you, plan.with) : undefined;
  const presets = [
    { label: "Same app", to: planPath(examplePlan("seats")) },
    { label: "One friend without AI", to: planPath(examplePlan("sale")) },
    { label: "Group trip", to: planPath(examplePlan("trip")) },
    { label: "My three agents", to: planPath(examplePlan("movie")) },
  ];
  return {
    kind: "planner" as const, origin, mcp, directory: DIRECTORY, examples, sample, roles, plan, presets,
    pairLinks: app ? pairingLinks(app) : [],
    selectedPair: selected && { name: selected.name, to: pairPath(selected, selected.a !== plan.you, joining ? "guest" : plan.mode) },
    path: app ? appGuide(app) : "/share",
    primary: app ? connectionCard(app, mcp) : null,
    title: page.title, answer: page.answer,
    questions: [handoffQuestion(plan, sample.title), ...page.questions.map(([q, a]) => ({ q, a }))],
    finish: EXAMPLES[plan.list].finish,
    joining,
    ownerPath: planPath(plan),
    pickerPath: planPath(plan, "picker", joining),
    permalink: origin + planPath(plan, "plan", true),
  };
}

export function clientAction({ serverAction }: Route.ClientActionArgs) {
  return measureGuideAction(serverAction);
}

export function action({ request, params }: Route.ActionArgs) {
  return startPairList(request, params.app);
}

export function headers({ actionHeaders }: Route.HeadersArgs) {
  return { "Cache-Control": actionHeaders.get("Cache-Control") ?? "public, max-age=300, s-maxage=3600" };
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [{ title: "Not found · ShareList" }, { name: "robots", content: "noindex" }];
  if (loaderData.kind === "pair") return pairMeta(loaderData);
  const { title, answer, questions, path, origin, directory, primary } = loaderData;
  const url = origin + path;
  const image = `${origin}/og${path}.png?v=1`;
  const alt = `${title}. ${primary?.label ?? "Friends and AI agents"}.`;
  return [
    { title: `${title} · ShareList` },
    { name: "description", content: answer },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:title", content: title },
    { property: "og:description", content: answer },
    { property: "og:url", content: url },
    { property: "og:site_name", content: "ShareList" },
    { property: "og:image", content: image },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: alt },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:image", content: image },
    { name: "twitter:image:alt", content: alt },
    { "script:ld+json": guideFaq(questions)! },
    { "script:ld+json": primary ? {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Sharing guides", item: origin + "/share" },
        { "@type": "ListItem", position: 2, name: title, item: url },
      ],
    } : {
      "@context": "https://schema.org", "@type": "CollectionPage", name: title, url,
      mainEntity: {
        "@type": "ItemList", numberOfItems: directory.length,
        itemListElement: directory.map(({ name, href }, i) => ({ "@type": "ListItem", position: i + 1, name, url: origin + href })),
      },
    } },
  ];
}

type Data = Extract<Route.ComponentProps["loaderData"], { kind: "planner" }>;

function Picker({ data }: { data: Data }) {
  const { plan, examples, directory } = data;
  const apps = [...directory].sort((a, b) => a.name.localeCompare(b.name, "en"));
  return (
    <form id="picker" action="/share#plan" method="get" className="share-picker card grid min-w-0 scroll-mt-24 gap-4 p-4 sm:p-6">
      <fieldset className="grid min-w-0 gap-2">
        <legend className="sr-only">Who is working on the list?</legend>
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-sunk p-1">
          {(["friends", "mine"] as const).map((mode) => (
            <label key={mode} className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg px-1 text-center text-sm font-semibold has-checked:bg-card has-checked:shadow-sm has-focus-visible:outline-2">
              <input type="radio" name="mode" className="sr-only" value={mode} defaultChecked={mode === plan.mode} />
              {mode === "friends" ? "With friends" : "My apps only"}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        {(["you", "with", "third"] as const).map((name) => (
          <label key={name} className="grid min-w-0 gap-1 text-sm font-semibold">
            {name === "you" ? (
              <><span className="share-friends">{data.joining ? "Owner’s app" : "My app"}</span><span className="share-mine">My app</span></>
            ) : (
              <>
                <span className="share-friends">{name === "with" ? "Friend’s app" : "Another friend"}</span>
                <span className="share-mine">{name === "with" ? "My second app" : "My third app"}</span>
              </>
            )}
            <select className="select min-w-0 font-normal" name={name} defaultValue={appSlug(plan[name])}>
              {name === "third" && <option value="skip">Skip this one</option>}
              <option value="none">No AI · browser only</option>
              {apps.map((a) => <option key={a.id} value={appSlug(a.id)}>{a.name}</option>)}
              <option value="other">Other MCP app</option>
            </select>
          </label>
        ))}
        <label className="grid min-w-0 gap-1 text-sm font-semibold">
          Example list
          <select className="select min-w-0 font-normal" name="list" defaultValue={plan.list}>
            {examples.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
        </label>
      </div>
      {data.joining && <input type="hidden" name="view" value="friend" />}
      <button type="submit" className="btn btn-want w-full">Show sharing steps</button>
    </form>
  );
}

function Roles({ data }: { data: Data }) {
  const hydrated = useHydrated();
  const { roles, plan, mcp, primary } = data;
  const { search } = useLocation();
  const friends = plan.mode === "friends";
  return (
    <div className={`grid min-w-0 items-start gap-4 ${roles.length === 3 ? "lg:grid-cols-3" : "md:grid-cols-2"}`}>
      {roles.map(({ role, app, job, prompt, action, sameApp }, index) => (
        <article key={role} className="card grid min-w-0 gap-3 p-5 sm:p-6">
          <p className="eyebrow">{role}</p>
          <h3 className="serif text-2xl leading-tight">{app ? <AppName name={app.name} /> : "Use a browser"}</h3>
          {app && <p className="text-sm font-semibold text-ink-2">{app.label}</p>}
          {friends && index > 0 && <p>Sign in to your own ShareList account and accept the invite.</p>}
          {sameApp && <p>{friends ? "Connect separately, even though you use the same app. Check the name on the sign-in screen." : "You can use the same connection again. Ask the app to read your first answer in the next chat."}</p>}
          {app && (
            index === 0 && primary ? <Link to={{ search, hash: "#connection" }} className="link flex min-h-11 w-fit items-center">See {app.name} setup</Link> :
            <div className="grid min-w-0 gap-x-5 border-y border-line text-[0.94rem]">
              <a data-guide-event="guide_setup" data-setup-app={app.id} href={app.links[0][1]} target="_blank" rel="noopener noreferrer" className="link flex min-h-11 w-fit items-center">
                {app.links[0][0]}<span className="sr-only"> (opens in a new tab)</span>
              </a>
              <details className="group min-w-0">
                <summary className="flex min-h-11 cursor-pointer items-center py-2 font-semibold">
                  <span className="group-open:hidden">{app.manual ? "How to share by hand" : `Show ${app.name} setup`}</span>
                  <span className="hidden group-open:inline">Hide steps</span>
                </summary>
                <div className="min-w-0 pb-3"><Setup app={app} mcp={mcp} compact /></div>
              </details>
            </div>
          )}
          <div className="grid gap-2 rounded-xl bg-sunk p-4">
            <p className="text-sm font-semibold">{action}</p>
            <blockquote className="select-text text-[0.98rem]">{prompt ?? job}</blockquote>
            {!prompt && <p className="text-sm text-ink-2">Add your answer to that item in ShareList.</p>}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            {hydrated && app && app.id !== "wabi" && <CopyButton onCopied={() => guideEvent("guide_prompt_copy", plan.mode, app.id)} text={prompt ?? job} label={prompt ? "Copy prompt" : "Copy question"} ariaLabel={`Copy ${prompt ? "prompt" : "question"} for ${role.toLowerCase()}`} className="btn btn-sm" />}
            {app?.guide && primary?.id !== app.id && <Link to={app.guide} className="link flex min-h-11 items-center text-sm">{app.name} guide</Link>}
          </div>
        </article>
      ))}
    </div>
  );
}

function Plan({ data }: { data: Data }) {
  const { sample, plan, roles, finish, permalink, joining } = data;
  const hydrated = useHydrated();
  const nav = useNavigation();
  const friends = plan.mode === "friends";
  const hasSetup = roles.some((r) => r.app && !r.app.manual);
  return (
    <section id="plan" aria-labelledby="plan-title" className="grid min-w-0 scroll-mt-24 gap-5">
      <div className="grid items-center gap-4 lg:grid-cols-[1fr_auto]">
        <div className="grid gap-2">
          <p className="eyebrow">{friends ? roles.length === 3 ? "Three people" : "Two people" : "One account"} · {roles.map((r) => r.app?.name ?? "Browser").join(" + ")}</p>
          <h2 id="plan-title" className="serif flex items-center gap-3 text-[1.8rem] sm:text-[2.25rem]">
            <Sticker name={formatSticker[sample.format]} size={44} />
            {sample.title}
          </h2>
          <p className="max-w-[66ch] text-ink-2">
            {joining ? "Use your friend’s invite to open the list they started." :
              friends ? "One person starts a private copy and invites everyone else to join." :
              "Start a private copy or work from a list you already have."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {joining ? (
            <>
              <Link className="btn btn-want" to="/app">Open my lists</Link>
              <Link to={data.ownerPath} className="link flex min-h-11 items-center">I’m the owner</Link>
            </>
          ) : (
            <>
              <Form data-guide-start="" data-guide-mode={plan.mode} action={sample.path} method="post">
                <input type="hidden" name="format" value={sample.format} />
                <RefField />
                <button className="btn btn-want" disabled={nav.state !== "idle"}>Start with this list</button>
              </Form>
              <Link to={sample.path} className="link flex min-h-11 items-center">Preview example</Link>
            </>
          )}
        </div>
      </div>
      <div className="book-panel book-mint grid gap-4 sm:grid-cols-2 sm:gap-8">
        <div className="grid content-start gap-2">
          <h3 className="font-semibold">{joining ? "Join with your own account" : friends ? "Invite each friend" : "Keep one account"}</h3>
          {plan.list === "supplies" && !joining && <p>If your agent gave you a claim link, choose Keep this list first. Keep the claim link private.</p>}
          <p>{joining ? "Open the email, sign in and accept the invite. Already joined? Look for the shared list under My lists." :
            friends ? "Open Settings on the list, then Sharing. Enter your friend’s email and choose Send invite. Each friend needs their own invite to open the list." :
            "Use your own ShareList account in each app. You can switch between chats and editors without inviting yourself."}</p>
        </div>
        <div className="grid content-start gap-2">
          <h3 className="font-semibold">{hasSetup ? "Choose just this list" : "Work in the browser"}</h3>
          <p>{hasSetup ? "When signing in, leave “All my lists, including new ones” unchecked and select this list. Keep keys and login codes private." :
            "Open the list in ShareList to add items, save answers and check off tasks."}</p>
          <p>Apps that can see all your lists may see this one as soon as you join. Open Settings on the list and check Agents before you add private details.</p>
        </div>
      </div>
      {roles.some((r) => r.prompt) && <p className="text-ink-2">Using an existing list? Change “{sample.title}” to your list’s name in each prompt. If an app can’t save its answer, paste it into the list yourself.</p>}
      <Roles data={data} />
      {data.selectedPair && (
        <Link to={data.selectedPair.to} className="link flex min-h-11 w-fit items-center">
          Setup guide for {data.selectedPair.name}
        </Link>
      )}
      <div className="grid items-center gap-4 border-y border-line py-5 sm:grid-cols-[1fr_auto] sm:gap-8">
        <div className="grid max-w-[65ch] gap-1">
          <h3 className="font-semibold">{friends ? "Finish together" : "Make your decision"}</h3>
          <p>{finish}</p>
          <p className="text-sm text-ink-2">This link shows the steps and the example. Your list stays private.</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {hydrated ? <CopyButton onCopied={() => guideEvent("guide_steps_copy", plan.mode)} text={permalink} label="Copy setup link" className="btn" /> : <a href={permalink} className="link">Link to these steps</a>}
          <Link to={data.pickerPath} className="link flex min-h-11 items-center">Change apps</Link>
        </div>
      </div>
    </section>
  );
}

export default function Share({ loaderData, actionData }: Route.ComponentProps) {
  return loaderData.kind === "pair" ? <PairGuide page={loaderData} error={actionData} /> : <Planner data={loaderData} />;
}

function Planner({ data }: { data: Data }) {
  const { primary, title, answer, questions, directory, examples, presets } = data;
  const { search } = useLocation();
  return (
    <div className="wrap grid min-w-0 gap-10 pb-12 pt-4 sm:gap-12 sm:pt-6">
      <header className="book-panel book-lilac grid min-w-0 items-center gap-5 lg:grid-cols-2 lg:gap-9">
        <div className="grid min-w-0 gap-4">
          {primary && <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-3 text-sm">
            <Link to="/share" className="link flex min-h-11 items-center">Sharing guides</Link>
            <span aria-hidden="true">/</span><span>{primary.name}</span>
          </nav>}
          <StickerHeading sticker="share-invite" className="display text-balance text-[2rem] sm:text-[2.9rem]">{title}</StickerHeading>
          <p className="max-w-[56ch] text-[1.06rem]">{answer}</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-semibold">
            {primary && <Link to={data.pickerPath} className="btn btn-want">Choose a friend’s app</Link>}
            {primary && <Link to={{ search, hash: "#plan" }} className="link flex min-h-11 items-center">See an example</Link>}
            <Link to={primary ? "/share#apps" : { search, hash: "#apps" }} className="link flex min-h-11 items-center">Browse all {directory.length} apps</Link>
            <Link to={primary ? { search, hash: "#pairs" } : "/share/pairs"} className="link flex min-h-11 items-center">
              {primary ? `Pair ${primary.name} with another app` : "Browse agent pairs"}
            </Link>
            <Link to={{ search, hash: "#questions" }} className="link flex min-h-11 items-center">How sharing works</Link>
          </div>
        </div>
        {primary ? (
          <section id="connection" className="card grid min-w-0 scroll-mt-24 gap-3 p-5 sm:p-6" aria-labelledby="app-heading">
            <h2 id="app-heading" className="serif text-2xl"><AppName name={primary.name} /></h2>
            <p className="text-sm font-semibold text-ink-2">{primary.label}</p>
            <Setup app={primary} mcp={data.mcp} />
          </section>
        ) : <Picker data={data} key={data.permalink} />}
      </header>
      {!primary && <nav aria-label="Try a combination" className="-mt-6 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
        <span className="font-semibold">Try an example</span>
        {presets.map(({ label, to }) => <Link key={label} to={to} className="link flex min-h-11 items-center">{label}</Link>)}
      </nav>}
      <Plan data={data} />
      <section id="questions" aria-label="Sharing questions" className="grid scroll-mt-24 gap-7 sm:grid-cols-2 sm:gap-x-10">
        {questions.map(({ q, a }) => (
          <div className="grid content-start gap-2" key={q}>
            <h2 className="serif text-[1.38rem]">{q}</h2>
            <p className="max-w-[62ch]">{a}</p>
          </div>
        ))}
      </section>
      {!primary && (
        <section id="apps" aria-labelledby="apps-h" className="grid min-w-0 scroll-mt-24 gap-4">
          <h2 id="apps-h" className="serif text-3xl">Find your app’s connection page</h2>
          <p className="max-w-[69ch] text-ink-2">Choose your app to see its settings or setup guide. We’ll show you what we’ve tested and when you’ll need to sign in or switch to a computer.</p>
          <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            {directory.map(({ id, name, status, href, link }) => (
              <li key={id} className="border-b border-line">
                <Link to={href} className="grid min-h-16 content-center gap-1 pt-3 hover:underline">
                  <strong><AppName name={name} /></strong>
                  <span className="text-sm text-ink-2">{status}</span>
                </Link>
                <a data-guide-event="guide_setup" data-setup-app={id} href={link[1]} className="link flex min-h-11 w-fit items-center text-sm" target="_blank" rel="noopener noreferrer">
                  {link[0]}<span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
          <Link to="/connect?app=other#steps" className="link flex min-h-11 w-fit items-center">Other remote MCP apps</Link>
        </section>
      )}
      {primary && (
        <nav id="pairs" aria-labelledby="pairs-h" className="grid scroll-mt-24 gap-4 border-t border-line pt-6">
          <h2 id="pairs-h" className="serif text-2xl">Share a list with {primary.name} and another agent</h2>
          <ul className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.pairLinks.map((p) => (
              <li key={p.path}>
                <Link to={p.path} className="grid min-h-14 content-center gap-1 border-b border-line py-3 hover:underline">
                  <span className="font-semibold">{p.name}</span>
                  <span className="text-sm text-ink-2">{p.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link to="/share/pairs" className="link flex min-h-11 w-fit items-center">All agent pairs</Link>
        </nav>
      )}
      <nav aria-label="More examples" className="grid gap-4 border-t border-line pt-6">
        <h2 className="serif text-2xl">More ways to share a list</h2>
        <div className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
          {examples.filter((ex) => ex.id !== data.plan.list).map((s) => (
            <Link key={s.path} to={s.path} className="link flex min-h-11 items-center">{s.label}</Link>
          ))}
        </div>
      </nav>
    </div>
  );
}

export const handle = { analytics: true };
