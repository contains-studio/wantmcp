import assert from "node:assert/strict";
import { test } from "node:test";
import {
  AT_ONCE_KINDS,
  AT_ONCE_WORDS,
  DEFAULT_LIST_WATCH_EVENTS,
  agentWroteName,
  exaSystemStats,
  formatAgentCheckEvents,
  formatBackInStockSummary,
  formatDueRemindersSummary,
  formatListWatchSummary,
  formatPriceDropSummary,
  generatedHandle,
  instructionAuthorChip,
  isRoutineKind,
  kindSettings,
  narrowRoutineRun,
  parseDueLeadDays,
  parsePriceDropSettings,
  routineFieldTrigger,
  routineSettingsOf,
  runTimestamp,
  runTrigger,
  runsPer28,
  settingsPatchFromForm,
} from "./routines.ts";
import type { Routine, RoutineRun } from "./types.ts";

test("a name is shown as an agent's only when the server says an agent wrote it (the default is the server's)", () => {
  assert.equal(agentWroteName({ name_by: "agent" }), true);
  assert.equal(agentWroteName({ name_by: "server" }), false);
  assert.equal(agentWroteName({ name_by: "person" }), false);
});

test("runs in 28 days, to tell when a schedule runs more often", () => {
  assert.equal(runsPer28({ every: "day" }), 28);
  assert.equal(runsPer28({ every: "week", days: ["mon", "thu"] }), 8);
  assert.ok(runsPer28({ every: "week", interval: 2, days: ["mon"] }) < runsPer28({ every: "week", days: ["mon"] }));
});

test("a handle the server made up (adjective-noun-four digits) is told apart from one a person chose", () => {
  assert.equal(generatedHandle("sunny-lemur-3636"), true);
  assert.equal(generatedHandle("sam"), false);
  assert.equal(generatedHandle("sam-smith"), false);
  assert.equal(generatedHandle("sunny-lemur-36"), false);
});

test("exaSystemStats derives searched count, last searched timestamp, and offered links from searched + offers_count", () => {
  const t1 = Date.parse("2026-11-30T10:00:00.000Z");
  const t2 = Date.parse("2026-11-30T14:30:00.000Z");
  const stats = exaSystemStats({
    searched: {
      itm_1: { at: t1, text: "Tent" },
      itm_2: { at: t2, text: "Stove" },
    },
    offers_count: 7,
    unseen_rounds: 1,
    stopped_items: ["itm_3"],
    searched_count: 99,
    last_searched_at: "2026-01-01T00:00:00.000Z",
    offered_links_count: 99,
  });
  assert.equal(stats.searchedCount, 2);
  assert.equal(stats.lastSearchedAt, "2026-11-30T14:30:00.000Z");
  assert.equal(stats.offeredLinks, 7);
  assert.equal(stats.unseenRounds, 1);
  assert.deepEqual(stats.stoppedItems, ["itm_3"]);

  // Empty searched map does not fall back to legacy searched_count / last_searched_at
  const emptyMap = exaSystemStats({
    searched: {},
    searched_count: 5,
    last_searched_at: "2026-11-30T00:00:00.000Z",
    offers_count: 0,
  });
  assert.equal(emptyMap.searchedCount, 0);
  assert.equal(emptyMap.lastSearchedAt, null);
  assert.equal(emptyMap.offeredLinks, 0);

  // Legacy fallback when searched and offers_count are absent
  const legacy = exaSystemStats({
    searched_count: 4,
    last_searched_at: "2026-11-29T12:00:00.000Z",
    offered_links_count: 6,
  });
  assert.equal(legacy.searchedCount, 4);
  assert.equal(legacy.lastSearchedAt, "2026-11-29T12:00:00.000Z");
  assert.equal(legacy.offeredLinks, 6);

  // Absent system_state returns nulls and empty stopped_items
  const none = exaSystemStats(null);
  assert.equal(none.searchedCount, null);
  assert.equal(none.lastSearchedAt, null);
  assert.equal(none.unseenRounds, null);
  assert.equal(none.offeredLinks, null);
  assert.deepEqual(none.stoppedItems, []);
});

test("instructionAuthorChip labels agent and other_member instructions", () => {
  assert.equal(instructionAuthorChip("person"), null);
  assert.equal(instructionAuthorChip("agent"), "by agent");
  assert.equal(instructionAuthorChip("other_member"), "by another member");
});

test("event-driven kinds are included in AT_ONCE_KINDS with plain-language wording", () => {
  for (const kind of ["back_in_stock", "price_drop", "list_watch"]) {
    assert.equal(AT_ONCE_KINDS.has(kind), true);
    assert.ok(AT_ONCE_WORDS[kind] && AT_ONCE_WORDS[kind].length > 0);
  }
});

test("parsePriceDropSettings validates bounds and requires at least one percentage", () => {
  assert.deepEqual(parsePriceDropSettings("10", "", true), {
    settings: { drop_percent: 10, rise_percent: null, unverified: true },
  });
  assert.deepEqual(parsePriceDropSettings("", "25", false), {
    settings: { drop_percent: null, rise_percent: 25, unverified: false },
  });
  assert.deepEqual(parsePriceDropSettings("5", "200", true), {
    settings: { drop_percent: 5, rise_percent: 200, unverified: true },
  });
  assert.deepEqual(parsePriceDropSettings("90", "5", true), {
    settings: { drop_percent: 90, rise_percent: 5, unverified: true },
  });
  assert.ok("error" in parsePriceDropSettings("", "", true));
  assert.ok("error" in parsePriceDropSettings("4", "", true));
  assert.ok("error" in parsePriceDropSettings("91", "", true));
  assert.ok("error" in parsePriceDropSettings("10.5", "", true));
  assert.ok("error" in parsePriceDropSettings("", "4", true));
  assert.ok("error" in parsePriceDropSettings("", "201", true));
});

test("formatBackInStockSummary, formatPriceDropSummary, formatListWatchSummary, and formatAgentCheckEvents", () => {
  assert.equal(formatBackInStockSummary({ unverified: true }), "Includes unverified stock reports");
  assert.equal(formatBackInStockSummary({ unverified: false }), "Verified store stock only");
  assert.equal(formatBackInStockSummary(undefined), "Includes unverified stock reports");

  assert.equal(formatPriceDropSummary({ drop_percent: 15, rise_percent: null, unverified: true }), "Drops 15%+ · Includes unverified prices");
  assert.equal(formatPriceDropSummary({ drop_percent: null, rise_percent: 30, unverified: false }), "Rises 30%+ · Verified prices only");
  assert.equal(formatPriceDropSummary({ drop_percent: 10, rise_percent: 20, unverified: true }), "Drops 10%+ or rises 20%+ · Includes unverified prices");

  assert.equal(formatListWatchSummary({ events: [...DEFAULT_LIST_WATCH_EVENTS] }), "Watching: New options, Bought or done, Status changes");
  assert.equal(formatListWatchSummary({ events: ["comment.created", "member.left"] }), "Watching: Comments, Someone leaves");

  assert.equal(formatAgentCheckEvents(null), null);
  assert.equal(formatAgentCheckEvents([]), null);
  assert.equal(formatAgentCheckEvents(["item.created", "question.answered"]), "New wants, Questions answered");
});

test("parseDueLeadDays validates 1-6 unique whole numbers 0..30 and combines chips + custom input", () => {
  assert.deepEqual(parseDueLeadDays(["7", "2"], ""), { lead_days: [7, 2] });
  assert.deepEqual(parseDueLeadDays(["7", "1"], "0, 21, 7"), { lead_days: [21, 7, 1, 0] });
  assert.deepEqual(parseDueLeadDays([], "30 5 2"), { lead_days: [30, 5, 2] });
  assert.ok("error" in parseDueLeadDays([], ""));
  assert.ok("error" in parseDueLeadDays(["31"], ""));
  assert.ok("error" in parseDueLeadDays([], "-1"));
  assert.ok("error" in parseDueLeadDays([], "2.5"));
  assert.ok("error" in parseDueLeadDays(["0", "1", "2", "3", "7", "14"], "21"));
});

test("formatDueRemindersSummary renders readable lead days and overdue mode", () => {
  assert.equal(formatDueRemindersSummary({ lead_days: [2, 7], overdue: "once" }), "Reminds 7 days before, 2 days before · Overdue: once");
  assert.equal(formatDueRemindersSummary({ lead_days: [0, 1], overdue: "daily" }), "Reminds 1 day before, on the day · Overdue: daily");
  assert.equal(formatDueRemindersSummary({ lead_days: [14], overdue: "off" }), "Reminds 14 days before · Overdue: off");
});

test("kindSettings parses due_reminders [7, 2] with and without field_trigger and custom days", () => {
  const form = new FormData();
  form.append("lead_days", "7");
  form.append("lead_days", "2");
  form.set("overdue", "once");
  form.set("dr_use_field_trigger", "on");
  form.set("dr_ft_field_0", "type");
  form.set("dr_ft_op_0", "is");
  form.set("dr_ft_value_0", "Appointment");

  assert.deepEqual(kindSettings("due_reminders", form), {
    lead_days: [7, 2],
    overdue: "once",
    field_trigger: { all: [{ field: "type", op: "is", value: "Appointment" }] },
  });

  const unfiltered = new FormData();
  unfiltered.append("lead_days", "7");
  unfiltered.set("lead_days_custom", "21");
  unfiltered.set("overdue", "daily");
  assert.deepEqual(kindSettings("due_reminders", unfiltered), {
    lead_days: [21, 7],
    overdue: "daily",
  });
});

test("kindSettings parses optional field_trigger on exa_search, new_items, list_watch, price_drop, back_in_stock, and list_changes", () => {
  const cases: Array<{ kind: string; prefix: string; extra: Record<string, string | string[]>; expectedBase: Record<string, unknown> }> = [
    { kind: "exa_search", prefix: "exa_", extra: {}, expectedBase: {} },
    { kind: "new_items", prefix: "ni_", extra: {}, expectedBase: {} },
    { kind: "back_in_stock", prefix: "bis_", extra: { bis_unverified: "on" }, expectedBase: { unverified: true } },
    {
      kind: "price_drop",
      prefix: "pd_",
      extra: { pd_drop_percent: "15", pd_unverified: "on" },
      expectedBase: { drop_percent: 15, rise_percent: null, unverified: true },
    },
    {
      kind: "list_watch",
      prefix: "lw_",
      extra: { lw_events: ["entry.listed", "comment.created"] },
      expectedBase: { events: ["entry.listed", "comment.created"] },
    },
    {
      kind: "list_changes",
      prefix: "lc_",
      extra: { endpoint_id: "ep_1", change_types: ["item.created"], content: "ids" },
      expectedBase: { endpoint_id: "ep_1", types: ["item.created"], content: "ids" },
    },
  ];

  for (const c of cases) {
    // Without field_trigger
    const fNo = new FormData();
    for (const [k, v] of Object.entries(c.extra)) {
      if (Array.isArray(v)) v.forEach((x) => fNo.append(k, x));
      else fNo.set(k, v);
    }
    assert.deepEqual(kindSettings(c.kind, fNo), c.expectedBase, `${c.kind} without field_trigger`);

    // With field_trigger
    const fYes = new FormData();
    for (const [k, v] of Object.entries(c.extra)) {
      if (Array.isArray(v)) v.forEach((x) => fYes.append(k, x));
      else fYes.set(k, v);
    }
    fYes.set(`${c.prefix}use_field_trigger`, "on");
    fYes.set(`${c.prefix}ft_field_0`, "stage");
    fYes.set(`${c.prefix}ft_op_0`, "is");
    fYes.set(`${c.prefix}ft_value_0`, "Shortlist");
    assert.deepEqual(
      kindSettings(c.kind, fYes),
      { ...c.expectedBase, field_trigger: { all: [{ field: "stage", op: "is", value: "Shortlist" }] } },
      `${c.kind} with field_trigger`,
    );
  }
});

test("settingsPatchFromForm updates due_reminders lead_days and clears or updates field_trigger", () => {
  // Update lead_days + set field_trigger
  const setForm = new FormData();
  setForm.append("lead_days", "7");
  setForm.append("lead_days", "2");
  setForm.set("lead_days_custom", "10");
  setForm.set("overdue", "off");
  setForm.set("dr_ft_present", "1");
  setForm.set("dr_use_field_trigger", "on");
  setForm.set("dr_ft_field_0", "type");
  setForm.set("dr_ft_op_0", "is");
  setForm.set("dr_ft_value_0", "Appointment");
  assert.deepEqual(settingsPatchFromForm("due_reminders", setForm), {
    settings: {
      lead_days: [10, 7, 2],
      overdue: "off",
      field_trigger: { all: [{ field: "type", op: "is", value: "Appointment" }] },
    },
  });

  // Uncheck filter -> explicitly sends field_trigger: null
  const clearForm = new FormData();
  clearForm.append("lead_days", "7");
  clearForm.set("overdue", "once");
  clearForm.set("dr_ft_present", "1");
  assert.deepEqual(settingsPatchFromForm("due_reminders", clearForm), {
    settings: {
      lead_days: [7],
      overdue: "once",
      field_trigger: null,
    },
  });

  // Without dr_ft_present -> does not touch field_trigger
  const noFtUiForm = new FormData();
  noFtUiForm.append("lead_days", "2");
  noFtUiForm.set("overdue", "once");
  assert.deepEqual(settingsPatchFromForm("due_reminders", noFtUiForm), {
    settings: {
      lead_days: [2],
      overdue: "once",
    },
  });

  // exa_search / new_items clearing field_trigger
  const exaClear = new FormData();
  exaClear.set("exa_ft_present", "1");
  assert.deepEqual(settingsPatchFromForm("exa_search", exaClear), {
    settings: { field_trigger: null },
  });
});

test("kindSettings and settingsPatchFromForm handle notion_sync cleanly", () => {
  const f = new FormData();
  f.set("notion_target", "data_source:ds_home_wishlist");
  f.set("ns_direction", "two_way");
  f.append("ns_types", "item.created");
  f.append("ns_types", "price.posted");
  f.set("ns_write_findings", "on");
  f.set("ns_use_field_trigger", "on");
  f.set("ns_ft_field_0", "priority");
  f.set("ns_ft_op_0", "is");
  f.set("ns_ft_value_0", "High");

  assert.deepEqual(kindSettings("notion_sync", f), {
    target_kind: "data_source",
    target_id: "ds_home_wishlist",
    direction: "two_way",
    types: ["item.created", "price.posted"],
    write_findings_to_body: true,
    field_trigger: { all: [{ field: "priority", op: "is", value: "High" }] },
  });

  const patch = new FormData();
  patch.set("ns_direction", "push");
  patch.append("ns_types", "item.purchased");
  assert.deepEqual(settingsPatchFromForm("notion_sync", patch), {
    settings: {
      direction: "push",
      types: ["item.purchased"],
      write_findings_to_body: false,
    },
  });

  const invalidPatch = new FormData();
  invalidPatch.set("ns_direction", "push");
  assert.deepEqual(settingsPatchFromForm("notion_sync", invalidPatch), {
    error: "Choose at least one change to send to Notion.",
  });

  // Clearing all checkboxes on push keeps types: [] rather than silently enabling all events.
  const emptyPush = new FormData();
  emptyPush.set("notion_target", "data_source:ds_home_wishlist");
  emptyPush.set("ns_direction", "push");
  assert.deepEqual(kindSettings("notion_sync", emptyPush), {
    target_kind: "data_source",
    target_id: "ds_home_wishlist",
    direction: "push",
    types: [],
    write_findings_to_body: false,
  });

  // Pull mode hides ns_types checkboxes and must omit types so the server applies its default.
  const emptyPull = new FormData();
  emptyPull.set("notion_target", "data_source:ds_home_wishlist");
  emptyPull.set("ns_direction", "pull");
  assert.deepEqual(kindSettings("notion_sync", emptyPull), {
    target_kind: "data_source",
    target_id: "ds_home_wishlist",
    direction: "pull",
    write_findings_to_body: false,
  });

  const pullPatch = new FormData();
  pullPatch.set("ns_direction", "pull");
  assert.deepEqual(settingsPatchFromForm("notion_sync", pullPatch), {
    settings: {
      direction: "pull",
      write_findings_to_body: false,
    },
  });
});

test("routineSettingsOf, isRoutineKind, routineFieldTrigger, and narrowRoutineRun narrow wire state machines", () => {
  const baseRoutine: Routine = {
    id: "rtn_1",
    list_id: "lst_1",
    item_id: null,
    kind: "price_drop",
    settings: {
      drop_percent: 15,
      rise_percent: null,
      unverified: false,
      field_trigger: { all: [{ field: "stage", op: "is", value: "Shortlist" }] },
    },
    start: "event",
    name: "Price drops",
    name_by: "server",
    schedule: null,
    schedule_text: "Whenever a price is posted",
    paused: null,
    blocked: null,
    next_run_at: null,
    last_run: null,
    live_run: null,
    status_text: "Watching for price moves",
    key_holder: null,
    created: { by: { kind: "user", handle: "demo" }, at: "2026-12-01T00:00:00Z" },
    changed: { by: { kind: "user", handle: "demo" }, at: "2026-12-01T00:00:00Z" },
    uses_my_key: false,
    run_now_left_today: 3,
    followers: 1,
    my_follow: { routine_id: "rtn_1", email: false, at_once: false },
  };

  assert.equal(routineSettingsOf(baseRoutine, "due_reminders"), null);
  assert.equal(routineSettingsOf(baseRoutine, "price_drop")?.drop_percent, 15);
  assert.equal(isRoutineKind(baseRoutine, "price_drop"), true);
  assert.equal(isRoutineKind(baseRoutine, "agent_check"), false);
  assert.deepEqual(routineFieldTrigger(baseRoutine), {
    all: [{ field: "stage", op: "is", value: "Shortlist" }],
  });

  const baseRun: RoutineRun = {
    id: "run_1",
    trigger: "field_trigger",
    run_by: null,
    state: "queued",
    attempts: 1,
    queued_at: "2026-12-01T10:00:00Z",
    started_at: null,
    finished_at: null,
    wants_searched: 0,
    suggestions_posted: 0,
    searches_used: 0,
    wants_total: null,
    current: null,
    counts: {},
    note: null,
  };
  const queued = narrowRoutineRun(baseRun);
  assert.equal(queued.state, "queued");
  assert.equal(queued.started_at, null);
  assert.equal(runTimestamp(baseRun), "2026-12-01T10:00:00Z");
  assert.equal(runTrigger(baseRun), "When a field matched");

  const running = narrowRoutineRun({ ...baseRun, state: "running", started_at: "2026-12-01T10:01:00Z", wants_total: 3 });
  assert.equal(running.state, "running");
  assert.equal(running.started_at, "2026-12-01T10:01:00Z");
  assert.equal(running.finished_at, null);
  assert.equal(runTimestamp(running), "2026-12-01T10:01:00Z");

  const finished = narrowRoutineRun({ ...baseRun, state: "ok", started_at: "2026-12-01T10:01:00Z", finished_at: "2026-12-01T10:02:00Z" });
  assert.equal(finished.state, "ok");
  assert.equal(finished.finished_at, "2026-12-01T10:02:00Z");
  assert.equal(finished.current, null);
  assert.equal(runTimestamp(finished), "2026-12-01T10:02:00Z");
});
