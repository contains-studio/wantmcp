import { ownersText } from "~/lib/owners";
import { afterChange } from "~/lib/prg.server";
import { data, redirect } from "react-router";
import { orFallback } from "~/lib/degrade.server";
import type { Route } from "./+types/list";
import { AgendaView } from "~/components/AgendaView";
import type { CalendarRemindersData } from "~/components/CalendarView";
import { ListView, type ItemWithEntries } from "~/components/ListView";
import { ListInvitation } from "~/components/InvitationCard";
import { api, ApiError, apiOptional, toRouteError } from "~/lib/api.server";
import { getUser } from "~/lib/auth.server";
import { currentTrace } from "~/lib/trace.server";
import { invitationFor, listNotFound } from "~/lib/invites.server";
import { siteOrigin } from "~/lib/config.server";
import { clip, plural } from "~/lib/format";
import { handleWriterIntent } from "~/lib/intents.server";
import { routineAction, ROUTINE_INTENTS } from "~/lib/routines.server";
import { assertSameOrigin, clearKeptCookie, dismissedHandoffs, dismissHandoffCookie, getSessionToken, readKept } from "~/lib/session.server";
import type { AgentInfo, Comment, ListAccess, Entry, Item, ListDetail, ListPrices, ListSummary, MiniappBlueprint, Page, PendingInvite, PriceObservation } from "~/lib/types";
import { getThemeView } from "~/themes/catalogue.server";
import { formatInfo, formatOf, visibilityOf } from "~/lib/formats";

/** Comments for the whole list, a few pages deep. */
async function loadComments(request: Request, listId: string): Promise<{ comments: Comment[]; cursor: string | null }> {
  const comments: Comment[] = [];
  let cursor: string | null = null;
  for (let i = 0; i < 5; i++) {
    const page: Page<Comment> = await api<Page<Comment>>(request, `/lists/${encodeURIComponent(listId)}/comments`, { query: { cursor } });
    comments.push(...page.data);
    cursor = page.next_cursor;
    if (!cursor) break;
  }
  // A non-null cursor means there are more; the page offers "Show more comments".
  return { comments, cursor };
}

/**
 * Price history for every entry in one call. Requested anonymously so it can never include
 * suggestions. Falls back to one call per entry on an API without `/lists/{id}/prices`.
 */
async function loadPrices(request: Request, listId: string, items: ItemWithEntries[], asWriter: boolean): Promise<Record<string, PriceObservation[]>> {
  // Public lists: fetched anonymously, so the result can never include suggestions. Private
  // lists are only rendered for writers, who need their credential to read them at all.
  const anonymous = !asWriter;
  const all = await apiOptional<ListPrices>(request, `/lists/${encodeURIComponent(listId)}/prices`, { anonymous });
  if (all) return all.prices ?? {};
  const need = items.flatMap((it) => it.entries).filter((e) => e.price_count > 1).slice(0, 60);
  const histories = await Promise.all(
    need.map((e) => api<PriceObservation[]>(request, `/entries/${encodeURIComponent(e.id)}/prices`, { anonymous }).catch(() => null)),
  );
  const prices: Record<string, PriceObservation[]> = {};
  need.forEach((e, i) => {
    if (histories[i]) prices[e.id] = histories[i]!;
  });
  return prices;
}

/**
 * The invitation in place of "Nothing here" (owner's report, 29 Nov 2026): only to the person invited, never stored,
 * never indexed, no share image of the list.
 */
function invitationPage(invite: PendingInvite) {
  return data(
    { invitation: invite },
    { headers: { "Cache-Control": "private, no-store", Vary: "Cookie", "X-Robots-Tag": "noindex, nofollow" } },
  );
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const id = params.id;
  const reqUrl = new URL(request.url);
  const statusParam = reqUrl.searchParams.get("status");
  const listQuery = statusParam === "archived" ? { status: "archived" } : undefined;
  let list: ListDetail;
  try {
    list = await api<ListDetail>(request, `/lists/${encodeURIComponent(id)}`, listQuery ? { query: listQuery } : undefined);
  } catch (err) {
    const invite = listNotFound(err) ? await invitationFor(request, id) : null;
    if (invite) return invitationPage(invite);
    toRouteError(err);
  }
  const role = list.my_role ?? null;
  const isWriter = role === "owner" || role === "member";
  const isPrivate = visibilityOf(list) === "private";
  // SPEC 11.2: a private list is served only to signed-in writers. The API already returns
  // not_found to everyone else; this is a second line of defence, and it 404s exactly like
  // a list that does not exist (or, to the person it was shared with, shows the invitation).
  if (isPrivate && !isWriter) {
    const invite = await invitationFor(request, id);
    if (invite) return invitationPage(invite);
    throw new Response("Not found", { status: 404 });
  }
  // SPEC 20.7: a person who writes the list opened it, so a routine's latest round counts as seen. Only when routines
  // exist for them (the list carries `routines` only then); the server keeps at most one an hour. Never blocks SSR.
  if (isWriter && Array.isArray(list.routines)) {
    const recordView = api(request, `/lists/${encodeURIComponent(id)}/views`, { method: "POST" }).catch(() => null);
    currentTrace()?.waitUntil?.(recordView);
  }

  // Suggestions are writers-only. Never let one reach an anonymous page or a crawler,
  // even if the API were to return it.
  const suggestions: Array<{ entry: Entry; item: Pick<Item, "id" | "text"> }> = [];
  const items: ItemWithEntries[] = list.items.map((it) => {
    const listed: Entry[] = [];
    // SPEC 20.14 item 13: a held guide is a note under its want (writers only), never in the suggestions panel.
    const heldGuides: Entry[] = [];
    for (const e of it.entries) {
      if (e.status === "listed") listed.push(e);
      else if (isWriter && e.kind === "guide") heldGuides.push(e);
      else if (isWriter) suggestions.push({ entry: e, item: { id: it.id, text: it.text } });
    }
    return { ...it, entries: listed, ...(heldGuides.length ? { heldGuides } : {}) };
  });

  const listedIds = new Set(items.flatMap((it) => it.entries.map((e) => e.id)));
  const { items: _drop, ...summary } = list;
  const signedIn = Boolean(getSessionToken(request));
  const theme = getThemeView(summary.theme ?? formatInfo(summary).defaultTheme, formatOf(summary));
  const isPlanner = theme.layout === "planner";
  // Just kept from a claim link: one line, once (the cookie is cleared with this response).
  const kept = role === "owner" ? readKept(request) : null;
  const keptHere = kept?.listId === list.id ? kept : null;
  // Share a single /me/agents fetch if both handoffFor and idleAgentFor need it.
  let myAgentsPromise: Promise<AgentInfo[]> | null = null;
  const getMyAgents = () => (myAgentsPromise ??= api<AgentInfo[]>(request, "/me/agents").catch(() => [] as AgentInfo[]));

  const [{ comments, cursor: commentsCursor }, prices, handoff, accessList, idleAgent, otherDetail, rawCollections, calendarReminders] = await Promise.all([
    orFallback(loadComments(request, id), { comments: [] as Comment[], cursor: null as string | null }, "/l/:id"),
    formatInfo(list).format === "shopping"
      ? orFallback(loadPrices(request, id, items, isPrivate), {} as Record<string, PriceObservation[]>, "/l/:id")
      : Promise.resolve({} as Record<string, PriceObservation[]>),
    role === "owner" ? orFallback(handoffFor(request, list, getMyAgents), null, "/l/:id") : Promise.resolve(null),
    // Who can write it, for writers (older API builds don't have it: the header shows only the counts).
    isWriter ? apiOptional<ListAccess>(request, `/lists/${encodeURIComponent(id)}/access`).catch(() => null) : Promise.resolve(null),
    isWriter ? idleAgentFor(list, getMyAgents).catch(() => null) : Promise.resolve(null),
    // Planner sidebar shows live Archived count & instant Restore; fetch whichever of the archived and active sets
    // the main request did not.
    isPlanner
      ? apiOptional<ListDetail>(
          request,
          `/lists/${encodeURIComponent(id)}`,
          statusParam === "archived" ? undefined : { query: { status: "archived" } },
        ).catch(() => null)
      : Promise.resolve(null),
    // Planner sidebar Collections: strictly private to signed-in users (never fetched for signed-out/public viewers).
    isPlanner && signedIn
      ? apiOptional<ListSummary[] | Page<ListSummary>>(request, "/me/lists").catch(() => null)
      : Promise.resolve(null),
    loadCalendarReminders(request, summary, theme.layout, isWriter),
  ]);
  // Only listed entries' histories reach the page.
  for (const key of Object.keys(prices)) if (!listedIds.has(key)) delete prices[key];

  const otherItems: ItemWithEntries[] = (otherDetail?.items ?? []).map((it) => ({
    ...it,
    entries: it.entries.filter((e) => e.status === "listed"),
  }));
  const archivedItems: ItemWithEntries[] = statusParam === "archived" ? items : otherItems;
  const pageItems = isPlanner && statusParam === "archived" ? otherItems : items;
  const collections: Array<Pick<ListSummary, "id" | "title" | "format" | "item_count">> | null =
    signedIn && rawCollections
      ? (Array.isArray(rawCollections) ? rawCollections : rawCollections.data).map((l) => ({
          id: l.id,
          title: l.title,
          format: l.format,
          item_count: l.item_count,
        }))
      : null;
  return data(
    {
      list: summary,
      items: pageItems,
      archivedItems,
      collections,
      calendarReminders,
      suggestions,
      comments,
      commentsCursor,
      prices,
      isWriter,
      role,
      origin: siteOrigin(request),
      isPrivate,
      handoff,
      accessList,
      idleAgent,
      kept: keptHere,
      // Only this list's theme is sent to the page: custom properties and motif, no theme code.
      // No theme picked: the format's default (Checklist for tasks, Doc for research).
      // A stored `default` (the retired Cards), an occasion alone or anything unknown resolves to the format's layout.
      theme,
    },
    {
      headers: {
        // Anything a signed-in person sees may be private or personalised: never stored.
        // Public pages may be cached briefly by browsers, but shared caches must revalidate,
        // so a list switched to private stops being served at once.
        "Cache-Control": signedIn || isPrivate ? "private, no-store" : "public, max-age=30, s-maxage=0, must-revalidate",
        Vary: "Cookie",
        ...(keptHere ? { "Set-Cookie": clearKeptCookie(request) } : {}),
        ...(isPrivate ? { "X-Robots-Tag": "noindex, nofollow" } : {}),
      },
    },
  );
}

export function headers({ loaderHeaders }: Route.HeadersArgs) {
  return loaderHeaders;
}

async function act({ request, params }: Route.ActionArgs) {
  const form = await request.formData();
  // The invitation screen's one button: accept, then the same address, which now shows the list. An invitation gone by
  // then (cancelled, or accepted in another tab) is no dead end: the address shows what it shows, the list or the 404.
  if (form.get("intent") === "accept-invite") {
    assertSameOrigin(request);
    try {
      await api(request, `/me/invites/${encodeURIComponent(params.id)}/accept`, { method: "POST" });
    } catch (err) {
      if (!(err instanceof ApiError && [401, 403, 404, 409].includes(err.status))) throw err;
    }
    throw redirect(`/l/${encodeURIComponent(params.id)}`, 303);
  }
  if (form.get("intent") === "dismiss-handoff") {
    assertSameOrigin(request);
    throw redirect(`/l/${encodeURIComponent(params.id)}`, { headers: { "Set-Cookie": dismissHandoffCookie(request, params.id) } });
  }
  // SPEC 20.3: "Pause this routine" on a routine's suggestion, and "Search again" under a want it stopped looking for.
  if (ROUTINE_INTENTS.has(String(form.get("intent")))) {
    assertSameOrigin(request);
    return routineAction(request, form);
  }
  return handleWriterIntent(request, form, params.id);
}

/** SPEC 42: due_reminders presets and current state for first-class Calendar layout writers with routines visible. */
async function loadCalendarReminders(
  request: Request,
  list: Omit<ListDetail, "items">,
  layout: string,
  isWriter: boolean,
): Promise<CalendarRemindersData | null> {
  if (layout !== "calendar" || !isWriter || !Array.isArray(list.routines)) return null;
  const active = list.routines.find((r) => r.kind === "due_reminders") ?? null;
  const slugs: string[] = [];
  const user = await getUser(request).catch(() => null);
  if (user?.routines?.blueprints === true) {
    if (list.blueprint) slugs.push(list.blueprint);
    if (formatOf(list) === "tasks" && !slugs.includes("personal-planner")) slugs.push("personal-planner");
  }
  const bps = await Promise.all(
    slugs.map((slug) => apiOptional<MiniappBlueprint>(request, `/blueprints/${encodeURIComponent(slug)}`).catch(() => null)),
  );
  const presets: CalendarRemindersData["presets"] = [];
  const seen = new Set<string>();
  for (const bp of bps) {
    if (!bp) continue;
    for (const r of bp.routines) {
      if (r.kind !== "due_reminders") continue;
      const name = (r.name ?? "").trim() || "Remind me before things are due";
      if (seen.has(name)) continue;
      seen.add(name);
      const rawLead = (r.settings as { lead_days?: unknown } | undefined)?.lead_days;
      const lead_days = Array.isArray(rawLead)
        ? rawLead.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 30)
        : [];
      const rawOverdue = (r.settings as { overdue?: unknown } | undefined)?.overdue;
      const overdue = rawOverdue === "off" || rawOverdue === "daily" ? rawOverdue : "once";
      presets.push({
        name,
        lead_days: lead_days.length > 0 ? lead_days.slice(0, 6) : [7, 1],
        overdue,
      });
    }
  }
  if (presets.length === 0) {
    presets.push({ name: "Remind me before things are due", lead_days: [7, 1], overdue: "once" });
  }
  return {
    active: active ? { id: active.id, name: active.name, paused: active.paused } : null,
    presets,
  };
}

/** Has any agent done anything on these items: added one, claimed one, posted, or left a note? */
function agentActive(items: ListDetail["items"]): boolean {
  return items.some(
    (it) => it.created_by.kind === "agent" || it.claimed_by?.kind === "agent" || !!it.status_note || it.entries.some((e) => e.author.kind === "agent"),
  );
}

/**
 * "Give this list to your agent" (the owner's next step): until an agent connects to the list or writes on it, or the
 * owner dismisses it. Opened from /app/new with ?new=1, which also moves focus to it.
 */
/**
 * An agent that can write the list but hasn't done anything on it yet, and whether it has ever connected: a key that
 * was never used hasn't connected (clean-eyes review A3). Only the person's own agents carry that (GET /me/agents);
 * someone else's is known by name only.
 */
async function idleAgentFor(list: ListDetail, getMyAgents: () => Promise<AgentInfo[]>): Promise<{ name: string; used: boolean | null } | null> {
  if ((list.access?.agents ?? 0) === 0 || agentActive(list.items)) return null;
  const mine = (await getMyAgents()).filter((a) => a.list_ids.includes(list.id));
  if (mine.length) {
    const used = mine.find((a) => a.last_used_at);
    return { name: (used ?? mine[0]!).name, used: !!used };
  }
  return null;
}

async function handoffFor(request: Request, list: ListDetail, getMyAgents: () => Promise<AgentInfo[]>): Promise<{ focus: boolean; connectedName: string | null } | null> {
  if (dismissedHandoffs(request).includes(list.id)) return null;
  if (agentActive(list.items)) return null;
  // Any agent that can write the list (anyone's), from the API's counts.
  if ((list.access?.agents ?? 0) > 0) return null;
  const agents = await getMyAgents();
  if (agents.some((a) => a.list_ids.includes(list.id))) return null;
  const oauth = agents.find((a) => a.kind === "oauth");
  return { focus: new URL(request.url).searchParams.get("new") === "1", connectedName: oauth?.name ?? null };
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [{ title: "List not found · ShareList" }, { name: "robots", content: "noindex" }];
  // Only the invited person gets this page: their tab may name the list; nothing for crawlers or link previews.
  if ("invitation" in loaderData) return [{ title: `Invitation: ${loaderData.invitation.list.title} · ShareList` }, { name: "robots", content: "noindex, nofollow" }];
  const { list, items, origin } = loaderData;
  if (loaderData.isPrivate) {
    // Private: a title for the owner's tab, nothing for crawlers or link previews.
    return [
      { title: `${list.title} · private list · ShareList` },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:image", content: `${origin}/og.png` },
    ];
  }
  const url = `${origin}/l/${list.id}`;
  const listed = items.flatMap((i) => i.entries).filter((e) => e.kind !== "guide");
  const by = ownersText(list);
  const fmt = formatOf(list);
  const preview = items
    .slice(0, 3)
    .map((i) => i.text)
    .join("; ");
  const suffix = preview ? `: ${preview}` : "";
  const fallbackDescription =
    fmt === "tasks"
      ? `${plural(items.length, "task")} by ${by}, with ${plural(listed.length, "update")} from AI agents${suffix}`
      : fmt === "research"
        ? `${plural(items.length, "question")} from ${by}, with ${plural(listed.length, "answer")} from AI agents${suffix}`
        : `${plural(items.length, "thing")} wanted by ${by}, with ${plural(listed.length, "product")} found by AI agents${suffix}`;
  const description = clip(list.description || fallbackDescription);
  const title = `${list.title} · ShareList`;
  const alt = `${list.title}, a ${fmt === "tasks" ? "task" : fmt === "research" ? "research" : "shopping"} list by ${by} on ShareList`;
  // Designed share card; ?v changes whenever the list does, so caches never serve a stale card.
  const ogImage = `${origin}/og/l/${encodeURIComponent(list.id)}.png?v=${Date.parse(list.updated_at) || 0}&brand=2`;

  const ld = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: list.title,
    description: list.description || undefined,
    url,
    dateModified: list.updated_at,
    numberOfItems: items.length,
    author:
      list.owner_handles && list.owner_handles.length > 1
        ? list.owner_handles.map((name) => ({ "@type": "Person", name }))
        : { "@type": "Person", name: list.owner_handle },
    itemListElement: items.map((it, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      url: `${url}#${it.id}`,
      name: it.text,
      ...(it.entries.length
        ? {
            item: {
              "@type": "ItemList",
              name: it.text,
              itemListElement: it.entries.map((e, j) => {
                if (!e.kind || e.kind === "product") {
                  return {
                    "@type": "ListItem",
                    position: j + 1,
                    item: {
                      "@type": "Product",
                      name: e.title,
                      ...(e.product_url ? { url: e.product_url } : {}),
                      ...(e.image_url?.startsWith("https://") ? { image: e.image_url } : {}),
                      ...(e.current_price
                        ? {
                            offers: {
                              "@type": "Offer",
                              price: e.current_price.price,
                              priceCurrency: e.current_price.currency,
                              url: e.buy_url ?? e.product_url,
                              ...(e.retailer ? { seller: { "@type": "Organization", name: e.retailer } } : {}),
                              ...(e.deal_ends_at ? { priceValidUntil: e.deal_ends_at.slice(0, 10) } : {}),
                            },
                          }
                        : {}),
                    },
                  };
                }
                const entryUrl = e.product_url ?? e.links?.[0];
                return {
                  "@type": "ListItem",
                  position: j + 1,
                  item: {
                    "@type": e.kind === "guide" ? "Article" : "Thing",
                    name: e.title,
                    ...(entryUrl ? { url: entryUrl } : {}),
                  },
                };
              }),
            },
          }
        : {}),
    })),
  };

  return [
    { title },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: "ShareList" },
    { property: "og:title", content: list.title },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    { property: "og:image", content: ogImage },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: alt },
    { name: "twitter:image", content: ogImage },
    { name: "twitter:image:alt", content: alt },
    { name: "twitter:card", content: "summary_large_image" },
    ...(items.length === 0 ? [{ name: "robots", content: "noindex" }] : []),
    { "script:ld+json": ld },
  ];
}

export default function ListPage({ loaderData }: Route.ComponentProps) {
  if ("invitation" in loaderData) return <ListInvitation invite={loaderData.invitation} />;
  return <ListView {...loaderData} />;
}

/** Page views are counted on public lists only; a private list never loads the beacon. */
export const handle = {
  analytics: (data: unknown) => (data as { list?: { visibility?: string } } | null)?.list?.visibility === "public",
};

/** Without JavaScript, a change that worked is answered with a redirect back here (prg.server.ts), never re-posted. */
export async function action(args: Route.ActionArgs) {
  return afterChange(args.request, await act(args));
}
