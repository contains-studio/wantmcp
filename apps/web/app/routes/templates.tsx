import { StickerHeading } from "~/components/Sticker";
/**
 * /templates: Dark-gated templates gallery (curated + user-saved custom templates).
 * Returns 404 (private, no-store) when signed out or when `user?.routines?.blueprints !== true`.
 */
import { data, Link } from "react-router";
import type { Route } from "./+types/templates";
import { api } from "~/lib/api.server";
import { getUser } from "~/lib/auth.server";
import { FORMATS } from "~/lib/formats";
import type { ListFormat, MiniappBlueprintSummary } from "~/lib/types";
import { resolveLook } from "~/themes/catalogue.server";

type TemplateCardItem = MiniappBlueprintSummary & {
  layoutName: string;
};

const FORMAT_FILTERS: Array<{ value: ListFormat | null; label: string }> = [
  { value: null, label: "All" },
  { value: "shopping", label: "Shopping" },
  { value: "tasks", label: "Tasks" },
  { value: "research", label: "Research" },
];

export function headers() {
  return {
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex",
  };
}

export function meta() {
  return [
    { title: "Templates · The Want MCP" },
    { name: "robots", content: "noindex" },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await getUser(request);
  if (user?.routines?.blueprints !== true) {
    throw new Response("Not Found", {
      status: 404,
      headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
    });
  }

  const url = new URL(request.url);
  const rawFormat = url.searchParams.get("format");
  const format: ListFormat | null =
    rawFormat === "shopping" || rawFormat === "tasks" || rawFormat === "research" ? rawFormat : null;

  const query = format ? { format } : undefined;
  const bpRes = await api<{ data: MiniappBlueprintSummary[] } | MiniappBlueprintSummary[]>(request, "/blueprints", {
    query,
  }).catch(() => null);

  const rawList = Array.isArray(bpRes) ? bpRes : (bpRes?.data ?? []);
  const enriched: TemplateCardItem[] = rawList.map((bp) => ({
    ...bp,
    layoutName: resolveLook(bp.theme, bp.format).template.name,
  }));

  const mine = enriched.filter((bp) => bp.source === "custom" || bp.mine === true);
  const curated = enriched.filter((bp) => bp.source !== "custom" && bp.mine !== true);

  return data(
    { format, mine, curated },
    { headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" } },
  );
}

export default function TemplatesGallery({ loaderData }: Route.ComponentProps) {
  const { format, mine, curated } = loaderData;

  return (
    <div className="bg-sunk">
      <div className="mx-auto grid w-full max-w-[54rem] gap-8 px-4 pt-8 pb-16 sm:pt-10">
        <header className="book-panel book-amber grid gap-4">
          <div className="flex items-center justify-between gap-3">
            <Link to="/app" className="link tap-44 w-fit text-[0.9rem] text-ink-3">
              ← Your lists
            </Link>
            <Link to="/app/new#new-h" className="btn btn-ghost shrink-0">
              Start a blank list
            </Link>
          </div>
          <div className="grid gap-1.5">
            <StickerHeading sticker="templates" className="text-[2rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[2.4rem]">
              Templates
            </StickerHeading>
            <p className="max-w-2xl text-[0.95rem] text-ink-2">
              Ready-made lists with layouts, fields, reactions, and routines already wired up. Preview one or use it as a starting point.
            </p>
          </div>

          <nav aria-label="Filter templates by format">
            <div className="view-switch">
              {FORMAT_FILTERS.map((f) => {
                const active = format === f.value;
                const to = f.value ? `/templates?format=${f.value}` : "/templates";
                return (
                  <Link
                    key={f.label}
                    to={to}
                    replace
                    preventScrollReset
                    aria-current={active ? "page" : undefined}
                    className={`view-tab ${active ? "is-on" : ""}`}
                  >
                    {f.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        </header>

        {mine.length > 0 && (
          <section aria-labelledby="your-templates-h" className="grid gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="your-templates-h" className="text-[1.25rem] leading-snug font-semibold tracking-[-0.01em]">
                Your templates
              </h2>
              <p className="text-[0.85rem] text-ink-3">
                {mine.length} {mine.length === 1 ? "template" : "templates"}
              </p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {mine.map((bp) => (
                <TemplateCard key={bp.slug} bp={bp} custom />
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="curated-templates-h" className="grid gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="curated-templates-h" className="text-[1.25rem] leading-snug font-semibold tracking-[-0.01em]">
              Curated templates
            </h2>
            <p className="text-[0.85rem] text-ink-3">
              {curated.length} {curated.length === 1 ? "template" : "templates"}
            </p>
          </div>
          {curated.length === 0 ? (
            <p className="card px-5 py-6 text-[0.95rem] text-ink-2">
              No curated templates match this format yet.{" "}
              <Link to="/templates" className="link tap-44 inline-block">
                Show all templates
              </Link>
              .
            </p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {curated.map((bp) => (
                <TemplateCard key={bp.slug} bp={bp} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function TemplateCard({ bp, custom = false }: { bp: TemplateCardItem; custom?: boolean }) {
  const fmtLabel = FORMATS[bp.format]?.label ?? bp.format;
  const visLabel = bp.visibility === "public" ? "Public" : "Private";
  const installs = bp.install_count ?? 0;

  return (
    <li className="card flex h-full flex-col justify-between gap-4 p-4 sm:p-5">
      <div className="grid gap-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="text-[1.1rem] leading-snug font-semibold text-ink">
            <Link to={`/templates/${encodeURIComponent(bp.slug)}`} className="link tap-44 inline-block">
              {bp.name}
            </Link>
          </h3>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-sunk px-2.5 py-0.5 text-[0.76rem] font-medium text-ink-2">
              {bp.layoutName}
            </span>
            <span className="rounded-full bg-sunk px-2.5 py-0.5 text-[0.76rem] font-medium text-ink-2">
              {fmtLabel}
            </span>
            {custom && (
              <span className="rounded-full border border-line bg-paper px-2.5 py-0.5 text-[0.76rem] font-medium text-ink-2">
                {visLabel}
              </span>
            )}
          </div>
        </div>

        {bp.tagline && <p className="text-[0.88rem] leading-snug text-ink-2">{bp.tagline}</p>}

        <div className="grid gap-1 text-[0.82rem] text-ink-3">
          <p>
            {bp.field_count} {bp.field_count === 1 ? "field" : "fields"} · {bp.routine_count}{" "}
            {bp.routine_count === 1 ? "routine" : "routines"}
            {bp.seed_item_count > 0
              ? ` · ${bp.seed_item_count} ${bp.seed_item_count === 1 ? "example" : "examples"}`
              : ""}
            {custom ? ` · ${installs} ${installs === 1 ? "install" : "installs"}` : ""}
          </p>
          {bp.reactions && bp.reactions.length > 0 && (
            <p className="truncate text-ink-3">Reactions: {bp.reactions.join(" · ")}</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <Link
          to={`/app/new?blueprint=${encodeURIComponent(bp.slug)}`}
          className="btn btn-want btn-sm"
        >
          Use template
        </Link>
        <Link
          to={`/templates/${encodeURIComponent(bp.slug)}`}
          className="btn btn-ghost btn-sm"
        >
          Preview
        </Link>
      </div>
    </li>
  );
}
