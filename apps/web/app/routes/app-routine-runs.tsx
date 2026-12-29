import { StickerHeading } from "~/components/Sticker";
/**
 * /app/routines/:id/runs (SPEC 20.9): a routine's runs, newest first, ten at a time. History on a card loads it with
 * a fetcher; without JavaScript it is a page of its own. Reading it counts as the person looking (the server records a
 * list view for History). When stateful routines are enabled and the routine is an agent_check, loads structured agent
 * run ledger rows from /routines/:id/agent-runs instead.
 */
import { data, Link } from "react-router";
import type { Route } from "./+types/app-routine-runs";
import { api, toRouteError } from "~/lib/api.server";
import { requireUser } from "~/lib/auth.server";
import { routinesOn, runOutcome, runTrigger } from "~/lib/routines";
import type { Page, Routine, RoutineAgentRun, RoutineRun } from "~/lib/types";
import { AgentRunRow } from "~/components/RoutineHistory";
import { Time } from "~/components/Time";

export function meta() {
  return [{ title: "Routine history · ShareList" }, { name: "robots", content: "noindex" }];
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const user = await requireUser(request);
  const sw = routinesOn(user);
  if (!sw) throw new Response("Not found", { status: 404 });
  const url = new URL(request.url);
  const cursor = url.searchParams.get("cursor");
  const viewAgent = url.searchParams.get("view") === "agent";
  const query = cursor ? { cursor } : {};
  const id = encodeURIComponent(params.id);

  // When ?view=agent is already known with stateful routines enabled, fetch agent-runs in parallel with /me/routines.
  if (sw.stateful === true && viewAgent) {
    let mine: { data: Routine[] };
    let page: Page<RoutineAgentRun>;
    try {
      [mine, page] = await Promise.all([
        api<{ data: Routine[] }>(request, "/me/routines"),
        api<Page<RoutineAgentRun>>(request, `/routines/${id}/agent-runs`, { query }),
      ]);
    } catch (err) {
      toRouteError(err);
    }
    const routine = mine.data.find((r) => r.id === params.id);
    return data(
      { mode: "agent" as const, data: page.data, next_cursor: page.next_cursor, kind: routine?.kind ?? "agent_check", name: routine?.name ?? null },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }

  // Without stateful routines, standard runs are always loaded regardless of routine kind.
  if (sw.stateful !== true) {
    let mine: { data: Routine[] };
    let page: Page<RoutineRun>;
    try {
      [mine, page] = await Promise.all([
        api<{ data: Routine[] }>(request, "/me/routines"),
        api<Page<RoutineRun>>(request, `/routines/${id}/runs`, { query }),
      ]);
    } catch (err) {
      toRouteError(err);
    }
    const routine = mine.data.find((r) => r.id === params.id);
    return data(
      { mode: "standard" as const, data: page.data, next_cursor: page.next_cursor, kind: routine?.kind ?? null, name: routine?.name ?? null },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }

  let mine: { data: Routine[] };
  try {
    mine = await api<{ data: Routine[] }>(request, "/me/routines");
  } catch (err) {
    toRouteError(err);
  }
  const routine = mine.data.find((r) => r.id === params.id);
  if (routine?.kind === "agent_check") {
    let page: Page<RoutineAgentRun>;
    try {
      page = await api<Page<RoutineAgentRun>>(request, `/routines/${id}/agent-runs`, { query });
    } catch (err) {
      toRouteError(err);
    }
    return data(
      { mode: "agent" as const, data: page.data, next_cursor: page.next_cursor, kind: routine.kind, name: routine.name ?? null },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }
  let page: Page<RoutineRun>;
  try {
    page = await api<Page<RoutineRun>>(request, `/routines/${id}/runs`, { query });
  } catch (err) {
    toRouteError(err);
  }
  return data(
    { mode: "standard" as const, data: page.data, next_cursor: page.next_cursor, kind: routine?.kind ?? null, name: routine?.name ?? null },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export default function RoutineRuns({ loaderData, params }: Route.ComponentProps) {
  return (
    <div className="bg-sunk">
      <div className="mx-auto grid w-full max-w-[47.5rem] gap-4 px-4 pt-8 pb-16 sm:pt-10">
        <Link to="/app/routines" className="link tap-44 inline-block w-fit text-[0.9rem] text-ink-3">
          ← Routines
        </Link>
        <StickerHeading sticker="run-history" className="text-[1.75rem] font-semibold tracking-[-0.02em]">History</StickerHeading>
        {loaderData.name && <p className="-mt-2 text-ink-2">{loaderData.name}</p>}
        <ol className="card grid gap-0 px-5 py-2">
          {loaderData.mode === "agent"
            ? loaderData.data.map((r) => <AgentRunRow key={r.id} run={r} dense={false} />)
            : loaderData.data.map((r) => (
                <li key={r.id} className="grid gap-0.5 border-t border-line py-3 text-[0.92rem] first:border-t-0">
                  <p>
                    <Time ts={r.finished_at ?? r.started_at ?? r.queued_at} />
                    {runTrigger(r) && <> · {runTrigger(r)}</>}
                  </p>
                  <p className={r.state === "failed" || r.state === "blocked" ? "text-warn" : "text-ink-2"}>{runOutcome(r, true, loaderData.kind ?? "")}</p>
                  {r.note && <p className="text-ink-3">{r.note}</p>}
                </li>
              ))}
          {loaderData.data.length === 0 && <li className="py-3 text-ink-3">It hasn't run yet.</li>}
        </ol>
        {loaderData.next_cursor && (
          <Link
            to={`/app/routines/${encodeURIComponent(params.id)}/runs?${loaderData.mode === "agent" ? "view=agent&" : ""}cursor=${encodeURIComponent(loaderData.next_cursor)}`}
            className="link tap-44 inline-block w-fit"
          >
            Show older
          </Link>
        )}
      </div>
    </div>
  );
}
