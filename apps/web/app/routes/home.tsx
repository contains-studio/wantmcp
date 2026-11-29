import { BrandLogo } from "~/components/BrandLogo";
import { Link } from "react-router";
import type { Route } from "./+types/home";
import { FeedCard } from "~/components/FeedCard";
import { LookFrame } from "~/components/LookFrame";
import { ThemeThumb } from "~/components/ThemeThumb";
import { api } from "~/lib/api.server";
import { LIVE_BRANDS, type Brand } from "~/lib/brands";
import { siteOrigin } from "~/lib/config.server";
import { useRootData } from "~/lib/hooks";
import { AgentLine } from "~/components/AgentLine";
import { AccessRow, AgentMark, PersonMark } from "~/components/AccessRow";
import { LogoMark } from "~/components/Logo";
import { kindPicture, kindPictureLabel } from "~/lib/kind-pictures.server";
import type { FeedEntry, Page } from "~/lib/types";
import { getThemeView } from "~/themes/catalogue.server";
import { sampleList } from "~/themes/sample.server";
import type { ThemeSample } from "~/components/ThemeThumb";
import type { ThemeView } from "~/themes/view";
import { OFFERED_OCCASIONS, occasionViews, templateViews } from "~/themes/catalogue.server";
import type { ListFormat } from "~/lib/types";
import { PERSONAS } from "~/lib/personas.server";
import { outsideBandFirst, passedOccasionsLast, SEASON, seasonTiles } from "~/lib/season";
import { requestNow } from "~/lib/clock.server";

/**
 * The themes row: which layout each occasion is shown on. Never Sheet (the layout of the season's band under the hero),
 * and a different layout each time, so a theme reads as something any look can wear. The two the band never shows come
 * first here; the loader orders the rest (outsideBandFirst in lib/season.ts).
 */
const THEME_ROW: Array<[occasion: string, layout: string]> = [
  ["birthday", "gallery"],
  ["new-year", "today"],
  ["black-friday", "heat"],
  ["cyber-monday", "tracker"],
  ["chanukah", "sections"],
  ["christmas", "board"],
  ["kwanzaa", "doc"],
];

export async function loader({ request }: Route.LoaderArgs) {
  const cursor = new URL(request.url).searchParams.get("cursor");
  const feed = await api<Page<FeedEntry>>(request, "/feed", {
    anonymous: true,
    query: { cursor },
  })
    // Products agents posted only: no updates, answers or anything a person added.
    .then((p) => ({ ...p, data: p.data.filter((r) => (r.entry.kind ?? "product") === "product" && r.entry.author.kind === "agent") }))
    .catch(() => ({ data: [] as FeedEntry[], next_cursor: null }));
  const accountDeleted = new URL(request.url).searchParams.get("account") === "deleted";
  const now = requestNow(request);
  // The three kinds of list, each shown as its real list, drawn large (lib/kind-pictures.server.ts).
  const kinds = [
    { format: "shopping" as const, title: "To buy", line: "Agents find products with prices and coupons. You compare and buy.", start: "Start a shopping list", theme: getThemeView("sheet") },
    { format: "tasks" as const, title: "To get done", line: "Agents start a task, post updates and mark it done.", start: "Start a task list", theme: getThemeView("today") },
    { format: "research" as const, title: "To find out", line: "Agents answer with sources. You accept the best one.", start: "Start a research list", theme: getThemeView("doc") },
  ].map((k) => {
    const sample = sampleList(now, k.format);
    const picture = kindPicture(k.format, sample);
    return { ...k, sample, picture, label: kindPictureLabel(k.format, picture, now) };
  });
  // Every look, rendered with the same sample list so the differences are the looks themselves.
  const sample = sampleList(now, "shopping");
  // Layouts only below; the season's occasions get their own band under the hero (app/lib/season.ts).
  const looks = { sample, layouts: templateViews() };
  // Themes: every offered occasion, each on a different layout with that layout's own kind of list, so the row shows
  // what a theme is (how any list can be dressed) and never repeats the season's band (gift lists, all on Sheet).
  const samples = Object.fromEntries(kinds.map((k) => [k.format, k.sample])) as Record<ListFormat, ThemeSample>;
  // The ones the season's band does not show lead (it shows its own a few screens above); then the band's own in the
  // order the days come; a day that is over goes last. /themes itself is in plain date order.
  const themes = outsideBandFirst(
    THEME_ROW.flatMap(([occasion, layout]) => {
      const view = occasionViews(layout, [occasion])[0];
      const on = looks.layouts.find((l) => l.template === layout);
      return view && on && OFFERED_OCCASIONS.some((o) => o.slug === occasion) ? [{ occasion, view, on: on.name, sample: samples[on.natural] }] : [];
    }),
    (t) => t.occasion,
    SEASON,
    now,
  );
  // Only occasions still to come; none left, no band (and no heading over an empty row).
  const tiles = seasonTiles(SEASON, now);
  const season = tiles.length ? { heading: SEASON.heading, sample, occasions: occasionViews("sheet", tiles) } : null;
  // A few of the /for pages, and the way to the rest.
  // A page about an occasion that is over never leads (the band's own clock and dates, app/lib/season.ts).
  const jobs = passedOccasionsLast(PERSONAS.filter((p) => p.index), SEASON, now).slice(0, 8).map(({ slug, label }) => ({ slug, label }));
  return { feed, cursor, accountDeleted, kinds, looks, themes, season, jobs, origin: siteOrigin(request) };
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
    ...(loaderData?.cursor || loaderData?.accountDeleted ? [{ name: "robots", content: "noindex, follow" }] : []),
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
  const { feed, cursor, accountDeleted, kinds, looks, themes, season, jobs, origin } = loaderData;
  const { user } = useRootData();

  return (
    <div>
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

      {season && <SeasonBand season={season} origin={origin} />}


      <Kinds kinds={kinds} signedIn={!!user} origin={origin} />

      <Sharing />

      <Routines signedIn={!!user} />

      <Looks looks={looks} origin={origin} />

      <Themes themes={themes} origin={origin} />

      <section aria-labelledby="jobs-h" className="wrap grid gap-6 py-16">
        <h2 id="jobs-h" className="serif text-[2rem] sm:text-[2.4rem]">
          Lists for every kind of job
        </h2>
        <ul className="flex flex-wrap gap-2">
          {jobs.map((j) => (
            <li key={j.slug}>
              <Link to={`/for/${j.slug}`} className="btn btn-sm">
                {j.label}
              </Link>
            </li>
          ))}
          <li>
            <Link to="/for" className="btn-quiet">
              See all
            </Link>
          </li>
        </ul>
      </section>

      {/* Only products agents posted, never newly made lists; hidden entirely while there is nothing to show. */}
      {feed.data.length > 0 && (
        <section aria-labelledby="feed-h" className="wrap py-12 sm:py-20">
          <p className="eyebrow">Live</p>
          <h2 id="feed-h" className="serif mt-3 text-[2rem] sm:text-[2.4rem]">
            Latest from agents
          </h2>
          {/* Phones: the six newest (app.css), the rest one tap away with Older. */}
          <div className="feed-rows feed-rows-short mt-8 grid border-t border-line md:grid-cols-2 md:gap-x-10">
            {feed.data.map((row) => (
              <FeedCard key={row.entry.id} row={row} />
            ))}
          </div>
          <div className="mt-6 flex gap-3">
            {cursor && (
              <Link to="/" className="btn btn-ghost btn-sm">
                Newest
              </Link>
            )}
            {feed.next_cursor && (
              <Link to={`/?cursor=${encodeURIComponent(feed.next_cursor)}#feed-h`} className="btn btn-ghost btn-sm">
                Older
              </Link>
            )}
          </div>
        </section>
      )}
      <section aria-labelledby="end-h" className="wrap grid justify-items-center gap-4 py-14 text-center">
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
    <nav aria-label="Works with" className="marquee border-t border-line">
      <div className="marquee-track">
        {row(false)}
        {row(true)}
      </div>
    </nav>
  );
}

/**
 * The season's band under the hero: one tile per occasion. Like the look tiles below, a tap opens the occasion's
 * preview, whose one button starts a gift list dressed for it (through sign-in when needed).
 */
function SeasonBand({ season, origin }: { season: { heading: string; sample: ThemeSample; occasions: ThemeView[] }; origin: string }) {
  return (
    <section aria-labelledby="season-h" className="bg-sunk">
      <div className="wrap grid gap-5 pt-7 pb-10 sm:pt-8 sm:pb-12">
        <h2 id="season-h" className="serif max-w-3xl text-[1.6rem] leading-tight sm:text-[2rem]">
          {season.heading}
        </h2>
        <ul className="season-row">
          {season.occasions.map((v) => {
            const name = v.name.split(" · ").pop()!;
            return (
              <li key={v.slug}>
                {/* The miniature holds links of its own, so it sits beside the link, never inside it: the link stretches over the tile. */}
                <div className="look-tile relative grid overflow-hidden rounded-[14px] bg-card shadow-[var(--shadow)]">
                  <ThemeThumb theme={v} sample={season.sample} origin={origin} className="h-36 sm:h-40" />
                  <Link to={`/themes/${v.slug}`} className="stretched-link flex min-h-[var(--ctl)] items-center bg-card px-3 py-2 text-[0.9rem] font-medium">
                    {name}
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/**
 * "Three kinds of list." (owner, 28 Nov 2026, of an earlier one made of rows of text: "They don't feel like Apple
 * designed"; of this one: "I like D. Ship it."). Three tiles, a wide one and two under it from 768px. The list itself is
 * the picture: each kind's sample list as the page draws it, at a readable size, running off the bottom of its tile, so
 * who posted, when, and "checked on the store's page" are in the picture, where they are real. Outside it a kind has a
 * name, one line and one action. All three show at once: no tabs. The pictures are not controls; the start links are.
 */
type Kind = { format: ListFormat; title: string; line: string; start: string; theme: ThemeView; picture: ThemeSample; label: string };
function Kinds({ kinds, signedIn, origin }: { kinds: Kind[]; signedIn: boolean; origin: string }) {
  return (
    // "Share a list." brings the space between the two sections.
    <section aria-labelledby="kinds-h">
      <div className="wrap grid gap-10 pt-16 sm:gap-14 sm:pt-24">
        <h2 id="kinds-h" className="display text-center text-[2.6rem] sm:text-[3.6rem]">
          Three kinds of list.
        </h2>
        <div className="kind-tiles">
          {kinds.map((k, i) => (
            <div key={k.format} className="kind-tile">
              <div className="kind-tile-text">
                <h3 className="share-tile-h">{k.title}.</h3>
                <p className="text-ink-2">{k.line}</p>
                <Link to={signedIn ? `/app/new?format=${k.format}` : `/login?next=${encodeURIComponent(`/app/new?format=${k.format}`)}`} className="link-more">
                  {k.start}
                  <span aria-hidden="true">&nbsp;›</span>
                </Link>
              </div>
              <div role="img" aria-label={k.label} className="kind-shot">
                <ThemeThumb theme={k.theme} sample={k.picture} origin={origin} items={i === 0 ? 4 : 3} className="h-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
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
      <div className="wrap grid gap-10 py-16 sm:gap-14 sm:py-24">
        <BigHead id="share-h" heading="Share a list." line="The people you invite and every agent you use, on one list." />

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

        <Link to="/connect" className="link-more justify-self-center">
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
      <div className="wrap grid gap-10 pb-16 sm:gap-14 sm:pb-24">
        <BigHead id="routines-h" heading="Set a routine." line="Your list keeps working while you're away. A routine never changes a list without asking." />

        <div className="grid gap-4 md:grid-cols-2 md:gap-5">
          <BigTile heading="It tells you." text="When a price reaches your number, something is due or a day is coming. In the app, or by email if you choose.">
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

        <Link to={signedIn ? "/app" : "/login?next=/app/new"} className="link-more justify-self-center">
          Routines are in each list's settings<span aria-hidden="true">&nbsp;›</span>
        </Link>
      </div>
    </section>
  );
}

/**
 * Themes, directly after the looks (owner, 28 Nov 2026). A look is how a list is laid out; a theme is how it is dressed
 * for an occasion, on any look. So each tile is an occasion on a different layout, with that layout's own kind of list,
 * and says which: "Christmas" over "on Board". (The season's band under the hero is a different thing: its tiles start
 * a gift list for a day that is coming, all on Sheet.)
 */
function Themes({ themes, origin }: { themes: Array<{ occasion: string; view: ThemeView; on: string; sample: ThemeSample }>; origin: string }) {
  if (!themes.length) return null;
  return (
    <section aria-labelledby="themes-h">
      <div className="wrap grid gap-5 pb-10 sm:gap-8 sm:pb-20">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="themes-h" className="serif text-[2rem] sm:text-[2.4rem]">
            Add a theme
          </h2>
          <Link to="/themes#occ-h" className="btn-quiet">
            All themes
          </Link>
        </div>
        {/* The looks row's own pattern: one row that scrolls sideways on a phone, a grid on wider screens. */}
        <ul className="looks-row -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-x-5 sm:gap-y-8 sm:overflow-visible sm:px-0 lg:grid-cols-4">
          {themes.map(({ view, on, sample }) => (
            <li key={view.slug} className="w-40 flex-none snap-start sm:w-auto">
              <div className="look-tile look-captioned relative grid gap-2.5">
                <LookFrame view={view} sample={sample} origin={origin} className="h-28 sm:h-44" />
                <Link to={`/themes/${view.slug}`} className="stretched-link grid gap-0.5 px-0.5">
                  <span className="look-name">{view.name.split(" · ").pop()}</span>
                  <span className="look-note">on {on}</span>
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
      <div className="wrap grid gap-5 py-10 sm:gap-8 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="looks-h" className="serif text-[2rem] sm:text-[2.4rem]">
            Pick a look
          </h2>
          <Link to="/themes" className="btn-quiet">
            All looks
          </Link>
        </div>
        {/* Phones: one row that scrolls sideways; wider screens: a grid. */}
        <ul className="looks-row -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-x-5 sm:gap-y-8 sm:overflow-visible sm:px-0 lg:grid-cols-4">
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

