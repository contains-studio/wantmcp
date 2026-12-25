/**
 * "For you" at the top of /app (SPEC 20.3), beside "Waiting on you", once routines are launched for this person:
 * - each change one of the person's own agents made to a routine in the last 7 days, with "Claude reported you said:
 *   …" (only ever shown to this person) and Undo;
 * - routines on the person's key that are stopped for a reason they can fix (the key), grouped: "Change key";
 * - routines stopped because nobody looked at their last rounds: Resume.
 * A routine's name may be an agent's: always in quotes, as a name.
 */
import { Link, useFetcher } from "react-router";
import { Time } from "./Time";
import { actorName } from "~/lib/routines";
import type { RoutineResult } from "~/lib/routines.server";
import type { BlockReason, Routine, RoutineChangeKind, RoutineChangeRecord, RoutineNotice } from "~/lib/types";

export type ForYouData = {
  /** SPEC 26.3: unseen notices, newest first. */
  notices: RoutineNotice[];
  changes: RoutineChangeRecord[];
  blocked: Array<Routine & { list: { id: string; title: string } }>;
  keyOk: boolean;
};

const DID: Record<RoutineChangeKind, string> = {
  created: "made",
  renamed: "renamed",
  rescheduled: "changed the schedule of",
  paused: "paused",
  resumed: "resumed",
  deleted: "deleted",
  restored: "brought back",
  run_now: "ran",
  settings: "changed the settings of",
  state_reset: "reset the memory of",
};

type KeyBucket = "exa" | "agent";

const KEY_WORDS: Record<KeyBucket, Partial<Record<BlockReason, string>>> = {
  exa: {
    key_refused: "Your Exa key stopped working",
    out_of_credit: "Your Exa account ran out of credit",
    key_missing: "Your Exa key was removed",
  },
  agent: {
    key_refused: "Your AI agent key stopped working",
    out_of_credit: "Your AI agent account ran out of credit",
    key_missing: "Your AI agent key was removed",
  },
};

const KEY_CTA: Record<KeyBucket, { to: string; label: string }> = {
  exa: { to: "/app/account#keys", label: "Change key" },
  agent: { to: "/app/account#agent-keys", label: "Fix your key" },
};

export function hasForYou(d: ForYouData | null): d is ForYouData {
  return !!d && (d.notices.length > 0 || d.changes.length > 0 || d.blocked.length > 0);
}

/** How many notice rows show before "Show all" (hourly review, 29 Nov 2026: For you pushed Waiting on you two screens down). */
const FIRST_NOTICES = 3;

/** "Mon 30 Nov" for a local date (YYYY-MM-DD). */
const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).replace(",", "");

/** Several notices of one kind on one list, said once: "4 things to order by Mon 30 Nov". */
function foldedWords(ns: RoutineNotice[]): string {
  const n = ns.length;
  const first = ns[0];
  switch (first.what) {
    case "order_by":
      return first.due_on ? `${n} things to order by ${day(first.due_on)}` : `${n} things to order soon`;
    case "due_soon":
      return first.due_on ? `${n} things due ${day(first.due_on)}` : `${n} things due soon`;
    case "overdue":
      return `${n} things overdue`;
    case "at_price":
      return `${n} things at your price`;
    case "field_matched":
      return `${n} items matched "${first.routine.name}"`;
    case "notion_failing":
      return `Notion stopped accepting "${first.routine.name}"`;
    default:
      return `${n} notes from "${first.routine.name}"`;
  }
}

/** The things a folded row is about, as their own words: '"a", "b" and 2 more'. */
function foldedItems(ns: RoutineNotice[]): string {
  const texts = ns.map((x) => x.item?.text).filter((t): t is string => !!t);
  if (!texts.length) return "";
  const cut = (t: string) => (t.length > 40 ? `${t.slice(0, 40).replace(/\s+\S*$/, "")}…` : t);
  // Straight quotes, as the server's own notices beside it quote a want.
  const shown = texts.slice(0, 2).map((t) => `"${cut(t)}"`);
  return texts.length > 2 ? `${shown.join(", ")} and ${texts.length - 2} more` : shown.join(" and ");
}

/** Where a notice opens: the app's own path, from the server's full link. */
function openPath(link: string): string {
  try {
    const u = new URL(link, "https://sharelist.app");
    return `${u.pathname}${u.search}${u.hash}`;
  } catch {
    return "/app";
  }
}

export function ForYou({ data: d, waitingItems = [] }: { data: ForYouData; waitingItems?: string[] }) {
  // Key problems on the person's own key, one line per key type and cause.
  const byKey = new Map<string, { bucket: KeyBucket; reason: BlockReason; routines: typeof d.blocked }>();
  for (const r of d.blocked) {
    if (!r.blocked || !r.uses_my_key) continue;
    const bucket: KeyBucket = r.kind === "agent_check" ? "agent" : "exa";
    if (!KEY_WORDS[bucket][r.blocked.reason]) continue;
    const k = `${bucket}:${r.blocked.reason}`;
    const entry = byKey.get(k);
    if (entry) entry.routines.push(r);
    else byKey.set(k, { bucket, reason: r.blocked.reason, routines: [r] });
  }
  const unattended = d.blocked.filter((r) => r.blocked?.reason === "unattended");
  // A notice about a want that is itself waiting on the person (its question is under Waiting on you) isn't said twice.
  const skip = new Set(waitingItems);
  const shown = d.notices.filter((n) => !n.item || !skip.has(n.item.id));
  // Notices of one kind on one list (and one date) fold into one row, in the order the first of them came.
  const rows: RoutineNotice[][] = [];
  for (const n of shown) {
    const key = `${n.list?.id ?? "-"}|${n.what}|${n.what === "order_by" || n.what === "due_soon" ? (n.due_on ?? "") : ""}|${n.routine.id}`;
    const row = rows.find((r) => `${r[0].list?.id ?? "-"}|${r[0].what}|${r[0].what === "order_by" || r[0].what === "due_soon" ? (r[0].due_on ?? "") : ""}|${r[0].routine.id}` === key);
    if (row) row.push(n);
    else rows.push([n]);
  }
  if (!rows.length && !byKey.size && !unattended.length && !d.changes.length) return null;
  // Each row names its list only when the rows are about more than one.
  const manyLists = new Set(rows.map((r) => r[0].list?.id ?? "-")).size > 1;
  return (
    <section aria-labelledby="for-you-h" className="grid gap-3">
      <h2 id="for-you-h" className="text-[0.95rem] font-semibold text-ink-2">
        For you
      </h2>
      {/* What routines want to tell the person (26.3): at most three rows, then the rest behind "Show all". */}
      {rows.length > 0 && (
        <ul className="grid gap-2">
          {rows.slice(0, FIRST_NOTICES).map((r) => (
            <Notice key={r[0].id} notices={r} showList={manyLists} />
          ))}
        </ul>
      )}
      {rows.length > FIRST_NOTICES && (
        <details className="group grid gap-2">
          <summary className="textlink-btn w-fit text-[0.9rem]">
            Show all ({rows.length})
          </summary>
          <ul className="mt-2 grid gap-2">
            {rows.slice(FIRST_NOTICES).map((r) => (
              <Notice key={r[0].id} notices={r} showList={manyLists} />
            ))}
          </ul>
        </details>
      )}
      {(byKey.size > 0 || unattended.length > 0 || d.changes.length > 0) && (
        <ul className="grid gap-2">
          {[...byKey].map(([key, { bucket, reason, routines: rs }]) => (
            <li key={key} className="card flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
              <p className="min-w-0 text-[0.95rem]">
                {KEY_WORDS[bucket][reason]} on <Time ts={rs[0].blocked!.at} />; {rs.length === 1 ? "1 routine is" : `${rs.length} routines are`} stopped
              </p>
              <Link to={KEY_CTA[bucket].to} className="btn btn-sm btn-want">
                {KEY_CTA[bucket].label}
              </Link>
            </li>
          ))}
          {unattended.map((r) => (
            <Unattended key={r.id} routine={r} keyOk={d.keyOk} />
          ))}
          {d.changes.map((c) => (
            <AgentChange key={c.id} change={c} />
          ))}
        </ul>
      )}
    </section>
  );
}

function Unattended({ routine: r, keyOk }: { routine: ForYouData["blocked"][number]; keyOk: boolean }) {
  const f = useFetcher<RoutineResult>({ key: `foryou-${r.id}` });
  const direct = r.kind === "exa_search" ? r.uses_my_key && keyOk : !(r.kind === "agent_check" && !!r.key_holder && !r.uses_my_key);
  return (
    <li className="card grid gap-2 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="min-w-0 text-[0.95rem]">
          “{r.name}” on {r.list.title}: nobody looked at its last 2 rounds
        </p>
        {direct ? (
          <f.Form method="post">
            <input type="hidden" name="intent" value="routine-resume" />
            <input type="hidden" name="routine_id" value={r.id} />
            <button className="btn btn-sm" disabled={f.state !== "idle"}>
              Resume<span className="sr-only"> “{r.name}”</span>
            </button>
          </f.Form>
        ) : (
          // Resuming moves it onto this person's key: the card says so before confirming.
          <Link to={`/app/routines#routine-${r.id}`} className="btn btn-sm">
            Resume<span className="sr-only"> “{r.name}”</span>
          </Link>
        )}
      </div>
      {f.data?.error && (
        <p className="form-error" role="alert">
          {f.data.error}
        </p>
      )}
    </li>
  );
}

function AgentChange({ change: c }: { change: RoutineChangeRecord }) {
  const f = useFetcher<RoutineResult>({ key: `undo-${c.id}` });
  const undone = f.state === "idle" && f.data?.ok;
  return (
    <li className="card grid gap-1.5 px-4 py-3">
      <p className="text-[0.95rem]">
        {actorName(c.by)} {DID[c.change]} “{c.routine.name}” on{" "}
        <Link to={`/app/lists/${c.routine.list.id}/settings#routines`} className="link">
          {c.routine.list.title}
        </Link>{" "}
        <span className="text-ink-3">
          · <Time ts={c.at} />
        </span>
      </p>
      {c.reported_words && (
        <p className="text-[0.9rem] text-ink-2">
          {actorName(c.by)} reported you said: “{c.reported_words}”
        </p>
      )}
      {undone ? (
        <p className="text-[0.88rem] text-ink-2" role="status">
          Undone.
        </p>
      ) : (
        c.can_undo && (
          <f.Form method="post" className="flex flex-wrap items-center gap-x-3">
            <input type="hidden" name="intent" value="routine-undo" />
            <input type="hidden" name="routine_id" value={c.routine.id} />
            <input type="hidden" name="change_id" value={c.id} />
            <button className="textlink-btn text-[0.9rem]" disabled={f.state !== "idle"}>
              Undo<span className="sr-only"> this change to “{c.routine.name}”</span>
            </button>
          </f.Form>
        )
      )}
      {f.data?.error && (
        <p className="form-error" role="alert">
          {f.data.error}
        </p>
      )}
    </li>
  );
}

/**
 * One notice: the server's sentence, "Open" (marks it seen, then goes to its link on this site) and ✕ (seen, gone).
 */
/**
 * One notice, or several of one kind on one list folded into one row. The whole card opens it (a stretched link, as
 * the list cards are); the ✕ is its own 44px target and dismisses everything in the row.
 */
function Notice({ notices, showList = true }: { notices: RoutineNotice[]; showList?: boolean }) {
  const f = useFetcher<RoutineResult>({ key: `notice-${notices[0].id}` });
  if (f.state !== "idle" || f.data?.ok) return null;
  const n = notices[0];
  const folded = notices.length > 1;
  const text = folded ? foldedWords(notices) : n.text;
  const items = folded ? foldedItems(notices) : "";
  // A folded row opens the list; one notice opens what it is about.
  const to = folded && n.list ? `/l/${n.list.id}` : openPath(n.link);
  const extraIds = notices
    .slice(1)
    .map((x) => `&id=${encodeURIComponent(x.id)}`)
    .join("");
  return (
    <li className="card relative flex items-start gap-3 px-4 py-3">
      <div className="grid min-w-0 flex-1 gap-0.5">
        <a href={`/app/notices/${encodeURIComponent(n.id)}/open?to=${encodeURIComponent(to)}${extraIds}`} className="stretched-link text-[0.95rem]">
          {text}
          {items && <span className="text-ink-2">: {items}</span>}
        </a>
        {showList && n.list && <span className="text-[0.82rem] text-ink-3">{n.list.title}</span>}
      </div>
      <f.Form method="post" className="relative z-[2] flex-none">
        <input type="hidden" name="intent" value="notice-seen" />
        {notices.map((x) => (
          <input key={x.id} type="hidden" name="notice_id" value={x.id} />
        ))}
        <button className="notice-x" aria-label={`Dismiss: ${text}`} title="Dismiss">
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
            <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </f.Form>
    </li>
  );
}
