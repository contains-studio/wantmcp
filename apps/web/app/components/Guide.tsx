import { Fragment } from "react";
import { Link } from "react-router";
import { guideParts, guidePlain, type Guide, type GuideAction, type GuideSection } from "~/lib/personas";

/** Where a guide's button goes: starting a list goes through sign-in for someone signed out. */
export function actionHref(a: GuideAction, signedIn: boolean): string {
  return a.to === "/app/new" && !signedIn ? "/login?next=/app/new" : a.to;
}

/**
 * A guide's text with its links: an address on this site is a link in the page; anything else is the other product's
 * own page saying what the words say, opened in a new tab. A link in a sentence is 24px tall to touch (3px above and
 * below the letters, which moves nothing).
 */
export function GuideText({ text }: { text: string }) {
  return (
    <>
      {guideParts(text).map((p, i) =>
        !p.href ? (
          <Fragment key={i}>{p.text}</Fragment>
        ) : p.href.startsWith("/") ? (
          <Link key={i} to={p.href} className="link py-[3px] text-ink">
            {p.text}
          </Link>
        ) : (
          <a key={i} href={p.href} className="link py-[3px]" target="_blank" rel="noopener noreferrer">
            {p.text}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ),
      )}
    </>
  );
}

/**
 * The questions a guide answers, under the sample list: each a heading people type, an answer of two or three lines
 * and, where a choice is being weighed, short paired rows. Then when the facts were checked, and that we are not
 * affiliated with the products named.
 */
export function GuideSections({ guide }: { guide: Guide }) {
  return (
    <div className="wrap grid max-w-4xl gap-12 py-12 sm:gap-14 sm:py-16">
      {guide.sections.map((s, i) => (
        <section key={s.q} aria-labelledby={`q${i}`} className="grid max-w-[40rem] gap-3">
          <h2 id={`q${i}`} className="serif text-[1.5rem] sm:text-[1.75rem]">
            {s.q}
          </h2>
          {s.a && (
            <p className="text-[1.0625rem] text-ink-2">
              <GuideText text={s.a} />
            </p>
          )}
          {s.rows && (
            <dl className="grid border-t border-line">
              {s.rows.map(([lead, line]) => (
                <div key={lead} className="grid gap-1 border-b border-line py-4">
                  <dt className="font-semibold">{lead}</dt>
                  <dd className="text-ink-2">
                    <GuideText text={line} />
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      ))}
      <p className="max-w-[40rem] text-[0.875rem] text-ink-3">
        Facts about other products link to their own pages, checked {guide.checked}. ShareList isn't affiliated with them.
      </p>
    </div>
  );
}

/** Structured data: only the questions the page itself asks and answers, in the page's own words. */
export function guideFaq(sections: GuideSection[]): Record<string, unknown> | null {
  const asked = sections.filter((s) => s.q.endsWith("?"));
  if (asked.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: asked.map((s) => ({
      "@type": "Question",
      name: s.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: [s.a ? guidePlain(s.a) : "", ...(s.rows ?? []).map(([lead, line]) => `${lead}: ${guidePlain(line)}`)].filter(Boolean).join(" "),
      },
    })),
  };
}
