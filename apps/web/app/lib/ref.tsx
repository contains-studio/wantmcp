import { createContext, useContext, useEffect, useMemo, useRef } from "react";
import { useMatches } from "react-router";
import { choice, REF_KEY, updateSourceCookie, useCookieChoice } from "./cookie-choice";
import { assistantSource, guideView, publicReferrer } from "./guide-analytics";
import { useRootData } from "./hooks";
import { sourceOf } from "./visits";

export const REF_PATTERN = /^[a-z0-9-]{1,24}$/;

export function cleanRef(value: unknown): string | null {
  return typeof value === "string" && REF_PATTERN.test(value) ? value : null;
}

type Arrival = { ref: string | null; source: string | null; assistant?: string };
export const GuideArrival = createContext<Arrival | null>(null);

// Only called after consent. A client-side switch to another guide changes location,
// but the browser's document navigation still identifies the public landing page.
function readArrival(enteredOnGuide: boolean): Arrival {
  let url = new URL(location.href);
  if (enteredOnGuide) {
    try {
      const entry = performance.getEntriesByType("navigation")[0]?.name;
      if (entry) {
        const landing = new URL(entry);
        if (landing.origin === url.origin) url = landing;
      }
    } catch { /* Some browsers restrict access to navigation timing. */ }
  }
  const assistant = assistantSource(url.search);
  return {
    ref: cleanRef(url.searchParams.get("ref")),
    source: sourceOf(url, new Headers({ referer: publicReferrer(document.referrer) })) ?? assistant ?? null,
    assistant,
  };
}

/** Retain only public campaign fields. The page address is never saved. */
export function useRememberRef() {
  const { guideTag } = useRootData();
  const permission = useCookieChoice();
  const leaf = useMatches().at(-1);
  const eligible = !!guideTag && !!leaf && !!guideView(leaf.id, leaf.loaderData);
  const enteredOnGuide = useRef(eligible).current;
  const saved = useRef(false);
  const arrival = useMemo(() => eligible && permission === "allow" ? readArrival(enteredOnGuide) : null,
    [eligible, enteredOnGuide, permission]);
  useEffect(() => {
    if (permission === null) return;
    if (permission !== "allow") {
      saved.current = false;
      try { sessionStorage.removeItem(REF_KEY); } catch { /* Storage may be disabled. */ }
      return;
    }
    if (!arrival || saved.current || choice() !== "allow") return;
    saved.current = true;
    if (arrival.ref) {
      try { sessionStorage.setItem(REF_KEY, arrival.ref); } catch { /* No referral for this session. */ }
    }
    if (arrival.source) updateSourceCookie(arrival.source);
  }, [permission, arrival]);
  return arrival;
}

/** Do not attach an old referral to a new account if cookie removal failed offline. */
export function RefField({ signUp = false }: { signUp?: boolean }) {
  const { guideTag } = useRootData();
  const permission = useCookieChoice();
  const arrival = useContext(GuideArrival);
  if (!guideTag || permission !== "allow") return null;
  let ref = arrival?.ref ?? "";
  try {
    ref ||= cleanRef(sessionStorage.getItem(REF_KEY)) ?? "";
  } catch { /* Storage may be disabled. */ }
  return <>
    <input type="hidden" name="ref" value={ref} />
    {signUp && <input type="hidden" name="allowSource" value="yes" />}
  </>;
}
