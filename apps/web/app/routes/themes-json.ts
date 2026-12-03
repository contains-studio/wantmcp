import type { Route } from "./+types/themes-json";
import { siteOrigin } from "~/lib/config.server";
import { themeCatalogueJson } from "~/themes/tokens.server";

/** /themes.json: machine-readable index of templates, occasions, presets, account palettes, and custom seed syntax. */
export function loader({ request }: Route.LoaderArgs) {
  return Response.json(themeCatalogueJson(siteOrigin(request)), {
    headers: {
      "cache-control": "public, max-age=300, s-maxage=3600",
      "access-control-allow-origin": "*",
    },
  });
}
