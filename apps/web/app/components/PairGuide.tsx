import { Fragment, type ReactNode } from "react";
import { Form, Link, Navigate, useLocation, useNavigation } from "react-router";
import { guideEvent, type GuideAction } from "~/lib/guide-analytics";
import { useHydrated } from "~/lib/hooks";
import type { PairPageData } from "~/lib/pair-pages.server";
import type { PairApp } from "~/lib/pair-steps.server";
import { RefField } from "~/lib/ref";
import { pairPath, type PairMode } from "~/lib/share-paths";
import type { PairStartError } from "~/lib/start-pair.server";
import { CopyButton } from "./CopyButton";
import { guideFaq } from "./Guide";
import { Sticker, StickerHeading } from "./Sticker";
import "./pair-guide.css";

export function pairMeta(page: PairPageData) {
  const { pair, origin, questions } = page;
  const { title, searchTitle, path, intro } = pair;
  const url = origin + path;
  const image = `${origin}/og${path}.png?v=2`;
  const alt = `${title}. ${pair.manual.length ? pair.summary : "On your own or with a friend"}`;
  return [
    { title: `${searchTitle} · ShareList` },
    { name: "description", content: intro },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:title", content: title },
    { property: "og:description", content: intro },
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
    { "script:ld+json": {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Sharing guides", item: origin + "/share" },
        { "@type": "ListItem", position: 2, name: "App pairs", item: origin + "/share/pairs" },
        { "@type": "ListItem", position: 3, name: title, item: url },
      ],
    } },
  ];
}

interface GuideProps {
  page: PairPageData;
  error?: PairStartError;
}

function href(page: PairPageData, mode = page.mode, swap = page.swapped, cli = page.cli) {
  return pairPath(page.pair, swap, mode, cli);
}

function Reference({ to, app, children }: { to: string; app?: string; children: ReactNode }) {
  return <a className="link cg-link" href={to} target="_blank" rel="noopener noreferrer"
    data-guide-event={app && "guide_setup"} data-setup-app={app}>
    {children}<span className="sr-only"> (opens in a new tab)</span>
  </a>;
}

function Switch({ name, items }: { name: string; items: [string, string, boolean, PairMode?][] }) {
  return <nav className="cg-switch" aria-label={name}>
    {items.map(([label, to, active, mode]) =>
      <Link key={label} preventScrollReset to={to} aria-current={active ? "page" : undefined}
        data-guide-mode={mode} data-guide-event={mode && !active ? "guide_example" : undefined}>{label}</Link>)}
  </nav>;
}

function Numbered({ n, children }: { n: number; children: ReactNode }) {
  return <h2 className="serif cg-step"><span className="cg-count">{n}</span><span>{children}</span></h2>;
}

function Copy({ value, label, description, action }: { value: string; label: string; description?: string; action: GuideAction }) {
  const ready = useHydrated();
  return ready ? <span className="cg-copy">
    <CopyButton key={value} text={value} label={label} ariaLabel={description} className="btn btn-sm"
      onCopied={() => guideEvent(action.event, action.mode, action.app)} />
  </span> : null;
}

function AppStep({ app, page, n }: { app: PairApp; page: PairPageData; n: number }) {
  const { mode, cli, pair, swapped } = page;
  const team = mode === "friends";
  const role = !team ? "" : pair.same ? "You both " : n === 2 ? "You " : "Your friend ";
  const verb = app.manual ? "copy answers from" : app.caveat ? "set up" : "connect";
  const action = team && n === 3 ? (app.manual ? "copies answers from" : app.caveat ? "sets up" : "connects") : verb;
  const heading = role ? role + action : action[0].toUpperCase() + action.slice(1);
  return <section className="card cg-panel cg-app" data-provider={app.id}>
    <Numbered n={n}>{heading} {app.name}</Numbered>
    {app.id === "codex" && <Switch name="Where you use Codex" items={[
      ["Desktop", href(page, mode, swapped, false), !cli],
      ["Terminal", href(page, mode, swapped, true), cli],
    ]} />}
    {app.install && <div className="cg-install">
      <a className="btn btn-want" href={app.install.href} rel="noreferrer" data-guide-event="guide_install" data-setup-app={app.id}>{app.install.label}</a>
      <span>Requires the desktop app</span>
    </div>}
    {app.direct && <div className="cg-install">
      <a className="btn btn-want" href={app.direct[1]} target="_blank" rel="noopener noreferrer"
        data-guide-event="guide_setup" data-setup-app={app.id}>
        {app.direct[0]}<span className="sr-only"> (opens in a new tab)</span>
      </a>
    </div>}
    {app.instructions.map(({ text, value, label }, index) =>
      <Fragment key={index}>
        <p>{text.split("**").map((part, i) => i % 2 ? <strong key={i}>{part}</strong> : part)}</p>
        {value && <div className="cg-code">
          <code>{value}</code>
          <Copy value={value} label={label ? "Copy" : "Copy URL"} description={label ?? "Copy URL for " + app.name}
            action={{ event: label ? "guide_prompt_copy" : "guide_url_copy", mode: mode === "mine" ? "mine" : "friends", app: app.id }} />
        </div>}
      </Fragment>)}
    {app.caveat && <p className="text-sm text-ink-2">{app.caveat}</p>}
    <div className="cg-help">
      {app.help.map(([label, url]) => <Reference key={url} app={app.id} to={url}>{label}</Reference>)}
    </div>
  </section>;
}

function PickList({ page, error }: GuideProps) {
  const { mode, apps: [first, second], swapped, pair, invite } = page;
  const nav = useNavigation();
  if (mode === "guest") return <section className="card cg-panel cg-start">
    <div>
      <Numbered n={1}>Accept the email invite</Numbered>
      <p>Sign in with the email address your friend invited. If you only got these instructions, ask them to invite you from the list’s Sharing settings.</p>
    </div>
    <Link className="btn btn-want" to="/app">Open my lists</Link>
  </section>;
  return <section className="card cg-panel cg-start">
    <div>
      <Numbered n={1}>{mode === "mine" ? "Choose a list" : "Invite your friend to the list"}</Numbered>
      {mode === "friends" ?
        <p>Open your list, go to <strong>Settings</strong> and choose <strong>Sharing</strong>. Invite your friend by email. They’ll need to accept before they can see the list.</p> :
        <p>Pick a list or start a new one. {pair.manual.length ? "Choose an item where you want to save the answer." :
          pair.same ? "If both sessions share settings, you only need to connect once." : "Use the same ShareList account in both apps."}</p>}
    </div>
    <nav aria-label="Your lists" className="cg-actions">
      <Link className="link cg-link" to="/app">My lists</Link>
      <Form data-guide-start="" method="post" action={href(page)}>
        <input type="hidden" name="mode" value={mode} />
        <RefField />
        <button className="btn btn-want" disabled={nav.state !== "idle"}>
          {nav.formData?.get("mode") === mode ? "Creating…" : "Create a list"}
        </button>
      </Form>
    </nav>
    {error?.mode === mode && <p role="alert" className="form-error">{error.message}</p>}
    {invite && <div className="cg-handoff">
      <div>{pair.same ? <strong>Use separate accounts, even if you both use {first.name}.</strong> : <>
        <strong>You use {first.name}. Your friend uses {second.name}.</strong>{" "}
        <Link className="link cg-link" to={href(page, "friends", !swapped)} preventScrollReset data-guide-event="guide_swap">Swap apps</Link>
      </>}</div>
      <nav className="cg-actions" aria-label="Help your friend">
        <Link className="link cg-link" to={page.friendPath}>See your friend’s steps</Link>
        <Copy value={invite} label="Copy steps for a friend" action={{ event: "guide_steps_copy", mode: "friends" }} />
      </nav>
    </div>}
  </section>;
}

export function PairGuide({ page, error }: GuideProps) {
  const { pair, apps: [first, second], mode, swapped, guest, cli, lead, check, questions } = page;
  const single = guest || pair.same;
  const active = guest ? second : first;
  const location = useLocation();
  const ready = useHydrated();
  // Old bookmarks used a fragment. The server can't see it, so upgrade it after hydration.
  const legacy = ready && mode === "mine" && location.hash === "#friends";
  return <div className="wrap cg" data-mode={mode} data-cli={String(cli)} data-swapped={String(swapped)}>
    {legacy && <Navigate to={href(page, "friends")} replace />}
    <nav aria-label="Breadcrumb" className="cg-crumb">
      <Link to="/share" className="link cg-link">Sharing guides</Link><span aria-hidden="true">/</span>
      <Link to="/share/pairs" className="link cg-link">App pairs</Link>
    </nav>
    <header className="book-panel book-lilac cg-intro">
      <div>
        <StickerHeading sticker="share-invite" className="display">{guest ? "Join your friend’s list with " + second.name : pair.title}</StickerHeading>
        <p>{lead}</p>
      </div>
      {guest ? <Link className="link cg-link" to={href(page, "friends")}>I’m inviting a friend</Link> :
        <Switch name="Who’s using the apps?" items={[
          ["On my own", href(page, "mine"), mode === "mine", "mine"],
          ["With a friend", href(page, "friends"), mode === "friends", "friends"],
        ]} />}
    </header>
    <div className="cg-body" id={mode === "mine" ? "mine" : "friends"}>
      <PickList page={page} error={error} />
      <div id="setup" className={single ? "cg-cols cg-guest" : "cg-cols"}>
        <AppStep n={2} app={active} page={page} />
        {!single && <AppStep n={3} app={second} page={page} />}
        <section className="book-panel book-mint cg-panel cg-verify">
          <div>
            <Numbered n={single ? 3 : 4}>Check that it works</Numbered>
            <p>{check.text}</p>
            {check.question && <div className="cg-prompt">
              <strong>“{check.question}”</strong>
              <Copy value={check.question} label="Copy question" action={{
                event: "guide_prompt_copy", mode: mode === "mine" ? "mine" : "friends", app: check.app,
              }} />
            </div>}
            <p>{check.result}</p>
            {page.showFallback && <p>If an app won’t connect, you can still open the list in your browser and add the answer yourself.</p>}
          </div>
          <Sticker name="agent-checks" size={80} />
        </section>
      </div>
    </div>
    <section aria-labelledby="help-title" className="cg-faq" id="questions">
      <h2 id="help-title" className="serif">Common questions</h2>
      {questions.map(({ q, a, link, setup }) => <details key={q}>
        <summary>{q}</summary>
        <p>{a}</p>
        {link && <Reference to={link[1]}>{link[0]}</Reference>}
        {setup && (single ? [active] : [first, second]).filter((app) => !app.manual).map((app) =>
          <Link key={app.id} className="link cg-link" to={app.steps} data-guide-event="guide_setup" data-setup-app={app.id}>
            ShareList setup for {app.name}
          </Link>)}
      </details>)}
    </section>
  </div>;
}
