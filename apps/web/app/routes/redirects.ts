import { redirect } from "react-router";
import type { Route } from "./+types/redirects";

/** Addresses people type by hand (/account and /settings live under /app), and pages that have moved. */
const TO: Record<string, string> = {
  "/account": "/app/account",
  "/settings": "/app/account",
  "/agents": "/connect",
  "/for/task-list-for-multiple-coding-agents": "/for/task-board-for-ai-agents",
};

export function loader({ request }: Route.LoaderArgs) {
  const path = new URL(request.url).pathname.replace(/\/+$/, "");
  // The looks comparison began at /themes/compare; it is an essay now.
  if (path === "/themes/compare" || path.startsWith("/themes/compare/")) throw redirect("/explorations/redesigning-the-looks", 301);
  throw redirect(TO[path] ?? "/app", 301);
}
