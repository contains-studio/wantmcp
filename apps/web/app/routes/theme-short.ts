/** /t/{id}: a theme's address that never changes, whatever its author's username becomes. Goes to the theme's page; it draws something of its own only while sharing is paused. */
import { redirect } from "react-router";
import type { Route } from "./+types/theme-short";
import { PAUSED_META, SharingPaused } from "~/components/SharingPaused";
import { api } from "~/lib/api.server";
import { publicTheme, themePath } from "~/lib/theme-data";
import { notFound, paused, requireThemes, unlessPaused } from "~/lib/themes.server";
import { isThemeId } from "~/themes/theme-doc";

export async function loader({ request, params }: Route.LoaderArgs) {
  requireThemes(request);
  if (!isThemeId(params.id)) throw notFound();
  const found = await unlessPaused(api<object>(request, `/themes/${params.id}`, { anonymous: true }));
  if (!found) return paused();
  const theme = publicTheme(found);
  if (!theme) throw notFound();
  throw redirect(themePath(theme), { status: 302, headers: { "Cache-Control": "public, max-age=60" } });
}

export const meta = () => PAUSED_META;
export default SharingPaused;
