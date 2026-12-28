import { useEffect, useState } from "react";
import { useRouteLoaderData } from "react-router";
import type { AccountTheme, ActiveTheme, UserSelf } from "./types";
import { DEFAULT_ICON, type AppIcon } from "./app-icon";
import { defaultCurrency } from "./currency";

/** Present only while account themes are switched on. `on`: the theme drawn instead of a built-in palette. `notice`: why the theme from before signing in isn't on, once. */
export type RootThemes = { on: Pick<ActiveTheme, "id" | "name" | "doc"> | null; guest: boolean; notice?: string };
type RootData = { icon: AppIcon; themes?: RootThemes; user: UserSelf | null; now: number; palette: AccountTheme; theme: "light" | "dark" | "system"; mcpUrl: string; origin: string; sourceUrl?: string | null; guideTag?: string | null };

export function useRootData(): RootData {
  const data = useRouteLoaderData("root") as RootData | undefined;
  return data ?? { icon: DEFAULT_ICON, user: null, now: Date.now(), theme: "system", palette: "stickerbook", mcpUrl: "https://mcp.sharelist.app/mcp", origin: "https://sharelist.app" };
}

/**
 * The currency to suggest in forms and placeholders (app/lib/currency.ts): the hint (an existing
 * price, the item's or the list's prices), else the person's chosen currency, else US dollars.
 */
export function useCurrency(hint?: string | null): string {
  const { user } = useRootData();
  return defaultCurrency([hint], (user as { currency?: string | null } | null)?.currency);
}

export { moneyPlaceholder } from "./currency";

/** The request time from the server, so relative times match between SSR and hydration. */
export function useNow(): number {
  return useRootData().now;
}

/** The MCP URL that asks for sign-in at connect time, for clients that never prompt on first write. */
export function signinUrl(mcpUrl: string): string {
  return `${mcpUrl}${mcpUrl.includes("?") ? "&" : "?"}signin=1`;
}

/**
 * False on the server render and the hydration pass, true after. For text that depends on the visitor's time zone
 * (a weekday): render a zone-free form first so hydration matches, then the visitor's own.
 */
export function useHydrated(): boolean {
  const [h, setH] = useState(false);
  useEffect(() => setH(true), []);
  return h;
}
