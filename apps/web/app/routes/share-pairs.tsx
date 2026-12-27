import { useState } from "react";
import { Link, redirect } from "react-router";
import type { Route } from "./+types/share-pairs";
import { AppName } from "~/components/ShareSetup";
import { StickerHeading } from "~/components/Sticker";
import { useHydrated } from "~/lib/hooks";
import { siteOrigin } from "~/lib/config.server";
import { findPair, PAIRS, PAIR_DIRECTORY, pairPath, pairingLinks } from "~/lib/pair-pages.server";
import { isNamedApp, SHARE_APPS } from "~/lib/sharing-apps.server";
import { DIRECTORY } from "~/lib/sharing.server";

export function loader({ request }: Route.LoaderArgs) {
  const q = new URL(request.url).searchParams;
  const first = q.get("app");
  const second = q.get("with");
  const match = findPair(first, second);
  if (match) throw redirect(pairPath(match, match.a !== first));
  const app = isNamedApp(first) ? first : isNamedApp(second) ? second : undefined;
  const directory = DIRECTORY.map(({ id, name }) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, "en"));
  return {
    url: siteOrigin(request) + PAIR_DIRECTORY, directory, count: PAIRS.length,
    selected: app ? { id: app, name: SHARE_APPS[app].name } : null,
    pairs: pairingLinks(app),
  };
}

export function headers() {
  return { "Cache-Control": "public, max-age=300, s-maxage=3600" };
}

const title = "Share lists between AI agents";
const intro = "Pick two apps to see their setup links, a list you can use with both agents and a second example to try with a friend.";

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [{ title: "Agent pairs · ShareList" }];
  const { url, count } = loaderData;
  const image = new URL("/og/share/pairs.png?v=1", url).href;
  return [
    { title: `${title} · ${count} pairs · ShareList` },
    { name: "description", content: intro },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:title", content: title },
    { property: "og:description", content: intro },
    { property: "og:url", content: url },
    { property: "og:site_name", content: "ShareList" },
    { property: "og:image", content: image },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: title },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:image", content: image },
    { name: "twitter:image:alt", content: title },
    { "script:ld+json": { "@context": "https://schema.org", "@type": "CollectionPage", name: title, url, description: intro,
      isPartOf: { "@type": "WebSite", name: "ShareList", url: new URL("/", url).href },
    } },
  ];
}

export default function SharePairs({ loaderData }: Route.ComponentProps) {
  const { selected, pairs, count, directory } = loaderData;
  const hydrated = useHydrated();
  const [search, setSearch] = useState("");
  const words = search.toLocaleLowerCase("en").trim().split(/\s+/).filter(Boolean);
  const results = !words.length ? pairs : pairs.filter(({ name, example, personal }) => {
    const text = [selected?.name, name, example, personal].join(" ").toLocaleLowerCase("en");
    return words.every((word) => text.includes(word));
  });
  const apps = directory.map(({ id, name }) => <option key={id} value={id}>{name}</option>);
  return (
    <div className="wrap grid min-w-0 gap-9 pb-12 pt-4 sm:pt-6">
      <header id="choose" className="book-panel book-lilac grid scroll-mt-24 min-w-0 items-center gap-6 lg:grid-cols-2">
        <div className="grid min-w-0 gap-3">
          <Link to="/share" className="link flex min-h-11 w-fit items-center text-sm">Sharing guides</Link>
          <StickerHeading sticker="share-invite" className="display text-balance text-[2rem] sm:text-[2.8rem]">{title}</StickerHeading>
          <p className="max-w-[56ch] text-[1.06rem]">{intro}</p>
          <p className="text-sm">Using the same app? Choose it twice.</p>
        </div>
        <form key={selected?.id ?? "all"} action="/share/pairs" method="get" className="card grid min-w-0 gap-4 p-5 sm:p-6">
          <label className="grid min-w-0 gap-1 text-sm font-semibold">
            My app
            <select className="select w-full min-w-0 text-ellipsis font-normal" name="app" defaultValue={selected?.id ?? ""}>
              <option value="">Any app</option>{apps}
            </select>
          </label>
          <label className="grid min-w-0 gap-1 text-sm font-semibold">
            My other app or a friend’s app
            <select className="select w-full min-w-0 text-ellipsis font-normal" name="with" defaultValue="">
              <option value="">Any app</option>{apps}
            </select>
          </label>
          <button className="btn btn-want">Find sharing guides</button>
        </form>
      </header>

      <section id="pairs" aria-labelledby="pairs-h" className="grid min-w-0 scroll-mt-24 gap-4">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <h2 id="pairs-h" className="serif text-[1.75rem] leading-tight">
            {selected ? `Pair ${selected.name} with another agent` : `All ${count} agent pairs`}
          </h2>
          {selected ? <Link to="/share/pairs" className="link flex min-h-11 items-center">Show all {count} pairs</Link> :
            <Link to="/share#picker" className="link flex min-h-11 items-center">Three people or a friend without AI</Link>}
        </div>
        <p className="max-w-[76ch] text-ink-2">Each guide labels the connections ShareList has tested. Where private access is unverified, you can still save your findings in the browser.</p>
        {hydrated && (
          <div className="flex flex-wrap items-end gap-x-5 gap-y-2">
            <label className="grid min-w-0 gap-1 text-sm font-semibold">
              Filter by app or list title
              <input type="search" className="input w-full min-w-0 font-normal sm:w-80" value={search}
                onChange={(e) => setSearch(e.currentTarget.value)} placeholder="Try Codex or book swap" />
            </label>
            <p className="flex min-h-11 items-center text-sm text-ink-2" role="status">
              {results.length ? `${results.length} of ${pairs.length} guides` : "No matches. Try another app or topic."}
            </p>
            {search && <button className="link min-h-11 text-sm" type="button" onClick={() => setSearch("")}>Clear filter</button>}
          </div>
        )}
        <ul className="grid min-w-0 gap-x-7 sm:grid-cols-2 lg:grid-cols-3">
          {results.map(({ name, path, example, personal }) => (
            <li className="border-b border-line" key={path}>
              <Link to={path} className="grid min-h-16 content-start gap-1 py-4 hover:underline">
                <strong className="leading-snug">{selected ? <AppName name={name} /> : name}</strong>
                <span className="text-sm text-ink-2">With a friend · {example}</span>
                <span className="text-sm text-ink-2">On my own · {personal}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <a href="#choose" className="link flex min-h-11 w-fit items-center">Choose apps</a>
    </div>
  );
}

export const handle = { analytics: true };
