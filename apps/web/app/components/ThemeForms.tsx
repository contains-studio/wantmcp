/** What the forms on the theme pages share. Each form is a plain post, so each works without JavaScript. */
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type FormEvent, type ReactNode } from "react";
import { CopyButton } from "./CopyButton";
import { Form, useLocation, useNavigation } from "react-router";

/**
 * A form that is sent once: while it is on its way its buttons say so (`aria-disabled`) and keep the keyboard's focus,
 * which `disabled` would throw back to the top of the page. Pressing again does nothing.
 */
export function useOnce() {
  const nav = useNavigation();
  const busy = nav.state !== "idle";
  // A second press can come before the first is drawn as busy.
  const sent = useRef(false);
  useEffect(() => {
    if (!busy) sent.current = false;
  }, [busy, nav]);
  return {
    busy,
    onSubmit: (e: FormEvent) => {
      if (busy || sent.current) e.preventDefault();
      else sent.current = true;
    },
  };
}

/** The submit button of such a form. `unavailable`: there is nothing it could do. */
export function Send({ busy, unavailable, className = "btn", ...rest }: { busy: boolean; unavailable?: boolean } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "disabled">) {
  return <button {...rest} className={className} disabled={unavailable} aria-disabled={busy || undefined} />;
}

export function ThemeChange({ intent, id, children, className, back }: { intent: "use" | "undo" | "reset"; id?: string; children: ReactNode; className?: string; back?: string }) {
  const here = useLocation();
  const { busy, onSubmit } = useOnce();
  return (
    <Form method="post" action="/theme/change" preventScrollReset className="contents" onSubmit={onSubmit}>
      <input type="hidden" name="intent" value={intent} />
      {id && <input type="hidden" name="id" value={id} />}
      <input type="hidden" name="back" value={back ?? here.pathname + here.search} />
      <Send busy={busy} className={className}>
        {children}
      </Send>
    </Form>
  );
}

const sentence = (intent: string, on: string, gone: string): string | null => {
  switch (intent) {
    case "undo": return `Undone. ${on} is on.`;
    case "use":
    case "switch": return `${on} is on.`;
    case "reset": return "The standard look is on.";
    case "delete": return `${gone} is deleted. ${on} is on.`;
  }
  return null;
};

/**
 * What the last change on this page did, in words, once it is done: for a live region. `on` is the name of what is on
 * now and `stamp` stands for that exact state: when it changes in some other way, the words are out of date and go.
 * When the control that was pressed is gone, focus moves to whatever on the page carries `data-answer`.
 */
export function useOutcome({ on, stamp, failed }: { on: string; stamp: string; failed: boolean }): { intent: string; text: string | null } | null {
  const nav = useNavigation();
  const sent = useRef<{ intent: string; name: string } | null>(null);
  const [said, setSaid] = useState<{ intent: string; text: string | null; stamp: string } | null>(null);
  useEffect(() => {
    if (nav.state !== "idle") {
      if (nav.formData) {
        sent.current = { intent: String(nav.formData.get("intent")), name: String(nav.formData.get("was") ?? "") };
        setSaid(null);
      }
      return;
    }
    const was = sent.current;
    if (!was) return;
    sent.current = null;
    setSaid({ intent: was.intent, text: failed ? null : sentence(was.intent, on, was.name), stamp });
  }, [nav, on, stamp, failed]);
  // Once the words are on the page.
  useEffect(() => {
    if (said && (document.activeElement ?? document.body) === document.body) document.querySelector<HTMLElement>("[data-answer]")?.focus();
  }, [said]);
  return said?.stamp === stamp ? said : null;
}

/** A prompt to paste: how it starts, Copy, and the whole text one press away. `primary` when copying it is what the page is for. */
export function PromptText({ text, primary = false }: { text: string; primary?: boolean }) {
  return (
    <div className="prompt-box grid gap-3">
      <span className="codeblock prompt-facts text-[0.78rem]" aria-hidden="true">
        {text.split("\n\n", 1)[0]}
        {"\n…"}
      </span>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <CopyButton text={text} label="Copy prompt" className={`btn w-fit ${primary ? "btn-want" : "btn-ghost"}`} />
        <details className="prompt-peek">
          <summary className="btn-quiet">Show all</summary>
          <pre className="codeblock text-[0.78rem]" tabIndex={0} role="region" aria-label="Prompt for your agent">
            {text}
          </pre>
        </details>
      </div>
    </div>
  );
}
