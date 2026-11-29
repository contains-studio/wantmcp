/**
 * SPEC 28: reactions, a person's one-tap judgement. On a list with labels, a writer sees them as one compact row of
 * quiet choices on each entry (shopping) or item (tasks, research), the chosen one filled; tapping another replaces
 * it, tapping the chosen one clears it. Other people's show as small text ("Keep · @sam"); a reaction on the other
 * kind of target (set through the API) shows as that text only; a retired one (its label is gone) shows muted.
 * Visitors and signed-out readers see nothing. A plain form post per button: it works without JavaScript.
 */
import { createContext, useContext } from "react";
import { useFetcher } from "react-router";
import type { Reaction } from "~/lib/types";

/** The list's labels and who is looking, for writers on a list with labels; null otherwise (nothing is shown). */
export const ReactionsContext = createContext<{ labels: string[]; me: string } | null>(null);

type Target = { kind: "item" | "entry"; id: string; itemId: string };

/** Who did what, as small text: "Keep · @sam", yours as "you". Retired ones muted. */
function Others({ reactions, me, includeMine }: { reactions: Reaction[]; me: string; includeMine: boolean }) {
  const shown = reactions.filter((r) => includeMine || r.by.handle !== me);
  if (!shown.length) return null;
  return (
    <span className="react-others">
      {shown.map((r, i) => (
        <span key={`${r.by.handle}-${i}`} className={r.retired ? "is-retired" : ""}>
          {i > 0 && <span aria-hidden="true">, </span>}
          {r.choice} · {r.by.handle === me ? "you" : `@${r.by.handle}`}
          {r.retired && <span className="sr-only"> (no longer one of the list's choices)</span>}
        </span>
      ))}
    </span>
  );
}

/**
 * The buttons (where this kind of list reacts) or, elsewhere, the text alone. `buttons` false: only the text, and
 * nothing at all when nobody has reacted.
 */
export function ReactionRow({ target, reactions = [], buttons, label }: { target: Target; reactions?: Reaction[]; buttons: boolean; label: string }) {
  const ctx = useContext(ReactionsContext);
  const f = useFetcher<{ ok?: boolean; error?: string }>({ key: `react-${target.kind}-${target.id}` });
  if (!ctx) return null;
  if (!buttons) {
    return reactions.length ? (
      <p className="react-row is-text">
        <Others reactions={reactions} me={ctx.me} includeMine />
      </p>
    ) : null;
  }
  const mine = reactions.find((r) => r.by.handle === ctx.me) ?? null;
  // What the buttons show: the tap in flight first (no wait for the server), else the person's own, unless retired.
  const pending = f.formData?.get("choice");
  const chosen = pending !== undefined && pending !== null ? String(pending) || null : mine && !mine.retired ? mine.choice : null;
  return (
    <div className="react-row">
      <f.Form method="post">
        <div className="react-choices" role="group" aria-label={label}>
        <input type="hidden" name="intent" value="react" />
        <input type="hidden" name="target_kind" value={target.kind} />
        <input type="hidden" name="target_id" value={target.id} />
        <input type="hidden" name="item_id" value={target.itemId} />
        {ctx.labels.map((l) => {
          const on = chosen === l;
          return (
            // The chosen one again clears it (the empty choice).
            <button key={l} name="choice" value={on ? "" : l} className="react-choice" aria-pressed={on}>
              {l}
            </button>
          );
        })}
        </div>
      </f.Form>
      {mine?.retired && chosen === null && (
        <span className="react-others">
          <span className="is-retired">
            {mine.choice} · you<span className="sr-only"> (no longer one of the list's choices)</span>
          </span>
        </span>
      )}
      <Others reactions={reactions} me={ctx.me} includeMine={false} />
      {f.data?.error && (
        <p className="form-error w-full" role="alert">
          {f.data.error}
        </p>
      )}
    </div>
  );
}

/**
 * On a look whose items are link cards (Board, Heat, Sections), the buttons are in the opened item; the card carries
 * the reaction as a quiet mark: the reader's own ("Yes · you"), else the first other ("Later · @sam"), and how many
 * more. Nothing when nobody has reacted, or for a reader who can't see reactions.
 */
export function ReactionMark({ reactions }: { reactions?: Reaction[] }) {
  const ctx = useContext(ReactionsContext);
  const live = (reactions ?? []).filter((r) => !r.retired);
  if (!ctx || !live.length) return null;
  const first = live.find((r) => r.by.handle === ctx.me) ?? live[0];
  const more = live.length - 1;
  return (
    <span className="react-mark">
      {first.choice} · {first.by.handle === ctx.me ? "you" : `@${first.by.handle}`}
      {more > 0 && ` +${more}`}
    </span>
  );
}
