/**
 * Needs you (owner, 29 Nov 2026; SPEC 32): everything waiting on the person, one card at a time. See
 * components/NeedsYou.tsx for the card. Here: the stack. An answer takes its card away at once and is held for 5
 * seconds with Undo, then sent; sends go one at a time, and one the server refuses brings its card back with the
 * server's words. Skip puts a card at the end. Without JavaScript: one card per page (?at= after a skip), each action a
 * form post that comes back to the next card.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { data, useFetcher, useRevalidator, useSearchParams } from "react-router";
import type { Route } from "./+types/app-needs-you";
import { api } from "~/lib/api.server";
import { requireUser } from "~/lib/auth.server";
import { handleWriterIntent } from "~/lib/intents.server";
import { afterChange } from "~/lib/prg.server";
import { routinesOn } from "~/lib/routines";
import { myExaKey, ROUTINE_INTENTS, routineAction } from "~/lib/routines.server";
import { assertSameOrigin } from "~/lib/session.server";
import type { NeedsYouCard, NeedsYouPage } from "~/lib/types";
import { ForYou, hasForYou, type ForYouData } from "~/components/ForYou";
import { ViewSwitch } from "./app";
import { NeedsYouCardView, type CardAction } from "~/components/NeedsYou";

export function meta() {
  return [{ title: "Needs you · The Want MCP" }, { name: "robots", content: "noindex" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  const [page, blockedForYou] = await Promise.all([
    api<NeedsYouPage>(request, "/me/needs-you", { query: { limit: "50" } }),
    routinesOn(user)
      ? Promise.all([
          api<{ data: ForYouData["blocked"] }>(request, "/me/routines").then((r) => r.data).catch(() => [] as ForYouData["blocked"]),
          myExaKey(request, user),
        ]).then(([mine, key]): ForYouData => ({
          notices: [],
          changes: [],
          blocked: mine.filter(
            (r) => r.blocked && (r.blocked.reason === "unattended" || (r.uses_my_key && ["key_refused", "out_of_credit", "key_missing"].includes(r.blocked.reason))),
          ),
          keyOk: key?.status === "ok",
        }))
      : null,
  ]);
  return data({ page, blockedForYou });
}

export async function action(args: Route.ActionArgs) {
  assertSameOrigin(args.request);
  const form = await args.request.formData();
  const intent = String(form.get("intent") ?? "");
  const result = ROUTINE_INTENTS.has(intent) ? await routineAction(args.request, form) : await handleWriterIntent(args.request, form);
  return afterChange(args.request, result);
}

const HOLD_MS = 5000;

export default function NeedsYou({ loaderData }: Route.ComponentProps) {
  const { page, blockedForYou } = loaderData;
  const [params] = useSearchParams();
  const revalidator = useRevalidator();
  // Cards taken off (answered, held or sent) and cards skipped to the end, on this visit.
  const [gone, setGone] = useState<Set<string>>(() => new Set());
  const [skipped, setSkipped] = useState<string[]>([]);
  const [held, setHeld] = useState<{ card: NeedsYouCard; action: CardAction } | null>(null);
  const [queue, setQueue] = useState<Array<{ card: NeedsYouCard; action: CardAction }>>([]);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(0);
  const timer = useRef(0);
  const sender = useFetcher<{ ok?: boolean; error?: string; message?: string }>();
  const sending = useRef<NeedsYouCard | null>(null);
  // The total when the visit began, so "3 of 9" counts up as cards are answered.
  const [startTotal] = useState(page.counts.total);

  const order = [...page.cards.filter((c) => !skipped.includes(c.id)), ...skipped.map((id) => page.cards.find((c) => c.id === id)!).filter(Boolean)];
  const left = order.filter((c) => !gone.has(c.id));
  // Without JavaScript, ?at= is the card after the ones skipped.
  const at = Math.min(Math.max(0, Number(params.get("at") ?? 0) || 0), Math.max(left.length - 1, 0));
  const card = left[at];
  const total = Math.max(startTotal, done + left.length);

  // Send what was held: one at a time.
  const flush = useCallback((h: { card: NeedsYouCard; action: CardAction }) => setQueue((q) => [...q, h]), []);
  useEffect(() => {
    if (sender.state !== "idle") return;
    if (sending.current && sender.data) {
      const c = sending.current;
      sending.current = null;
      if (sender.data.error) {
        // Refused: the card comes back, with the server's words.
        setError(sender.data.error);
        setDone((n) => Math.max(0, n - 1));
        setGone((g) => {
          const n = new Set(g);
          n.delete(c.id);
          return n;
        });
      }
    }
    const next = queue[0];
    if (!next) return;
    setQueue((q) => q.slice(1));
    sending.current = next.card;
    sender.submit(next.action.fields, { method: "post", action: "/app/needs-you" });
  }, [sender.state, sender.data, queue]);

  const act = (c: NeedsYouCard, action: CardAction) => {
    setError(null);
    // A second answer sends the first at once.
    if (held) {
      clearTimeout(timer.current);
      flush(held);
    }
    setGone((g) => new Set(g).add(c.id));
    setDone((n) => n + 1);
    const h = { card: c, action };
    setHeld(h);
    timer.current = window.setTimeout(() => {
      setHeld(null);
      flush(h);
    }, HOLD_MS);
  };
  const undo = () => {
    if (!held) return;
    clearTimeout(timer.current);
    setGone((g) => {
      const n = new Set(g);
      n.delete(held.card.id);
      return n;
    });
    setDone((n) => Math.max(0, n - 1));
    setHeld(null);
  };
  // Leaving the page sends what is held (Undo is for the moment just after).
  useEffect(() => {
    const out = () => {
      if (!held) return;
      clearTimeout(timer.current);
      navigator.sendBeacon?.("/app/needs-you", new URLSearchParams(held.action.fields));
    };
    window.addEventListener("pagehide", out);
    return () => window.removeEventListener("pagehide", out);
  }, [held]);
  // Everything answered and sent: read again (a second page, or cards that arrived meanwhile).
  useEffect(() => {
    if (!card && !held && queue.length === 0 && sender.state === "idle" && page.next_cursor) revalidator.revalidate();
  }, [card, held, queue.length, sender.state]);

  return (
    <div className="bg-sunk">
      <div className="needs-page mx-auto grid w-full max-w-[47.5rem] gap-4 px-4 pt-4 pb-6 sm:pt-8">
        {/* The page's one level-one heading; the tab says it on screen. */}
        <h1 className="sr-only">Needs you</h1>
        <ViewSwitch current="needs" needsCount={left.length} />
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {hasForYou(blockedForYou) && <ForYou data={blockedForYou} />}
        <div className="ny-stack" aria-live="polite">
          {card ? (
            <NeedsYouCardView
              key={card.id}
              card={card}
              position={done + 1}
              total={total}
              next={left[at + 1]}
              onAct={(a) => act(card, a)}
              skipHref={left.length > 1 ? `?at=${at + 1 < left.length ? at + 1 : 0}` : undefined}
              onSkip={left.length > 1 ? () => setSkipped((s) => [...s.filter((x) => x !== card.id), card.id]) : undefined}
            />
          ) : !hasForYou(blockedForYou) ? (
            <p className="needs-empty">Nothing needs you.</p>
          ) : null}
        </div>
        {held && (
          <div className="ny-undo" role="status">
            <span>{held.action.done}.</span>
            <button type="button" className="btn btn-sm" onClick={undo}>
              Undo
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
