import { siteShareImage } from "~/lib/share-image";
import { StickerHeading } from "~/components/Sticker";
import { Link, redirect } from "react-router";
import type { Route } from "./+types/themes";
import { looksTitle } from "~/lib/looks-title";
import { ListView } from "~/components/ListView";
import { ThemeThumb, type ThemeSample } from "~/components/ThemeThumb";
import { requestNow } from "~/lib/clock.server";
import { siteOrigin } from "~/lib/config.server";
import { useRootData } from "~/lib/hooks";
import { occasionsByDate, SEASON } from "~/lib/season";
import { getThemeView, lookSlug, occasionViews, presetViews, resolveLook, templateViews } from "~/themes/catalogue.server";
import { PRESETS } from "~/themes/custom";
import { sampleList, sampleMapList } from "~/themes/sample.server";
import type { ThemeView } from "~/themes/view";

/**
 * The look gallery: pick a layout (code: template) and a theme (color preset, custom seed, or
 * occasion), see the result, and link to it. ?layout=board&occasion=christmas or
 * ?layout=sheet&theme=ocean; every combination also has its own full preview at /themes/{slug}.
 */
export function loader({ request }: Route.LoaderArgs) {
  const q = new URL(request.url).searchParams;
  // The Cards layout (`default`) is retired: its old links land on the gallery, on Sheet.
  const asked = q.get("layout") ?? q.get("template");
  if (asked === "default") {
    const occ = q.get("occasion");
    const theme = q.get("theme");
    if (occ) throw redirect(`/themes?layout=sheet&occasion=${encodeURIComponent(occ)}`, 301);
    if (theme) throw redirect(`/themes?layout=sheet&theme=${encodeURIComponent(theme)}`, 301);
    throw redirect("/themes", 301);
  }
  const template = resolveLook(asked ?? "sheet").template.slug;
  const themeParam = q.get("theme") ?? q.get("occasion");
  const occ = themeParam ? resolveLook(themeParam).occasion : null;
  // An occasion out of season is not shown: back to the layout alone.
  if (occ && occ.offered === false) throw redirect(`/themes?layout=${encodeURIComponent(template)}`, 302);
  const occasion = occ?.slug ?? null;
  const slug = lookSlug(template, occasion);
  const chosen = getThemeView(slug);
  const now = requestNow(request);
  // Coming occasions first, by the home page's dates: the day after Black Friday it no longer leads the row.
  const occasions = occasionsByDate(occasionViews(template), (o) => o.occasion ?? "", SEASON, now);
  const presets = presetViews(template).map((v) => {
    const p = PRESETS.find((x) => x.slug === v.occasion);
    return {
      slug: v.occasion!,
      name: p?.name ?? v.name.split(" · ").pop()!,
      font: p?.seed.font ?? "modern",
      light: { paper: v.swatch.paper, card: v.swatch.card, want: v.swatch.want },
      dark: { paper: v.swatch.darkPaper, card: v.style["--td-card"] ?? v.swatch.darkPaper, want: v.swatch.darkWant },
    };
  });
  const season = occ && template === "sheet" && chosen.natural === "shopping" && SEASON.occasions.includes(occ.slug) ? { slug: occ.slug, name: occ.name } : null;
  const samples = { shopping: sampleList(now, "shopping"), tasks: sampleList(now, "tasks"), research: sampleList(now, "research"), map: sampleMapList(now) };
  return { templates: templateViews(), presets, occasions, chosen, template, occasion, season, samples, origin: siteOrigin(request) };
}

export function headers() {
  return { "Cache-Control": "public, max-age=300, s-maxage=3600" };
}

export function meta({ loaderData, location, matches }: Route.MetaArgs) {
  const title = looksTitle(matches[0]?.loaderData?.themes);
  const origin = loaderData?.origin ?? "https://sharelist.app";
  const description = "Layouts from Planner, Agenda and Board to Sheet, plus color presets and occasion themes.";
  return [
    { title: `${title} · ShareList` },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: `${origin}/themes` },
    ...(location.search ? [{ name: "robots", content: "noindex, follow" }] : []),
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: `${origin}/themes` },
    ...siteShareImage(origin),
  ];
}

export function Swatch({ theme }: { theme: ThemeView }) {
  const s = theme.swatch;
  return (
    <span className="inline-flex overflow-hidden rounded-full border border-line" aria-hidden="true">
      {[s.paper, s.card, s.ink, s.want, s.darkPaper, s.darkWant].map((c, i) => (
        <span key={i} className="h-4 w-4" style={{ background: c }} />
      ))}
    </span>
  );
}

function Choice({ to, current, view, sample, origin, label, note }: { to: string; current: boolean; view: ThemeView; sample: ThemeSample; origin: string; label: string; note?: string }) {
  return (
    <li>
      {/* The miniature holds links of its own, so it sits beside the link, never inside it: the link stretches over the tile. */}
      <div className={`relative grid overflow-hidden rounded-md border-2 bg-card ${current ? "border-ink-3" : "border-line hover:border-line-strong"}`}>
        <ThemeThumb theme={view} sample={sample} origin={origin} className="h-28 border-b border-line" />
        <Link to={to} preventScrollReset replace aria-current={current ? "true" : undefined} className="stretched-link grid gap-0.5 p-2.5">
          <span className="font-semibold leading-tight">{label}</span>
          {note && <span className="text-[0.75rem] text-ink-3">{note}</span>}
        </Link>
      </div>
    </li>
  );
}

export default function Themes({ loaderData }: Route.ComponentProps) {
  const { templates, presets, occasions, chosen, template, occasion, season, samples, origin } = loaderData;
  const { user, themes } = useRootData();
  const sample = chosen.layout === "map" ? samples.map : samples[chosen.natural];
  const startHref = season ? `/start?occasion=${season.slug}` : `/app/new?${new URLSearchParams({ format: chosen.natural, look: chosen.slug })}`;
  const q = (t: string, o: string | null, param: "occasion" | "theme" = "occasion") => `?layout=${t}${o ? `&${param}=${o}` : ""}`;
  return (
    <div className="wrap grid gap-10 py-10">
      <header className="book-panel book-amber">
        <StickerHeading sticker="layouts-themes" className="serif text-[2.2rem] sm:text-[2.6rem]">{looksTitle(themes)}</StickerHeading>
        <p className="mt-2 text-ink-2">
          {themes
            ? "A look changes one list, for everyone who opens it. Pick one when you start a list, or change it in the list's settings."
            : "A layout, and a theme if you like. Pick one when you start a list, or customize colors in the list's settings."}
        </p>
        {themes && (
          <p className="mt-2 text-ink-2">
            To change your whole ShareList, see{" "}
            <Link to="/themes/community" className="link tap-44 inline-block font-medium text-ink">
              themes for your ShareList
            </Link>
            .
          </p>
        )}
      </header>

      <section aria-labelledby="tpl-h" className="grid gap-3">
        <h2 id="tpl-h" className="serif text-[1.6rem] leading-tight">
          Choose a layout
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {templates.map((t) => (
            <Choice
              key={t.slug}
              to={q(t.template, occasion, chosen.group === "preset" || chosen.group === "custom" ? "theme" : "occasion")}
              current={t.template === template}
              view={t}
              sample={t.layout === "map" ? samples.map : samples[t.natural]}
              origin={origin}
              label={t.name}
              note={t.caption}
            />
          ))}
        </ul>
      </section>

      <section aria-labelledby="colors-h" className="grid gap-3">
        <h2 id="colors-h" className="serif text-[1.6rem] leading-tight">
          Color presets
        </h2>
        <ul className="theme-tiles sm:!grid-cols-6">
          {presets.map((p) => (
            <li key={p.slug}>
              <Link
                to={q(template, p.slug, "theme")}
                preventScrollReset
                replace
                aria-current={occasion === p.slug ? "true" : undefined}
                className="theme-tile"
                data-on={occasion === p.slug || undefined}
                style={
                  {
                    "--p": p.light.paper,
                    "--c": p.light.card,
                    "--w": p.light.want,
                    "--dp": p.dark.paper,
                    "--dc": p.dark.card,
                    "--dw": p.dark.want,
                  } as React.CSSProperties
                }
              >
                <span className="theme-tile-pic" aria-hidden="true">
                  <span className="theme-tile-card" />
                  <span className="theme-tile-dot" />
                </span>
                <span className="theme-tile-name" style={{ fontFamily: `var(--theme-font-${p.font})` }}>
                  {p.name}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="occ-h" className="grid gap-3">
        <h2 id="occ-h" className="serif text-[1.6rem] leading-tight">
          Add a theme
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          <li>
            <Link
              to={q(template, null)}
              preventScrollReset
              replace
              aria-current={occasion === null ? "true" : undefined}
              className={`grid h-full min-h-[9.5rem] place-items-center rounded-md border-2 bg-card p-3 font-semibold ${occasion === null ? "border-ink-3" : "border-line hover:border-line-strong"}`}
            >
              None
            </Link>
          </li>
          {occasions.map((o) => (
            <Choice
              key={o.slug}
              to={q(template, o.occasion)}
              current={o.occasion === occasion}
              view={o}
              sample={o.layout === "map" ? samples.map : samples[o.natural]}
              origin={origin}
              label={o.name.split(" · ").pop()!}
              note={o.caption}
            />
          ))}
        </ul>
      </section>

      <section aria-labelledby="preview-h" className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="preview-h" className="serif text-[1.6rem] leading-tight">
              {chosen.name}
            </h2>
            <Swatch theme={chosen} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to={`/themes/${chosen.slug}`} className="btn btn-ghost">
              Full preview
            </Link>
            <Link to={user ? startHref : `/login?next=${encodeURIComponent(startHref)}`} className="btn btn-want">
              {season ? `Start a ${season.name} list` : "Start a list like this"}
            </Link>
          </div>
        </div>
        <p className="text-[0.92rem] text-ink-3">{chosen.scheme === "dark" ? "Always dark" : "Light and dark"}</p>
        <div className="overflow-hidden rounded-md border border-line" aria-hidden="true" inert>
          <div className="max-h-[44rem] overflow-hidden">
            <ListView
              list={sample.list}
              items={sample.items}
              suggestions={[]}
              comments={[]}
              commentsCursor={null}
              prices={sample.prices}
              isWriter={false}
              role={null}
              origin={origin}
              theme={chosen}
              preview
              previewItems={chosen.layout === "board" || chosen.layout === "heat" || chosen.layout === "sections" || chosen.layout === "agenda" || chosen.layout === "planner" || chosen.layout === "calendar" || chosen.layout === "map" ? 4 : 1}
            />
          </div>
        </div>
      </section>

      {/* How the layouts came to look as they do: an interactive essay with every one of them before and after. */}
      <p className="text-[0.92rem] text-ink-2">
        <Link to="/explorations/redesigning-the-looks" className="link tap-44">
          How these layouts were redrawn
        </Link>
        , an interactive essay.
      </p>
    </div>
  );
}

/** Cloudflare Web Analytics may count views of this page (root.tsx, AnalyticsBeacon). */
export const handle = { analytics: true };
