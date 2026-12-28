import { StickerHeading } from "~/components/Sticker";
import { INVALID_EMAIL } from "~/lib/errors";
import { useEffect, useRef } from "react";
import { data, Form, Link, redirect, useActionData, useNavigation, useSearchParams } from "react-router";
import type { Route } from "./+types/login";
import { api, ApiError, friendlyError } from "~/lib/api.server";
import { isPluginWorkspace } from "~/lib/workspace.server";
import { getUser } from "~/lib/auth.server";
import { acceptStateCookie, assertSameOrigin, attemptCookie, clearAttemptCookie, clearCodeStepCookie, codeStepCookie, getAttemptId, readCodeStep, readCookie, sessionCookie } from "~/lib/session.server";
import { signinHandoffOrigin } from "~/lib/config.server";
import { cleanRef, RefField } from "~/lib/ref";
import { useKept } from "~/lib/shown-once";
import { privacySignal } from "~/lib/visits";
import { safeNext } from "~/lib/url";
import type { VerifyResult } from "~/lib/types";
import { SEASON } from "~/lib/season";
import { OCCASIONS } from "~/themes/catalogue.server";

export function meta() {
  return [
    { title: "Sign in · ShareList" },
    { name: "description", content: "Sign in with a code sent to your email." },
    { name: "robots", content: "noindex" },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const next = safeNext(url.searchParams.get("next"));
  if (await getUser(request)) throw redirect(next);
  // Server SPEC 37.2: signed in through an app or the Chrome extension? The OAuth pages hand that over once, no code.
  const handoff = isPluginWorkspace(url) ? null : signinHandoffOrigin();
  if (handoff && url.searchParams.get("wm_mcp") !== "0") {
    const state = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    throw redirect(`${handoff}/web/continue?${new URLSearchParams({ state, next })}`, {
      headers: { "set-cookie": acceptStateCookie(request, state), "cache-control": "no-store" },
    });
  }
  // "Email me about new features" starts unticked everywhere (owner, 29 Nov 2026): the person ticks it if they want it.
  // `waiting` holds somebody's address: the worker keeps every answer from /login out of caches (ALWAYS_PRIVATE).
  return { optInDefault: false, occasion: occasionName(next), waiting: readCodeStep(request, "login") };
}

/** Starting an occasion's list (/start?occasion=black-friday): the occasion's own name, so the title can say it. */
function occasionName(next: string): string | null {
  const url = new URL(next, "http://x");
  if (url.pathname !== "/start") return null;
  const slug = url.searchParams.get("occasion");
  if (!slug || !SEASON.occasions.includes(slug)) return null;
  return OCCASIONS.find((o) => o.slug === slug)?.name ?? null;
}


/** The API's own message is user-facing; for email delivery problems it says what went wrong. */
/** The same plain messages every form uses (api.server friendlyError). */
function loginError(err: ApiError): string {
  return friendlyError(err);
}

type ActionResult = { step: "code"; email: string; optIn: boolean; error?: string; devCode?: string } | { step: "email"; email?: string; optIn: boolean; error: string };

export async function action({ request }: Route.ActionArgs) {
  assertSameOrigin(request);
  const form = await request.formData();
  const email = String(form.get("email") ?? "").trim();
  const optIn = form.get("updates_opt_in") === "on";
  const next = safeNext(String(form.get("next") ?? ""));

  if (form.get("intent") === "verify") {
    const code = String(form.get("code") ?? "").replace(/\s+/g, "");
    if (!/^\d{6}$/.test(code)) return data<ActionResult>({ step: "code", email, optIn, error: "Enter the 6-digit code." }, 400);
    const attempt = getAttemptId(request);
    const optedIn = form.get("allowSource") === "yes" && !privacySignal(request.headers);
    const source = optedIn ? signupSource(request) : null;
    try {
      // The API applies the choice only when this call creates the account; an existing account's stored choice is
      // never changed by signing in, whatever the box says.
      const res = await api<VerifyResult>(request, "/auth/verify", {
        method: "POST",
        anonymous: true,
        // SPEC 23: where this person first came from (wm_src), counted only when this call creates the account.
        body: { email, code, updates_opt_in: optIn, ...(attempt ? { attempt_id: attempt } : {}), ...(source ? { src: source } : {}) },
        ref: optedIn ? cleanRef(form.get("ref")) : null,
      });
      const headers = new Headers();
      headers.append("set-cookie", sessionCookie(request, res.token));
      headers.append("set-cookie", clearAttemptCookie(request));
      headers.append("set-cookie", clearCodeStepCookie(request, "login"));
      return redirect(next, { headers });
    } catch (err) {
      if (err instanceof ApiError) return data<ActionResult>({ step: "code", email, optIn, error: loginError(err) }, err.status);
      if (err instanceof TypeError) return data<ActionResult>({ step: "code", email, optIn, error: "Can't reach the server. Check your connection and try again." }, 503);
      throw err;
    }
  }

  // No code went out: the email form shows, and a reload mustn't bring back the step for an earlier one.
  const refused = (error: string, status: number) => data<ActionResult>({ step: "email", email, optIn, error }, { status, headers: { "set-cookie": clearCodeStepCookie(request, "login") } });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return refused(INVALID_EMAIL, 400);
  let devCode: string | undefined;
  let attemptId: string | null = null;
  try {
    // Older API builds answer 204 with no body: there is no attempt to carry.
    const res = await api<{ attempt_id?: string } | undefined>(request, "/auth/code", {
      method: "POST",
      anonymous: true,
      body: { email },
      // A local API server echoes the code in a header. Only surfaced in development builds.
      onHeaders: (h) => {
        if (import.meta.env.DEV) devCode = h.get("x-dev-login-code") ?? undefined;
      },
    });
    attemptId = typeof res?.attempt_id === "string" ? res.attempt_id : null;
  } catch (err) {
    if (err instanceof ApiError) return refused(loginError(err), err.status);
    if (err instanceof TypeError) return refused("Can't reach the server. Check your connection and try again.", 503);
    throw err;
  }
  const result: ActionResult = { step: "code", email, optIn, devCode };
  const headers = new Headers({ "set-cookie": codeStepCookie(request, "login", email, optIn) });
  if (attemptId) headers.append("set-cookie", attemptCookie(request, attemptId));
  return data(result, { headers });
}

export default function Login({ loaderData }: Route.ComponentProps) {
  const [params] = useSearchParams();
  const nav = useNavigation();
  const next = safeNext(params.get("next"));
  const submitting = nav.state === "submitting";
  const isVerifyNav = nav.formData?.get("intent") === "verify";
  // Keep the code field read-only only while a verify POST is in flight or following its redirect off /login.
  // Post-action loader revalidation on /login (nav.state === "loading") must not eat digits typed into the new or refocused field.
  const verifying = isVerifyNav && (submitting || (nav.state === "loading" && nav.location?.pathname !== "/login"));
  // Until the code step is there: through the post and the page data loaded after it.
  const sending = nav.state !== "idle" && !!nav.formData && !isVerifyNav;
  // The answer to the post just made, kept when React Router drops it; without one (a reload, a tab the phone had
  // dropped) the step the cookie remembers. React Router has the answer a request before the address changes: until then
  // the code step is held back, so whoever sees it can leave for their mail at once and find it again. Only then: an
  // answer that came with the page shows at any address (a form from before the marker was added posts without it).
  const answer = useKept(useActionData<typeof action>() as ActionResult | undefined);
  const waiting: ActionResult | null | undefined = loaderData?.waiting;
  const onItsWay = sending && params.get("step") !== "code";
  const result = (answer?.step === "code" && onItsWay ? undefined : answer) ?? waiting ?? undefined;
  // Re-shown after an error: the person's own choice; first time: the default for where they are.
  const optInChecked = result ? result.optIn : (loaderData?.optInDefault ?? false);
  // An explicit action: left implicit, the server and the browser encode ?next= differently and hydration complains.
  // This page is shown once OAuth pages were asked; the loader reruns here after each post, so without this marker it asks again and loses the code step.
  // step=code: a code was asked for from this address, so the loader may show its step again (readCodeStep).
  const action = `/login?next=${encodeURIComponent(next)}&wm_mcp=0&step=code`;
  const onCode = result?.step === "code";
  // From a claim link: the list waits on the other side of sign-in. From a start action: a new list does.
  const claiming = next === "/claim";
  const starting = next.startsWith("/app/new") || next.startsWith("/start") || /^\/for\/[^/?#]+(\?list=\w+)?#start-/.test(next);

  return (
    <div className="wrap grid place-items-center py-12">
      <div className="card note-form w-full max-w-md p-6 sm:p-8">
        <StickerHeading sticker={onCode ? "email-delivery" : "private-list"} className="serif text-[2rem]">{onCode ? "Check your email" : claiming ? "Keep your list" : starting ? (loaderData?.occasion ? `Start your ${loaderData.occasion} list` : "Start your list") : "Sign in"}</StickerHeading>

        {onCode ? (
          <Form method="post" action={action} className="mt-6 grid gap-4" key="code">
            <p className="text-ink-2">
              {/* SPEC 25: said before the field, so the page moving on by itself is expected (WCAG 3.2.2). The same words
                  as the app sign-in pages. */}
              We sent a code to <strong className="break-all text-ink">{result.email}</strong>. It works for 10 minutes. It's sent when you've typed all six
              digits.
            </p>
            {result.devCode && (
              <p className="chip chip-warn w-fit">
                Local dev: your code is <code className="font-bold">{result.devCode}</code>
              </p>
            )}
            <input type="hidden" name="intent" value="verify" />
            <RefField signUp />
            <input type="hidden" name="email" value={result.email} />
            <input type="hidden" name="next" value={next} />
            {result.optIn && <input type="hidden" name="updates_opt_in" value="on" />}
            <CodeField result={result} busy={verifying} />
            {result.error && (
              <p id="code-error" className="form-error" role="alert">
                {result.error}
              </p>
            )}
            <button className="btn btn-want" disabled={verifying}>
              {verifying ? "Checking…" : "Sign in"}
            </button>
            <p className="text-[0.85rem] text-ink-3">
              Wrong address or no email? <Link to={`/login?next=${encodeURIComponent(next)}`} reloadDocument className="link">Start again</Link>
            </p>
          </Form>
        ) : (
          <Form method="post" action={action} className="mt-6 grid gap-4" key="email">
            <p className="text-ink-2">
              {claiming ? "Enter your email and we'll send a code. Then the list is yours." : "Enter your email and we'll send a code. No password."}
            </p>
            <input type="hidden" name="next" value={next} />
            <label className="field">
              <span className="label">Email</span>
              <input
                name="email"
                type="email"
                required
                autoFocus
                autoComplete="email"
                defaultValue={result?.email}
                aria-invalid={result?.error ? true : undefined}
                aria-describedby={result?.error ? "email-error" : undefined}
                className="input"
              />
            </label>
            <label className="check">
              <input type="checkbox" name="updates_opt_in" defaultChecked={optInChecked} />
              <span>Email me about new features</span>
            </label>
            {result?.error && (
              <p id="email-error" className="form-error" role="alert">
                {result.error}
              </p>
            )}
            <button className="btn btn-want" disabled={sending}>
              {sending ? "Sending…" : "Email me a code"}
            </button>
            <p className="text-[0.8rem] text-ink-3">
              By signing in you agree to the <Link to="/terms" className="link">terms</Link> and the{" "}
              <Link to="/privacy" className="link">privacy policy</Link>.
            </p>
          </Form>
        )}
      </div>
    </div>
  );
}

/** First opted-in sign-up source, limited to a plain tag or hostname. */
function signupSource(request: Request): string | null {
  const v = readCookie(request, "wm_src");
  return v && /^[a-z0-9_.-]{1,64}$/.test(v) ? v : null;
}

/**
 * The code field (SPEC 25): six digits, spaces ignored, send the form by themselves, whether typed, pasted or filled in
 * by the phone from the email. Only the person's own input does it (trusted input events): never on load, a value
 * the browser restored, or going back. Sent once: read-only and "Checking…" while it is on its way. A wrong code comes
 * back with the error, an empty field and the cursor in it, and six new digits send again. The button stays, and
 * without JavaScript it is the way, as before.
 */
function CodeField({ result, busy }: { result: { error?: string }; busy: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const sent = useRef(false);
  // Each answer from the server (a new result) is a fresh try: after a wrong code, empty the field and focus it.
  useEffect(() => {
    sent.current = false;
    if (result.error && input.current) {
      input.current.value = "";
      input.current.focus();
    }
  }, [result]);
  // Back to this page from the back-forward cache: not on its way any more.
  useEffect(() => {
    const reset = (e: PageTransitionEvent) => {
      if (e.persisted) sent.current = false;
    };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);
  return (
    <label className="field">
      <span className="label">Code</span>
      <input
        ref={input}
        name="code"
        required
        autoFocus
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\s*(\d\s*){6}"
        maxLength={9}
        placeholder="123456"
        readOnly={busy}
        aria-invalid={result.error ? true : undefined}
        aria-describedby={result.error ? "code-error" : undefined}
        className="input text-center font-mono text-2xl tracking-[0.4em]"
        onInput={(e) => {
          if (!e.nativeEvent.isTrusted || sent.current || busy) return;
          const el = e.currentTarget;
          if (!/^\d{6}$/.test(el.value.replace(/\s+/g, ""))) return;
          sent.current = true;
          el.form?.requestSubmit();
        }}
      />
    </label>
  );
}
