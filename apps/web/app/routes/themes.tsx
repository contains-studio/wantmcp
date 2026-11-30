import { Link, redirect } from "react-router";
import type { Route } from "./+types/themes";
import { ListView } from "~/components/ListView";
import { ThemeThumb, type ThemeSample } from "~/components/ThemeThumb";
import { requestNow } from "~/lib/clock.server";
import { siteOrigin } from "~/lib/config.server";
import { occasionsByDate, SEASON } from "~/lib/season";
import { getThemeView, lookSlug, occasionViews, resolveLook, templateViews } from "~/themes/catalogue.server";
import { sampleList } from "~/themes/sample.server";
import type { ThemeView } from "~/themes/view";

/**
 * The look gallery: pick a layout (code: template) and an occasion, see the result, and link to
 * it. ?layout=board&occasion=christmas (?template= also works); every combination also has
 * its own full preview at /themes/{slug}.
 */
export function loader({ request }: Route.LoaderArgs) {
  const q = new URL(request.url).searchParams;
  // The Cards layout (`default`) is retired: its old links land on the gallery, on Sheet.
  const asked = q.get("layout") ?? q.get("template");
  if (asked === "default") {
    const occ = q.get("occasion");
    throw redirect(occ ? `/themes?layout=sheet&occasion=${encodeURIComponent(occ)}` : "/themes", 301);
  }
  const template = resolveLook(asked ?? "sheet").template.slug;
  const occ = q.get("occasion") ? resolveLook(q.get("occasion")).occasion : null;
  // An occasion out of season is not shown: back to the layout alone.
  if (occ && occ.offered === false) throw redirect(`/themes?layout=${encodeURIComponent(template)}`, 302);
  const occasion = occ?.slug ?? null;
  const slug = lookSlug(template, occasion);
  const chosen = getThemeView(slug);
  const now = requestNow(request);
  // Coming occasions first, by the home page's dates: the day after Black Friday it no longer leads the row.
  const occasions = occasionsByDate(occasionViews(template), (o) => o.occasion ?? "", SEASON, now);
  const samples = { shopping: sampleList(now, "shopping"), tasks: sampleList(now, "tasks"), research: sampleList(now, "research") };
  return { templates: templateViews(), occasions, chosen, template, occasion, samples, origin: siteOrigin(request) };
}

export function headers() {
  return { "Cache-Control": "public, max-age=300, s-maxage=3600" };
}

export function meta({ loaderData, location }: Route.MetaArgs) {
  const origin = loaderData?.origin ?? "https://wantmcp.com";
  const description = "Layouts from Board to Sheet, and themes from Black Friday to birthdays.";
  return [
    { title: "Layouts and themes · The Want MCP" },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: `${origin}/themes` },
    ...(location.search ? [{ name: "robots", content: "noindex, follow" }] : []),
    { property: "og:title", content: "Layouts and themes" },
    { property: "og:description", content: description },
    { property: "og:url", content: `${origin}/themes` },
    { property: "og:image", content: `${origin}/og/home.png?v=14` },
    { name: "twitter:card", content: "summary_large_image" },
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
  const { templates, occasions, chosen, template, occasion, samples, origin } = loaderData;
  const sample = samples[chosen.natural];
  const q = (t: string, o: string | null) => `?layout=${t}${o ? `&occasion=${o}` : ""}`;
  return (
    <div className="wrap grid gap-10 py-10">
      <header className="max-w-3xl">
        <h1 className="serif text-[2.2rem] sm:text-[2.6rem]">Layouts and themes</h1>
        <p className="mt-2 text-ink-2">A layout, and a theme if you like. Pick one when you start a list, or change it in the list's settings.</p>
      </header>

      <section aria-labelledby="tpl-h" className="grid gap-3">
        <h2 id="tpl-h" className="serif text-[1.6rem] leading-tight">
          Choose a layout
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {templates.map((t) => (
            <Choice
              key={t.slug}
              to={q(t.template, occasion)}
              current={t.template === template}
              view={t}
              sample={samples[t.natural]}
              origin={origin}
              label={t.name}
              note={t.caption}
            />
          ))}
        </ul>
      </section>

      <section aria-labelledby="occ-h" className="grid gap-3">
        <h2 id="occ-h" className="serif text-[1.6rem] leading-tight">
          Add a theme
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5">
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
              sample={samples[o.natural]}
              origin={origin}
              label={o.name.split(" · ").pop()!}
              note={o.caption}
            />
          ))}
        </ul>
      </section>

      <section aria-labelledby="preview-h" className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="preview-h" className="serif text-[1.6rem] leading-tight">
            {chosen.name}
          </h2>
          <div className="flex items-center gap-3">
            <Swatch theme={chosen} />
            <Link to={`/themes/${chosen.slug}`} className="btn btn-ghost">
              Full preview
            </Link>
          </div>
        </div>
        <p className="text-[0.92rem] text-ink-3">{chosen.scheme === "dark" ? "Always dark" : "Light and dark"}</p>
        <div className="overflow-hidden rounded-md border border-line" aria-hidden="true" inert>
          <div className="max-h-[34rem] overflow-hidden">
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
              previewItems={chosen.layout === "board" || chosen.layout === "heat" || chosen.layout === "sections" ? 4 : 1}
            />
          </div>
        </div>
      </section>

      {/* How the layouts came to look as they do: an interactive essay with every one of them before and after. */}
      <p className="text-[0.92rem] text-ink-2">
        <Link to="/explorations/redesigning-the-looks" className="link">
          How these layouts were redrawn
        </Link>
        , an interactive essay.
      </p>
    </div>
  );
}

/** Cloudflare Web Analytics may count views of this page (root.tsx, AnalyticsBeacon). */
export const handle = { analytics: true };
