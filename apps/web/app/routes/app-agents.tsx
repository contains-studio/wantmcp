/**
 * /app/agents: entry point for the Agents pillar (Connect | Preferences | Routines).
 * Newcomers with no connected agents go straight to /connect; everyone else lands on /app/preferences.
 */
import { redirect } from "react-router";
import type { Route } from "./+types/app-agents";
import { api } from "~/lib/api.server";
import { requireUser } from "~/lib/auth.server";
import type { AgentInfo } from "~/lib/types";

export async function loader({ request }: Route.LoaderArgs) {
  await requireUser(request);
  const agents = await api<AgentInfo[]>(request, "/me/agents").catch(() => [] as AgentInfo[]);
  return redirect(agents.length === 0 ? "/connect" : "/app/preferences");
}
