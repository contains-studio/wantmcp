/**
 * POST /__test/theme: what a person's agent would do to their theme, and documents the real API would never serve, for
 * the e2e suite (mock/themes.ts, POST /__themes). GET answers with the page views the mock was sent, word for word. Like /__test/reset it exists only while the app runs against the mock.
 */
import type { Route } from "./+types/test-theme";
import { send } from "~/lib/api.server";
import { apiBaseUrl } from "~/lib/config.server";

const notFound = () => new Response("Not found", { status: 404 });

export async function loader() {
  if (apiBaseUrl() !== "mock") return notFound();
  return send(new Request("http://mock/v1/__visits"));
}

export async function action({ request }: Route.ActionArgs) {
  if (apiBaseUrl() !== "mock") return notFound();
  return send(new Request("http://mock/v1/__themes", { method: "POST", headers: { "content-type": "application/json", "x-sharelist-themes": "on" }, body: await request.text() }));
}
