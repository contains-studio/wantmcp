import type { Route } from "./+types/theme-json";
import { siteOrigin } from "~/lib/config.server";
import { themeTokensResponse } from "~/themes/tokens.server";

/** /themes/:slug.json: resolved machine-readable theme tokens (colors, fonts, layout, light/dark) for any list look. */
export function loader({ request, params }: Route.LoaderArgs) {
  return themeTokensResponse(params.slug, request, siteOrigin(request));
}
