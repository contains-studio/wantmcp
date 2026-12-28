import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { CookieChoice, Permission } from "~/lib/cookie-choice";
import { useRootData } from "~/lib/hooks";

type Controls = { permission: Permission; onSave: (value: CookieChoice) => void };

const blocked = "Your browser’s privacy settings keep analytics cookies off.";
const failed = "We couldn’t save your choice. Analytics cookies are off on this page. Check your browser’s storage settings and try again.";

function Preferences({ permission, onSave, onClose }: Controls & { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [analytics, setAnalytics] = useState(permission === "allow");
  const locked = permission === "blocked" || permission === "failed";
  const { themes } = useRootData();
  // A different tab can change the saved preference while this panel is open.
  useEffect(() => { setAnalytics(permission === "allow"); }, [permission]);
  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
  }, []);

  function close() {
    dialog.current?.close();
  }

  return createPortal(
    <dialog ref={dialog} className="cookie-dialog" aria-labelledby="cookie-title" aria-describedby="cookie-intro"
      onClose={onClose} onClick={(event) => { if (event.target === dialog.current) close(); }} data-nosnippet="">
      <div className="cookie-body">
        <header className="cookie-heading">
          <h2 className="serif" id="cookie-title">Cookie preferences</h2>
          <button type="button" className="cookie-close" onClick={close} aria-label="Close cookie preferences">
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="none">
              <path d="M4 4l10 10M4 14L14 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <p id="cookie-intro">{permission === "blocked" ? blocked : permission === "failed" ? failed :
          "ShareList works with just the essentials."}</p>
        <div className="cookie-row">
          <div>
            <div className="cookie-label">
              <span id="cookie-essential">Essential cookies</span>
              <span className="cookie-badge" id="cookie-always">Always on</span>
            </div>
            <p id="cookie-essential-info">
              {themes ? "These keep you signed in, help protect your account and remember settings you choose, like a theme." : "These keep you signed in and help protect your account."}
            </p>
          </div>
          <button type="button" className="cookie-switch" role="switch" aria-checked="true" disabled
            aria-labelledby="cookie-essential" aria-describedby="cookie-always cookie-essential-info"><span /></button>
        </div>
        <div className="cookie-row">
          <div>
            <label htmlFor="cookie-analytics" className="cookie-label">Analytics cookies</label>
            <p id="cookie-analytics-info">These help us see how you found ShareList and which guides you use.</p>
          </div>
          <button type="button" id="cookie-analytics" className="cookie-switch" role="switch"
            aria-checked={!locked && analytics} disabled={locked} aria-describedby="cookie-analytics-info"
            onClick={() => setAnalytics(!analytics)}><span /></button>
        </div>
        <div className="cookie-save">
          {locked ? <button type="button" className="btn" onClick={close}>Close</button> : <>
            <button type="button" className="btn btn-want" onClick={() => { close(); onSave(analytics ? "allow" : "decline"); }}>
              Save preferences
            </button>
            <button type="button" className="btn" onClick={close}>Cancel</button>
          </>}
        </div>
        <p className="cookie-note">Change this anytime in the footer.{" "}
          <a className="link" href="/privacy#cookies" onClick={close}>Privacy policy</a>
        </p>
      </div>
    </dialog>,
    document.body,
  );
}

/** Only mount the dialog being used. Closing it discards unsaved changes. */
export function CookiePreferencesButton({ permission, onSave, className }: Controls & { className: string }) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className={className} aria-haspopup="dialog" onClick={() => setOpen(true)}>Cookie preferences</button>
    {open && <Preferences permission={permission} onSave={onSave} onClose={() => setOpen(false)} />}
  </>;
}

export function CookiePrompt({ permission, onSave, settings = false }: Controls & { settings?: boolean }) {
  const [closed, setClosed] = useState(false);
  if (!settings && (closed || (permission !== "ask" && permission !== "failed"))) return null;
  const locked = permission === "failed" || permission === "blocked";
  return (
    <aside className={settings ? "cookie-settings my-4 scroll-mt-24" : "cookie-choice"} aria-label="Cookies" id="guide-analytics" data-nosnippet="">
      <div className="card cookie-bar">
        {locked ? <>
          <div role="status">{permission === "failed" ? failed : blocked}</div>
          {!settings && <button type="button" className="btn" onClick={() => setClosed(true)}>Close</button>}
        </> : settings ? <>
          <div role="status">Analytics cookies are {permission === "allow" ? "on" : "off"} in this browser.</div>
          <div className="cookie-settings-actions">
            <CookiePreferencesButton className="btn" permission={permission} onSave={onSave} />
            {permission === "allow" && <button type="button" className="btn" onClick={() => onSave("decline")}>Turn off</button>}
          </div>
        </> : <>
          <div className="cookie-message">
            <span>Help us improve the site by saving cookies.</span>
            <CookiePreferencesButton className="link cookie-details" permission={permission} onSave={onSave} />
          </div>
          <div className="cookie-actions">
            <button type="button" className="btn" onClick={() => onSave("decline")}>Essentials only</button>
            <button type="button" className="btn" onClick={() => onSave("allow")}>Accept all</button>
          </div>
        </>}
      </div>
    </aside>
  );
}
