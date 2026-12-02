import { StickerHeading } from "~/components/Sticker";
/**
 * /app/activity: everything that happened on the person's lists, newest first (GET /me/activity): finds, prices,
 * questions and answers, comments, what was added, bought or done, their own actions included. One plain sentence a
 * row; a burst of the same thing from one actor on one list folds into one row, so twenty finds never bury a question.
 * Routine changes fold the same way, and read quieter than what agents found (hourly review, 28 Nov 2026). A type the
 * page doesn't know shows no row (app/lib/activity.ts). Filter by list with one row of chips.
 */
import { afterChange } from "~/lib/prg.server";
import { orFallback, orUnavailable } from "~/lib/degrade.server";
import { data, Link } from "react-router";
import type { Route } from "./+types/app-activity";
import { ActorTag } from "~/components/ActorTag";
import { ForYou, hasForYou, type ForYouData } from "~/components/ForYou";
import { LiveUpdates } from "~/components/LiveUpdates";
import { Time } from "~/components/Time";
import { api, apiOptional } from "~/lib/api.server";
import { loadCards } from "~/lib/app-home.server";
import { requireUser } from "~/lib/auth.server";
import { formatMoney } from "~/lib/format";
import { handleWriterIntent } from "~/lib/intents.server";
import { FORMATS } from "~/lib/formats";
import { routinesOn } from "~/lib/routines";
import { routineAction, ROUTINE_INTENTS } from "~/lib/routines.server";
import { assertSameOrigin } from "~/lib/session.server";
import { waitingQuestions, type WaitingQuestion } from "~/lib/waiting.server";
import { type Activity, claimWords, groupEvents, reactionWords, routineBurst, routineChange } from "~/lib/activity";
import type { ListFormat, ListSummary, Page, RoutineChangeRecord, RoutineNotice } from "~/lib/types";
import { ViewSwitch } from "./app";

export function meta() {
  return [{ title: "Activity · The Want MCP" }, { name: "robots", content: "noindex" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  const url = new URL(request.url);
  const listId = url.searchParams.get("list") || null;
  const cursor = url.searchParams.get("cursor");
  const [lists, feedResult, forYouData] = await Promise.all([
    api<ListSummary[]>(request, "/me/lists"),
    orUnavailable(api<Page<Activity>>(request, "/me/activity", { query: { list_id: listId, cursor, limit: 60 } }), "/app/activity"),
    !cursor && routinesOn(user)
      ? Promise.all([
          api<{ data: RoutineChangeRecord[] }>(request, "/me/routine-changes").then((r) => r.data).catch(() => [] as RoutineChangeRecord[]),
          apiOptional<Page<RoutineNotice>>(request, "/me/notices").then((r) => (r?.data ?? []).filter((n) => !n.seen)).catch(() => [] as RoutineNotice[]),
          waitingQuestions(request).catch(() => ({ questions: [] as WaitingQuestion[], count: 0 })),
        ]).then(([changes, notices, waiting]) => ({
          forYou: {
            changes: listId ? changes.filter((c) => c.routine.list.id === listId) : changes,
            blocked: [],
            keyOk: true,
            notices: listId ? notices.filter((n) => n.list?.id === listId) : notices,
          } satisfies ForYouData,
          waitingItems: waiting.questions.map((q) => q.item.id),
        }))
      : null,
  ]);
  const feed: Page<Activity> = feedResult.value ?? { data: [], next_cursor: null };
  const feedUnavailable = feedResult.unavailable;
  const chips = [...lists].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).map((l) => ({ id: l.id, title: l.title }));
  // Each list's own words for a burst ("12 products", "3 questions").
  const formats = Object.fromEntries(lists.map((l) => [l.id, l.format ?? "shopping"])) as Record<string, ListFormat>;
  // What agents say they are doing now (status_note), on the first page only.
  const working = cursor
    ? []
    : (await orFallback(loadCards(request, []), [], "/app/activity"))
        .filter((c) => c.note && (!listId || c.id === listId))
        .map((c) => ({ listId: c.id, listTitle: c.title, ...c.note! }))
        .sort((a, b) => b.at.localeCompare(a.at));
  return data(
    {
      chips,
      formats,
      listId,
      cursor,
      feed,
      working,
      feedUnavailable,
      forYou: forYouData?.forYou ?? null,
      waitingItems: forYouData?.waitingItems ?? [],
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

async function act({ request }: Route.ActionArgs) {
  assertSameOrigin(request);
  const form = await request.formData();
  if (ROUTINE_INTENTS.has(String(form.get("intent")))) return routineAction(request, form);
  return handleWriterIntent(request, form);
}

export default function Activity({ loaderData }: Route.ComponentProps) {
  const { chips, formats, listId, cursor, feed, working, feedUnavailable, forYou, waitingItems } = loaderData;
  const q = (id: string | null, c?: string | null) => {
    const p = new URLSearchParams();
    if (id) p.set("list", id);
    if (c) p.set("cursor", c);
    const s = p.toString();
    return `/app/activity${s ? `?${s}` : ""}`;
  };
  return (
    <div className="bg-sunk">
      <div className="mx-auto grid w-full max-w-[47.5rem] grid-cols-[minmax(0,1fr)] gap-6 px-4 pt-8 pb-16 sm:pt-10">
        <header className="book-panel book-panel-compact book-lilac grid gap-5">
          <StickerHeading sticker="activity" className="text-[2rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[2.4rem]">Activity</StickerHeading>
          <ViewSwitch current="activity" />
          {/* Says what it holds (review C1). */}
          <p className="text-[0.92rem] text-ink-2">Everything on your lists, newest first: what was found, questions and answers, comments, and what was bought or done.</p>
        </header>
        <LiveUpdates query="scope=me" />

        {chips.length > 1 && (
          <nav aria-label="Show activity for" className="activity-chips -mx-4 flex min-w-0 flex-nowrap gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
            <Link to={q(null)} aria-current={!listId ? "page" : undefined} className={`chip-link ${!listId ? "is-on" : ""}`}>
              All lists
            </Link>
            {chips.map((c) => (
              <Link key={c.id} to={q(c.id)} aria-current={listId === c.id ? "page" : undefined} className={`chip-link ${listId === c.id ? "is-on" : ""}`}>
                {c.title}
              </Link>
            ))}
          </nav>
        )}

        {hasForYou(forYou) && <ForYou data={forYou} waitingItems={waitingItems} />}

        {working.length > 0 && (
          <section aria-labelledby="working-h" className="grid gap-2">
            <h2 id="working-h" className="text-[0.95rem] font-semibold text-ink-2">
              Working now
            </h2>
            <ul className="card grid divide-y divide-line p-0">
              {working.map((w) => (
                <li key={w.anchor} className="px-5 py-4">
                  <p className="leading-snug">
                    <ActorTag actor={w.actor} compact /> <span className="text-ink-2">on</span>{" "}
                    <Link to={`/l/${w.listId}#${w.anchor}`} className="link font-medium">
                      {w.item}
                    </Link>
                  </p>
                  <p className="mt-0.5 whitespace-pre-line text-ink-2">“{w.text}”</p>
                  <p className="mt-0.5 text-[0.85rem] text-ink-3">
                    {w.listTitle} · {w.timed ? "" : "in progress since "}
                    <Time ts={w.at} />
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {feedUnavailable ? (
          <p role="alert" className="card px-5 py-4 text-[0.95rem]">
            We couldn't load the activity just now.{" "}
            <a href="/app/activity" className="link">
              Try again
            </a>
            . Reference: <code className="font-semibold">{feedUnavailable}</code>
          </p>
        ) : feed.data.length === 0 ? (
          <div className="card grid justify-items-start gap-3 p-6">
            <p className="font-semibold">Nothing has happened yet</p>
            <p className="text-ink-2">
              {chips.length === 0
                ? "Make a list and connect an agent — everything your agents find, ask or update shows here."
                : "When an agent finds something, asks you a question or posts an update, it shows here."}
            </p>
            <div className="flex flex-wrap gap-2">
              {chips.length === 0 && (
                <Link to="/app/new" className="btn btn-want btn-sm">
                  Make a list
                </Link>
              )}
              <Link to={listId ? `/connect?list=${listId}` : "/connect"} className="btn btn-sm">
                Connect an agent
              </Link>
            </div>
          </div>
        ) : (
          <ol className="card grid divide-y divide-line p-0">
            {groupEvents(feed.data).map((g) => (
              <ActivityRow key={g[0].id} group={g} format={formats[g[0].list.id] ?? "shopping"} />
            ))}
          </ol>
        )}

        {(cursor || feed.next_cursor) && (
          <div className="flex gap-3">
            {cursor && (
              <Link to={q(listId)} className="btn btn-sm">
                Newest
              </Link>
            )}
            {feed.next_cursor && (
              <Link to={q(listId, feed.next_cursor)} className="btn btn-sm">
                Older
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

type ActivityEvent = Activity;
const routinesOf = (listId: string) => `/app/lists/${listId}/settings#routines`;

const money = (p: ActivityEvent["text"]["price"]) => (p ? formatMoney(p.amount, p.currency) : null);

/** Who, in the sentence: "You", or the agent's or person's name. */
function Who({ e, quiet = false }: { e: ActivityEvent; quiet?: boolean }) {
  const weight = quiet ? "font-medium" : "font-semibold";
  if (e.by === "you") return <span className={weight}>You</span>;
  return (
    <span className={weight}>
      {e.actor.name}
      {e.by === "your_agent" && <span className="sr-only">, your agent</span>}
    </span>
  );
}

/** At most `max` characters, cut at a word: item texts can be paragraphs. */
const cut = (t: string, max = 70) => {
  if (t.length <= max) return t;
  const c = t.slice(0, max);
  const at = c.lastIndexOf(" ");
  return `${(at > max / 2 ? c.slice(0, at) : c).replace(/[\s,;:.…-]+$/, "")}…`;
};
const quote = (t: string | undefined, max = 200) => (t ? `“${cut(t, max)}”` : "");

/** One event as a plain sentence after its actor. */
function sentence(e: ActivityEvent): React.ReactNode {
  const t = e.text;
  const item = e.item?.text;
  switch (e.type) {
    case "entry.listed": {
      if (t.accepted) return <>accepted the suggestion {quote(t.entry_title)}</>;
      const p = money(t.price);
      return p ? (
        <>
          found {t.entry_title} for <strong className="font-semibold tabular-nums">{p}</strong>
        </>
      ) : (
        <>posted {quote(t.entry_title)}</>
      );
    }
    case "entry.suggested":
      return e.actor.kind === "outsider" ? <>suggested {quote(t.entry_title)}</> : <>suggested {quote(t.entry_title)} from outside</>;
    case "price.posted":
      return (
        <>
          checked {t.entry_title}: <strong className="font-semibold tabular-nums">{money(t.price)}</strong>
        </>
      );
    case "comment.created":
      return <>commented: {quote(t.comment)}</>;
    case "question.asked":
      return <>asked: {quote(t.question)}</>;
    case "question.answered":
      return (
        <>
          answered {quote(t.answer)}
          {t.question && <span className="text-ink-2"> to {quote(t.question, 90)}</span>}
        </>
      );
    case "item.created":
      return <>added {quote(item, 90)}</>;
    case "item.purchased": {
      const p = money(t.price);
      return (
        <>
          bought {quote(item)}
          {p && (
            <>
              {" "}
              for <strong className="font-semibold tabular-nums">{p}</strong>
            </>
          )}
        </>
      );
    }
    case "item.status_changed": {
      const what =
        t.status === "done" ? <>marked {quote(item)} done</> : t.status === "archived" ? <>archived {quote(item)}</> : t.status === "in_progress" ? <>started on {quote(item)}</> : t.status === "waiting_on_owner" ? <>is waiting on you about {quote(item)}</> : <>reopened {quote(item)}</>;
      return (
        <>
          {what}
          {t.status_note && <>: {quote(t.status_note)}</>}
        </>
      );
    }
    case "list.claimed":
      return <>{claimWords(t)}</>;
    case "member.left":
      return <>left the list</>;
    case "item.reacted":
    case "entry.reacted": {
      const r = reactionWords(t, item);
      return (
        <>
          {r.did} {quote(r.on, 90)}
          {r.label && <> {r.label}</>}
        </>
      );
    }
    case "routine.changed": {
      const { did, name } = routineChange(t);
      return name ? (
        <>
          {did}: {name}
        </>
      ) : (
        <>{did}</>
      );
    }
    // groupEvents leaves out every other type: nothing here would be true and say something.
    default:
      return null;
  }
}

/** A folded burst, in the list's own words: "found 12 products", "posted 3 updates", "added 5 questions". */
function burst(g: ActivityEvent[], format: ListFormat): React.ReactNode {
  const n = g.length;
  const fi = FORMATS[format];
  switch (g[0].type) {
    case "entry.listed":
      return <>{format === "shopping" ? "found" : format === "research" ? "answered with" : "posted"} {n} {fi.entries}</>;
    case "entry.suggested":
      return <>suggested {n} {fi.entries}</>;
    case "price.posted":
      return <>checked {n} prices</>;
    case "routine.changed":
      return <>{routineBurst(g)}</>;
    default:
      return <>added {n} {fi.items}</>;
  }
}

/** One row: the sentence, then the want it's about (a link to it on the list), the list and when. */
function ActivityRow({ group, format }: { group: ActivityEvent[]; format: ListFormat }) {
  const e = group[0];
  const href = (x: ActivityEvent) => `/l/${x.list.id}${x.item ? `#${x.item.id}` : ""}`;
  const routine = e.type === "routine.changed";
  if (group.length > 1) {
    return (
      <li className={`px-5 py-4 ${routine ? "is-quiet text-[0.92rem] text-ink-2" : ""}`} data-type={e.type}>
        <p className="leading-snug">
          <Who e={e} quiet={routine} /> {burst(group, format)} on{" "}
          <Link to={routine ? routinesOf(e.list.id) : `/l/${e.list.id}`} className="link font-medium">
            {e.list.title}
          </Link>
        </p>
        <p className="mt-0.5 text-[0.85rem] text-ink-3">
          <Time ts={e.at} />
        </p>
        <details className="group mt-1">
          <summary className="textlink-btn text-[0.85rem]">
            Show all {group.length}
          </summary>
          <ul className="mt-2 grid gap-2 border-l border-line pl-3">
            {group.map((x) => (
              <li key={x.id} className="text-[0.92rem] leading-snug">
                {x.type === "item.created" && x.item ? (
                  <Link to={href(x)} className="link">
                    {cut(x.item.text, 90)}
                  </Link>
                ) : (
                  sentence(x)
                )}
                {x.item && x.type !== "item.created" && (
                  <>
                    {" "}
                    <span className="text-ink-3">·</span>{" "}
                    <Link to={href(x)} className="link text-ink-2">
                      {cut(x.item.text)}
                    </Link>
                  </>
                )}
              </li>
            ))}
          </ul>
        </details>
      </li>
    );
  }
  return (
    <li className={`px-5 py-4 ${routine ? "is-quiet text-[0.92rem] text-ink-2" : ""}`} data-type={e.type}>
      <p className="leading-snug break-words">
        <Who e={e} quiet={routine} /> {sentence(e)}
      </p>
      <p className="mt-0.5 text-[0.85rem] text-ink-3">
        {e.item && (
          <>
            <Link to={href(e)} className="link text-ink-2">
              {e.type === "item.created" ? "Open it" : cut(e.item.text)}
            </Link>{" "}
            ·{" "}
          </>
        )}
        {routine ? (
          <Link to={routinesOf(e.list.id)} className="link text-ink-2">
            {e.list.title}
          </Link>
        ) : (
          e.list.title
        )}{" "}
        · <Time ts={e.at} />
      </p>
    </li>
  );
}

/** Without JavaScript, a change that worked is answered with a redirect back here (prg.server.ts), never re-posted. */
export async function action(args: Route.ActionArgs) {
  return afterChange(args.request, await act(args));
}
