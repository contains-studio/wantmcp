/**
 * The Activity page's rules that are not markup: which events it shows, how bursts fold, and what a routine change
 * says. Kept apart from the route so they can be tested on their own.
 */
import type { ActivityEvent, RoutineChangeKind, RoutineNameBy } from "./types";

/**
 * What GET /me/activity sends for a `routine.changed` event, beyond the contract's ActivityEvent today: the routine's
 * name as it was then, who wrote the name, and the change. Proposed to the server (28 Nov 2026); until it sends them,
 * the row says only "changed a routine", which is true.
 */
export type ActivityText = ActivityEvent["text"] & {
  routine?: { id: string; name: string; name_by: RoutineNameBy };
  change?: RoutineChangeKind;
};
/**
 * The web's copy of the types lists fewer activity types than the server's EventType, which /me/activity sends (it
 * leaves out only access.removed and routine.check_requested): any string can arrive.
 */
export type Activity = Omit<ActivityEvent, "text" | "type"> & { type: ActivityEvent["type"] | "list.claimed" | "routine.changed" | (string & {}); text: ActivityText };

/**
 * The types the page knows how to say. Anything else (a type added on the server later, or one meant for an agent,
 * like routine.check_requested) shows no row rather than a sentence that says nothing.
 */
export const SHOWN = new Set<string>([
  "entry.listed",
  "entry.suggested",
  "price.posted",
  "comment.created",
  "question.asked",
  "question.answered",
  "item.created",
  "item.purchased",
  "item.status_changed",
  "list.claimed",
  "routine.changed",
]);

/** Kinds that come in bursts from one agent run: a run of them by one actor on one list is one row. */
const BURSTY = new Set<string>(["entry.listed", "entry.suggested", "price.posted", "item.created"]);
const BURST_WINDOW = 3 * 3600_000;
/** Setting routines up comes in bursts too (make, rename, pause, Run now), minutes apart: one row for the lot. */
const ROUTINE_WINDOW = 30 * 60_000;

/**
 * Newest first. Consecutive same-kind events by one actor on one list fold together: finds within a few hours, and
 * routine changes within half an hour of each other. Events of a type the page doesn't know are left out first.
 */
export function groupEvents<E extends Pick<Activity, "type" | "at" | "list" | "actor">>(events: E[]): E[][] {
  const out: E[][] = [];
  for (const e of events.filter((x) => SHOWN.has(x.type))) {
    const g = out.at(-1);
    const head = g?.[0];
    const last = g?.at(-1);
    const routine = e.type === "routine.changed";
    if (
      g &&
      head &&
      last &&
      (BURSTY.has(e.type) || routine) &&
      e.type === head.type &&
      e.list.id === head.list.id &&
      e.actor.kind === head.actor.kind &&
      e.actor.name === head.actor.name &&
      (routine ? Date.parse(last.at) - Date.parse(e.at) < ROUTINE_WINDOW : Date.parse(head.at) - Date.parse(e.at) < BURST_WINDOW)
    )
      g.push(e);
    else out.push([e]);
  }
  return out;
}

/** What was done to the routine, before its name: "paused a routine", in the words the cards and For you use. */
const DID: Record<RoutineChangeKind, string> = {
  created: "made a routine",
  renamed: "renamed a routine",
  rescheduled: "changed when a routine runs",
  paused: "paused a routine",
  resumed: "resumed a routine",
  deleted: "deleted a routine",
  restored: "brought back a routine",
  run_now: "ran a routine now",
  settings: "changed a routine's settings",
};

/**
 * One routine change, as the words after the actor: "paused a routine" and the routine's name. The name comes after
 * a colon and is never part of the sentence; a name a person or an agent wrote is quoted, ours (name_by server) is
 * not. Without the server's fields: "changed a routine", and no name.
 */
export function routineChange(t: ActivityText): { did: string; name: string | null } {
  const did = (t.change && DID[t.change]) || "changed a routine";
  const r = t.routine;
  if (!r?.name) return { did, name: null };
  return { did, name: r.name_by === "server" ? r.name : `“${r.name}”` };
}

/** A folded run of routine changes: "made 9 changes to routines", or "made 2 changes to “Garden hedge”" when one. */
export function routineBurst(g: Array<{ text: ActivityText }>): string {
  const names = new Set(g.map((e) => e.text.routine?.id ?? ""));
  const one = names.size === 1 && !names.has("") ? routineChange(g[0].text).name : null;
  return `made ${g.length} changes to ${one ?? "routines"}`;
}
