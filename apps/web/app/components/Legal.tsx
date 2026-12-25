import { StickerHeading } from "~/components/Sticker";
export const CONTACT_EMAIL = "hello@sharelist.app";
export const EFFECTIVE_DATE = "24 November 2026";
// The day in the US, where the owner is: dated by their calendar, not UTC's.
export const UPDATED_DATE = "29 November 2026";
/** /privacy with its routines part (shown once routines are launched for the reader): the day it was updated for them. */
export const ROUTINES_UPDATED_DATE = "29 November 2026";

export function ContactLink() {
  return (
    <a href={`mailto:${CONTACT_EMAIL}`} className="link">
      {CONTACT_EMAIL}
    </a>
  );
}

export function LegalPage({
  title,
  updated = UPDATED_DATE,
  notice,
  children,
}: {
  title: string;
  updated?: string;
  /** What changed on that date, said under it (the terms promise to "say so on the site"). */
  notice?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <article className="wrap prose-page max-w-2xl py-12">
      <p className="eyebrow">Effective {EFFECTIVE_DATE} · updated {updated}</p>
      {notice && <p className="mt-1 text-[0.9rem] text-ink-3">{notice}</p>}
      <StickerHeading sticker={title === "Privacy" ? "private-list" : "research-lists"} className="serif mt-2 mb-6 text-[2.5rem] leading-tight sm:text-[3rem]">{title}</StickerHeading>
      {children}
    </article>
  );
}
