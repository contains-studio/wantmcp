/**
 * The service worker: the right-click menu, and sign-in. Sign-in runs here, not in the popup, because the popup closes
 * when the sign-in window takes focus. It reads no page and keeps nothing but the tokens and the lists last used.
 */
import { AuthError, authorizeUrl, codeFrom, exchangeCode, pkce, randomString, revoke, type AuthConfig } from "./lib/auth.ts";
import { AUTH_ORIGIN, CLIENT_ID, SCOPE } from "./lib/config.ts";
import { setPending, tokenStore, type Pending } from "./lib/store.ts";

const auth = (): AuthConfig => ({ authOrigin: AUTH_ORIGIN, clientId: CLIENT_ID, scope: SCOPE, redirectUri: chrome.identity.getRedirectURL() });

const MENUS: Array<{ id: Pending["what"]; title: string }> = [
  { id: "selection", title: "Add selection to The Want MCP" },
  { id: "image", title: "Add this image to The Want MCP" },
  { id: "link", title: "Add this link to The Want MCP" },
];

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    // Each item's id is also the one context it shows in.
    for (const m of MENUS) chrome.contextMenus.create({ id: m.id, title: m.title, contexts: [m.id] });
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!tab?.id) return;
  const what = info.menuItemId as Pending["what"];
  await setPending({
    what,
    tabId: tab.id,
    selection: info.selectionText,
    imageUrl: info.srcUrl,
    linkUrl: info.linkUrl,
    linkText: (info as { linkText?: string }).linkText,
    at: Date.now(),
  });
  try {
    await chrome.action.openPopup();
  } catch {
    // Before Chrome 127, or with no focused window: the same popup in a small window, for that tab.
    await chrome.windows.create({ url: chrome.runtime.getURL(`popup.html?tab=${tab.id}`), type: "popup", width: 400, height: 660 });
  }
});

async function signIn(): Promise<{ ok: true } | { ok: false; error: string; cancelled: boolean }> {
  const c = auth();
  const { verifier, challenge } = await pkce();
  const state = randomString(16);
  try {
    const back = await chrome.identity.launchWebAuthFlow({ url: authorizeUrl(c, { challenge, state }), interactive: true });
    if (!back) throw new AuthError("Sign-in didn't finish", "cancelled");
    await tokenStore.set(await exchangeCode(c, codeFrom(back, c, state), verifier));
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    // Chrome says "The user did not approve access." when the window is closed.
    const cancelled = (e instanceof AuthError && (e.code === "cancelled" || e.code === "denied")) || /did not approve|closed/i.test(msg);
    return { ok: false, error: cancelled ? "Sign-in was closed before it finished" : msg, cancelled };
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
  if (msg.type === "sign-out") {
    signOut().then(() => reply({ ok: true }));
    return true;
  }
  return false;
});
