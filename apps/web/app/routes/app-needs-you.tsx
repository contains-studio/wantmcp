/**
 * Needs you (owner, 29 Nov 2026; SPEC 32): everything waiting on the person, one card at a time. See
 * components/NeedsYou.tsx for the card. Here: the stack, calm kind filters (?kind=), eager next-card media prefetch,
 * and desktop single-keystroke triage (1–6, a, r, d, s, u/z, w, o, ?). An answer takes its card away at once and is
 * held for 5 seconds with Undo, then sent; sends go one at a time, and one the server refuses brings its card back
 * with the server's words. Skip puts a card at the end. Without JavaScript: one card per page (?kind= and ?at= after
 * a skip), each action a form post that comes back to the next card.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { data, Link, useFetcher, useNavigate, useNavigation, useRevalidator, useSearchParams } from "react-router";
import type { Route } from "./+types/app-needs-you";
import { api } from "~/lib/api.server";
import { requireUser } from "~/lib/auth.server";
import { handleWriterIntent } from "~/lib/intents.server";
import { afterChange } from "~/lib/prg.server";
import { routinesOn } from "~/lib/routines";
import { myExaKey, ROUTINE_INTENTS, routineAction } from "~/lib/routines.server";
import { assertSameOrigin } from "~/lib/session.server";
import type { NeedsYouCard, NeedsYouKind, NeedsYouPage } from "~/lib/types";
import { ForYou, hasForYou, type ForYouData } from "~/components/ForYou";
import { ViewSwitch } from "./app";
import {
  cardOpenHref,
  isEditableTarget,
  NeedsYouCardView,
  noticeDismissAction,
  noticeOpenHref,
  primaryAcceptAction,
  questionOptionAction,
  type CardAction,
  type NeedsYouCardHandle,
} from "~/components/NeedsYou";

export function meta() {
  return [{ title: "Needs you · ShareList" }, { name: "robots", content: "noindex" }];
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
type PendingAction = { card: NeedsYouCard; action: CardAction };
type KindFilter = "all" | NeedsYouKind;

const KIND_TABS: ReadonlyArray<{ key: NeedsYouKind; label: string; empty: string }> = [
  { key: "question", label: "Questions", empty: "No questions left." },
  { key: "suggestion", label: "Suggestions", empty: "No suggestions left." },
  { key: "held_item", label: "Held", empty: "No held items left." },
  { key: "notice", label: "Notices", empty: "No notices left." },
];

const SHORTCUT_ITEMS: ReadonlyArray<{ keys: string[]; label: string }> = [
  { keys: ["1", "6"], label: "Pick an answer" },
  { keys: ["W"], label: "Write an answer" },
  { keys: ["A"], label: "Add or accept" },
  { keys: ["R"], label: "Reject (press twice)" },
  { keys: ["D"], label: "Dismiss notice" },
  { keys: ["S"], label: "Skip for now" },
  { keys: ["U", "Z"], label: "Undo" },
  { keys: ["O"], label: "Open in list" },
  { keys: ["?"], label: "Toggle shortcuts" },
];

function parseKindFilter(raw: string | null): KindFilter {
  if (raw === "question" || raw === "suggestion" || raw === "held_item" || raw === "notice") return raw;
  return "all";
}

function buildSkipHref(activeKind: KindFilter, nextAt: number): string {
  const sp = new URLSearchParams();
  if (activeKind !== "all") sp.set("kind", activeKind);
  if (nextAt > 0) sp.set("at", String(nextAt));
  const qs = sp.toString();
  return qs ? `?${qs}` : "/app/needs-you";
}

export default function NeedsYou({ loaderData }: Route.ComponentProps) {
  const { page, blockedForYou } = loaderData;
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const navigation = useNavigation();
  // Cards taken off (answered, held or sent) and cards skipped to the end, on this visit.
  const [gone, setGone] = useState<Set<string>>(() => new Set());
  const goneRef = useRef<Set<string>>(new Set());
  const [skipped, setSkipped] = useState<string[]>([]);
  const [held, setHeld] = useState<PendingAction | null>(null);
  const [queue, setQueue] = useState<PendingAction[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(0);
  const [doneByKind, setDoneByKind] = useState<Record<NeedsYouKind, number>>({
    question: 0,
    suggestion: 0,
    held_item: 0,
    notice: 0,
  });
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [prefetched, setPrefetched] = useState<Record<string, NeedsYouCard>>({});
  const prefetchedIdsRef = useRef<Set<string>>(new Set());
  const cardControlRef = useRef<NeedsYouCardHandle | null>(null);
  const timer = useRef(0);
  const heldRef = useRef<PendingAction | null>(null);
  const queueRef = useRef<PendingAction[]>([]);
  const mountedRef = useRef(true);
  const sender = useFetcher<{ ok?: boolean; error?: string; message?: string }>();
  const sending = useRef<NeedsYouCard | null>(null);
  // Totals when the visit began, so "3 of 9" counts up as cards are answered.
  const [startTotal] = useState(page.counts.total);
  const [startByKind] = useState<Record<NeedsYouKind, number>>(() => ({
    question: page.counts.question,
    suggestion: page.counts.suggestion,
    held_item: page.counts.held_item,
    notice: page.counts.notice,
  }));

  const activeKind = parseKindFilter(params.get("kind"));

  const order = [...page.cards.filter((c) => !skipped.includes(c.id)), ...skipped.map((id) => page.cards.find((c) => c.id === id)!).filter(Boolean)];
  const allLeft = order.filter((c) => !gone.has(c.id));
  const left = activeKind === "all" ? allLeft : allLeft.filter((c) => c.kind === activeKind);

  // Live per-kind counts derived from page.counts minus cards still in page.cards that are locally gone.
  const goneInPageByKind: Record<NeedsYouKind, number> = { question: 0, suggestion: 0, held_item: 0, notice: 0 };
  let goneInPageTotal = 0;
  for (const c of page.cards) {
    if (gone.has(c.id)) {
      goneInPageByKind[c.kind]++;
      goneInPageTotal++;
    }
  }
  const counts = {
    total: Math.max(0, page.counts.total - goneInPageTotal),
    question: Math.max(0, page.counts.question - goneInPageByKind.question),
    suggestion: Math.max(0, page.counts.suggestion - goneInPageByKind.suggestion),
    held_item: Math.max(0, page.counts.held_item - goneInPageByKind.held_item),
    notice: Math.max(0, page.counts.notice - goneInPageByKind.notice),
  };
  const visibleKinds = KIND_TABS.filter((k) => counts[k.key] > 0);
  const showFilters = visibleKinds.length > 1 || activeKind !== "all";

  // Without JavaScript, ?at= is the card after the ones skipped.
  const at = Math.min(Math.max(0, Number(params.get("at") ?? 0) || 0), Math.max(left.length - 1, 0));
  const rawCard = left[at];
  const rawNext = left[at + 1];
  const card = rawCard ? (prefetched[rawCard.id] ?? rawCard) : undefined;
  const nextCard = rawNext ? (prefetched[rawNext.id] ?? rawNext) : undefined;

  const position = activeKind === "all" ? done + 1 : doneByKind[activeKind] + 1;
  const total =
    activeKind === "all"
      ? Math.max(startTotal, done + allLeft.length)
      : Math.max(startByKind[activeKind], doneByKind[activeKind] + left.length);

  // Deduplicated full-card loader for both the current card (if jumped to directly) and eager prefetch of left[at + 1].
  const ensureFullCard = useCallback((target: NeedsYouCard | undefined) => {
    if (!target) return;
    if (target.media_count <= target.media.length) return;
    const id = target.id;
    if (prefetchedIdsRef.current.has(id)) return;
    prefetchedIdsRef.current.add(id);
    void fetch(`/app/needs-you/card/${encodeURIComponent(id)}`, {
      credentials: "same-origin",
      headers: { accept: "application/json" },
    })
      .then((res) => (res.ok ? (res.json() as Promise<{ card: NeedsYouCard | null }>) : null))
      .then((payload) => {
        if (!mountedRef.current) return;
        if (payload?.card) {
          setPrefetched((prev) => ({ ...prev, [id]: payload.card! }));
        } else {
          prefetchedIdsRef.current.delete(id);
        }
      })
      .catch(() => {
        prefetchedIdsRef.current.delete(id);
      });
  }, []);

  useEffect(() => {
    ensureFullCard(rawCard);
    ensureFullCard(rawNext);
  }, [ensureFullCard, rawCard?.id, rawCard?.media.length, rawCard?.media_count, rawNext?.id, rawNext?.media.length, rawNext?.media_count]);

  // Send what was held: one at a time.
  const enqueue = useCallback((h: PendingAction) => {
    const next = [...queueRef.current, h];
    queueRef.current = next;
    setQueue(next);
  }, []);

  const flushPending = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = 0;
    const pending: PendingAction[] = [...queueRef.current, ...(heldRef.current ? [heldRef.current] : [])];
    if (pending.length === 0) return;
    queueRef.current = [];
    heldRef.current = null;
    if (mountedRef.current) {
      setQueue([]);
      setHeld(null);
    }
    for (const item of pending) {
      const body = new URLSearchParams(item.action.fields);
      const sent = typeof navigator !== "undefined" && navigator.sendBeacon?.("/app/needs-you", body);
      if (!sent) {
        void fetch("/app/needs-you", {
          method: "POST",
          body,
          keepalive: true,
          credentials: "same-origin",
        }).catch(() => {});
      }
    }
  }, []);

  useEffect(() => {
    if (sender.state !== "idle") return;
    if (sending.current && sender.data) {
      const c = sending.current;
      sending.current = null;
      if (sender.data.error) {
        // Refused: the card comes back, with the server's words.
        setError(sender.data.error);
        setDone((n) => Math.max(0, n - 1));
        setDoneByKind((prev) => ({ ...prev, [c.kind]: Math.max(0, prev[c.kind] - 1) }));
        goneRef.current.delete(c.id);
        setGone((g) => {
          const n = new Set(g);
          n.delete(c.id);
          return n;
        });
      }
    }
    const next = queueRef.current[0];
    if (!next) return;
    const rest = queueRef.current.slice(1);
    queueRef.current = rest;
    setQueue(rest);
    sending.current = next.card;
    sender.submit(next.action.fields, { method: "post", action: "/app/needs-you" });
  }, [sender.state, sender.data, queue]);

  const act = useCallback(
    (c: NeedsYouCard, action: CardAction) => {
      if (goneRef.current.has(c.id)) return;
      goneRef.current.add(c.id);
      setError(null);
      // A second answer sends the first at once.
      if (heldRef.current) {
        clearTimeout(timer.current);
        timer.current = 0;
        const prev = heldRef.current;
        heldRef.current = null;
        enqueue(prev);
      }
      setGone((g) => new Set(g).add(c.id));
      setDone((n) => n + 1);
      setDoneByKind((prev) => ({ ...prev, [c.kind]: prev[c.kind] + 1 }));
      const h: PendingAction = { card: c, action };
      heldRef.current = h;
      setHeld(h);
      timer.current = window.setTimeout(() => {
        timer.current = 0;
        if (heldRef.current !== h) return;
        heldRef.current = null;
        if (mountedRef.current) setHeld(null);
        enqueue(h);
      }, HOLD_MS);
    },
    [enqueue],
  );

  const undo = useCallback(() => {
    const h = heldRef.current;
    if (!h) return;
    clearTimeout(timer.current);
    timer.current = 0;
    heldRef.current = null;
    goneRef.current.delete(h.card.id);
    setGone((g) => {
      const n = new Set(g);
      n.delete(h.card.id);
      return n;
    });
    setDone((n) => Math.max(0, n - 1));
    setDoneByKind((prev) => ({ ...prev, [h.card.kind]: Math.max(0, prev[h.card.kind] - 1) }));
    setHeld(null);
  }, []);

  const skipCurrent = useCallback(() => {
    if (!card || left.length <= 1) return;
    setSkipped((s) => [...s.filter((x) => x !== card.id), card.id]);
  }, [card, left.length]);

  // Desktop keyboard triage: ignored while typing in inputs/textareas/selects/contenteditable, with modifiers, or in a modal dialog.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.repeat) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableTarget(event.target) || isEditableTarget(document.activeElement)) return;
      if (document.querySelector("dialog[open]")) return;

      if (event.key === "?") {
        event.preventDefault();
        setShowShortcuts((v) => !v);
        return;
      }
      if (event.key === "Escape") {
        if (showShortcuts) {
          event.preventDefault();
          setShowShortcuts(false);
          return;
        }
        if (cardControlRef.current?.disarmReject()) {
          event.preventDefault();
        }
        return;
      }
      if (event.shiftKey) return;

      const key = event.key.toLowerCase();
      if (key === "u" || key === "z") {
        if (heldRef.current) {
          event.preventDefault();
          undo();
        }
        return;
      }

      if (!card) return;

      if (key >= "1" && key <= "6") {
        if (card.kind !== "question") return;
        const opt = card.question.options[Number(key) - 1];
        if (opt !== undefined) {
          event.preventDefault();
          act(card, questionOptionAction(card, opt));
        }
        return;
      }

      if (key === "a") {
        const acceptAction = primaryAcceptAction(card);
        if (acceptAction) {
          event.preventDefault();
          act(card, acceptAction);
        }
        return;
      }

      if (key === "r") {
        if (card.kind === "suggestion" || card.kind === "held_item") {
          event.preventDefault();
          cardControlRef.current?.triggerReject();
        }
        return;
      }

      if (key === "d") {
        const dismissAction = noticeDismissAction(card);
        if (dismissAction) {
          event.preventDefault();
          act(card, dismissAction);
        }
        return;
      }

      if (key === "s") {
        if (left.length > 1) {
          event.preventDefault();
          skipCurrent();
        }
        return;
      }

      if (key === "w") {
        if (card.kind === "question") {
          event.preventDefault();
          cardControlRef.current?.focusWrite();
        }
        return;
      }

      if (key === "o") {
        event.preventDefault();
        if (card.kind === "notice") {
          flushPending();
          window.location.assign(noticeOpenHref(card));
        } else {
          navigate(cardOpenHref(card));
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [act, card, flushPending, left.length, navigate, showShortcuts, skipCurrent, undo]);

  // Leaving the page (tab close/reload, client navigation, or unmount) sends everything held or queued.
  useEffect(() => {
    window.addEventListener("pagehide", flushPending);
    return () => window.removeEventListener("pagehide", flushPending);
  }, [flushPending]);
  useEffect(() => {
    if (navigation.state === "loading" && navigation.location?.pathname !== "/app/needs-you") {
      flushPending();
    }
  }, [navigation.state, navigation.location?.pathname, flushPending]);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      flushPending();
    };
  }, [flushPending]);
  // Everything answered and sent: read again (a second page, or cards that arrived meanwhile).
  useEffect(() => {
    if (!allLeft.length && !held && queue.length === 0 && sender.state === "idle" && page.next_cursor) revalidator.revalidate();
  }, [allLeft.length, held, queue.length, sender.state]);

  const activeTabMeta = activeKind === "all" ? null : KIND_TABS.find((t) => t.key === activeKind) ?? null;

  return (
    <div className="bg-sunk">
      <div className="needs-page mx-auto grid w-full max-w-[47.5rem] gap-4 px-4 pt-4 pb-6 sm:pt-8">
        {/* The page's one level-one heading; the tab says it on screen. */}
        <h1 className="sr-only">Needs you</h1>
        <ViewSwitch current="needs" needsCount={allLeft.length} />
        {showFilters && (
          <nav className="ny-filters" aria-label="Filter by kind">
            <Link to="/app/needs-you" className="ny-filter" aria-current={activeKind === "all" ? "page" : undefined}>
              <span>All</span>
              <span className="ny-filter-count">{counts.total}</span>
            </Link>
            {visibleKinds.map((tab) => (
              <Link
                key={tab.key}
                to={`/app/needs-you?kind=${tab.key}`}
                className="ny-filter"
                aria-current={activeKind === tab.key ? "page" : undefined}
              >
                <span>{tab.label}</span>
                <span className="ny-filter-count">{counts[tab.key]}</span>
              </Link>
            ))}
          </nav>
        )}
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
              position={position}
              total={total}
              next={nextCard}
              onAct={(a) => act(card, a)}
              skipHref={left.length > 1 ? buildSkipHref(activeKind, at + 1 < left.length ? at + 1 : 0) : undefined}
              onSkip={left.length > 1 ? skipCurrent : undefined}
              controlRef={cardControlRef}
              mediaManaged
            />
          ) : activeTabMeta && allLeft.length > 0 ? (
            <div className="needs-empty grid justify-items-center gap-3">
              <p>{activeTabMeta.empty}</p>
              <Link to="/app/needs-you" className="btn btn-sm">
                Show all ({counts.total})
              </Link>
            </div>
          ) : !hasForYou(blockedForYou) ? (
            <p className="needs-empty">Nothing needs you.</p>
          ) : null}
        </div>
        {(card || showShortcuts) && (
          <div className="ny-keys-wrap">
            <button
              type="button"
              className="ny-keys-toggle"
              aria-expanded={showShortcuts}
              aria-controls="ny-shortcuts-panel"
              onClick={() => setShowShortcuts((v) => !v)}
            >
              <kbd className="ny-kbd" aria-hidden="true">
                ?
              </kbd>
              <span>Shortcuts</span>
            </button>
            {showShortcuts && (
              <section id="ny-shortcuts-panel" className="ny-shortcuts" aria-label="Keyboard shortcuts">
                <dl className="ny-shortcuts-grid">
                  {SHORTCUT_ITEMS.map((item) => (
                    <div key={item.label} className="ny-shortcut-row">
                      <dt className="ny-shortcut-keys">
                        {item.keys.length === 2 && item.keys[0] === "1" ? (
                          <>
                            <kbd className="ny-kbd">1</kbd>
                            <span aria-hidden="true">–</span>
                            <kbd className="ny-kbd">6</kbd>
                          </>
                        ) : (
                          item.keys.map((k, idx) => (
                            <span key={k} className="inline-flex items-center gap-1">
                              {idx > 0 && <span aria-hidden="true">/</span>}
                              <kbd className="ny-kbd">{k}</kbd>
                            </span>
                          ))
                        )}
                      </dt>
                      <dd>{item.label}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
          </div>
        )}
        {held && (
          <div className="ny-undo" role="status">
            <span>{held.action.done}.</span>
            <button type="button" className="btn btn-sm" onClick={undo}>
              <span>Undo</span>
              <kbd className="ny-kbd" aria-hidden="true">
                Z
              </kbd>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
