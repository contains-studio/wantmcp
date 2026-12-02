import { StickerHeading } from "~/components/Sticker";
/**
 * /app/routines/:id/state: a routine's learned memory, loaded by RoutineMemory's fold with a fetcher, and reachable
 * directly as a full page without JavaScript. Gated on routinesOn(user)?.stateful === true (404 otherwise).
 */
import { data, Link, useActionData } from "react-router";
import type { Route } from "./+types/app-routine-state";
import { RoutineMemoryPanel, type RoutineStatePayload } from "~/components/RoutineMemory";
import { api, apiOptional, toRouteError } from "~/lib/api.server";
import { requireUser } from "~/lib/auth.server";
import { afterChange } from "~/lib/prg.server";
import { routinesOn } from "~/lib/routines";
import { routineAction, type RoutineResult } from "~/lib/routines.server";
import { assertSameOrigin } from "~/lib/session.server";
import type { ListDetail, Routine, RoutineStateView } from "~/lib/types";

export function meta() {
  return [{ title: "What this routine remembers · The Want MCP" }, { name: "robots", content: "noindex" }];
}

const STATE_INTENTS = new Set(["routine-state-unrule", "routine-state-reset", "routine-item-resume"]);

export async function loader({ request, params }: Route.LoaderArgs) {
  const user = await requireUser(request);
  if (!routinesOn(user)?.stateful) throw new Response("Not found", { status: 404 });
  let state: RoutineStateView;
  let mine: { data: Array<Routine & { list?: { id: string; title: string } | null }> };
  try {
    [state, mine] = await Promise.all([
      api<RoutineStateView>(request, `/routines/${encodeURIComponent(params.id)}/state`),
      api<{ data: Array<Routine & { list?: { id: string; title: string } | null }> }>(request, "/me/routines"),
    ]);
  } catch (err) {
    toRouteError(err);
  }
  const routine = mine.data.find((r) => r.id === params.id);
  const listId = routine?.list_id ?? null;
  let items: Record<string, string> = {};
  if (listId) {
    const list = await apiOptional<ListDetail>(request, `/lists/${encodeURIComponent(listId)}`).catch(() => null);
    if (list) items = Object.fromEntries(list.items.map((i) => [i.id, i.text]));
  }
  const payload: RoutineStatePayload = {
    state,
    routineName: routine?.name ?? null,
    listId,
    listTitle: routine?.list?.title ?? null,
    items,
  };
  return data(payload, { headers: { "Cache-Control": "private, no-store" } });
}

export async function action({ request, params }: Route.ActionArgs) {
  assertSameOrigin(request);
  const user = await requireUser(request);
  if (!routinesOn(user)?.stateful) throw new Response("Not found", { status: 404 });
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  if (!STATE_INTENTS.has(intent)) return data<RoutineResult>({ intent, error: "Unknown action" }, 400);
  if (!form.get("routine_id")) form.set("routine_id", params.id);
  return afterChange(request, await routineAction(request, form));
}

export default function RoutineStatePage({ loaderData }: Route.ComponentProps) {
  const actionData = useActionData<RoutineResult>();
  return (
    <div className="bg-sunk">
      <div className="mx-auto grid w-full max-w-[47.5rem] gap-4 px-4 pt-8 pb-16 sm:pt-10">
        <Link to="/app/routines" className="link tap-44 inline-block w-fit text-[0.9rem] text-ink-3">
          ← Routines
        </Link>
        <StickerHeading sticker="agent-checks" className="text-[1.75rem] font-semibold tracking-[-0.02em]">What this routine remembers</StickerHeading>
        {loaderData.routineName && (
          <p className="-mt-2 text-ink-2">
            {loaderData.routineName}
            {loaderData.listTitle && <> · {loaderData.listTitle}</>}
          </p>
        )}
        <div className="card p-4 sm:p-5">
          <RoutineMemoryPanel data={loaderData} result={actionData} headingLevel="h2" />
        </div>
      </div>
    </div>
  );
}
