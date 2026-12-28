/**
 * Things a page shows once and can't show again: a new key, a signing secret, a hand-over link. Whoever is looking at one
 * often leaves for another app and comes back, so the page must not drop it by itself. Two halves:
 *   - spread SHOWN_ONCE on the outermost element of the thing: a stale tab (lib/build.ts) doesn't reload over it;
 *   - read it through useKept when it comes as the page's action data, which React Router drops on more than leaving.
 */
import { useState } from "react";
import { useLocation } from "react-router";

export const SHOWN_ONCE = { "data-shown-once": "" } as const;

/**
 * Is something shown only once on the page now, on screen or scrolled off it? Not what sits in a closed menu, a closed
 * fold or under display: none: a menu can keep a copy of a key long after the person is done with it, and a tab held
 * for that would never pick up a new version.
 */
export function showsOnce(): boolean {
  return [...document.querySelectorAll<HTMLElement>("[data-shown-once]")].some((el) =>
    // Browsers without checkVisibility: no box at all, or inside a closed fold.
    typeof el.checkVisibility === "function" ? el.checkVisibility() : el.getClientRects().length > 0 && !el.closest("details:not([open])"),
  );
}

export type Kept<T> = { address: string; answer: T | undefined };

/** What is kept now: a new answer replaces the old one, no answer leaves it, another address forgets it. */
export function keepAnswer<T>(kept: Kept<T>, address: string, answer: T | undefined): Kept<T> {
  if (kept.address === address && (answer === undefined || answer === kept.answer)) return kept;
  return { address, answer };
}

/**
 * The newest answer this component has had at this address, also after React Router has dropped it: a link to a place on
 * the page, or a refresh of the page's data, clears action data. Pass only the answers worth keeping (undefined for any
 * other), as the object React Router gave: they are told apart by identity. The address is the path and query, so a
 * real move (another list's settings, Back to another page) forgets it and a change of hash doesn't.
 */
export function useKept<T extends object>(answer: T | undefined): T | undefined {
  const { pathname, search } = useLocation();
  const address = pathname + search;
  const [kept, setKept] = useState<Kept<T>>({ address, answer });
  const now = keepAnswer(kept, address, answer);
  // Set while rendering, as React advises for state that follows its inputs: nothing is painted in between.
  if (now !== kept) setKept(now);
  return now.answer;
}
