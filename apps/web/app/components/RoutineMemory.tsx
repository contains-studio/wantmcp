/**
 * "What this routine remembers" + "Reset learned state": a quiet collapsed fold beside History on a routine card
 * (only when sw.stateful is true). Opening it lazy-loads /app/routines/:id/state; without JavaScript the fold links
 * to that page directly. Every mutation (one-tap unrule, Search again, two-step reset) is a real POST form.
 */
import { useEffect, useState } from "react";
import { Form, Link, useFetcher } from "react-router";
import { Time } from "./Time";
import { actorName, exaSystemStats, instructionAuthorChip } from "~/lib/routines";
import type { RoutineResult } from "~/lib/routines.server";
import type { RoutineStateView } from "~/lib/types";

export interface RoutineStatePayload {
  state: RoutineStateView;
  routineName: string | null;
  listId: string | null;
  listTitle: string | null;
  items: Record<string, string>;
}

const QUERY_OUTCOME: Record<"found" | "empty" | "blocked" | "stale", { label: string; tone: string }> = {
  found: { label: "found", tone: "" },
  empty: { label: "empty", tone: "" },
  blocked: { label: "blocked", tone: "text-warn" },
  stale: { label: "stale", tone: "" },
};

function formatSlotValue(v: string | number | boolean | null): string {
  if (v === null) return "none";
  if (typeof v === "boolean") return v ? "yes" : "no";
  return String(v);
}

export function RoutineMemory({
  routineId,
  name,
  rev,
}: {
  routineId: string;
  name: string;
  /** Current state rev from state_summary; reloads when it changes. */
  rev?: number;
}) {
  const loader = useFetcher<RoutineStatePayload>({ key: `state-load-${routineId}` });
  const act = useFetcher<RoutineResult>({ key: `state-act-${routineId}` });
  const [open, setOpen] = useState(false);
  const href = `/app/routines/${encodeURIComponent(routineId)}/state`;

  useEffect(() => {
    if (open && loader.state === "idle" && !loader.data) loader.load(href);
  }, [open, loader, href]);

  // Reload state when rev changes or after a mutation succeeds.
  const [seenRev, setSeenRev] = useState(rev);
  useEffect(() => {
    if (rev === seenRev) return;
    setSeenRev(rev);
    if (open) loader.load(href);
  }, [rev, seenRev, open, loader, href]);

  const [lastDone, setLastDone] = useState<RoutineResult | undefined>(undefined);
  useEffect(() => {
    if (act.state === "idle" && act.data?.ok && act.data !== lastDone) {
      setLastDone(act.data);
      if (open) loader.load(href);
    }
  }, [act.state, act.data, lastDone, open, loader, href]);

  return (
    <details className="rt-fold" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="textlink-btn text-[0.88rem]">
        What this routine remembers<span className="sr-only"> for {name}</span>
      </summary>
      <div className="rt-fold-body grid gap-3">
        {loader.state !== "idle" && !loader.data && <p className="text-[0.88rem] text-ink-3">Loading…</p>}
        {loader.data && (
          <RoutineMemoryPanel
            data={loader.data}
            FormComp={act.Form}
            busy={act.state !== "idle"}
            result={act.data}
          />
        )}
        <noscript>
          <a href={href} className="link text-[0.88rem]">
            See what it remembers
          </a>
        </noscript>
      </div>
    </details>
  );
}

export function RoutineMemoryPanel({
  data: payload,
  FormComp = Form,
  busy = false,
  result,
  headingLevel = "h4",
}: {
  data: RoutineStatePayload;
  FormComp?: typeof Form;
  busy?: boolean;
  result?: RoutineResult;
  headingLevel?: "h2" | "h4";
}) {
  const Heading = headingLevel;
  const { state, items } = payload;
  const isAgent = state.kind === "agent_check";
  const isExa = state.kind === "exa_search";
  const aState = state.agent_state ?? null;
  const sState = state.system_state ?? null;

  const slotEntries = aState ? Object.entries(aState.slots) : [];
  const ruledOut = aState?.ruled_out ?? [];
  const queries = aState?.queries_tried ?? [];
  const focusIds = aState?.next_focus.item_ids ?? [];
  const focusNote = aState?.next_focus.note ?? null;
  const watermarks = aState ? Object.entries(aState.watermarks) : [];
  const agentEmpty = isAgent && slotEntries.length === 0 && ruledOut.length === 0 && queries.length === 0 && focusIds.length === 0 && !focusNote && watermarks.length === 0;

  const { searchedCount, lastSearchedAt, unseenRounds, offeredLinks, stoppedItems } = exaSystemStats(sState);
  const exaEmpty = isExa && searchedCount === null && unseenRounds === null && offeredLinks === null && stoppedItems.length === 0;
  const instructionChip = state.instruction ? instructionAuthorChip(state.instruction.by) : null;

  return (
    <div className="grid gap-3 rounded-[12px] bg-sunk p-3.5 text-[0.88rem] sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[0.82rem] text-ink-3">
        <span>
          {state.updated_at ? (
            <>
              Updated {state.updated_by ? `by ${actorName(state.updated_by)} ` : ""}
              <Time ts={state.updated_at} />
            </>
          ) : (
            "Not updated yet"
          )}
          {state.reset_at && (
            <>
              {" · "}Reset <Time ts={state.reset_at} />
            </>
          )}
        </span>
        <span className="font-mono text-[0.78rem]">rev {state.rev}</span>
      </div>

      {isAgent && (state.skill || state.instruction) && (
        <div className="grid gap-1.5 border-t border-line pt-2.5">
          {state.skill && (
            <p className="text-ink-2">
              <span className="text-ink-3">Preference:</span>{" "}
              <Link
                to={state.skill.id ? `/app/preferences?edit=${encodeURIComponent(state.skill.id)}` : state.skill.uri.startsWith("/") ? state.skill.uri : "/app/preferences"}
                className="link"
              >
                {state.skill.title}
              </Link>
            </p>
          )}
          {state.instruction && (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-ink-2">
              <span className="text-ink-3">Instruction:</span>
              <span className="break-words">“{state.instruction.text}”</span>
              {instructionChip && <span className="chip">{instructionChip}</span>}
            </p>
          )}
        </div>
      )}

      {isAgent && (
        <>
          {agentEmpty ? (
            <p className="text-ink-3">{state.reset_at ? "Memory was reset. Nothing remembered yet." : "Nothing remembered yet."}</p>
          ) : (
            <div className="grid gap-3">
              {slotEntries.length > 0 && (
                <section className="grid gap-1.5 border-t border-line pt-2.5">
                  <Heading className="text-[0.82rem] font-semibold text-ink-2">Tracked values</Heading>
                  <dl className="grid gap-1">
                    {slotEntries.map(([k, v]) => (
                      <div key={k} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                        <dt className="font-mono text-[0.82rem] text-ink-3">{k}</dt>
                        <dd className="break-words font-medium text-ink">{formatSlotValue(v)}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}

              {ruledOut.length > 0 && (
                <section className="grid gap-1.5 border-t border-line pt-2.5">
                  <Heading className="text-[0.82rem] font-semibold text-ink-2">Ruled out</Heading>
                  <ul className="grid gap-2">
                    {ruledOut.map((r) => {
                      const itemTitle = r.item_id ? items[r.item_id] : null;
                      return (
                        <li key={r.key} className="flex items-start justify-between gap-2">
                          <div className="grid min-w-0 flex-1 gap-0.5">
                            <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span className="font-medium text-ink">{itemTitle ?? r.key}</span>
                              {itemTitle && <span className="font-mono text-[0.78rem] text-ink-3">{r.key}</span>}
                              <span className="chip">by agent</span>
                            </p>
                            <p className="break-words text-ink-2">“{r.reason}”</p>
                            <p className="text-[0.8rem] text-ink-3">
                              <Time ts={r.at} />
                              {r.expires_at && (
                                <>
                                  {" · "}expires <Time ts={r.expires_at} />
                                </>
                              )}
                            </p>
                          </div>
                          <FormComp method="post" className="flex-none">
                            <input type="hidden" name="intent" value="routine-state-unrule" />
                            <input type="hidden" name="routine_id" value={state.routine_id} />
                            <input type="hidden" name="ruled_out_key" value={r.key} />
                            <button
                              type="submit"
                              className="btn btn-sm btn-ghost min-h-11 min-w-11 px-2.5"
                              disabled={busy}
                              aria-label={`Remove ${r.key} from ruled out`}
                              title="Remove from ruled out"
                            >
                              ×
                            </button>
                          </FormComp>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}

              {queries.length > 0 && (
                <section className="grid gap-1.5 border-t border-line pt-2.5">
                  <Heading className="text-[0.82rem] font-semibold text-ink-2">Queries tried</Heading>
                  <ul className="grid gap-1.5">
                    {queries.map((q, i) => {
                      const meta = QUERY_OUTCOME[q.outcome] ?? { label: q.outcome, tone: "text-ink-3" };
                      return (
                        <li key={`${q.query}-${i}`} className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                          <span className="min-w-0 break-words text-ink">“{q.query}”</span>
                          <span className="flex items-center gap-2 text-[0.8rem]">
                            <span className={`chip ${meta.tone}`}>{meta.label}</span>
                            <span className="text-ink-3">
                              <Time ts={q.at} />
                            </span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}

              {(focusIds.length > 0 || focusNote) && (
                <section className="grid gap-1.5 border-t border-line pt-2.5">
                  <Heading className="text-[0.82rem] font-semibold text-ink-2">Next focus</Heading>
                  {focusIds.length > 0 && (
                    <ul className="grid gap-1 text-ink">
                      {focusIds.map((id) => (
                        <li key={id} className="break-words">
                          · {items[id] ?? id}
                        </li>
                      ))}
                    </ul>
                  )}
                  {focusNote && (
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-ink-2">
                      <span className="break-words">“{focusNote}”</span>
                      <span className="chip">by agent</span>
                    </p>
                  )}
                </section>
              )}

              {watermarks.length > 0 && (
                <section className="grid gap-1.5 border-t border-line pt-2.5">
                  <Heading className="text-[0.82rem] font-semibold text-ink-2">Watermarks</Heading>
                  <dl className="grid gap-1">
                    {watermarks.map(([k, v]) => (
                      <div key={k} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                        <dt className="font-mono text-[0.82rem] text-ink-3">{k}</dt>
                        <dd className="font-mono text-[0.82rem] text-ink-2">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}
            </div>
          )}
        </>
      )}

      {isExa && (
        <div className="grid gap-3 border-t border-line pt-2.5">
          {exaEmpty ? (
            <p className="text-ink-3">{state.reset_at ? "Memory was reset. No searches recorded yet." : "No searches recorded yet."}</p>
          ) : (
            <>
              {(searchedCount !== null || unseenRounds !== null || offeredLinks !== null) && (
                <dl className="grid gap-1">
                  {searchedCount !== null && (
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <dt className="text-ink-3">Wants searched</dt>
                      <dd className="text-ink">
                        {searchedCount}
                        {lastSearchedAt && (
                          <span className="text-ink-3">
                            {" "}
                            (last <Time ts={lastSearchedAt} />)
                          </span>
                        )}
                      </dd>
                    </div>
                  )}
                  {unseenRounds !== null && (
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <dt className="text-ink-3">Unseen rounds</dt>
                      <dd className="text-ink">{unseenRounds}</dd>
                    </div>
                  )}
                  {offeredLinks !== null && (
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <dt className="text-ink-3">Links offered so far</dt>
                      <dd className="text-ink">{offeredLinks}</dd>
                    </div>
                  )}
                </dl>
              )}

              {stoppedItems.length > 0 && (
                <section className="grid gap-1.5 border-t border-line pt-2.5">
                  <Heading className="text-[0.82rem] font-semibold text-ink-2">Stopped looking for</Heading>
                  <ul className="grid gap-1.5">
                    {stoppedItems.map((itemId) => (
                      <li key={itemId} className="flex flex-wrap items-center justify-between gap-2">
                        <span className="min-w-0 break-words text-ink">{items[itemId] ?? itemId}</span>
                        <FormComp method="post">
                          <input type="hidden" name="intent" value="routine-item-resume" />
                          <input type="hidden" name="routine_id" value={state.routine_id} />
                          <input type="hidden" name="item_id" value={itemId} />
                          <button type="submit" className="btn btn-sm btn-ghost" disabled={busy}>
                            Search again
                          </button>
                        </FormComp>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </div>
      )}

      {/* Two-step reset matching RemoveInTwoSteps, with optional include_offers checkbox for exa_search. */}
      <div className="border-t border-line pt-2.5">
        <details className="row-remove" key={state.rev}>
          <summary className="hit textlink-btn text-[0.85rem]">
            <span className="rr-closed text-danger">Reset learned state</span>
            <span className="rr-open text-ink-2">Cancel</span>
          </summary>
          <FormComp method="post" className="row-remove-body">
            <input type="hidden" name="intent" value="routine-state-reset" />
            <input type="hidden" name="routine_id" value={state.routine_id} />
            <span className="text-[0.85rem] text-ink-2">Forget everything this routine remembers? Its schedule and settings stay.</span>
            {isExa && (
              <label className="check w-full text-[0.85rem] text-ink-2">
                <input type="checkbox" name="include_offers" />
                <span>Also allow links it offered before</span>
              </label>
            )}
            <button type="submit" className="btn btn-sm btn-danger" disabled={busy}>
              {busy ? "Resetting…" : "Yes, reset memory"}
            </button>
          </FormComp>
        </details>
      </div>

      {result?.error && (
        <p className="form-error" role="alert">
          {result.error}
        </p>
      )}
      {result?.ok && result.message && (
        <p className="text-[0.85rem] text-ink-2" role="status">
          {result.message}
        </p>
      )}
    </div>
  );
}
