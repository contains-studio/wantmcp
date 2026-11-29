import { useFetcher } from "react-router";
import { agentMark, markStyle } from "~/lib/brands";

/**
 * One row of who can work on a list, the same shape for a person and an agent (owner, 25 Nov 2026: agents "more visual
 * like we do with a human"): a mark, a name, one quiet line of facts, and at most one quiet action at the end.
 */
export function AccessRow({ mark, name, meta, action }: { mark: React.ReactNode; name: React.ReactNode; meta: React.ReactNode; action?: React.ReactNode }) {
  return (
    <li className="access-row">
      <span className="access-mark" aria-hidden="true">
        {mark}
      </span>
      <div className="min-w-0 flex-1">
        {/* Whole, wrapping: in Sharing the address is what the owner checks (owner via review, 26 Nov 2026). */}
        <p className="access-name font-semibold">{name}</p>
        <p className="text-[0.8rem] text-ink-3">{meta}</p>
      </div>
      {action}
    </li>
  );
}

/** A person's mark: the same glyph people carry elsewhere (ActorTag). */
export function PersonMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="5.5" r="3" fill="currentColor" />
      <path d="M2.5 14c.6-3 2.9-4.5 5.5-4.5s4.9 1.5 5.5 4.5" fill="currentColor" />
    </svg>
  );
}

/** An agent's mark: its app's logo when we know it, else its initial. */
export function AgentMark({ name }: { name: string }) {
  const m = agentMark(name);
  if (!m) return <span className="text-[0.85rem] font-semibold">{name.slice(0, 1).toUpperCase()}</span>;
  return (
    <>
      <img src={m.light} alt="" width={20} height={20} className={m.dark ? "brand-logo-light" : ""} style={markStyle(m)} />
      {m.dark && <img src={m.dark} alt="" width={20} height={20} className="brand-logo-dark" style={markStyle(m)} />}
    </>
  );
}

/**
 * Remove, in two steps without a dialog: "Remove" opens "Remove Claude from this list?" with the button that does it.
 * A details element, so it works without JavaScript; the row goes when the page's data reloads after the action.
 */
export function RemoveInTwoSteps({
  question,
  label = "Remove",
  confirm = "Yes, remove",
  fields,
  who,
  also,
  quiet = false,
}: {
  /** Not a removal (SPEC 31: Make owner, Step down): the same two steps, without the danger colour. */
  quiet?: boolean;
  question: string;
  label?: string;
  confirm?: string;
  fields: Record<string, string>;
  who: string;
  /** A second, quieter choice in the confirm step (SPEC 22: "Disconnect it from all your lists"). */
  also?: { label: string; fields: Record<string, string> };
}) {
  const fetcher = useFetcher<{ ok?: boolean; error?: string }>();
  const busy = fetcher.state !== "idle";
  return (
    <details className="row-remove">
      <summary className="hit textlink-btn text-[0.85rem]">
        <span className={`rr-closed ${quiet ? "text-ink-2" : "text-danger"}`}>
          {label}
          <span className="sr-only"> {who}</span>
        </span>
        <span className="rr-open text-ink-2">Cancel</span>
      </summary>
      <fetcher.Form method="post" className="row-remove-body">
        {Object.entries(fields).map(([k, v]) => (
          <input key={k} type="hidden" name={k} value={v} />
        ))}
        <span className="text-[0.85rem] text-ink-2">{question}</span>
        <button className={`btn btn-sm ${quiet ? "" : "btn-danger"}`} disabled={busy}>
          {busy ? (quiet ? "Saving…" : "Removing…") : confirm}
        </button>
        {fetcher.data?.error && (
          <span className="form-error w-full" role="alert">
            {fetcher.data.error}
          </span>
        )}
      </fetcher.Form>
      {also && (
        // Its own form, so it works without JavaScript and posts only its own fields.
        <fetcher.Form method="post" className="row-remove-also">
          {Object.entries(also.fields).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          <button className="textlink-btn hit text-[0.85rem] text-danger" disabled={busy}>
            {also.label}
          </button>
        </fetcher.Form>
      )}
    </details>
  );
}

/** An email address that may wrap after "@" and each "." on a phone, never cut short. */
export function Email({ value }: { value: string }) {
  const parts = value.split(/(?<=[@.])/);
  return (
    <>
      {parts.map((p, i) => (
        <span key={i}>
          {p}
          {i < parts.length - 1 && <wbr />}
        </span>
      ))}
    </>
  );
}
