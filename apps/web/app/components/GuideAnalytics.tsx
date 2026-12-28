import { useContext, useEffect, useRef } from "react";
import { useMatches, useRouteLoaderData } from "react-router";
import { GuideArrival } from "~/lib/ref";
import { GUIDE_FRAME, guideView, isGuideAction, measurement, publicReferrer, type GuideAction, type GuideMode, type GuideView } from "~/lib/guide-analytics";
import { choice, saveChoice, useCookieChoice, type CookieChoice } from "~/lib/cookie-choice";
import { CookiePreferencesButton, CookiePrompt } from "./CookiePreferences";

/** Runs only on opted-in public pages. The child document and its Google tag are discarded on private navigation. */
function GuideTag({ view }: { view: GuideView }) {
  const campaign = useContext(GuideArrival)?.assistant;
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
      assistant.current = !previous.current && !document.referrer ? campaign : undefined;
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
  }, [view, campaign]);
  return <iframe ref={frame} title="Public guide analytics" src={GUIDE_FRAME} onLoad={flush} referrerPolicy="no-referrer" hidden aria-hidden="true" />;
}

function useCookieControls() {
  const { guideTag } = (useRouteLoaderData("root") ?? {}) as { guideTag?: string };
  const permission = useCookieChoice();
  if (!guideTag || !permission) return null;
  return { permission, onSave: (next: CookieChoice) => saveChoice(guideTag, next) };
}

export function FooterCookies() {
  const controls = useCookieControls();
  return controls && <CookiePreferencesButton className="link footer-link" {...controls} />;
}

export function GuideAnalytics({ settings = false }: { settings?: boolean }) {
  const controls = useCookieControls();
  const leaf = useMatches().at(-1);
  const view = leaf && guideView(leaf.id, leaf.loaderData);
  if (!controls || (!settings && !view)) return null;
  return (
    <>
      <CookiePrompt {...controls} settings={settings} />
      {!settings && view && controls.permission === "allow" && <GuideTag view={view} />}
    </>
  );
}
