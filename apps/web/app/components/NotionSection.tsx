import { useEffect, useState } from "react";
import { Form, Link, useFetcher } from "react-router";
import type { NotionAccountActionResult } from "~/lib/notion.server";
import type { NotionConnectionStatus } from "~/lib/types";
import { Sticker } from "./Sticker";
import { Time } from "./Time";

function TokenConnectForm({
  f,
  replacing = false,
  onCancel,
}: {
  f: ReturnType<typeof useFetcher<NotionAccountActionResult>>;
  replacing?: boolean;
  onCancel?: () => void;
}) {
  const busy = f.state !== "idle" && f.formData?.get("intent") === "notion-token-save";
  return (
    <f.Form method="post" className="grid gap-3" autoComplete="off">
      <input type="hidden" name="intent" value="notion-token-save" />
      <div className="field">
        <label htmlFor={`notion-token${replacing ? "-new" : ""}`} className="label">
          {replacing ? "New internal integration token" : "Internal integration token"}
        </label>
        <input
          id={`notion-token${replacing ? "-new" : ""}`}
          name="token"
          type="password"
          required
          autoComplete="off"
          spellCheck={false}
          autoCapitalize="off"
          className="input font-mono"
          placeholder="ntn_..."
          aria-describedby={`notion-token-hint${replacing ? "-new" : ""}`}
        />
        <p id={`notion-token-hint${replacing ? "-new" : ""}`} className="hint">
          Paste a token from{" "}
          <a href="https://www.notion.so/profile/integrations" className="link" target="_blank" rel="noopener noreferrer">
            Notion integrations<span className="sr-only"> (opens in a new tab)</span>
          </a>
          , and share the pages or databases you want to use with that integration. Encrypted on the server; only its last 4 characters show afterwards.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn btn-want w-full sm:w-fit" disabled={busy}>
          {busy ? "Connecting…" : replacing ? "Save new token" : "Connect Notion"}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-ghost w-full sm:w-fit" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </f.Form>
  );
}

/**
 * Account section for connecting Notion via OAuth or internal integration token,
 * inspecting active sync links, checking connection health, and disconnecting.
 */
export function NotionSection({
  status,
  pluginWorkspace,
  oauthNotice = null,
}: {
  status: NotionConnectionStatus;
  pluginWorkspace: boolean;
  oauthNotice?: { kind: "ok" | "error"; text: string } | null;
}) {
  const f = useFetcher<NotionAccountActionResult>();
  const [replacing, setReplacing] = useState(false);
  const conn = status.connection;
  const showOAuth = status.oauth_available && !pluginWorkspace;
  const busyCheck = f.state !== "idle" && f.formData?.get("intent") === "notion-check";
  const busyDisconnect = f.state !== "idle" && f.formData?.get("intent") === "notion-disconnect";
  const actionResult = f.state === "idle" ? f.data : undefined;

  useEffect(() => {
    if (actionResult?.ok && actionResult.intent === "notion-token-save") {
      setReplacing(false);
    }
  }, [actionResult]);

  return (
    <section id="notion" aria-labelledby="notion-h" className="card grid gap-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="notion-h" className="flex items-center gap-2.5 text-[1.1rem] font-semibold">
            <Sticker name="send-changes" size={24} className="shrink-0" />
            <span>Notion</span>
          </h2>
          <p className="mt-1 text-[0.9rem] text-ink-2">
            Import databases or checklists into Want lists, export lists back to Notion, and keep them in sync.
          </p>
        </div>
        {conn && (
          <span
            className={`inline-flex items-center rounded-full border border-line bg-sunk px-2.5 py-0.5 text-[0.78rem] font-medium ${
              conn.status === "ok" ? "text-accent" : "text-warn"
            }`}
          >
            {conn.status === "ok" ? "Connected" : "Needs attention"}
          </span>
        )}
      </div>

      {oauthNotice && (
        <p
          className={oauthNotice.kind === "error" ? "form-error" : "text-[0.9rem] font-medium text-accent"}
          role={oauthNotice.kind === "error" ? "alert" : "status"}
        >
          {oauthNotice.text}
        </p>
      )}

      {actionResult?.error && (
        <p className="form-error" role="alert">
          {actionResult.error}
        </p>
      )}
      {actionResult?.ok && actionResult.message && (
        <p className="text-[0.9rem] font-medium text-accent" role="status">
          {actionResult.message}
        </p>
      )}

      {!conn ? (
        <div className="grid gap-4">
          {showOAuth && (
            <div className="grid gap-2 rounded-[10px] border border-line bg-sunk p-4">
              <p className="text-[0.92rem] text-ink-2">
                Sign in with Notion to pick specific workspaces and pages without creating a token.
              </p>
              <Form method="post">
                <input type="hidden" name="intent" value="notion-oauth-start" />
                <button className="btn btn-want w-full sm:w-fit">Connect with Notion</button>
              </Form>
            </div>
          )}

          {showOAuth ? (
            <details className="group grid gap-3">
              <summary className="textlink-btn inline-flex min-h-11 w-fit items-center text-[0.92rem]">
                Or connect with an internal integration token
              </summary>
              <div className="pt-1">
                <TokenConnectForm f={f} />
              </div>
            </details>
          ) : (
            <TokenConnectForm f={f} />
          )}
        </div>
      ) : (
        <div className="grid gap-4">
          <div className="grid gap-1 rounded-[10px] border border-line bg-sunk px-4 py-3 text-[0.92rem]">
            <p className="font-medium text-ink">
              {conn.workspace_icon ? `${conn.workspace_icon} ` : ""}
              {conn.workspace_name || "Notion workspace"}
            </p>
            <p className="text-[0.85rem] text-ink-2">
              {conn.auth_kind === "oauth"
                ? "Connected via Notion sign-in"
                : `Integration token · ends in ${conn.last4}`}
              {" · "}
              Last checked <Time ts={conn.status_at} />
            </p>
          </div>

          {conn.status === "refused" && (
            <p className="text-[0.9rem] text-danger" role="alert">
              Notion stopped accepting this connection. Replace your token or reconnect below to resume syncs.
            </p>
          )}

          {conn.syncs.length > 0 && (
            <div className="grid gap-1.5">
              <p className="label">Active list syncs</p>
              <ul className="grid gap-1.5">
                {conn.syncs.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-line px-3 py-2 text-[0.9rem]">
                    <span className="min-w-0 break-words font-medium text-ink">{s.list.title}</span>
                    <Link to={`/app/lists/${s.list.id}/settings#routines`} className="link tap-44 inline-flex items-center text-[0.86rem]">
                      {s.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Link to="/app/import/notion" className="btn btn-want btn-sm w-full sm:w-fit">
              Import from Notion
            </Link>
            <f.Form method="post">
              <input type="hidden" name="intent" value="notion-check" />
              <button className="btn btn-ghost btn-sm" disabled={busyCheck}>
                {busyCheck ? "Checking…" : "Check connection"}
              </button>
            </f.Form>
            {(conn.auth_kind === "token" || pluginWorkspace) && !replacing && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setReplacing(true)}>
                {conn.auth_kind === "oauth" ? "Use an integration token" : "Replace token"}
              </button>
            )}
            {showOAuth && conn.auth_kind === "oauth" && (
              <Form method="post">
                <input type="hidden" name="intent" value="notion-oauth-start" />
                <button className="btn btn-ghost btn-sm">Reconnect workspace</button>
              </Form>
            )}
          </div>

          {replacing && (
            <div className="border-t border-line pt-3">
              <TokenConnectForm f={f} replacing onCancel={() => setReplacing(false)} />
            </div>
          )}

          <details className="border-t border-line pt-3">
            <summary className="textlink-btn inline-flex min-h-11 w-fit items-center text-[0.9rem] text-danger">
              Disconnect Notion…
            </summary>
            <f.Form method="post" className="mt-2 grid gap-2">
              <input type="hidden" name="intent" value="notion-disconnect" />
              <p className="text-[0.88rem] text-ink-2">
                Stops syncing lists with Notion and removes the stored token from this account. Already imported lists stay intact.
              </p>
              <button className="btn btn-danger btn-sm w-fit" disabled={busyDisconnect}>
                {busyDisconnect ? "Disconnecting…" : "Yes, disconnect"}
              </button>
            </f.Form>
          </details>
        </div>
      )}
    </section>
  );
}
