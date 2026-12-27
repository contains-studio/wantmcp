import { useEffect, useRef, useSyncExternalStore } from "react";
import { Link, useMatches, useRouteLoaderData } from "react-router";
import { GUIDE_FRAME, GUIDE_PREF, assistantSource, guideView, isGuideAction, measurement, publicReferrer, type GuideAction, type GuideMode, type GuideView } from "~/lib/guide-analytics";
import { useNonce } from "~/lib/nonce";

type Permission = "allow" | "decline" | "ask" | "blocked" | "failed";
const changed = "sl-guide-choice";
// A write failure must also stop a previously enabled tag across client-side navigations.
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
function choice(): Permission {
  if (failedWrite) return "failed";
  if (navigator.doNotTrack === "1" || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return "blocked";
  try {
    const value = localStorage.getItem(GUIDE_PREF);
    return value === "allow" || value === "decline" ? value : "ask";
  } catch {
    return "blocked";
  }
}

// Show the question before the first paint, without shifting the guide after hydration.
// The HTML stays cacheable. With JavaScript disabled the controls stay hidden. This never loads the tag.
const showQuestion = `try{if(navigator.doNotTrack!=="1"&&!navigator.globalPrivacyControl&&!["allow","decline"].includes(localStorage.getItem("${GUIDE_PREF}")))document.currentScript.parentElement.hidden=false}catch{}`;

function Consent({ id, permission, settings }: { id: string; permission: Permission | null; settings: boolean }) {
  const nonce = useNonce();
  function decide(next: "allow" | "decline") {
    try {
      localStorage.setItem(GUIDE_PREF, next);
    } catch {
      failedWrite = true;
      // Removing an old opt-in can still succeed if storage is full.
      try { localStorage.removeItem(GUIDE_PREF); } catch { /* The tab stays opted out. */ }
    }
    if (next === "decline" || failedWrite) {
      // Delete only our own host-only analytics cookies at the frame's path.
      try {
        for (const key of ["slguide_ga", "slguide_ga_" + id.slice(2)]) {
          document.cookie = `${key}=; Max-Age=0; Path=${GUIDE_FRAME}; SameSite=Strict; Secure`;
        }
      } catch { /* Browsers may disallow cookie access. Still notify the page. */ }
    }
    window.dispatchEvent(new Event(changed));
  }
  if (!settings && permission && permission !== "ask" && permission !== "failed") return null;
  const disabled = permission === "blocked" || permission === "failed";
  return (
    <aside className={settings ? "my-4 scroll-mt-24" : "wrap py-3"} aria-label="Optional analytics" id="guide-analytics"
      data-nosnippet="" hidden={permission === null} suppressHydrationWarning>
      {!settings && permission === null && <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: showQuestion }} />}
      <div className="card grid items-center gap-3 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="max-w-[78ch] text-sm leading-relaxed">
          {permission === "failed" ? <div role="status">We couldn’t save your choice. Google Analytics is off on this page. Check your browser’s storage settings before trying again.</div> :
            permission === "blocked" ? "Your browser’s privacy settings keep Google Analytics off." : settings ?
            <div role="status" className="font-semibold">Google Analytics is {permission === "allow" ? "on" : "off"} in this browser.</div> : <>
            Allow Google Analytics to use session cookies to count guide visits, setup clicks and list starts?{" "}
            <Link to="/privacy#guide-analytics" className="link">Privacy choices</Link>
          </>}
        </div>
        {!disabled && <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-sm min-h-11" onClick={() => decide("decline")} disabled={permission === "decline"}>
            {settings ? permission === "ask" ? "Keep off" : "Turn off" : "No thanks"}
          </button>
          <button type="button" className="btn btn-sm min-h-11" onClick={() => decide("allow")} disabled={permission === "allow"}>Allow analytics</button>
        </div>}
      </div>
    </aside>
  );
}

/** Runs only on opted-in public pages. The child document and its Google tag are discarded on private navigation. */
function GuideTag({ view }: { view: GuideView }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const queued = useRef<string[]>([]);
  const previous = useRef<string>("");
  const wasFriend = useRef(false);
  const source = useRef("");
  const assistant = useRef<string | undefined>(undefined);
  const pending = useRef<GuideMode | undefined>(undefined);
  function flush() {
    const child = frame.current?.contentWindow as (Window & { sendGuide?: (data: string) => void }) | null;
    try {
      if (choice() !== "allow" || !child?.sendGuide) return;
      for (const item of queued.current.splice(0)) child.sendGuide(item);
    } catch {
      // A blocked tag can never interrupt a visitor's work.
    }
  }
  useEffect(() => {
    function record(action: GuideAction) {
      if (!isGuideAction(action) || choice() !== "allow") return;
      if (action.event === "guide_list_start") pending.current = action.mode;
      if (action.event === "guide_list_created") {
        action = { ...action, mode: pending.current };
        pending.current = undefined;
      }
      if (queued.current.length < 30) queued.current.push(JSON.stringify(measurement(view, action, source.current, assistant.current)));
      flush();
    }
    if (previous.current !== view.path) {
      source.current = previous.current ? "https://sharelist.app" + previous.current : publicReferrer(document.referrer);
      assistant.current = !previous.current && !document.referrer ? assistantSource(location.search) : undefined;
      previous.current = view.path;
      pending.current = undefined;
      wasFriend.current = false;
      record({ event: "page_view" });
    }
    if (view.friend && !wasFriend.current) record({ event: "guide_friend_open", mode: "friends" });
    wasFriend.current = !!view.friend;

    // Only actions deliberately marked in the authored catalog. No URL, form value or visible text is read.
    function interaction(e: Event) {
      if (!(e.target instanceof Element)) return;
      const target = e.target.closest<HTMLElement>(e.type === "submit" ? "form[data-guide-start]" : "a[data-guide-event]");
      if (!target) return;
      const event = e.type === "submit" ? "guide_list_start" : target.dataset.guideEvent;
      if (event !== "guide_list_start" && event !== "guide_setup" && event !== "guide_install" && event !== "guide_swap" && event !== "guide_example") return;
      const section = target.closest("#friends,#mine")?.id ?? target.dataset.guideMode;
      const mode = section === "friends" || section === "mine" ? section : undefined;
      const app = target.closest<HTMLElement>("[data-setup-app]")?.dataset.setupApp;
      record({ event, mode, app });
    }
    const emitted = (e: Event) => record((e as CustomEvent<GuideAction>).detail);
    window.addEventListener("sl-guide-event", emitted);
    document.addEventListener("click", interaction, true);
    document.addEventListener("submit", interaction, true);
    return () => {
      window.removeEventListener("sl-guide-event", emitted);
      document.removeEventListener("click", interaction, true);
      document.removeEventListener("submit", interaction, true);
    };
  }, [view]);
  return <iframe ref={frame} title="Public guide analytics" src={GUIDE_FRAME} onLoad={flush} referrerPolicy="no-referrer" hidden aria-hidden="true" />;
}

export function GuideAnalytics({ settings = false }: { settings?: boolean }) {
  const { guideTag } = (useRouteLoaderData("root") ?? {}) as { guideTag?: string };
  const leaf = useMatches().at(-1);
  const view = leaf && guideView(leaf.id, leaf.loaderData);
  const preference = useSyncExternalStore(subscribe, choice, () => null);
  if (!guideTag || (!settings && !view)) return null;
  return (
    <>
      <Consent id={guideTag} permission={preference} settings={settings} />
      {!settings && view && preference === "allow" && <GuideTag view={view} />}
    </>
  );
}
