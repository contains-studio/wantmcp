/** /u/{username}/{slug}: a theme someone shared. Its preview leads; using it is one press, signed in or not. */
import { data, Link, redirect } from "react-router";
import type { Route } from "./+types/public-theme";
import { CopyButton } from "~/components/CopyButton";
import { ReportLink } from "~/components/Report";
import { PAUSED_META, SharingPaused } from "~/components/SharingPaused";
import { PromptText, ThemeChange, useOutcome } from "~/components/ThemeForms";
import { GONE_META, ThemeGone } from "~/components/ThemeGone";
import { ByDevice, ThemePreview, ThemeSwatches } from "~/components/ThemePreview";
import { api } from "~/lib/api.server";
import { getUser } from "~/lib/auth.server";
import { siteOrigin } from "~/lib/config.server";
import { remixPrompt } from "~/lib/customize-prompt";
import { useRootData } from "~/lib/hooks";
import { guestThemeId } from "~/lib/session.server";
import { shareImage } from "~/lib/share-image";
import { authorName, libraryThemes, themePath } from "~/lib/theme-data";
import { gone, hasThemes, paused, requireThemes, sharedTheme } from "~/lib/themes.server";
import { accountPalette } from "~/themes/account";
import { schemeOf, THEME_KEYS, THEME_SLUG, USERNAME, type Scheme } from "~/themes/theme-doc";

export async function loader({ request, params }: Route.LoaderArgs) {
  requireThemes(request);
  const handle = params.handle.toLowerCase(), slug = params.slug.toLowerCase();
  // "gone" is also one this site can't draw: nothing of it is shown.
  const theme = USERNAME.test(handle) && THEME_SLUG.test(slug) ? await sharedTheme(request, `/users/${handle}/themes/${slug}`) : "gone";
  if (theme === "gone") return gone();
  if (theme === "paused") return paused();
  // Asked for by a username its author gave up: on to where it is now.
  if (theme.author.handle !== handle || theme.slug !== slug) throw redirect(themePath(theme), 302);
  const url = new URL(request.url);
  const asked = url.searchParams.get("mode");
  const user = await getUser(request);
  const library = hasThemes(request, user) ? libraryThemes(await api<unknown>(request, "/me/themes").catch(() => null)) : [];
  const on = library.find((t) => t.active);
  const mine = user?.handle === theme.author.handle;
  return data(
    {
      paused: false as const, gone: false as const, theme, mine, mode: (asked === "light" || asked === "dark" ? asked : null) as Scheme | null,
      using: user ? on?.id === theme.id || on?.source?.id === theme.id : guestThemeId(request) === theme.id,
      origin: siteOrigin(request),
    },
    { headers: { "Cache-Control": user ? "private, no-store" : "public, max-age=0, s-maxage=60" } },
  );
}

export function headers({ loaderHeaders }: Route.HeadersArgs) {
  return loaderHeaders;
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [{ title: "Not found · ShareList" }, { name: "robots", content: "noindex" }];
  if (loaderData.paused) return PAUSED_META;
  if (loaderData.gone) return GONE_META;
  const { theme, origin } = loaderData;
  const title = `${theme.name}, a theme by ${authorName(theme.author)}`;
  const description = theme.description ?? "Colors, type and corners for your ShareList. Use it in one click.";
  const url = `${origin}${themePath(theme)}`;
  return [
    { title: `${title} · ShareList` },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    ...shareImage(`${origin}/og/t/${theme.id}.png?v=${theme.version}`, `${theme.name}: the theme's colors on a page of ShareList`),
  ];
}

export default function PublicThemePage({ loaderData }: Route.ComponentProps) {
  return loaderData.paused ? <SharingPaused /> : loaderData.gone ? <ThemeGone /> : <Shared loaderData={loaderData} />;
}

function Shared({ loaderData }: { loaderData: Extract<Route.ComponentProps["loaderData"], { gone: false }> }) {
  const { theme, mine, using, origin } = loaderData;
  const { user, mcpUrl, theme: display, palette, themes } = useRootData();
  // Asked for in the address, else the reader's own; null: whatever their device is set to, which only it can say.
  const mode = loaderData.mode ?? (display === "system" ? null : display);
  const { light, dark } = theme.doc.colors;
  const oneMode = THEME_KEYS.every((k) => light[k] === dark[k]);
  const on = themes?.on?.name ?? (palette === "stickerbook" ? "The standard look" : accountPalette(palette).name);
  const outcome = useOutcome({ on, stamp: `${on} ${using}`, failed: false });
  const link = `${origin}/t/${theme.id}`;
  const here = themePath(theme);
  const installs = theme.install_count;
  return (
    <div className="theme-page wrap grid gap-8 py-8 sm:py-10">
      <div className="grid items-start gap-6 lg:grid-cols-[1.35fr_1fr] lg:gap-10">
        <section aria-label="Preview" className="grid min-w-0 gap-3 lg:order-1">
          <ByDevice mode={mode}>
            {(shown) => (
              <div className="grid gap-3">
                <ThemePreview doc={theme.doc} mode={shown} name={theme.name} large />
                {oneMode ? (
                  <p className="text-[0.92rem] text-ink-3">{schemeOf(light.paper) === "dark" ? "Dark" : "Light"} all the time.</p>
                ) : (
                  <nav aria-label="Preview mode" className="view-switch w-fit">
                    {(["light", "dark"] as const).map((m) => (
                      <Link key={m} to={`?mode=${m}`} replace preventScrollReset aria-current={m === shown ? "true" : undefined} className={`view-tab ${m === shown ? "is-on" : ""}`}>
                        {m === "light" ? "Light" : "Dark"}
                      </Link>
                    ))}
                  </nav>
                )}
              </div>
            )}
          </ByDevice>
        </section>

        <div className="grid min-w-0 content-start gap-5 lg:order-2">
          <header className="grid gap-2">
            <h1 className="serif text-[2rem] leading-tight break-words sm:text-[2.5rem]">{theme.name}</h1>
            {theme.description && <p className="text-[1.05rem] break-words text-ink-2">{theme.description}</p>}
            <p className="text-[0.92rem] text-ink-3">
              by{" "}
              {theme.author.has_profile ? (
                <Link to={`/u/${theme.author.handle}`} className="link tap-44 inline-block font-medium break-words text-ink">
                  {authorName(theme.author)}
                </Link>
              ) : (
                <span className="font-medium break-words text-ink">{authorName(theme.author)}</span>
              )}
              {theme.made_with && ` · Made with ${theme.made_with}`}
              {installs > 0 && ` · ${installs.toLocaleString("en-US")} ${installs === 1 ? "person uses" : "people use"} it`}
            </p>
            {theme.source?.available && (
              <p className="text-[0.92rem] text-ink-3">
                Based on{" "}
                <Link to={`/t/${theme.source.id}`} className="link tap-44 inline-block">
                  {theme.source.name}
                </Link>
                {theme.source.author_handle && ` by ${theme.source.author_handle}`}
              </p>
            )}
          </header>

          <div aria-live="polite" className="empty:hidden">
            {outcome?.text && (
              <p className={using ? "sr-only" : "form-ok w-fit max-w-full break-words"} tabIndex={using ? undefined : -1} data-answer={using ? undefined : ""}>
                {outcome.text}
              </p>
            )}
          </div>
          {using ? (
            <section aria-label="This theme is on" className="card grid gap-3 p-4">
              <p className="font-semibold break-words" tabIndex={-1} data-answer="">
                {theme.name} is on.
              </p>
              {user ? (
                <div className="flex flex-wrap gap-2">
                  <Link to="/app/customize" className="btn btn-want">
                    Customize it
                  </Link>
                  {user.theme_can_undo && <ThemeChange intent="undo" back={here}>Undo</ThemeChange>}
                </div>
              ) : (
                <>
                  <p className="text-[0.92rem] text-ink-2">It's on in this browser. Sign in and it comes with you everywhere.</p>
                  <div className="flex flex-wrap gap-2">
                    <Link to={`/login?next=${encodeURIComponent(here)}`} className="btn btn-want">
                      Sign in to keep it
                    </Link>
                    <ThemeChange intent="reset" back={here}>Stop using it</ThemeChange>
                  </div>
                </>
              )}
            </section>
          ) : (
            <div className="grid gap-2">
              <div>
                <ThemeChange intent="use" id={theme.id} className="btn btn-want btn-lg" back={here}>
                  Use this theme
                </ThemeChange>
              </div>
              <p className="text-[0.92rem] text-ink-2">Changes how ShareList looks for you. Nobody else sees it. Lists with a look of their own keep it.</p>
              {themes?.on && (
                <p className="text-[0.85rem] break-words text-ink-3">
                  It takes the place of {themes.on.name}
                  {user && ", which stays in your themes"}.
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-3">
            <CopyButton text={link} label="Copy link" doneText="Link copied" className="btn-quiet" shareTitle={theme.name} />
            {mine ? (
              <Link to="/app/customize#your-themes" className="btn-quiet">
                Manage
              </Link>
            ) : (
              <ReportLink type="theme" id={theme.id} />
            )}
          </div>
        </div>
      </div>

      <ByDevice mode={mode}>
        {(shown) => (
          <section aria-labelledby={`colors-${shown}`} className="grid gap-3">
            <h2 id={`colors-${shown}`} className="serif text-[1.4rem] leading-tight">
              {oneMode ? "Colors" : shown === "light" ? "Light colors" : "Dark colors"}
            </h2>
            <ThemeSwatches colors={theme.doc.colors[shown]} />
          </section>
        )}
      </ByDevice>

      <section aria-labelledby="remix-h" className="book-panel book-lilac grid gap-3">
        <h2 id="remix-h" className="serif text-[1.4rem] leading-tight">
          Change it with your agent
        </h2>
        <p className="max-w-[60ch] text-ink-2">Paste this to your agent and say what you'd like to be different. You get your own copy.</p>
        <PromptText text={remixPrompt(mcpUrl, link)} />
      </section>
    </div>
  );
}
