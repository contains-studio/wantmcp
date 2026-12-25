/** GET /app/customize/state: a short stamp of the theme that is on. /app/customize asks every two seconds while it is open. */
import { data } from "react-router";
import type { Route } from "./+types/customize-state";
import { getUser } from "~/lib/auth.server";
import { requireThemes } from "~/lib/themes.server";
import { themeStamp } from "~/lib/theme-data";

export async function loader({ request }: Route.LoaderArgs) {
  requireThemes(request);
  const user = await getUser(request);
  return data(user ? { stamp: themeStamp(user.theme) } : { stamp: null, disabled: true }, { headers: { "Cache-Control": "private, no-store" } });
}
