import { StickerHeading } from "~/components/Sticker";
/**
 * /app/traffic (SPEC 23): visits, what people use ShareList for, and how often, for the accounts the server allows
 * (everyone else gets the normal not-found page). Calm, phone-first, zero PII, works without JavaScript, and falls
 * back cleanly when the API omits `usage` (prior to server deploy).
 */
import type { ReactNode } from "react";
import { data, Link } from "react-router";
import type { Route } from "./+types/app-traffic";
import { api, toRouteError } from "~/lib/api.server";
import { requireUser } from "~/lib/auth.server";
import type { TrafficReport, TrafficUsage } from "~/lib/types";

export function meta() {
  return [{ title: "Traffic · ShareList" }, { name: "robots", content: "noindex" }];
}

const RANGES = [7, 30] as const;

export async function loader({ request }: Route.LoaderArgs) {
  await requireUser(request);
  const asked = Number(new URL(request.url).searchParams.get("days"));
  const days = RANGES.includes(asked as (typeof RANGES)[number]) ? asked : 30;
  let report: TrafficReport;
  try {
    report = await api<TrafficReport>(request, "/me/traffic", { query: { days } });
  } catch (err) {
    toRouteError(err); // 404 for anyone the server doesn't allow: the normal not-found page
  }
  return data({ report, days }, { headers: { "Cache-Control": "private, no-store" } });
}

const nf = new Intl.NumberFormat("en-US");
/** "Nov 24", in UTC (the server's days are UTC dates). */
const dayLabel = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const shortDay = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const longDay = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" });

const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

const FORMAT_LABELS: Record<"shopping" | "tasks" | "research", string> = {
  shopping: "Shopping",
  tasks: "Tasks",
  research: "Research",
};

const LAYOUT_LABELS: Record<string, string> = {
  sheet: "Sheet",
  checklist: "Checklist",
  today: "Checklist",
  doc: "Doc",
  board: "Board",
  sections: "Sections",
  heat: "Heat",
  tracker: "Tracker",
  gallery: "Gallery",
  default: "Default",
};

function formatLayout(name: string): string {
  const key = name.trim().toLowerCase();
  if (LAYOUT_LABELS[key]) return LAYOUT_LABELS[key];
  return key ? key.charAt(0).toUpperCase() + key.slice(1).replace(/[-_]+/g, " ") : "Other";
}

export default function Traffic({ loaderData }: Route.ComponentProps) {
  const { report: r, days } = loaderData;
  const usage = r.usage;
  const hasDailyUsage = Boolean(usage) || r.per_day.some((d) => d.active_people !== undefined || d.actions !== undefined);

  const actionsTotal = usage?.actions.total ?? 0;
  const peoplePct = pct(usage?.actions.by_actor.people ?? 0, actionsTotal);
  const agentsPct = pct(usage?.actions.by_actor.agents ?? 0, actionsTotal);

  return (
    <div className="bg-sunk">
      <div className="mx-auto grid w-full max-w-[47.5rem] gap-6 px-4 pt-8 pb-16 sm:pt-10">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <StickerHeading sticker="traffic" className="text-[2rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[2.4rem]">Traffic</StickerHeading>
            <p className="mt-1 text-[0.92rem] text-ink-2">Visits, what people use ShareList for, and how often.</p>
          </div>
          <nav aria-label="Period" className="view-switch w-fit">
            {RANGES.map((d) => (
              <Link key={d} to={`?days=${d}`} replace preventScrollReset aria-current={d === days ? "page" : undefined} className={`view-tab ${d === days ? "is-on" : ""}`}>
                {d} days
              </Link>
            ))}
          </nav>
        </header>

        {/* Top KPI strip */}
        <section aria-label="Totals" className={`grid grid-cols-2 gap-3 ${usage ? "sm:grid-cols-4" : ""}`}>
          {usage && (
            <>
              <Stat
                label="Active people"
                value={usage.people.active_in_period}
                sub={`${nf.format(usage.people.dau)} today · ${nf.format(usage.people.wau)} 7d · ${nf.format(usage.people.mau)} 30d`}
              />
              <Stat
                label="Actions"
                value={actionsTotal}
                sub={actionsTotal > 0 ? `${peoplePct}% people · ${agentsPct}% agents` : "No actions yet"}
              />
            </>
          )}
          <Stat label="Visits" value={r.totals.visits} sub={`${nf.format(r.totals.signed_out)} signed out`} />
          <Stat label="Sign-ups" value={r.totals.sign_ups} sub={r.totals.visits ? `${((r.totals.sign_ups / r.totals.visits) * 100).toFixed(1)}% of visits` : "No visits yet"} />
        </section>

        {/* Daily Trends */}
        <PerDay perDay={r.per_day} showUsageCols={hasDailyUsage} />
        {usage && <ActivePeoplePerDay perDay={r.per_day} people={usage.people} />}

        {/* How Often People Use It */}
        {usage && (
          <div className="grid gap-4 sm:grid-cols-2">
            <ReturnFrequency people={usage.people} />
            <TheLoop funnel={usage.funnel} days={days} />
          </div>
        )}

        {/* What People Use It For */}
        {usage && (
          <div className="grid gap-4 sm:grid-cols-2">
            <ListKinds lists={usage.lists} />
            <LayoutsChosen lists={usage.lists} />
            <WhatsHappening actions={usage.actions} />
            <ConnectedAgents agents={usage.agents} />
            <TopMcpTools agents={usage.agents} />
          </div>
        )}

        {/* Where Visitors Come From */}
        <div className="grid gap-4 sm:grid-cols-2">
          <Ranked title="Sources" note="The site a visit came from; direct when there was none." rows={r.sources.map((s) => ({ name: s.name, n: s.visits }))} />
          <Ranked title="Tags" note="From links with ?ref=." rows={r.tags.map((s) => ({ name: s.name, n: s.visits }))} empty="No tagged links used yet." />
          <Ranked title="Pages" rows={r.paths.map((s) => ({ name: s.name, n: s.visits }))} mono />
          <Ranked title="Sign-ups by source" rows={r.sign_ups_by_source.map((s) => ({ name: s.name, n: s.sign_ups }))} empty="No sign-ups in this period." />
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: number; sub: string }) {
  return (
    <div className="card grid gap-1 p-4 sm:p-5">
      <p className="text-[0.85rem] font-medium text-ink-2">{label}</p>
      <p className="text-[2rem] leading-none font-semibold tabular-nums tracking-[-0.02em]">{nf.format(value)}</p>
      <p className="text-[0.82rem] text-ink-3">{sub}</p>
    </div>
  );
}

function SummaryArrow({ children }: { children: ReactNode }) {
  return (
    <summary className="textlink-btn inline-flex min-h-11 items-center gap-1.5 text-[0.85rem] no-underline sm:min-h-0">
      <span className="underline decoration-line-strong underline-offset-[3px]">{children}</span>
      <span aria-hidden="true" className="inline-block w-[0.6em] text-center transition motion-reduce:transition-none group-open:rotate-90">
        ›
      </span>
    </summary>
  );
}

function axisLabels(length: number) {
  return new Set([0, Math.floor((length - 1) / 3), Math.floor(((length - 1) * 2) / 3), length - 1]);
}

/**
 * Visits per day: one series in the accent, thin bars with rounded tops on a recessive baseline. Each bar names its
 * day and count on hover or tap (title); the table under it carries the same numbers for screen readers.
 */
function PerDay({ perDay, showUsageCols }: { perDay: TrafficReport["per_day"]; showUsageCols: boolean }) {
  const max = Math.max(1, ...perDay.map((d) => d.visits));
  const peak = perDay.reduce((a, d) => (d.visits > a.visits ? d : a), perDay[0] ?? { date: "", visits: 0 });
  const labelled = axisLabels(perDay.length);
  return (
    <section aria-labelledby="per-day-h" className="card grid gap-3 p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="per-day-h" className="text-[1rem] font-semibold">
          Visits per day
        </h2>
        {peak.visits > 0 && (
          <p className="text-[0.82rem] text-ink-3">
            Busiest day: {shortDay(peak.date)} ({nf.format(peak.visits)} visits)
          </p>
        )}
      </div>
      <div className="traffic-bars" aria-hidden="true">
        {perDay.map((d) => (
          <div key={d.date} className="traffic-bar-slot" title={`${longDay(d.date)}: ${nf.format(d.visits)} visits${d.sign_ups ? `, ${d.sign_ups} sign-up${d.sign_ups === 1 ? "" : "s"}` : ""}`}>
            <div className="traffic-bar" style={{ height: `${Math.max(d.visits ? 3 : 0, (d.visits / max) * 100)}%` }} />
          </div>
        ))}
      </div>
      <div className="traffic-axis" aria-hidden="true">
        {perDay.map((d, i) => (
          <span key={d.date}>{labelled.has(i) ? dayLabel(d.date) : ""}</span>
        ))}
      </div>
      <details className="group">
        <SummaryArrow>Show as a table</SummaryArrow>
        <table className="mt-2 w-full text-[0.78rem] tabular-nums sm:text-[0.85rem]">
          <caption className="sr-only">Visits per day</caption>
          <thead>
            <tr className="text-left text-ink-3">
              <th className="py-1 pr-2 font-medium">Day</th>
              <th className="py-1 pl-1 text-right font-medium">Visits</th>
              <th className="py-1 pl-1 text-right font-medium">Signed in</th>
              <th className="py-1 pl-1 text-right font-medium">Sign-ups</th>
              {showUsageCols && <th className="py-1 pl-1 text-right font-medium">Active</th>}
              {showUsageCols && <th className="py-1 pl-1 text-right font-medium">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {[...perDay].reverse().map((d) => (
              <tr key={d.date} className="border-t border-line">
                <td className="py-1 pr-2 whitespace-nowrap">
                  <span className="sm:hidden">{dayLabel(d.date)}</span>
                  <span className="hidden sm:inline">{longDay(d.date)}</span>
                </td>
                <td className="py-1 pl-1 text-right">{nf.format(d.visits)}</td>
                <td className="py-1 pl-1 text-right">{nf.format(d.signed_in)}</td>
                <td className="py-1 pl-1 text-right">{nf.format(d.sign_ups)}</td>
                {showUsageCols && <td className="py-1 pl-1 text-right">{nf.format(d.active_people ?? 0)}</td>}
                {showUsageCols && <td className="py-1 pl-1 text-right">{nf.format(d.actions ?? 0)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}

/** Active people per day: distinct `.usage-bar-slot` series with human/agent/returning summary and table disclosure. */
function ActivePeoplePerDay({ perDay, people }: { perDay: TrafficReport["per_day"]; people: TrafficUsage["people"] }) {
  const max = Math.max(1, ...perDay.map((d) => d.active_people ?? 0));
  const peak = perDay.reduce((a, d) => ((d.active_people ?? 0) > (a.active_people ?? 0) ? d : a), perDay[0] ?? { date: "", active_people: 0 });
  const peakCount = peak.active_people ?? 0;
  const labelled = axisLabels(perDay.length);
  return (
    <section aria-labelledby="usage-day-h" className="card grid gap-3 p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="usage-day-h" className="text-[1rem] font-semibold">
          Active people per day
        </h2>
        {peakCount > 0 && (
          <p className="text-[0.82rem] text-ink-3">
            Busiest day: {shortDay(peak.date)} ({nf.format(peakCount)} {peakCount === 1 ? "person" : "people"})
          </p>
        )}
      </div>
      <p className="text-[0.82rem] text-ink-3">
        {nf.format(people.human_active_in_period)} human-active · {nf.format(people.agent_active_in_period)} agent-backed · {nf.format(people.returning_people)} returning
      </p>
      <div className="usage-bars" aria-hidden="true">
        {perDay.map((d) => {
          const ap = d.active_people ?? 0;
          const aa = d.active_agents ?? 0;
          const act = d.actions ?? 0;
          return (
            <div
              key={d.date}
              className="usage-bar-slot"
              title={`${longDay(d.date)}: ${nf.format(ap)} active ${ap === 1 ? "person" : "people"}, ${nf.format(aa)} active ${aa === 1 ? "agent" : "agents"}, ${nf.format(act)} ${act === 1 ? "action" : "actions"}`}
            >
              <div className="usage-bar" style={{ height: `${Math.max(ap ? 3 : 0, (ap / max) * 100)}%` }} />
            </div>
          );
        })}
      </div>
      <div className="traffic-axis" aria-hidden="true">
        {perDay.map((d, i) => (
          <span key={d.date}>{labelled.has(i) ? dayLabel(d.date) : ""}</span>
        ))}
      </div>
      <details className="group">
        <SummaryArrow>Show as a table</SummaryArrow>
        <table className="mt-2 w-full text-[0.82rem] tabular-nums sm:text-[0.85rem]">
          <caption className="sr-only">Active people per day</caption>
          <thead>
            <tr className="text-left text-ink-3">
              <th className="py-1 pr-2 font-medium">Day</th>
              <th className="py-1 pl-2 text-right font-medium">People</th>
              <th className="py-1 pl-2 text-right font-medium">Agents</th>
              <th className="py-1 pl-2 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {[...perDay].reverse().map((d) => (
              <tr key={d.date} className="border-t border-line">
                <td className="py-1 pr-2 whitespace-nowrap">
                  <span className="sm:hidden">{dayLabel(d.date)}</span>
                  <span className="hidden sm:inline">{longDay(d.date)}</span>
                </td>
                <td className="py-1 pl-2 text-right">{nf.format(d.active_people ?? 0)}</td>
                <td className="py-1 pl-2 text-right">{nf.format(d.active_agents ?? 0)}</td>
                <td className="py-1 pl-2 text-right">{nf.format(d.actions ?? 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}

function ReturnFrequency({ people }: { people: TrafficUsage["people"] }) {
  const total = people.active_in_period;
  const rows = [
    { name: "1 day", n: people.frequency.days_1 },
    { name: "2–3 days", n: people.frequency.days_2_3 },
    { name: "4–7 days", n: people.frequency.days_4_7 },
    { name: "8+ days", n: people.frequency.days_8_plus },
  ];
  const top = Math.max(1, ...rows.map((r) => r.n));
  return (
    <section aria-label="Return frequency" className="card grid content-start gap-3 p-4 sm:p-5">
      <div>
        <h2 className="text-[1rem] font-semibold">Return frequency</h2>
        <p className="text-[0.8rem] text-ink-3">
          Avg {people.avg_active_days.toFixed(1)} active days · {nf.format(people.returning_people)} returning
        </p>
      </div>
      {total === 0 ? (
        <p className="text-[0.9rem] text-ink-3">No active people in this period.</p>
      ) : (
        <ol className="grid gap-2">
          {rows.map((r) => (
            <li key={r.name} className="grid gap-1">
              <div className="flex items-baseline justify-between gap-3 text-[0.9rem]">
                <span>{r.name}</span>
                <span className="flex-none font-medium tabular-nums">
                  {nf.format(r.n)} <span className="font-normal text-ink-3">({pct(r.n, total)}%)</span>
                </span>
              </div>
              <div className="traffic-rank traffic-rank-usage" aria-hidden="true">
                <div style={{ width: `${(r.n / top) * 100}%` }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function TheLoop({ funnel, days }: { funnel: TrafficUsage["funnel"]; days: number }) {
  const base = Math.max(1, funnel.signed_up);
  const steps = [
    { name: "Signed up", n: funnel.signed_up },
    { name: "Made a list", n: funnel.made_list },
    { name: "Added an item", n: funnel.added_item },
    { name: "Connected an agent", n: funnel.connected_agent },
    { name: "Agent posted work", n: funnel.agent_worked },
    { name: "Person decided", n: funnel.person_decided },
  ];
  return (
    <section aria-label="The loop" className="card grid content-start gap-3 p-4 sm:p-5">
      <div>
        <h2 className="text-[1rem] font-semibold">The loop</h2>
        <p className="text-[0.8rem] text-ink-3">{funnel.scope === "period" ? `In these ${days} days` : "All live accounts"}</p>
      </div>
      {funnel.signed_up === 0 ? (
        <p className="text-[0.9rem] text-ink-3">No accounts in this window.</p>
      ) : (
        <ol className="grid gap-2">
          {steps.map((s) => (
            <li key={s.name} className="grid gap-1">
              <div className="flex items-baseline justify-between gap-3 text-[0.9rem]">
                <span>{s.name}</span>
                <span className="flex-none font-medium tabular-nums">
                  {nf.format(s.n)} <span className="font-normal text-ink-3">({pct(s.n, funnel.signed_up)}%)</span>
                </span>
              </div>
              <div className="traffic-rank traffic-rank-usage" aria-hidden="true">
                <div style={{ width: `${(s.n / base) * 100}%` }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function ListKinds({ lists }: { lists: TrafficUsage["lists"] }) {
  const top = Math.max(1, ...lists.by_format.map((f) => f.active));
  const v = lists.visibility;
  return (
    <section aria-label="List kinds" className="card grid content-start gap-3 p-4 sm:p-5">
      <div>
        <h2 className="text-[1rem] font-semibold">List kinds</h2>
        <p className="text-[0.8rem] text-ink-3">
          {nf.format(v.public_total)} public · {nf.format(v.private_total)} private ({nf.format(v.public_created)} / {nf.format(v.private_created)} new)
        </p>
      </div>
      <ol className="grid gap-2">
        {lists.by_format.map((f) => (
          <li key={f.format} className="grid gap-1">
            <div className="flex items-baseline justify-between gap-3 text-[0.9rem]">
              <span>{FORMAT_LABELS[f.format]}</span>
              <span className="flex-none text-right tabular-nums">
                <span className="font-medium">{nf.format(f.active)} active</span>
                <span className="text-[0.82rem] text-ink-3">
                  {" "}
                  · {nf.format(f.created)} new · {nf.format(f.total)} total
                </span>
              </span>
            </div>
            <div className="traffic-rank" aria-hidden="true">
              <div style={{ width: `${(f.active / top) * 100}%` }} />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function LayoutsChosen({ lists }: { lists: TrafficUsage["lists"] }) {
  const shown = lists.layouts.slice(0, 8);
  const top = Math.max(1, ...shown.map((l) => l.active));
  return (
    <section aria-label="Layouts chosen" className="card grid content-start gap-3 p-4 sm:p-5">
      <div>
        <h2 className="text-[1rem] font-semibold">Layouts chosen</h2>
        <p className="text-[0.8rem] text-ink-3">{nf.format(lists.themed_total)} lists with a preset, custom, or occasion theme</p>
      </div>
      {shown.length === 0 ? (
        <p className="text-[0.9rem] text-ink-3">No lists yet.</p>
      ) : (
        <ol className="grid gap-2">
          {shown.map((l) => (
            <li key={l.name} className="grid gap-1">
              <div className="flex items-baseline justify-between gap-3 text-[0.9rem]">
                <span>{formatLayout(l.name)}</span>
                <span className="flex-none tabular-nums">
                  <span className="font-medium">{nf.format(l.active)} active</span>
                  <span className="text-[0.82rem] text-ink-3"> · {nf.format(l.total)} total</span>
                </span>
              </div>
              <div className="traffic-rank" aria-hidden="true">
                <div style={{ width: `${(l.active / top) * 100}%` }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function WhatsHappening({ actions }: { actions: TrafficUsage["actions"] }) {
  const rows = [
    { name: "Items added", n: actions.items_added },
    { name: "Products found", n: actions.products_posted },
    { name: "Task updates", n: actions.updates_posted },
    { name: "Research answers", n: actions.answers_posted },
    { name: "Prices checked", n: actions.prices_posted },
    { name: "Completed", n: actions.items_completed },
    { name: "Questions asked", n: actions.questions_asked },
    { name: "Questions answered", n: actions.questions_answered },
    { name: "Comments", n: actions.comments_posted },
    { name: "Reactions", n: actions.reactions_set },
    { name: "Routines run", n: actions.routines_run },
    { name: "Invites accepted", n: actions.invites_accepted },
    { name: "Suggestions promoted", n: actions.suggestions_promoted },
    { name: "Unclaimed started", n: actions.unclaimed_started },
    { name: "Unclaimed claimed", n: actions.unclaimed_claimed },
  ]
    .filter((r) => r.n > 0)
    .sort((a, b) => b.n - a.n);
  const top = Math.max(1, ...rows.map((r) => r.n));
  return (
    <section aria-label="What's happening" className="card grid content-start gap-3 p-4 sm:col-span-2 sm:p-5">
      <div>
        <h2 className="text-[1rem] font-semibold">What's happening</h2>
        <p className="text-[0.8rem] text-ink-3">
          People {nf.format(actions.by_actor.people)} · Agents {nf.format(actions.by_actor.agents)} · Outside {nf.format(actions.by_actor.outside)} · {nf.format(actions.skills_users)} with preferences
        </p>
      </div>
      {rows.length === 0 ? (
        <p className="text-[0.9rem] text-ink-3">No actions recorded in this period.</p>
      ) : (
        <ol className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {rows.map((r) => (
            <li key={r.name} className="grid gap-1">
              <div className="flex items-baseline justify-between gap-3 text-[0.9rem]">
                <span className="min-w-0 break-words">{r.name}</span>
                <span className="flex-none font-medium tabular-nums">{nf.format(r.n)}</span>
              </div>
              <div className="traffic-rank traffic-rank-usage" aria-hidden="true">
                <div style={{ width: `${(r.n / top) * 100}%` }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function ConnectedAgents({ agents }: { agents: TrafficUsage["agents"] }) {
  const shown = agents.clients.slice(0, 8);
  const top = Math.max(1, ...shown.map((c) => c.active));
  return (
    <section aria-label="Connected agents" className="card grid content-start gap-3 p-4 sm:p-5">
      <div>
        <h2 className="text-[1rem] font-semibold">Connected agents</h2>
        <p className="text-[0.8rem] text-ink-3">
          {nf.format(agents.active_in_period)} active of {nf.format(agents.connected_total)} connected
        </p>
      </div>
      {shown.length === 0 ? (
        <p className="text-[0.9rem] text-ink-3">No agents connected yet.</p>
      ) : (
        <ol className="grid gap-2">
          {shown.map((c) => (
            <li key={c.name} className="grid gap-1">
              <div className="flex items-baseline justify-between gap-3 text-[0.9rem]">
                <span className="min-w-0 break-words">{c.name}</span>
                <span className="flex-none text-right tabular-nums">
                  <span className="font-medium">{nf.format(c.active)} active</span>
                  <span className="text-[0.82rem] text-ink-3">
                    {" "}
                    · {nf.format(c.total)} total ({nf.format(c.oauth)} OAuth, {nf.format(c.keys)} {c.keys === 1 ? "key" : "keys"})
                  </span>
                </span>
              </div>
              <div className="traffic-rank" aria-hidden="true">
                <div style={{ width: `${(c.active / top) * 100}%` }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function TopMcpTools({ agents }: { agents: TrafficUsage["agents"] }) {
  const shown = agents.mcp_tools.slice(0, 8);
  const top = Math.max(1, ...shown.map((t) => t.calls));
  const clientsSummary =
    agents.mcp_clients.length > 0
      ? `Clients: ${agents.mcp_clients
          .slice(0, 4)
          .map((c) => `${c.name} ${nf.format(c.calls)}`)
          .join(" · ")}`
      : undefined;
  return (
    <section aria-label="Top MCP tools" className="card grid content-start gap-3 p-4 sm:p-5">
      <div>
        <h2 className="text-[1rem] font-semibold">Top MCP tools</h2>
        {clientsSummary && <p className="text-[0.8rem] text-ink-3">{clientsSummary}</p>}
      </div>
      {shown.length === 0 ? (
        <p className="text-[0.9rem] text-ink-3">MCP tool counts start recording once live.</p>
      ) : (
        <ol className="grid gap-2">
          {shown.map((t) => (
            <li key={t.name} className="grid gap-1">
              <div className="flex items-baseline justify-between gap-3 text-[0.9rem]">
                <span className="min-w-0 break-words font-mono text-[0.82rem]">{t.name}</span>
                <span className="flex-none tabular-nums">
                  <span className="font-medium">{nf.format(t.calls)}</span>
                  {t.errors > 0 && <span className="text-[0.78rem] text-ink-3"> · {nf.format(t.errors)} err</span>}
                </span>
              </div>
              <div className="traffic-rank" aria-hidden="true">
                <div style={{ width: `${(t.calls / top) * 100}%` }} />
              </div>
            </li>
          ))}
        </ol>
      )}
      {agents.mcp_hosts && (
        <section aria-label="MCP addresses" className="mt-1 border-t border-line pt-3">
          <h3 className="font-semibold">MCP addresses</h3>
          <p className="mt-1 text-[0.82rem] text-ink-3">
            Each tool call counts once. One account can use both addresses. Tracking began on 25 Dec 2026.
          </p>
          <dl className="mt-2 grid gap-2 text-[0.88rem]">
            {agents.mcp_hosts.map(({ host, calls, authenticated }) => (
              <div key={host} className="flex flex-wrap items-baseline justify-between gap-x-3">
                <dt className="font-medium">{host === "legacy" ? "mcp.wantmcp.com" : "mcp.sharelist.app"}</dt>
                <dd className="tabular-nums">
                  {nf.format(authenticated)} authenticated · {nf.format(calls)} total
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </section>
  );
}

/** A ranked list: the name, its count, and a quiet bar for its share of the top one. */
function Ranked({ title, note, rows, empty = "Nothing yet.", mono = false }: { title: string; note?: string; rows: Array<{ name: string; n: number }>; empty?: string; mono?: boolean }) {
  const top = Math.max(1, ...rows.map((r) => r.n));
  const shown = rows.slice(0, 8);
  return (
    <section aria-label={title} className="card grid content-start gap-3 p-4 sm:p-5">
      <div>
        <h2 className="text-[1rem] font-semibold">{title}</h2>
        {note && <p className="text-[0.8rem] text-ink-3">{note}</p>}
      </div>
      {shown.length === 0 ? (
        <p className="text-[0.9rem] text-ink-3">{empty}</p>
      ) : (
        <ol className="grid gap-2">
          {shown.map((r) => (
            <li key={r.name} className="grid gap-1">
              <div className="flex items-baseline justify-between gap-3 text-[0.9rem]">
                <span className={`min-w-0 break-words ${mono ? "font-mono text-[0.82rem]" : ""}`}>{r.name}</span>
                <span className="flex-none font-medium tabular-nums">{nf.format(r.n)}</span>
              </div>
              <div className="traffic-rank" aria-hidden="true">
                <div style={{ width: `${(r.n / top) * 100}%` }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
