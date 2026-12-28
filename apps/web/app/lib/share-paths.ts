// Old links, stored preferences and analytics use the original provider ID.
// Keep the public name independent of that ID and of the desktop install scheme.
export const appSlug = (id: string) => id === "cursor" ? "grok-build" : id;
export const appId = (slug: string | null) => slug === "grok-build" ? "cursor" : slug;
export const appGuide = (id: string) => "/share/" + appSlug(id);

export type PairMode = "mine" | "friends" | "guest";

export function pairPath(pair: { path: string; same: boolean }, swapped = false, mode: PairMode = "mine", cli = false) {
  const query = new URLSearchParams();
  if (swapped && !pair.same) query.set("swap", "1");
  if (mode === "guest") query.set("view", "friend");
  if (mode === "friends") query.set("mode", "friends");
  if (cli) query.set("codex", "terminal");
  return pair.path + (query.size ? "?" + query : "");
}
