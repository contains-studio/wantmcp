import { StickerHeading } from "~/components/Sticker";
/**
 * SPEC 16.5: feedback from anyone, signed in or not. It becomes a task on our own feedback list. Signed-in people send
 * in one step; signed-out visitors verify their email with a one-time 6-digit code first (not saved with the feedback,
 * no account created). `about` is the page the person came from (the footer link passes it), never a token or id.
 */
import { useEffect, useRef, useState } from "react";
import { data, Form, Link, redirect, useNavigation, useSearchParams } from "react-router";
import { CopyButton } from "~/components/CopyButton";
import { siteOrigin } from "~/lib/config.server";
import type { Route } from "./+types/feedback";
import { api, ApiError, formError } from "~/lib/api.server";
import { getUser } from "~/lib/auth.server";
import { INVALID_EMAIL } from "~/lib/errors";
import { useKept } from "~/lib/shown-once";
import { FEEDBACK_ID, FEEDBACK_KINDS, FEEDBACK_LIMITS, feedbackAbout } from "~/lib/feedback";
import {
  assertSameOrigin,
  clearCodeStepCookie,
  clearFeedbackAttemptCookie,
  codeStepCookie,
  feedbackAttemptCookie,
  feedbackSentCookie,
  getFeedbackAttemptId,
  readCodeStep,
  readFeedbackSent,
} from "~/lib/session.server";
import type { FeedbackInput, FeedbackKind, FeedbackResult, FeedbackStartInput, FeedbackStartResult, FeedbackVerifyInput } from "~/lib/types";

// After sending, the URL carries the report's id: keep it out of caches and out of other sites' referrers. same-origin,
// not no-referrer: no-referrer makes a post sent before the page is live carry `Origin: null`, which is refused.
export function headers() {
  return { "Cache-Control": "private, no-store", "Referrer-Policy": "same-origin" };
}

export function meta() {
  return [{ title: "Feedback · ShareList" }, { name: "robots", content: "noindex" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  // After sending: the report's id, so the thanks screen can give its status page (SPEC 16.6). Only the sender reaches
  // this URL; the id is theirs to keep or pass on.
  const sent = url.searchParams.get("sent");
  const id = sent && FEEDBACK_ID.test(sent) ? sent : null;
  const signedIn = Boolean(await getUser(request));
  return {
    about: feedbackAbout(url.searchParams.get("from")) ?? null,
    sent: !!sent,
    // The API's own status_url for this report (kept in a cookie across the redirect); built only for older API builds.
    statusUrl: id ? (statusUrlFor(readFeedbackSent(request), id) ?? `${siteOrigin(request)}/feedback/${id}`) : null,
    signedIn,
    // Somebody's address: headers() above keeps it out of every cache, for the page and for its data alone.
    waiting: readCodeStep(request, "feedback"),
  };
}

type ActionResult =
  | { step: "code"; email: string; expiresInMinutes?: number; devCode?: string; error?: string }
  | { step: "form"; kind?: FeedbackKind; text?: string; expected?: string; email?: string; error: string; askEmail: boolean };

export async function action({ request }: Route.ActionArgs) {
  assertSameOrigin(request);
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");

  if (intent === "verify") {
    const email = String(form.get("email") ?? "").trim();
    const code = String(form.get("code") ?? "").replace(/\s+/g, "");
    const attemptId = getFeedbackAttemptId(request);
    if (!/^\d{6}$/.test(code)) return data<ActionResult>({ step: "code", email, error: "Enter the 6-digit code." }, 400);
    const body: FeedbackVerifyInput = { email, code, ...(attemptId ? { attempt_id: attemptId } : {}) };
    let result: FeedbackResult;
    try {
      result = await api<FeedbackResult>(request, "/feedback/verify", { method: "POST", anonymous: true, body });
    } catch (err) {
      if (err instanceof ApiError && err.code === "rate_limited") return data<ActionResult>({ step: "code", email, error: err.message }, 429);
      if (err instanceof ApiError || err instanceof TypeError) {
        return data<ActionResult>({ step: "code", email, error: formError(err).error }, err instanceof ApiError ? err.status : 503);
      }
      throw err;
    }
    const id = FEEDBACK_ID.test(result?.id ?? "") ? result.id : null;
    const headers = new Headers();
    headers.append("Set-Cookie", clearFeedbackAttemptCookie(request));
    headers.append("Set-Cookie", clearCodeStepCookie(request, "feedback"));
    if (result?.status_url) headers.append("Set-Cookie", feedbackSentCookie(request, result.status_url));
    throw redirect(`/feedback?sent=${id ?? "1"}`, { headers });
  }

  const kind = String(form.get("kind") ?? "") as FeedbackKind;
  const text = String(form.get("text") ?? "").trim();
  const expected = kind === "request" ? "" : String(form.get("expected") ?? "").trim();
  const about = feedbackAbout(String(form.get("about") ?? ""));
  const email = String(form.get("email") ?? "").trim();

  // Whether the form needs its email field: it had one, or the session has ended since the page was loaded (below).
  let askEmail = form.has("email");
  // No code went out: the form shows, and a reload mustn't bring back the step for an earlier one.
  const refused = (error: string, status: number) =>
    data<ActionResult>({ step: "form", kind, text, expected, email, error, askEmail }, { status, headers: { "Set-Cookie": clearCodeStepCookie(request, "feedback") } });

  if (!FEEDBACK_KINDS.some((k) => k.kind === kind)) {
    return data<ActionResult>({ step: "form", text, expected, email, error: "Pick one of the three.", askEmail }, { status: 400, headers: { "Set-Cookie": clearCodeStepCookie(request, "feedback") } });
  }
  if (!text) {
    return refused(kind === "request" ? "Say what you'd like it to do." : "Say what happened.", 400);
  }

  const user = await getUser(request);
  if (user) {
    const body: FeedbackInput = { kind, text, ...(expected ? { expected } : {}), ...(about ? { about } : {}) };
    let result: FeedbackResult;
    try {
      result = await api<FeedbackResult>(request, "/feedback", { method: "POST", body });
    } catch (err) {
      // The limit is the server's own sentence (SPEC 16.3), as are its validation messages.
      if (err instanceof ApiError && err.code === "rate_limited") return refused(err.message, 429);
      if (err instanceof ApiError || err instanceof TypeError) {
        return refused(formError(err).error, err instanceof ApiError ? err.status : 503);
      }
      throw err;
    }
    const id = FEEDBACK_ID.test(result?.id ?? "") ? result.id : null;
    throw redirect(`/feedback?sent=${id ?? "1"}`, result?.status_url ? { headers: { "Set-Cookie": feedbackSentCookie(request, result.status_url) } } : undefined);
  }

  if (!askEmail) {
    askEmail = true;
    return refused("You're signed out. Add your email and we'll send you a code.", 400);
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return refused(INVALID_EMAIL, 400);
  }
  const body: FeedbackStartInput = { kind, text, ...(expected ? { expected } : {}), ...(about ? { about } : {}), email };
  let devCode: string | undefined;
  let res: FeedbackStartResult | undefined;
  try {
    res = await api<FeedbackStartResult>(request, "/feedback/start", {
      method: "POST",
      anonymous: true,
      body,
      onHeaders: (h) => {
        if (import.meta.env.DEV) devCode = h.get("x-dev-feedback-code") ?? undefined;
      },
    });
  } catch (err) {
    if (err instanceof ApiError && err.code === "rate_limited") return refused(err.message, 429);
    if (err instanceof ApiError || err instanceof TypeError) {
      return refused(formError(err).error, err instanceof ApiError ? err.status : 503);
    }
    throw err;
  }
  const payload: ActionResult = { step: "code", email, expiresInMinutes: res?.expires_in_minutes ?? 10, devCode };
  const headers = new Headers({ "Set-Cookie": codeStepCookie(request, "feedback", email) });
  if (res?.attempt_id) headers.append("Set-Cookie", feedbackAttemptCookie(request, res.attempt_id));
  return data<ActionResult>(payload, { headers });
}

/** The cookie's status_url, if it is an https (or local http) link to this very report. */
function statusUrlFor(saved: string | null, id: string): string | null {
  if (!saved) return null;
  try {
    const u = new URL(saved);
    return (u.protocol === "https:" || u.hostname === "localhost") && u.pathname === `/feedback/${id}` ? u.toString() : null;
  } catch {
    return null;
  }
}

export default function Feedback({ loaderData, actionData }: Route.ComponentProps) {
  const { about, sent, statusUrl, signedIn } = loaderData;
  const nav = useNavigation();
  const busy = nav.state === "submitting";
  // Until the code step (or a signed-in person's thanks) is there: through the post and the page data loaded after it.
  const sending = nav.state !== "idle" && !!nav.formData && nav.formData.get("intent") !== "verify";
  const [params] = useSearchParams();
  // The answer to the post just made, kept when React Router drops it.
  const answer = useKept(actionData as ActionResult | undefined);
  // The code step: that answer, or without one (a reload) the step the cookie remembers. React Router has the answer a
  // request before the address changes: until then the step is held back, so whoever sees it can leave for their mail at
  // once and find it again. Only then: an answer that came with the page shows at any address (a form from before the
  // marker was added posts without it).
  const onItsWay = sending && params.get("step") !== "code";
  const code: Extract<ActionResult, { step: "code" }> | null = onItsWay ? null : answer ? (answer.step === "code" ? answer : null) : loaderData.waiting;
  // step=code: a code was asked for from this address, so the loader may show its step again (readCodeStep).
  const action = `/feedback?${new URLSearchParams({ ...(about ? { from: about } : {}), step: "code" })}`;
  const formState = answer?.step === "form" ? answer : null;
  // Signed out since the page was loaded: the action says so (askEmail), or is already sending the code.
  const askEmail = !signedIn || answer?.step === "code" || !!formState?.askEmail;
  const [kind, setKind] = useState<FeedbackKind | null>(formState?.kind ?? null);
  const [text, setText] = useState(formState?.text ?? "");
  const [expected, setExpected] = useState(formState?.expected ?? "");
  const [email, setEmail] = useState(formState?.email ?? "");
  const textRef = useRef<HTMLTextAreaElement>(null);
  // Browsers without field-sizing: grow the box to its text.
  useEffect(() => {
    const el = textRef.current;
    if (!el || CSS.supports?.("field-sizing", "content")) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [text]);
  const error = formState?.error ?? null;

  if (sent) {
    return (
      <div className="wrap grid max-w-xl gap-5 py-10 sm:py-14">
        <div role="status">
          <StickerHeading sticker="feedback" className="text-[2rem] leading-tight font-semibold tracking-[-0.02em]">Thanks. It's on our list.</StickerHeading>
        </div>
        {statusUrl && (
          <div className="grid gap-2">
            <p className="text-ink-2">
              <Link to={new URL(statusUrl).pathname} className="link tap-44 inline-block font-medium text-ink">
                See what happens to it
              </Link>
            </p>
            <div className="flex items-stretch gap-2">
              <code className="input flex min-w-0 flex-1 items-center break-all font-mono text-[0.8rem]">{statusUrl}</code>
              <CopyButton text={statusUrl} label="Copy" ariaLabel="Copy the link to this report's status" className="btn" />
            </div>
          </div>
        )}
        <p className="pt-1">
          <Link to={signedIn ? "/app" : "/"} className="link tap-44 inline-block text-[0.92rem] text-ink-2">
            {signedIn ? "Back to your lists" : "Back to ShareList"}
          </Link>
        </p>
      </div>
    );
  }

  if (code) {
    return (
      <div className="wrap grid max-w-xl gap-6 py-8 sm:py-14">
        <header className="grid gap-2">
          <StickerHeading sticker="feedback" className="text-[2rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[2.4rem]">Check your email</StickerHeading>
          <p className="text-ink-2">
            We sent a code to <strong className="break-all text-ink">{code.email}</strong>. It works for {code.expiresInMinutes ?? 10} minutes. Enter it to send your feedback. It's sent when you've typed all six digits.
          </p>
        </header>
        {code.devCode && (
          <p className="chip chip-warn w-fit">
            Local dev: your code is <code className="font-bold">{code.devCode}</code>
          </p>
        )}
        <Form method="post" action={action} key="code" className="grid gap-5">
          <input type="hidden" name="intent" value="verify" />
          <input type="hidden" name="email" value={code.email} />
          <CodeField result={code} busy={busy} />
          {code.error && (
            <p id="code-error" role="alert" className="form-error">
              {code.error}
            </p>
          )}
          <button className="btn btn-want w-full sm:w-fit" disabled={busy}>
            {busy ? "Checking…" : "Verify and send"}
          </button>
          <p className="text-[0.85rem] text-ink-3">
            Wrong address or no email?{" "}
            <Link to={about ? `/feedback?from=${encodeURIComponent(about)}` : "/feedback"} reloadDocument className="link tap-44 inline-block">
              Start again
            </Link>
          </p>
        </Form>
      </div>
    );
  }

  return (
    <div className="wrap grid max-w-xl gap-6 py-8 sm:py-14">
      <header className="grid gap-2">
        <StickerHeading sticker="feedback" className="text-[2rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[2.4rem]">Feedback</StickerHeading>
        <p className="text-ink-2">It goes on the list we work from.</p>
      </header>
      <Form method="post" action={action} className="grid gap-5">
        {about && <input type="hidden" name="about" value={about} />}
        <fieldset className="grid gap-2">
          <legend className="sr-only">What kind of feedback?</legend>
          {FEEDBACK_KINDS.map((k) => (
            <label
              key={k.kind}
              className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-[14px] border px-4 py-3 text-[1.02rem] font-medium ${kind === k.kind ? "border-ink-3 bg-sunk" : "border-line"}`}
            >
              <input type="radio" name="kind" value={k.kind} required checked={kind === k.kind} onChange={() => setKind(k.kind)} className="h-5 w-5 flex-none accent-[var(--ink)]" />
              {k.label}
            </label>
          ))}
        </fieldset>
        <label className="field">
          <span className="label">{kind === "request" ? "What should it do?" : "What happened?"}</span>
          <textarea
            ref={textRef}
            name="text"
            required
            maxLength={FEEDBACK_LIMITS.text}
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={4}
            className="textarea feedback-text"
          />
          {text.length >= FEEDBACK_LIMITS.text * 0.9 && <span className="hint">{FEEDBACK_LIMITS.text - text.length} characters left</span>}
        </label>
        {kind !== "request" && (
          <label className="field">
            <span className="label">
              What did you expect? <span className="font-normal text-ink-3">(optional)</span>
            </span>
            <textarea
              name="expected"
              maxLength={FEEDBACK_LIMITS.expected}
              value={expected}
              onChange={(e) => setExpected(e.target.value)}
              rows={2}
              className="textarea feedback-text feedback-short"
            />
          </label>
        )}
        {askEmail && (
          <div className="field">
            <label htmlFor="feedback-email" className="label">
              Email
            </label>
            <input
              id="feedback-email"
              type="email"
              name="email"
              required
              autoComplete="email"
              aria-describedby="feedback-email-hint"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
            />
            <span id="feedback-email-hint" className="hint">
              We'll email a 6-digit code to send it. Not saved with your feedback, no account created.
            </span>
          </div>
        )}
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <button className="btn btn-want w-full sm:w-fit" disabled={sending}>
          {!askEmail ? (sending ? "Sending…" : "Send") : sending ? "Sending code…" : "Send code"}
        </button>
      </Form>
    </div>
  );
}

/**
 * Six-digit verification code field (matching login.tsx's CodeField): auto-submits once six digits are entered by the
 * user, clears and refocuses after a wrong code, and keeps the submit button for no-JS.
 */
function CodeField({ result, busy }: { result: { error?: string }; busy: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const sent = useRef(false);
  useEffect(() => {
    sent.current = false;
    if (result.error && input.current) {
      input.current.value = "";
      input.current.focus();
    }
  }, [result]);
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
