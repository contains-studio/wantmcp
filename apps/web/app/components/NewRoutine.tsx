/**
 * "New routine" (SPEC 26; owner, 27 Nov 2026: "also routines besides for exa search should be there why arent they?"):
 * a choice of kinds, each a row with its name, one plain line saying what it does and what it costs, then that kind's
 * own two or three settings. Only kinds the server says are launched for this person (routines.kinds_visible) and
 * that this page knows are offered; one already on the list (or on a want) isn't offered again.
 *
 * Kinds that tell people things need the maker to say where they'll see it before it can be made: "In the app" or "In
 * the app and by email". Nothing is preselected.
 *
 * One form: without JavaScript every kind's settings show, each under its name, and the server uses the chosen kind's.
 */
import { ROUTINE_KINDS, RoutineIcon } from "~/lib/routine-icons";
import { Fragment, useEffect, useRef, useState } from "react";
import { Link, useFetcher } from "react-router";
import { DueLeadDaysField, OptionalFieldTrigger, ScheduleFields } from "./RoutineCard";
import { FieldTriggerBuilder } from "./FieldTriggerBuilder";
import type { RoutineResult } from "~/lib/routines.server";
import {
  AGENT_CHECK_EVENTS,
  AT_ONCE_KINDS,
  AT_ONCE_WORDS,
  atOnceHint,
  browserTimeZone,
  DEFAULT_LIST_WATCH_EVENTS,
  DEFAULT_NOTION_SYNC_EVENTS,
  EXA_NOTICE,
  EXA_NOTICE_COUNTRY,
  kindFlag,
  LIST_WATCH_EVENTS,
  NOTION_SYNC_EVENTS,
  PAUSED_FOR_EVERYONE,
  type RoutinesSwitch,
} from "~/lib/routines";
import type {
  AgentInfo,
  Field,
  ListFormat,
  NotionConnectionStatus,
  NotionSourceSummary,
  NotionSyncDirection,
  Occasion,
  RoutineAgentProvider,
  RoutineKind,
} from "~/lib/types";

type Want = { id: string; text: string };

/**
 * The kinds a list can have, in the home page's order and words (owner, 29 Nov 2026: "update the routines section on a
 * list to be more like the homepage now with language and icons"); names and lines come from lib/routine-icons.
 */
const KINDS: Array<{ kind: RoutineKind; name: string; line: string; lists?: ListFormat[] }> = (
  [
    ["exa_search"],
    ["target_price", ["shopping"]],
    ["back_in_stock", ["shopping"]],
    ["price_drop", ["shopping"]],
    ["countdown"],
    ["due_reminders"],
    ["restock", ["shopping", "tasks"]],
    ["agent_check"],
    ["field_watch"],
    ["new_items"],
    ["list_watch"],
    ["list_changes"],
    ["notion_sync"],
  ] as Array<[RoutineKind, ListFormat[]?]>
).map(([kind, lists]) => ({ kind, name: ROUTINE_KINDS[kind]!.name, line: ROUTINE_KINDS[kind]!.line, ...(lists ? { lists } : {}) }));

/** SPEC 26.21.4: the changes it can send, in the server's words, and the ones ticked to start with. */
const CHANGE_TYPES: Array<[type: string, words: string, on: boolean]> = [
  ["item.created", "New wants", true],
  ["entry.listed", "New options", true],
  ["entry.suggested", "Suggestions from outside", false],
  ["price.posted", "Prices", true],
  ["item.status_changed", "Status changes", true],
  ["item.purchased", "Bought or done", true],
  ["question.asked", "Questions asked", false],
  ["question.answered", "Questions answered", false],
  ["comment.created", "Comments", false],
  ["list.claimed", "The list kept", false],
];

/** "about 2 cents a search", from the server's figure for this list's format. */
function exaCost(sw: RoutinesSwitch, format: ListFormat): string {
  const usd = sw.about?.exa_search?.cost_per_search_usd?.[format];
  if (typeof usd !== "number") return "Uses your Exa key";
  const cents = Math.max(1, Math.round(usd * 100));
  return `Uses your Exa key, about ${cents} cent${cents === 1 ? "" : "s"} a search`;
}

export function NewRoutine({
  listId,
  format,
  sw,
  keyOk,
  country,
  timeZone,
  currency,
  wants,
  openWants,
  restockWants,
  occasions,
  taken,
  unfilteredTaken = [],
  myAgents,
  agentsUsed = false,
  agentCheckCount = 0,
  skills = [],
  fields = [],
  urls,
  notionStatus = null,
  notionSources = [],
  listPrivate,
  anyDue = true,
  preset,
}: {
  listId: string;
  format: ListFormat;
  sw: RoutinesSwitch;
  keyOk: boolean;
  country: string | null;
  timeZone: string | null;
  currency: string | null;
  /** Open wants with no target price yet (target_price is one per want). */
  wants: Want[];
  /** All open wants on this list (for optional single-want routines like back_in_stock and price_drop). */
  openWants?: Want[];
  /** Wants with no restock routine yet (one per want). */
  restockWants: Want[];
  occasions: Occasion[];
  /** Kinds already on this list that allow only one per list (or reached their cap). */
  taken: RoutineKind[];
  /** Kinds that already have an unfiltered (all-items) routine on this list; new ones require a label/field rule. */
  unfilteredTaken?: RoutineKind[];
  /** The person's own agents that write this list (all of them when stateful is on; else those without an agent_check here). */
  myAgents: Array<{ id: string; name: string; kind?: AgentInfo["kind"]; provider?: RoutineAgentProvider; model?: string }>;
  /** The person has agents on this list, but each already has its agent_check here. */
  agentsUsed?: boolean;
  /** How many agent_check routines are already on this list (stateful allows up to 5). */
  agentCheckCount?: number;
  /** The person's enabled personal skills (only populated when stateful is on). */
  skills?: Array<{ id: string; title: string; description?: string }>;
  /** The list's live custom fields (used when field_watch is enabled). */
  fields?: Field[];
  /** The person's own URLs that answered the handshake (SPEC 26.21.4). */
  urls: Array<{ id: string; name: string; host: string }>;
  /** Notion connection state and accessible databases/pages for `notion_sync`. */
  notionStatus?: NotionConnectionStatus | null;
  notionSources?: NotionSourceSummary[];
  listPrivate: boolean;
  /** Some want on the list has a due date (due reminders has something to tell). */
  anyDue?: boolean;
  /** ?new=<kind>&item=<id>: opened from a want ("Tell me when it's at my price"). */
  preset: { kind: RoutineKind | null; item: string | null; /** ?new=…: open the chooser, with or without a kind. */ open?: boolean };
}) {
  const f = useFetcher<RoutineResult>({ key: `routine-new-${listId}` });
  const stateful = sw.stateful === true;
  const fieldWatch = sw.field_watch === true && fields.length > 0;
  const offered = KINDS.filter(
    (k) =>
      (k.kind === "field_watch" ? fieldWatch && sw.kinds_visible?.field_watch !== false : kindFlag(sw.kinds_visible, k.kind)) &&
      (!k.lists || k.lists.includes(format)) &&
      !(k.kind === "target_price"
        ? wants.length === 0
        : k.kind === "restock"
          ? restockWants.length === 0
          : k.kind === "agent_check"
            ? stateful && agentCheckCount >= 5
            : k.kind === "field_watch"
              ? false
              : taken.includes(k.kind)),
  );
  const [kind, setKind] = useState<RoutineKind | null>(preset.kind && offered.some((k) => k.kind === preset.kind) ? preset.kind : offered.length === 1 ? offered[0].kind : null);
  const [live, setLive] = useState(false);
  useEffect(() => setLive(true), []);
  const [byEmail, setByEmail] = useState(false);
  const [content, setContent] = useState<"ids" | "full">("ids");
  const [nsDirection, setNsDirection] = useState<NotionSyncDirection>("push");
  const [useFieldTrigger, setUseFieldTrigger] = useState(false);
  const [acOnEvents, setAcOnEvents] = useState<string[]>([]);
  const [acUseSchedule, setAcUseSchedule] = useState(true);
  const [resetKey, setResetKey] = useState(0);
  const defaultAgentId = stateful ? "any" : myAgents.length === 1 ? myAgents[0].id : "";
  const [selectedAgentId, setSelectedAgentId] = useState<string>(defaultAgentId);
  const selectedAgent = myAgents.find((a) => a.id === selectedAgentId) ?? null;
  useEffect(() => {
    if (selectedAgentId && selectedAgentId !== "any" && !myAgents.some((a) => a.id === selectedAgentId)) {
      setSelectedAgentId(stateful ? "any" : myAgents.length === 1 ? myAgents[0].id : "");
    } else if (!selectedAgentId && !stateful && myAgents.length === 1) {
      setSelectedAgentId(myAgents[0].id);
    }
  }, [myAgents, selectedAgentId, stateful]);
  const selectableWants = openWants ?? wants;
  const form = useRef<HTMLFormElement>(null);
  // After a routine is made, nothing of it stays chosen: the next one starts from the choice of kinds.
  useEffect(() => {
    if (f.state !== "idle" || f.data?.intent !== "routine-create" || f.data.error) return;
    setKind(offered.length === 1 ? offered[0].kind : null);
    setByEmail(false);
    setContent("ids");
    setNsDirection("push");
    setUseFieldTrigger(false);
    setAcOnEvents([]);
    setAcUseSchedule(true);
    setResetKey((n) => n + 1);
    setSelectedAgentId(stateful ? "any" : myAgents.length === 1 ? myAgents[0].id : "");
    form.current?.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f.state, f.data]);
  // Opening "New routine", or picking a kind, brings the chooser's heading to the top of the screen.
  const legend = useRef<HTMLLegendElement>(null);
  const toTop = () => requestAnimationFrame(() => legend.current?.scrollIntoView({ block: "start" }));
  const choose = (k: RoutineKind) => {
    setKind(k);
    toTop();
  };
  // The first routine carries the browser's zone when none is saved (20.14 item 6); never written on opening a page.
  const [tz, setTz] = useState("");
  useEffect(() => {
    if (!timeZone) setTz(browserTimeZone() ?? "");
  }, [timeZone]);
  if (offered.length === 0) return null;
  const today = (["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const)[new Date().getDay()];
  const unfilteredHint = (k: RoutineKind): string | undefined => {
    if (!unfilteredTaken.includes(k)) return undefined;
    switch (k) {
      case "due_reminders":
        return "This list already has an all-items reminder; pick a label or field rule for this one.";
      case "exa_search":
        return "This list already has an all-items web search; pick a label or field rule for this one.";
      case "new_items":
        return "This list already has an all-items new-item alert; pick a label or field rule for this one.";
      case "list_watch":
        return "This list already has an all-items activity watch; pick a label or field rule for this one.";
      default:
        return "This list already has an all-items routine of this kind; pick a label or field rule for this one.";
    }
  };
  const optionalFilter = (k: RoutineKind) =>
    fieldWatch ? (
      <OptionalFieldTrigger
        key={`${k}-ft-${resetKey}`}
        fields={fields}
        kind={k}
        active={kind === k}
        forceOn={unfilteredTaken.includes(k)}
        hint={unfilteredHint(k)}
        idPrefix={`new-${k}-ft-${listId}`}
        live={live}
      />
    ) : null;
  // Each kind's own settings, shown right under its option.
  const parts: Partial<Record<RoutineKind, React.ReactNode>> = {
    exa_search: (
          <KindPart>
            {/* Said first, not after the schedule: a new account has no key yet. */}
            {!keyOk && (
              <p className="text-[0.9rem] text-ink-2">
                It runs on your own Exa key, and you haven't saved one yet.{" "}
                <Link to="/app/account#keys" className="link">
                  Add your Exa key
                </Link>
                , then come back to make it.
              </p>
            )}
            <ScheduleFields initial={{ every: "week", interval: 1, days: [today], time: "09:00" }} idPrefix={`new-${listId}`} />
            {optionalFilter("exa_search")}
            <div className="grid gap-1 rounded-[10px] bg-sunk p-3 text-[0.88rem] text-ink-2">
              <p>{EXA_NOTICE}</p>
              {country && <p>{EXA_NOTICE_COUNTRY}</p>}
            </div>
          </KindPart>
    ),
    target_price: (
          <KindPart>
            <label className="field">
              <span className="label">Which want</span>
              <select name="item_id" className="input" defaultValue={preset.item ?? ""} required={kind === "target_price"}>
                <option value="" disabled>
                  Choose a want
                </option>
                {wants.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.text}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex flex-wrap items-end gap-2">
              <label className="field">
                <span className="label">At or under</span>
                <input name="target" className="input w-36" inputMode="decimal" pattern="\d+(\.\d{1,2})?" placeholder="120" autoComplete="off" required={kind === "target_price"} />
              </label>
              <label className="field">
                <span className="sr-only">Currency</span>
                <select name="currency" className="input" defaultValue={currency ?? "USD"}>
                  {["USD", "GBP", "EUR", "CAD", "AUD", "NZD", "CHF", "SEK", "NOK", "DKK", "JPY", "INR"].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="check">
              <input type="checkbox" name="unverified" defaultChecked />
              <span>Count prices not checked on the store's page (it always says so)</span>
            </label>
            <p className="hint">It uses prices your agents post on that want. It doesn't check shops itself.</p>
          </KindPart>
    ),
    back_in_stock: (
          <KindPart>
            <label className="field">
              <span className="label">Which want</span>
              <select name="bis_item_id" className="input" defaultValue={preset.kind === "back_in_stock" ? (preset.item ?? "") : ""}>
                <option value="">Whole list (any want)</option>
                {selectableWants.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.text}
                  </option>
                ))}
              </select>
            </label>
            <label className="check">
              <input type="checkbox" name="bis_unverified" defaultChecked />
              <span>Include unverified stock reports</span>
            </label>
            {optionalFilter("back_in_stock")}
            <p className="hint">Runs when an out-of-stock item is reported back in stock. It doesn't check shops itself.</p>
          </KindPart>
    ),
    price_drop: (
          <KindPart>
            <label className="field">
              <span className="label">Which want</span>
              <select name="pd_item_id" className="input" defaultValue={preset.kind === "price_drop" ? (preset.item ?? "") : ""}>
                <option value="">Whole list (any want)</option>
                {selectableWants.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.text}
                  </option>
                ))}
              </select>
            </label>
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
                  defaultValue={10}
                  inputMode="numeric"
                  placeholder="10"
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
                  inputMode="numeric"
                  placeholder="Optional"
                />
              </label>
            </div>
            <label className="check">
              <input type="checkbox" name="pd_unverified" defaultChecked />
              <span>Include unverified prices</span>
            </label>
            {optionalFilter("price_drop")}
            <p className="hint">Set a drop percentage (5–90%), a rise percentage (5–200%), or both.</p>
          </KindPart>
    ),
    list_watch: (
          <KindPart>
            <fieldset className="grid gap-1.5">
              <legend className="label mb-1">Which events</legend>
              {LIST_WATCH_EVENTS.map(([ev, label]) => (
                <label key={ev} className="check">
                  <input type="checkbox" name="lw_events" value={ev} defaultChecked={DEFAULT_LIST_WATCH_EVENTS.includes(ev)} />
                  <span>{label}</span>
                </label>
              ))}
            </fieldset>
            {optionalFilter("list_watch")}
            <p className="hint">Runs whenever one of these happens on the list.</p>
          </KindPart>
    ),
    countdown: (
          <KindPart>
            <CountdownFields occasions={occasions} shopping={format === "shopping"} required={kind === "countdown"} />
          </KindPart>
    ),
    due_reminders: (
          <KindPart>
            {!anyDue && <p className="text-[0.9rem] text-ink-2">No want on this list has a due date yet. It starts telling you once one does.</p>}
            <DueLeadDaysField key={`dr-days-${resetKey}`} initial={[7, 1]} />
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
                  <input type="radio" name="overdue" value={v} defaultChecked={v === "once"} />
                  <span>{l}</span>
                </label>
              ))}
            </fieldset>
            {optionalFilter("due_reminders")}
          </KindPart>
    ),
    restock: (
          <KindPart>
            <label className="field">
              <span className="label">Which want</span>
              <select name="restock_item_id" className="input" defaultValue={preset.kind === "restock" ? (preset.item ?? "") : ""} required={kind === "restock"}>
                <option value="" disabled>
                  Choose a want
                </option>
                {restockWants.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.text}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex flex-wrap items-end gap-2">
              <label className="field">
                <span className="label">Bring it back after</span>
                <input type="number" name="after_count" className="input w-24" min={1} max={52} defaultValue={4} inputMode="numeric" />
              </label>
              <label className="field">
                <span className="sr-only">Weeks or months</span>
                <select name="after_unit" className="input" defaultValue="week">
                  <option value="week">weeks</option>
                  <option value="month">months</option>
                </select>
              </label>
            </div>
            <p className="hint">It comes back as a want waiting for you: add it back, or not this time.</p>
          </KindPart>
    ),
    list_changes: (
      <KindPart>
        {urls.length ? (
          <>
            <label className="field">
              <span className="label">Send to</span>
              <select name="endpoint_id" className="input" defaultValue={urls.length === 1 ? urls[0].id : ""} required={kind === "list_changes"}>
                <option value="" disabled>
                  Choose one of your URLs
                </option>
                {urls.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.host})
                  </option>
                ))}
              </select>
            </label>
            <fieldset className="grid gap-1.5">
              <legend className="label mb-1">Which changes</legend>
              {CHANGE_TYPES.map(([t, words, on]) => (
                <label key={t} className="check">
                  <input type="checkbox" name="change_types" value={t} defaultChecked={on} />
                  <span>{words}</span>
                </label>
              ))}
            </fieldset>
            {/* SPEC 26.21.7: "in full", only while the server offers it, and only with the person's explicit yes. */}
            {sw.url?.full && (
              <fieldset className="grid gap-1.5">
                <legend className="label mb-1">What it sends</legend>
                <label className="check">
                  <input type="radio" name="content" value="ids" checked={content === "ids"} onChange={() => setContent("ids")} />
                  <span>Only which things changed</span>
                </label>
                <label className="check">
                  <input type="radio" name="content" value="full" checked={content === "full"} onChange={() => setContent("full")} />
                  <span>What changed, in full</span>
                </label>
                {(!live || content === "full") && (
                  <label className="check rt-check pl-7">
                    <input type="checkbox" name="content_ack" required={live && content === "full" && kind === "list_changes"} />
                    <span>
                      <span className="block">Send the text to my URL</span>
                      <span className="hint">The text of everything you tick, other people's wants, comments and questions included, goes to your URL as it happens.</span>
                    </span>
                  </label>
                )}
              </fieldset>
            )}
            <div className="grid gap-1 rounded-[10px] bg-sunk p-3 text-[0.88rem] text-ink-2">
              {content === "full" ? (
                <p>What changed is sent in full, text and all, to your URL only.</p>
              ) : (
                <p>Only which things changed is sent: ids and times, not their text. Whoever gets it reads the list with its own key{listPrivate ? ", so this private list stays private" : ""}.</p>
              )}
              <p>Everyone on the list sees that its changes go to your URL, but never the URL.</p>
            </div>
            {optionalFilter("list_changes")}
          </>
        ) : (
          <p className="text-[0.9rem] text-ink-2">
            It needs a URL of yours that has answered the handshake.{" "}
            <Link to="/app/account#urls" className="link">
              Add a URL
            </Link>
          </p>
        )}
      </KindPart>
    ),
    agent_check: (
      <KindPart>
        {myAgents.length === 0 ? (
          <div className="grid gap-2 rounded-[10px] bg-sunk p-3 text-[0.9rem] text-ink-2">
            <p>
              {agentsUsed
                ? "Each of your agents on this list already has a check. Add another agent to make one more."
                : "You don't have an agent connected to this list yet. Add an API-key agent to run routines automatically, or connect an MCP agent."}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <Link to="/app/account#agent-keys" className="btn btn-sm btn-want">
                Add an API-key agent
              </Link>
              <Link to="/connect" className="link inline-flex min-h-11 items-center">
                Connect an MCP agent
              </Link>
            </div>
          </div>
        ) : (
          <>
            <label className="field">
              <span className="label">Which agent</span>
              <select
                name="agent_id"
                className="input"
                value={selectedAgentId}
                onChange={(e) => setSelectedAgentId(e.target.value)}
                required={kind === "agent_check"}
              >
                {stateful ? (
                  <option value="any">Any of my agents</option>
                ) : (
                  <option value="" disabled>
                    Choose one of your agents
                  </option>
                )}
                {myAgents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.kind === "api_key" ? `${a.name}${a.model ? ` · ${a.model}` : ""} (API key)` : a.name}
                  </option>
                ))}
              </select>
            </label>
            {selectedAgent?.kind === "api_key" && (
              <p className="rounded-[10px] bg-sunk p-3 text-[0.88rem] text-ink-2">
                Runs automatically on your API key — no external scheduler needed.
                {keyOk ? " Includes web search via your Exa key." : ""}
              </p>
            )}
          </>
        )}
        <fieldset className="grid gap-2">
          <legend className="label mb-1">What to check</legend>
          <DaysCheck on="check_prices" days="prices_days" label="Prices last checked more than" initial={3} max={30} />
          <DaysCheck on="check_stuck" days="stuck_days" label="Wants with nothing new for" initial={7} max={60} />
        </fieldset>
        {stateful && (
          <>
            <label className="field">
              <span className="label">Personal preference (optional)</span>
              <select name="skill_id" className="input" defaultValue="">
                <option value="">None</option>
                {skills.map((sk) => (
                  <option key={sk.id} value={sk.id}>
                    {sk.title}
                  </option>
                ))}
              </select>
              <span className="hint">
                Personal preferences stay private to your own agents.{" "}
                <Link to="/app/preferences" className="link">
                  Manage preferences
                </Link>
              </span>
            </label>
            <label className="field">
              <span className="label">Standing instruction (optional)</span>
              <textarea
                name="instruction"
                className="input min-h-20"
                maxLength={600}
                rows={3}
                placeholder="What should your agent pay special attention to on each check?"
              />
              <span className="hint">Up to 600 characters. You can leave the checks above unticked if you give a preference or instruction.</span>
            </label>
          </>
        )}
        {fieldWatch && (
          <details className="rounded-[10px] border border-line p-3">
            <summary className="textlink-btn w-fit text-[0.9rem]">Also wake on a field rule</summary>
            <div className="mt-3 grid gap-3">
              <label className="check">
                <input
                  type="checkbox"
                  name="ac_use_field_trigger"
                  checked={useFieldTrigger}
                  onChange={(e) => setUseFieldTrigger(e.target.checked)}
                />
                <span>Wake when an item's field matches</span>
              </label>
              {(!live || useFieldTrigger) && (
                <>
                  <label className="field">
                    <span className="label">When to wake</span>
                    <select name="ac_wake_on" className="input" defaultValue="both">
                      <option value="both">On schedule and on field match</option>
                      <option value="field_trigger">Only on field match</option>
                      <option value="schedule">On schedule only</option>
                    </select>
                  </label>
                  <FieldTriggerBuilder
                    fields={fields}
                    prefix="ac_ft_"
                    required={live && kind === "agent_check" && useFieldTrigger}
                    showCooldown
                    idPrefix={`ac-ft-${listId}`}
                  />
                </>
              )}
            </div>
          </details>
        )}
        <details className="rounded-[10px] border border-line p-3">
          <summary className="textlink-btn w-fit text-[0.9rem]">Run on list events</summary>
          <div className="mt-3 grid gap-3">
            <fieldset className="grid gap-1.5">
              <legend className="label mb-1">Wake when these happen</legend>
              {AGENT_CHECK_EVENTS.map(([ev, label]) => (
                <label key={ev} className="check">
                  <input
                    type="checkbox"
                    name="ac_on_events"
                    value={ev}
                    checked={acOnEvents.includes(ev)}
                    onChange={(e) =>
                      setAcOnEvents((xs) => (e.target.checked ? [...xs, ev] : xs.filter((x) => x !== ev)))
                    }
                  />
                  <span>{label}</span>
                </label>
              ))}
            </fieldset>
            {(!live || acOnEvents.length > 0) && (
              <label className="check">
                <input
                  type="checkbox"
                  name="ac_use_schedule"
                  checked={acUseSchedule}
                  onChange={(e) => setAcUseSchedule(e.target.checked)}
                />
                <span>Also run on a schedule</span>
              </label>
            )}
          </div>
        </details>
        {live ? (
          acOnEvents.length === 0 || acUseSchedule ? (
            <>
              <input type="hidden" name="ac_schedule" value="1" />
              <ScheduleFields initial={{ every: "week", interval: 1, days: ["fri"], time: "09:00" }} idPrefix={`new-ac-${listId}`} />
            </>
          ) : (
            <p className="hint">Runs only when the selected events happen (no fixed schedule).</p>
          )
        ) : (
          <p className="hint">Every Friday at 9:00, or on the events you pick. You can change it on its card.</p>
        )}
        {selectedAgent?.kind !== "api_key" && (
          <p className="hint">It never buys or changes anything. It leaves your agent a note, and its card shows whether your agent is listening.</p>
        )}
      </KindPart>
    ),
    notion_sync: (
      <KindPart>
        {notionStatus?.connection?.status === "ok" ? (
          notionSources.length > 0 ? (
            <>
              <label className="field">
                <span className="label">Notion database or page</span>
                <select
                  name="notion_target"
                  className="select"
                  defaultValue={notionSources.length === 1 ? `${notionSources[0].kind}:${notionSources[0].id}` : ""}
                  required={kind === "notion_sync"}
                >
                  {notionSources.length > 1 && (
                    <option value="" disabled>
                      Choose a database or page…
                    </option>
                  )}
                  {notionSources.map((src) => (
                    <option key={`${src.kind}:${src.id}`} value={`${src.kind}:${src.id}`}>
                      {src.title} ({src.kind === "page" ? "Page" : "Database"})
                    </option>
                  ))}
                </select>
              </label>
              <fieldset className="grid gap-1.5">
                <legend className="label mb-1">Sync direction</legend>
                {(
                  [
                    ["push", "Push changes to Notion", "Sends changes from ShareList to Notion as they happen."],
                    ["two_way", "Two-way sync", "Pushes changes to Notion and periodically pulls new Notion rows."],
                    ["pull", "Pull new rows from Notion", "Periodically imports new or updated Notion rows into this list."],
                  ] as const
                ).map(([dir, label, desc]) => (
                  <label key={dir} className="check items-start">
                    <input
                      type="radio"
                      name="ns_direction"
                      value={dir}
                      checked={nsDirection === dir}
                      onChange={() => setNsDirection(dir)}
                    />
                    <span>
                      <span>{label}</span>
                      <span className="block text-[0.82rem] text-ink-3">{desc}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
              {(!live || nsDirection !== "push") && (
                <div className="grid gap-2">
                  <p className="label">Pull check schedule</p>
                  <ScheduleFields initial={{ every: "day", interval: 1, time: "09:00" }} idPrefix={`new-ns-${listId}`} />
                </div>
              )}
              {(!live || nsDirection !== "pull") && (
                <>
                  <label className="check">
                    <input type="checkbox" name="ns_write_findings" defaultChecked />
                    <span>Write research, prices &amp; answers into the Notion page body</span>
                  </label>
                  <fieldset className="grid gap-1.5">
                    <legend className="label mb-1">Changes to push</legend>
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {NOTION_SYNC_EVENTS.map(([ev, label]) => (
                        <label key={ev} className="check">
                          <input type="checkbox" name="ns_types" value={ev} defaultChecked />
                          <span>{label}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </>
              )}
              {optionalFilter("notion_sync")}
              <p className="hint">Everyone on the list sees that it syncs with your Notion workspace, never its private link.</p>
            </>
          ) : (
            <p className="text-[0.9rem] text-ink-2">
              Your Notion workspace is connected, but no databases or pages are shared with the integration yet. Share a page in Notion or{" "}
              <Link to="/app/account#notion" className="link">
                check Notion settings
              </Link>
              .
            </p>
          )
        ) : (
          <p className="text-[0.9rem] text-ink-2">
            {notionStatus?.connection?.status === "refused"
              ? "Notion stopped accepting your connection. "
              : "Connect your Notion account first, then pick a database or page to sync. "}
            <Link to="/app/account#notion" className="link">
              {notionStatus?.connection?.status === "refused" ? "Fix Notion connection" : "Connect Notion"}
            </Link>
          </p>
        )}
      </KindPart>
    ),
    ...(fieldWatch
      ? {
          new_items: <KindPart>{optionalFilter("new_items")}</KindPart>,
          field_watch: (
            <KindPart>
              <FieldTriggerBuilder
                fields={fields}
                prefix="fw_"
                required={kind === "field_watch"}
                showCooldown
                idPrefix={`fw-${listId}`}
              />
              <label className="check">
                <input type="checkbox" name="fw_asking" defaultChecked />
                <span>Ask me in Needs you when it matches</span>
              </label>
              <p className="hint">Runs whenever an item's fields are updated. It never changes your list.</p>
            </KindPart>
          ),
        }
      : {}),
  };
  const needsKey = kind === "exa_search" && !keyOk;
  const needsUrl = kind === "list_changes" && urls.length === 0;
  const needsAgent = kind === "agent_check" && myAgents.length === 0;
  const notionOk = notionStatus?.connection?.status === "ok";
  const needsNotion = kind === "notion_sync" && (!notionOk || notionSources.length === 0);
  const paused = !sw.running || (kind !== null && !kindFlag(sw.kinds, kind));
  const made = f.state === "idle" && f.data?.intent === "routine-create" && !f.data.error;
  // One kind as a tile: its icon, its two-word name and line (the home page's), and, only for the two that need
  // something of yours (an Exa key, a URL), what that is, small. "No key needed" on the other six was noise.
  const needs = (k: RoutineKind) =>
    k === "exa_search"
      ? keyOk
        ? exaCost(sw, format)
        : exaCost(sw, format).replace("Uses your Exa key", "Needs an Exa key of your own")
      : k === "list_changes"
        ? urls.length
          ? "Uses a URL of yours"
          : "Needs a URL of yours"
        : k === "notion_sync"
          ? notionOk
            ? "Uses your Notion connection"
            : "Needs a Notion connection"
          : null;
  const tile = (k: (typeof offered)[number]) => (
    <label className={`rt-kind rt-tile min-w-0 flex-1 ${kind === k.kind ? "is-on" : ""}`}>
      <input type="radio" name="kind" value={k.kind} checked={kind === k.kind} onChange={() => choose(k.kind)} required className="rt-kind-radio" />
      <RoutineIcon kind={k.kind} size={36} />
      <span className="rt-tile-name">{k.name}</span>
      <span className="rt-tile-line">{k.line}</span>
      {needs(k.kind) && <span className="rt-tile-needs">{needs(k.kind)}</span>}
    </label>
  );
  return (
    // Made: the fold closes and starts again (the kind just made may not be offered any more: one per list).
    <details className="rt-fold" open={((!!preset.kind || !!preset.open) && !made) || (f.data?.intent === "routine-create" && !!f.data.error)} onToggle={(e) => e.currentTarget.open && toTop()}>
      <summary className="btn btn-sm w-fit">New routine</summary>
      <f.Form method="post" className="rt-fold-body grid gap-5" ref={form}>
        <input type="hidden" name="intent" value="routine-create" />
        {tz && <input type="hidden" name="time_zone" value={tz} />}
        <fieldset className="grid gap-2">
          <legend ref={legend} className="label mb-1 scroll-mt-24">
            What should it do?
          </legend>
          {/* Once a kind is chosen, only it shows, with its settings right under it and "Change" to see the others.
              Without JavaScript every option shows, each with its own settings under it. */}
          {live && !kind ? (
            // Nothing chosen yet: the kinds as the home page shows them, a grid of tiles (two across on a phone).
            <div className="rt-kinds">
              {offered.map((k) => (
                <Fragment key={k.kind}>{tile(k)}</Fragment>
              ))}
            </div>
          ) : (
            offered
              .filter((k) => !live || kind === k.kind)
              .map((k) => (
                <Fragment key={k.kind}>
                  <div className="flex items-start gap-2">
                    {tile(k)}
                    {live && kind === k.kind && offered.length > 1 && (
                      <button type="button" className="textlink-btn min-h-11 flex-none text-[0.88rem]" onClick={() => setKind(null)}>
                        Change<span className="sr-only"> what it should do</span>
                      </button>
                    )}
                  </div>
                  {(!live || kind === k.kind) && <div className="grid gap-3 pb-2">{parts[k.kind]}</div>}
                </Fragment>
              ))
          )}
        </fieldset>

        {/* Where the maker sees it (26.4): required, nothing preselected. Restock tells nobody anything (it brings the
            want back), so it has no such choice. */}
        {(!live || (kind && kind !== "exa_search" && kind !== "restock" && kind !== "list_changes" && kind !== "notion_sync")) && (
          <fieldset className="grid gap-1.5">
            <legend className="label mb-1">Where you'll see it</legend>
            <label className="check">
              <input type="radio" name="follow" value="app" required={!!kind && kind !== "exa_search" && kind !== "restock" && kind !== "list_changes" && kind !== "notion_sync"} onChange={() => setByEmail(false)} />
              <span>In the app, under For you</span>
            </label>
            <label className="check rt-check">
              <input type="radio" name="follow" value="email" onChange={() => setByEmail(true)} />
              <span>
                <span className="block">In the app and by email</span>
                <span className="hint">One email a day with all your routines. You can change it in Notifications.</span>
              </span>
            </label>
            {/* SPEC 26.21.3: also post its notices to one of the person's own URLs, while the server offers it. */}
            {sw.url?.follow_calls && urls.length > 0 && (
              <label className="field mt-1">
                <span className="label">And call one of my URLs</span>
                <select name="follow_endpoint" className="input" defaultValue="">
                  <option value="">No</option>
                  {urls.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.host})
                    </option>
                  ))}
                </select>
              </label>
            )}
            {(!live || (!!kind && AT_ONCE_KINDS.has(kind) && byEmail)) && (
              <label className={`check rt-check ${live ? "pl-7" : "mt-1"}`}>
                <input type="checkbox" name="at_once" />
                <span>
                  {/* Without JavaScript every kind's part shows at once: say which kinds it is for. */}
                  <span className="block">{live && kind ? AT_ONCE_WORDS[kind] : "A price reached, or something added: email me at once"}</span>
                  <span className="hint">{atOnceHint(sw)}</span>
                </span>
              </label>
            )}
          </fieldset>
        )}

        {paused && <p className="text-[0.88rem] font-medium text-warn">{PAUSED_FOR_EVERYONE}.</p>}
        {/* Without a key, the search's part says so first (with the way to add one), and Make waits for it. */}
        <button className="btn btn-want w-full sm:w-fit" disabled={f.state !== "idle" || (live && !kind) || needsUrl || needsKey || needsAgent || needsNotion}>
          {f.state !== "idle" ? "Making…" : "Make this routine"}
        </button>
        {f.data?.intent === "routine-create" && f.data.error && (
          <p className="form-error" role="alert">
            {f.data.error}
          </p>
        )}
      </f.Form>
    </details>
  );
}

/** "Prices last checked more than [3] days ago": a tick, and its number of days. */
function DaysCheck({ on, days, label, initial, max }: { on: string; days: string; label: string; initial: number; max: number }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <label className="check">
        <input type="checkbox" name={on} defaultChecked />
        <span>{label}</span>
      </label>
      <label className="flex items-center gap-2 pl-7 sm:pl-0">
        <input type="number" name={days} className="input w-20" min={1} max={max} defaultValue={initial} inputMode="numeric" aria-label={`${label}, days`} />
        <span>days</span>
      </label>
    </div>
  );
}

function KindPart({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-3 pl-1">{children}</div>;
}

function Chips({ name, legend, options, initial }: { name: string; legend: string; options: Array<[number, string]>; initial: number[] }) {
  const [on, setOn] = useState<number[]>(initial);
  return (
    <fieldset className="grid gap-1.5">
      <legend className="label mb-1">{legend}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map(([v, l]) => (
          <label key={v} className={`swatch-option rt-day ${on.includes(v) ? "is-on" : ""}`}>
            <input
              type="checkbox"
              name={name}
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
  );
}

/** The day (from an occasion the server keeps, or a date), the milestones, and order-by dates on shopping lists. */
function CountdownFields({ occasions, shopping, required }: { occasions: Occasion[]; shopping: boolean; required: boolean }) {
  const [occ, setOcc] = useState(occasions[0]?.slug ?? "");
  const picked = occasions.find((o) => o.slug === occ) ?? null;
  return (
    <>
      <div className="flex flex-wrap items-end gap-2">
        <label className="field">
          <span className="label">The day</span>
          <select name="occasion" className="input" value={occ} onChange={(e) => setOcc(e.target.value)}>
            {occasions.map((o) => (
              <option key={o.slug} value={o.slug}>
                {o.label}
              </option>
            ))}
            <option value="">Another date</option>
          </select>
        </label>
        {!picked && (
          <label className="field">
            <span className="label">Date</span>
            <input type="date" name="date" className="input" required={required} />
          </label>
        )}
      </div>
      {picked && (
        <p className="hint">
          {new Date(`${picked.date}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })}
          {picked.date_end && <> to {new Date(`${picked.date_end}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })}</>}
        </p>
      )}
      <Chips name="milestones" legend="Countdown messages" options={[[28, "28 days"], [14, "14 days"], [7, "7 days"], [3, "3 days"], [1, "1 day"]]} initial={[14, 7, 1]} />
      {shopping && (
        <div className="grid gap-2">
          <label className="check">
            <input type="checkbox" name="order_by" defaultChecked />
            <span>Tell me the last day to order each thing</span>
          </label>
          <label className="field w-fit">
            <span className="label">Allow this many days for delivery</span>
            <input type="number" name="delivery_days" className="input w-24" min={1} max={30} defaultValue={5} inputMode="numeric" />
          </label>
        </div>
      )}
    </>
  );
}
