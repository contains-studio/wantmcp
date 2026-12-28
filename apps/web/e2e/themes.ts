import { expect, type APIResponse, type Browser, type BrowserContext, type Page } from "@playwright/test";

/** What the specs about account themes share (your-theme.spec.ts, customize.spec.ts). */
export const CHECK = { "x-sharelist-check": "1" };
export const ON = { ...CHECK, "x-sharelist-themes": "on" };

export const GARDEN = "/u/brave-heron-1207/midnight-garden";
export const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
export const LISBON = { light: { paper: "#eef2f4", ink: "#1d2b36", accent: "#a2542b" }, dark: { paper: "#141c23", ink: "#e6edf2", accent: "#f0a878" }, type: { display: "serif" }, shape: { radius: "round", card: "flat" } };
export const DUSK = { light: { paper: "#f7ecf2", ink: "#2b1722", accent: "#9c2f63" } };

/** What the person's agent (or a server gone wrong) does to their themes: mock/themes.ts, POST /__themes. */
export async function agentDoes(page: Page, email: string, what: Record<string, unknown>) {
  const res = await page.request.post("/__test/theme", { data: { email, ...what } });
  expect(res.ok(), await res.text()).toBe(true);
  return (await res.json()) as { id: string };
}
/** The <html> tag exactly as the server sent it. */
export const htmlTag = async (res: APIResponse) => /<html[^>]*>/.exec(await res.text())![0];
export const serverTag = async (page: Page, path: string) => htmlTag(await page.request.get(path, { headers: { accept: "text/html" } }));
export const themeCookie = async (c: BrowserContext) => (await c.cookies()).find((k) => k.name === "sl_theme_id")?.value;
export const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
export const withoutScripts = async (browser: Browser) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, extraHTTPHeaders: ON });
  return { ctx, page: await ctx.newPage() };
};
export const prompt = (page: Page) => page.locator('[aria-label="Prompt for your agent"]');
export const card = (page: Page, name: string) => page.locator(`[data-theme-card="${name}"]`);
