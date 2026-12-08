import { redirect } from "react-router";
import type { Route } from "./+types/app-notion-oauth-callback";
import { ApiError } from "~/lib/api.server";
import { requireUser } from "~/lib/auth.server";
import { exchangeNotionOAuth } from "~/lib/notion.server";

export async function loader({ request }: Route.LoaderArgs) {
  await requireUser(request);
  const url = new URL(request.url);
  const oauthErr = url.searchParams.get("error");
  if (oauthErr) {
    const desc = url.searchParams.get("error_description") || "Notion sign-in was canceled.";
    return redirect(`/app/account?notion_error=${encodeURIComponent(desc)}#notion`, {
      headers: { "Cache-Control": "private, no-store" },
    });
  }
  const code = url.searchParams.get("code")?.trim() ?? "";
  const state = url.searchParams.get("state")?.trim() ?? "";
  if (!code || !state) {
    return redirect(`/app/account?notion_error=${encodeURIComponent("Missing Notion authorization code or state.")}#notion`, {
      headers: { "Cache-Control": "private, no-store" },
    });
  }
  try {
    await exchangeNotionOAuth(request, code, state);
    return redirect("/app/account?notion=connected#notion", {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (err) {
    const msg = err instanceof ApiError ? err.message : "Could not complete Notion sign-in.";
    return redirect(`/app/account?notion_error=${encodeURIComponent(msg)}#notion`, {
      headers: { "Cache-Control": "private, no-store" },
    });
  }
}

export default function NotionOAuthCallback() {
  return null;
}
