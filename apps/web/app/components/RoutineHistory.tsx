/**
 * A routine's History (SPEC 20.9, 20.14 item 5): a fold under its card. Opening it loads the newest ten runs (and the
 * server counts it as the person looking: a list view); "Show older" pages back by cursor. Each run in plain words:
 * when, scheduled or Run now (and by whom), how it went, wants searched, suggestions, searches used, and the server's
 * one-line note. For stateful agent_check routines, renders structured agent run ledger rows instead. Without
 * JavaScript the fold links to the same runs as a page of its own.
 */
import { useEffect, useState } from "react";
import { useFetcher } from "react-router";
import { Time } from "./Time";
import { actorName, runOutcome, runTrigger } from "~/lib/routines";
import type { RoutineAgentRun, RoutineRun } from "~/lib/types";

export const AGENT_RUN_OUTCOME: Record<RoutineAgentRun["state"], string> = {
  claimed: "Running",
  completed: "Done",
  partial: "Partly done",
  skipped: "Nothing to do",
  failed: "Didn't finish",
};

export function agentRunCounts(r: RoutineAgentRun): string {
  const parts: string[] = [`${r.items_checked} ${r.items_checked === 1 ? "item" : "items"} checked`];
  if (r.fields_updated > 0) parts.push(`${r.fields_updated} ${r.fields_updated === 1 ? "field" : "fields"} updated`);
  if (r.entries_posted > 0) parts.push(`${r.entries_posted} ${r.entries_posted === 1 ? "entry" : "entries"}`);
  if (r.prices_posted > 0) parts.push(`${r.prices_posted} ${r.prices_posted === 1 ? "price" : "prices"}`);
  if (r.questions_asked > 0) parts.push(`${r.questions_asked} ${r.questions_asked === 1 ? "question" : "questions"}`);
  return parts.join(" · ");
}

export function AgentRunRow({ run: r, dense = true }: { run: RoutineAgentRun; dense?: boolean }) {
  const outcome = AGENT_RUN_OUTCOME[r.state] ?? r.state;
  const warn = r.state === "failed" || r.state === "partial";
  return (
    <li className={`grid gap-1 border-t border-line first:border-t-0 ${dense ? "py-2 text-[0.88rem]" : "py-3 text-[0.92rem]"}`}>
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className="font-medium text-ink">
          <Time ts={r.finished_at ?? r.started_at} />
        </span>
        <span className="text-ink-2">{actorName(r.agent)}</span>
        <span className={warn ? "font-medium text-warn" : "text-ink-2"}>{outcome}</span>
      </p>
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[0.84rem] text-ink-3">
        <span>{agentRunCounts(r)}</span>
        <span className="font-mono text-[0.78rem]">
          state rev {r.state_rev_before} → {r.state_rev_after}
        </span>
      </p>
      {r.summary && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-ink-2">
          <span className="break-words">“{r.summary}”</span>
          <span className="chip">by agent</span>
        </p>
      )}
    </li>
  );
}

type RunsResponse =
  | { mode: "agent"; data: RoutineAgentRun[]; next_cursor: string | null }
  | { mode?: "standard"; data: RoutineRun[]; next_cursor: string | null };

export function RoutineHistory({
  routineId,
  name,
  kind,
  latest,
  stateful = false,
}: {
  routineId: string;
  name: string;
  /** Searching is exa_search's alone: other kinds' runs say their state and the server's note. */
  kind: string;
  /** The newest run's id: History reloads when it changes. */
  latest?: string | null;
  /** Whether stateful routines are enabled for this viewer. */
  stateful?: boolean;
}) {
  const agentView = stateful && kind === "agent_check";
  const first = useFetcher<RunsResponse>({ key: `history-${routineId}` });
  const more = useFetcher<RunsResponse>({ key: `history-more-${routineId}` });
  const [open, setOpen] = useState(false);
  const [runs, setRuns] = useState<RoutineRun[]>([]);
  const [agentRuns, setAgentRuns] = useState<RoutineAgentRun[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const href = `/app/routines/${encodeURIComponent(routineId)}/runs${agentView ? "?view=agent" : ""}`;

  useEffect(() => {
    if (open && first.state === "idle" && !first.data) first.load(href);
  }, [open, first, href]);
  // A run just ended (the card's live line): the first rows are current without a reload.
  const [seen, setSeen] = useState(latest);
  useEffect(() => {
    if (latest === seen) return;
    setSeen(latest);
    if (open) first.load(href);
  }, [latest, seen, open, first, href]);
  useEffect(() => {
    if (!first.data) return;
    if (first.data.mode === "agent") {
      setAgentRuns(first.data.data);
    } else {
      setRuns(first.data.data);
    }
    setCursor(first.data.next_cursor);
  }, [first.data]);
  useEffect(() => {
    if (!more.data) return;
    if (more.data.mode === "agent") {
      setAgentRuns((prev) => [...prev, ...(more.data as { mode: "agent"; data: RoutineAgentRun[] }).data.filter((x) => !prev.some((y) => y.id === x.id))]);
    } else {
      setRuns((prev) => [...prev, ...(more.data as { data: RoutineRun[] }).data.filter((x) => !prev.some((y) => y.id === x.id))]);
    }
    setCursor(more.data.next_cursor);
  }, [more.data]);

  const isAgentMode = first.data?.mode === "agent" || (agentView && !first.data);
  const empty = first.data && (isAgentMode ? agentRuns.length === 0 : runs.length === 0);
  const moreHref = (c: string) =>
    `/app/routines/${encodeURIComponent(routineId)}/runs?${agentView ? "view=agent&" : ""}cursor=${encodeURIComponent(c)}`;

  return (
    <details className="rt-fold" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="textlink-btn text-[0.88rem]">
        History<span className="sr-only"> of {name}</span>
      </summary>
      <div className="rt-fold-body grid gap-2">
        {first.state !== "idle" && !first.data && <p className="text-[0.88rem] text-ink-3">Loading…</p>}
        {empty && <p className="text-[0.88rem] text-ink-3">It hasn't run yet.</p>}
        {isAgentMode && agentRuns.length > 0 && (
          <ol className="grid">
            {agentRuns.map((r) => (
              <AgentRunRow key={r.id} run={r} />
            ))}
          </ol>
        )}
        {!isAgentMode && runs.length > 0 && (
          <ol className="grid">
            {runs.map((r) => (
              <li key={r.id} className="grid gap-0.5 border-t border-line py-2 text-[0.88rem] first:border-t-0">
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-medium text-ink">
                    <Time ts={r.finished_at ?? r.started_at ?? r.queued_at} />
                  </span>
                  {runTrigger(r) && <span className="text-ink-3">{runTrigger(r)}</span>}
                </p>
                <p className={r.state === "failed" || r.state === "blocked" ? "text-warn" : "text-ink-2"}>{runOutcome(r, true, kind)}</p>
                {r.note && <p className="text-ink-3">{r.note}</p>}
              </li>
            ))}
          </ol>
        )}
        {cursor && (
          <button type="button" className="textlink-btn w-fit text-[0.88rem]" disabled={more.state !== "idle"} onClick={() => more.load(moreHref(cursor))}>
            {more.state !== "idle" ? "Loading…" : "Show older"}
          </button>
        )}
        <noscript>
          <a href={href} className="link text-[0.88rem]">
            See its runs
          </a>
        </noscript>
      </div>
    </details>
  );
}
