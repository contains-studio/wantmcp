/**
 * The pictures in the home page's "Lists for any type of want.": each kind's sample list as the page draws it. The words are
 * inside the picture, so each picture is named for people who cannot see it: the first want it shows, what an agent
 * posted on it, and (for a price) who checked it, when and where.
 */
import type { ItemWithEntries } from "~/components/ListView";
import { formatMoney, timeAgo } from "~/lib/format";
import { checkedAt } from "~/lib/prices";
import type { BuiltSample } from "~/lib/samples";
import type { ActorRef, ListFormat } from "~/lib/types";

const WHAT: Record<ListFormat, string> = { shopping: "A shopping list", tasks: "A task list", research: "A research list" };
const SEEN: Record<string, string> = { retailer_page: "checked on the store's page", search: "from a search result", aggregator: "from a price site" };
const who = (a: ActorRef) => (a.kind === "agent" ? a.name : a.kind === "user" ? a.handle : (a.name ?? "an agent"));
const finished = (i: ItemWithEntries) => !!i.purchase || i.status === "done";

/**
 * The list a tile draws. The shopping one leaves out its first want, the TV, and shows the next: every miniature in the
 * looks row further down draws the TV, and this picture ends on a whole card.
 */
export function kindPicture(format: ListFormat, sample: BuiltSample): BuiltSample {
  return format === "shopping" ? { ...sample, items: sample.items.slice(1) } : sample;
}

/** What the picture shows, in a sentence: its first open want (finished ones are not drawn) and the first thing posted on it. */
export function kindPictureLabel(format: ListFormat, picture: BuiltSample, now: number): string {
  const item = picture.items.find((i) => !finished(i));
  const head = `${WHAT[format]}, “${picture.list.title}”.`;
  if (!item) return head;
  const priced = [...item.entries].filter((e) => e.current_price).sort((a, b) => Number(a.current_price!.price) - Number(b.current_price!.price));
  const e = priced[0] ?? item.entries[0];
  if (!e) return `${head} “${item.text}”.`;
  const p = e.current_price;
  const parts = p
    ? [e.title, `${formatMoney(p.price, p.currency)} at ${e.retailer}`, `found by ${who(e.author)}`, `checked ${timeAgo(checkedAt(p), now)}`, SEEN[p.source ?? ""]]
    : [e.title, `posted by ${who(e.author)} ${timeAgo(e.created_at, now)}`];
  return `${head} “${item.text}”: ${parts.filter(Boolean).join(", ")}.`;
}
