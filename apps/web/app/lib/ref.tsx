import { useEffect, useRef } from "react";
import { useMatches } from "react-router";
import { choice, REF_KEY, updateSourceCookie, useCookieChoice } from "./cookie-choice";
import { guideView, publicReferrer } from "./guide-analytics";
import { useRootData } from "./hooks";
import { sourceOf } from "./visits";

export const REF_PATTERN = /^[a-z0-9-]{1,24}$/;

export function cleanRef(value: unknown): string | null {
  return typeof value === "string" && REF_PATTERN.test(value) ? value : null;
}

/** A public landing page can remember its referral only after opt-in. Do not save the URL. */
export function useRememberRef() {
  const { guideTag } = useRootData();
  const permission = useCookieChoice();
  const leaf = useMatches().at(-1);
  const eligible = !!guideTag && !!leaf && !!guideView(leaf.id, leaf.loaderData);
  const saved = useRef(false);
  // Kept in memory only, so a later opt-in still credits the page the visitor arrived on.
  const landing = useRef<URL | null>(null);
  useEffect(() => {
    landing.current ??= new URL(location.href);
    if (permission === null) return;
    if (permission !== "allow") {
      saved.current = false;
      try { sessionStorage.removeItem(REF_KEY); } catch { /* Storage may be disabled. */ }
      return;
    }
    if (!eligible || saved.current || choice() !== "allow") return;
    saved.current = true;
    const url = landing.current;
    const tag = cleanRef(url.searchParams.get("ref"));
    if (tag) {
      try { sessionStorage.setItem(REF_KEY, tag); } catch { /* No referral for this session. */ }
    }
    const src = sourceOf(url, new Headers({ referer: publicReferrer(document.referrer) }));
    if (src) updateSourceCookie(src);
  }, [permission, eligible]);
}

/** Do not attach an old referral to a new account if cookie removal failed offline. */
export function RefField({ signUp = false }: { signUp?: boolean }) {
  const { guideTag } = useRootData();
  const permission = useCookieChoice();
  if (!guideTag || permission !== "allow") return null;
  let ref = "";
  try {
    ref = cleanRef(sessionStorage.getItem(REF_KEY)) ?? cleanRef(new URLSearchParams(location.search).get("ref")) ?? "";
  } catch { /* Storage may be disabled. */ }
  return <>
    <input type="hidden" name="ref" value={ref} />
    {signUp && <input type="hidden" name="allowSource" value="yes" />}
  </>;
}
