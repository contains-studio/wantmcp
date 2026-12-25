import { friendlyError } from "./errors.ts";

type Failure = { status: number; code: string; message: string; details?: unknown };

/** Sharing is paused on the server: nothing shared can be opened, used or published. A person's own themes still work. */
export const isPaused = (err: Pick<Failure, "status" | "code">) => err.status === 503 && err.code === "unavailable";

const FIELDS = { name: "Name", description: "Description", display_name: "Display name", about: "About" } as const;
export type ThemeField = keyof typeof FIELDS;
/** The field a refusal is about, when it names one: its message goes beside that field. */
export function themeField(err: Failure): ThemeField | undefined {
  return err.code === "invalid" ? (/^(name|description|display_name|about)\b/.exec(err.message)?.[1] as ThemeField | undefined) : undefined;
}
const sentence = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);

/** One plain sentence for each way the API can refuse something about themes and profiles, where the person meets it. */
export function themeError(err: Failure, intent: string): string {
  if (isPaused(err)) return "Sharing is paused for now. Nothing changed, and your own themes still work.";
  switch (err.code) {
    case "not_found":
      return intent === "use" ? "This theme isn't shared any more." : "That theme isn't yours any more. Reload the page to see the ones you have.";
    case "conflict":
      if (intent === "undo") return "There's nothing to undo. Only the last change can be undone, once.";
      return /\bhandle\b/i.test(err.message) ? "That username is taken. Try another." : sentence(err.message);
    case "rate_limited":
      if (/max_per_account|as many as an account can keep/.test(err.message)) return "You have as many themes as an account can keep. Delete one to make room.";
      if (/publishes_per_day|published today/.test(err.message)) return "You've shared as many themes as you can today. Try again tomorrow.";
      return friendlyError(err);
    case "invalid": {
      // The API's own words, with the field called what the page calls it.
      const field = themeField(err);
      return field ? sentence(FIELDS[field] + err.message.slice(field.length)) : friendlyError(err);
    }
    case "forbidden":
      return sentence(friendlyError(err));
  }
  return friendlyError(err);
}
