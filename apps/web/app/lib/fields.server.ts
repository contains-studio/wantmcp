import { api } from "./api.server";
import { apiBaseUrl } from "./config.server";

let launchedSeen: { at: number; on: boolean } | null = null;
/**
 * SPEC 30.14: whether custom fields are launched for everyone, for a reader who isn't signed in (a signed-in reader
 * has GET /me's `fields`): GET /v1/health's `fields_launched`, which follows the launch switch only. Absent, or the
 * server unreachable: not launched. Remembered for a minute per isolate against the real API; never against the mock,
 * whose switch tests set per request.
 */
export async function fieldsLaunched(request: Request): Promise<boolean> {
  const mock = apiBaseUrl() === "mock";
  if (!mock && launchedSeen && Date.now() - launchedSeen.at < 60_000) return launchedSeen.on;
  const on = await api<{ fields_launched?: boolean }>(request, "/health", { anonymous: true })
    .then((h) => h.fields_launched === true)
    .catch(() => false);
  if (!mock) launchedSeen = { at: Date.now(), on };
  return on;
}
