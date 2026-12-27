/** Only public catalog data can enter GA. Never serialize the current location, document title, form data or a list. */
export const GUIDE_FRAME = "/telemetry/guides";
export const GUIDE_PREF = "sl_guide_measurement_v1";

export type GuideView = {
  path: string;
  title: string;
  kind: "home" | "examples" | "article" | "comparison" | "planner" | "directory" | "app" | "pair" | "same_app";
  first?: string;
  second?: string;
  friend?: boolean;
};

export type GuideMode = "friends" | "mine";
const EVENTS = [
  "page_view", "guide_setup", "guide_install", "guide_swap", "guide_example", "guide_prompt_copy",
  "guide_steps_copy", "guide_url_copy", "guide_list_start", "guide_list_created", "guide_friend_open",
] as const;
export type GuideEvent = typeof EVENTS[number];
export type GuideAction = { event: GuideEvent; mode?: GuideMode; app?: string };

// Keep the catalog and setup instructions out of the root client bundle. Tests compare this list to the server catalog.
const PUBLIC_APPS = new Set([
  "chatgpt", "codex", "claude", "claude-code", "grok-bot", "muse", "openclaw", "cursor", "grok",
  "gemini", "hermes", "hark", "instinct", "wabi", "perplexity", "mistral", "copilot-studio", "github-copilot",
  "cline", "zed", "devin", "opencode", "goose", "kiro", "jetbrains", "other", "none",
]);

export function isGuideAction(action: GuideAction | null | undefined): action is GuideAction {
  return !!action && EVENTS.includes(action.event) &&
    (action.mode === undefined || action.mode === "mine" || action.mode === "friends") &&
    (action.app === undefined || PUBLIC_APPS.has(action.app));
}

const ASSISTANTS = new Set([
  "chatgpt.com", "chat.openai.com", "claude.ai", "perplexity.ai", "gemini.google.com", "copilot.microsoft.com",
  "grok.com", "chat.mistral.ai", "meta.ai", "cursor.com", "app.devin.ai", "wabi.ai", "hark.com", "app.instinct.com",
]);
const FROM = new Set([
  "google.com", "bing.com", "duckduckgo.com", "search.yahoo.com", "search.brave.com", "ecosia.org",
  ...ASSISTANTS, "t.co", "x.com", "facebook.com", "reddit.com", "linkedin.com", "instagram.com", "github.com",
]);

/** Some assistant links carry a public source tag but arrive without a browser referrer. */
export function assistantSource(search: string) {
  const source = new URLSearchParams(search).get("utm_source")?.toLowerCase();
  return source && ASSISTANTS.has(source) ? source : undefined;
}

/** Preserve attribution for known search and assistant origins without including a query, user subdomain or path. */
export function publicReferrer(value: string) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "");
    return (url.protocol === "https:" || url.protocol === "http:") && FROM.has(host) ? `https://${host}/` : "";
  } catch {
    return "";
  }
}

/** A page's public path and labels come from a successful route loader, never from a user-created list. */
export function guideView(route: string, data: unknown): GuideView | null {
  if (!data || typeof data !== "object") return null;
  if (route === "routes/home" && !("accountDeleted" in data && data.accountDeleted)) return { path: "/", title: "ShareList", kind: "home" };
  if (route === "routes/for") return { path: "/for", title: "ShareList examples", kind: "examples" };
  if (route === "routes/share-pairs") return { path: "/share/pairs", title: "Share lists between AI agents", kind: "directory" };
  if (route === "routes/share") {
    const guide = data as {
      kind: string; path?: string; title: string; primary?: { id: string }; joining?: boolean;
      pair?: { path: string; title: string; same: boolean }; apps?: { id: string }[]; guest?: boolean;
    };
    if (guide.kind === "pair" && guide.pair && guide.apps?.length === 2) {
      const { path, title, same } = guide.pair;
      if (!/^\/share\/[a-z-]+$/.test(path) || !guide.apps.every((app) => PUBLIC_APPS.has(app.id))) return null;
      return { path, title, kind: same ? "same_app" : "pair", first: guide.apps[0].id, second: guide.apps[1].id, friend: guide.guest };
    }
    if (guide.kind === "planner" && guide.path && /^\/share(?:\/[a-z-]+)?$/.test(guide.path)) {
      if (guide.primary && !PUBLIC_APPS.has(guide.primary.id)) return null;
      return { path: guide.path, title: guide.title, kind: guide.primary ? "app" : "planner", first: guide.primary?.id, friend: guide.joining };
    }
  }
  if (route === "routes/for-persona" || route === "compare" || route === "compare-page") {
    const { path, persona } = data as { path: string; persona?: { title: string; index: boolean } };
    if (persona?.index && /^\/(?:for|compare)(?:\/[a-z0-9-]+)?$/.test(path)) {
      return { path, title: persona.title, kind: path.startsWith("/compare") ? "comparison" : "article" };
    }
  }
  return null;
}

export function measurement(view: GuideView, action: GuideAction, referrer: string, assistant?: string) {
  return {
    event: action.event,
    params: {
      page_location: "https://sharelist.app" + view.path,
      page_title: view.title,
      page_referrer: referrer,
      content_group: view.kind,
      ...(assistant && ASSISTANTS.has(assistant) && { campaign_source: assistant, campaign_medium: "referral" }),
      ...(view.first && { first_app: view.first }),
      ...(view.second && { second_app: view.second }),
      ...(view.friend !== undefined && { guide_view: view.friend ? "friend" : "owner" }),
      ...(action.mode && { guide_mode: action.mode }),
      ...(action.app && PUBLIC_APPS.has(action.app) && { setup_app: action.app }),
    },
  };
}

/** No requests, storage or identifiers on the server. Only the active opt-in component listens in the browser. */
export function guideEvent(event: GuideEvent, mode?: GuideMode, app?: string) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent<GuideAction>("sl-guide-event", { detail: { event, mode, app } }));
}

/** React Router delivers the server's successful redirect before it switches to the private destination.
 * A login, partial creation or failed request must never be counted as a completed copy. */
export async function measureGuideAction<T>(serverAction: () => Promise<T>): Promise<T> {
  try {
    return await serverAction();
  } catch (result) {
    if (result instanceof Response && [302, 303].includes(result.status) &&
        /^\/l\/lst_[a-zA-Z0-9_-]+\?new=1$/.test(result.headers.get("location") ?? "")) {
      guideEvent("guide_list_created");
    }
    throw result;
  }
}
