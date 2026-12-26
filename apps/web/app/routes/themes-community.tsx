/** /themes/community: themes people have shared. These dress the reader's whole ShareList; /themes dresses one list. */
import { data, Form, Link } from "react-router";
import type { Route } from "./+types/themes-community";
import { PAUSED_META, SharingPaused } from "~/components/SharingPaused";
import { StickerHeading } from "~/components/Sticker";
import { ThemeCard } from "~/components/ThemeCard";
import { api } from "~/lib/api.server";
import { getUser } from "~/lib/auth.server";
import { siteOrigin } from "~/lib/config.server";
import { useRootData } from "~/lib/hooks";
import { siteShareImage } from "~/lib/share-image";
import { publicThemes } from "~/lib/theme-data";
import { paused, requireThemes, unlessPaused } from "~/lib/themes.server";

export async function loader({ request }: Route.LoaderArgs) {
  requireThemes(request);
  const params = new URL(request.url).searchParams;
  const sort = params.get("sort") === "new" ? ("new" as const) : ("popular" as const);
  const q = (params.get("q") ?? "").trim().slice(0, 80);
  const cursor = (params.get("cursor") ?? "").slice(0, 200);
  const page = await unlessPaused(api<{ themes?: unknown; next_cursor?: unknown }>(request, "/themes", { anonymous: true, query: { sort, q, cursor, limit: 24 } }));
  if (!page) return paused();
  const signedIn = (await getUser(request)) !== null;
  return data(
    { paused: false as const, themes: publicThemes(page.themes), next: typeof page.next_cursor === "string" ? page.next_cursor : null, sort, q, paged: !!cursor, origin: siteOrigin(request) },
    { headers: { "Cache-Control": signedIn ? "private, no-store" : "public, max-age=0, s-maxage=60" } },
  );
}

export function headers({ loaderHeaders }: Route.HeadersArgs) {
  return loaderHeaders;
}

export function meta({ loaderData, location }: Route.MetaArgs) {
  if (!loaderData) return [{ title: "Not found · ShareList" }, { name: "robots", content: "noindex" }];
  if (loaderData.paused) return PAUSED_META;
  const { origin } = loaderData;
  const description = "Colors, type and corners for your whole ShareList, made by people and their agents. Use one in a click.";
  return [
    // It already names the site.
    { title: "Themes for your ShareList" },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: `${origin}/themes/community` },
    ...(location.search ? [{ name: "robots", content: "noindex, follow" }] : []),
    { property: "og:title", content: "Themes for your ShareList" },
    { property: "og:description", content: description },
    { property: "og:url", content: `${origin}/themes/community` },
    ...siteShareImage(origin),
  ];
}

export default function Community({ loaderData }: Route.ComponentProps) {
  return loaderData.paused ? <SharingPaused /> : <Gallery loaderData={loaderData} />;
}

function Gallery({ loaderData }: { loaderData: Extract<Route.ComponentProps["loaderData"], { paused: false }> }) {
  const { themes, next, sort, q, paged } = loaderData;
  const { user } = useRootData();
  const to = (p: Record<string, string>) => {
    const s = new URLSearchParams(Object.entries({ ...(q ? { q } : {}), ...(sort === "new" ? { sort } : {}), ...p }).filter(([, v]) => v)).toString();
    return s ? `/themes/community?${s}` : "/themes/community";
  };
  return (
    <div className="theme-page wrap grid gap-7 py-8 sm:py-10">
      <header className="book-panel book-lilac grid gap-3">
        <StickerHeading sticker="layouts-themes" className="serif text-[2.1rem] leading-tight sm:text-[2.6rem]">
          Themes for your ShareList
        </StickerHeading>
        <p className="max-w-[60ch] text-ink-2">A theme changes the colors, type and corners of the whole site for you. Nobody else sees it. Lists with a look of their own keep it.</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link to={user ? "/app/customize" : "/login?next=/app/customize"} className="btn btn-want">
            Make your own
          </Link>
          <p className="text-[0.92rem] text-ink-2">
            Changing one list?{" "}
            <Link to="/themes" className="link tap-44 inline-block font-medium">
              Looks for your lists
            </Link>
          </p>
        </div>
      </header>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <nav aria-label="Sort themes" className="view-switch">
          {(["popular", "new"] as const).map((s) => (
            <Link key={s} to={to({ sort: s === "new" ? "new" : "" })} replace preventScrollReset aria-current={sort === s ? "page" : undefined} className={`view-tab ${sort === s ? "is-on" : ""}`}>
              {s === "popular" ? "Popular" : "New"}
            </Link>
          ))}
        </nav>
        <Form method="get" role="search" className="flex w-full min-w-0 gap-2 sm:w-auto sm:max-w-sm sm:flex-1">
          {sort === "new" && <input type="hidden" name="sort" value="new" />}
          <input key={q} type="search" name="q" defaultValue={q} aria-label="Search themes" placeholder="Name or username" maxLength={80} className="input min-w-0" />
          <button className="btn btn-ghost">Search</button>
        </Form>
      </div>

      <section aria-label={q ? `Themes matching ${q}` : sort === "new" ? "New themes" : "Popular themes"} className="grid gap-5">
        {themes.length ? (
          <ul className="theme-cards">
            {themes.map((t) => (
              <ThemeCard key={t.id} theme={t} />
            ))}
          </ul>
        ) : (
          <p className="card p-6 text-ink-2">
            {q ? `No theme matches “${q}”. ` : "Nobody has shared a theme yet. "}
            {q && (
              <Link to="/themes/community" className="link tap-44 inline-block font-medium text-ink">
                See them all
              </Link>
            )}
          </p>
        )}
        {(next || paged) && (
          <div className="flex flex-wrap gap-2">
            {paged && (
              <Link to={to({})} className="btn btn-ghost">
                Back to the first
              </Link>
            )}
            {next && (
              <Link to={to({ cursor: next })} className="btn btn-ghost">
                More themes
              </Link>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
