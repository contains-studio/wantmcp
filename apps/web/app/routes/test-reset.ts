/**
 * POST /__test/reset: the e2e suite's reset of the in-process mock to its seed (mock/api.ts, POST /__reset), so each
 * spec file starts from the same data and a retried test meets what its first try met. It exists only while the app
 * runs against the mock (API_BASE_URL=mock): against the real API it is a 404 like any unknown path, and it never
 * calls the real API.
 */
import { send } from "~/lib/api.server";
import { apiBaseUrl } from "~/lib/config.server";

const notFound = () => new Response("Not found", { status: 404 });

export async function loader() {
  return notFound();
}

export async function action() {
  if (apiBaseUrl() !== "mock") return notFound();
  const res = await send(new Request("http://mock/v1/__reset", { method: "POST" }));
  return new Response(null, { status: res.ok ? 204 : 500 });
}
