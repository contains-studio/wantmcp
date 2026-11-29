/**
 * Who added a card, shown only when it tells the reader something (owner, 29 Nov 2026: "what is this S icon on each
 * card"): an agent always (it says an agent added it); a person, not when it is the list's owner and the reader is on
 * the list, and not when one person added every item. The opened item still names who added it.
 */
import type { ActorRef } from "./types";

const key = (a: ActorRef) => (a.kind === "agent" ? `a:${a.agent_id}` : a.kind === "user" ? `u:${a.handle}` : "outside");

/** One person (or agent) added every item: their mark on each card says nothing. */
export const oneAdder = (adders: ActorRef[]) => adders.length > 1 && new Set(adders.map(key)).size === 1;

export function adderMark(a: ActorRef, o: { ownerHandle?: string; onList: boolean; oneAdder: boolean }): ActorRef | null {
  if (a.kind !== "user") return a;
  return (o.onList && a.handle === o.ownerHandle) || o.oneAdder ? null : a;
}
