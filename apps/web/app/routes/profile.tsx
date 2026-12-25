/** /u/{username}: someone's public profile. It exists only while they have turned it on. */
import { data, Link, redirect } from "react-router";
import type { Route } from "./+types/profile";
import { ReportLink } from "~/components/Report";
import { PAUSED_META, SharingPaused } from "~/components/SharingPaused";
import { Sticker, formatSticker } from "~/components/Sticker";
import { ThemeCard } from "~/components/ThemeCard";
import { Avatar, ByDevice } from "~/components/ThemePreview";
import { api } from "~/lib/api.server";
import { getUser } from "~/lib/auth.server";
import { siteOrigin } from "~/lib/config.server";
import { useRootData } from "~/lib/hooks";
import { shareImage } from "~/lib/share-image";
import { authorName, publicProfile } from "~/lib/theme-data";
import { notFound, paused, requireThemes, unlessPaused } from "~/lib/themes.server";
import { ACCOUNT_PALETTES } from "~/themes/account";
import { paletteDoc, USERNAME } from "~/themes/theme-doc";

export async function loader({ request, params }: Route.LoaderArgs) {
  requireThemes(request);
  const handle = params.handle.toLowerCase();
  if (!USERNAME.test(handle)) throw notFound();
  const found = await unlessPaused(api<{ moved_to?: unknown }>(request, `/users/${handle}`, { anonymous: true }));
  if (!found) return paused();
  if (typeof found.moved_to === "string" && USERNAME.test(found.moved_to) && found.moved_to !== handle) throw redirect(`/u/${found.moved_to}`, 302);
  const profile = publicProfile(found);
  if (!profile) throw notFound();
  if (params.handle !== handle) throw redirect(`/u/${handle}`, 301);
  const user = await getUser(request);
  return data({ paused: false as const, profile, mine: user?.handle === handle, origin: siteOrigin(request) }, { headers: { "Cache-Control": user ? "private, no-store" : "public, max-age=0, s-maxage=60" } });
}

export function headers({ loaderHeaders }: Route.HeadersArgs) {
  return loaderHeaders;
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [{ title: "Not found · The Want MCP" }, { name: "robots", content: "noindex" }];
  if (loaderData.paused) return PAUSED_META;
  const { profile, origin } = loaderData;
  const name = authorName(profile);
  const description = profile.about ?? `Themes and lists ${name} shares on The Want MCP.`;
  const url = `${origin}/u/${profile.handle}`;
  return [
    { title: `${name} · The Want MCP` },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:type", content: "profile" },
    { property: "og:title", content: name },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    ...shareImage(`${origin}/og/u/${profile.handle}.png`, `${name} on The Want MCP`),
  ];
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function joinedText(ym: string): string | null {
  const [y, m] = ym.split("-");
  const month = MONTHS[Number(m) - 1];
  return y && month ? `Joined ${month} ${y}` : null;
}

export default function ProfilePage({ loaderData }: Route.ComponentProps) {
  return loaderData.paused ? <SharingPaused /> : <Person loaderData={loaderData} />;
}

function Person({ loaderData }: { loaderData: Extract<Route.ComponentProps["loaderData"], { paused: false }> }) {
  const { profile, mine } = loaderData;
  const { theme: display } = useRootData();
  const doc = profile.themes[0]?.doc ?? paletteDoc(ACCOUNT_PALETTES[0]!);
  const joined = joinedText(profile.joined);
  return (
    <div className="theme-page wrap grid gap-10 py-8 sm:py-10">
      <header className="flex flex-wrap items-start gap-x-5 gap-y-4">
        <ByDevice mode={display === "system" ? null : display}>{(mode) => <Avatar handle={profile.handle} colors={doc.colors[mode]} size={84} />}</ByDevice>
        <div className="grid min-w-[14rem] flex-1 gap-1">
          <h1 className="serif text-[2rem] leading-tight break-words sm:text-[2.4rem]">{profile.display_name ?? profile.handle}</h1>
          <p className="text-[0.92rem] text-ink-3">
            {profile.display_name && <span className="break-all">{profile.handle}</span>}
            {profile.display_name && joined && " · "}
            {joined}
          </p>
          {profile.about && <p className="mt-1 max-w-[60ch] break-words text-ink-2">{profile.about}</p>}
        </div>
        {mine ? (
          <Link to="/app/account#public-profile" className="btn btn-ghost">
            Edit profile
          </Link>
        ) : (
          <ReportLink type="profile" id={profile.handle} />
        )}
      </header>

      <section aria-labelledby="themes-h" className="grid gap-4">
        <h2 id="themes-h" className="serif text-[1.6rem] leading-tight">
          Themes
        </h2>
        {profile.themes.length ? (
          <ul className="theme-cards">
            {profile.themes.map((t) => (
              <ThemeCard key={t.id} theme={t} by={false} />
            ))}
          </ul>
        ) : (
          <p className="text-ink-2">
            {mine ? (
              <>
                You haven't shared a theme yet.{" "}
                <Link to="/app/customize#your-themes" className="link tap-44 inline-block font-medium text-ink">
                  Your themes
                </Link>
              </>
            ) : (
              "No shared themes yet."
            )}
          </p>
        )}
      </section>

      {profile.lists.length > 0 && (
        <section aria-labelledby="lists-h" className="grid gap-4">
          <h2 id="lists-h" className="serif text-[1.6rem] leading-tight">
            Lists
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {profile.lists.map((l) => (
              <li key={l.id} className="card relative flex items-center gap-3 p-4">
                <Sticker name={formatSticker[l.format]} size={36} />
                <div className="min-w-0">
                  <Link to={`/l/${l.id}`} className="stretched-link font-semibold break-words">
                    {l.title}
                  </Link>
                  <p className="text-[0.85rem] text-ink-3">
                    {l.item_count} {l.item_count === 1 ? "item" : "items"}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
