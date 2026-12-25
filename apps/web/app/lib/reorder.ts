/**
 * Pure priority-reordering helpers shared by Agenda, Board/Sections, and flat lists.
 *
 * Uses the same in-place slot-reassignment algorithm as POST /lists/{id}/items/reorder
 * so optimistic client updates match the persisted server order with zero jump-back.
 */

export interface Positionable {
  id: string;
  position?: number | null;
}

/**
 * Move `fromId` to `toIndex` within `ids`. Returns the same order if `fromId` is absent
 * or already at the clamped target index.
 */
export function moveItemInList(ids: string[], fromId: string, toIndex: number): string[] {
  const fromIndex = ids.indexOf(fromId);
  if (fromIndex === -1 || ids.length <= 1) return [...ids];
  const clamped = Math.max(0, Math.min(ids.length - 1, toIndex));
  if (fromIndex === clamped) return [...ids];
  const next = [...ids];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(clamped, 0, moved!);
  return next;
}

/**
 * Optimistically assign `position` slots to `orderedGroupIds` using in-place slot
 * reassignment and return `items` sorted by `(position == null) ASC, position ASC`,
 * preserving relative order for ties / unpositioned items.
 */
export function applyOptimisticOrder<T extends Positionable>(items: T[], orderedGroupIds: string[]): T[] {
  if (!items.length || !orderedGroupIds.length) return items;

  const byId = new Map<string, T>();
  for (const item of items) byId.set(item.id, item);

  const requested: T[] = [];
  const seen = new Set<string>();
  for (const id of orderedGroupIds) {
    if (seen.has(id)) continue;
    const item = byId.get(id);
    if (!item) continue;
    seen.add(id);
    requested.push(item);
  }
  if (!requested.length) return items;

  let maxPos = -1;
  for (const item of items) {
    if (item.position != null && item.position > maxPos) maxPos = item.position;
  }

  const uniqueSlots = [...new Set(requested.map((i) => i.position).filter((p): p is number => p != null))].sort((a, b) => a - b);
  const needed = requested.length - uniqueSlots.length;
  const newSlots: number[] = [];
  for (let k = 0; k < needed; k++) newSlots.push(maxPos + 1 + k);

  const slots = [...uniqueSlots, ...newSlots].sort((a, b) => a - b);
  const nextPosition = new Map<string, number>();
  for (let k = 0; k < requested.length; k++) {
    nextPosition.set(requested[k]!.id, slots[k]!);
  }

  const indexed = items.map((item, idx) => {
    const pos = nextPosition.get(item.id);
    const updated = pos !== undefined && pos !== item.position ? { ...item, position: pos } : item;
    return { item: updated, idx };
  });

  indexed.sort((a, b) => {
    const aHas = a.item.position != null;
    const bHas = b.item.position != null;
    if (aHas !== bHas) return aHas ? -1 : 1;
    if (aHas && bHas && a.item.position! !== b.item.position!) return a.item.position! - b.item.position!;
    return a.idx - b.idx;
  });

  return indexed.map((x) => x.item);
}

/** What the reorder form answers with. `asked` is the order that request sent. */
export interface ReorderAnswer {
  ok?: boolean;
  error?: string;
  item_ids?: string[];
  asked?: string[];
}

/**
 * Whether an idle fetcher's answer is for the order being saved now. A new move can start in the moment between the last
 * answer arriving and React's effects running for it; that older answer must not end the newer move, or the row jumps
 * back until its own answer comes (and the next key press starts from the wrong order).
 */
export function answersOrder(answer: ReorderAnswer | undefined, sent: string[]): boolean {
  const asked = answer?.asked;
  return !asked || (asked.length === sent.length && asked.every((id, i) => id === sent[i]));
}

/**
 * Compare two items within an open Agenda bucket: manual `position` takes priority
 * (positioned before unpositioned, lower `position` first), falling back to `dueSortFn`.
 */
export function compareAgendaPriority<T extends Pick<Positionable, "position">>(
  a: T,
  b: T,
  dueSortFn: (a: T, b: T) => number,
): number {
  const aHas = a.position != null;
  const bHas = b.position != null;
  if (aHas && bHas) {
    const diff = a.position! - b.position!;
    return diff !== 0 ? diff : dueSortFn(a, b);
  }
  if (aHas !== bHas) return aHas ? -1 : 1;
  return dueSortFn(a, b);
}
