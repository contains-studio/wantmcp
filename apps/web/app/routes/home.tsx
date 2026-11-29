import { BrandLogo } from "~/components/BrandLogo";
import { Link } from "react-router";
import { useEffect, useRef } from "react";
import type { Route } from "./+types/home";
import { LookFrame } from "~/components/LookFrame";
import { ThemeThumb } from "~/components/ThemeThumb";
import { LIVE_BRANDS, type Brand } from "~/lib/brands";
import { siteOrigin } from "~/lib/config.server";
import { useRootData } from "~/lib/hooks";
import { AgentLine } from "~/components/AgentLine";
import { AccessRow, AgentMark, PersonMark } from "~/components/AccessRow";
import { LogoMark } from "~/components/Logo";
import { kindPicture, kindPictureLabel } from "~/lib/kind-pictures.server";
import { getThemeView } from "~/themes/catalogue.server";
import { sampleList } from "~/themes/sample.server";
import type { ThemeSample } from "~/components/ThemeThumb";
import type { ThemeView } from "~/themes/view";
import { OFFERED_OCCASIONS, occasionViews, templateViews } from "~/themes/catalogue.server";
import type { ListFormat } from "~/lib/types";
import { PERSONAS } from "~/lib/personas.server";
import { personaPath } from "~/lib/personas";
import { occasionsByDate, passedOccasionsLast, SEASON } from "~/lib/season";
import { requestNow } from "~/lib/clock.server";

/**
 * The themes row: which layout each occasion is shown on. A different layout each time, so a theme reads as something
 * any look can wear. The loader shows them in the order the days come; this order, the one /themes starts from, settles
 * two that share a last day.
 */
const THEME_ROW: Array<[occasion: string, layout: string]> = [
  ["black-friday", "heat"],
  ["cyber-monday", "tracker"],
  ["chanukah", "sections"],
  ["christmas", "board"],
  ["kwanzaa", "doc"],
  ["new-year", "today"],
  ["birthday", "gallery"],
];

export async function loader({ request }: Route.LoaderArgs) {
  const accountDeleted = new URL(request.url).searchParams.get("account") === "deleted";
  const now = requestNow(request);
  // The three kinds of list, each shown as its real list, drawn large (lib/kind-pictures.server.ts).
  const kinds = [
    { format: "shopping" as const, title: "To buy", line: "Agents find the best price.", start: "Start a shopping list", theme: getThemeView("sheet") },
    { format: "tasks" as const, title: "To get done", line: "Agents do it and report back.", start: "Start a task list", theme: getThemeView("today") },
    { format: "research" as const, title: "To research", line: "Agents answer with sources.", start: "Start a research list", theme: getThemeView("doc") },
  ].map((k) => {
    const sample = sampleList(now, k.format);
    const picture = kindPicture(k.format, sample);
    return { ...k, sample, picture, label: kindPictureLabel(k.format, picture, now) };
  });
  // Every look, rendered with the same sample list so the differences are the looks themselves.
  const sample = sampleList(now, "shopping");
  // Layouts only here; the occasions are the themes row after it.
  const looks = { sample, layouts: templateViews() };
  // Themes: every offered occasion, each on a different layout with that layout's own kind of list, so the row shows
  // what a theme is (how any list can be dressed).
  const samples = Object.fromEntries(kinds.map((k) => [k.format, k.sample])) as Record<ListFormat, ThemeSample>;
  // In the order the days come, as /themes lists them (the same clock and dates): what is next leads, one with no date
  // (a birthday) follows the dated ones, and a day that is over goes last. The page's one seasonal signal (owner,
  // 28 Nov 2026: the band of gift lists under the hero is gone).
  const themes = occasionsByDate(
    THEME_ROW.flatMap(([occasion, layout]) => {
      const view = occasionViews(layout, [occasion])[0];
      const on = looks.layouts.find((l) => l.template === layout);
      return view && on && OFFERED_OCCASIONS.some((o) => o.slug === occasion) ? [{ occasion, view, sample: samples[on.natural] }] : [];
    }),
    (t) => t.occasion,
    SEASON,
    now,
  );
  // Every /for page in the index, as a card in a moving row (owner, 29 Nov 2026: "make it a carousel that moves with
  // all the lists so we dont have to have a see all button"). One that is about an occasion that is over never leads
  // (the season's clock and dates, app/lib/season.ts).
  const jobs = passedOccasionsLast(PERSONAS.filter((p) => p.index), SEASON, now).map((p) => ({ slug: p.slug, href: personaPath(p), label: p.label, card: p.card ?? "" }));
  return { accountDeleted, kinds, looks, themes, jobs, origin: siteOrigin(request) };
}

export function headers() {
  return { "Cache-Control": "public, max-age=30, s-maxage=60" };
}

export function meta({ loaderData }: Route.MetaArgs) {
  const origin = loaderData?.origin ?? "https://wantmcp.com";
  const title = "The Want MCP: an MCP server for getting what you want";
  const description = "Write down what you want to buy, get done or find out. ChatGPT, Claude or any AI agent works on it. Free, no affiliate links.";
  return [
    { title },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: `${origin}/` },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: "The Want MCP" },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: `${origin}/` },
    // Bump v when the home card design changes.
    { property: "og:image", content: `${origin}/og/home.png?v=13` },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    {
      property: "og:image:alt",
      content: "The marks of ChatGPT, Claude, Grok Bot, Muse, OpenClaw, Hermes Agent, Instinct and Gemini. What do you want? Three stickers: To buy, To do, To find out. Tell your agent \u201cset up wantmcp.com for the things I want\u201d and it will take care of the rest.",
    },
    { name: "twitter:card", content: "summary_large_image" },
    // Instructions for agents reading the site (SPEC 13.4).
    { tagName: "link", rel: "alternate", type: "text/plain", href: `${origin}/llms.txt`, title: "Instructions for AI agents" },
    ...(loaderData?.accountDeleted ? [{ name: "robots", content: "noindex, follow" }] : []),
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "The Want MCP",
        url: `${origin}/`,
        description,
      },
    },
  ];
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { accountDeleted, kinds, looks, themes, jobs, origin } = loaderData;
  const { user } = useRootData();

  return (
    // One distance between sections down the whole page (.home-flow and .sec in app.css).
    <div className="home-flow">
      {accountDeleted && (
        <div role="status" className="border-b border-line">
          <p className="wrap py-3 text-[0.92rem] text-deal">Your account and lists are deleted.</p>
        </div>
      )}

      <section className="wrap grid justify-items-center gap-6 pt-10 pb-8 text-center sm:pt-12">
        <h1 className="display max-w-4xl text-[2.6rem] sm:text-[3.6rem] lg:text-[4.1rem]">An MCP server for getting what you want.</h1>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Link to={user ? "/app" : "/login?next=/app/new"} className="btn btn-want btn-lg">
            {user ? "My lists" : "Start a list"}
          </Link>
          {/* Signed out there is no list to connect yet: one action, and "Connect" stays in the header. */}
          {user && (
            <Link to="/connect" className="btn btn-ghost btn-lg">
              Connect an agent
            </Link>
          )}
        </div>
        {!user && <AgentLine />}
      </section>

      <WorksWith />

      <Kinds kinds={kinds} signedIn={!!user} origin={origin} />

      <Sharing />

      <Routines signedIn={!!user} />

      <Looks looks={looks} origin={origin} />

      <Themes themes={themes} origin={origin} />

      <section aria-labelledby="jobs-h" className="sec grid gap-6">
        <h2 id="jobs-h" className="wrap serif text-[2rem] sm:text-[2.4rem]">
          Lists for every kind of job
        </h2>
        <JobsMarquee jobs={jobs} />
      </section>

      <section aria-labelledby="end-h" className="wrap sec sec-last grid justify-items-center gap-4 text-center">
        <h2 id="end-h" className="serif text-[1.75rem] sm:text-[2.1rem]">
          Write down what you want
        </h2>
        <Link to={user ? "/app/new" : "/login?next=/app/new"} className="btn btn-want btn-lg">
          Start a list
        </Link>
      </section>
    </div>
  );
}

/**
 * "Works with": one line that drifts slowly sideways (pure CSS). It pauses on hover and while
 * anything in it has focus; with reduced motion it stands still and wraps. The second copy of
 * the row exists only to make the loop seamless: hidden from screen readers and the tab order.
 */
function WorksWith() {
  const row = (copy: boolean) => (
    <ul className="marquee-list" aria-hidden={copy || undefined} inert={copy || undefined}>
      <li className="eyebrow whitespace-nowrap px-2">Works with</li>
      {LIVE_BRANDS.map((b) => (
        <li key={b.id}>
          <BrandLink brand={b} />
        </li>
      ))}
      <li>
        <Link to="/connect#other" className="brand-tile">
          <span className="text-[0.95rem] font-medium text-ink-2">Other apps</span>
        </Link>
      </li>
    </ul>
  );
  return (
    <nav aria-label="Works with" className="marquee sec-tail-row border-t border-line">
      <div className="marquee-track">
        {row(false)}
        {row(true)}
      </div>
    </nav>
  );
}

/**
 * "Lists for any type of want." (owner, 29 Nov 2026: "more weight to the section titles than the fact that there are 3
 * lists": To buy. To get done. To research., side by side, each with its picture and its button). Before that, "Three
 * kinds of list." (owner, 28 Nov 2026, of an earlier one made of rows of text: "They don't feel like Apple
 * designed"; of this one: "I like D. Ship it."). Three tiles, a wide one and two under it from 768px. The list itself is
 * the picture: each kind's sample list as the page draws it, at a readable size, running off the bottom of its tile, so
 * who posted, when, and "checked on the store's page" are in the picture, where they are real. Outside it a kind has a
 * name, one line and one action. All three show at once: no tabs. The pictures are not controls; the start links are.
 */
type Kind = { format: ListFormat; title: string; line: string; start: string; theme: ThemeView; picture: ThemeSample; label: string };
function Kinds({ kinds, signedIn, origin }: { kinds: Kind[]; signedIn: boolean; origin: string }) {
  return (
    <section aria-labelledby="kinds-h">
      <div className="wrap sec grid gap-6 sm:gap-8">
        {/* Quieter than the three names under it: they are what the section says (owner, 29 Nov 2026). */}
        <h2 id="kinds-h" className="kinds-h">
          Lists for any type of want
        </h2>
        <div className="kind-tiles">
          {kinds.map((k, i) => (
            <div key={k.format} className="kind-tile">
              <h3 className="kind-name">{k.title}</h3>
              <p className="kind-line">{k.line}</p>
              <div role="img" aria-label={k.label} className="kind-shot">
                <ThemeThumb theme={k.theme} sample={k.picture} origin={origin} items={i === 0 ? 4 : 3} className="h-full" />
              </div>
              <Link to={signedIn ? `/app/new?format=${k.format}` : `/login?next=${encodeURIComponent(`/app/new?format=${k.format}`)}`} className="btn btn-lg kind-start">
                {k.start}
                <span aria-hidden="true">+</span>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * Every /for page as a soft card, in a row that moves on its own (owner, 29 Nov 2026, with a reference: "make it a
 * carousel that moves with all the lists so we dont have to have a see all button"). A slow CSS loop: the row is drawn
 * twice, the second copy hidden from screen readers and out of the tab order, and the track moves by one copy. It stops
 * under the pointer, while a card has keyboard focus (and comes back to where the browser can show that card), and
 * for a few seconds after a finger touches it; a finger can also swipe it. With Reduce Motion it doesn't move: one
 * row, scrolled by hand, snapping to each card. Works without JavaScript (only the touch pause needs it).
 */
function JobsMarquee({ jobs }: { jobs: Array<{ slug: string; href: string; label: string; card: string }> }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let t = 0;
    const hold = () => {
      el.classList.add("is-held");
      clearTimeout(t);
    };
    const release = () => {
      clearTimeout(t);
      t = window.setTimeout(() => el.classList.remove("is-held"), 3000);
    };
    const onDown = (e: PointerEvent) => e.pointerType !== "mouse" && hold();
    const onUp = (e: PointerEvent) => e.pointerType !== "mouse" && release();
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    // Swiped by hand: stays where it was left for a moment.
    el.addEventListener("scroll", release, { passive: true });
    return () => {
      clearTimeout(t);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("scroll", release);
    };
  }, []);
  const row = (copy: boolean) => (
    <ul className="jobs-row" {...(copy ? { "aria-hidden": true, inert: true } : {})}>
      {jobs.map((j) => (
        <li key={j.slug}>
          <Link to={j.href} className="job-card" tabIndex={copy ? -1 : undefined}>
            <span className="job-card-title">{j.label}</span>
            <span className="job-card-line">{j.card}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
  return (
    <div ref={ref} className="jobs-marquee" style={{ ["--jobs-dur" as string]: `${jobs.length * 9}s` }}>
      <div className="jobs-track">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

/** The head of a big-line section ("Share a list.", "Set a routine."): the display heading and one line under it. */
function BigHead({ id, heading, line }: { id: string; heading: string; line: string }) {
  return (
    <div className="grid justify-items-center gap-3 text-center">
      <h2 id={id} className="display text-[2.6rem] sm:text-[3.6rem]">
        {heading}
      </h2>
      <p className="max-w-xl text-[1.1rem] text-ink-2 sm:text-[1.25rem]">{line}</p>
    </div>
  );
}

/** One tile of such a section: its heading, a short paragraph, and its picture (rows as the product draws them; nothing in them is a control). */
function BigTile({ heading, text, children }: { heading: string; text: string; children: React.ReactNode }) {
  return (
    <div className="share-tile">
      <p className="share-tile-h">{heading}</p>
      <p className="text-ink-2">{text}</p>
      <ul className="grid w-full max-w-sm gap-2 text-left">{children}</ul>
    </div>
  );
}

/**
 * Sharing a list, with agents and with people (owner, 25 Nov 2026: "mention the collaborative features … give examples",
 * "designed like an apple website promotional page"): one big line, two tiles each with its picture, captions, one quiet link.
 * Every sentence is what the product does today (list settings › Sharing and › Agents, the invite page, new lists).
 * The pictures are settings › Agents' own rows (AccessRow) for one made-up list; nothing in them is a control.
 */
function Sharing() {
  const examples = [
    ["Before we move", "You, Sam and both your agents"],
    ["Holiday gifts", "A public link for the grandparents"],
    ["Is a heat pump worth it?", "A friend who knows, and their agent’s sources"],
    ["A new laptop", "Claude finds it, ChatGPT rechecks the price"],
  ];
  return (
    <section aria-labelledby="share-h">
      <div className="wrap sec grid gap-10 sm:gap-14">
        <BigHead id="share-h" heading="Share a list." line="Anyone with access to a list can invite their agents." />

        <div className="grid gap-4 md:grid-cols-2 md:gap-5">
          <BigTile
            heading="With your agents."
            text="ChatGPT, Claude, Muse and more sign in from their app or take a key you make in one tap. Each post names its agent, and you can remove any of them."
          >
            <AccessRow mark={<AgentMark name="Claude" />} name="Claude" meta="Signed in through its app · active 2 min. ago" />
            <AccessRow mark={<AgentMark name="ChatGPT" />} name="ChatGPT" meta="With a key · active 1 hr. ago" />
          </BigTile>
          <BigTile heading="With people." text="Lists start private. Invite someone by email and they can bring their own agents, or make a list public and send the link.">
            <AccessRow mark={<PersonMark />} name="sam" meta="Member" />
            <AccessRow mark={<AgentMark name="Muse" />} name="Muse" meta="With a key · added by sam" />
          </BigTile>
        </div>

        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5" aria-label="For example">
          {examples.map(([title, who]) => (
            <li key={title} className="grid content-start gap-1 rounded-2xl bg-sunk px-4 py-3.5">
              <p className="text-[0.95rem] font-semibold leading-snug">{title}</p>
              <p className="text-[0.85rem] leading-snug text-ink-2">{who}</p>
            </li>
          ))}
        </ul>

        <Link to="/connect" className="link-more sec-tail sec-tail-close justify-self-center">
          How agents connect<span aria-hidden="true">&nbsp;›</span>
        </Link>
      </div>
    </section>
  );
}

/**
 * Routines (owner, 28 Nov 2026: "a section on the homepage about Routines that is consistent with the rest of our
 * style"): the "Share a list." pattern again, from the same parts. Each row is a routine as a list's settings name it,
 * with one sentence the server really writes about it (its notice or its status), on the wants this page's samples use.
 * A routine that tells you carries the site's own mark, because the message is the product's; the search carries the
 * letter the product sets for Exa, and the agent check the agent's mark.
 */
function Routines({ signedIn }: { signedIn: boolean }) {
  const ours = <LogoMark size={20} />;
  return (
    <section aria-labelledby="routines-h">
      <div className="wrap sec grid gap-10 sm:gap-14">
        <BigHead id="routines-h" heading="Set a routine." line="Your list keeps working while you're away. A routine never changes a list without asking." />

        <div className="grid gap-4 md:grid-cols-2 md:gap-5">
          <BigTile heading="It reminds you." text="When a price reaches your number, something is due or a day is coming. In the app, or by email if you choose.">
            <AccessRow
              mark={ours}
              name={'Tell me when "A stand mixer that can handle…" is at my price'}
              meta={'At your price: $279 at Copperline Kitchen for "A stand mixer that can handle bread dough", seen 3 hr. ago by Claude, checked on the store\'s page'}
            />
            <AccessRow mark={ours} name="Remind me before things are due" meta={'Due tomorrow: "Reserve a parking spot for the moving truck"'} />
            <AccessRow mark={ours} name="Countdown to Christmas" meta={'Order by Fri 18 Dec so it arrives in time: "A 65-inch TV for the living room, under $900"'} />
          </BigTile>
          <BigTile heading="It keeps things moving." text="Searches the web on your own Exa key, asks an agent to check again, and brings a want back after you buy it. You decide what stays.">
            <AccessRow mark={<AgentMark name="Exa" />} name="Search the web for these wants" meta="Last ran Sat 21 Nov at 9:00: searched 3 wants, 4 suggestions" />
            <AccessRow mark={<AgentMark name="Claude" />} name="Ask Claude to check every Friday" meta="Claude looked Fri 27 Nov at 10:02: re-checked 2 of 3 prices" />
            {/* Restock: what it brings back waits for a yes, like a suggestion. Its name and status are the server's own. */}
            <AccessRow mark={ours} name={'Bring back "Coffee beans" after I buy it'} meta="Bought · Brings it back: Sat 26 Dec, about 9:00" />
          </BigTile>
        </div>

        <Link to={signedIn ? "/app" : "/login?next=/app/new"} className="link-more sec-tail sec-tail-close justify-self-center">
          Routines are in each list's settings<span aria-hidden="true">&nbsp;›</span>
        </Link>
      </div>
    </section>
  );
}

/**
 * Themes, directly after the looks (owner, 28 Nov 2026). A look is how a list is laid out; a theme is how it is dressed
 * for an occasion, on any look. So each tile is an occasion on a different layout, with that layout's own kind of list,
 * and is named for the occasion alone: the picture shows the layout, and naming it too was "too much info" (owner,
 * 28 Nov 2026). Until 28 Nov 2026 a band of gift lists for the season sat under the hero;
 * the owner took it out, and this row is where the page shows the season. A gift list still starts from an occasion's
 * Sheet preview on /themes.
 */
function Themes({ themes, origin }: { themes: Array<{ occasion: string; view: ThemeView; sample: ThemeSample }>; origin: string }) {
  if (!themes.length) return null;
  return (
    <section aria-labelledby="themes-h">
      <div className="wrap sec sec-head-row grid gap-5 sm:gap-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="themes-h" className="serif text-[2rem] sm:text-[2.4rem]">
            Add a theme
          </h2>
          <Link to="/themes#occ-h" className="btn-quiet">
            All themes
          </Link>
        </div>
        {/* The looks row's own pattern: one row that scrolls sideways on a phone, a grid on wider screens. */}
        <ul className="looks-row sec-tail-scroll -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-x-5 sm:gap-y-8 sm:overflow-visible sm:px-0 lg:grid-cols-4">
          {themes.map(({ view, sample }) => (
            <li key={view.slug} className="w-40 flex-none snap-start sm:w-auto">
              <div className="look-tile look-captioned relative grid gap-2.5">
                <LookFrame view={view} sample={sample} origin={origin} className="h-28 sm:h-44" />
                <Link to={`/themes/${view.slug}`} className="stretched-link grid gap-0.5 px-0.5">
                  <span className="look-name">{view.name.split(" · ").pop()}</span>
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Every layout as a real miniature of the same list, each linking to its preview. */
function Looks({ looks, origin }: { looks: { sample: ThemeSample; layouts: ThemeView[] }; origin: string }) {
  const tile = (v: ThemeView) => (
    <li key={v.slug} className="w-40 flex-none snap-start sm:w-auto">
      {/* The miniature holds links of its own, so it sits beside the link, never inside it: the link stretches over the tile. */}
      <div className="look-tile look-captioned relative grid gap-2.5">
        <LookFrame view={v} sample={looks.sample} origin={origin} className="h-28 sm:h-44" />
        <Link to={`/themes/${v.slug}`} className="stretched-link grid gap-0.5 px-0.5">
          <span className="look-name">{v.name}</span>
          {v.caption && <span className="look-note">{v.caption}</span>}
        </Link>
      </div>
    </li>
  );
  return (
    <section aria-labelledby="looks-h">
      <div className="wrap sec sec-head-row grid gap-5 sm:gap-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="looks-h" className="serif text-[2rem] sm:text-[2.4rem]">
            Pick a look
          </h2>
          <Link to="/themes" className="btn-quiet">
            All looks
          </Link>
        </div>
        {/* Phones: one row that scrolls sideways; wider screens: a grid. */}
        <ul className="looks-row sec-tail-scroll -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-x-5 sm:gap-y-8 sm:overflow-visible sm:px-0 lg:grid-cols-4">
          {looks.layouts.map(tile)}
        </ul>
      </div>
    </section>
  );
}

function BrandLink({ brand }: { brand: Brand }) {
  return (
    <Link to={`/connect?app=${brand.id}`} className="brand-tile" aria-label={`Connect ${brand.name}`} title={`Connect ${brand.name}`}>
      <BrandLogo brand={brand} />
    </Link>
  );
}

/** Cloudflare Web Analytics may count views of this page (root.tsx, AnalyticsBeacon). */
export const handle = { analytics: true };

