/** The small forms every theme page shares. Each is a plain post to /theme/change, so each works without JavaScript. */
import type { ReactNode } from "react";
import { CopyButton } from "./CopyButton";
import { Form, useLocation, useNavigation } from "react-router";

export function ThemeChange({ intent, id, children, className = "btn", back }: { intent: "use" | "undo" | "reset"; id?: string; children: ReactNode; className?: string; back?: string }) {
  const here = useLocation();
  const nav = useNavigation();
  const busy = nav.state !== "idle" && nav.formAction === "/theme/change";
  return (
    <Form method="post" action="/theme/change" preventScrollReset className="contents">
      <input type="hidden" name="intent" value={intent} />
      {id && <input type="hidden" name="id" value={id} />}
      <input type="hidden" name="back" value={back ?? here.pathname + here.search} />
      <button className={className} disabled={busy}>
        {children}
      </button>
    </Form>
  );
}

/** A prompt to paste, whole, with its copy button. `primary` when copying it is what the page is for. */
export function PromptText({ text, primary = false }: { text: string; primary?: boolean }) {
  return (
    <div className="grid gap-3">
      <pre className="codeblock theme-prompt text-[0.78rem]" tabIndex={0} role="region" aria-label="Prompt for your agent">
        {text}
      </pre>
      <CopyButton text={text} label="Copy prompt" className={`btn w-fit ${primary ? "btn-want" : "btn-ghost"}`} />
    </div>
  );
}
