/** /t/{id}: a theme's address that never changes, whatever its author's username becomes. Goes to the theme's page. */
import { redirect } from "react-router";
import type { Route } from "./+types/theme-short";
import { api, toRouteError } from "~/lib/api.server";
import { publicTheme, themePath } from "~/lib/theme-data";
import { notFound, requireThemes } from "~/lib/themes.server";
import { isThemeId } from "~/themes/theme-doc";

export async function loader({ request, params }: Route.LoaderArgs) {
  requireThemes(request);
  if (!isThemeId(params.id)) throw notFound();
  const theme = publicTheme(await api<unknown>(request, `/themes/${params.id}`, { anonymous: true }).catch(toRouteError));
  if (!theme) throw notFound();
  return redirect(themePath(theme), { status: 302, headers: { "Cache-Control": "public, max-age=60" } });
}
