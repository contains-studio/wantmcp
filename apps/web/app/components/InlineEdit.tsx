/**
 * Inline editing (owner, 29 Nov 2026: "all edits happen inline for owners of any list via web instead of having to
 * press edit"). Text a person may change is changed where it is: tap it and it becomes a field in the same place, in
 * the same type; it saves when the field loses focus or on Enter (a multi-line field: Enter adds a line, ⌘/Ctrl+Enter
 * or leaving it saves), and Escape puts the old text back. "Saving…" and "Saved" are announced, the text dims while it
 * saves and a small tick follows it once saved; the server's refusal shows under the field, which stays open with what
 * was typed.
 *
 * Only for people the API lets change it: the caller decides (`canManage`, the owner). Everyone else gets the plain
 * text, with no wrapper at all. Without JavaScript nothing here is live; the callers keep their small forms for that
 * (shown until the page is hydrated).
 */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useFetcher } from "react-router";
import { dueDate, localTzOffset } from "~/lib/due";
import { dueInputParts } from "~/lib/format";
import { useHydrated } from "~/lib/hooks";
import type { IntentResult } from "./WriteTools";

/** A polite live region shared by every inline field, so "Saved" is never read as part of a heading. */
function announce(text: string) {
  if (typeof document === "undefined") return;
  let el = document.getElementById("ie-live");
  if (!el) {
    el = document.createElement("div");
    el.id = "ie-live";
    el.className = "sr-only";
    el.setAttribute("aria-live", "polite");
    el.setAttribute("role", "status");
    document.body.appendChild(el);
  }
  // Cleared first, so the same words twice in a row are read twice.
  el.textContent = "";
  const node = el;
  window.setTimeout(() => (node.textContent = text), 30);
}

/** "Edit", the one description every tappable text shares: outside any heading, so it never joins a heading's name. */
function hintId(): string {
  if (!document.getElementById("ie-hint")) {
    const el = document.createElement("span");
    el.id = "ie-hint";
    el.hidden = true;
    el.textContent = "Edit";
    document.body.appendChild(el);
  }
  return "ie-hint";
}

/** Starts the inline field with this id from elsewhere (an "Add details" in a ⋯ menu), within the same tap. */
export function startInline(id: string) {
  document.getElementById(id)?.dispatchEvent(new CustomEvent("ie-start"));
}

/** Where in the text a tap landed, as a character offset, when the text shown is exactly the value. */
function caretFromPoint(view: HTMLElement, x: number, y: number, value: string): number | null {
  if (view.textContent !== value) return null;
  const d = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };
  let node: Node | null = null;
  let offset = 0;
  try {
    if (d.caretPositionFromPoint) {
      const p = d.caretPositionFromPoint(x, y);
      if (p) ({ offsetNode: node, offset } = p);
    } else if (d.caretRangeFromPoint) {
      const r = d.caretRangeFromPoint(x, y);
      if (r) {
        node = r.startContainer;
        offset = r.startOffset;
      }
    }
    if (!node || !view.contains(node)) return null;
    const r = document.createRange();
    r.setStart(view, 0);
    r.setEnd(node, offset);
    return r.toString().length;
  } catch {
    return null;
  }
}

export interface InlineEditProps {
  /** The DOM id, for `startInline`. */
  id?: string;
  /** Posted with the value: the intent and the ids it needs. */
  fields: Record<string, string>;
  /** The posted name of the value ("text", "details", "title"…). */
  name: string;
  value: string;
  /** The field's accessible name ("Task", "Details"), and its keyboard way in ("Edit task"). */
  label: string;
  multiline?: boolean;
  required?: boolean;
  maxLength?: number;
  placeholder?: string;
  /** The text as it shows, given the value (the latest typed while it saves). */
  children: (value: string) => ReactNode;
  /** Hidden while the value is empty, until something opens it (`startInline`). */
  emptyHidden?: boolean;
  /**
   * The keyboard's way in. "view" (the default): the text itself is a button, so a heading keeps its own name. "button":
   * the text holds links, so a separate "Edit …" button follows it, out of sight until it has focus.
   */
  keyboard?: "view" | "button";
}

/** Text its writer may change in place. See the file comment. */
export function InlineEdit({ id, fields, name, value, label, multiline = false, required = false, maxLength, placeholder, children, emptyHidden = true, keyboard = "view" }: InlineEditProps) {
  const live = useHydrated();
  const fetcher = useFetcher<IntentResult>();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  // What was sent, shown in place of the old text until the page has the new one.
  const [sent, setSent] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wrap = useRef<HTMLSpanElement>(null);
  const view = useRef<HTMLSpanElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const skipBlur = useRef(false);
  const keyButton = useRef<HTMLButtonElement>(null);
  // Closed from the keyboard (Enter, Escape): focus goes back to the text, not to the top of the page.
  const refocus = useRef(false);
  const errId = useId();
  const busy = fetcher.state !== "idle";
  const asButton = live && keyboard === "view" && !editing;

  // The page caught up with what was sent: show the page's own.
  useEffect(() => {
    if (sent !== null && value.trim() === sent) setSent(null);
  }, [value, sent]);

  // The answer: "Saved" with a tick for two seconds, or the server's words under the field, which opens again.
  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data) return;
    if (fetcher.data.ok) {
      setSaved(true);
      setError(null);
      announce("Saved");
      const t = window.setTimeout(() => setSaved(false), 2000);
      return () => window.clearTimeout(t);
    }
    if (fetcher.data.error) {
      setError(fetcher.data.error);
      setSent(null);
      setEditing(true);
      announce(fetcher.data.error);
    }
  }, [fetcher.state, fetcher.data]);

  const grow = useCallback(() => {
    const el = field.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, []);
  useLayoutEffect(() => {
    if (editing) grow();
  }, [editing, draft, grow]);

  const begin = useCallback(
    (caret: number | null) => {
      if (busy) return;
      flushSync(() => {
        if (!error) setDraft(sent ?? value);
        setEditing(true);
        setSaved(false);
      });
      // Focused within the tap itself, so a phone opens its keyboard.
      const el = field.current;
      if (!el) return;
      el.focus({ preventScroll: true });
      const at = caret ?? el.value.length;
      try {
        el.setSelectionRange(at, at);
      } catch {
        // not a text field
      }
    },
    [busy, error, sent, value],
  );

  // "Add details" and the like in a ⋯ menu open this field from outside.
  useEffect(() => {
    const el = wrap.current;
    if (!el || !live) return;
    const on = () => begin(null);
    el.addEventListener("ie-start", on);
    return () => el.removeEventListener("ie-start", on);
  }, [live, begin]);

  useEffect(() => {
    if (editing || !refocus.current) return;
    refocus.current = false;
    (keyboard === "button" ? keyButton.current : view.current)?.focus({ preventScroll: true });
  }, [editing, keyboard]);

  const close = () => {
    setEditing(false);
    setError(null);
  };

  const commit = () => {
    const next = (multiline ? draft : draft.replace(/\s*\n\s*/g, " ")).trim();
    const before = (sent ?? value).trim();
    if (next === before && !error) return close();
    // A title can't be emptied: the old one stays.
    if (required && !next) {
      setDraft(value);
      return close();
    }
    setSent(next);
    setEditing(false);
    announce("Saving…");
    fetcher.submit({ ...fields, [name]: next }, { method: "post" });
  };

  const shown = sent ?? value;
  const empty = !shown.trim();

  return (
    <span
      ref={wrap}
      id={id}
      className={`ie${live ? " is-live" : ""}${editing ? " is-editing" : ""}${busy ? " is-saving" : ""}`}
      hidden={emptyHidden && empty && !editing ? true : undefined}
    >
      <span
        ref={view}
        className="ie-view"
        role={asButton ? "button" : undefined}
        tabIndex={asButton ? 0 : undefined}
        aria-describedby={asButton ? hintId() : undefined}
        onKeyDown={(e) => {
          if (!asButton || (e.key !== "Enter" && e.key !== " ")) return;
          e.preventDefault();
          begin(null);
        }}
        onClick={(e) => {
          if (!live) return;
          // A link in the text still opens, and selecting text to copy it doesn't start an edit.
          if ((e.target as Element).closest("a, button, summary, input, textarea, select")) return;
          if (window.getSelection()?.toString()) return;
          begin(view.current ? caretFromPoint(view.current, e.clientX, e.clientY, shown) : null);
        }}
      >
        {children(shown)}
      </span>
      {saved && !editing && (
        // The tick is drawn by the stylesheet, so it is never part of the text.
        <span className="ie-saved" aria-hidden="true" />
      )}
      {live && keyboard === "button" && !editing && (
        // The keyboard's and screen reader's way in, out of sight until it has focus.
        // Its words come from the stylesheet, so they are never part of the text around it.
        <button ref={keyButton} type="button" className="ie-key sr-only-focusable" aria-label={`Edit ${label.toLowerCase()}`} data-label={`Edit ${label.toLowerCase()}`} onClick={() => begin(null)} />
      )}
      {editing && (
        <textarea
          ref={field}
          className="ie-field"
          aria-label={label}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errId : undefined}
          rows={1}
          value={draft}
          maxLength={maxLength}
          placeholder={placeholder}
          enterKeyHint={multiline ? undefined : "done"}
          onChange={(e) => setDraft(multiline ? e.target.value : e.target.value.replace(/\n/g, " "))}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              skipBlur.current = true;
              refocus.current = true;
              setDraft(value);
              close();
              announce("Not changed");
              return;
            }
            if (e.key === "Enter" && !e.nativeEvent.isComposing && (!multiline || e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              skipBlur.current = true;
              refocus.current = true;
              commit();
            }
          }}
          onBlur={() => {
            if (skipBlur.current) {
              skipBlur.current = false;
              return;
            }
            commit();
          }}
        />
      )}
      {error && (
        <span id={errId} className="ie-error form-error" role="alert">
          {error}
        </span>
      )}
    </span>
  );
}

/**
 * A due date (and optional time) its writer may change: the chip itself opens the date picker (an invisible date field
 * over it), and the choice saves at once. Clearing the date in the picker removes it. Once a date is set, a quiet time
 * control beside it lets the writer add, change or clear a time of day. With no date yet, "Add a due date" in the ⋯ menu
 * opens it (`startInline(id)`).
 */
export function InlineDate({ id, fields, value, label, children }: { id: string; fields: Record<string, string>; value: string | null; label: string; children: (value: string | null) => ReactNode }) {
  const live = useHydrated();
  const fetcher = useFetcher<IntentResult>();
  const parts = dueInputParts(value, { local: live });
  const day = parts.date;
  const time = parts.time;
  const [draft, setDraft] = useState(day);
  const [timeDraft, setTimeDraft] = useState(time);
  const [adding, setAdding] = useState(false);
  // What was sent, shown in place of the old date/time until the page has the new one.
  const [sent, setSent] = useState<{ day: string; time: string; iso: string | null } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const timeInput = useRef<HTMLInputElement>(null);
  const wrap = useRef<HTMLSpanElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const timeTimer = useRef<number | undefined>(undefined);
  const busy = fetcher.state !== "idle";
  const errId = useId();
  useEffect(() => {
    setDraft(day);
    setTimeDraft(time);
  }, [day, time]);
  useEffect(() => {
    if (sent !== null && day === sent.day && time === sent.time) setSent(null);
  }, [day, time, sent]);

  const save = useCallback(
    (nextDay: string, nextTime: string) => {
      window.clearTimeout(timer.current);
      window.clearTimeout(timeTimer.current);
      timer.current = undefined;
      timeTimer.current = undefined;
      const cleanTime = nextDay ? nextTime : "";
      const curDay = sent ? sent.day : day;
      const curTime = sent ? sent.time : time;
      if (nextDay === curDay && cleanTime === curTime) return;
      const tzOffset = cleanTime ? localTzOffset(nextDay, cleanTime) : 0;
      const iso = nextDay ? dueDate(nextDay, cleanTime, tzOffset) : null;
      setSent({ day: nextDay, time: cleanTime, iso });
      if (!nextDay) setTimeDraft("");
      announce("Saving…");
      fetcher.submit(
        { ...fields, due_at: nextDay, due_time: cleanTime, due_tz_offset: cleanTime ? String(tzOffset) : "" },
        { method: "post" },
      );
    },
    [day, time, sent, fetcher, fields],
  );

  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data?.ok) {
      announce("Saved");
      setAdding(false);
    } else if (fetcher.state === "idle" && fetcher.data?.error) {
      setSent(null);
      announce(fetcher.data.error);
    }
  }, [fetcher.state, fetcher.data]);

  const openPicker = useCallback((el: (HTMLInputElement & { showPicker?: () => void }) | null) => {
    if (!el) return;
    el.focus({ preventScroll: true });
    try {
      el.showPicker?.();
    } catch {
      // Not allowed here (no tap): the focused field still takes a typed value.
    }
  }, []);

  const open = useCallback(() => openPicker(input.current), [openPicker]);
  const openTime = useCallback(() => openPicker(timeInput.current), [openPicker]);

  useEffect(() => {
    const el = wrap.current;
    if (!el || !live) return;
    const on = () => {
      flushSync(() => setAdding(true));
      open();
    };
    el.addEventListener("ie-start", on);
    return () => el.removeEventListener("ie-start", on);
  }, [live, open]);

  const activeDay = sent ? sent.day : day;
  const activeTime = sent ? sent.time : time;
  const shownIso = sent ? sent.iso : value;
  const timeLabel = label.replace(/^Due date/i, "Due time");

  if (!live) return <>{children(value)}</>;
  return (
    <span ref={wrap} id={id} className="ie-date-group" hidden={!activeDay && !adding ? true : undefined}>
      <span className={`ie-date${busy ? " is-saving" : ""}`}>
        {activeDay ? children(shownIso) : <span className="chip">Due date</span>}
        <input
          ref={input}
          type="date"
          className="ie-date-input"
          aria-label={label}
          aria-invalid={fetcher.data?.error ? true : undefined}
          aria-describedby={fetcher.data?.error ? errId : undefined}
          value={draft}
          onClick={open}
          onChange={(e) => {
            const v = e.target.value;
            setDraft(v);
            // Typed a digit at a time on a keyboard: wait for the whole date; a picker's choice saves within a moment.
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => save(v, timeDraft), 700);
          }}
          onBlur={() => {
            if (timer.current !== undefined) save(draft, timeDraft);
            else if (!draft && !day) setAdding(false);
          }}
        />
        {fetcher.state === "idle" && fetcher.data?.error && (
          <span id={errId} className="form-error" role="alert">
            {fetcher.data.error}
          </span>
        )}
      </span>
      {activeDay && (
        <>
          <span className={`ie-time${busy ? " is-saving" : ""}`}>
            <span className="ie-time-label">{activeTime ? "Time" : "+ Time"}</span>
            <input
              ref={timeInput}
              type="time"
              className="ie-time-input"
              aria-label={timeLabel}
              value={timeDraft}
              onClick={openTime}
              onChange={(e) => {
                const v = e.target.value;
                setTimeDraft(v);
                window.clearTimeout(timeTimer.current);
                timeTimer.current = window.setTimeout(() => save(draft || activeDay, v), 500);
              }}
              onBlur={() => {
                if (timeTimer.current !== undefined) save(draft || activeDay, timeDraft);
              }}
            />
          </span>
          {activeTime && (
            <button
              type="button"
              className="ie-time-clear"
              aria-label={`Clear ${timeLabel.toLowerCase()}`}
              disabled={busy}
              onClick={() => {
                setTimeDraft("");
                save(draft || activeDay, "");
              }}
            >
              ×
            </button>
          )}
        </>
      )}
    </span>
  );
}
