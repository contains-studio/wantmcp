import { AppIconPicker } from "~/components/AppIconPicker";
import { Sticker, StickerHeading } from "~/components/Sticker";
import { saveAccountAppearance } from "~/lib/appearance.server";
import { afterChange } from "~/lib/prg.server";
import { ACCOUNT_PALETTES, accountSwatchStyle, isAccountTheme, isAppearanceMode, markPalette } from "~/themes/account";
import { data, Form, Link, redirect, useActionData, useFetcher, useNavigation } from "react-router";
import { useRootData } from "~/lib/hooks";
import { Field, Input, Select, Textarea } from "~/components/ui";
import { COUNTRIES, COUNTRY_CURRENCY, CURRENCIES } from "~/lib/locales";
import type { Route } from "./+types/account";
import { api, apiOptional, formError } from "~/lib/api.server";
import type { AccountTheme, AppearanceMode, AgentInfo, UserSelf } from "~/lib/types";
import { themesOn } from "~/lib/config.server";
import { meWithThemes } from "~/lib/theme-data";
import { Time } from "~/components/Time";
import { guestThemeOver, themeFormError } from "~/lib/themes.server";
import { isPluginWorkspace } from "~/lib/workspace.server";
import { requireUser } from "~/lib/auth.server";
import { assertSameOrigin, clearSessionCookie } from "~/lib/session.server";
import { ExaKeySection, Notifications, RoutineAgentsSection, TimeZoneSection, UrlsSection } from "~/components/AccountRoutines";
import { NotionSection } from "~/components/NotionSection";
import { getNotionStatus, NOTION_ACCOUNT_INTENTS, notionAccountAction } from "~/lib/notion.server";
import { kindFlag, routinesOn } from "~/lib/routines";
import { ACCOUNT_ROUTINE_INTENTS, accountRoutineAction, myEmailPrefs, myEndpoints, myExaKey, myRoutineAgents } from "~/lib/routines.server";

export function meta() {
  return [{ title: "Account · ShareList" }, { name: "robots", content: "noindex" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const me = await requireUser(request);
  // Where the request comes from (Cloudflare tells the Worker): when the person has no country yet, it is saved as theirs
  // with its currency, without asking (review E2: "Save to keep them" on an account already in use). They can change it.
  const cf = (request as unknown as { cf?: { country?: string } }).cf?.country ?? request.headers.get("cf-ipcountry");
  const country = cf && COUNTRIES.some(([c]) => c === cf) ? cf : null;
  let user = me;
  if (!me.country && country) {
    const currency = me.currency ?? COUNTRY_CURRENCY[country] ?? null;
    const saved = await api<typeof me>(request, "/me", { method: "PATCH", body: { country, currency } }).catch(() => null);
    user = { ...me, ...(saved ? meWithThemes(saved, themesOn(request)) : {}), country, currency };
  }
  // SPEC 13.6: account keys agents made with their own sign-up. Older API builds don't have the route: none.
  const [agentKeys, notionStatus] = await Promise.all([
    apiOptional<AgentInfo[]>(request, "/me/agent-keys").catch(() => null).then((r) => r ?? []),
    getNotionStatus(request),
  ]);
  const reqUrl = new URL(request.url);
  const notionParam = reqUrl.searchParams.get("notion");
  const notionErrParam = reqUrl.searchParams.get("notion_error");
  const oauthNotice =
    notionErrParam
      ? { kind: "error" as const, text: notionErrParam }
      : notionParam === "connected"
        ? { kind: "ok" as const, text: "Notion connected." }
        : null;
  // SPEC 20: keys, notifications and time zone, only once routines are launched for this person (20.14).
  const routines = routinesOn(me)
    ? await Promise.all([
        myExaKey(request, me),
        myRoutineAgents(request, me),
        myEmailPrefs(request),
        // SPEC 26.21.2: saved URLs, while sending a list's changes to a URL is launched for this person.
        kindFlag(routinesOn(me)?.kinds_visible, "list_changes") ? myEndpoints(request) : null,
      ]).then(([exaKey, routineAgents, prefs, urls]) => ({
        exaKey,
        routineAgents,
        prefs: prefs ?? { kinds: { routine_key: false, routine_unattended: true, routine_digest: true, routine_at_once: true }, email_hour: 8, follows: [] },
        urls,
      }))
    : null;
  return data({ user, agentKeys, routines, notionStatus, oauthNotice, pluginWorkspace: isPluginWorkspace(reqUrl) }, { headers: { "Cache-Control": "private, no-store" } });
}

async function act({ request }: Route.ActionArgs) {
  assertSameOrigin(request);
  const form = await request.formData();
  const intent = String(form.get("intent"));
  if (ACCOUNT_ROUTINE_INTENTS.has(intent)) {
    if (!routinesOn(await requireUser(request))) return data({ error: "Unknown action", intent }, 400);
    return accountRoutineAction(request, form);
  }
  if (NOTION_ACCOUNT_INTENTS.has(intent)) {
    await requireUser(request);
    return notionAccountAction(request, form);
  }
  try {
    if (intent === "appearance") {
      const palette = form.get("account_theme");
      const mode = form.get("appearance");
      const changes: Pick<UserSelf, "account_theme" | "appearance"> = {};
      if (palette !== null) {
        if (!isAccountTheme(palette)) return data({ intent, error: "Choose an available account theme." }, 400);
        changes.account_theme = palette;
      }
      if (mode !== null) {
        if (!isAppearanceMode(mode)) return data({ intent, error: "Choose an available display mode." }, 400);
        changes.appearance = mode;
      }
      if (!changes.account_theme && !changes.appearance) return data({ intent, error: "Choose an appearance to save." }, 400);
      if (!await saveAccountAppearance(request, changes)) {
        return data({ intent, error: "Your account couldn’t save that appearance yet. Try again." }, 503);
      }
      return data({ ok: true, intent }, changes.account_theme ? guestThemeOver(request) : {});
    }
    if (intent === "profile") {
      // One Save for the handle and what agents should know. The feature-email choice is made once, at sign-up.
      await api(request, "/me", {
        method: "PATCH",
        body: {
          handle: String(form.get("handle") ?? "").trim(),
          // No field writes bio any more: never send it, so saving can't clear one.
          country: String(form.get("country") ?? "") || null,
          currency: String(form.get("currency") ?? "") || null,
        },
      });
      return { ok: true, intent };
    }
    if (intent === "public-profile") {
      if (!themesOn(request)) return data({ error: "Unknown action", intent }, 400);
      await api(request, "/me", {
        method: "PATCH",
        body: {
          display_name: String(form.get("display_name") ?? "").trim() || null,
          about: String(form.get("about") ?? "").trim() || null,
          profile_public: form.get("profile_public") === "on",
          profile_lists: form.get("profile_lists") === "on",
        },
      });
      return { ok: true, intent };
    }
    if (intent === "bio") {
      // SPEC 12.2: the bio and where the person shops from. Only their own agents see it.
      await api(request, "/me", {
        method: "PATCH",
        body: {
          bio: String(form.get("bio") ?? "").trim(),
          country: String(form.get("country") ?? "") || null,
          currency: String(form.get("currency") ?? "") || null,
        },
      });
      return { ok: true, intent };
    }
    if (intent === "remove-agent-key") {
      await api(request, `/me/agent-keys/${encodeURIComponent(String(form.get("agent_id") ?? ""))}`, { method: "DELETE" });
      return { ok: true, intent };
    }
    if (intent === "delete") {
      if (String(form.get("confirm") ?? "").trim().toLowerCase() !== "delete my account") {
        return data({ error: "Type “delete my account” to confirm.", intent }, 400);
      }
      await api(request, "/me", { method: "DELETE" });
      return redirect("/?account=deleted", { headers: { "set-cookie": clearSessionCookie(request) } });
    }
  } catch (err) {
    // With themes on, the page speaks of a username, and a display name or an about can be refused.
    return data({ ...(themesOn(request) && (intent === "profile" || intent === "public-profile") ? themeFormError(err, intent) : formError(err)), intent }, 400);
  }
  return data({ error: "Unknown action", intent }, 400);
}

export default function Account({ loaderData }: Route.ComponentProps) {
  const { user, agentKeys, routines } = loaderData;
  const result = useActionData<typeof action>() as { ok?: boolean; error?: string; intent?: string } | undefined;
  const nav = useNavigation();
  // Themes and profiles: switched on here, and by the API for this person.
  const themes = useRootData().themes && user.prefs ? true : false;
  return (
    // The same grey page as the other app pages (review E3).
    <div className="bg-sunk">
      <div className="wrap grid max-w-2xl gap-6 py-8">
      <StickerHeading sticker="account" className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[2rem]">Account</StickerHeading>

      <Appearance />
      <AppIconPicker />

      {/* One form, one Save: who you are here, and what your agents should know. */}
      <section aria-labelledby="profile-h" className="card grid gap-4 p-5 sm:p-6">
        <h2 id="profile-h" className="text-xl font-semibold">
          You
        </h2>
        <div className="grid gap-1">
          <p className="label">Email</p>
          <p className="break-all text-ink-2">{user.email}</p>
          <p className="hint">{themes ? "Only you can see this. Everyone else sees your username." : "Only you can see this. Everyone else sees your handle."}</p>
        </div>
        <Form method="post" className="grid gap-4">
          <input type="hidden" name="intent" value="profile" />
          <label className="field">
            <span className="label">{themes ? "Username" : "Handle"}</span>
            <input id="handle" name="handle" required minLength={3} maxLength={40} pattern="[a-zA-Z0-9][a-zA-Z0-9\-]{2,39}" defaultValue={user.handle} className="input scroll-mt-28 font-mono" />
            <span className="hint">Shown on your lists and comments.{themes && " If you change it, links with the old one keep working for 90 days. After that, someone else can take it."}</span>
          </label>
          <div id="bio" className="grid scroll-mt-24 gap-4 border-t border-line pt-4">
            {/* What agents should know lives in Preferences, one place (SPEC 18.5, review E1). The API keeps bio; no page writes it. */}
            <p className="text-[0.92rem] text-ink-2">
              Sizes, stores you trust, when to ask you first: tell your agents in{" "}
              <Link to="/app/preferences" className="link font-medium text-ink">
                Preferences
              </Link>
              .
            </p>
            <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
              <Field label="Country">
                {(p) => (
                  <Select {...p} name="country" defaultValue={user.country ?? ""}>
                    <option value="">Not set</option>
                    {COUNTRIES.map(([code, name]) => (
                      <option key={code} value={code}>
                        {name}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="Currency">
                {(p) => (
                  <Select {...p} name="currency" defaultValue={user.currency ?? ""}>
                    <option value="">Not set</option>
                    {CURRENCIES.map(([code, name]) => (
                      <option key={code} value={code}>
                        {name}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
            </div>
          </div>
          <div aria-live="polite">
            {result?.intent === "profile" && result.error && <p className="form-error">{result.error}</p>}
            {result?.intent === "profile" && result.ok && <p className="form-ok">Saved.</p>}
          </div>
          <button className="btn btn-want w-fit" disabled={nav.state !== "idle"}>
            Save
          </button>
        </Form>
      </section>

      {themes && <PublicProfileSection user={user} result={result} busy={nav.state !== "idle"} />}

      {routines && (
        <>
          <ExaKeySection exaKey={routines.exaKey} />
          <RoutineAgentsSection agents={routines.routineAgents} />
          <Notifications prefs={routines.prefs} urls={routines.urls ?? []} />
          {routines.urls && <UrlsSection urls={routines.urls} fullEnabled={!!routinesOn(user)?.url?.full} />}
          <TimeZoneSection saved={user.time_zone ?? null} />
        </>
      )}

      {agentKeys.length > 0 && <AgentKeys keys={agentKeys} />}

      {loaderData.notionStatus && (
        <NotionSection status={loaderData.notionStatus} pluginWorkspace={loaderData.pluginWorkspace} oauthNotice={loaderData.oauthNotice} />
      )}


      <section className="card flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
        <p className="text-ink-2">Signed in on this browser.</p>
        <Form method="post" action="/logout">
          <button className="btn btn-ghost">Sign out</button>
        </Form>
      </section>

      {/* Quiet until asked for: the typed confirmation opens from a link-sized control. */}
      <details className="group px-1">
        <summary className="textlink-btn inline-flex min-h-11 items-center text-[0.9rem] text-danger">Delete account…</summary>
        <section aria-labelledby="del-h" className="mt-2 grid gap-3 rounded-[1.1rem] border border-danger/40 p-5 sm:p-6">
          <h2 id="del-h" className="text-lg font-semibold">
            Delete your account
          </h2>
          <p className="text-[0.9rem] text-ink-2">Deletes your account, your lists and your agents' access. This can't be undone.</p>
          <Form method="post" className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
            <input type="hidden" name="intent" value="delete" />
            <label className="field">
              <span className="label">Type “delete my account”</span>
              <input name="confirm" required autoComplete="off" className="input" />
            </label>
            <button className="btn btn-danger">Delete account</button>
            {result?.intent === "delete" && result.error && <p className="form-error sm:col-span-2">{result.error}</p>}
          </Form>
        </section>
      </details>
      </div>
    </div>
  );
}

/** What other people can see at /u/{username}: off until it is turned on here. */
function PublicProfileSection({ user, result, busy }: { user: UserSelf; result?: { ok?: boolean; error?: string; field?: string; intent?: string }; busy: boolean }) {
  const mine = result?.intent === "public-profile" ? result : undefined;
  return (
    <section id="public-profile" aria-labelledby="public-profile-h" className="card grid scroll-mt-24 gap-4 p-5 sm:p-6">
      <div>
        <h2 id="public-profile-h" className="text-xl font-semibold">
          Public profile
        </h2>
        <p className="hint mt-1">
          {user.profile_public ? (
            <>
              Anyone can see it at{" "}
              <Link to={`/u/${user.handle}`} className="link tap-44 inline-block font-medium text-ink">
                your profile
              </Link>
              .
            </>
          ) : (
            "Off: nobody else can open it."
          )}
        </p>
      </div>
      <Form method="post" preventScrollReset className="grid gap-4">
        <input type="hidden" name="intent" value="public-profile" />
        <Field label="Display name" hint="Shown with your username once your profile is on." error={mine?.field === "display_name" && mine.error}>
          {(p) => <Input {...p} name="display_name" maxLength={40} defaultValue={user.display_name ?? ""} autoComplete="off" />}
        </Field>
        <Field label="About" hint="Shown on your profile once it is on. No links." error={mine?.field === "about" && mine.error}>
          {(p) => <Textarea {...p} name="about" maxLength={200} rows={2} defaultValue={user.about ?? ""} />}
        </Field>
        <div className="grid gap-1">
          <label className="check">
            <input type="checkbox" name="profile_public" defaultChecked={user.profile_public === true} />
            Show my profile to anyone
          </label>
          <label className="check">
            <input type="checkbox" name="profile_lists" defaultChecked={user.profile_lists !== false} />
            Include my public lists
          </label>
        </div>
        <div aria-live="polite" className="empty:hidden">
          {mine?.error && !mine.field && <p className="form-error">{mine.error}</p>}
          {mine?.ok && <p className="form-ok">Saved.</p>}
        </div>
        <button className="btn w-fit" disabled={busy}>
          Save profile
        </button>
      </Form>
    </section>
  );
}

const DISPLAY_MODES: Array<[AppearanceMode, string]> = [
  ["system", "Match device"], ["light", "Light"], ["dark", "Dark"],
];

function Appearance() {
  const { theme, palette: rootPalette, themes } = useRootData();
  const fetcher = useFetcher<{ ok?: boolean; error?: string }>({ key: "account-appearance" });
  const result = useActionData<typeof action>() as { intent?: string; error?: string } | undefined;
  const pending = fetcher.state !== "idle";
  const preset = markPalette(fetcher.formData?.get("preset"));
  const pendingMode = preset?.mode ?? fetcher.formData?.get("appearance");
  const pendingPalette = preset?.theme ?? fetcher.formData?.get("account_theme");
  const mode = pending && isAppearanceMode(pendingMode) ? pendingMode : theme;
  // With a theme of one's own on, no palette is; saving the display mode alone must not pick one.
  const palette = pending && isAccountTheme(pendingPalette) ? pendingPalette : themes?.on ? null : rootPalette;
  const error = fetcher.data?.error ?? (result?.intent === "appearance" ? result.error : undefined);
  function save(field: "account_theme" | "appearance", value: AccountTheme | AppearanceMode) {
    fetcher.submit({ intent: "appearance", [field]: value }, { method: "post", flushSync: true });
  }
  return (
    <section aria-labelledby="appearance-h" className="card grid gap-4 p-5 sm:p-6">
      <div>
        <h2 id="appearance-h" className="text-xl font-semibold">Appearance</h2>
        <p className="hint mt-1">
          {themes ? "Your theme follows you across devices, and only you see it. Lists with a look of their own keep it." : "Your workspace colors follow you across devices. Shared lists keep their own layout and theme."}
        </p>
      </div>
      {themes && (
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {themes.on && (
            <span className="min-w-0 break-words">
              <strong className="font-semibold">{themes.on.name}</strong> is on.
            </span>
          )}
          <Link to="/app/customize" className="btn">
            Customize
          </Link>
        </p>
      )}
      <fetcher.Form method="post" className="grid gap-4" aria-busy={pending}>
        <input type="hidden" name="intent" value="appearance" />
        <fieldset disabled={pending}>
          <legend className="label mb-2">{themes ? "Your theme" : "Account theme"}</legend>
          <div className="account-palette-grid">
            {ACCOUNT_PALETTES.map((p) => (
              <label key={p.id} className="account-palette-option" style={accountSwatchStyle(p)}>
                <input type="radio" name="account_theme" value={p.id} checked={palette === p.id} onChange={() => save("account_theme", p.id)} />
                <span className="account-palette-sample" aria-hidden="true"><Sticker name={p.sticker} size={36} /></span>
                <span className="account-palette-name">{p.name}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset disabled={pending}>
          <legend className="label mb-1">Display mode</legend>
          <div className="account-modes">
            {DISPLAY_MODES.map(([value, label]) => (
              <label key={value}><input type="radio" name="appearance" value={value} checked={mode === value} onChange={() => save("appearance", value)} />{label}</label>
            ))}
          </div>
        </fieldset>
        <div aria-live="polite" className={error ? "form-error" : "sr-only"}>
          {pending ? "Saving appearance…" : error ?? (fetcher.data?.ok ? "Appearance saved." : "")}
        </div>
        <noscript><button className="btn w-fit">Save appearance</button></noscript>
      </fetcher.Form>
    </section>
  );
}

/** Agents that signed up with their own address and hold a key to this account (SPEC 13.6). Only when there are some. */
function AgentKeys({ keys }: { keys: AgentInfo[] }) {
  return (
    <section aria-labelledby="agent-keys-h" className="card grid gap-4 p-5 sm:p-6">
      <div>
        <h2 id="agent-keys-h" className="text-xl font-semibold">
          Agents with access to your account
        </h2>
        <p className="hint mt-1">They can work on every list you own. Remove one to cut it off at once.</p>
      </div>
      <ul className="grid gap-2">
        {keys.map((k) => (
          <li key={k.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-line p-3">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{k.name}</p>
              <p className="text-[0.8rem] text-ink-3">
                Added <Time ts={k.created_at} />
                {k.last_used_at && (
                  <>
                    {" "}
                    · last used <Time ts={k.last_used_at} />
                  </>
                )}
              </p>
            </div>
            <Form method="post" onSubmit={(e) => !confirm(`Remove ${k.name}? It loses access to your account and every list right away.`) && e.preventDefault()}>
              <input type="hidden" name="intent" value="remove-agent-key" />
              <input type="hidden" name="agent_id" value={k.id} />
              <button className="btn btn-danger btn-xs">
                Remove<span className="sr-only"> {k.name}</span>
              </button>
            </Form>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Without JavaScript, a change that worked is answered with a redirect back here (prg.server.ts), never re-posted. */
export async function action(args: Route.ActionArgs) {
  return afterChange(args.request, await act(args));
}
