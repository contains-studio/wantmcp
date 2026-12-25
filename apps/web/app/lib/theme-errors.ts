import { friendlyError } from "./errors.ts";
import type { Theme } from "./types.ts";

type Failure = { status: number; code: string; message: string; details?: unknown };

/** Sharing is paused on the server: nothing shared can be opened, used or published. A person's own themes still work. */
export const isPaused = (err: Pick<Failure, "status" | "code">) => err.status === 503 && err.code === "unavailable";

const FIELDS = { name: "Name", description: "Description", display_name: "Display name", about: "About" } as const;
export type ThemeField = keyof typeof FIELDS;
/** The field a refusal is about, when it names one: its message goes beside that field. */
export function themeField(err: Failure): ThemeField | undefined {
  return err.code === "invalid" ? (/^(name|description|display_name|about)\b/.exec(err.message)?.[1] as ThemeField | undefined) : undefined;
}
/** Refused because the account keeps as many themes as it can. */
export const isFull = (err: Failure) => err.code === "rate_limited" && /max_per_account|as many as an account can keep/.test(err.message);
type CannotShare = NonNullable<Theme["cannot_share"]>;
/** Which of the reasons a theme says beforehand (`cannot_share`) a refusal to publish it gave: it can come to hold after the page was drawn. */
export const refusedShare = (err: Failure): CannotShare | null =>
  err.code !== "forbidden" ? null : /someone else's theme, unchanged/.test(err.message) ? "unchanged_copy" : /took this theme down/.test(err.message) ? "taken_down" : null;
/** Said in place of the button to share it. `author`: the username it is credited to, when that is still public. */
export const cannotShare = (why: CannotShare, author: string | null): string =>
  why === "taken_down"
    ? "The Want MCP took this theme down, so it can't be shared again. You can still use it."
    : `This is still ${author ? `${author}'s` : "someone else's"} theme. Ask your agent to change its colors, type or corners, then you can share it.`;

/** Why the theme a browser was using before signing in isn't on now. Anything but an API's own refusal took too long or broke. */
export function notKept(err: unknown): string {
  const e = err as Partial<Failure> | null;
  if (typeof e?.status !== "number" || typeof e.code !== "string") return "The theme you were using took too long to save, so it may not be on. You can use it again from its page.";
  const why = isPaused(e as Failure) ? "Sharing is paused for now." : themeError(e as Failure, "use");
  return `The theme you were using couldn't be kept. ${why}`;
}

const sentence = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);

/** One plain sentence for each way the API can refuse something about themes and profiles, where the person meets it. */
export function themeError(err: Failure, intent: string): string {
  if (isPaused(err)) return "Sharing is paused for now. Nothing changed, and your own themes still work.";
  switch (err.code) {
    case "not_found":
      return intent === "use" ? "This theme isn't shared any more." : "That theme isn't yours any more. Reload the page to see the ones you have.";
    case "conflict":
      // Two changes crossed: a person pressed Share while their agent was at the same theme.
      if (/at the same time/.test(err.message)) return "Something else changed this theme at the same moment. Look at it again, then try once more.";
      if (intent === "undo") return "There's nothing to undo. Only the last change can be undone, once.";
      return /\bhandle\b/i.test(err.message) ? "That username is taken. Try another." : sentence(err.message);
    case "rate_limited":
      if (isFull(err)) return "You have as many themes as an account can keep. Delete one to make room.";
      if (/publishes_per_day|published today/.test(err.message)) return "You've shared as many themes as you can today. Try again tomorrow.";
      return friendlyError(err);
    case "invalid": {
      // The API's own words, with the field called what the page calls it.
      const field = themeField(err);
      return field ? sentence(FIELDS[field] + err.message.slice(field.length)) : friendlyError(err);
    }
    case "forbidden": {
      const why = refusedShare(err);
      return why && (intent === "publish" || why === "taken_down") ? cannotShare(why, null) : sentence(friendlyError(err));
    }
  }
  return friendlyError(err);
}
