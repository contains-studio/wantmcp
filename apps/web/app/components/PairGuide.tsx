import { guideEvent } from "~/lib/guide-analytics";
import { Form, Link, useLocation, useNavigation } from "react-router";
import { useHydrated } from "~/lib/hooks";
import type { PairPageData } from "~/lib/pair-pages.server";
import { RefField } from "~/lib/ref";
import type { PairStartError } from "~/lib/start-pair.server";
import { CopyButton } from "./CopyButton";
import { guideFaq } from "./Guide";
import { AppName, Setup } from "./ShareSetup";
import { Sticker, StickerHeading, formatSticker } from "./Sticker";

export function pairMeta(page: PairPageData) {
  const { pair, origin, intro, questions } = page;
  const { title, searchTitle, path } = pair;
  const url = origin + path;
  const image = `${origin}/og${path}.png?v=1`;
  const alt = `${title}. Try the list “${page[pair.lead].title}”`;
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
        { "@type": "ListItem", position: 2, name: "Agent pairs", item: origin + "/share/pairs" },
        { "@type": "ListItem", position: 3, name: title, item: url },
      ],
    } },
  ];
}

interface GuideProps {
  page: PairPageData;
  error?: PairStartError;
}

function Example({ page, error, mode }: GuideProps & { mode: "friends" | "mine" }) {
  const { pair, apps, guest, ownerPath, friendPath, reversePath, origin } = page;
  const example = page[mode];
  const friends = mode === "friends";
  const joining = friends && guest;
  const hydrated = useHydrated();
  const nav = useNavigation();
  const pending = nav.state !== "idle" && nav.formData?.get("mode") === mode;
  const roles = friends ? (joining ? ["Your friend", "You"] : ["You", "Your friend"]) : ["Start here", "Pick up here"];
  const friendUrl = origin + friendPath;

  return (
    <section id={mode} aria-labelledby={mode + "-title"} className="grid min-w-0 scroll-mt-24 gap-4">
      <div className="grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="grid gap-2">
          <p className="eyebrow">{friends ? "With a friend" : pair.same ? "On your own in two sessions" : "With your own apps"}</p>
          <h2 id={mode + "-title"} className="serif flex items-center gap-3 text-[1.8rem] leading-tight sm:text-[2.15rem]">
            <Sticker name={formatSticker[example.format]} size={42} />
            {example.title}
          </h2>
        </div>
        {joining ? (
          <div className="flex flex-wrap items-center gap-4">
            <Link className="btn btn-want" to="/app">Open my lists</Link>
            <Link className="link flex min-h-11 items-center" to={ownerPath + "#friends"}>I’m the owner</Link>
          </div>
        ) : (
          <Form data-guide-start="" method="post" action={ownerPath + "#" + mode} className="grid gap-2">
            <input type="hidden" name="mode" value={mode} />
            <RefField />
            {error?.mode === mode && error.existing ?
              <Link to={error.existing} className="btn btn-want">Open your list</Link> :
              <button className="btn btn-want" disabled={nav.state !== "idle"} aria-label={`Start a private copy of ${example.title}`}>
                {pending ? "Creating…" : "Start a private copy"}
              </button>}
          </Form>
        )}
      </div>
      {error?.mode === mode && <p role="alert" className="form-error">{error.message}</p>}
      <div className="grid items-center gap-2 sm:grid-cols-[1fr_auto] sm:gap-5">
        <p className="max-w-[78ch] text-ink-2">
          {joining ? "Sign in to ShareList with the email your friend invited. Accept the invite, open the list and read their answer. Then try step 2." :
            friends ? "Start a private copy. Open Settings on the list, then Sharing. Invite your friend by email. Add your answer to the first item so they can use it in step 2." :
            pair.same ? "Save your first answer on the list. Start a new chat with the same ShareList account and use that answer for step 2." :
            "Use one ShareList account for both steps. Save the first answer on the list so you can pick up where you left off in the other app."}
        </p>
        {!pair.same && <Link className="link flex min-h-11 w-fit items-center text-sm" to={reversePath + "#" + mode} data-guide-event="guide_swap" replace>
          {friends ? "Swap apps" : "Reverse app order"}
        </Link>}
      </div>
      <ol className="grid min-w-0 gap-4 md:grid-cols-2">
        {example.items.map((item, i) => {
          const app = apps[i];
          const request = example.requests[i];
          const label = app.manual ? "Copy question" : "Copy prompt";
          return (
            <li key={item} className="card grid min-w-0 content-start gap-3 p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-ink-2">
                <span>{i + 1}. {roles[i]}</span><AppName name={app.name} />
              </div>
              <h3 className="serif text-[1.3rem] leading-snug">{item}</h3>
              <p>{example.prompts[i]}</p>
              {app.manual ? <p className="text-sm text-ink-2">Share only public details with {app.name}. Paste the answer into the list yourself.</p> :
                !request && <p className="text-sm text-ink-2">Open the list in Wabi or your browser and add your answer.</p>}
              {request && (
                <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
                  {hydrated && <CopyButton key={request} onCopied={() => guideEvent("guide_prompt_copy", mode, app.id)} text={request} label={label} ariaLabel={`${label} for ${roles[i].toLowerCase()} in ${app.name}`} className="btn btn-sm" />}
                  <details className="group min-w-0 flex-1 basis-32 open:basis-full">
                    <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold">
                      <span className="group-open:hidden">{app.manual ? "Full question" : "Full prompt"}</span>
                      <span className="hidden group-open:inline">Hide text</span>
                    </summary>
                    <blockquote className="select-text rounded-xl bg-sunk p-3 text-[0.94rem]">{request}</blockquote>
                  </details>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <div className={`book-panel ${friends ? "book-mint" : "book-amber"} grid items-center gap-3 sm:grid-cols-[1fr_auto] sm:gap-6`}>
        <div className="grid gap-1">
          <h3 className="font-semibold">Example result</h3>
          <p className="max-w-[78ch]">{example.result}</p>
        </div>
        {friends && !guest && (
          <div className="grid max-w-[28ch] justify-items-start gap-2">
            {hydrated ? <CopyButton key={friendUrl} onCopied={() => guideEvent("guide_steps_copy", "friends")} text={friendUrl} label="Copy steps for a friend" className="btn" /> :
              <a href={friendPath} className="link flex min-h-11 items-center">Link to your friend’s steps</a>}
            <p className="text-sm text-ink-2">This link shows the steps. Your friend still needs an invite to open your list.</p>
          </div>
        )}
      </div>
    </section>
  );
}

export function PairGuide({ page, error }: GuideProps) {
  const { pair, apps, mcp, intro, questions, swapped, guest } = page;
  const { search } = useLocation();
  const setups = pair.same ? apps.slice(0, 1) : apps;
  const examples = !guest && pair.lead === "mine" ? (["mine", "friends"] as const) : (["friends", "mine"] as const);
  return (
    <div className="wrap grid min-w-0 gap-10 pb-12 pt-4 sm:gap-12 sm:pt-6">
      <header className="book-panel book-lilac grid min-w-0 items-center gap-5 lg:grid-cols-[1.2fr_1fr] lg:gap-9">
        <div className="grid min-w-0 gap-4">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-3 text-sm">
            <Link to="/share" className="link flex min-h-11 items-center">Sharing guides</Link>
            <span aria-hidden="true">/</span>
            <Link to="/share/pairs" className="link flex min-h-11 items-center">Agent pairs</Link>
          </nav>
          <StickerHeading sticker="share-invite" className="display text-balance text-[2rem] sm:text-[2.7rem]">{pair.title}</StickerHeading>
          <p className="max-w-[58ch] text-[1.06rem]">{guest
            ? `Your friend is doing step 1. You’ll use ${apps[1].name} for step 2. Accept their email invite to open the list.`
            : swapped
            ? `Start with ${apps[0].name}. Save the first answer on your list, then ${pair.lead === "mine" ? "use" : "ask your friend to use"} ${apps[1].name} for the next step. Try it with “${page[pair.lead].title}”`
            : intro}</p>
          <nav aria-label="Examples and setup" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold">
            {examples.map((mode, index) => (
              <Link key={mode} className={index === 0 ? "btn btn-want" : "link flex min-h-11 items-center"}
                data-guide-event="guide_example" data-guide-mode={mode} to={{ search, hash: "#" + mode }}>
                {mode === "mine" ? "On my own" : guest ? "Join your friend" : "With a friend"}
              </Link>
            ))}
            <Link className="link flex min-h-11 items-center" to={{ search, hash: "#setup" }}>Setup steps</Link>
          </nav>
        </div>
        <div className="card grid min-w-0 gap-3 p-5 sm:p-6">
          {setups.map((app) => (
            <div key={app.id} className="grid min-w-0 gap-1 border-b border-line pb-2 last:border-0 last:pb-0">
              <h2 className="serif text-[1.38rem] leading-tight"><AppName name={app.name} /></h2>
              <p className="text-sm text-ink-2">{app.label}</p>
              <a className="link flex min-h-11 w-fit items-center text-[0.95rem]" data-guide-event="guide_setup" data-setup-app={app.id} href={app.links[0][1]} target="_blank" rel="noopener noreferrer">
                {app.links[0][0]}<span className="sr-only"> (opens in a new tab)</span>
              </a>
            </div>
          ))}
          {pair.same && <p className="text-sm text-ink-2">Friends use separate accounts. When you work alone, keep the same account across sessions.</p>}
        </div>
      </header>

      {examples.map((mode) => <Example key={mode} page={page} error={error} mode={mode} />)}

      <section id="setup" aria-labelledby="setup-h" className="grid min-w-0 scroll-mt-24 gap-4">
        <h2 id="setup-h" className="serif text-[1.85rem] leading-tight">{setups.every((a) => a.manual) ? "Share by hand with" : "Set up"} {pair.same ? apps[0].name : pair.name}</h2>
        <p className="max-w-[78ch] text-ink-2">
          {setups.some((a) => !a.manual) && "When asked, select just this list. Leave “All my lists, including new ones” unchecked. "}
          Open Settings on the list and check Agents to see which apps can use it. Apps with access to all your lists may see this one as soon as you join. Keep your keys and sign-in codes private.
        </p>
        <div className={`grid min-w-0 items-start gap-4 ${pair.same ? "max-w-3xl" : "md:grid-cols-2"}`}>
          {setups.map((app) => (
            <article key={app.id} className="card grid min-w-0 gap-3 p-5 sm:p-6" data-provider={app.id}>
              <h3 className="serif text-2xl leading-tight"><AppName name={app.name} /></h3>
              <p className="text-sm font-semibold text-ink-2">{app.label}</p>
              <Setup app={app} mcp={mcp} />
              {app.guide && <Link className="link flex min-h-11 w-fit items-center text-sm" to={app.guide}>{app.name} sharing guide</Link>}
            </article>
          ))}
        </div>
        <p className="max-w-[78ch] text-sm text-ink-2">Your copy comes with both items and the steps to try. Using a list you already have? Put its name and your item names in the prompts. If an app can’t save an answer, paste it into the list yourself.</p>
      </section>
      <section id="questions" aria-label="Sharing questions" className="grid min-w-0 gap-7 border-t border-line pt-6 sm:grid-cols-2 sm:gap-x-10">
        {questions.map(({ q, a }) => (
          <div className="grid content-start gap-2" key={q}>
            <h2 className="serif text-[1.38rem]">{q}</h2>
            <p className="max-w-[62ch]">{a}</p>
          </div>
        ))}
      </section>
      <nav aria-label="More ways to share" className="flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-line pt-4">
        <Link className="link flex min-h-11 items-center" to="/share/pairs">Choose another pair</Link>
        <Link className="link flex min-h-11 items-center" to={page.plannerPath}>Add a third app or a friend without AI</Link>
        <Link className="link flex min-h-11 items-center" to="/for/manage-access-to-a-shared-list">Review access</Link>
      </nav>
    </div>
  );
}
