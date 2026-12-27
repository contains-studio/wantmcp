import { measureGuideAction } from "~/lib/guide-analytics";
import { StickerHeading, formatSticker } from "~/components/Sticker";
import { data, Form, Link, redirect, useNavigation } from "react-router";
import { cleanRef, RefField } from "~/lib/ref";
import type { Route } from "./+types/for-persona";
import { actionHref, guideFaq, GuideSections } from "~/components/Guide";
import { ListExample } from "~/components/ListExample";
import { ListView } from "~/components/ListView";
import { HeadingBase } from "~/components/preview";
import { api, rethrowStarterRedirect } from "~/lib/api.server";
import { siteOrigin } from "~/lib/config.server";
import { PERSONA_GROUPS, personaPath, relatedPersonas } from "~/lib/personas";
import { planForExample } from "~/lib/sharing.server";
import { PERSONAS, personaByPath, personaBySlug } from "~/lib/personas.server";
import { buildSample, DEFAULT_LOOK } from "~/lib/samples";
import { useRootData } from "~/lib/hooks";
import { assertSameOrigin, getSessionToken } from "~/lib/session.server";
import type { ListFormat, ListSummary } from "~/lib/types";
import { getThemeView, resolveLook } from "~/themes/catalogue.server";

const ORDER: ListFormat[] = ["shopping", "tasks", "research"];
const LIST_NAME: Record<ListFormat, string> = { shopping: "Shopping list", tasks: "Task list", research: "Research list" };

/** The page a request is for: by its own address first (/compare, /compare/todoist), then /for/<slug>. */
function pageFor(request: Request, slug: string | undefined) {
  const url = new URL(request.url);
  // A navigation inside the site asks for the page's data at its address plus ".data".
  const pathname = url.pathname.replace(/\.data$/, "").replace(/\/+$/, "") || "/";
  const persona = personaByPath(pathname) ?? (pathname.startsWith("/for/") ? personaBySlug(slug) : undefined);
  if (!persona) throw new Response("Not found", { status: 404 });
  // A page with an address of its own is served there only.
  if (personaPath(persona) !== pathname) throw redirect(`${personaPath(persona)}${url.search}`, 301);
  return persona;
}

export function loader({ request, params }: Route.LoaderArgs) {
  const persona = pageFor(request, params.slug);
  const path = personaPath(persona);
  const origin = siteOrigin(request);
  const now = Date.now();
  // One sample at a time (?list=, real links): by default the kind the page's headline is about.
  const asked = new URL(request.url).searchParams.get("list");
  const shown: ListFormat = ORDER.includes(asked as ListFormat) ? (asked as ListFormat) : (persona.opens ?? "shopping");
  const spec = persona.lists[shown];
  const theme = getThemeView(spec.look ?? DEFAULT_LOOK[shown], shown);
  const sample = buildSample(spec, { id: `s-${shown}`, now, url: `${origin}${path}` });
  const { lists: _specs, ...page } = persona;
  const related = relatedPersonas(persona, PERSONAS).map((p) => ({
    slug: p.slug, to: personaPath(p), title: persona.guide ? p.label : p.title,
  }));
  return { persona: page, path, theme, sample, origin, related, shown, sharing: planForExample(page.slug) };
}

export function headers() {
  // Static content: the same for everyone, so shared caches may keep it.
  return { "Cache-Control": "public, max-age=300, s-maxage=3600" };
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [{ title: "Not found · ShareList" }, { name: "robots", content: "noindex" }];
  const { persona: p, origin, path } = loaderData;
  const url = `${origin}${path}`;
  const imageAlt = p.howTo && p.card ? `${p.h1}. ${p.card}.` : p.h1;
  const faq = guideFaq(p.guide?.sections ?? p.howTo?.questions ?? []);
  return [
    // A title that already names the site is not given the site's name again.
    { title: p.title.includes("ShareList") ? p.title : `${p.title} · ShareList` },
    { name: "description", content: p.description },
    { tagName: "link", rel: "canonical", href: url },
    ...(p.index ? [] : [{ name: "robots", content: "noindex" }]),
    { property: "og:title", content: p.title },
    { property: "og:description", content: p.description },
    { property: "og:url", content: url },
    { property: "og:site_name", content: "ShareList" },
    { property: "og:image", content: `${origin}/og/for/${p.slug}.png?v=3` },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: imageAlt },
    { name: "twitter:image", content: `${origin}/og/for/${p.slug}.png?v=3` },
    { name: "twitter:image:alt", content: imageAlt },
    { name: "twitter:card", content: "summary_large_image" },
    ...(faq ? [{ "script:ld+json": faq }] : []),
    ...(p.howTo ? [{
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Examples", item: `${origin}/for` },
          { "@type": "ListItem", position: 2, name: PERSONA_GROUPS[p.group], item: `${origin}/for#${p.group}` },
          { "@type": "ListItem", position: 3, name: p.h1, item: url },
        ],
      },
    }] : []),
  ];
}

export function clientAction({ serverAction }: Route.ClientActionArgs) {
  return measureGuideAction(serverAction);
}

/** "Start with this list": a private copy of the sample's wants (no products or answers), after sign-in. */
export async function action({ request, params }: Route.ActionArgs) {
  assertSameOrigin(request);
  const persona = pageFor(request, params.slug);
  const form = await request.formData();
  const format = String(form.get("format")) as ListFormat;
  if (!ORDER.includes(format)) return data({ error: "Pick a list" }, 400);
  const next = `${personaPath(persona)}?list=${format}#start-${format}`;
  if (!getSessionToken(request)) throw redirect(`/login?next=${encodeURIComponent(next)}`);
  const spec = persona.lists[format];
  let existing: string | undefined;
  try {
    const list = await api<ListSummary>(request, "/lists", { method: "POST", body: { title: spec.title, format, visibility: "private" }, ref: cleanRef(form.get("ref")) });
    existing = `/l/${encodeURIComponent(list.id)}`;
    const look = resolveLook(spec.look ?? DEFAULT_LOOK[format], format).slug;
    if (look !== resolveLook(DEFAULT_LOOK[format], format).slug) {
      await api(request, `/lists/${list.id}`, { method: "PATCH", body: { theme: look } }).catch((error) => {
        if (error instanceof Response) throw error;
      });
    }
    for (const item of spec.items) {
      await api(request, `/lists/${encodeURIComponent(list.id)}/items`, {
        method: "POST",
        body: { text: item.want, details: item.details, place: item.place },
      });
    }
    return redirect(existing + "?new=1");
  } catch (error) {
    rethrowStarterRedirect(error, request, existing ?? next);
    return data({ error: "That didn't work. Try again in a moment." }, 502);
  }
}

const TAB: Record<ListFormat, string> = { shopping: "Shopping", tasks: "Tasks", research: "Research" };

export default function ForPersona({ loaderData, actionData }: Route.ComponentProps) {
  const { persona: p, sample, theme, origin, related, shown } = loaderData;
  const nav = useNavigation();
  const { user } = useRootData();
  const starting = nav.state !== "idle" ? nav.formData?.get("format") : null;
  const guide = p.guide;
  // Three samples, one shown at a time: real links, so each has an address and it works without JavaScript.
  const samples = (
    <nav aria-label="Sample lists" className={p.howTo ? "min-w-0" : "wrap"}>
      <div className="view-switch">
        {ORDER.map((f) => (
          <Link key={f} to={`?list=${f}#start-${f}`} preventScrollReset replace aria-current={f === shown ? "page" : undefined} className={`view-tab ${f === shown ? "is-on" : ""}`}>
            {TAB[f]}
          </Link>
        ))}
      </div>
    </nav>
  );
  const start = (
    <Form data-guide-start="" method="post" className={p.howTo ? "w-full sm:w-auto" : undefined}>
      <input type="hidden" name="format" value={shown} />
      <RefField />
      <button className={`btn btn-want ${p.howTo ? "btn-lg w-full" : ""}`} disabled={starting === shown}>
        {starting === shown ? "Creating…" : "Start with this list"}
      </button>
      {actionData && "error" in actionData && starting === null && <p role="alert" className="form-error">{actionData.error}</p>}
    </Form>
  );
  const preview = (
    <section key={shown} id={p.howTo ? undefined : `start-${shown}`} aria-labelledby={`${shown}-h`} className="scroll-mt-20">
      <div className={p.howTo ? "" : `wrap grid gap-4 ${guide ? "pb-2" : "py-6 sm:py-8"}`}>
        {guide || p.howTo ? (
          <h2 id={`${shown}-h`} className="sr-only">A sample {LIST_NAME[shown].toLowerCase()}</h2>
        ) : (
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id={`${shown}-h`} className="serif text-[1.6rem] sm:text-[1.9rem]">{LIST_NAME[shown]}</h2>
            {start}
          </div>
        )}
        <div className="sample-frame overflow-hidden rounded-[18px] bg-paper shadow-[var(--shadow)]">
          <HeadingBase.Provider value={3}>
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
              theme={theme}
              preview
              sample
            />
          </HeadingBase.Provider>
        </div>
      </div>
    </section>
  );
  const relatedLinks = (
    <nav aria-labelledby="related-h" className="wrap grid gap-3 border-t border-line py-10">
      <h2 id="related-h" className="text-[1rem] font-semibold">
        Related
      </h2>
      <ul className={`tap-44-list grid gap-2 ${guide ? "sm:grid-cols-2 sm:gap-x-6" : "sm:grid-cols-3 sm:gap-6"}`}>
        {related.map((r) => (
          <li key={r.slug}>
            <Link to={r.to} className="link tap-44">
              {r.title}
            </Link>
          </li>
        ))}
      </ul>
      <p className="tap-44-row flex flex-wrap gap-x-6 gap-y-2 text-[0.9rem]">
        {/* A guide's last step already says how to connect. */}
        {!guide && !p.howTo && (
          <Link data-guide-event="guide_setup" to="/connect" className="link tap-44">
            Connect your AI app
          </Link>
        )}
        <Link to="/for" className="link tap-44 text-ink-3">
          Lists for other jobs
        </Link>
      </p>
    </nav>
  );
  if (p.howTo) {
    return (
      <>
        <ListExample page={p} sharing={loaderData.sharing} shown={shown} start={start} switcher={samples}>{preview}</ListExample>
        {relatedLinks}
      </>
    );
  }
  return (
    <div>
      <header className={`wrap grid max-w-4xl gap-3 pt-12 sm:pt-16 ${guide ? "pb-8" : "pb-10"}`}>
        <Link to={`/for#${p.group}`} className="eyebrow tap-44 w-fit hover:text-ink">
          {PERSONA_GROUPS[p.group]}
        </Link>
        <StickerHeading sticker={p.path?.startsWith("/compare") ? "compare-options" : formatSticker[shown]} className="display text-[2.25rem] sm:text-[3rem]">{p.h1}</StickerHeading>
        <p className="max-w-[60ch] text-[1.0625rem] text-ink-2">{p.intro}</p>
        {/* A guide's first screen has one action; its sample is the picture, with no button of its own. */}
        {guide && (
          <Link to={actionHref(guide.action, !!user)} className="btn btn-want btn-lg mt-3 w-full sm:w-fit">
            {guide.action.label}
          </Link>
        )}
      </header>

      {!guide && samples}

      {preview}

      {/* Under a guide's picture: the same list as the other two kinds. */}
      {guide && <div className="pt-4">{samples}</div>}

      {guide && <GuideSections guide={guide} />}

      <section aria-labelledby="next-h" className={`wrap grid justify-items-center gap-5 text-center ${guide ? "border-t border-line py-14" : "py-16"}`}>
        <h2 id="next-h" className="serif text-[1.75rem] sm:text-[2.1rem]">
          {guide ? guide.next.h : "Make one for yourself"}
        </h2>
        <p className="max-w-[52ch] text-ink-2">{guide ? guide.next.line : "Write what you want in your own words, then connect the AI app you already use."}</p>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          {guide ? (
            <>
              <Link to={actionHref(guide.next.primary, !!user)} className="btn btn-want btn-lg">
                {guide.next.primary.label}
              </Link>
              {guide.next.secondary && (
                <Link to={actionHref(guide.next.secondary, !!user)} className="btn btn-lg">
                  {guide.next.secondary.label}
                </Link>
              )}
            </>
          ) : (
            <>
              <Link to={user ? "/app/new" : "/login?next=/app/new"} className="btn btn-want btn-lg">
                Start a list
              </Link>
              <Link data-guide-event="guide_setup" to="/connect" className="btn btn-lg">
                Connect an agent
              </Link>
            </>
          )}
        </div>
      </section>

      {relatedLinks}
    </div>
  );
}

/** Cloudflare Web Analytics may count views of this page (root.tsx, AnalyticsBeacon). */
export const handle = { analytics: true };
