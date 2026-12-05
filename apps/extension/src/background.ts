/**
 * The service worker: the right-click menu, and sign-in. Sign-in runs here, not in the popup, because the popup closes
 * when the sign-in window takes focus. It reads no page and keeps nothing but the tokens and the lists last used.
 */
import { AuthError, authorizeUrl, codeFrom, exchangeCode, pkce, randomString, revoke, type AuthConfig } from "./lib/auth.ts";
import { AUTH_ORIGIN, CLIENT_ID, SCOPE } from "./lib/config.ts";
import { setPending, setSignIn, tokenStore, type Pending } from "./lib/store.ts";

const auth = (): AuthConfig => ({ authOrigin: AUTH_ORIGIN, clientId: CLIENT_ID, scope: SCOPE, redirectUri: chrome.identity.getRedirectURL() });

// The page item shows anywhere, so the extension is there even where a shop covers its photos with a zoom or carousel
// layer (a right-click there is on the layer, not on an image).
const MENUS: Array<{ id: Pending["what"]; title: string; contexts: [`${chrome.contextMenus.ContextType}`] }> = [
  { id: "page", title: "Add this page to The Want MCP", contexts: ["page"] },
  { id: "selection", title: "Add selection to The Want MCP", contexts: ["selection"] },
  { id: "image", title: "Add this image to The Want MCP", contexts: ["image"] },
  { id: "link", title: "Add this link to The Want MCP", contexts: ["link"] },
];

function makeMenus() {
  chrome.contextMenus.removeAll(() => {
    for (const m of MENUS) chrome.contextMenus.create({ id: m.id, title: m.title, contexts: m.contexts });
  });
}
chrome.runtime.onInstalled.addListener(makeMenus);
chrome.runtime.onStartup.addListener(makeMenus);

/** The last right-click, for the popup it opens (read once, by message); storage holds it too, for the window fallback. */
let lastPending: Pending | null = null;

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab?.id) return;
  const pending: Pending = {
    what: info.menuItemId as Pending["what"],
    tabId: tab.id,
    selection: info.selectionText,
    imageUrl: info.srcUrl,
    linkUrl: info.linkUrl,
    linkText: (info as { linkText?: string }).linkText,
    at: Date.now(),
  };
  lastPending = pending;
  // Chrome opens the popup only during the click itself, so nothing is awaited before asking.
  chrome.action
    .openPopup()
    .catch(() =>
      // Before Chrome 127, or with no focused window: the same popup in a small window, for that tab.
      chrome.windows.create({ url: chrome.runtime.getURL(`popup.html?tab=${tab.id}`), type: "popup", width: 420, height: 680 }),
    );
  setPending(pending);
});

async function signIn(): Promise<{ ok: true } | { ok: false; error: string; cancelled: boolean }> {
  const c = auth();
  const { verifier, challenge } = await pkce();
  const state = randomString(16);
  await setSignIn({ state: "pending", at: Date.now() });
  try {
    const back = await chrome.identity.launchWebAuthFlow({ url: authorizeUrl(c, { challenge, state }), interactive: true });
    if (!back) throw new AuthError("Sign-in didn't finish", "cancelled");
    await tokenStore.set(await exchangeCode(c, codeFrom(back, c, state), verifier));
    await setSignIn(null);
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    // Chrome says "The user did not approve access." when the window is closed.
    const cancelled = (e instanceof AuthError && (e.code === "cancelled" || e.code === "denied")) || /did not approve|closed/i.test(msg);
    const error = cancelled ? "Sign-in was closed before it finished" : msg;
    // The popup is usually closed by now: it shows this when it opens next.
    await setSignIn({ state: "failed", error, at: Date.now() });
    return { ok: false, error, cancelled };
  }
}

async function signOut(): Promise<void> {
  const t = await tokenStore.get();
  await tokenStore.set(null);
  if (t?.refresh_token) await revoke(auth(), t.refresh_token);
}

chrome.runtime.onMessage.addListener((msg: { type?: string }, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return false;
  if (msg.type === "sign-in") {
    signIn().then(reply);
    return true;
  }
  if (msg.type === "take-pending") {
    const p = lastPending && Date.now() - lastPending.at < 60_000 ? lastPending : null;
    lastPending = null;
    reply(p);
    return false;
  }
  if (msg.type === "sign-out") {
    signOut().then(() => reply({ ok: true }));
    return true;
  }
  return false;
});
