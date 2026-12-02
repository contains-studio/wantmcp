import { Sticker, StickerHeading, formatSticker } from "~/components/Sticker";
/**
 * /app, home for signed-in people (docs/design-standards.md, "Home for signed-in people"): what
 * needs me (questions waiting), then how my lists are doing. One column, the same on every screen.
 * The cross-list feed lives at /app/activity; a new list is made at /app/new.
 */
import { afterChange } from "~/lib/prg.server";
import { errorLine } from "~/lib/telemetry";
import { currentTrace } from "~/lib/trace.server";
import { MetaLine } from "~/components/MetaLine";
import { useCallback, useEffect, useRef, useState } from "react";
import { data, Form, Link, redirect, useActionData, useFetcher, useNavigation } from "react-router";
import type { Route } from "./+types/app";
import { Icon, Menu, MenuRemove } from "~/components/Actions";
import { ActorTag } from "~/components/ActorTag";
import { CopyButton } from "~/components/CopyButton";
import { LiveUpdates } from "~/components/LiveUpdates";
import { Time } from "~/components/Time";
import type { IntentResult } from "~/components/WriteTools";
import { api, apiOptional, formError } from "~/lib/api.server";
import { loadCards, orderCards, type ListCard } from "~/lib/app-home.server";
import { requireUser } from "~/lib/auth.server";
import { formatMoney, plural } from "~/lib/format";
import { FORMATS } from "~/lib/formats";
import { moneyPlaceholder, useCurrency, useRootData } from "~/lib/hooks";
import { routinesOn } from "~/lib/routines";
import { handleWriterIntent } from "~/lib/intents.server";
import { assertSameOrigin, clearFlashCookie, readFlash } from "~/lib/session.server";
import type { AgentInfo, ListSummary, NeedsYouCounts, PendingInvite } from "~/lib/types";
import { waitingQuestions, type WaitingQuestion } from "~/lib/waiting.server";

export function meta() {
  return [{ title: "Your lists · The Want MCP" }, { name: "robots", content: "noindex" }];
}

/** Questions shown before "Show all". */
const FIRST_QUESTIONS = 3;
/** Lists at which a filter field appears. */
const FILTER_FROM = 6;

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  const url = new URL(request.url);
  const [invites, waiting, agents, needs] = await Promise.all([
    // Older API servers don't have pending invites yet: show none.
    apiOptional<PendingInvite[]>(request, "/me/invites").then((r) => r ?? []),
    // SPEC 12.1: every open question across the person's lists comes first on this page.
    waitingQuestions(request).catch(() => ({ questions: [] as WaitingQuestion[], count: 0 })),
    api<AgentInfo[]>(request, "/me/agents").catch(() => [] as AgentInfo[]),
    // SPEC 32: how much is waiting in Needs you (the tab's count, and the line that points there).
    apiOptional<NeedsYouCounts>(request, "/me/needs-you/count").catch(() => null),
  ]);
  // Never a 500 for the whole home page: if the lists can't be read, say so with the reference and keep the rest.
  let listsError: string | null = null;
  const cards = orderCards(
    await loadCards(request, waiting.questions).catch((err) => {
      listsError = currentTrace()?.ref ?? "unknown";
      console.error(errorLine({ kind: "server_error", ref: listsError, route: "/app", status: 502, build: __BUILD_ID__, name: err instanceof Error ? err.name : null }));
      return [] as ListCard[];
    }),
  );
  const q = (url.searchParams.get("q") ?? "").trim();
  const flash = readFlash(request);
  // Active agent status notes across lists, newest first (compact "Working now" strip).
  const working = cards
    .filter((c) => c.note)
    .map((c) => ({ listId: c.id, listTitle: c.title, ...c.note! }))
    .sort((a, b) => b.at.localeCompare(a.at));
  return data(
    {
      bio: user.bio ?? null,
      cards: q ? cards.filter((c) => c.title.toLowerCase().includes(q.toLowerCase())) : cards,
      listCount: cards.length,
      q,
      invites,
      waiting: waiting.questions,
      waitingTotal: waiting.count,
      needsTotal: needs?.total ?? null,
      working,
      showAllQuestions: url.searchParams.get("questions") === "all",
      hasAgent: agents.length > 0,
      // Per list: whether one of the person's own agents on it has ever connected (review A3).
      agentUse: Object.fromEntries(
        cards.map((c) => {
          const mine = agents.filter((a) => a.list_ids.includes(c.id));
          return [c.id, mine.length ? { name: (mine.find((a) => a.last_used_at) ?? mine[0]!).name, used: mine.some((a) => a.last_used_at) } : null];
        }),
      ),
      listsError,
      flash,
      blueprintsEnabled: user.routines?.blueprints === true,
    },
    { headers: { "Cache-Control": "private, no-store", ...(flash ? { "Set-Cookie": clearFlashCookie(request) } : {}) } },
  );
}

async function act({ request }: Route.ActionArgs) {
  assertSameOrigin(request);
  const form = await request.formData();
  if (form.get("intent") === "accept-invite") {
    const id = String(form.get("list_id") ?? "");
    try {
      const list = await api<ListSummary>(request, `/me/invites/${encodeURIComponent(id)}/accept`, { method: "POST" });
      return redirect(`/l/${list.id}`);
    } catch (err) {
      return data({ ...formError(err), intent: "accept-invite" }, 400);
    }
  }
  if (form.get("intent") === "delete-list") {
    const id = String(form.get("list_id") ?? "");
    try {
      await api(request, `/lists/${encodeURIComponent(id)}`, { method: "DELETE" });
      return { ok: true, intent: "delete-list" };
    } catch (err) {
      return data({ ...formError(err), intent: "delete-list" }, 400);
    }
  }
  // Adding to a list and answering questions: the same intents as on the list page.
  return handleWriterIntent(request, form);
}

export default function AppHome({ loaderData }: Route.ComponentProps) {
  const { cards, listCount, q, invites, waiting, waitingTotal, showAllQuestions, hasAgent, bio, needsTotal, working } = loaderData;
  const firstRun = listCount === 0 || !hasAgent;
  // Answers are confirmed here: the answered card itself leaves the page once the question is gone.
  const [announce, setAnnounce] = useState(loaderData.flash ?? "");
  // The page can revalidate in the same render that brings an answer's result, taking its card away before the card
  // could say so: a question sent and then gone from the list is announced here instead.
  const sent = useRef(new Map<string, string>());
  const onSending = useCallback((id: string, message: string) => void sent.current.set(id, message), []);
  useEffect(() => {
    for (const [id, message] of sent.current)
      if (!waiting.some((w) => w.id === id)) {
        setAnnounce(message);
        sent.current.delete(id);
      }
  }, [waiting]);
  return (
    <div className="bg-sunk">
      <div className="mx-auto grid w-full max-w-[47.5rem] gap-8 px-4 pt-8 pb-16 sm:pt-10">
        <header className="book-panel book-lilac grid gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <StickerHeading sticker="example-lists" className="text-[2rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[2.4rem]">Your lists</StickerHeading>
            <div className="flex flex-wrap items-center gap-2">
              {loaderData.blueprintsEnabled && (
                <Link to="/templates" className="btn btn-ghost">
                  Templates
                </Link>
              )}
              <Link to="/app/new" className="btn btn-want">
                <Icon name="plus" />
                New list
              </Link>
            </div>
          </div>
          <ViewSwitch current="lists" needsCount={needsTotal ?? undefined} />
        </header>

        <LiveUpdates query="scope=me" />
        <p role="status" className={announce ? "card px-5 py-3 text-[0.95rem] text-deal" : "sr-only"}>
          {announce}
        </p>
        {invites.length > 0 && <PendingInvites invites={invites} />}
        {/* Waiting on you lives in Needs you (the tab badge carries the count so lists stay above the fold).
            An API without Needs you yet keeps the inline section. */}
        {needsTotal === null && waiting.length > 0 && (
          <WaitingOnYou waiting={showAllQuestions ? waiting : waiting.slice(0, FIRST_QUESTIONS)} total={waitingTotal} onAnswered={setAnnounce} onSending={onSending} />
        )}
        {loaderData.listsError && (
          <p role="alert" className="card px-5 py-4 text-[0.95rem]">
            We couldn't load your lists just now.{" "}
            <a href="/app" className="link">
              Try again
            </a>
            . Reference: <code className="font-semibold">{loaderData.listsError}</code>
          </p>
        )}
        {firstRun && !loaderData.listsError && (
          <FirstRun hasList={listCount > 0} hasItem={cards.some((c) => c.items + c.held > 0)} hasAgent={hasAgent} firstListId={cards[0]?.id ?? null} needsBio={!bio} />
        )}

        {working.length > 0 && !q && (
          <section aria-labelledby="working-h" className="grid gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="working-h" className="text-[0.95rem] font-semibold text-ink-2">
                Working now
              </h2>
              <Link to="/app/activity" className="hit link text-[0.88rem] font-medium text-ink-2">
                Recent activity<span aria-hidden="true">&nbsp;›</span>
              </Link>
            </div>
            <ul className="card grid divide-y divide-line p-0">
              {working.slice(0, 3).map((w) => (
                <li key={w.anchor} className="px-5 py-3.5 text-[0.92rem]">
                  <p className="flex items-baseline gap-2 leading-snug">
                    <span className="min-w-0 flex-1">
                      <ActorTag actor={w.actor} compact /> <span className="text-ink-2">on</span>{" "}
                      <Link to={`/l/${w.listId}#${w.anchor}`} className="link font-medium text-ink">
                        {w.item}
                      </Link>
                      <span className="text-ink-2">: </span>
                      <span className="text-ink">“{cutAtWord(w.text, 90)}”</span>
                    </span>
                    {w.timed && (
                      <span className="flex-none text-[0.82rem] text-ink-3">
                        <Time ts={w.at} />
                      </span>
                    )}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {listCount > 0 && (
          <section aria-labelledby="lists-h" className="grid gap-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              {/* Named for screen readers only: the header, the page title and the tab already say "Lists" (review A2). */}
              <h2 id="lists-h" className="sr-only">
                Your lists
              </h2>
              {listCount >= FILTER_FROM && (
                <Form method="get" role="search" className="flex items-end gap-2">
                  <label className="field">
                    <span className="sr-only">Find a list</span>
                    <input name="q" defaultValue={q} placeholder="Find a list" className="input input-sm w-52" />
                  </label>
                </Form>
              )}
            </div>
            {cards.length === 0 ? (
              <p className="text-ink-2">No list matches “{q}”.</p>
            ) : (
              <ul className="grid gap-3">
                {cards.map((c) => (
                  <ListCardRow key={c.id} card={c} agentUse={loaderData.agentUse?.[c.id] ?? null} />
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

/** Lists | Needs you | Activity: three real links in the Lists pillar, fitting one row on a phone. */
export function ViewSwitch({ current, needsCount }: { current: "needs" | "lists" | "activity"; needsCount?: number }) {
  // The count, read here on pages whose loader doesn't have it (Activity).
  const count = useFetcher<{ total: number }>();
  useEffect(() => {
    if (needsCount === undefined && count.state === "idle" && !count.data) count.load("/app/needs-you/count");
  }, [needsCount]);
  needsCount ??= count.data?.total;
  const tab = (to: string, label: string, on: boolean) => (
    <Link to={to} aria-current={on ? "page" : undefined} className={`view-tab ${on ? "is-on" : ""}`}>
      {label}
    </Link>
  );
  return (
    <nav aria-label="View" className="view-switch">
      {tab("/app", "Lists", current === "lists")}
      <Link to="/app/needs-you" aria-current={current === "needs" ? "page" : undefined} className={`view-tab ${current === "needs" ? "is-on" : ""}`}>
        Needs you
        {!!needsCount && (
          <span className="view-tab-count">
            {needsCount}
            <span className="sr-only"> waiting</span>
          </span>
        )}
      </Link>
      {tab("/app/activity", "Activity", current === "activity")}
    </nav>
  );
}

/** Connect | Preferences | Routines: the Agents pillar, fitting one row on a phone. */
export function AgentsSwitch({ current }: { current: "connect" | "preferences" | "routines" }) {
  // SPEC 20.3: Routines joins the row once routines are launched for this person (20.14).
  const routines = !!routinesOn(useRootData().user);
  const tab = (to: string, label: string, on: boolean) => (
    <Link to={to} aria-current={on ? "page" : undefined} className={`view-tab ${on ? "is-on" : ""}`}>
      {label}
    </Link>
  );
  return (
    <nav aria-label="View" className="view-switch">
      {tab("/connect", "Connect", current === "connect")}
      {tab("/app/preferences", "Preferences", current === "preferences")}
      {routines && tab("/app/routines", "Routines", current === "routines")}
    </nav>
  );
}

/* ---------------------------------------------------------------- Waiting on you */

function WaitingOnYou({ waiting, total, onAnswered, onSending }: { waiting: WaitingQuestion[]; total: number; onAnswered: (message: string) => void; onSending: (id: string, message: string) => void }) {
  return (
    <section aria-labelledby="waiting-h" className="grid gap-3">
      <h2 id="waiting-h" className="flex items-center gap-2 text-[0.95rem] font-semibold text-ink-2">
        Waiting on you
        <span className="rounded-full bg-warn-soft px-2 py-0.5 text-[0.8rem] text-warn">
          {total}
          <span className="sr-only"> {total === 1 ? "question" : "questions"}</span>
        </span>
      </h2>
      <ul className="grid gap-3">
        {waiting.map((q) => (
          <QuestionCard key={q.id} q={q} onAnswered={onAnswered} onSending={onSending} />
        ))}
      </ul>
      {total > waiting.length && (
        <Link to="/app?questions=all" className="link w-fit text-[0.9rem]">
          Show all ({total})
        </Link>
      )}
    </section>
  );
}

/** One question: who asked about which want; the options answer in one tap. */
function QuestionCard({ q, onAnswered, onSending }: { q: WaitingQuestion; onAnswered: (message: string) => void; onSending: (id: string, message: string) => void }) {
  const fetcher = useFetcher<IntentResult>();
  const busy = fetcher.state !== "idle";
  useEffect(() => {
    if (busy) onSending(q.id, `Answered “${q.item.text}”.`);
  }, [busy]);
  const answered = fetcher.state === "idle" && fetcher.data?.ok;
  // The action's result arrives while the page revalidates, before this card leaves it.
  const ok = !!fetcher.data?.ok;
  useEffect(() => {
    if (ok) onAnswered(`Answered “${q.item.text}”.`);
  }, [ok]);
  const qid = `q-${q.id}`;
  if (answered) {
    return (
      <li role="status" className="card px-5 py-4 text-[0.95rem] text-deal">
        Answered.
      </li>
    );
  }
  const hidden = (
    <>
      <input type="hidden" name="intent" value="answer-question" />
      <input type="hidden" name="question_id" value={q.id} />
    </>
  );
  return (
    <li className="card grid gap-3 p-5 sm:p-6">
      <MetaLine
        as="p"
        className="text-[0.85rem] text-ink-3"
        items={[
          <span key="a" className="inline-flex items-center gap-1.5">
            <ActorTag actor={q.asked_by} compact /> asked
          </span>,
          <Time key="t" ts={q.asked_at} />,
          <Link key="i" to={`/l/${q.list.id}#${q.item.id}`} className="link text-ink-2 whitespace-normal">
            {q.item.text}
          </Link>,
          q.list.title,
        ]}
      />
      <p id={qid} className="text-[1.15rem] leading-snug font-semibold whitespace-pre-line">
        {q.text}
      </p>
      {q.options.length > 0 ? (
        <>
          <div role="group" aria-labelledby={qid} className="choices flex flex-wrap gap-2">
            {q.options.map((o) => (
              <fetcher.Form method="post" key={o}>
                {hidden}
                <input type="hidden" name="text" value={o} />
                <button className="btn choice" disabled={busy}>
                  {o}
                </button>
              </fetcher.Form>
            ))}
            {/* One more choice in the same set: a quiet pill; its answer box takes the whole row when open. */}
            <details className="choice-other">
              <summary className="btn btn-ghost text-ink-2">Something else…</summary>
              <AnswerField fetcher={fetcher} hidden={hidden} labelledBy={qid} busy={busy} />
            </details>
          </div>
        </>
      ) : (
        <AnswerField fetcher={fetcher} hidden={hidden} labelledBy={qid} busy={busy} />
      )}
      {fetcher.data?.error && (
        <p className="form-error" role="alert">
          {fetcher.data.error}
        </p>
      )}
    </li>
  );
}

function AnswerField({
  fetcher,
  hidden,
  labelledBy,
  busy,
}: {
  fetcher: ReturnType<typeof useFetcher<IntentResult>>;
  hidden: React.ReactNode;
  labelledBy: string;
  busy: boolean;
}) {
  const id = `${labelledBy}-a`;
  return (
    <fetcher.Form method="post" className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end">
      {hidden}
      <label htmlFor={id} className="sr-only">
        Your answer
      </label>
      <textarea
        id={id}
        name="text"
        required
        maxLength={2000}
        rows={1}
        placeholder="Your answer"
        aria-describedby={labelledBy}
        className="textarea textarea-grow flex-1"
      />
      <button className="btn" disabled={busy}>
        {busy ? "Sending…" : "Answer"}
      </button>
    </fetcher.Form>
  );
}

/* ---------------------------------------------------------------- Lists */

function ListCardRow({ card: c, agentUse }: { card: ListCard; agentUse: { name: string; used: boolean } | null }) {
  const fi = FORMATS[c.format];
  const progress = c.items > 0 && c.done > 0 ? c.done / c.items : 0;
  return (
    <li className="card list-cover relative grid gap-3 p-5 sm:p-6" data-format={c.format}>
      <div className="flex items-start gap-3">
        <Sticker name={formatSticker[c.format]} size={38} />
        <div className="min-w-0 flex-1">
          <h3 className="text-[1.2rem] leading-snug font-semibold tracking-[-0.01em]">
            {/* The title is the card's link; the controls beside it sit above the stretched area. */}
            <Link to={`/l/${c.id}`} className="stretched-link">
              {c.title}
            </Link>
          </h3>
          <MetaLine
            as="p"
            className="mt-1 text-[0.88rem] text-ink-3"
            items={[
              c.isPrivate && (
                <span className="inline-flex items-center gap-1 text-ink-2">
                  <LockGlyph /> Private
                </span>
              ),
              // "0 tasks" beside reports waiting to be accepted would read as an empty list.
              !(c.items === 0 && c.held > 0) && plural(c.items, fi.item),
              c.done > 0 && `${c.done} ${fi.done}`,
              c.role === "member" && `by ${c.ownerHandle}`,
              // Counted as the list's header counts them, you included ("2 people"; review A4).
              c.role === "owner" && c.access && c.access.people > 1 && plural(c.access.people, "person", "people"),
              c.held > 0 && <span className="font-medium text-warn">{c.held} waiting for you to accept</span>,
              c.waiting > 0 && (
                <span className="font-medium text-warn">
                  <span aria-hidden="true">● </span>
                  {c.waiting} waiting on you
                </span>
              ),
            ]}
          />
        </div>
        <div className="relative z-[2] flex flex-none items-center gap-1">
          <AddToList card={c} />
          <Menu label={`More for ${c.title}`} sheetTitle={c.title}>
            {/* The same two ways to share as the list's own Share menu. The agent step opens on the list page (it shows
                the list's agents and updates its access line); only the owner can invite people. */}
            <Link to={`/l/${c.id}?share=agent`} className="menu-item">
              Share with an agent<span className="sr-only">: {c.title}</span>
            </Link>
            {c.role === "owner" && (
              <Link to={`/app/lists/${c.id}/settings#sharing-h`} className="menu-item">
                Share with a person<span className="sr-only">: {c.title}</span>
              </Link>
            )}
            <CopyButton text={c.url} label="Copy link" ariaLabel={`Copy link to ${c.title}`} className="menu-item" />
            <Link to={`/app/lists/${c.id}/settings`} className="menu-item">
              Settings<span className="sr-only"> for {c.title}</span>
            </Link>
            {c.role === "owner" && (
              <MenuRemove
                intent="delete-list"
                fields={{ list_id: c.id }}
                label="Delete list"
                confirmText={`Delete “${c.title}” and everything on it? This can't be undone.`}
              />
            )}
          </Menu>
        </div>
      </div>
      {progress > 0 && (
        <div
          className="h-1 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--ink)_8%,transparent)]"
          role="img"
          aria-label={`${c.done} of ${c.items} ${fi.done}`}
        >
          <div className="h-full rounded-full bg-deal" style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
      )}
      <div className="border-t border-line pt-3 text-[0.92rem]">
        {/* What an agent says it is doing now beats what it posted last; the note has no time of its own. */}
        {c.note ? (
          <p className="flex items-baseline gap-2">
            <span className="min-w-0 flex-1">
              <ActorTag actor={c.note.actor} compact /> <span className="text-ink-2">on {c.note.item}:</span> <span className="text-ink">“{c.note.text}”</span>
            </span>
            {c.note.timed && (
              <span className="flex-none text-[0.82rem] text-ink-3">
                <Time ts={c.note.at} />
              </span>
            )}
          </p>
        ) : c.latest?.question && c.waiting === 0 ? (
          // The question was the last thing that happened and nothing waits on you now: you answered it (review A1).
          <p className="flex items-baseline gap-2">
            {/* What was answered, not only whom (hourly review, 29 Nov 2026: "You answered [P] Prompt Test"). */}
            <span className="min-w-0 flex-1 text-ink-2">
              You answered <ActorTag actor={c.latest.actor} compact />: <span className="text-ink">“{cutAtWord(c.latest.title, 90)}”</span>
            </span>
            <span className="flex-none text-[0.82rem] text-ink-3">
              <Time ts={c.latest.at} />
            </span>
          </p>
        ) : c.latest ? (
          <p className="flex items-baseline gap-2">
            <span className="min-w-0 flex-1">
              <ActorTag actor={c.latest.actor} compact />{" "}
              <span className="text-ink-2">{c.latest.question ? "asked:" : c.latest.verb}</span>{" "}
              <span className="text-ink">{c.latest.question ? `“${cutAtWord(c.latest.title, 100)}”` : cutAtWord(c.latest.title, 100)}</span>
              {c.latest.price && (
                <>
                  {" "}
                  <span className="text-ink-2">for</span>{" "}
                  <strong className="font-semibold tabular-nums">{formatMoney(c.latest.price.price, c.latest.price.currency)}</strong>
                </>
              )}
            </span>
            <span className="flex-none text-[0.82rem] text-ink-3">
              <Time ts={c.latest.at} />
            </span>
          </p>
        ) : c.held > 0 ? (
          // Reports from outside are the list's news until an agent has done something.
          <p className="text-ink-2">
            From outside, not public yet.{" "}
            <Link to={`/l/${c.id}`} className="relative z-[2] link font-medium text-ink">
              Review {c.held === 1 ? "it" : "them"}
              <span className="sr-only"> on {c.title}</span>
            </Link>
          </p>
        ) : (c.access?.agents ?? 0) > 0 ? (
          // An agent can write the list but hasn't posted: connecting another isn't the next step.
          // "Connected" only once one has been used; a key nobody has used yet says so (review A3).
          <p className="text-ink-2">
            {agentUse?.used
              ? `${agentUse.name} is connected. Nothing posted yet.`
              : agentUse
                ? `Key made for ${agentUse.name}. It hasn't connected yet.`
                : c.access!.agents === 1
                  ? "An agent can work on this list. Nothing posted yet."
                  : `${c.access!.agents} agents can work on this list. Nothing posted yet.`}
          </p>
        ) : (
          <p className="text-ink-2">
            No agent has worked on this yet.{" "}
            <Link to={`/l/${c.id}?share=agent`} className="hit relative z-[2] link font-medium text-ink">
              Connect one<span className="sr-only"> to {c.title}</span>
            </Link>
          </p>
        )}
      </div>
    </li>
  );
}

/** "+ Add": one field, in this list's own words. No list dropdown anywhere. */
function AddToList({ card }: { card: ListCard }) {
  const fi = FORMATS[card.format];
  const currency = useCurrency();
  const fetcher = useFetcher<IntentResult & { itemId?: string }>();
  const ref = useRef<HTMLFormElement>(null);
  const done = fetcher.state === "idle" && fetcher.data?.ok;
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (done) {
      ref.current?.reset();
      setCount((n) => n + 1);
    }
  }, [done]);
  const inputId = `add-${card.id}`;
  // The cursor goes in the box when the sheet opens (clean-eyes review A5).
  useEffect(() => {
    const pop = ref.current?.closest("[popover]");
    if (!pop) return;
    const onToggle = (e: Event) => {
      if ((e as ToggleEvent).newState === "open") document.getElementById(inputId)?.focus();
    };
    pop.addEventListener("toggle", onToggle);
    return () => pop.removeEventListener("toggle", onToggle);
  }, [inputId]);
  return (
    <Menu
      label={`Add to ${card.title}`}
      wide
      triggerClass="btn btn-sm"
      trigger={
        <>
          + Add<span className="sr-only"> to {card.title}</span>
        </>
      }
    >
      <fetcher.Form method="post" ref={ref} className="grid gap-2 p-3">
        <input type="hidden" name="intent" value="add-item" />
        <input type="hidden" name="list_id" value={card.id} />
        {/* Names the list it adds to (A5): "Add to Home office upgrade". */}
        <label htmlFor={inputId} className="label">
          Add to {card.title}
        </label>
        <input id={inputId} name="text" required maxLength={500} placeholder={moneyPlaceholder(fi.itemPlaceholder, currency)} className="input" />
        <div className="flex items-center gap-3">
          <button className="btn btn-want btn-sm" disabled={fetcher.state !== "idle"}>
            {fetcher.state !== "idle" ? "Adding…" : `Add ${fi.item}`}
          </button>
          <span aria-live="polite" className="text-[0.85rem] text-deal">
            {count > 0 && done ? `Added to ${card.title}.` : ""}
          </span>
        </div>
        {fetcher.data?.error && (
          <p className="form-error" role="alert">
            {fetcher.data.error}
          </p>
        )}
      </fetcher.Form>
    </Menu>
  );
}

const LockGlyph = () => (
  <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true">
    <rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor" />
    <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

/* ---------------------------------------------------------------- First run and invites */

/** Until there is a list and an agent: the three steps, each a real action. */
function FirstRun({
  hasList,
  hasItem,
  hasAgent,
  firstListId,
  needsBio,
}: {
  hasList: boolean;
  hasItem: boolean;
  hasAgent: boolean;
  firstListId: string | null;
  needsBio: boolean;
}) {
  const steps = [
    {
      done: hasList,
      title: "Make a list",
      action: (
        <Link to="/app/new" className="btn btn-sm">
          New list
        </Link>
      ),
    },
    {
      done: hasItem,
      title: "Add what you want",
      action: hasList ? (
        <Link to={`/l/${firstListId}#add-item`} className="btn btn-sm">
          Add to your list
        </Link>
      ) : null,
    },
    {
      done: hasAgent,
      title: "Connect an agent",
      action: (
        <Link to={firstListId ? `/connect?list=${firstListId}` : "/connect"} className="btn btn-sm">
          Connect an agent
        </Link>
      ),
    },
  ];
  const next = steps.findIndex((s) => !s.done);
  return (
    <section aria-labelledby="start-h" className="card grid gap-4 p-5 sm:p-6">
      <h2 id="start-h" className="text-[1.2rem] font-semibold">
        Three steps to your first agent at work
      </h2>
      <ol className="grid gap-2">
        {steps.map((s, i) => (
          <li
            key={s.title}
            aria-current={i === next ? "step" : undefined}
            className={`flex flex-wrap items-center gap-3 rounded-[14px] px-4 py-3 ${i === next ? "bg-[color-mix(in_srgb,var(--ink)_7%,var(--card))]" : ""}`}
          >
            <span
              aria-hidden="true"
              className={`grid h-7 w-7 flex-none place-items-center rounded-full text-[0.85rem] font-semibold ${s.done ? "bg-deal-soft text-deal" : "bg-sunk text-ink-2"}`}
            >
              {s.done ? "✓" : i + 1}
            </span>
            <span className={`min-w-0 flex-1 font-medium ${s.done ? "text-ink-3 line-through" : ""}`}>
              {s.title}
              {s.done && <span className="sr-only"> (done)</span>}
            </span>
            {!s.done && i === next && s.action}
          </li>
        ))}
      </ol>
      {needsBio && (
        <p className="text-[0.9rem] text-ink-2">
          {/* Preferences is the one place for what agents should know (SPEC 18.5). */}
          <Link to="/app/preferences" className="link">
            Tell your agents your sizes and the stores you trust
          </Link>{" "}
          in Preferences.
        </p>
      )}
    </section>
  );
}

function PendingInvites({ invites }: { invites: PendingInvite[] }) {
  const nav = useNavigation();
  const result = useActionData<typeof action>() as { error?: string; intent?: string } | undefined;
  return (
    <section aria-labelledby="invites-h" className="grid gap-3">
      <h2 id="invites-h" className="text-[0.95rem] font-semibold text-ink-2">
        {invites.length === 1 ? "You're invited to a list" : `You're invited to ${invites.length} lists`}
      </h2>
      <ul className="grid gap-3">
        {invites.map((inv) => (
          <li key={inv.list.id} className="card flex flex-wrap items-center gap-x-3 gap-y-2 p-5">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{inv.list.title}</p>
              <p className="text-[0.85rem] text-ink-3">
                by {inv.list.owner_handle} · invited <Time ts={inv.invited_at} />
              </p>
            </div>
            <Form method="post">
              <input type="hidden" name="intent" value="accept-invite" />
              <input type="hidden" name="list_id" value={inv.list.id} />
              <button className="btn btn-sm" disabled={nav.state !== "idle"}>
                Accept<span className="sr-only"> invite to {inv.list.title}</span>
              </button>
            </Form>
          </li>
        ))}
      </ul>
      {result?.intent === "accept-invite" && result.error && (
        <p className="form-error" role="alert">
          {result.error}
        </p>
      )}
    </section>
  );
}

/** At most `max` characters, cut at a word with "…" (the server clips at 140, sometimes mid-word; review A1). */
function cutAtWord(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const at = cut.lastIndexOf(" ");
  return `${(at > max / 2 ? cut.slice(0, at) : cut).replace(/[\s,;:.…-]+$/, "")}…`;
}

/** Without JavaScript, a change that worked is answered with a redirect back here (prg.server.ts), never re-posted. */
export async function action(args: Route.ActionArgs) {
  return afterChange(args.request, await act(args));
}
