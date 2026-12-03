/** What the extension keeps on this device, in its own storage: the sign-in, and which lists were used last. */
import type { Tokens } from "./auth.ts";
import type { TokenStore } from "./api.ts";

const TOKENS = "tokens";
const RECENT = "recentLists";
/** What a right-click asked for, read once by the popup it opens. */
const PENDING = "pending";

export const tokenStore: TokenStore = {
  async get() {
    return ((await chrome.storage.local.get(TOKENS))[TOKENS] as Tokens | undefined) ?? null;
  },
  async set(t) {
    if (t) await chrome.storage.local.set({ [TOKENS]: t });
    else await chrome.storage.local.remove(TOKENS);
  },
};

export async function recentLists(): Promise<string[]> {
  return ((await chrome.storage.local.get(RECENT))[RECENT] as string[] | undefined) ?? [];
}

export async function useList(id: string): Promise<void> {
  const now = [id, ...(await recentLists()).filter((x) => x !== id)].slice(0, 20);
  await chrome.storage.local.set({ [RECENT]: now });
}

export interface Pending {
  what: "page" | "selection" | "image" | "link";
  tabId: number;
  selection?: string;
  imageUrl?: string;
  linkUrl?: string;
  linkText?: string;
  at: number;
}

export async function setPending(p: Pending): Promise<void> {
  await chrome.storage.session.set({ [PENDING]: p });
}

/** The right-click's request, if it was made in the last minute; cleared once read. */
export async function takePending(): Promise<Pending | null> {
  const fromWorker = (await chrome.runtime.sendMessage({ type: "take-pending" }).catch(() => null)) as Pending | null;
  const stored = (await chrome.storage.session.get(PENDING))[PENDING] as Pending | undefined;
  await chrome.storage.session.remove(PENDING);
  const p = fromWorker ?? stored;
  return p && Date.now() - p.at < 60_000 ? p : null;
}
