/**
 * SPEC 20 fixtures: sign in as routines@example.com to see routines (the mock shows them only to emails with
 * "routines" in them). Two lists shared with @sam (routines-sam@example.com):
 * - "Kitchen" (shopping): a weekly search routine on your key that has run once, with two suggestions waiting;
 * - "Garden jobs" (tasks): a routine your agent Claude made yesterday because you asked (Undo on /app);
 * - "Ana's birthday" (shopping): @sam's routine, on @sam's key, stopped because @sam's Exa account is out of credit;
 * - one want on Kitchen the routine stopped looking for.
 */
import type { ActorRef, RoutineChangeKind, RoutineKind } from "../app/lib/types.ts";
import type { RoutineRow, RoutineStore } from "./routines.ts";
import { nextRun } from "./routines.ts";
import type { Store } from "./store.ts";

const HOUR = 3600_000;
const DAY = 24 * HOUR;

export function seedRoutines(s: Store, rs: RoutineStore, now = Date.now()) {
  const at = (msAgo: number) => new Date(now - msAgo).toISOString().replace(/\.\d{3}Z$/, "Z");
  const me: ActorRef = { kind: "user", handle: "bright-wren-2207" };
  const sam: ActorRef = { kind: "user", handle: "sam" };
  const claude: ActorRef = { kind: "agent", agent_id: "agt_rt_claude", name: "Claude", owner_handle: me.handle };

  s.users.push(
    { id: "usr_rt", email: "routines@example.com", handle: me.handle, updates_opt_in: false, country: "US", time_zone: "America/New_York", created_at: at(30 * DAY) },
    { id: "usr_rt_sam", email: "routines-sam@example.com", handle: "sam", updates_opt_in: false, created_at: at(30 * DAY) },
  );
  s.agents.push({ id: "agt_rt_claude", name: "Claude", kind: "oauth", key: null, list_ids: ["lst_rt_kitchen", "lst_rt_garden"], owner_id: "usr_rt", created_at: at(10 * DAY), last_used_at: at(HOUR) });
  // Two more of mine on Kitchen with no "Ask my agent to check" yet, for a daily and a monthly one.
  s.agents.push(
    { id: "agt_rt_gemini", name: "Gemini", kind: "oauth", key: null, list_ids: ["lst_rt_kitchen"], owner_id: "usr_rt", created_at: at(4 * DAY), last_used_at: at(2 * HOUR) },
    { id: "agt_rt_codex", name: "Codex", kind: "oauth", key: null, list_ids: ["lst_rt_kitchen"], owner_id: "usr_rt", created_at: at(4 * DAY), last_used_at: at(3 * HOUR) },
  );
  // An agent that runs on its own (mock rule: an account key listens for events), for "Ask my agent to check" (26.20 item 5).
  s.agents.push({ id: "agt_rt_hermes", name: "Hermes", kind: "account", key: "ak_mock_rt_hermes", list_ids: ["lst_rt_garden"], owner_id: "usr_rt", created_at: at(3 * DAY), last_used_at: at(HOUR) });
  s.lists.push(
    { id: "lst_rt_kitchen", title: "Kitchen", description: "", owner_id: "usr_rt", allow_outside_suggestions: false, format: "shopping", visibility: "private", created_at: at(20 * DAY), updated_at: at(2 * HOUR) },
    { id: "lst_rt_garden", title: "Garden jobs", description: "", owner_id: "usr_rt", allow_outside_suggestions: false, format: "tasks", visibility: "private", created_at: at(20 * DAY), updated_at: at(3 * HOUR) },
  );
  s.lists.push({ id: "lst_rt_ana", title: "Ana's birthday", description: "", owner_id: "usr_rt_sam", allow_outside_suggestions: false, format: "shopping", visibility: "private", created_at: at(5 * DAY), updated_at: at(5 * HOUR) });
  s.members.push(
    { id: "mem_ana_sam", list_id: "lst_rt_ana", user_id: "usr_rt_sam", invited_email: null, role: "owner", status: "active", token: null, created_at: at(5 * DAY) },
    { id: "mem_ana_me", list_id: "lst_rt_ana", user_id: "usr_rt", invited_email: null, role: "member", status: "active", token: null, created_at: at(5 * DAY) },
  );
  s.items.push({ id: "itm_rt_ana_book", list_id: "lst_rt_ana", text: "A field guide to birds", created_by: sam, created_at: at(4 * DAY), purchase: null });
  for (const l of ["lst_rt_kitchen", "lst_rt_garden"]) {
    s.members.push(
      { id: `mem_${l}_me`, list_id: l, user_id: "usr_rt", invited_email: null, role: "owner", status: "active", token: null, created_at: at(20 * DAY) },
      { id: `mem_${l}_sam`, list_id: l, user_id: "usr_rt_sam", invited_email: null, role: "member", status: "active", token: null, created_at: at(19 * DAY) },
    );
  }
  s.items.push(
    { id: "itm_rt_kettle", list_id: "lst_rt_kitchen", text: "A good kettle", created_by: me, created_at: at(10 * DAY), purchase: null },
    { id: "itm_rt_boots", list_id: "lst_rt_kitchen", text: "Kids' winter boots, size 13", created_by: sam, created_at: at(9 * DAY), purchase: null },
    { id: "itm_rt_knife", list_id: "lst_rt_kitchen", text: "A bread knife", created_by: me, created_at: at(8 * DAY), purchase: null },
    // Two wants with nothing found yet, so Run now has something to search (and the live line something to show).
    { id: "itm_rt_headphones", list_id: "lst_rt_kitchen", text: "Noise-cancelling headphones for the train", created_by: me, created_at: at(2 * DAY), purchase: null },
    { id: "itm_rt_pan", list_id: "lst_rt_kitchen", text: "A cast-iron pan, 10 inch", created_by: sam, created_at: at(DAY), purchase: null },
    { id: "itm_rt_hedge", list_id: "lst_rt_garden", text: "Trim the hedge before the frost", created_by: me, created_at: at(7 * DAY), purchase: null, status: "open" },
  );

  const weekly = { every: "week" as const, interval: 1, days: ["fri" as const], time: "09:00", time_zone: "America/New_York", anchor: at(14 * DAY).slice(0, 10) };
  rs.routines.push(
    {
      id: "rtn_kitchen",
      list_id: "lst_rt_kitchen",
      kind: "exa_search",
      name: "Search the web for these wants",
      name_by: "server",
      schedule: weekly,
      paused: null,
      blocked: null,
      key_user_id: "usr_rt",
      next_run_at: nextRun(weekly, new Date(now)),
      created: { by: me, at: at(14 * DAY) },
      changed: { by: me, at: at(14 * DAY) },
      run_now_day: "",
      run_now_count: 0,
      deleted_at: null,
      stopped_items: ["itm_rt_knife"],
    },
    {
      id: "rtn_garden",
      list_id: "lst_rt_garden",
      kind: "exa_search",
      name: "Look for hedge trimming help nearby",
      name_by: "agent",
      schedule: { every: "week", interval: 2, days: ["mon"], time: "08:00", time_zone: "America/New_York", anchor: at(DAY).slice(0, 10) },
      paused: null,
      blocked: null,
      key_user_id: "usr_rt",
      next_run_at: nextRun({ every: "week", interval: 2, days: ["mon"], time: "08:00", time_zone: "America/New_York", anchor: "" }, new Date(now)),
      created: { by: claude, at: at(DAY) },
      changed: { by: claude, at: at(DAY) },
      run_now_day: "",
      run_now_count: 0,
      deleted_at: null,
      stopped_items: [],
    },
  );
  rs.routines.push({
    id: "rtn_ana",
    list_id: "lst_rt_ana",
    kind: "exa_search",
    name: "Search the web for these wants",
    name_by: "server",
    schedule: { every: "day", interval: 1, time: "07:00", time_zone: "Europe/London", anchor: at(3 * DAY).slice(0, 10) },
    paused: null,
    blocked: { reason: "out_of_credit", at: at(5 * HOUR) },
    key_user_id: "usr_rt_sam",
    next_run_at: null,
    created: { by: sam, at: at(3 * DAY) },
    changed: { by: sam, at: at(3 * DAY) },
    run_now_day: "",
    run_now_count: 0,
    deleted_at: null,
    stopped_items: [],
  });
  // SPEC 26.10: a restock routine on the coffee beans, and the want it brought back, held for a writer.
  s.items.push({
    id: "itm_rt_beans",
    list_id: "lst_rt_kitchen",
    text: "Whole coffee beans, 1kg",
    created_by: me,
    created_at: at(HOUR),
    purchase: null,
    pending_review: true,
    proposed_by: { routine_id: "rtn_beans", routine_name: "Bring back “Whole coffee beans, 1kg”", name_by: "server", note: "Bought on 1 Nov at Trader Joe's for $14.99 · brought back by your routine" },
  });
  rs.routines.push({
    id: "rtn_beans",
    list_id: "lst_rt_kitchen",
    kind: "restock",
    item_id: "itm_rt_beans",
    settings: { after: { unit: "week", count: 4 } },
    start: "event",
    name: "Bring back “Whole coffee beans, 1kg”",
    name_by: "server",
    schedule: null,
    paused: null,
    blocked: null,
    key_user_id: null,
    next_run_at: null,
    created: { by: me, at: at(30 * DAY) },
    changed: { by: me, at: at(30 * DAY) },
    run_now_day: "",
    run_now_count: 0,
    deleted_at: null,
    stopped_items: [],
  });

  // SPEC 26.3: two things routines told this person, waiting under "For you".
  rs.notices.push(
    {
      id: "ntc_price",
      user_id: "usr_rt",
      routine: { id: "rtn_beans", name: "Tell me when “A cast-iron pan, 10 inch” is at my price", name_by: "server", kind: "target_price" },
      list: { id: "lst_rt_kitchen", title: "Kitchen" },
      item: { id: "itm_rt_pan", text: "A cast-iron pan, 10 inch" },
      what: "at_price",
      text: "At your price: $39.99 at Target for “A cast-iron pan, 10 inch”, seen 2 h ago by Claude, not checked on the store's page",
      link: "https://sharelist.app/l/lst_rt_kitchen#itm_rt_pan",
      due_on: null,
      created_at: at(2 * HOUR),
      seen: false,
    },
    {
      id: "ntc_countdown",
      user_id: "usr_rt",
      routine: { id: "rtn_ana_countdown", name: "Countdown to Christmas", name_by: "server", kind: "countdown" },
      list: { id: "lst_rt_ana", title: "Ana's birthday" },
      item: null,
      what: "countdown",
      text: "28 days to Christmas on “Ana's birthday”: 1 want has nothing yet",
      link: "https://sharelist.app/l/lst_rt_ana",
      due_on: null,
      created_at: at(5 * HOUR),
      seen: false,
    },
  );

  // A kind this web build doesn't know yet (26.2): its card shows its name and status, Pause and Delete only.
  rs.routines.push({
    id: "rtn_future",
    list_id: "lst_rt_garden",
    // Not a kind of today's contract: stands for one a later server adds.
    kind: "call_url" as RoutineKind,
    item_id: null,
    settings: {},
    start: "schedule",
    name: "Call my URL when something changes",
    name_by: "server",
    schedule: { every: "week", interval: 1, days: ["sun"], time: "18:00", time_zone: "America/New_York", anchor: at(2 * DAY).slice(0, 10) },
    paused: null,
    blocked: null,
    key_user_id: null,
    next_run_at: null,
    created: { by: me, at: at(2 * DAY) },
    changed: { by: me, at: at(2 * DAY) },
    run_now_day: "",
    run_now_count: 0,
    deleted_at: null,
    stopped_items: [],
  });
  rs.runs.push({
    id: "run_kitchen_1",
    routine_id: "rtn_kitchen",
    trigger: "schedule",
    run_by: null,
    state: "ok",
    attempts: 1,
    queued_at: at(6 * DAY + HOUR),
    started_at: at(6 * DAY + HOUR),
    finished_at: at(6 * DAY + HOUR - 60_000),
    wants_searched: 3,
    suggestions_posted: 2,
    searches_used: 3,
    note: null,
    wants_total: 3,
    current: null,
    counts: {},
  });
  const routineAuthor: ActorRef = { kind: "outside", name: "Search the web for these wants", routine: { id: "rtn_kitchen", kind: "exa_search", key_holder: me.handle, name_by: "server" } };
  // The real mix the owner saw (27 Nov 2026): some with a picture, most without, a long title, a guide, a product.
  const found: Array<{ id: string; item: string; title: string; url: string; image: string | null; kind?: "guide" }> = [
    { id: "ent_rt_1", item: "itm_rt_kettle", title: "Stagg EKG electric pour-over kettle", url: "https://www.amazon.com/dp/B077JBQZPX", image: "/mock-images/espresso.svg" },
    { id: "ent_rt_3", item: "itm_rt_kettle", title: "The best electric kettles, tested", url: "https://www.seriouseats.com/best-electric-kettles", image: null, kind: "guide" },
    {
      id: "ent_rt_2",
      item: "itm_rt_boots",
      title: "Kids' Waterproof Insulated Snow Boots with Faux Fur Lining, Non-Slip Rubber Sole, for Toddler, Little Kid and Big Kid",
      url: "https://www.target.com/p/kids-snow-boots/-/A-87654321",
      image: null,
    },
  ];
  for (const f of found) {
    const guide = f.kind === "guide";
    s.entries.push({
      id: f.id,
      item_id: f.item,
      list_id: "lst_rt_kitchen",
      status: "suggested",
      author: routineAuthor,
      title: f.title,
      description: guide ? "" : "From a search result, not checked on the store's page.",
      product_url: guide ? null : f.url,
      links: guide ? [f.url] : undefined,
      kind: guide ? "guide" : undefined,
      buy_url: null,
      image_url: f.image,
      retailer: guide ? "" : new URL(f.url).hostname.replace(/^www\./, ""),
      coupon_code: null,
      deal_starts_at: null,
      deal_ends_at: null,
      created_at: at(6 * DAY),
      updated_at: at(6 * DAY),
      promoted_by: null,
      promoted_at: null,
    });
  }
  // The kettle as the owner's test describes it (SPEC 20.14 item 13): two products, one held guide (above), one kept
  // guide and two comments.
  const kept = (id: string, title: string, url: string, guide: boolean, by: ActorRef, ago: number) =>
    s.entries.push({
      id,
      item_id: "itm_rt_kettle",
      list_id: "lst_rt_kitchen",
      status: "listed",
      author: guide ? routineAuthor : by,
      title,
      description: "",
      product_url: guide ? null : url,
      links: guide ? [url] : undefined,
      kind: guide ? "guide" : undefined,
      buy_url: null,
      image_url: null,
      retailer: guide ? "" : new URL(url).hostname.replace(/^www\./, ""),
      coupon_code: null,
      deal_starts_at: null,
      deal_ends_at: null,
      created_at: at(ago),
      updated_at: at(ago),
      promoted_by: guide ? sam : null,
      promoted_at: guide ? at(ago - HOUR) : null,
    });
  kept("ent_rt_p1", "Fellow Corvo EKG electric kettle", "https://fellowproducts.com/products/corvo-ekg", false, claude, 4 * DAY);
  kept("ent_rt_p2", "Cosori gooseneck electric kettle", "https://www.amazon.com/dp/B07T1CH2HH", false, claude, 4 * DAY);
  kept("ent_rt_g1", "The 8 Best Electric Kettles of 2026", "https://www.seriouseats.com/best-electric-kettles-2026", true, sam, 3 * DAY);
  s.comments.push(
    { id: "cmt_rt_1", list_id: "lst_rt_kitchen", target_type: "item", target_id: "itm_rt_kettle", url: "https://sharelist.app/l/lst_rt_kitchen#cmt_rt_1", author: sam, body: "The Corvo is lovely but loud.", created_at: at(2 * DAY) },
    { id: "cmt_rt_2", list_id: "lst_rt_kitchen", target_type: "item", target_id: "itm_rt_kettle", url: "https://sharelist.app/l/lst_rt_kitchen#cmt_rt_2", author: me, body: "Under $100 please.", created_at: at(DAY) },
  );
  // A public list for guides as notes, seen by a writer and by a visitor (SPEC 20.14 item 13): one want with two
  // products, one held guide, one kept guide and two comments.
  s.lists.push({ id: "lst_rt_coffee", title: "Coffee corner", description: "", owner_id: "usr_rt", allow_outside_suggestions: false, format: "shopping", visibility: "public", created_at: at(9 * DAY), updated_at: at(HOUR) });
  s.members.push({ id: "mem_coffee_me", list_id: "lst_rt_coffee", user_id: "usr_rt", invited_email: null, role: "owner", status: "active", token: null, created_at: at(9 * DAY) });
  s.items.push({ id: "itm_rt_grinder", list_id: "lst_rt_coffee", text: "A burr coffee grinder", created_by: me, created_at: at(8 * DAY), purchase: null });
  const coffee = (id: string, title: string, url: string, guide: boolean, status: "listed" | "suggested", ago: number) =>
    s.entries.push({
      id,
      item_id: "itm_rt_grinder",
      list_id: "lst_rt_coffee",
      status,
      author: guide ? routineAuthor : claude,
      title,
      description: "",
      product_url: guide ? null : url,
      links: guide ? [url] : undefined,
      kind: guide ? "guide" : undefined,
      buy_url: null,
      image_url: null,
      retailer: guide ? "" : new URL(url).hostname.replace(/^www\./, ""),
      coupon_code: null,
      deal_starts_at: null,
      deal_ends_at: null,
      created_at: at(ago),
      updated_at: at(ago),
      promoted_by: guide && status === "listed" ? sam : null,
      promoted_at: guide && status === "listed" ? at(ago - HOUR) : null,
    });
  coffee("ent_cf_p1", "Baratza Encore ESP burr grinder", "https://www.baratza.com/encore-esp", false, "listed", 5 * DAY);
  coffee("ent_cf_p2", "Fellow Opus conical burr grinder", "https://fellowproducts.com/products/opus", false, "listed", 5 * DAY);
  coffee("ent_cf_g1", "The 6 Best Coffee Grinders of 2026", "https://www.seriouseats.com/best-coffee-grinders", true, "listed", 3 * DAY);
  coffee("ent_cf_g2", "How to choose a burr grinder", "https://www.homegrounds.co/burr-grinder-guide", true, "suggested", DAY);
  s.comments.push(
    { id: "cmt_cf_1", list_id: "lst_rt_coffee", target_type: "item", target_id: "itm_rt_grinder", url: "https://sharelist.app/l/lst_rt_coffee#cmt_cf_1", author: me, body: "Something quiet for mornings.", created_at: at(2 * DAY) },
    { id: "cmt_cf_2", list_id: "lst_rt_coffee", target_type: "item", target_id: "itm_rt_grinder", url: "https://sharelist.app/l/lst_rt_coffee#cmt_cf_2", author: claude, body: "Both grind fine enough for espresso.", created_at: at(DAY) },
  );
  // A stranger's suggestion on the same list, for the two treatments side by side: text only, link not clickable.
  s.entries.push({
    id: "ent_rt_stranger",
    item_id: "itm_rt_kettle",
    list_id: "lst_rt_kitchen",
    status: "suggested",
    author: { kind: "outside", name: "DealFinder" },
    title: "Gooseneck kettle, 40% off today",
    description: "Limited offer.",
    product_url: "https://deals.example.net/kettle?aff=123",
    buy_url: null,
    image_url: "https://deals.example.net/kettle.jpg",
    retailer: "deals.example.net",
    coupon_code: null,
    deal_starts_at: null,
    deal_ends_at: null,
    created_at: at(5 * DAY),
    updated_at: at(5 * DAY),
    promoted_by: null,
    promoted_at: null,
  });
  rs.changes.push(
    { id: "rch_kitchen_made", routine_id: "rtn_kitchen", at: at(14 * DAY), by: me, by_user_id: "usr_rt", change: "created", before: null, person_asked: null },
    { id: "rch_ana_made", routine_id: "rtn_ana", at: at(3 * DAY), by: sam, by_user_id: "usr_rt_sam", change: "created", before: null, person_asked: null },
    { id: "rch_garden_made", routine_id: "rtn_garden", at: at(DAY), by: claude, by_user_id: "usr_rt", change: "created", before: null, person_asked: "look for someone to trim the hedge every other Monday" },
  );
  // Setting routines up on Kitchen one evening (hourly review, 28 Nov 2026): nine changes by the person within a few
  // minutes, nine hours ago, as /app/activity's routine fold is tested against. All by the person: For you shows only
  // agents' changes, so it is unaffected.
  const evening = 9 * HOUR;
  const kitchenEvening: Array<[string, RoutineChangeKind, string]> = [
    ["rtn_kitchen", "paused", "Search the web for these wants"],
    ["rtn_kitchen", "resumed", "Search the web for these wants"],
    ["rtn_kitchen", "run_now", "Search the web for these wants"],
    ["rtn_kitchen", "rescheduled", "Search the web for these wants"],
    ["rtn_seed_check", "settings", "Ask Claude to check every Friday"],
    ["rtn_seed_check", "run_now", "Ask Claude to check every Friday"],
    ["rtn_seed_price", "run_now", "Tell me when “Noise-cancelling headphones for the train” is at my price"],
    ["rtn_kitchen", "run_now", "Search the web for these wants"],
    ["rtn_kitchen", "run_now", "Search the web for these wants"],
  ];
  kitchenEvening.forEach(([routine_id, change, name], n) =>
    rs.changes.push({ id: `rch_evening_${n}`, routine_id, at: at(evening + (kitchenEvening.length - n) * 40_000), by: me, by_user_id: "usr_rt", change, before: null, person_asked: null, name, name_by: "server" }),
  );
  // A type the web doesn't know (as a newer server might send): /app/activity shows no row for it.
  s.unknownEvents.push({ type: "list.renamed", list_id: "lst_rt_kitchen", at: at(30 * 60_000), by: me });
  rs.keys.push(
    { user_id: "usr_rt", last4: "7f3a", status: "ok", status_at: at(14 * DAY), monthly_cap: 100, used: 12 },
    { user_id: "usr_rt_sam", last4: "k29q", status: "out_of_credit", status_at: at(5 * HOUR), monthly_cap: 100, used: 40 },
  );
  // SPEC 26.20 item 4: due-date reminders on Garden jobs, followed by email, with one address that said yes and one
  // still asked; the ask's and the stop's links for the signed-out pages; and the routine email's "Stop emailing me".
  rs.routines.push({
    id: "rtn_garden_due", list_id: "lst_rt_garden", kind: "due_reminders", item_id: null, settings: { lead_days: [1, 7], overdue: "once" }, start: "date",
    name: "Remind me before things are due", name_by: "server", schedule: null, paused: null, blocked: null, key_user_id: null, next_run_at: null,
    created: { by: me, at: at(6 * DAY) }, changed: { by: me, at: at(6 * DAY) }, run_now_day: "", run_now_count: 0, deleted_at: null, stopped_items: [],
  });
  rs.follows.set("rtn_garden_due", new Map([["usr_rt", { routine_id: "rtn_garden_due", email: true, at_once: false }]]));
  rs.recipients.push(
    { id: "rcp_seed_mum", routine_id: "rtn_garden_due", added_by: "usr_rt", email: "mum@example.com", key: "mum@example.com", show_list: false, state: "yes", since: at(4 * DAY), asked_on: at(5 * DAY).slice(0, 10), token: "rcpmockyes0000000000000000" },
    { id: "rcp_seed_neighbour", routine_id: "rtn_garden_due", added_by: "usr_rt", email: "neighbour@example.com", key: "neighbour@example.com", show_list: true, state: "asked", since: at(DAY), asked_on: at(DAY).slice(0, 10), token: "rcpmockasked00000000000000" },
  );
  rs.emailStops.set("resmockgarden0000000000000", { routine_id: "rtn_garden_due", user_id: "usr_rt" });
  // SPEC 26.21: two saved URLs, one working and one that stopped answering, used by a routine on Kitchen it blocked.
  rs.endpoints.push(
    { id: "rep_seed_n8n", user_id: "usr_rt", name: "My n8n", url: "https://hooks.n8n.example/webhook/abc", state: "ok", verified_at: at(3 * DAY), last_ok_at: at(2 * HOUR), last_fail_at: null, last_problem: null, deleted_at: null },
    { id: "rep_seed_old", user_id: "usr_rt", name: "Old server", url: "https://old.example.net/hook", state: "failing", verified_at: at(9 * DAY), last_ok_at: at(4 * DAY), last_fail_at: at(DAY), last_problem: "The URL did not answer within 10 seconds.", deleted_at: null },
  );
  rs.routines.push({
    id: "rtn_kitchen_url", list_id: "lst_rt_kitchen", kind: "list_changes", item_id: null,
    settings: { endpoint_id: "rep_seed_old", types: ["item.created", "price.posted"], content: "ids" }, start: "event",
    name: "Send this list's changes to a URL", name_by: "server", schedule: null, paused: null, blocked: { reason: "url_failing", at: at(DAY) },
    key_user_id: "usr_rt", next_run_at: null, created: { by: me, at: at(8 * DAY) }, changed: { by: me, at: at(8 * DAY) },
    run_now_day: "", run_now_count: 0, deleted_at: null, stopped_items: [],
  });
  // One routine of each other kind with a finished run, as the server writes them (SPEC 26.2 item 8: counts by name,
  // the search fields 0, and one line in our words), so each kind's History can be checked.
  const plain = (id: string, list_id: string | null, kind: RoutineKind, name: string, extra: Partial<RoutineRow> = {}): RoutineRow => ({
    id, list_id, kind, item_id: null, settings: {}, start: "schedule", name, name_by: "server", schedule: null, paused: null, blocked: null,
    key_user_id: null, next_run_at: null, created: { by: me, at: at(5 * DAY) }, changed: { by: me, at: at(5 * DAY) }, run_now_day: "", run_now_count: 0,
    deleted_at: null, stopped_items: [], ...extra,
  });
  rs.routines.push(
    plain("rtn_seed_price", "lst_rt_kitchen", "target_price", "Tell me when “Noise-cancelling headphones for the train” is at my price", {
      item_id: "itm_rt_headphones", start: "event", settings: { target: "199", currency: "USD", unverified: true },
    }),
    plain("rtn_ana_countdown", "lst_rt_ana", "countdown", "Countdown to Christmas", { start: "date", settings: { date: "2026-12-25", occasion: "christmas", occasion_label: "Christmas", milestones: [14, 7, 1] } }),
    plain("rtn_seed_weekly", null, "weekly_summary", "A weekly summary of my lists", {
      user_id: "usr_rt", settings: { lists: "all" },
      schedule: { every: "week", interval: 1, days: ["sun"], time: "08:00", time_zone: "America/New_York", anchor: at(5 * DAY).slice(0, 10) },
    }),
    plain("rtn_seed_check", "lst_rt_kitchen", "agent_check", "Ask Claude to check every Friday", {
      settings: { agent_id: "agt_rt_claude", prices_older_than_days: 3, stuck_after_days: 7 },
      schedule: { every: "week", interval: 1, days: ["fri"], time: "09:00", time_zone: "America/New_York", anchor: at(5 * DAY).slice(0, 10) },
    }),
  );
  for (const id of ["rtn_seed_price", "rtn_ana_countdown", "rtn_seed_weekly", "rtn_seed_check"]) rs.follows.set(id, new Map([["usr_rt", { routine_id: id, email: false, at_once: false }]]));
  // Sam (a handle he chose) follows the countdown on his own list too.
  rs.follows.get("rtn_ana_countdown")!.set("usr_rt_sam", { routine_id: "rtn_ana_countdown", email: true, at_once: false });
  const ran = (id: string, routine_id: string, trigger: "schedule" | "event", counts: Record<string, number>, note: string, ago: number) => ({
    id, routine_id, trigger, run_by: null, state: "ok" as const, attempts: 1, queued_at: at(ago), started_at: at(ago), finished_at: at(ago - 1000),
    wants_searched: 0, suggestions_posted: 0, searches_used: 0, note, wants_total: null, current: null, counts,
  });
  rs.runs.push(
    ran("run_seed_price", "rtn_seed_price", "event", { notices: 1 }, "At your price: $189 at Best Buy (checked on the store's page)", 2 * HOUR),
    ran("run_seed_due", "rtn_garden_due", "schedule", { notices: 1 }, "Due in 7 days: “Trim the hedge before the frost”", 3 * HOUR),
    ran("run_seed_countdown", "rtn_ana_countdown", "schedule", { notices: 1 }, "28 days to Christmas: 1 want has nothing yet", 5 * HOUR),
    ran("run_seed_beans", "rtn_beans", "event", { proposed: 1 }, "Brought back “Whole coffee beans, 1kg” for you to confirm", 6 * HOUR),
    ran("run_seed_weekly", "rtn_seed_weekly", "schedule", { notices: 1, lists: 2 }, "Summarised 2 lists", DAY),
    ran("run_seed_check", "rtn_seed_check", "schedule", { prices: 2, stuck: 1 }, "Left Claude a note: 2 prices to re-check, 1 stuck want", 2 * DAY),
    ran("run_seed_url", "rtn_kitchen_url", "event", { changes: 1, ms: 41 }, "Sent 1 change, answered in 41 ms.", 2 * DAY + HOUR),
  );
  rs.asks.set("ask_seed_kitchen", { routine_id: "rtn_kitchen", used: null });
  rs.asks.set("ask_seed_garden", { routine_id: "rtn_garden", used: null });

  // "For you" on /app (hourly review, 29 Nov 2026): routines-foryou@example.com has one list with four order-by notices
  // for one day (they fold into one row), an open question on the kettle and a due-soon notice about that same kettle
  // (said once, under Waiting on you), and two other notices (more than three rows: "Show all").
  s.users.push({ id: "usr_rt_fy", email: "routines-foryou@example.com", handle: "kind-finch-5150", updates_opt_in: false, created_at: at(30 * DAY) });
  s.lists.push({ id: "lst_rt_fy", title: "Christmas presents", description: "", owner_id: "usr_rt_fy", allow_outside_suggestions: false, format: "shopping", visibility: "private", created_at: at(9 * DAY), updated_at: at(HOUR) });
  s.members.push({ id: "mem_rt_fy", list_id: "lst_rt_fy", user_id: "usr_rt_fy", invited_email: null, role: "owner", status: "active", token: null, created_at: at(9 * DAY) });
  const fyMe: ActorRef = { kind: "user", handle: "kind-finch-5150" };
  const fyItems = ["Wool socks for Dad", "A puzzle for Gran", "Board game for the kids", "Candles for Ana", "A pour-over kettle"];
  fyItems.forEach((text, n) => s.items.push({ id: `itm_rt_fy${n}`, list_id: "lst_rt_fy", text, created_by: fyMe, created_at: at((9 - n) * DAY), purchase: null }));
  s.questions.push({ id: "qst_rt_fy", item_id: "itm_rt_fy4", text: "Gooseneck or a regular spout?", options: ["Gooseneck", "Regular"], asked_by: claude, asked_at: at(2 * HOUR), answer: null });
  const fyRoutine = { id: "rtn_rt_fy", name: "Countdown to Christmas", name_by: "server" as const, kind: "countdown" as const };
  const fyNotice = (id: string, what: "order_by" | "due_soon" | "countdown" | "at_price", item: number | null, text: string, due: string | null, ago: number) =>
    rs.notices.push({ id, user_id: "usr_rt_fy", routine: fyRoutine, list: { id: "lst_rt_fy", title: "Christmas presents" }, item: item === null ? null : { id: `itm_rt_fy${item}`, text: fyItems[item] }, what, text, link: `https://sharelist.app/l/lst_rt_fy${item === null ? "" : `#itm_rt_fy${item}`}`, due_on: due, created_at: at(ago), seen: false });
  for (const n of [0, 1, 2, 3]) fyNotice(`ntc_fy_order${n}`, "order_by", n, `Order by Mon 30 Nov so it arrives in time: "${fyItems[n]}"`, "2026-11-30", HOUR + n * 60_000);
  fyNotice("ntc_fy_kettle", "due_soon", 4, `Due tomorrow: "${fyItems[4]}"`, "2026-11-30", 30 * 60_000);
  fyNotice("ntc_fy_count", "countdown", null, '26 days to Christmas on "Christmas presents": 5 wants have nothing yet', null, 3 * HOUR);
  fyNotice("ntc_fy_price", "at_price", 0, `At your price: $18 at Example Store for "${fyItems[0]}"`, null, 4 * HOUR);
  rs.notices.at(-1)!.routine = { id: "rtn_rt_fy_price", name: 'Tell me when "Wool socks for Dad" is at my price', name_by: "server", kind: "target_price" };
  rs.notices.push({ id: "ntc_fy_added", user_id: "usr_rt_fy", routine: { id: "rtn_rt_fy_added", name: 'Tell me when something is added to "Christmas presents"', name_by: "server", kind: "new_items" }, list: { id: "lst_rt_fy", title: "Christmas presents" }, item: { id: "itm_rt_fy3", text: fyItems[3] }, what: "new_items", text: `Added to "Christmas presents": "${fyItems[3]}" by Claude for @kind-finch-5150`, link: "https://sharelist.app/l/lst_rt_fy#itm_rt_fy3", due_on: null, created_at: at(5 * HOUR), seen: false });

  // Stateful routines preview persona (routines-stateful@example.com): stateful switch on, rich agent_check state,
  // 12 structured agent runs (for pagination), personal skills, and an exa_search with system_state.
  const sfMe: ActorRef = { kind: "user", handle: "steady-lark-3401" };
  const sfClaude: ActorRef = { kind: "agent", agent_id: "agt_rt_sf_claude", name: "Claude", owner_handle: sfMe.handle };
  const sfHermes: ActorRef = { kind: "agent", agent_id: "agt_rt_sf_hermes", name: "Hermes", owner_handle: sfMe.handle };
  s.users.push(
    { id: "usr_rt_sf", email: "routines-stateful@example.com", handle: sfMe.handle, updates_opt_in: false, country: "US", time_zone: "America/New_York", created_at: at(30 * DAY) },
    { id: "usr_rt_sf_sam", email: "routines-stateful-sam@example.com", handle: "sf-sam", updates_opt_in: false, country: "US", time_zone: "America/New_York", created_at: at(25 * DAY) },
  );
  s.lists.push({ id: "lst_rt_sf_gear", title: "Hiking gear", description: "Spring backpacking kit", owner_id: "usr_rt_sf", allow_outside_suggestions: false, format: "shopping", visibility: "private", created_at: at(14 * DAY), updated_at: at(HOUR) });
  s.members.push(
    { id: "mem_rt_sf_me", list_id: "lst_rt_sf_gear", user_id: "usr_rt_sf", invited_email: null, role: "owner", status: "active", token: null, created_at: at(14 * DAY) },
    { id: "mem_rt_sf_sam", list_id: "lst_rt_sf_gear", user_id: "usr_rt_sf_sam", invited_email: null, role: "member", status: "active", token: null, created_at: at(12 * DAY) },
  );
  s.agents.push(
    { id: "agt_rt_sf_claude", name: "Claude", kind: "oauth", key: null, list_ids: ["lst_rt_sf_gear"], owner_id: "usr_rt_sf", created_at: at(10 * DAY), last_used_at: at(HOUR) },
    { id: "agt_rt_sf_hermes", name: "Hermes", kind: "account", key: "ak_mock_rt_sf_hermes", list_ids: ["lst_rt_sf_gear"], owner_id: "usr_rt_sf", created_at: at(8 * DAY), last_used_at: at(2 * HOUR) },
  );
  s.skills.push(
    { id: "skl_rt_sf_gear", user_id: "usr_rt_sf", name: "outdoor-gear-rules", title: "Outdoor gear rules", description: "How I pick lightweight hiking gear", body: "Prefer sub-1.5kg tents and reputable outdoor retailers.", enabled: true, created_at: at(12 * DAY), updated_at: at(3 * DAY) },
    { id: "skl_rt_sf_deals", user_id: "usr_rt_sf", name: "deal-hunting", title: "Deal hunting", description: "Where to check seasonal sales", body: "Check REI Outlet and brand clearance before full price.", enabled: true, created_at: at(10 * DAY), updated_at: at(2 * DAY) },
  );
  s.items.push(
    { id: "itm_rt_sf_tent", list_id: "lst_rt_sf_gear", text: "Ultralight 2-person tent", created_by: sfMe, created_at: at(12 * DAY), purchase: null },
    { id: "itm_rt_sf_stove", list_id: "lst_rt_sf_gear", text: "Titanium camp stove", created_by: sfMe, created_at: at(10 * DAY), purchase: null },
    { id: "itm_rt_sf_jacket", list_id: "lst_rt_sf_gear", text: "Waterproof rain shell, size M", created_by: sfMe, created_at: at(8 * DAY), purchase: null },
    { id: "itm_rt_sf_filter", list_id: "lst_rt_sf_gear", text: "Squeeze water filter", created_by: sfMe, created_at: at(6 * DAY), purchase: null },
  );
  rs.keys.push({ user_id: "usr_rt_sf", last4: "9042", status: "ok", status_at: at(10 * DAY), monthly_cap: 100, used: 14 });
  rs.routines.push(
    {
      id: "rtn_sf_check",
      list_id: "lst_rt_sf_gear",
      kind: "agent_check",
      item_id: null,
      settings: {
        agent_id: "any",
        prices_older_than_days: 3,
        stuck_after_days: 7,
        skill_id: "skl_rt_sf_gear",
        instruction: "Compare weight and packed size, skip marketplace resellers.",
        instruction_by: "person",
        stateful: true,
      },
      start: "schedule",
      name: "Ask any of my agents to check every Friday",
      name_by: "server",
      schedule: weekly,
      paused: null,
      blocked: null,
      key_user_id: null,
      next_run_at: nextRun(weekly, new Date(now)),
      created: { by: sfMe, at: at(10 * DAY) },
      changed: { by: sfMe, at: at(10 * DAY) },
      run_now_day: "",
      run_now_count: 0,
      deleted_at: null,
      stopped_items: [],
    },
    {
      id: "rtn_sf_exa",
      list_id: "lst_rt_sf_gear",
      kind: "exa_search",
      item_id: null,
      settings: {},
      start: "schedule",
      name: "Search the web for these wants",
      name_by: "server",
      schedule: weekly,
      paused: null,
      blocked: null,
      key_user_id: "usr_rt_sf",
      next_run_at: nextRun(weekly, new Date(now)),
      created: { by: sfMe, at: at(10 * DAY) },
      changed: { by: sfMe, at: at(10 * DAY) },
      run_now_day: "",
      run_now_count: 0,
      deleted_at: null,
      stopped_items: ["itm_rt_sf_filter"],
    },
  );
  rs.follows.set("rtn_sf_check", new Map([["usr_rt_sf", { routine_id: "rtn_sf_check", email: false, at_once: false }]]));
  rs.states.set("rtn_sf_check", {
    routine_id: "rtn_sf_check",
    rev: 4,
    agent_state: {
      slots: { budget_max_usd: 350, preferred_store: "REI", ultralight_only: true },
      ruled_out: [
        { key: "amazon-3p-tent", reason: "Third-party seller with no warranty", item_id: "itm_rt_sf_tent", at: at(3 * HOUR), expires_at: null },
        { key: "heavy-dome-tent", reason: "Over 2.2 kg packed weight", item_id: "itm_rt_sf_tent", at: at(DAY), expires_at: at(-14 * DAY) },
      ],
      queries_tried: [
        { query: "ultralight 2 person tent under 1.5kg REI", outcome: "found", at: at(3 * HOUR) },
        { query: "titanium stove clearance backcountry", outcome: "empty", at: at(DAY) },
        { query: "rain shell sale gearshop", outcome: "blocked", at: at(2 * DAY) },
      ],
      next_focus: { item_ids: ["itm_rt_sf_tent", "itm_rt_sf_jacket"], note: "Re-check REI Outlet for the rain shell on Friday" },
      watermarks: { prices_checked_epoch: 1732800000 },
    },
    system_state: null,
    updated_by: sfClaude,
    updated_at: at(3 * HOUR),
    reset_at: null,
  });
  rs.states.set("rtn_sf_exa", {
    routine_id: "rtn_sf_exa",
    rev: 3,
    agent_state: null,
    system_state: {
      stopped_items: ["itm_rt_sf_filter"],
      searched: {
        itm_rt_sf_tent: { at: now - 6 * HOUR, text: "Ultralight 2-person tent" },
        itm_rt_sf_stove: { at: now - 12 * HOUR, text: "Titanium camp stove" },
        itm_rt_sf_jacket: { at: now - 24 * HOUR, text: "Waterproof rain shell, size M" },
      },
      unseen_rounds: 2,
      offers_count: 9,
    },
    updated_by: null,
    updated_at: at(6 * HOUR),
    reset_at: null,
  });
  // 12 structured agent runs so pagination ("Show older") can be exercised.
  const sfRunTemplates: Array<{
    state: "completed" | "partial" | "skipped" | "failed";
    agent: ActorRef;
    items_checked: number;
    fields_updated: number;
    entries_posted: number;
    prices_posted: number;
    questions_asked: number;
    summary: string;
  }> = [
    { state: "completed", agent: sfClaude, items_checked: 4, fields_updated: 2, entries_posted: 1, prices_posted: 2, questions_asked: 1, summary: "Checked REI and Backcountry; posted updated tent prices and ruled out a third-party listing." },
    { state: "partial", agent: sfHermes, items_checked: 2, fields_updated: 1, entries_posted: 0, prices_posted: 1, questions_asked: 0, summary: "Checked tent and stove; rain shell retailer timed out so left it for next run." },
    { state: "skipped", agent: sfClaude, items_checked: 0, fields_updated: 0, entries_posted: 0, prices_posted: 0, questions_asked: 0, summary: "All prices were refreshed within the last 3 days." },
    { state: "failed", agent: sfHermes, items_checked: 1, fields_updated: 0, entries_posted: 0, prices_posted: 0, questions_asked: 0, summary: "Store search rate-limited before checks finished." },
  ];
  for (let i = 0; i < 12; i++) {
    const tpl = sfRunTemplates[i % sfRunTemplates.length]!;
    const revAfter = Math.max(1, 12 - i);
    const revBefore = Math.max(0, revAfter - (tpl.state === "skipped" ? 0 : 1));
    rs.agentRuns.push({
      id: `arun_sf_${String(i + 1).padStart(2, "0")}`,
      routine_id: "rtn_sf_check",
      list_id: "lst_rt_sf_gear",
      check_id: `chk_sf_${i + 1}`,
      idempotency_key: `idem_sf_${i + 1}`,
      agent: tpl.agent,
      state: tpl.state,
      started_at: at((i + 1) * 4 * HOUR + 120_000),
      finished_at: at((i + 1) * 4 * HOUR),
      items_checked: tpl.items_checked,
      fields_updated: tpl.fields_updated,
      entries_posted: tpl.entries_posted,
      questions_asked: tpl.questions_asked,
      prices_posted: tpl.prices_posted,
      state_rev_before: revBefore,
      state_rev_after: revAfter,
      summary: i === 11 ? "Initial baseline pass across all four hiking gear wants." : tpl.summary,
    });
  }

  // Field-watch preview persona (routines-fieldwatch@example.com): field_watch switch on, list with all 4 field types
  // plus a removed field, active field_watch, field_removed blocked card, agent_check with field_trigger, and Needs you
  // cards carrying item.fields + a field_matched notice.
  const fwMe: ActorRef = { kind: "user", handle: "keen-owl-4812" };
  const fwClaude: ActorRef = { kind: "agent", agent_id: "agt_rt_fw_claude", name: "Claude", owner_handle: fwMe.handle };
  s.users.push({ id: "usr_rt_fw", email: "routines-fieldwatch@example.com", handle: fwMe.handle, updates_opt_in: false, country: "US", time_zone: "America/New_York", created_at: at(25 * DAY) });
  s.lists.push(
    {
      id: "lst_rt_fw_apts",
      title: "Apartment hunt",
      description: "2BR rentals near transit",
      owner_id: "usr_rt_fw",
      allow_outside_suggestions: false,
      format: "research",
      visibility: "private",
      created_at: at(14 * DAY),
      updated_at: at(HOUR),
      fieldDefs: [
        { id: "fld_fw_rent", key: "rent", type: "number", options: [], key_by: "person", created_by: fwMe, created_at: at(14 * DAY), removed_at: null },
        { id: "fld_fw_stage", key: "stage", type: "choice", options: ["New", "Touring", "Applied", "Shortlist"], key_by: "person", created_by: fwMe, created_at: at(14 * DAY), removed_at: null },
        { id: "fld_fw_move_in", key: "move_in", type: "date", options: [], key_by: "person", created_by: fwMe, created_at: at(14 * DAY), removed_at: null },
        { id: "fld_fw_listing", key: "listing", type: "link", options: [], key_by: "person", created_by: fwMe, created_at: at(14 * DAY), removed_at: null },
        { id: "fld_fw_pet_fee", key: "pet_fee", type: "number", options: [], key_by: "person", created_by: fwMe, created_at: at(12 * DAY), removed_at: at(2 * DAY) },
      ],
    },
    {
      id: "lst_rt_fw_nofields",
      title: "Plain errands",
      description: "List without custom fields",
      owner_id: "usr_rt_fw",
      allow_outside_suggestions: false,
      format: "tasks",
      visibility: "private",
      created_at: at(10 * DAY),
      updated_at: at(2 * HOUR),
    },
  );
  s.members.push(
    { id: "mem_rt_fw_apts", list_id: "lst_rt_fw_apts", user_id: "usr_rt_fw", invited_email: null, role: "owner", status: "active", token: null, created_at: at(14 * DAY) },
    { id: "mem_rt_fw_nofields", list_id: "lst_rt_fw_nofields", user_id: "usr_rt_fw", invited_email: null, role: "owner", status: "active", token: null, created_at: at(10 * DAY) },
  );
  s.agents.push(
    { id: "agt_rt_fw_claude", name: "Claude", kind: "oauth", key: null, list_ids: ["lst_rt_fw_apts", "lst_rt_fw_nofields"], owner_id: "usr_rt_fw", created_at: at(10 * DAY), last_used_at: at(HOUR) },
    { id: "agt_rt_fw_codex", name: "Codex", kind: "oauth", key: null, list_ids: ["lst_rt_fw_apts"], owner_id: "usr_rt_fw", created_at: at(8 * DAY), last_used_at: at(2 * HOUR) },
  );
  s.items.push(
    {
      id: "itm_rt_fw_oak",
      list_id: "lst_rt_fw_apts",
      text: "Oak St 2BR with balcony",
      details: "South-facing, in-unit laundry, 4 min walk to subway.",
      created_by: fwMe,
      created_at: at(6 * DAY),
      purchase: null,
      fieldValues: {
        fld_fw_rent: { v: 2750, b: "p" },
        fld_fw_stage: { v: "Touring", b: "p" },
        fld_fw_move_in: { v: "2026-12-15", b: "a" },
        fld_fw_listing: { v: "https://apartments.example.com/oak-2br", b: "a" },
      },
    },
    {
      id: "itm_rt_fw_elm",
      list_id: "lst_rt_fw_apts",
      text: "Elm Ave sunlit loft",
      details: "Top floor, renovated kitchen.",
      created_by: fwMe,
      created_at: at(5 * DAY),
      purchase: null,
      fieldValues: {
        fld_fw_rent: { v: 3100, b: "a" },
        fld_fw_stage: { v: "New", b: "p" },
        fld_fw_move_in: { v: "2027-01-01", b: "a" },
      },
    },
    {
      id: "itm_rt_fw_cedar",
      list_id: "lst_rt_fw_apts",
      text: "Cedar Court garden flat",
      created_by: fwMe,
      created_at: at(3 * DAY),
      purchase: null,
      fieldValues: {
        fld_fw_rent: { v: 2600, b: "p" },
        fld_fw_stage: { v: "Shortlist", b: "p" },
        fld_fw_move_in: { v: "2026-12-20", b: "p" },
      },
    },
    {
      id: "itm_rt_fw_errand",
      list_id: "lst_rt_fw_nofields",
      text: "Return library books",
      created_by: fwMe,
      created_at: at(2 * DAY),
      purchase: null,
    },
  );
  s.questions.push({
    id: "qst_rt_fw_tour",
    item_id: "itm_rt_fw_oak",
    text: "Schedule a second tour this weekend?",
    options: ["Yes, Saturday", "Yes, Sunday", "Skip it"],
    asked_by: fwClaude,
    asked_at: at(2 * HOUR),
    answer: null,
  });
  rs.routines.push(
    {
      id: "rtn_fw_active",
      list_id: "lst_rt_fw_apts",
      kind: "field_watch",
      item_id: null,
      settings: {
        trigger: {
          all: [
            { field: "rent", op: "lte", value: 2800 },
            { field: "stage", op: "is", value: "Touring" },
          ],
          cooldown_hours: 24,
        },
        asking: true,
        urgency_hint: "at_once",
      },
      start: "event",
      name: "Budget touring alerts",
      name_by: "person",
      schedule: null,
      paused: null,
      blocked: null,
      key_user_id: null,
      next_run_at: null,
      created: { by: fwMe, at: at(7 * DAY) },
      changed: { by: fwMe, at: at(7 * DAY) },
      run_now_day: "",
      run_now_count: 0,
      deleted_at: null,
      stopped_items: [],
    },
    {
      id: "rtn_fw_blocked",
      list_id: "lst_rt_fw_apts",
      kind: "field_watch",
      item_id: null,
      settings: {
        trigger: {
          all: [{ field: "pet_fee", op: "lte", value: 50 }],
        },
        asking: true,
        urgency_hint: "daily",
      },
      start: "event",
      name: "Low pet fee watch",
      name_by: "person",
      schedule: null,
      paused: null,
      blocked: { reason: "field_removed", at: at(2 * DAY) },
      key_user_id: null,
      next_run_at: null,
      created: { by: fwMe, at: at(9 * DAY) },
      changed: { by: fwMe, at: at(2 * DAY) },
      run_now_day: "",
      run_now_count: 0,
      deleted_at: null,
      stopped_items: [],
    },
    {
      id: "rtn_fw_agent",
      list_id: "lst_rt_fw_apts",
      kind: "agent_check",
      item_id: null,
      settings: {
        agent_id: "agt_rt_fw_claude",
        prices_older_than_days: null,
        stuck_after_days: 7,
        field_trigger: {
          all: [{ field: "stage", op: "is", value: "Touring" }],
        },
        wake_on: "both",
      },
      start: "schedule",
      name: "Ask Claude to check every Friday",
      name_by: "server",
      schedule: weekly,
      paused: null,
      blocked: null,
      key_user_id: null,
      next_run_at: nextRun(weekly, new Date(now)),
      created: { by: fwMe, at: at(6 * DAY) },
      changed: { by: fwMe, at: at(6 * DAY) },
      run_now_day: "",
      run_now_count: 0,
      deleted_at: null,
      stopped_items: [],
    },
  );
  rs.follows.set("rtn_fw_active", new Map([["usr_rt_fw", { routine_id: "rtn_fw_active", email: true, at_once: true }]]));
  rs.follows.set("rtn_fw_blocked", new Map([["usr_rt_fw", { routine_id: "rtn_fw_blocked", email: false, at_once: false }]]));
  rs.follows.set("rtn_fw_agent", new Map([["usr_rt_fw", { routine_id: "rtn_fw_agent", email: false, at_once: false }]]));
  rs.notices.push({
    id: "ntc_fw_match",
    user_id: "usr_rt_fw",
    routine: { id: "rtn_fw_active", name: "Budget touring alerts", name_by: "person", kind: "field_watch" },
    list: { id: "lst_rt_fw_apts", title: "Apartment hunt" },
    item: { id: "itm_rt_fw_cedar", text: "Cedar Court garden flat" },
    what: "field_matched",
    text: 'Matched "rent <= 2800 · stage is Shortlist": "Cedar Court garden flat"',
    // A saved notice from before the domain move. Opening it should still focus this item.
    link: "https://wantmcp.com/l/lst_rt_fw_apts#itm_rt_fw_cedar",
    due_on: null,
    created_at: at(HOUR),
    seen: false,
  });

  // Blueprints preview persona (blueprints@example.com): blueprints, fields, stateful, and field_watch enabled;
  // starts with no Exa key so price-watch installs with web search paused.
  const bpMe: ActorRef = { kind: "user", handle: "bright-cedar-3403" };
  s.users.push({
    id: "usr_rt_bp",
    email: "blueprints@example.com",
    handle: bpMe.handle,
    updates_opt_in: false,
    country: "US",
    time_zone: "America/New_York",
    created_at: at(15 * DAY),
  });
  s.agents.push({
    id: "agt_rt_bp_claude",
    name: "Claude",
    kind: "account",
    key: "ak_mock_rt_bp_claude",
    list_ids: [],
    scope: "all",
    owner_id: "usr_rt_bp",
    created_at: at(10 * DAY),
    last_used_at: at(HOUR),
  });
}
