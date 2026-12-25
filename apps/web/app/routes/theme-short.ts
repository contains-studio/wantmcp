/** /t/{id}: a theme's address that never changes, whatever its author's username becomes. Goes to the theme's page; it draws something of its own only when there is no theme to go to. */
import { redirect } from "react-router";
import { createElement } from "react";
import type { Route } from "./+types/theme-short";
import { PAUSED_META, SharingPaused } from "~/components/SharingPaused";
import { GONE_META, ThemeGone } from "~/components/ThemeGone";
import { themePath } from "~/lib/theme-data";
import { gone, paused, requireThemes, sharedTheme } from "~/lib/themes.server";
import { isThemeId } from "~/themes/theme-doc";

export async function loader({ request, params }: Route.LoaderArgs) {
  requireThemes(request);
  const theme = isThemeId(params.id) ? await sharedTheme(request, `/themes/${params.id}`) : "gone";
  if (theme === "gone") return gone();
  if (theme === "paused") return paused();
  throw redirect(themePath(theme), { status: 302, headers: { "Cache-Control": "public, max-age=60" } });
}

export const meta = ({ loaderData }: Route.MetaArgs) => (loaderData?.paused ? PAUSED_META : GONE_META);
export default function ThemeShort({ loaderData }: Route.ComponentProps) {
  return createElement(loaderData.paused ? SharingPaused : ThemeGone);
}
