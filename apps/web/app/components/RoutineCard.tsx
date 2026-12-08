/**
 * One routine (SPEC 20.3): its name (Rename), its schedule in the server's words (Change), whose key it runs on, the
 * server's status line, and Run now, Pause or Resume, Delete. In a list's settings it also offers "Remove pending
 * suggestions from this routine". The same card on the Routines tab and in settings; each page's action takes its
 * forms (lib/routines.server.ts). Every control is a real form, so it works without JavaScript.
 *
 * A change that makes it run, or run more, moves it onto the viewer's key: the card says so before confirming, and
 * when the viewer has no working key it says that instead, with the way to add one.
 */
import { kindName, RoutineIcon } from "~/lib/routine-icons";
import { useEffect, useState } from "react";
import { Link, useFetcher } from "react-router";
import { RemoveInTwoSteps } from "./AccessRow";
import { RoutineHistory } from "./RoutineHistory";
import { RoutineMemory } from "./RoutineMemory";
import { LiveRunLine } from "./LiveRunLine";
import { CopyButton } from "./CopyButton";
import { Time } from "./Time";
import { AWAY_PROMPT, SCHEDULERS } from "~/lib/schedulers";
import type { RoutineResult } from "~/lib/routines.server";
import { useHydrated, useRootData } from "~/lib/hooks";
import { InlineEdit } from "./InlineEdit";
import { FieldTriggerBuilder } from "./FieldTriggerBuilder";
import {
  AGENT_CHECK_EVENTS,
  AT_ONCE_KINDS,
  DEFAULT_LIST_WATCH_EVENTS,
  DEFAULT_NOTION_SYNC_EVENTS,
  DUE_LEAD_DAY_CHIPS,
  FIELD_TRIGGER_LIST_KINDS,
  FIELD_TRIGGER_PREFIX,
  LIST_WATCH_EVENTS,
  MOVES_TO_YOUR_KEY,
  NOTION_SYNC_EVENTS,
  agentWroteName,
  formatAgentCheckEvents,
  formatBackInStockSummary,
  formatDueRemindersSummary,
  formatListWatchSummary,
  formatPriceDropSummary,
  generatedHandle,
  PAUSED_FOR_EVERYONE,
  WEEKDAYS,
  namedBy,
  pausedForEveryone,
  runsPer28,
  whoseKey,
  zoneCity,
  type RoutinesSwitch,
} from "~/lib/routines";
import { formatTriggerSummary, formatWakeOn } from "~/lib/field-triggers";
import type {
  AgentCheckSettings,
  BackInStockSettings,
  DueRemindersSettings,
  Field,
  FieldTrigger,
  FieldWatchSettings,
  ListWatchSettings,
  NotionSyncSettings,
  PriceDropSettings,
  Routine,
  RoutineKind,
  Schedule,
} from "~/lib/types";

/** The kinds this page knows how to show in full; any other is shown with its name and status (SPEC 26.2). */
export const KNOWN_KINDS = new Set([
  "exa_search",
  "target_price",
  "countdown",
  "due_reminders",
  "restock",
  "weekly_summary",
  "agent_check",
  "list_changes",
  "notion_sync",
  "new_items",
  "field_watch",
  "back_in_stock",
  "price_drop",
  "list_watch",
]);

/** Blocks a person can lift by resuming (20.10); key blocks lift when the key holder fixes their key. */
const RESUMABLE = new Set(["key_holder_left", "all_rejected", "unattended"]);
const KEY_BLOCKS = new Set(["key_missing", "key_refused", "out_of_credit"]);

/** SPEC 26.20 item 4: the kinds whose email can also go to other addresses. */
const RECIPIENT_KINDS = new Set(["due_reminders", "countdown", "target_price", "weekly_summary"]);

/** Kinds whose server-made name says which agent, want or price: kept under the kind's name. */
export const SAYS_MORE = new Set(["agent_check", "restock", "target_price", "countdown", "back_in_stock", "price_drop"]);

export function RoutineCard({
  routine: r,
  sw,
  keyOk,
  inSettings = false,
  listPrivate = false,
  fields = [],
}: {
  routine: Routine;
  sw: RoutinesSwitch;
  keyOk: boolean;
  inSettings?: boolean;
  /** Its list is private: adding an address says what they'll see, and offers to name the list. */
  listPrivate?: boolean;
  /** The list's live custom fields (when available). */
  fields?: Field[];
}) {
  const f = useFetcher<RoutineResult>({ key: `routine-${r.id}` });
  const result = f.data?.routineId === r.id ? f.data : undefined;
  // SPEC 26.2: kinds this page knows get their full card; any other shows its name and status, Pause and Delete only.
  const known = KNOWN_KINDS.has(r.kind);
  // Owner, 29 Nov 2026: a new routine reads as the home page names it ("Find options"), not the server's sentence.
  const serverNamed = r.name_by === "server" && !!kindName(r.kind);
  const title = serverNamed ? kindName(r.kind)! : r.name;
  const exa = r.kind === "exa_search";
  const apiKeyAgent = r.kind === "agent_check" && r.agent_reach?.mode === "api_key";
  const otherApiKeyHolder = r.kind === "agent_check" && !!r.key_holder && !r.uses_my_key;
  // The run to follow (a search or API-key agent run works asynchronously; other kinds answer at once): just started, or already running.
  const liveId = exa || apiKeyAgent ? ((result?.intent === "routine-run" ? result.runId : undefined) ?? r.live_run?.id ?? null) : null;
  const stopped = pausedForEveryone(sw, r);
  const by = namedBy(r);
  const key = whoseKey(r);
  const blockedReason = r.blocked?.reason ?? null;
  const fixMyKey = !!blockedReason && KEY_BLOCKS.has(blockedReason) && r.uses_my_key;
  // SPEC 26.21.9: a routine that calls a URL is resumed only by its URL holder; a stopped URL is asked again first.
  const me = useRootData().user?.handle ?? null;
  const urlHolder = r.kind === "list_changes" && !!r.calls_url && r.calls_url.holder.handle === me;
  const notionHolder = r.kind === "notion_sync" && !!r.syncs_notion && r.syncs_notion.holder.handle === me;
  const otherNotionHolder = r.kind === "notion_sync" && !notionHolder;
  const canResume =
    r.kind === "list_changes"
      ? urlHolder && (!!r.paused || blockedReason === "url_failing")
      : r.kind === "notion_sync"
        ? notionHolder && (!!r.paused || blockedReason === "notion_refused" || blockedReason === "notion_removed")
        : otherApiKeyHolder
        ? false
        : apiKeyAgent
          ? !!r.paused || (!!blockedReason && RESUMABLE.has(blockedReason))
          : !!r.paused || (!!blockedReason && (RESUMABLE.has(blockedReason) || (KEY_BLOCKS.has(blockedReason) && !r.uses_my_key)));
  const runs = !r.paused && !r.blocked;
  const titleId = `rt-${r.id}-h`;
  const live = useHydrated();
  const fieldWatchOn = sw.field_watch === true;
  const fwSettings = fieldWatchOn && r.kind === "field_watch" ? (r.settings as Partial<FieldWatchSettings>) : null;
  const acSettings = r.kind === "agent_check" ? (r.settings as Partial<AgentCheckSettings>) : null;
  const acEventsSummary = acSettings ? formatAgentCheckEvents(acSettings.on_events) : null;
  const drSettings = r.kind === "due_reminders" ? (r.settings as Partial<DueRemindersSettings>) : null;
  const bisSettings = r.kind === "back_in_stock" ? (r.settings as Partial<BackInStockSettings>) : null;
  const pdSettings = r.kind === "price_drop" ? (r.settings as Partial<PriceDropSettings>) : null;
  const lwSettings = r.kind === "list_watch" ? (r.settings as Partial<ListWatchSettings>) : null;
  const listFieldTrigger =
    FIELD_TRIGGER_LIST_KINDS.has(r.kind)
      ? ((r.settings as { field_trigger?: FieldTrigger | null } | undefined)?.field_trigger ?? null)
      : null;
  const canEditSettings =
    r.kind === "due_reminders" ||
    r.kind === "back_in_stock" ||
    r.kind === "price_drop" ||
    r.kind === "list_watch" ||
    r.kind === "agent_check" ||
    notionHolder ||
    (fieldWatchOn && fields.length > 0 && (r.kind === "exa_search" || r.kind === "new_items" || r.kind === "list_changes"));
  return (
    // In a list's settings the section is already a card: a rule between routines, not a card in a card.
    <article aria-labelledby={titleId} className={inSettings ? "grid gap-3 border-t border-line pt-4 first:border-t-0 first:pt-0" : "card grid gap-3 p-4 sm:p-5"} id={`routine-${r.id}`}>
      <div className="grid gap-1">
        <div className="flex items-start gap-3">
          {/* The kind's icon, as on the home page and in the chooser. */}
          <RoutineIcon kind={r.kind} size={36} className="mt-0.5" />
          <div className="grid min-w-0 flex-1 gap-0.5">
          {/* A name the server made ("Search the web for these wants") gives way to the kind's two-word name, the home
              page's; a name a person or an agent chose stays the title, with the kind's name as its label. */}
          {!serverNamed && kindName(r.kind) && <p className="rt-kind-label">{kindName(r.kind)}</p>}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {/* An agent's name is shown as a name (in quotes), never as the site's own words. */}
          <h3 id={titleId} className="min-w-0 break-words text-[1.05rem] font-semibold">
            {known ? (
              // Owner, 29 Nov 2026: renamed where the name is (the API says who may); without JavaScript, "Rename" below.
              <InlineEdit fields={{ intent: "routine-rename", routine_id: r.id }} name="name" value={r.name} label="Routine name" required maxLength={60}>
                {(v) => (serverNamed && v === r.name ? title : agentWroteName(r) ? `“${v}”` : v)}
              </InlineEdit>
            ) : agentWroteName(r) ? (
              `“${r.name}”`
            ) : (
              title
            )}
          </h3>
          {by && <span className="chip">named by {by}</span>}
          </div>
          {/* Where the server's name says which agent, which want, which price, or a label-scoped rule, keep it under the kind's name. */}
          {serverNamed && (SAYS_MORE.has(r.kind) || (Boolean(listFieldTrigger?.all?.length) && r.name !== title)) && (
            <p className="text-[0.88rem] text-ink-2">{r.name}</p>
          )}
          {listFieldTrigger?.all?.length ? (
            <p className="text-[0.88rem] text-ink-2">
              Only when: <span className="font-medium text-ink">{formatTriggerSummary(listFieldTrigger)}</span>
            </p>
          ) : null}
          </div>
        </div>
        <p className="text-[0.92rem] text-ink-2">
          {r.schedule_text}
          {key && <> · {key}</>}
        </p>
        {liveId ? (
          // SPEC 20.14 item 10: a live line in place of the status line while a run is on, and its outcome after.
          <LiveRunLine key={liveId} routineId={r.id} listId={r.list_id ?? ""} runId={liveId} initial={r.live_run?.id === liveId ? r.live_run : null} kind={r.kind} />
        ) : (
          // The server's sentence can carry three parts (last found · last check · next): one short line each on a phone.
          <p className="grid gap-0.5 text-[0.88rem] text-ink-3">
            {r.status_text.split(" · ").map((part, i) => (
              <span key={i}>{part}</span>
            ))}
          </p>
        )}
        {stopped && <p className="text-[0.88rem] font-medium text-warn">{PAUSED_FOR_EVERYONE}</p>}
        {sw.stateful && r.kind === "agent_check" && r.state_summary?.last_agent_run && (
          <p className="text-[0.84rem] text-ink-3">
            Last run by {r.state_summary.last_agent_run.agent_name} (<Time ts={r.state_summary.last_agent_run.finished_at} />) · {r.state_summary.last_agent_run.items_checked}{" "}
            {r.state_summary.last_agent_run.items_checked === 1 ? "item" : "items"} checked
          </p>
        )}
        {fwSettings?.trigger?.all?.length ? (
          <p className="text-[0.88rem] text-ink-2">
            Rule: <span className="font-medium text-ink">{formatTriggerSummary(fwSettings.trigger)}</span>
            {fwSettings.asking ? " · Asks in Needs you" : ""}
            {fwSettings.trigger.cooldown_hours ? ` · Cooldown ${fwSettings.trigger.cooldown_hours}h` : ""}
          </p>
        ) : null}
        {fieldWatchOn && acSettings?.field_trigger?.all?.length ? (
          <p className="text-[0.88rem] text-ink-2">
            {formatWakeOn(acSettings.wake_on)}: <span className="font-medium text-ink">{formatTriggerSummary(acSettings.field_trigger)}</span>
          </p>
        ) : null}
        {acEventsSummary ? (
          <p className="text-[0.88rem] text-ink-2">
            Runs on events: <span className="font-medium text-ink">{acEventsSummary}</span>
          </p>
        ) : null}
        {drSettings ? <p className="text-[0.88rem] text-ink-2">{formatDueRemindersSummary(drSettings)}</p> : null}
        {bisSettings ? <p className="text-[0.88rem] text-ink-2">{formatBackInStockSummary(bisSettings)}</p> : null}
        {pdSettings ? <p className="text-[0.88rem] text-ink-2">{formatPriceDropSummary(pdSettings)}</p> : null}
        {lwSettings ? <p className="text-[0.88rem] text-ink-2">{formatListWatchSummary(lwSettings)}</p> : null}
        {fieldWatchOn && blockedReason === "field_removed" && (
          <p className="rounded-[10px] bg-sunk p-3 text-[0.88rem] text-ink-2">
            A field or choice option used by this rule was removed. Restore it in Fields settings, or delete this routine.
          </p>
        )}
      </div>

      {r.kind === "agent_check" && r.agent_reach && <AgentReach reach={r.agent_reach} />}
      {r.kind === "notion_sync" && r.syncs_notion?.target_title && (
        <p className="text-[0.88rem] text-ink-3">
          {r.syncs_notion.target_kind === "page" ? "Notion page" : "Notion database"}: {r.syncs_notion.target_title}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {/* Run now: on the viewer's key (20.2), at most a few a day. */}
        {known && exa && runs && !stopped && !r.live_run && (
          <KeyedSubmit
            f={f}
            routine={r}
            keyOk={keyOk}
            intent="routine-run"
            label="Run now"
            hint={r.run_now_left_today > 0 ? `${r.run_now_left_today} left today` : "none left today"}
            disabled={r.run_now_left_today <= 0}
          />
        )}
        {/* API-key agent_check: runs asynchronously on the key holder's API key, tracked by LiveRunLine. */}
        {known && apiKeyAgent && !otherApiKeyHolder && runs && !stopped && !r.live_run && (
          <f.Form method="post" className="flex items-center gap-2">
            <input type="hidden" name="intent" value="routine-run" />
            <input type="hidden" name="routine_id" value={r.id} />
            <button className="btn btn-sm btn-ghost" disabled={f.state !== "idle" || r.run_now_left_today <= 0}>
              Run now
              <span className="sr-only"> {r.name}</span>
            </button>
            <span className="text-[0.82rem] text-ink-3">{r.run_now_left_today > 0 ? `${r.run_now_left_today} left today` : "none left today"}</span>
          </f.Form>
        )}
        {/* Kinds without a key: one press. "Check now" for those that start from a date or an event (26.2 item 7). */}
        {known && !exa && !apiKeyAgent && !otherApiKeyHolder && !otherNotionHolder && r.kind !== "list_changes" && runs && !stopped && (
          <f.Form method="post" className="flex items-center gap-2">
            <input type="hidden" name="intent" value="routine-run" />
            <input type="hidden" name="routine_id" value={r.id} />
            <input type="hidden" name="answers_at_once" value="1" />
            <button className="btn btn-sm btn-ghost" disabled={f.state !== "idle" || r.run_now_left_today <= 0}>
              {r.kind === "notion_sync" ? "Sync now" : r.start === "schedule" ? "Run now" : "Check now"}
              <span className="sr-only"> {r.name}</span>
            </button>
            <span className="text-[0.82rem] text-ink-3">{r.run_now_left_today > 0 ? `${r.run_now_left_today} left today` : "none left today"}</span>
          </f.Form>
        )}
        {runs && (
          <f.Form method="post">
            <input type="hidden" name="intent" value="routine-pause" />
            <input type="hidden" name="routine_id" value={r.id} />
            <button className="btn-quiet" disabled={f.state !== "idle"}>
              Pause<span className="sr-only"> {r.name}</span>
            </button>
          </f.Form>
        )}
        {canResume &&
          (exa ? (
            <KeyedSubmit f={f} routine={r} keyOk={keyOk} intent="routine-resume" label="Resume" primary />
          ) : (
            <f.Form method="post">
              <input type="hidden" name="intent" value="routine-resume" />
              <input type="hidden" name="routine_id" value={r.id} />
              <button className="btn btn-sm btn-want" disabled={f.state !== "idle"}>
                Resume<span className="sr-only"> {r.name}</span>
              </button>
            </f.Form>
          ))}
        {urlHolder && (blockedReason === "url_failing" || blockedReason === "url_removed") && (
          <Link to="/app/account#urls" className="btn btn-sm btn-ghost">
            Your URLs
          </Link>
        )}
        {notionHolder && (blockedReason === "notion_refused" || blockedReason === "notion_removed") && (
          <Link to="/app/account#notion" className="btn btn-sm btn-ghost">
            Notion settings
          </Link>
        )}
        {fieldWatchOn && blockedReason === "field_removed" && (
          inSettings ? (
            <a href="#fields-h" className="btn btn-sm btn-ghost">
              Restore in Fields
            </a>
          ) : r.list_id ? (
            <Link to={`/app/lists/${r.list_id}/settings#fields-h`} className="btn btn-sm btn-ghost">
              Fields settings
            </Link>
          ) : null
        )}
        {fixMyKey && (
          <Link to={r.kind === "agent_check" ? "/app/account#agent-keys" : "/app/account#keys"} className="btn btn-sm btn-want">
            {r.kind === "agent_check" ? "Fix your key" : "Change key"}
          </Link>
        )}
        <RemoveInTwoSteps
          question={exa ? `Delete “${r.name}”? Its suggestions stay for you to decide.` : `Delete “${r.name}”?`}
          label="Delete"
          confirm="Yes, delete"
          who={r.name}
          fields={{ intent: "routine-delete", routine_id: r.id }}
        />
      </div>

      {/* Kinds that tell people things (26.3, 26.4): who sees it, and this person's own choice. */}
      {known && !exa && r.kind !== "restock" && r.kind !== "list_changes" && r.kind !== "notion_sync" && <Follow f={f} routine={r} />}
      {RECIPIENT_KINDS.has(r.kind) && r.my_follow && r.my_recipients && <Recipients f={f} routine={r} listPrivate={listPrivate} result={result?.intent.startsWith("recipient-") ? result : undefined} />}

      {known && (
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <RoutineHistory routineId={r.id} name={r.name} kind={r.kind} latest={r.last_run?.id ?? null} stateful={sw.stateful === true} />
        {sw.stateful === true && r.state_summary && <RoutineMemory routineId={r.id} name={r.name} rev={r.state_summary.rev} />}
        {!live && <Rename f={f} routine={r} />}
        {r.schedule && !otherApiKeyHolder && !otherNotionHolder && <ChangeSchedule f={f} routine={r} keyOk={keyOk} schedule={r.schedule} />}
        {canEditSettings && (
          <ChangeSettings f={f} routine={r} fields={fields} fieldWatch={fieldWatchOn && fields.length > 0} live={live} />
        )}
        {inSettings && exa && (
          <f.Form method="post">
            <input type="hidden" name="intent" value="routine-pending" />
            <input type="hidden" name="routine_id" value={r.id} />
            <button className="textlink-btn text-left text-[0.88rem]">Remove pending suggestions from this routine</button>
          </f.Form>
        )}
      </div>
      )}

      {/* "Also send to…" answers its own forms, under its button. */}
      {result && result.intent.startsWith("recipient-") ? null : result?.error ? (
        <p className="form-error" role="alert">
          {result.error}
        </p>
      ) : (
        result?.message && (
          <p className="text-[0.88rem] text-ink-2" role="status">
            {result.message}
          </p>
        )
      )}
    </article>
  );
}

type F = ReturnType<typeof useFetcher<RoutineResult>>;

const RECIPIENT_STATE: Record<NonNullable<Routine["my_recipients"]>[number]["state"], string> = {
  asked: "Asked",
  yes: "Said yes",
  no: "Said no",
  stopped: "Stopped these",
  removed: "Removed",
};

/**
 * SPEC 26.20 item 4: "Also send to…" up to 3 other addresses, each asked once and sent nothing until they say yes.
 * Their states (asked, yes since, no, stopped), with Remove for the live ones. Only the person who added them sees
 * them; an address is never shown after a No or a stop (the server keeps none).
 */
function Recipients({ f, routine: r, listPrivate, result }: { f: F; routine: Routine; listPrivate: boolean; result?: RoutineResult }) {
  // How they'll see who's asking: the ask names the person by handle only (never their email).
  const me = useRootData().user?.handle ?? null;
  const answer = result?.error ? (
    <p className="form-error" role="alert">
      {result.error}
    </p>
  ) : result?.message ? (
    <p className="text-ink-2" role="status">
      {result.message}
    </p>
  ) : null;
  const all = (r.my_recipients ?? []).filter((x) => x.state !== "removed");
  const live = all.filter((x) => x.state === "asked" || x.state === "yes");
  const adding = f.state !== "idle" && f.formData?.get("intent") === "recipient-add";
  // A fresh field after each address is asked.
  const round = all.length;
  return (
    <details className="rt-fold text-[0.88rem]" open={all.length > 0 || undefined}>
      <summary className="textlink-btn w-fit">
        Also send to…<span className="sr-only"> other addresses, for {r.name}</span>
      </summary>
      <div className="grid gap-3 pt-2">
        {all.length > 0 && (
          <ul className="grid gap-1.5">
            {all.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="min-w-0 break-all">{x.email ?? "An address"}</span>
                <span className="text-ink-3">
                  {RECIPIENT_STATE[x.state]} <Time ts={x.since} />
                </span>
                {(x.state === "asked" || x.state === "yes") && (
                  <f.Form method="post">
                    <input type="hidden" name="intent" value="recipient-remove" />
                    <input type="hidden" name="routine_id" value={r.id} />
                    <input type="hidden" name="recipient_id" value={x.id} />
                    <button className="textlink-btn text-[0.88rem]">
                      Remove<span className="sr-only"> {x.email}</span>
                    </button>
                  </f.Form>
                )}
              </li>
            ))}
          </ul>
        )}
        {live.length < 3 ? (
          <f.Form method="post" className="grid gap-2" key={round}>
            <input type="hidden" name="intent" value="recipient-add" />
            <input type="hidden" name="routine_id" value={r.id} />
            {(listPrivate || r.kind === "weekly_summary") && <p className="text-ink-2">They will see the names of the wants this is about.</p>}
            <label className="field">
              <span className="label">Their email address</span>
              <input type="email" name="email" className="input" autoComplete="off" required maxLength={254} />
            </label>
            {listPrivate && r.kind !== "weekly_summary" && (
              <label className="check">
                <input type="checkbox" name="show_list_name" />
                <span>Show the list's name in the ask</span>
              </label>
            )}
            <p className="hint">We email them once to ask. Nothing else goes to them unless they say yes, and every email lets them stop.</p>
            {me && (
              <p className="text-ink-3">
                They'll see it's from @{me}.
                {generatedHandle(me) && (
                  <>
                    {" "}
                    <Link to="/app/account#handle" className="link">
                      Change your handle
                    </Link>
                  </>
                )}
              </p>
            )}
            <button className="btn btn-sm w-fit" disabled={adding}>
              {adding ? "Asking…" : "Ask them"}
            </button>
            {answer}
          </f.Form>
        ) : (
          <>
            <p className="text-ink-3">That's 3, the most for one routine.</p>
            {answer}
          </>
        )}
      </div>
    </details>
  );
}

/**
 * SPEC 26.20 item 5: whether the agent an "Ask my agent to check" leaves notes for can be told at once, in the
 * server's sentence (agent_reach.text; ours only when it is absent). Most agents can't be woken by anyone: they see
 * the note the next time they look, so the card also gives /connect's instruction for a scheduled run, and the apps
 * that have one. The agent's name is its person's or app's words, shown as plain text.
 */
function AgentReach({ reach }: { reach: NonNullable<Routine["agent_reach"]> }) {
  const name = reach.agent.name;
  const text = (reach as { text?: string }).text;
  if (reach.mode === "api_key") {
    return <p className="text-[0.9rem] text-ink-2">{text || `${name} runs automatically on your API key.`}</p>;
  }
  if (reach.listening) return <p className="text-[0.9rem] text-ink-2">{text || `${name} is listening: it is told the moment this is due.`}</p>;
  return (
    <div className="grid gap-2 rounded-[10px] bg-sunk p-3 text-[0.9rem]">
      {text ? (
        <p className="text-ink-2">{text}</p>
      ) : (
        <p className="text-ink-2">
          {name} sees this the next time it looks
          {reach.last_seen_at ? (
            <>
              {" "}
              (last seen <Time ts={reach.last_seen_at} />)
            </>
          ) : null}
          . To make it look on a schedule, set up a scheduled run in its app with this instruction:
        </p>
      )}
      <pre className="codeblock text-[0.85rem]" tabIndex={0} role="region" aria-label="Instruction for a scheduled run">
        {AWAY_PROMPT}
      </pre>
      <CopyButton text={AWAY_PROMPT} label="Copy" className="btn btn-sm w-fit" />
      <details className="text-[0.88rem]">
        <summary className="textlink-btn w-fit">Apps that can run on a schedule</summary>
        <ul className="mt-2 grid gap-1">
          {SCHEDULERS.map(([app, feature, href]) => (
            <li key={app} className="flex flex-wrap justify-between gap-x-3">
              <span>{app}</span>
              <a href={href} className="link text-ink-2" rel="noopener noreferrer">
                {feature}
              </a>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

/**
 * A button for a change that runs the routine on the viewer's key. When it already does, one press. When it would
 * move here, a fold that says so and confirms; without a working key, a fold that says that and links to Keys.
 */
function KeyedSubmit({ f, routine: r, keyOk, intent, label, hint, disabled = false, primary = false }: { f: F; routine: Routine; keyOk: boolean; intent: string; label: string; hint?: string; disabled?: boolean; primary?: boolean }) {
  const button = (text: string) => (
    <button className={`btn btn-sm ${primary ? "btn-want" : "btn-ghost"}`} disabled={disabled || f.state !== "idle"}>
      {text}
      <span className="sr-only"> {r.name}</span>
    </button>
  );
  const fields = (
    <>
      <input type="hidden" name="intent" value={intent} />
      <input type="hidden" name="routine_id" value={r.id} />
    </>
  );
  const hintEl = hint && <span className="text-[0.82rem] text-ink-3">{hint}</span>;
  if (r.uses_my_key && keyOk) {
    return (
      <f.Form method="post" className="flex items-center gap-2">
        {fields}
        {button(label)}
        {hintEl}
      </f.Form>
    );
  }
  return (
    <details className="rt-confirm">
      <summary className={`btn btn-sm ${primary ? "btn-want" : "btn-ghost"}`} aria-disabled={disabled || undefined}>
        {label}
        <span className="sr-only"> {r.name}</span>
      </summary>
      <div className="rt-confirm-body">
        {keyOk ? (
          <f.Form method="post" className="grid gap-2">
            {fields}
            <p className="text-[0.88rem] text-ink-2">{MOVES_TO_YOUR_KEY}</p>
            <div className="flex items-center gap-2">
              {button(`${label} on my key`)}
              {hintEl}
            </div>
          </f.Form>
        ) : (
          <p className="text-[0.88rem] text-ink-2">
            This would run on your own Exa key, and you haven't saved one.{" "}
            <Link to="/app/account#keys" className="link">
              Add your Exa key
            </Link>
          </p>
        )}
      </div>
    </details>
  );
}

function Rename({ f, routine: r }: { f: F; routine: Routine }) {
  return (
    <details className="rt-fold">
      <summary className="textlink-btn text-[0.88rem]">
        Rename<span className="sr-only"> {r.name}</span>
      </summary>
      <f.Form method="post" className="rt-fold-body flex flex-wrap items-end gap-2">
        <input type="hidden" name="intent" value="routine-rename" />
        <input type="hidden" name="routine_id" value={r.id} />
        <label className="field min-w-0 flex-1">
          <span className="label">Name</span>
          <input name="name" className="input" defaultValue={r.name} required maxLength={60} autoComplete="off" />
        </label>
        <button className="btn btn-sm">Save</button>
      </f.Form>
    </details>
  );
}

function ChangeSchedule({ f, routine: r, keyOk, schedule }: { f: F; routine: Routine; keyOk: boolean; schedule: Schedule }) {
  return (
    <details className="rt-fold">
      <summary className="textlink-btn text-[0.88rem]">
        Change schedule<span className="sr-only"> of {r.name}</span>
      </summary>
      <f.Form method="post" className="rt-fold-body grid gap-3">
        <input type="hidden" name="intent" value="routine-schedule" />
        <input type="hidden" name="routine_id" value={r.id} />
        <ScheduleFields initial={schedule} idPrefix={r.id} moving={r.kind === "exa_search" && !r.uses_my_key ? (more) => (more ? (keyOk ? MOVES_TO_YOUR_KEY : "Running it more often would use your own Exa key, and you haven't saved one.") : null) : undefined} />
        <div className="flex items-center gap-3">
          <button className="btn btn-sm">Save schedule</button>
          <span className="text-[0.82rem] text-ink-3">In {zoneCity(schedule.time_zone)}</span>
        </div>
      </f.Form>
    </details>
  );
}

function ChangeSettings({
  f,
  routine: r,
  fields,
  fieldWatch,
  live,
}: {
  f: F;
  routine: Routine;
  fields: Field[];
  fieldWatch: boolean;
  live: boolean;
}) {
  const label = r.kind === "agent_check" ? "Event triggers" : "Change settings";
  const dr = r.kind === "due_reminders" ? (r.settings as Partial<DueRemindersSettings>) : null;
  const bis = r.kind === "back_in_stock" ? (r.settings as Partial<BackInStockSettings>) : null;
  const pd = r.kind === "price_drop" ? (r.settings as Partial<PriceDropSettings>) : null;
  const lw = r.kind === "list_watch" ? (r.settings as Partial<ListWatchSettings>) : null;
  const ac = r.kind === "agent_check" ? (r.settings as Partial<AgentCheckSettings>) : null;
  const ns = r.kind === "notion_sync" ? (r.settings as Partial<NotionSyncSettings>) : null;
  const lwEvents = Array.isArray(lw?.events) && lw.events.length > 0 ? lw.events : DEFAULT_LIST_WATCH_EVENTS;
  const acEvents = Array.isArray(ac?.on_events) ? ac.on_events : [];
  const nsEvents = Array.isArray(ns?.types) && ns.types.length > 0 ? ns.types : DEFAULT_NOTION_SYNC_EVENTS;
  const existingFt = FIELD_TRIGGER_LIST_KINDS.has(r.kind)
    ? ((r.settings as { field_trigger?: FieldTrigger | null } | undefined)?.field_trigger ?? null)
    : null;
  const showFieldFilter = fieldWatch && FIELD_TRIGGER_LIST_KINDS.has(r.kind);
  return (
    <details className="rt-fold">
      <summary className="textlink-btn text-[0.88rem]">
        {label}
        <span className="sr-only"> of {r.name}</span>
      </summary>
      <f.Form method="post" className="rt-fold-body grid gap-3">
        <input type="hidden" name="intent" value="routine-settings" />
        <input type="hidden" name="routine_id" value={r.id} />
        <input type="hidden" name="kind" value={r.kind} />
        {r.kind === "due_reminders" && (
          <>
            <DueLeadDaysField initial={Array.isArray(dr?.lead_days) && dr.lead_days.length > 0 ? dr.lead_days : [7, 1]} />
            <fieldset className="grid gap-1.5">
              <legend className="label mb-1">If it's overdue</legend>
              {(
                [
                  ["off", "Don't tell me"],
                  ["once", "Tell me once"],
                  ["daily", "Every day, for up to a week"],
                ] as const
              ).map(([v, l]) => (
                <label key={v} className="check">
                  <input type="radio" name="overdue" value={v} defaultChecked={(dr?.overdue ?? "once") === v} />
                  <span>{l}</span>
                </label>
              ))}
            </fieldset>
          </>
        )}
        {r.kind === "back_in_stock" && (
          <label className="check">
            <input type="checkbox" name="bis_unverified" defaultChecked={bis?.unverified !== false} />
            <span>Include unverified stock reports</span>
          </label>
        )}
        {r.kind === "price_drop" && (
          <>
            <div className="flex flex-wrap items-end gap-3">
              <label className="field">
                <span className="label">Drop by at least (%)</span>
                <input
                  type="number"
                  name="pd_drop_percent"
                  className="input w-28"
                  min={5}
                  max={90}
                  step={1}
                  defaultValue={typeof pd?.drop_percent === "number" ? pd.drop_percent : ""}
                  inputMode="numeric"
                  placeholder="Optional"
                />
              </label>
              <label className="field">
                <span className="label">Rise by at least (%)</span>
                <input
                  type="number"
                  name="pd_rise_percent"
                  className="input w-28"
                  min={5}
                  max={200}
                  step={1}
                  defaultValue={typeof pd?.rise_percent === "number" ? pd.rise_percent : ""}
                  inputMode="numeric"
                  placeholder="Optional"
                />
              </label>
            </div>
            <label className="check">
              <input type="checkbox" name="pd_unverified" defaultChecked={pd?.unverified !== false} />
              <span>Include unverified prices</span>
            </label>
          </>
        )}
        {r.kind === "list_watch" && (
          <fieldset className="grid gap-1.5">
            <legend className="label mb-1">Which events</legend>
            {LIST_WATCH_EVENTS.map(([ev, text]) => (
              <label key={ev} className="check">
                <input type="checkbox" name="lw_events" value={ev} defaultChecked={lwEvents.includes(ev)} />
                <span>{text}</span>
              </label>
            ))}
          </fieldset>
        )}
        {r.kind === "agent_check" && (
          <fieldset className="grid gap-1.5">
            <legend className="label mb-1">Wake when these happen</legend>
            {r.schedule && <input type="hidden" name="ac_has_schedule" value="1" />}
            {AGENT_CHECK_EVENTS.map(([ev, text]) => (
              <label key={ev} className="check">
                <input type="checkbox" name="ac_on_events" value={ev} defaultChecked={acEvents.includes(ev)} />
                <span>{text}</span>
              </label>
            ))}
          </fieldset>
        )}
        {r.kind === "notion_sync" && (
          <>
            <fieldset className="grid gap-1.5">
              <legend className="label mb-1">Sync direction</legend>
              {(
                [
                  ["push", "Push changes to Notion"],
                  ["two_way", "Two-way sync"],
                  ["pull", "Pull new rows from Notion"],
                ] as const
              ).map(([dir, text]) => (
                <label key={dir} className="check">
                  <input type="radio" name="ns_direction" value={dir} defaultChecked={(ns?.direction ?? "push") === dir} />
                  <span>{text}</span>
                </label>
              ))}
            </fieldset>
            <label className="check">
              <input type="checkbox" name="ns_write_findings" defaultChecked={ns?.write_findings_to_body !== false} />
              <span>Write research, prices &amp; answers into the Notion page body</span>
            </label>
            <fieldset className="grid gap-1.5">
              <legend className="label mb-1">Changes to push</legend>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {NOTION_SYNC_EVENTS.map(([ev, text]) => (
                  <label key={ev} className="check">
                    <input type="checkbox" name="ns_types" value={ev} defaultChecked={nsEvents.includes(ev)} />
                    <span>{text}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </>
        )}
        {showFieldFilter && (
          <OptionalFieldTrigger
            fields={fields}
            kind={r.kind}
            active
            idPrefix={`edit-${r.id}-ft`}
            live={live}
            initial={existingFt}
            isEdit
          />
        )}
        <button className="btn btn-sm w-fit" disabled={f.state !== "idle"}>
          Save settings
        </button>
      </f.Form>
    </details>
  );
}

const DUE_CHIP_SET = new Set<number>(DUE_LEAD_DAY_CHIPS.map(([v]) => v));

/** Quick-pick lead-day chips (0, 1, 2, 3, 7, 14) plus optional custom days input (0..30). */
export function DueLeadDaysField({ initial }: { initial: number[] }) {
  const [on, setOn] = useState<number[]>(() => initial.filter((d) => DUE_CHIP_SET.has(d)));
  const initialCustom = initial
    .filter((d) => !DUE_CHIP_SET.has(d))
    .sort((a, b) => b - a)
    .join(", ");
  return (
    <div className="grid gap-2">
      <fieldset className="grid gap-1.5">
        <legend className="label mb-1">How long before</legend>
        <div className="flex flex-wrap gap-1.5">
          {DUE_LEAD_DAY_CHIPS.map(([v, l]) => (
            <label key={v} className={`swatch-option rt-day ${on.includes(v) ? "is-on" : ""}`}>
              <input
                type="checkbox"
                name="lead_days"
                value={v}
                className="swatch-input"
                checked={on.includes(v)}
                onChange={(e) => setOn((xs) => (e.target.checked ? [...xs, v] : xs.filter((x) => x !== v)))}
              />
              {l}
            </label>
          ))}
        </div>
      </fieldset>
      <details className="rt-fold" open={Boolean(initialCustom)}>
        <summary className="textlink-btn inline-flex min-h-11 items-center text-[0.88rem]">Other days before (optional)</summary>
        <label className="field rt-fold-body">
          <span className="sr-only">Other days before (optional)</span>
          <input
            name="lead_days_custom"
            type="text"
            className="input w-full sm:w-56"
            defaultValue={initialCustom}
            placeholder="e.g. 5, 21"
            autoComplete="off"
            inputMode="text"
          />
          <span className="hint">Whole numbers from 0 to 30, separated by commas (up to 6 days total).</span>
        </label>
      </details>
    </div>
  );
}

/** Optional (or required when an unfiltered routine exists) label/field filter for list routines. */
export function OptionalFieldTrigger({
  fields,
  kind,
  active,
  forceOn = false,
  hint,
  idPrefix,
  live,
  initial,
  isEdit = false,
}: {
  fields: Field[];
  kind: RoutineKind;
  active: boolean;
  forceOn?: boolean;
  hint?: string;
  idPrefix: string;
  live: boolean;
  initial?: FieldTrigger | null;
  isEdit?: boolean;
}) {
  const prefix = FIELD_TRIGGER_PREFIX[kind];
  const [checked, setChecked] = useState(() => forceOn || Boolean(initial?.all?.length));
  useEffect(() => {
    if (forceOn) setChecked(true);
  }, [forceOn]);
  if (!prefix || fields.length === 0) return null;
  const enabled = forceOn || checked;
  return (
    <div className="grid gap-3 rounded-[10px] border border-line p-3">
      {isEdit && <input type="hidden" name={`${prefix}ft_present`} value="1" />}
      {forceOn && <input type="hidden" name={`${prefix}use_field_trigger`} value="on" />}
      {hint && <p className="text-[0.88rem] text-ink-2">{hint}</p>}
      <label className="check">
        <input
          type="checkbox"
          name={forceOn ? undefined : `${prefix}use_field_trigger`}
          checked={enabled}
          disabled={forceOn}
          onChange={(e) => setChecked(e.target.checked)}
        />
        <span>Only for items matching a label or field</span>
      </label>
      {(!live || enabled) && (
        <FieldTriggerBuilder
          fields={fields}
          prefix={`${prefix}ft_`}
          initial={initial}
          required={live && active && enabled}
          showCooldown={false}
          idPrefix={idPrefix}
        />
      )}
    </div>
  );
}

/**
 * 20.4's parts: every day / week / month, every 1–4, the days of a week, the day of a month, a whole hour. Without
 * JavaScript every part shows (the server uses those of the chosen period). `moving` says, before saving, when the new
 * schedule runs more often and so moves onto the viewer's key.
 */
export function ScheduleFields({ initial, idPrefix, moving }: { initial?: Partial<Schedule>; idPrefix: string; moving?: (moreOften: boolean) => string | null }) {
  const [every, setEvery] = useState<Schedule["every"]>(initial?.every ?? "week");
  const [interval, setInterval] = useState(initial?.interval ?? 1);
  const [days, setDays] = useState<string[]>(initial?.days ?? []);
  // Without JavaScript every part shows; once it runs, only the chosen period's.
  const [live, setLive] = useState(false);
  useEffect(() => setLive(true), []);
  const more = !!initial?.every && runsPer28({ every, interval, days }) > runsPer28({ every: initial.every, interval: initial.interval, days: initial.days });
  const note = moving?.(more);
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-end gap-2">
        <label className="field">
          <span className="label">Every</span>
          <select name="interval" className="input" value={interval} onChange={(e) => setInterval(Number(e.target.value))}>
            {[1, 2, 3, 4].map((n) => (
              <option key={n} value={n}>
                {n === 1 ? "1" : n}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="sr-only">Period</span>
          <select name="every" className="input" value={every} onChange={(e) => setEvery(e.target.value as Schedule["every"])}>
            <option value="day">{interval === 1 ? "day" : "days"}</option>
            <option value="week">{interval === 1 ? "week" : "weeks"}</option>
            <option value="month">{interval === 1 ? "month" : "months"}</option>
          </select>
        </label>
        <label className="field">
          <span className="label">At</span>
          <select name="time" className="input" defaultValue={initial?.time ?? "09:00"}>
            {Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, "0")}:00`).map((t) => (
              <option key={t} value={t}>
                {Number(t.slice(0, 2))}:00
              </option>
            ))}
          </select>
        </label>
      </div>
      <fieldset className="grid gap-1.5" hidden={live && every !== "week"}>
        <legend className="label mb-1">On</legend>
        <div className="flex flex-wrap gap-1.5">
          {WEEKDAYS.map(([v, l]) => (
            <label key={v} className={`swatch-option rt-day ${days.includes(v) ? "is-on" : ""}`}>
              <input
                type="checkbox"
                name="days"
                value={v}
                className="swatch-input"
                checked={days.includes(v)}
                onChange={(e) => setDays((d) => (e.target.checked ? [...d, v] : d.filter((x) => x !== v)))}
                id={`${idPrefix}-d-${v}`}
              />
              {l}
            </label>
          ))}
        </div>
      </fieldset>
      {(!live || every === "month") && (
        <label className="field w-fit">
          <span className="label">Day of the month</span>
          <select name="day_of_month" className="input" defaultValue={String(initial?.day_of_month ?? "1")}>
            {Array.from({ length: 28 }, (_, i) => String(i + 1)).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
            <option value="last">Last day</option>
          </select>
        </label>
      )}
      {note && <p className="text-[0.88rem] text-ink-2">{note}</p>}
    </div>
  );
}

/**
 * Who sees it (SPEC 26.3, 26.4): following is the app ("For you"), and by email if the person chose it. A routine nobody
 * follows tells nobody, and says so.
 */
function Follow({ f, routine: r }: { f: F; routine: Routine }) {
  const mine = r.my_follow;
  // SPEC 26.4, 29: a price reached and something added can also come by email at once.
  const atOnceKind = AT_ONCE_KINDS.has(r.kind);
  const put = (email: boolean, label: string, sr: string, cls: string, atOnce?: boolean) => (
    <f.Form method="post">
      <input type="hidden" name="intent" value="routine-follow" />
      <input type="hidden" name="routine_id" value={r.id} />
      {email && <input type="hidden" name="email" value="on" />}
      {email && atOnce === undefined && mine?.at_once && <input type="hidden" name="at_once" value="on" />}
      {email && atOnce !== undefined && <input type="hidden" name="at_once" value={atOnce ? "on" : "off"} />}
      <button className={cls}>
        {label}
        <span className="sr-only"> {sr}</span>
      </button>
    </f.Form>
  );
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.88rem]">
      {mine ? (
        <>
          <span className="text-ink-2">
            {mine.email ? (mine.at_once ? "You get these in the app and by email, at once" : "You get these in the app and by email") : "You see these in the app"}
          </span>
          {mine.email && atOnceKind && put(true, mine.at_once ? "In the daily email" : "At once", mine.at_once ? `instead of at once, for ${r.name}` : `by email, for ${r.name}`, "textlink-btn text-[0.88rem]", !mine.at_once)}
          {mine.email ? put(false, "App only", `for ${r.name}`, "textlink-btn text-[0.88rem]") : put(true, "Email me too", `about ${r.name}`, "textlink-btn text-[0.88rem]")}
          <f.Form method="post">
            <input type="hidden" name="intent" value="routine-unfollow" />
            <input type="hidden" name="routine_id" value={r.id} />
            <button className="textlink-btn text-[0.88rem]">
              Stop<span className="sr-only"> following {r.name}</span>
            </button>
          </f.Form>
        </>
      ) : (
        <>
          <span className="text-ink-3">{r.followers === 0 ? "Nobody gets these yet" : `${r.followers} ${r.followers === 1 ? "person gets" : "people get"} these`}</span>
          {put(false, "Follow in the app", r.name, "btn btn-sm btn-ghost")}
          {put(true, "And by email", `follow ${r.name} in the app and by email`, "btn btn-sm btn-ghost")}
        </>
      )}
    </div>
  );
}
