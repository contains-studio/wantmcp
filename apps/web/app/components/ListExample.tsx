import { appGuide } from "~/lib/share-paths";
import { guideEvent } from "~/lib/guide-analytics";
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { useHydrated } from "~/lib/hooks";
import { PERSONA_GROUPS, type Persona } from "~/lib/personas";
import type { ListFormat } from "~/lib/types";
import { CopyButton } from "./CopyButton";
import { GuideText } from "./Guide";
import { ListExampleContext } from "./preview";
import { formatSticker, Sticker, StickerHeading } from "./Sticker";

const PAPER = { shopping: "book-amber", tasks: "book-mint", research: "book-lilac" };

/** First-party examples pair a real list with answers and a request to try on a private copy. */
export function ListExample({
  page,
  sharing,
  shown,
  start,
  switcher,
  children,
}: {
  page: Omit<Persona, "lists">;
  sharing: { href: string; apps: { id: string; name: string; link: [string, string] }[] } | null;
  shown: ListFormat;
  start: ReactNode;
  switcher: ReactNode;
  children: ReactNode;
}) {
  const hydrated = useHydrated();
  // Let the router manage each jump's scroll position without dropping the selected sample.
  const { search } = useLocation();
  const { howTo, group, h1, intro } = page;
  if (!howTo) return null;
  const primary = page.opens ?? "shopping";
  return (
    <div className="list-example wrap grid min-w-0 gap-6 pb-10 pt-4 sm:gap-8 sm:pt-6">
      <header id={`start-${shown}`} className={`book-panel ${PAPER[primary]} grid scroll-mt-20 items-center gap-4 lg:grid-cols-[1fr_auto] lg:gap-10`}>
        <div className="grid min-w-0 gap-3">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-medium">
            <Link to="/for" className="tap-44 hover:underline">Examples</Link>
            <span aria-hidden="true">/</span>
            <Link to={`/for#${group}`} className="tap-44 hover:underline">{PERSONA_GROUPS[group]}</Link>
          </nav>
          <StickerHeading sticker={formatSticker[primary]} className="display text-[2rem] text-balance sm:text-[3rem]">{h1}</StickerHeading>
          <p className="max-w-[62ch] sm:text-[1.0625rem]">{intro}</p>
        </div>
        <div className="grid justify-items-start gap-3 lg:justify-items-center lg:gap-2">
          {start}
          <div className="flex w-full flex-wrap items-center justify-between gap-x-4 text-sm lg:justify-center">
            <span>Your copy starts private.</span>
            <Link to={{ search, hash: "#questions" }} className="link tap-44 lg:hidden">How it works</Link>
          </div>
        </div>
      </header>

      <div className="grid min-w-0 items-start gap-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] lg:gap-10">
        <div className="grid min-w-0 gap-4">
          {switcher}
          <ListExampleContext.Provider value={true}>{children}</ListExampleContext.Provider>
        </div>
        <div id="questions" className="grid min-w-0 scroll-mt-24 gap-6">
          {howTo.questions.map(({ q, a }, i) => (
            <section key={q} aria-labelledby={`q${i}`} className="grid gap-2 border-t border-line pt-5 first:border-0 first:pt-0">
              <h2 id={`q${i}`} className="serif text-xl sm:text-[1.375rem]">{q}</h2>
              <p className="max-w-[62ch] text-ink-2"><GuideText text={a} /></p>
            </section>
          ))}
          {shown === primary && (
            <section aria-labelledby="ask-h" className="card grid gap-3 p-5">
              <h2 id="ask-h" className="serif flex items-center gap-2 text-xl">
                <Sticker name="connect-agent" size={36} />
                Ask your AI assistant
              </h2>
              <blockquote className="max-w-[62ch] select-text text-ink-2">{howTo.prompt}</blockquote>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                {hydrated && <CopyButton onCopied={() => guideEvent("guide_prompt_copy")} text={howTo.prompt} label="Copy prompt" className="btn btn-sm" />}
                <Link to="/connect" className="link tap-44 text-sm">Connect an assistant</Link>
              </div>
            </section>
          )}
          {sharing && (
            <section aria-labelledby="setup-h" className="book-panel book-mint grid gap-2">
              <h2 id="setup-h" className="serif text-xl">Set up the apps in this example</h2>
              {sharing.apps.map(({ id, name, link: [label, href] }) => (
                <div className="flex flex-wrap items-center gap-x-4 border-b border-line text-sm" key={id}>
                  <Link to={appGuide(id)} className="link flex min-h-11 items-center font-semibold">{name} guide</Link>
                  <a data-guide-event="guide_setup" data-setup-app={id} href={href} className="link flex min-h-11 items-center" target="_blank" rel="noopener noreferrer">
                    {label}<span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </div>
              ))}
              <Link to={sharing.href} className="link flex min-h-11 items-center">Get steps for each person or change apps</Link>
            </section>
          )}
          <Link to={{ search, hash: `#start-${shown}` }} className="link tap-44 w-fit">Back to the list</Link>
        </div>
      </div>
    </div>
  );
}
