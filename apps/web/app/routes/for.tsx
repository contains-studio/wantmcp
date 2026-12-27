import { siteShareImage } from "~/lib/share-image";
import { Sticker, StickerHeading, formatSticker } from "~/components/Sticker";
import type { CSSProperties } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/for";
import { siteOrigin } from "~/lib/config.server";
import { PERSONA_GROUPS, personaPath, type PersonaGroup } from "~/lib/personas";
import { PERSONAS } from "~/lib/personas.server";
import { useRootData } from "~/lib/hooks";
import { DEFAULT_LOOK } from "~/lib/samples";
import { getThemeView } from "~/themes/catalogue.server";

export function loader({ request }: Route.LoaderArgs) {
  // Only pages cleared for search are listed; the rest stay unlinked until confirmed.
  const pages = PERSONAS.filter((p) => p.index).map(({ slug, path, group, label, h1, lists, opens }) => {
    // A small swatch of the page's primary list's look: its paper and its accent in light and dark.
    const primary = opens ?? "shopping";
    const v = getThemeView(lists[primary].look ?? DEFAULT_LOOK[primary], primary);
    return {
      slug,
      to: personaPath({ slug, path }),
      group,
      label,
      h1,
      format: primary,
      swatch: {
        paper: v.swatch.paper,
        want: v.swatch.want,
        darkPaper: v.style["--td-card"] ?? v.swatch.darkPaper,
        darkWant: v.swatch.darkWant,
      },
    };
  });
  const groups = (Object.keys(PERSONA_GROUPS) as PersonaGroup[])
    .map((g) => ({ id: g, name: PERSONA_GROUPS[g], pages: pages.filter((p) => p.group === g) }))
    .filter((g) => g.pages.length > 0);
  return { groups, origin: siteOrigin(request) };
}

export function headers() {
  return { "Cache-Control": "public, max-age=300, s-maxage=3600" };
}

export function meta({ loaderData }: Route.MetaArgs) {
  const origin = loaderData?.origin ?? "https://sharelist.app";
  const title = "Shared list examples for home, work and travel";
  const description = "Find a grocery list, a group packing checklist or a map to share with friends. Explore shopping, tasks and research with people and AI assistants.";
  const pages = loaderData?.groups.flatMap((group) => group.pages) ?? [];
  return [
    { title: `${title} · ShareList` },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: `${origin}/for` },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: `${origin}/for` },
    ...siteShareImage(origin),
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: title,
        url: `${origin}/for`,
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: pages.length,
          itemListElement: pages.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.label, url: origin + p.to })),
        },
      },
    },
  ];
}

export default function ForIndex({ loaderData }: Route.ComponentProps) {
  const { user } = useRootData();
  const start = (
    <Link to={user ? "/app/new" : "/login?next=/app/new"} className="btn btn-want w-fit">
      Start a list
    </Link>
  );
  return (
    <div className="wrap grid gap-12 py-12 sm:py-16">
      <header className="book-panel book-lilac grid gap-4">
        <StickerHeading sticker="example-lists" className="display text-[2.25rem] sm:text-[3rem]">Lists for every kind of job</StickerHeading>
        <p className="max-w-[62ch] text-[1.0625rem]">See how to shop together, split up tasks or compare answers. Start a private list, then invite friends or connect an AI assistant.</p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {start}
          <Link to="/share" className="link flex min-h-11 w-fit items-center">Share a list with your friend’s AI agent</Link>
        </div>
      </header>
      <div className="grid gap-10 md:grid-cols-2 md:gap-x-12">
        {loaderData.groups.map((g) => (
          <section key={g.id} id={g.id} aria-labelledby={`${g.id}-h`} className="idea-group grid content-start gap-2 scroll-mt-24">
            <h2 id={`${g.id}-h`} className="eyebrow">
              {g.name}
            </h2>
            <ul className="grid border-t border-line">
              {g.pages.map((p) => (
                <li key={p.slug} className="border-b border-line">
                  <Link to={p.to} className="grid grid-cols-[auto_1fr] items-start gap-x-3 gap-y-0.5 py-3 hover:text-ink">
                    <span
                      aria-hidden="true"
                      className="for-swatch row-span-2 mt-0.5 grid h-9 w-9 place-items-center rounded-[10px] border border-line"
                      style={
                        {
                          "--sw-l-bg": p.swatch.paper,
                          "--sw-l-fg": p.swatch.want,
                          "--sw-d-bg": p.swatch.darkPaper,
                          "--sw-d-fg": p.swatch.darkWant,
                        } as CSSProperties
                      }
                    >
                      <Sticker name={formatSticker[p.format]} size={30} />
                    </span>
                    <span className="font-semibold">{p.label}</span>
                    <span className="text-[0.9rem] text-ink-2">{p.h1}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className="grid justify-items-start gap-3 border-t border-line pt-10">
        <p className="text-ink-2">Or write your own, in your own words.</p>
        {start}
      </div>
    </div>
  );
}

export const handle = { analytics: true };
