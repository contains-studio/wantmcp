/**
 * /app/customize: how ShareList looks for the person signed in. They tell their agent what they'd like and watch it happen
 * here; every theme they have is below. Every control is a plain form, so all of it works without JavaScript; with it,
 * the page asks for a stamp of the theme every two seconds (ThemeWatch) and redraws in place when an agent changes it.
 */
import { data, Form, Link, redirect, useActionData, useRevalidator } from "react-router";
import { useEffect, useRef, useState } from "react";
import type { Route } from "./+types/customize";
import { CopyButton } from "~/components/CopyButton";
import { StickerHeading } from "~/components/Sticker";
import { PromptText, Send, ThemeChange, useOnce, useOutcome } from "~/components/ThemeForms";
import { ThemePreview, ThemeTile } from "~/components/ThemePreview";
import { Time } from "~/components/Time";
import { Field, Input, Select } from "~/components/ui";
import { api, ApiError } from "~/lib/api.server";
import { requireUser } from "~/lib/auth.server";
import { checkBuild, isStale } from "~/lib/build";
import { siteOrigin } from "~/lib/config.server";
import { customizePrompt, EXAMPLE_ASKS } from "~/lib/customize-prompt";
import { useRootData } from "~/lib/hooks";
import { afterChange } from "~/lib/prg.server";
import { askedOnPage } from "~/lib/same-origin";
import { assertSameOrigin } from "~/lib/session.server";
import { libraryThemes, themePath, themeStamp, type LibraryTheme } from "~/lib/theme-data";
import { guestThemeOver, hasThemes, notFound, requireThemes, themeFormError } from "~/lib/themes.server";
import { cannotShare, refusedShare, type ThemeField } from "~/lib/theme-errors";
import type { AgentInfo, Theme, ThemeInput } from "~/lib/types";
import { accountPalette } from "~/themes/account";
import { resolveLook } from "~/themes/catalogue.server";
import { isHex, type Tint } from "~/themes/custom";
import { isThemeId, paletteDoc, themeDoc, themeFromColor } from "~/themes/theme-doc";

const PRIVATE = { "Cache-Control": "private, no-store" };

export function meta() {
  return [{ title: "Customize · ShareList" }, { name: "robots", content: "noindex" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  requireThemes(request);
  const url = new URL(request.url);
  // Words for the prompt come from this page's own form. From anywhere else they are someone else's words, about to be
  // pasted to this person's agent as theirs: off with them, before signing in can carry them along.
  if (url.searchParams.has("ask") && !askedOnPage(request, url.pathname.replace(/\.data$/, ""))) {
    url.searchParams.delete("ask");
    throw redirect(url.pathname.replace(/\.data$/, "") + url.search, { headers: PRIVATE });
  }
  const user = await requireUser(request);
  if (!hasThemes(request, user)) throw notFound();
  const [found, agents] = await Promise.all([api<unknown>(request, "/me/themes"), api<AgentInfo[]>(request, "/me/agents").catch(() => null)]);
  const library = libraryThemes(found);
  // An example's button sends its own words; the field beside them sends what is typed.
  const ask = (url.searchParams.get("ask") ?? "").slice(0, 300);
  const palette = accountPalette(user.account_theme);
  const looks = Object.entries(user.prefs?.new_list_looks ?? {}).flatMap(([format, slug]) =>
    (format === "shopping" || format === "tasks" || format === "research") && typeof slug === "string" && slug ? [`${FORMAT_NAMES[format]}: ${resolveLook(slug, format).template.name}`] : [],
  );
  return data(
    {
      ask, library, looks, noAgent: agents?.length === 0,
      // What is on under a theme: deleting the theme that is on goes back to this.
      under: palette.id === "stickerbook" ? null : palette.name,
      handle: user.handle, origin: siteOrigin(request), stamp: themeStamp(user),
      on: user.theme ?? null, undo: user.theme_can_undo === true, by: user.theme_changed_by ?? null, using: user.theme_changed_with ?? null, at: user.theme_changed_at ?? null, doc: user.theme?.doc ?? paletteDoc(palette), standard: !user.theme && palette.id === "stickerbook",
      startPage: user.prefs?.start_page ?? "lists",
      // Switched on, but not something this site can draw: said, never drawn.
      unreadable: library.find((t) => t.active && !t.doc)?.name ?? null,
    },
    { headers: PRIVATE },
  );
}
const FORMAT_NAMES = { shopping: "Shopping", tasks: "Tasks", research: "Research" } as const;

const FACE_NAMES = { default: "Standard", serif: "Serif", rounded: "Rounded", mono: "Typewriter" } as const;
const TINTS = { none: "White", soft: "A hint of it", rich: "Full of it" } as const;
const RADIUS_NAMES = { sharp: "Sharp", soft: "Soft", round: "Round" } as const;
const CARD_NAMES = { raised: "Raised", flat: "Flat", outlined: "Outlined" } as const;
const START_PAGES = { lists: "Lists", needs_you: "Needs you", activity: "Activity" } as const;
const pick = <T extends string>(v: FormDataEntryValue | null, of: Record<T, string>, or: NoInfer<T>): T => (typeof v === "string" && Object.hasOwn(of, v) ? (v as T) : or);

/** The "Start from a color" fields as the API takes them. */
function colorInput(form: FormData): ThemeInput | null {
  const accent = form.get("accent");
  if (!isHex(accent)) return null;
  const face = pick(form.get("face"), FACE_NAMES, "default");
  return themeFromColor(accent.toLowerCase(), pick(form.get("tint"), TINTS, "soft") as Tint, { display: face, body: face === "serif" ? "default" : face }, {
    radius: pick(form.get("radius"), RADIUS_NAMES, "soft"), card: pick(form.get("card"), CARD_NAMES, "raised"),
  });
}

type Result = {
  ok?: true; intent: string; id?: string; error?: string; field?: ThemeField; said?: string;
  /** Sharing was refused for a reason the page can say in place of the button. */
  cannot?: LibraryTheme["cannot_share"];
  /** Different for every answer: the same words again are new words to a screen reader. */
  nth?: string;
};

async function act(request: Request): Promise<Result | ReturnType<typeof data<Result>>> {
  assertSameOrigin(request);
  requireThemes(request);
  const user = await requireUser(request);
  if (!hasThemes(request, user)) throw notFound();
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  const id = String(form.get("id") ?? "");
  const at = id ? { intent, id } : { intent };
  try {
    if (intent === "color") {
      const theme = colorInput(form);
      if (!theme) return data({ ...at, error: "Choose a color first." }, 400);
      const made = await api<{ theme?: Partial<Theme> }>(request, "/me/themes", { method: "POST", body: { name: String(form.get("name") ?? "").trim() || "My color", theme } });
      // Colors the person didn't choose move all the time; only their own is worth a word, in the mode they see.
      const got = themeDoc(made.theme?.doc)?.colors[user.appearance === "dark" ? "dark" : "light"].accent;
      const moved = got !== undefined && got !== String(form.get("accent")).toLowerCase();
      return data<Result>({ ok: true, ...at, said: moved ? "Your theme is on. We changed your color a little so words stay readable." : "Your theme is on." }, guestThemeOver(request));
    }
    if (intent === "prefs") {
      const prefs = form.has("clear_looks") ? { new_list_looks: null } : { start_page: pick(form.get("start_page"), START_PAGES, "lists") };
      await api(request, "/me", { method: "PATCH", body: { prefs } });
      return { ok: true, ...at, said: "Saved." };
    }
    if (!isThemeId(id)) return data({ ...at, error: "Choose a theme first." }, 400);
    if (intent === "switch") {
      await api(request, "/me", { method: "PATCH", body: { active_theme_id: id } });
      return data<Result>({ ok: true, ...at }, guestThemeOver(request));
    }
    if (intent === "rename") {
      await api(request, `/me/themes/${id}`, { method: "PATCH", body: { name: String(form.get("name") ?? "").trim(), description: String(form.get("description") ?? "").trim() || null } });
      return { ok: true, ...at, said: "Saved." };
    }
    if (intent === "publish" || intent === "unpublish") {
      await api(request, `/me/themes/${id}/${intent}`, { method: "POST", body: {} });
      return { ok: true, ...at, said: intent === "publish" ? "Anyone can use it now." : "Only you can see it now." };
    }
    if (intent === "delete") {
      await api(request, `/me/themes/${id}`, { method: "DELETE" });
      return { ok: true, ...at };
    }
  } catch (err) {
    const cannot = intent === "publish" && err instanceof ApiError ? refusedShare(err) : null;
    return data({ ...at, ...themeFormError(err, intent), ...(cannot ? { cannot } : {}) }, cannot ? 403 : err instanceof ApiError && err.status === 409 ? 409 : 400);
  }
  return data({ ...at, error: "Unknown action" }, 400);
}

/** After a refusal the page keeps its data, except when the theme changed under it: then it shows what it is now. */
export const shouldRevalidate = ({ actionStatus, defaultShouldRevalidate }: { actionStatus?: number; defaultShouldRevalidate: boolean }) => actionStatus === 409 || actionStatus === 403 || defaultShouldRevalidate;

export async function action({ request }: Route.ActionArgs) {
  const result = await act(request);
  const answer = "intent" in result ? result : result.data;
  const { id, intent } = answer;
  answer.nth = crypto.randomUUID();
  return afterChange(request, result, id && intent !== "delete" ? id : null);
}

const EVERY = 2_000;
/**
 * Asks for the theme's stamp while the page is in front, and reloads the page's data in place when it changes: scroll,
 * focus and half-typed words stay as they are. Failures wait longer each time, up to a minute.
 */
function useThemeWatch(stamp: string) {
  const { revalidate } = useRevalidator();
  const seen = useRef(stamp);
  const reload = useRef(revalidate);
  useEffect(() => {
    seen.current = stamp;
    reload.current = revalidate;
  }, [stamp, revalidate]);
  useEffect(() => {
    let stopped = false, asking = false, delay = EVERY;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const next = () => {
      clearTimeout(timer);
      if (!stopped && document.visibilityState === "visible") timer = setTimeout(ask, delay);
    };
    async function ask() {
      if (stopped || asking) return;
      asking = true;
      try {
        const res = await fetch("/app/customize/state", { headers: { accept: "application/json" } });
        checkBuild(res);
        if (isStale()) stopped = true;
        else if (!res.ok) throw new Error(`state ${res.status}`);
        else {
          const { stamp: now } = (await res.json()) as { stamp: string | null };
          if (now === null) stopped = true;
          else if (now !== seen.current) await reload.current().catch(() => {});
          delay = EVERY;
        }
      } catch {
        delay = Math.min(delay * 2, 60_000);
      }
      asking = false;
      next();
    }
    const shown = () => {
      clearTimeout(timer);
      if (document.visibilityState === "visible") ask();
    };
    next();
    document.addEventListener("visibilitychange", shown);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", shown);
    };
  }, []);
}

export default function Customize({ loaderData }: Route.ComponentProps) {
  const { on, undo, at, doc, standard, library, unreadable, stamp, startPage, looks } = loaderData;
  const result = useActionData<typeof action>() as Result | undefined;
  const once = useOnce();
  useThemeWatch(stamp);
  const name = on?.name ?? "The standard look";
  const outcome = useOutcome({ on: name, stamp, failed: !!result?.error });
  const byAgent = loaderData.by === "agent" ? (loaderData.using ?? "Your agent") : null;
  const says = (intent: string) => (result?.intent === intent && !result.id ? result : undefined);
  return (
    <div className="theme-page wrap grid gap-8 py-8 sm:gap-10 sm:py-10">
      <header className="grid gap-4">
        <StickerHeading sticker="layouts-themes" className="serif text-[2.1rem] leading-tight sm:text-[2.6rem]">
          Make ShareList yours
        </StickerHeading>
        {/* Always here, so a screen reader hears what is put into it. Keyed by the state it speaks of: the same words
            about a second change are new words. */}
        <div aria-live="polite" className="grid gap-3 empty:hidden" data-testid="theme-said">
          {outcome?.text && (
            <p key={`said-${stamp}`} className="form-ok w-fit max-w-full break-words" tabIndex={-1} data-answer={outcome.intent === "switch" ? undefined : ""}>
              {outcome.text}
            </p>
          )}
          {byAgent && undo && (
            <div key={`by-${stamp}`} className="card flex flex-wrap items-center gap-x-4 gap-y-2 p-3 pl-4" data-testid="agent-changed">
              <p className="mr-auto min-w-0 break-words">
                <strong className="font-semibold">{byAgent}</strong> changed your theme to {unreadable ?? (on ? on.name : "the standard look")}.
              </p>
              <ThemeChange intent="undo">Undo</ThemeChange>
            </div>
          )}
        </div>
      </header>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-10">
        <TellYourAgent ask={loaderData.ask} noAgent={loaderData.noAgent} />

        <section aria-labelledby="now-h" className="grid min-w-0 gap-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <div className="mr-auto min-w-0">
              <h2 id="now-h" className="serif text-[1.5rem] leading-tight break-words" data-testid="theme-on">
                {name}
              </h2>
              <p className="text-[0.88rem] text-ink-3">
                On now
                {at && (
                  <>
                    {byAgent ? `, by ${byAgent} ` : ", changed "}
                    <Time ts={at} />
                  </>
                )}
              </p>
            </div>
            {/* The banner above has its own Undo right after an agent's change. */}
            {undo && !byAgent && <ThemeChange intent="undo">Undo</ThemeChange>}
            {(!standard || unreadable) && (
              <ThemeChange intent="reset" className="btn btn-ghost">
                Back to the standard look
              </ThemeChange>
            )}
          </div>
          {unreadable && <p className="form-error">{unreadable} is on, but it can't be drawn here. You see the standard look instead.</p>}
          <div className="grid gap-4 min-[720px]:grid-cols-2">
            {(["light", "dark"] as const).map((mode) => (
              <figure key={mode} className="grid min-w-0 content-start gap-1.5">
                <ThemePreview doc={doc} mode={mode} name={name} />
                <figcaption className="text-[0.85rem] text-ink-3">{mode === "light" ? "Light" : "Dark"}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      </div>

      <section id="your-themes" aria-labelledby="library-h" className="grid gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="library-h" className="serif text-[1.6rem] leading-tight">
            Your themes
          </h2>
          <Link to="/themes/community" className="link tap-44 font-medium">
            More themes
          </Link>
        </div>
        {library.length ? (
          <ul className="theme-cards">
            {library.map((t) => (
              <LibraryCard key={t.id} theme={t} handle={loaderData.handle} origin={loaderData.origin} under={loaderData.under} result={result?.id === t.id ? result : undefined} switched={outcome?.intent === "switch"} once={once} />
            ))}
          </ul>
        ) : (
          <p className="text-ink-2">Themes you or your agent make are kept here.</p>
        )}
      </section>

      <FromColor result={says("color")} once={once} />

      <section aria-labelledby="opens-h" className="card grid gap-3 p-5 sm:max-w-xl sm:p-6">
        <h2 id="opens-h" className="text-xl font-semibold">
          Where ShareList opens
        </h2>
        <Form method="post" preventScrollReset className="flex flex-wrap items-end gap-2" onSubmit={once.onSubmit}>
          <input type="hidden" name="intent" value="prefs" />
          <Field label="First page" className="min-w-[12rem] flex-1">
            {(p) => (
              <Select {...p} key={startPage} name="start_page" defaultValue={startPage}>
                {Object.entries(START_PAGES).map(([v, label]) => (
                  <option key={v} value={v}>
                    {label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Send busy={once.busy}>Save</Send>
        </Form>
        {looks.length > 0 && (
          <Form method="post" preventScrollReset className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-3" onSubmit={once.onSubmit}>
            <input type="hidden" name="intent" value="prefs" />
            <p className="mr-auto text-[0.92rem] text-ink-2">New lists start with {looks.join(", ")}.</p>
            <Send busy={once.busy} name="clear_looks" value="1" className="btn-quiet">
              Use the standard ones
            </Send>
          </Form>
        )}
        <Said result={says("prefs")} />
      </section>
    </div>
  );
}

function Said({ result }: { result?: Result }) {
  return (
    <div aria-live="polite" className="empty:hidden">
      {result?.error && !result.field && (
        <p key={result.nth} className="form-error">
          {result.error}
        </p>
      )}
      {result?.ok && result.said && (
        <p key={result.nth} className="form-ok" tabIndex={-1} data-answer="">
          {result.said}
        </p>
      )}
    </div>
  );
}

function TellYourAgent({ ask, noAgent }: { ask: string; noAgent: boolean }) {
  const { mcpUrl } = useRootData();
  const [words, setWords] = useState(ask);
  return (
    <section aria-labelledby="tell-h" className="book-panel book-lilac grid min-w-0 gap-4">
      <div className="grid gap-1">
        <h2 id="tell-h" className="serif text-[1.5rem] leading-tight">
          Tell your agent
        </h2>
        <p className="text-ink-2">Say how you want it to look, then paste this to your agent. It changes here while you watch.</p>
      </div>
      <Form method="get" preventScrollReset className="flex flex-wrap items-end gap-2" onSubmit={(e) => e.preventDefault()}>
        <Field label="Make ShareList look like" className="min-w-[12rem] flex-1">
          {(p) => <Input {...p} name="ask" value={words} onChange={(e) => setWords(e.target.value)} maxLength={300} autoComplete="off" placeholder={EXAMPLE_ASKS[0]} />}
        </Field>
        <noscript>
          <button className="btn">Fill it in</button>
        </noscript>
      </Form>
      <Form method="get" preventScrollReset aria-label="Examples" className="flex flex-wrap gap-2">
        {EXAMPLE_ASKS.map((e) => (
          <button
            key={e}
            name="ask"
            value={e}
            className="btn btn-ghost btn-sm"
            onClick={(ev) => {
              ev.preventDefault();
              setWords(e);
            }}
          >
            {e}
          </button>
        ))}
      </Form>
      <PromptText text={customizePrompt(mcpUrl, words)} primary />
      {noAgent && (
        <p className="text-[0.92rem] text-ink-2">
          No agent connected yet?{" "}
          <Link to="/connect" className="link tap-44 inline-block font-medium text-ink">
            Connect one
          </Link>
        </p>
      )}
    </section>
  );
}

type Once = ReturnType<typeof useOnce>;

function LibraryCard({ theme: t, handle, origin, under, result, switched, once: { busy, onSubmit } }: { theme: LibraryTheme; handle: string; origin: string; under: string | null; result?: Result; switched: boolean; once: Once }) {
  const isPublic = t.visibility === "public" && !!t.slug;
  // Without JavaScript an answer from inside is a new page: open where it happened.
  const [open, setOpen] = useState(!!result?.field || result?.intent === "publish");
  // The page's own data is asked for again after a refusal, so it has the reason too, until an agent changes the theme.
  const cannot = t.cannot_share;
  const path = themePath({ slug: t.slug ?? "", author: { handle } });
  const facts = [t.made_by === "agent" ? `Made with ${t.made_with ?? "an agent"}` : null, isPublic ? (t.install_count ? `Shared, ${t.install_count.toLocaleString("en-US")} using it` : "Shared") : null].filter(Boolean);
  const hidden = (intent: string) => (
    <>
      <input type="hidden" name="intent" value={intent} />
      <input type="hidden" name="id" value={t.id} />
    </>
  );
  return (
    <li id={t.id} className="card grid content-start overflow-hidden" data-theme-card={t.name}>
      {t.doc ? <ThemeTile doc={t.doc} className="h-28" /> : <p className="grid h-28 place-items-center bg-sunk p-4 text-center text-[0.88rem] text-ink-2">This theme can't be drawn here.</p>}
      <div className="grid gap-3 border-t border-line p-3.5">
        <div className="grid gap-0.5">
          <h3 className="leading-snug font-semibold break-words">{t.name}</h3>
          {t.description && <p className="text-[0.88rem] break-words text-ink-2">{t.description}</p>}
          {facts.length > 0 && <p className="text-[0.85rem] break-words text-ink-3">{facts.join(" · ")}</p>}
          {t.source && (
            <p className="text-[0.85rem] break-words text-ink-3">
              Based on{" "}
              {t.source.available ? (
                <Link to={`/t/${t.source.id}`} className="link tap-44 inline-block">
                  {t.source.name}
                </Link>
              ) : (
                t.source.name
              )}
              {t.source.author_handle && ` by ${t.source.author_handle}`}
            </p>
          )}
        </div>
        <div className="flex min-h-11 flex-wrap items-center gap-2">
          {t.active ? (
            <p className="mr-auto font-semibold text-want" tabIndex={-1} data-answer={switched && result?.id === t.id ? "" : undefined}>
              On now
            </p>
          ) : (
            <Form method="post" preventScrollReset className="mr-auto" onSubmit={onSubmit}>
              {hidden("switch")}
              <Send busy={busy} unavailable={!t.doc}>
                Use<span className="sr-only"> {t.name}</span>
              </Send>
            </Form>
          )}
        </div>
        {/* Shared: said where the button was, with the link. */}
        <Said result={result?.intent === "publish" && (result.ok || cannot) ? undefined : result} />
        <details className="theme-more border-t border-line pt-1" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
          <summary className="btn-quiet -ml-3 w-fit">
            Edit or share<span className="sr-only"> {t.name}</span>
          </summary>
          <div className="grid gap-4 pt-3">
            <Form method="post" preventScrollReset className="grid gap-3" onSubmit={onSubmit}>
              {hidden("rename")}
              {/* Keyed by what they show: a name an agent changed meanwhile replaces the old one instead of being saved over. */}
              <Field label="Name" error={result?.field === "name" && result.error}>{(p) => <Input {...p} key={t.name} name="name" required maxLength={40} defaultValue={t.name} />}</Field>
              <Field label="Description" hint="One line" error={result?.field === "description" && result.error}>
                {(p) => <Input {...p} key={t.description ?? ""} name="description" maxLength={160} defaultValue={t.description ?? ""} />}
              </Field>
              <Send busy={busy} className="btn w-fit">
                Save
              </Send>
            </Form>
            <div className="grid gap-2 border-t border-line pt-3">
              {isPublic ? (
                <>
                  <p className="text-[0.88rem] text-ink-2" tabIndex={-1} data-answer={result?.intent === "publish" && result.ok ? "" : undefined} role="status">
                    Anyone can open it at{" "}
                    <Link to={path} className="link tap-44 inline-block font-semibold text-ink [overflow-wrap:anywhere]">
                      {new URL(origin).host}
                      {path}
                    </Link>
                    .
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <CopyButton text={`${origin}${path}`} label="Copy link" doneText="Link copied" className="btn" shareTitle={t.name} />
                    <Form method="post" preventScrollReset onSubmit={onSubmit}>
                      {hidden("unpublish")}
                      <Send busy={busy} className="btn-quiet">
                        Stop sharing
                      </Send>
                    </Form>
                  </div>
                </>
              ) : cannot ? (
                // Known beforehand, or since the button was pressed: then it is the answer to that press.
                <p key={result?.nth} className="text-[0.88rem] break-words text-ink-2" {...(result?.cannot ? { role: "alert", tabIndex: -1, "data-answer": "" } : {})}>
                  {cannotShare(cannot, t.source?.author_handle ?? null)}
                </p>
              ) : (
                <>
                  <p className="text-[0.88rem] break-words text-ink-2">
                    Sharing puts this in the public gallery with its name, its description and your username, <strong className="font-semibold text-ink">{handle}</strong>.
                  </p>
                  <Form method="post" preventScrollReset onSubmit={onSubmit}>
                    {hidden("publish")}
                    <Send busy={busy} unavailable={!t.doc}>
                      Share it with everyone
                    </Send>
                  </Form>
                </>
              )}
            </div>
            <details className="border-t border-line pt-1">
              <summary className="btn-quiet -ml-3 w-fit text-danger">Delete…</summary>
              <Form method="post" preventScrollReset className="grid gap-2 pt-2" onSubmit={onSubmit}>
                {hidden("delete")}
                {/* For the words that say it is gone. */}
                <input type="hidden" name="was" value={t.name} />
                <p className="text-[0.88rem] text-ink-2">This can't be undone.{t.active && ` ShareList goes back to ${under ?? "the standard look"}.`}{isPublic && " People already using it keep their copy."}</p>
                <Send busy={busy} className="btn btn-danger w-fit">
                  Delete this theme<span className="sr-only">: {t.name}</span>
                </Send>
              </Form>
            </details>
          </div>
        </details>
      </div>
    </li>
  );
}

function FromColor({ result, once }: { result?: Result; once: Once }) {
  const [draft, setDraft] = useState(() => themeDoc({ v: 1, ...docOf(themeFromColor("#7a4fd0", "soft")) }));
  const form = useRef<HTMLFormElement>(null);
  const redraw = () => {
    const input = form.current && colorInput(new FormData(form.current));
    if (input) setDraft(themeDoc({ v: 1, ...docOf(input) }));
  };
  return (
    <section aria-labelledby="color-h" className="card grid gap-5 p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_18rem] md:gap-8">
      <div className="grid content-start gap-4">
        <div>
          <h2 id="color-h" className="text-xl font-semibold">
            Start from a color
          </h2>
          <p className="hint mt-1">No agent needed. The rest is worked out so everything stays readable.</p>
        </div>
        <Form method="post" preventScrollReset className="grid gap-4" ref={form} onChange={redraw} onSubmit={once.onSubmit}>
          <input type="hidden" name="intent" value="color" />
          <div className="grid gap-4 min-[420px]:grid-cols-2">
            <Field label="Color">{(p) => <input {...p} type="color" name="accent" defaultValue="#7a4fd0" className="input color-field" />}</Field>
            <Choice label="Paper" name="tint" of={TINTS} value="soft" />
            <Choice label="Type" name="face" of={FACE_NAMES} value="default" />
            <Choice label="Corners" name="radius" of={RADIUS_NAMES} value="soft" />
            <Choice label="Cards" name="card" of={CARD_NAMES} value="raised" />
            <Field label="Name" error={result?.field === "name" && result.error}>{(p) => <Input {...p} name="name" maxLength={40} placeholder="My color" autoComplete="off" />}</Field>
          </div>
          <Send busy={once.busy} className="btn w-fit">
            Make this theme
          </Send>
          <Said result={result} />
        </Form>
      </div>
      {draft && <ThemeTile doc={draft} className="theme-draft min-h-40 overflow-hidden rounded-[var(--r-card,18px)] border border-line" />}
    </section>
  );
}
/** What the form's answer will look like. The server has the last word on every color. */
const docOf = (t: ThemeInput) => ({
  colors: { light: t.light, dark: t.dark },
  type: { display: t.type?.display ?? "default", body: t.type?.body ?? "default" },
  shape: { radius: t.shape?.radius ?? "soft", card: t.shape?.card ?? "raised" },
});

function Choice({ label, name, of, value }: { label: string; name: string; of: Record<string, string>; value: string }) {
  return (
    <Field label={label}>
      {(p) => (
        <Select {...p} name={name} defaultValue={value}>
          {Object.entries(of).map(([v, text]) => (
            <option key={v} value={v}>
              {text}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}
