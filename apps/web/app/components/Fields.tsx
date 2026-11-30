/**
 * SPEC 30.2: custom fields on the web, phase 1. The quiet value line under an item (values only, in the list's field
 * order, joined by "·"), the item's related items, and a card's short line. A list with no fields shows nothing at all.
 */
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useFetcher } from "react-router";
import { fieldName, fieldParts, fitLine, type FieldPart } from "~/lib/fields";
import type { Field, FieldValue } from "~/lib/types";

/**
 * The list's live fields (empty while fields are off, or on a list without any), each item's text by id, the choice
 * field the Board follows (SPEC 30.9 phase 3; null: by status), and whether this person may set values (phase 2).
 */
export type FieldsCtx = { fields: Field[]; textOf: Map<string, string>; groupBy: Field | null; editable: boolean; openSheet: (itemId: string) => void };
export const FieldsContext = createContext<FieldsCtx>({ fields: [], textOf: new Map(), groupBy: null, editable: false, openSheet: () => {} });

/** Where the sheet for an item lives without JavaScript: the list page, with that item's sheet open. */
export const sheetHref = (itemId: string) => `?fields=${encodeURIComponent(itemId)}#fields-sheet`;

type Valued = { id?: string; text?: string; fields?: Record<string, FieldValue>; related?: string[] };

function Parts({ parts, links, restFrom }: { parts: FieldPart[]; links: boolean; restFrom?: number }) {
  return (
    <>
      {parts.map((p, i) => (
        // The "·" ends the value before it, so a wrapped line never starts with one.
        <span key={p.key} className={`field-value ${restFrom !== undefined && i >= restFrom ? "is-rest" : ""}`}>
          {i > 0 && <span className="sr-only">, </span>}
          {links && p.href ? (
            <a href={p.href} target="_blank" rel="noopener noreferrer nofollow ugc" className="link">
              {p.text}
            </a>
          ) : (
            p.text
          )}
          {i < parts.length - 1 && (
            <span aria-hidden="true" className={`field-sep ${restFrom !== undefined && i === restFrom - 1 ? "is-rest" : ""}`}>
              {" ·"}
            </span>
          )}
        </span>
      )).flatMap((el, i) => (i ? [" ", el] : [el]))}
    </>
  );
}

/**
 * The value line on an item. `opened` (an item opened in its panel): every value, wrapping, links live. Otherwise one
 * line: what doesn't fit is "+N", which opens to show the rest (a <details>, so it works without JavaScript).
 */
export function FieldLine({ item, opened }: { item: Valued; opened: boolean }) {
  const { fields, editable, openSheet } = useContext(FieldsContext);
  const parts = fieldParts(fields, item.fields);
  if (!parts.length) return null;
  // SPEC 30.2 phase 2: for people who write the list, the line itself is what they tap to change the values (one
  // sheet, a row per field). Plain text then; the sheet's link row opens the link.
  if (editable && item.id) {
    const { shown, more } = opened ? { shown: parts, more: 0 } : fitLine(parts);
    // One sheet for the whole list (ListView), filled for this item: a link, so it works without JavaScript too.
    const id = item.id;
    return (
      <a
        href={sheetHref(id)}
        aria-haspopup="dialog"
        className={`field-line field-tap ${opened ? "is-full" : ""}`}
        onClick={(e) => {
          e.preventDefault();
          openSheet(id);
        }}
      >
        <Parts parts={shown} links={false} />
        {more > 0 && <span className="field-more"> +{more}</span>}
        <span className="sr-only">. Change the values</span>
      </a>
    );
  }
  if (opened) {
    return (
      <p className="field-line is-full">
        <Parts parts={parts} links />
      </p>
    );
  }
  const { shown, more } = fitLine(parts);
  if (!more) {
    return (
      <p className="field-line">
        <Parts parts={shown} links />
      </p>
    );
  }
  return (
    // Open, the same line wraps to show every value; the "+N" goes. (Plain text: nothing interactive in a summary.)
    <details className="field-line field-fold">
      <summary>
        <Parts parts={parts} links={false} restFrom={shown.length} />
        <span className="field-more">
          {" "}+{more}
          <span className="sr-only"> more</span>
        </span>
      </summary>
    </details>
  );
}

/** A card's line (Board, Sections, Heat): at most `max` values, then "+N". Plain text: the whole card is the link. */
export function CardFields({ item, max = 2, budget = 32, omit }: { item: Valued; max?: number; budget?: number; omit?: string }) {
  const { fields } = useContext(FieldsContext);
  // Grouped by a field, a card in its column doesn't say that label again.
  const parts = fieldParts(omit ? fields.filter((f) => f.key !== omit) : fields, item.fields);
  if (!parts.length) return null;
  const { shown, more } = fitLine(parts, budget, max);
  return (
    <span className="ix-fields">
      {shown.map((p) => p.text).join(" · ")}
      {more > 0 && <span className="field-more"> +{more}</span>}
    </span>
  );
}

/** SPEC 30.11: the items this one is linked to, by their text, each opening that item. */
export function RelatedItems({ item }: { item: Valued }) {
  const { textOf } = useContext(FieldsContext);
  const ids = (item.related ?? []).filter((id) => textOf.has(id));
  if (!ids.length) return null;
  return (
    <p className="field-related">
      <span className="text-ink-3">Related: </span>
      {ids.map((id, i) => (
        <span key={id}>
          {i > 0 && ", "}
          <a href={`#${id}`} className="link">
            {textOf.get(id)}
          </a>
        </span>
      ))}
    </p>
  );
}

/**
 * SPEC 30.2 phase 2: one sheet with a row per field, for the item being changed. A <dialog>: with JavaScript it opens
 * modal (Escape and the backdrop close it, focus stays inside); without, the server renders it open for ?fields=<item>.
 */
export function FieldSheet({ item, onClose, closeHref }: { item: Valued & { id: string; text: string }; onClose: () => void; closeHref: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  // Closing it only to reopen it as modal fires "close": that one is not the person closing it.
  const reopening = useRef(false);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    // Rendered open (no JavaScript yet, or just now): reopen as modal so the page behind can't be reached.
    if (d.open && !d.matches(":modal")) {
      reopening.current = true;
      d.close();
    }
    if (!d.open) d.showModal();
  }, [item.id]);
  return (
    <dialog ref={ref} id="fields-sheet" open className="field-sheet" aria-labelledby="fields-sheet-h" onClose={() => (reopening.current ? (reopening.current = false) : onClose())} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <div className="field-sheet-head">
        {/* Focus lands on the title, not on Close, and not on a field (that would bring up the keyboard). */}
        <h2 id="fields-sheet-h" className="field-sheet-title" tabIndex={-1} autoFocus>
          {item.text}
        </h2>
        <a
          href={closeHref}
          className="textlink-btn hit"
          onClick={(e) => {
            e.preventDefault();
            ref.current?.close();
          }}
        >
          Close
        </a>
      </div>
      <FieldsForm key={item.id} item={item} onDone={() => ref.current?.close()} />
    </dialog>
  );
}

/**
 * The rows: a number with the number keypad, the phone's own date picker, a label field's labels as a row to tap (tap
 * the chosen one again to clear it) with room for a new one, a link to paste. Used by the sheet and by the item's menu
 * (an item with no values yet has no line to tap).
 */
export function FieldsForm({ item, onDone, where = "sheet" }: { item: Valued & { id: string; text: string }; onDone?: () => void; where?: string }) {
  const { fields } = useContext(FieldsContext);
  const fetcher = useFetcher<{ ok?: boolean; error?: string }>();
  const busy = fetcher.state !== "idle";
  const values = item.fields ?? {};
  const [picks, setPicks] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.filter((f) => f.type === "choice").map((f) => [f.key, String(values[f.key] ?? "")])),
  );
  const form = useRef<HTMLFormElement>(null);
  const saved = JSON.stringify(values);
  // The item's values change (saved here, or by an agent): the chips follow them.
  useEffect(() => {
    setPicks(Object.fromEntries(fields.filter((f) => f.type === "choice").map((f) => [f.key, String(values[f.key] ?? "")])));
  }, [saved]);
  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data?.ok) {
      form.current?.querySelectorAll<HTMLInputElement>(".field-new").forEach((i) => (i.value = ""));
      onDone?.();
    }
  }, [fetcher.state, fetcher.data]);
  const fid = (key: string) => `fv-${where}-${item.id}-${key}`;
  return (
    <fetcher.Form method="post" className="field-form" ref={form}>
      <input type="hidden" name="intent" value="set-fields" />
      <input type="hidden" name="item_id" value={item.id} />
      {fields.map((f) => {
        const had = values[f.key] !== undefined && values[f.key] !== null && values[f.key] !== "";
        const name = fieldName(f.key);
        return (
          <div key={f.key} className="field-row-edit">
            <input type="hidden" name={`t:${f.key}`} value={f.type} />
            {had && <input type="hidden" name={`had:${f.key}`} value="1" />}
            {f.type === "choice" ? (
              <fieldset className="grid gap-2">
                <legend className="field-label">{name}</legend>
                <div className="field-chips">
                  {f.options.map((o) => (
                    <label key={o} className="field-chip">
                      <input
                        type="radio"
                        name={`f:${f.key}`}
                        value={o}
                        checked={picks[f.key] === o}
                        onChange={() => {}}
                        onClick={() => setPicks((p) => ({ ...p, [f.key]: p[f.key] === o ? "" : o }))}
                      />
                      <span>{o}</span>
                    </label>
                  ))}
                  <input name={`new:${f.key}`} className="field-new" placeholder="New label" maxLength={24} aria-label={`New label for ${name}`} autoComplete="off" />
                </div>
              </fieldset>
            ) : (
              <div className="grid gap-1">
                <label htmlFor={fid(f.key)} className="field-label">
                  {name}
                </label>
                <div className="flex items-center gap-3">
                  <input
                    id={fid(f.key)}
                    name={`f:${f.key}`}
                    className="input min-w-0 flex-1"
                    defaultValue={had ? String(values[f.key]) : ""}
                    autoComplete="off"
                    {...(f.type === "number"
                      ? { inputMode: "decimal" as const, type: "text" }
                      : f.type === "date"
                        ? { type: "date" }
                        : f.type === "link"
                          ? { type: "url", inputMode: "url" as const, placeholder: "https://" }
                          : { type: "text" })}
                  />
                  {f.type === "link" && had && (
                    <a href={String(values[f.key])} target="_blank" rel="noopener noreferrer nofollow ugc" className="link shrink-0 text-[0.9rem]">
                      Open<span className="sr-only"> {String(values[f.key])}</span>
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}
      {fetcher.data?.error && (
        <p className="form-error" role="alert">
          {fetcher.data.error}
        </p>
      )}
      <button className="btn btn-want w-full sm:w-fit" disabled={busy}>
        {busy ? "Saving…" : "Save"}
      </button>
    </fetcher.Form>
  );
}
