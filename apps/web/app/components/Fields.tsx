/**
 * SPEC 30.2: custom fields on the web, phase 1. The quiet value line under an item (values only, in the list's field
 * order, joined by "·"), the item's related items, and a card's short line. A list with no fields shows nothing at all.
 */
import { createContext, useContext } from "react";
import { fieldParts, fitLine, type FieldPart } from "~/lib/fields";
import type { Field, FieldValue } from "~/lib/types";

/** The list's live fields (empty while fields are off, or on a list without any), and each item's text by id. */
export const FieldsContext = createContext<{ fields: Field[]; textOf: Map<string, string> }>({ fields: [], textOf: new Map() });

type Valued = { fields?: Record<string, FieldValue>; related?: string[] };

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
  const { fields } = useContext(FieldsContext);
  const parts = fieldParts(fields, item.fields);
  if (!parts.length) return null;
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
export function CardFields({ item, max = 2, budget = 30 }: { item: Valued; max?: number; budget?: number }) {
  const { fields } = useContext(FieldsContext);
  const parts = fieldParts(fields, item.fields);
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
