import { useSyncExternalStore } from "react";
import { GUIDE_FRAME, GUIDE_PREF } from "./guide-analytics";
import { SOURCE_PREFERENCE } from "./visits";

export type CookieChoice = "allow" | "decline";
export type Permission = CookieChoice | "ask" | "blocked" | "failed";
const changed = "sl-guide-choice";
export const REF_KEY = "wm_ref";

// A failed save must stop a previously enabled tag across client-side navigations.
let failedWrite = false;
function subscribe(update: () => void) {
  window.addEventListener(changed, update);
  window.addEventListener("storage", update);
  window.addEventListener("pageshow", update);
  return () => {
    window.removeEventListener(changed, update);
    window.removeEventListener("storage", update);
    window.removeEventListener("pageshow", update);
  };
}

export function choice(): Permission {
  if (failedWrite) return "failed";
  if (navigator.doNotTrack === "1" || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return "blocked";
  try {
    const value = localStorage.getItem(GUIDE_PREF);
    return value === "allow" || value === "decline" ? value : "ask";
  } catch {
    return "blocked";
  }
}

export function useCookieChoice() {
  return useSyncExternalStore(subscribe, choice, () => null);
}

// Only the server can remove the HttpOnly sign-up source. No page URL, list or account data is sent.
// Serialize responses across open tabs. Fall back to an in-tab queue if Web Locks
// aren't available. A delayed opt-in must not restore a source after withdrawal.
let sourceUpdate = Promise.resolve();
export function updateSourceCookie(source: string | null) {
  async function write() {
    if (source && choice() !== "allow") return;
    try {
      await fetch(SOURCE_PREFERENCE, {
        method: "POST", credentials: "same-origin", referrerPolicy: "origin", keepalive: true,
        headers: { "X-ShareList-Cookies": source ? "remember" : "clear", ...(source ? { "X-ShareList-Source": source } : {}) },
      });
    } catch { /* A network failure must not interfere with the choice. Sign-in checks permission too. */ }
  }
  function enqueue() {
    sourceUpdate = sourceUpdate.then(write);
  }
  if (navigator.locks) void navigator.locks.request("sl-guide-source", write).catch(enqueue);
  else enqueue();
}

export function saveChoice(id: string, next: CookieChoice) {
  if (next === "allow" && ["blocked", "failed"].includes(choice())) return;
  try {
    localStorage.setItem(GUIDE_PREF, next);
  } catch {
    failedWrite = true;
    // Removing an old opt-in can still succeed if storage is full.
    try { localStorage.removeItem(GUIDE_PREF); } catch { /* The tab stays opted out. */ }
  }
  if (next === "decline" || failedWrite) {
    try { sessionStorage.removeItem(REF_KEY); } catch { /* Storage may be unavailable. */ }
    for (const key of ["slguide_ga", "slguide_ga_" + id.slice(2)]) {
      try {
        document.cookie = key + "=; Max-Age=0; Path=" + GUIDE_FRAME + "; SameSite=Strict; Secure";
      } catch { /* Browsers may disallow cookie access. Still notify the page. */ }
    }
    updateSourceCookie(null);
  }
  window.dispatchEvent(new Event(changed));
}
