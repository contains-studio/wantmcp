import { FooterCookies, GuideAnalytics } from "./components/GuideAnalytics";
import { useEffect, useState } from "react";
import { GuideArrival, useRememberRef } from "~/lib/ref";
import {
  data,
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  NavLink,
  Outlet,
  Scripts,
  ScrollRestoration,
  useFetchers,
  useLocation,
  useMatches,
  useNavigation,
  useRouteLoaderData,
} from "react-router";

import type { Route } from "./+types/root";
import "./app.css";
import "./stickerbook.css";
import "./cookie-preferences.css";
import { accountPalette, accountStyle, isAppearanceMode, isAccountTheme, markPalette } from "./themes/account";
import { StickerHeading } from "./components/Sticker";
import { MarkPalettePicker } from "./components/MarkPalettePicker";
import { BrandName, Wordmark } from "./components/Logo";
import { STYLESHEET_GUARD, useNonce } from "./lib/nonce";
import { feedbackAbout } from "./lib/feedback";
import { frameAppearance } from "./lib/exhibits";
import { getUser } from "./lib/auth.server";
import { guideTagFor, mcpUrl, siteOrigin, sourceUrl, themesOn, webAnalyticsToken } from "./lib/config.server";
import { BUILD_ID, forgetTarget, installBuildGuard, isHydrated, markHydrated, rememberTarget, takeLastErrorRef } from "./lib/build";
import { newRef } from "./lib/telemetry";
import { currentTrace } from "./lib/trace.server";
import { DEFAULT_ICON, ICON_COOKIE, iconFor } from "./lib/app-icon";
import { useRootData, type RootThemes } from "./lib/hooks";
import { clearGuestThemeCookie, clearNotKeptCookie, clearSessionCookie, getSessionToken, hasGuestThemeCookie, readCookie, readNotKept } from "./lib/session.server";
import { isBuiltin } from "./lib/theme-data";
import { guestTheme } from "./lib/themes.server";
import { paintTheme } from "./themes/theme-doc";

export async function loader({ request }: Route.LoaderArgs) {
  const user = await getUser(request);
  const t = readCookie(request, "wm_theme");
  const guestPalette = readCookie(request, "wm_palette");
  const palette = user?.account_theme ?? (isAccountTheme(guestPalette) ? guestPalette : "stickerbook");
  // An exhibit frame of an exploration is shown in the appearance its essay asks for; null on every other page.
  const theme = frameAppearance(new URL(request.url)) ?? user?.appearance ?? (isAppearanceMode(t) ? t : "system");
  // The cookie names a session the API no longer knows: drop it.
  const headers = new Headers(!user && getSessionToken(request) ? { "set-cookie": clearSessionCookie(request) } : undefined);
  // ref: this request's reference, shown if the page turns out to be an error page.
  const root = { user, now: Date.now(), icon: iconFor(readCookie(request, ICON_COOKIE)), theme, palette, mcpUrl: mcpUrl(), origin: siteOrigin(request), sourceUrl: sourceUrl(), ref: currentTrace()?.ref ?? null, analytics: webAnalyticsToken(), guideTag: guideTagFor(request) };
  // Nothing about account themes is in the page at all while they are off.
  if (!themesOn(request)) {
    // Themes were on once, and this browser still keeps one. /privacy no longer says so, so the cookie goes.
    if (hasGuestThemeCookie(request)) headers.append("set-cookie", clearGuestThemeCookie(request));
    return data(root as typeof root & { themes?: RootThemes }, { headers });
  }
  const guest = user ? null : await guestTheme(request);
  if (guest?.gone) headers.append("set-cookie", clearGuestThemeCookie(request));
  const notice = user ? readNotKept(request) : null;
  if (notice) headers.append("set-cookie", clearNotKeptCookie(request));
  const on = user ? (user.theme && !isBuiltin(user.theme) ? user.theme : null) : guest?.theme;
  const themes: RootThemes = { on: on ? { id: on.id, name: on.name, doc: on.doc } : null, guest: !!guest?.theme, ...(notice ? { notice } : {}) };
  return data({ ...root, themes }, { headers });
}

// Give browsers and link previews fresh URLs after the change from the tag to the handshake.
const ICON_VERSION = "sharelist-1";

export function Layout({ children }: { children: React.ReactNode }) {
  const root = useRouteLoaderData<typeof loader>("root");
  const icon = root?.icon ?? DEFAULT_ICON;
  const tabIcon = `/icons/${icon}.png?v=${ICON_VERSION}`;
  const pending = useFetchers().find((f) => f.key === "account-appearance" && f.state !== "idle")?.formData;
  const preset = markPalette(pending?.get("preset"));
  const mode = preset?.mode ?? pending?.get("appearance");
  const choice = preset?.theme ?? pending?.get("account_theme");
  const theme = isAppearanceMode(mode) ? mode : root?.theme ?? "system";
  const palette = accountPalette(isAccountTheme(choice) ? choice : root?.palette);
  // A theme of one's own is drawn instead of a palette, until a palette is picked.
  const own = isAccountTheme(choice) ? null : root?.themes?.on;
  const painted = own ? paintTheme(own.doc, theme) : null;
  const scheme = painted ? painted.scheme : theme === "system" ? undefined : theme;
  const bars = painted?.bars ?? { light: palette.light.paper, dark: palette.dark.paper };
  const nonce = useNonce();
  return (
    <html lang="en-US" data-theme={scheme} data-account-theme={painted ? "custom" : palette.id} style={painted ? painted.style : accountStyle(palette)}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        {theme === "system" ? (
          <>
            <meta name="theme-color" content={bars.light} media="(prefers-color-scheme: light)" />
            <meta name="theme-color" content={bars.dark} media="(prefers-color-scheme: dark)" />
          </>
        ) : <meta name="theme-color" content={bars[theme]} />}
        {/* Keep the existing Google and Bing verification tokens through the domain move.
            Ownership of the new property is verified separately in each webmaster console. */}
        <meta name="google-site-verification" content="UZ6RZPdhDFKDkPEAbnZqH5eClhRsC5hRH0LeuctUOD4" />
        <meta name="msvalidate.01" content="528C82300A827236857D5DECBAC7EB00" />
        {/* Before the stylesheets (an inline script after a pending stylesheet would run only once it had failed): reload
            once if one of ours is missing (a deploy's in-between moment). Rendered on both sides so <head> hydrates in
            order; the nonce exists on the server only, where the script runs. */}
        <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: STYLESHEET_GUARD }} />
        <Meta />
        <Links />
        {icon === DEFAULT_ICON && <link rel="icon" href={`/favicon.ico?v=${ICON_VERSION}`} sizes="16x16 32x32 48x48 64x64" />}
        <link rel="icon" type="image/png" href={tabIcon} sizes="180x180" />
        <link key={icon} rel="icon" href={`/icons/${icon}.svg?v=${ICON_VERSION}`} type="image/svg+xml" sizes="any" />
        <link rel="apple-touch-icon" href={tabIcon} sizes="180x180" />
      </head>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {children}
        <ScrollRestoration />
        <Scripts />
        <AnalyticsBeacon token={root?.analytics ?? null} />
      </body>
    </html>
  );
}


/** `minimal` (sign-in): the wordmark only, so the one thing on the page is the email field. */
function Header({ minimal = false }: { minimal?: boolean }) {
  const { user } = useRootData();
  const nav = useNavigation();
  const { pathname } = useLocation();
  // Signed-in top bar has three pillars: Lists (/app, Needs you, Activity, lists), Agents (/connect, Preferences, Routines),
  // and Account (/app/account). Each marks its own top-level link.
  const agentsOn =
    pathname.startsWith("/app/agents") ||
    pathname.startsWith("/app/preferences") ||
    pathname.startsWith("/app/skills") ||
    pathname.startsWith("/app/routines") ||
    pathname === "/connect" ||
    pathname.startsWith("/connect/");
  // How ShareList looks is part of Account.
  const accountToo = pathname.startsWith("/app/customize");
  const listsOn =
    ((pathname.startsWith("/app") && !pathname.startsWith("/app/account") && !accountToo && !agentsOn) || pathname.startsWith("/l/"));
  const onListPage = /^\/l\/[^/]+\/?$/.test(pathname);
  const navCls = ({ isActive }: { isActive: boolean }) =>
    `inline-flex min-h-11 items-center whitespace-nowrap px-1.5 text-[0.92rem] font-medium sm:px-3 ${isActive ? "text-ink underline decoration-1 underline-offset-[6px]" : "text-ink-2 hover:text-ink"}`;
  return (
    // A list page: the site header scrolls away with the page; the list's own bar takes the top (ListView's ListBar).
    <header className={`${onListPage ? "relative" : "sticky top-0"} z-30 border-b border-line bg-paper`}>
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-0.5 origin-left bg-want transition-transform duration-500 ${nav.state === "idle" ? "scale-x-0" : "scale-x-75"}`}
      />
      <div className="wrap flex h-16 items-center gap-1 sm:gap-2">
        <div className="header-brand flex min-w-0 flex-1 items-center">
          <MarkPalettePicker />
          <Link to={user ? "/app" : "/"} className="brand-home flex min-h-11 items-center rounded-md" aria-label={user ? "ShareList, your lists" : "ShareList, home"}>
            <BrandName />
          </Link>
        </div>
        {!minimal && (
        <>
        <nav aria-label="Main" className="flex flex-none items-center gap-0.5 sm:gap-1">
          {user ? (
            <>
              <Link to="/app" className={navCls({ isActive: listsOn })} aria-current={listsOn ? (pathname === "/app" || pathname === "/app/" ? "page" : "true") : undefined}>
                Lists
              </Link>
              <Link
                to="/app/agents"
                className={navCls({ isActive: agentsOn })}
                aria-current={agentsOn ? (pathname === "/app/agents" ? "page" : "true") : undefined}
              >
                Agents
              </Link>
              {accountToo ? (
                <Link to="/app/account" className={navCls({ isActive: true })} aria-current="true">
                  Account
                </Link>
              ) : (
                <NavLink to="/app/account" className={navCls}>
                  Account
                </NavLink>
              )}
            </>
          ) : (
            <>
              <NavLink to="/connect" className={navCls}>
                Connect
              </NavLink>
              {/* On a list's address, signing in comes back to it (an invited person lands on the invitation). */}
              <NavLink to={onListPage ? `/login?next=${encodeURIComponent(pathname)}` : "/login"} className={navCls}>
                Sign in
              </NavLink>
            </>
          )}
        </nav>
        {!user && (
          // From 640px up; on phones the page's own "Start a list" is the primary.
          <Link to="/login?next=/app/new" className="ml-1 hidden flex-none whitespace-nowrap rounded-xl bg-want px-4 py-2 text-[0.88rem] font-semibold text-want-ink sm:inline-flex">
            Start a list
          </Link>
        )}
        </>
        )}
      </div>
    </header>
  );
}

function Footer() {
  const { sourceUrl } = useRootData();
  // The page the person was on, as a page name only (feedbackAbout drops tokens, ids and query strings).
  const about = feedbackAbout(useLocation().pathname);
  return (
    <footer className="mt-16 flex-1 border-t border-line bg-sunk">
      <div className="wrap flex flex-col gap-4 py-10 text-[0.88rem] text-ink-3 sm:flex-row sm:items-center sm:justify-between">
        <Wordmark />
        {/* Keep the preference control reachable after the banner has gone. */}
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-3.5 gap-y-0 sm:gap-x-6">
          <Link to="/connect" className="link footer-link">Connect</Link>
          <Link to="/for" className="link footer-link">Ideas</Link>
          <Link to="/privacy" className="link footer-link">Privacy</Link>
          <Link to="/terms" className="link footer-link">Terms</Link>
          <Link to={about && about !== "/feedback" ? `/feedback?from=${encodeURIComponent(about)}` : "/feedback"} className="link footer-link">Feedback</Link>
          <FooterCookies />
        </nav>
      </div>
      {/* The source link sits with the small print. */}
      <p className="wrap -mt-4 pb-8 text-[0.72rem] text-ink-3">
        <Link to="/about" className="link">
          About
        </Link>
        .{" "}
        {sourceUrl && (
          <>
            <a href={sourceUrl} className="link">
              Source code
            </a>{" "}
            (MIT).{" "}
          </>
        )}
        {/* SPEC 24.3: for people building on ShareList, with the source link rather than among the five. */}
        <Link to="/developers" className="link">
          Build with ShareList
        </Link>
        .{" "}
        <Link to="/explorations" className="link">
          Explorations
        </Link>
        .{" "}
        Logos are their owners' trademarks; ShareList isn't affiliated with them.
      </p>
    </footer>
  );
}

/**
 * Cloudflare Web Analytics: counts page views without cookies. Loaded only when the token is set
 * and only on pages that opt in with `handle.analytics` (never /app, sign-in, settings, private
 * lists or anything with a key on screen). `spa: false` because the script keeps hooking history after
 * the tag is removed, which would count client-side navigations onto those pages.
 */
function AnalyticsBeacon({ token }: { token: string | null }) {
  const matches = useMatches();
  const leaf = matches.at(-1);
  const opt = (leaf?.handle as { analytics?: boolean | ((data: unknown) => boolean) } | undefined)?.analytics;
  const allowed = typeof opt === "function" ? opt(leaf?.loaderData) : opt === true;
  if (!token || !allowed) return null;
  return <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon={JSON.stringify({ token, spa: false })} />;
}

/** See app/lib/build.ts: keeps a tab that was open across a deploy off the error page. */
function BuildGuard() {
  const navigation = useNavigation();
  useEffect(() => {
    installBuildGuard();
    markHydrated();
  }, []);
  useEffect(() => {
    const to = navigation.location;
    if (navigation.state === "loading" && to) rememberTarget(to.pathname + to.search + to.hash);
    else if (navigation.state === "idle") forgetTarget();
  }, [navigation.state, navigation.location]);
  return null;
}

export default function App() {
  const arrival = useRememberRef();
  // Sign-in shows no navigation or footer: nothing to do there but sign in.
  const minimal = useMatches().at(-1)?.id === "routes/login";
  const notice = useRootData().themes?.notice;
  const page = <Outlet key="page" />;
  return (
    <>
      <Header minimal={minimal} />
      <GuideArrival.Provider value={arrival}>
        <GuideAnalytics />
        <main id="main" tabIndex={-1}>
          {/* Alone when there is no notice, so the ids React gives a page (useId counts siblings) stay as they were; keyed, so
              the page keeps its state when a notice goes. */}
          {notice
            ? [
                <div key="notice" className="wrap pt-5">
                  <p role="alert" className="card p-4">
                    {notice}
                  </p>
                </div>,
                page,
              ]
            : page}
        </main>
      </GuideArrival.Provider>
      {!minimal && <Footer />}
      <BuildGuard />
    </>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let status = 500;
  let title = "Something went wrong";
  let details = "Try again in a moment.";
  if (isRouteErrorResponse(error)) {
    status = error.status;
    if (status === 404) {
      title = "Nothing here";
      details = "This page doesn't exist, or it isn't shared with you.";
    } else if (status === 503) {
      title = "We can't reach the API";
      details = typeof error.data === "string" ? error.data : details;
    }
  } else if (import.meta.env.DEV && error instanceof Error) {
    details = error.message;
  }
  const ref = useErrorRef(status, error);
  const me = useRouteLoaderData<typeof loader>("root")?.user ?? null;
  const signedIn = !!me;
  const here = useLocation().pathname;
  // A list's address (the list, or its settings) for someone signed in: it isn't shared with this account. Someone
  // invited at another address opens it from that email (owner's report, 29 Nov 2026). Their own address, to them only.
  const listAddress = /^\/(l\/[^/]+|app\/lists\/[^/]+\/settings)\/?$/.test(here);
  const otherAccount = status === 404 && signedIn && listAddress;
  return (
    <>
      <title>{`${title} · ShareList`}</title>
      <meta name="robots" content="noindex" />
      <Header />
      <main id="main" className="wrap py-24">
        <p className="eyebrow">Error {status}</p>
        <StickerHeading sticker="search-lists" className="serif mt-2 text-[2.5rem] leading-tight sm:text-[3rem]">{title}</StickerHeading>
        <p className="mt-4 max-w-prose text-ink-2">{details}</p>
        {otherAccount && me?.email && (
          <p className="mt-2 max-w-prose break-words text-ink-2">
            It isn't shared with <strong className="font-semibold text-ink">{me.email}</strong>, the account you're signed in to. If you were invited at
            another address, open the invitation from the link in that email.
          </p>
        )}
        {status >= 500 && ref && (
          <p className="mt-3 text-[0.9rem] text-ink-3">
            Reference: <code className="font-semibold text-ink">{ref}</code>
          </p>
        )}
        {/* Full page loads, not client-side route changes: after a deploy the open tab may hold an old build. */}
        {/* A list link for someone signed out is most likely a private list of theirs: signing in comes first, back to it
            (owner's iPhone review, PR #4). */}
        {status === 404 && !signedIn && here.startsWith("/l/") ? (
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={`/login?next=${encodeURIComponent(here)}`} className="btn btn-want">
              Sign in
            </a>
            <a href="/login?next=/app/new" className="btn">
              Start a list
            </a>
          </div>
        ) : otherAccount ? (
          // Signed in already: no "Sign in", and starting a new list isn't what they came for. Back to their own lists.
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="/app" className="btn btn-want">
              Your lists
            </a>
          </div>
        ) : status === 404 ? (
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={signedIn ? "/app/new" : "/login?next=/app/new"} className="btn btn-want">
              Start a list
            </a>
            {signedIn ? (
              <a href="/app" className="btn">
                Your lists
              </a>
            ) : (
              // A private list someone was sent looks like this page: signing in may be all it takes.
              <a href={`/login?next=${encodeURIComponent(here)}`} className="btn">
                Sign in
              </a>
            )}
          </div>
        ) : (
          <a href="/" className="btn mt-8">
            Go home
          </a>
        )}
      </main>
      <Footer />
      <RecoverOnce active={status >= 500} />
    </>
  );
}

/**
 * The reference shown on an error page, so a screenshot can be matched to a log line.
 * - The server's error page: the reference of the request that rendered it (the Worker logged it).
 * - A failed data load during navigation: the reference of that response (the Worker logged it).
 * - An error that only happened in the browser: a new reference, reported once to /telemetry/error.
 */
function useErrorRef(status: number, error: unknown): string | null {
  const root = useRouteLoaderData<typeof loader>("root");
  const matches = useMatches();
  const [ref, setRef] = useState<string | null>(root?.ref ?? null);
  useEffect(() => {
    if (!isHydrated()) return; // the server rendered this error page and logged it
    if (status < 500) return; // 4xx is a routine answer, not a fault
    const fromServer = takeLastErrorRef();
    if (fromServer) {
      setRef(fromServer);
      return;
    }
    const r = newRef();
    setRef(r);
    const body = JSON.stringify({
      ref: r,
      route: location.pathname,
      status,
      name: error instanceof Error ? error.name : isRouteErrorResponse(error) ? "RouteErrorResponse" : "Error",
      build: BUILD_ID,
    });
    try {
      navigator.sendBeacon?.("/telemetry/error", new Blob([body], { type: "application/json" })) ||
        fetch("/telemetry/error", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true });
    } catch {
      // Reporting is best effort.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matches.at(-1)?.id]);
  return ref;
}

/**
 * A tab that was open across a deploy can fail on its next client-side navigation or background refresh,
 * because the build it loaded no longer matches the server. Reload the document once to pick up the
 * current build. Guarded by a timestamp so a real server error cannot cause a reload loop.
 */
function RecoverOnce({ active }: { active: boolean }) {
  useEffect(() => {
    if (!active) return;
    try {
      const key = "wm_recovered_at";
      const last = Number(window.sessionStorage.getItem(key) ?? 0);
      if (Date.now() - last > 60_000) {
        window.sessionStorage.setItem(key, String(Date.now()));
        window.location.reload();
      }
    } catch {
      // sessionStorage unavailable: leave the error page as it is.
    }
  }, [active]);
  return null;
}
