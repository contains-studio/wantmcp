import { Sticker } from "~/components/Sticker";
/**
 * Needs you (owner, 29 Nov 2026: "i want to be able to quickly answer without having to scroll. answering shows the
 * next card. this is especially helpful on mobile"; SPEC 32). One card at a time. Top to bottom: where it is ("3 of 9 ·
 * <list>"), the item (its title opens it in its list), who and when, everything attached (a strip that swipes), the
 * item's details and latest update in a line or two, what is asked, and the answers. On a phone the answers are on
 * screen without scrolling: the pictures give up height first; many answers are drawn smaller.
 *
 * An answer is held for 5 seconds with Undo, then sent (the API has no "unanswer"); the next card shows at once.
 * Without JavaScript every action is a plain form post that comes back to the next card.
 *
 * Light however much is attached: the first two pictures load at once, the rest as the strip scrolls; a video is a
 * placeholder until tapped (a file loads nothing first; YouTube, Vimeo and Loom get no frame until tapped); only the next
 * card's first picture is fetched ahead.
 */
import { useEffect, useRef, useState } from "react";
import { Link, useFetcher } from "react-router";
import { ActorTag } from "~/components/ActorTag";
import { Time } from "~/components/Time";
import { fitLine, rawFieldParts } from "~/lib/fields";
import { formatMoney } from "~/lib/format";
import { noticePath } from "~/lib/routines";
import type { ActorRef, FieldValue, NeedsYouCard, NeedsYouMedia, NeedsYouQuestionCard } from "~/lib/types";

/** A video page we can play in place once tapped (privacy-friendly forms); null for anything else. */
export function embedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtube.com" || host === "m.youtube.com") {
      const id = u.searchParams.get("v") ?? (u.pathname.startsWith("/shorts/") ? u.pathname.split("/")[2] : null);
      return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0` : null;
    }
    if (host === "youtu.be") return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(u.pathname.slice(1))}?autoplay=1&rel=0`;
    if (host === "vimeo.com" && /^\/\d+/.test(u.pathname)) return `https://player.vimeo.com/video/${u.pathname.split("/")[1]}?autoplay=1&dnt=1`;
    if (host === "loom.com" && u.pathname.startsWith("/share/")) return `https://www.loom.com/embed/${u.pathname.split("/")[2]}?autoplay=1`;
  } catch {
    /* not a URL */
  }
  return null;
}
const isFile = (url: string) => /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url);
const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};
const imageSrc = (m: NeedsYouMedia) => m.src ?? m.url;

function Video({ m }: { m: NeedsYouMedia }) {
  const [on, setOn] = useState(false);
  const embed = embedUrl(m.url);
  const label = m.alt ?? "Video";
  if (on && embed)
    return <iframe src={embed} title={label} className="ny-media-el" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />;
  if (on && isFile(m.url)) return <video src={m.url} poster={m.poster} className="ny-media-el" controls autoPlay preload="none" playsInline aria-label={label} />;
  const playable = !!embed || isFile(m.url);
  return (
    <a
      href={m.url}
      target="_blank"
      rel="noopener noreferrer nofollow ugc"
      className="ny-video"
      style={m.poster ? { backgroundImage: `url("${m.poster}")` } : undefined}
      onClick={(e) => {
        if (!playable) return;
        e.preventDefault();
        setOn(true);
      }}
    >
      <span className="ny-play" aria-hidden="true">
        ▶
      </span>
      <span className="ny-video-label">{label}</span>
      <span className="ny-video-host">{embed ? hostOf(m.url) : isFile(m.url) ? "Video" : hostOf(m.url)}</span>
      <span className="sr-only">{playable ? ", plays here" : " (opens in a new tab)"}</span>
    </a>
  );
}

/** A picture that can't be shown (our proxy refused it, or the host failed) links out instead of leaving a hole. */
function Picture({ m, eager, onOpen }: { m: NeedsYouMedia; eager: boolean; onOpen: () => void }) {
  const [failed, setFailed] = useState(false);
  // Beyond the first two, a picture loads only as the strip comes near it (the browser's own lazy loading reaches far
  // ahead in a sideways strip). Without JavaScript the <noscript> copy loads it.
  const [near, setNear] = useState(eager);
  const img = useRef<HTMLImageElement>(null);
  const box = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    // Failed before hydration attached onError.
    const el = img.current;
    if (el && el.complete && el.currentSrc && el.naturalWidth === 0) setFailed(true);
  }, []);
  useEffect(() => {
    if (near || !box.current) return;
    const strip = box.current.closest(".ny-strip");
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && setNear(true), { root: strip, rootMargin: "0px 40% 0px 0px" });
    io.observe(box.current);
    return () => io.disconnect();
  }, [near]);
  if (failed)
    return (
      <a href={m.url} target="_blank" rel="noopener noreferrer nofollow ugc" className="ny-video ny-nopic">
        <span className="ny-video-label">Picture not shown here</span>
        <span className="ny-video-host">Open it on {hostOf(m.url) || "its site"}</span>
      </a>
    );
  return (
    <a
      href={m.url}
      target="_blank"
      rel="noopener noreferrer nofollow ugc"
      className="ny-image"
      ref={box}
      onClick={(e) => {
        e.preventDefault();
        onOpen();
      }}
    >
      {near ? (
        <img ref={img} src={imageSrc(m)} alt={m.alt ?? ""} width={m.width} height={m.height} loading={eager ? "eager" : "lazy"} decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
      ) : (
        <noscript>
          <img src={imageSrc(m)} alt={m.alt ?? ""} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
        </noscript>
      )}
      <span className="sr-only"> (full size)</span>
    </a>
  );
}

/** Every picture and video, in order, in a strip that swipes; "+N" says how many more; a picture opens full size. */
export function MediaStrip({ media, count, eager = 2 }: { media: NeedsYouMedia[]; count: number; eager?: number }) {
  const [full, setFull] = useState<NeedsYouMedia | null>(null);
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (full) box.current?.showModal();
  }, [full]);
  return (
    <div className="ny-media" role="group" aria-label={count === 1 ? "Attached" : `Attached: ${count}`}>
      <ul className="ny-strip">
        {media.map((m, i) => (
          <li key={`${m.url}-${i}`} className={`ny-slide ${m.kind === "video" ? "is-video" : ""}`}>
            {m.kind === "image" ? (
              <Picture m={m} eager={i < eager} onOpen={() => setFull(m)} />
            ) : (
              <Video m={m} />
            )}
          </li>
        ))}
      </ul>
      {count > 1 && (
        <span className="ny-more-count" aria-hidden="true">
          +{count - 1}
        </span>
      )}
      {full && (
        <dialog ref={box} className="ny-full" aria-label={full.alt || "Picture"} onClose={() => setFull(null)} onClick={(e) => e.target === box.current && box.current.close()}>
          <img src={imageSrc(full)} alt={full.alt ?? ""} />
          <div className="ny-full-bar">
            <a href={full.url} target="_blank" rel="noopener noreferrer nofollow ugc" className="link inline-flex min-h-11 items-center">
              Open the original
            </a>
            <button type="button" className="btn btn-sm" onClick={() => box.current?.close()}>
              Close
            </button>
          </div>
        </dialog>
      )}
    </div>
  );
}

/** What a tap sends: the form fields of an intent the page's action already handles. */
export type CardAction = { fields: Record<string, string>; done: string };

function Act({ action, onAct, className, children }: { action: CardAction; onAct: (a: CardAction) => void; className: string; children: React.ReactNode }) {
  return (
    <form
      method="post"
      className="contents"
      onSubmit={(e) => {
        e.preventDefault();
        onAct(action);
      }}
    >
      {Object.entries(action.fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <button className={className}>{children}</button>
    </form>
  );
}

/** A second tap for what can't be taken back (Reject, Not this time); without JavaScript, a fold with the confirm. */
function Twice({ action, label, confirm, onAct }: { action: CardAction; label: string; confirm: string; onAct: (a: CardAction) => void }) {
  return (
    <details className="ny-twice">
      <summary className="ny-option is-quiet">{label}</summary>
      <Act action={action} onAct={onAct} className="ny-option is-danger">
        {confirm}
      </Act>
    </details>
  );
}

function Write({ card, onAct, open = false }: { card: NeedsYouQuestionCard; onAct: (a: CardAction) => void; open?: boolean }) {
  const q = card.question;
  const [text, setText] = useState("");
  const form = (
    <form
      method="post"
      className="ny-write"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) onAct({ fields: { intent: "answer-question", question_id: q.id, text: text.trim() }, done: `Answered “${text.trim().slice(0, 40)}”` });
      }}
    >
      <input type="hidden" name="intent" value="answer-question" />
      <input type="hidden" name="question_id" value={q.id} />
      <label className="sr-only" htmlFor={`${card.id}-a`}>
        Your answer
      </label>
      <textarea id={`${card.id}-a`} name="text" required maxLength={2000} className="textarea" placeholder="Your answer…" value={text} onChange={(e) => setText(e.target.value)} />
      <button className="btn btn-want w-fit">Send</button>
    </form>
  );
  if (open) return form;
  return (
    <details className="ny-else">
      <summary className="ny-option is-quiet">Something else…</summary>
      {form}
    </details>
  );
}

/** The card's answers, by kind (SPEC 32.1). */
function Actions({ card, onAct }: { card: NeedsYouCard; onAct: (a: CardAction) => void }) {
  switch (card.kind) {
    case "question": {
      const q = card.question;
      const many = q.options.length > 4 || q.options.join("").length > 120;
      return (
        <div className={`ny-actions ${many ? "is-many" : ""}`}>
          {q.options.map((o) => (
            <Act key={o} action={{ fields: { intent: "answer-question", question_id: q.id, text: o }, done: `Answered “${o.slice(0, 40)}”` }} onAct={onAct} className="ny-option">
              {o}
            </Act>
          ))}
          {q.options.length > 0 ? <Write card={card} onAct={onAct} /> : <Write card={card} onAct={onAct} open />}
        </div>
      );
    }
    case "suggestion": {
      const id = card.suggestion.entry.id;
      return (
        <div className="ny-actions">
          <Act action={{ fields: { intent: "promote", entry_id: id }, done: "Added to the list" }} onAct={onAct} className="ny-option is-main">
            Add to the list
          </Act>
          <Twice action={{ fields: { intent: "reject", entry_id: id }, done: "Rejected" }} label="Reject" confirm="Reject it" onAct={onAct} />
          <Act action={{ fields: { intent: "mark-spam-entry", entry_id: id }, done: "Marked as spam" }} onAct={onAct} className="ny-option is-quiet">
            Mark as spam
          </Act>
        </div>
      );
    }
    case "held_item": {
      if (!card.item) return null;
      const id = card.item.id;
      return (
        <div className="ny-actions">
          <Act action={{ fields: { intent: "accept-item", item_id: id }, done: "Added" }} onAct={onAct} className="ny-option is-main">
            {card.held_item.proposed_by ? "Add it back" : "Accept"}
          </Act>
          <Twice action={{ fields: { intent: "delete-item", item_id: id }, done: "Removed" }} label="Not this time" confirm="Remove it" onAct={onAct} />
          {!card.held_item.proposed_by && (
            <Act action={{ fields: { intent: "mark-spam-item", item_id: id }, done: "Marked as spam" }} onAct={onAct} className="ny-option is-quiet">
              Mark as spam
            </Act>
          )}
        </div>
      );
    }
    case "notice":
      return (
        <div className="ny-actions">
          <a href={`/app/notices/${encodeURIComponent(card.notice.id)}/open?to=${encodeURIComponent(noticePath(card.notice.link))}`} className="ny-option is-main">
            Open
          </a>
          <Act action={{ fields: { intent: "notice-seen", notice_id: card.notice.id }, done: "Dismissed" }} onAct={onAct} className="ny-option is-quiet">
            Dismiss
          </Act>
        </div>
      );
    default: {
      const _exhaustive: never = card;
      return _exhaustive;
    }
  }
}

/** What is asked, by kind: the question; a suggestion from outside (its words are theirs); a held item; a notice. */
function Ask({ card }: { card: NeedsYouCard }) {
  switch (card.kind) {
    case "question":
      return <p className="ny-ask">{card.question.text}</p>;
    case "suggestion": {
      const e = card.suggestion.entry;
      const p = e.current_price;
      return (
        <div className="ny-ask">
          <p className="ny-from">From outside</p>
          <p>
            {e.title}
            {p ? <> · {formatMoney(p.price, p.currency)}</> : null}
            {e.retailer ? ` at ${e.retailer}` : ""}
          </p>
          {e.product_url && (
            <a href={e.product_url} target="_blank" rel="noopener noreferrer nofollow ugc" className="link ny-ask-link tap-44 inline-block">
              {hostOf(e.product_url)}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
        </div>
      );
    }
    case "held_item":
      return (
        <div className="ny-ask">
          <p className="ny-from">{card.held_item.proposed_by ? card.held_item.proposed_by.note : "From outside, not on the list yet"}</p>
        </div>
      );
    case "notice":
      return (
        <div className="ny-ask">
          {card.notice.what === "field_matched" && <p className="ny-from">Field match</p>}
          <p>{card.notice.text}</p>
        </div>
      );
    default: {
      const _exhaustive: never = card;
      return _exhaustive;
    }
  }
}

function cardActor(card: NeedsYouCard): ActorRef | null {
  switch (card.kind) {
    case "question":
      return card.question.asked_by;
    case "suggestion":
      return card.suggestion.entry.author;
    case "held_item":
      return card.held_item.created_by;
    case "notice":
      return null;
    default: {
      const _exhaustive: never = card;
      return _exhaustive;
    }
  }
}

function cardTitle(card: NeedsYouCard): string {
  if (card.item) return card.item.text;
  if (card.kind === "notice") return card.notice.text;
  return card.list.title;
}

/** Compact muted `·`-joined field value line on a Needs you card, strictly bounded to one line. */
function ItemFields({ fields }: { fields: Record<string, FieldValue> | undefined }) {
  const parts = rawFieldParts(fields);
  if (!parts.length) return null;
  const { shown, more } = fitLine(parts, 44, 4);
  return (
    <p className="ny-fields">
      {shown.map((p, i) => (
        <span key={p.key}>
          {i > 0 && (
            <>
              <span aria-hidden="true" className="field-sep">
                {" · "}
              </span>
              <span className="sr-only">, </span>
            </>
          )}
          {p.text}
        </span>
      ))}
      {more > 0 && <span className="field-more"> +{more}</span>}
    </p>
  );
}

export function NeedsYouCardView({
  card,
  position,
  total,
  next,
  onAct,
  skipHref,
  onSkip,
}: {
  card: NeedsYouCard;
  position: number;
  total: number;
  next?: NeedsYouCard;
  onAct: (a: CardAction) => void;
  skipHref?: string;
  onSkip?: () => void;
}) {
  // A card beyond a page's first 3 came with its first picture only: the rest are read when it comes up.
  const more = useFetcher<{ card: NeedsYouCard | null }>();
  useEffect(() => {
    if (card.media_count > card.media.length && more.state === "idle" && !more.data) more.load(`/app/needs-you/card/${encodeURIComponent(card.id)}`);
  }, [card.id]);
  const media = more.data?.card?.media.length ? more.data.card.media : card.media;
  const title = cardTitle(card);
  const href = card.item?.url ? new URL(card.item.url).pathname + new URL(card.item.url).hash : `/l/${encodeURIComponent(card.list.id)}`;
  const nextImage = next?.media.find((m) => m.kind === "image");
  const by = cardActor(card);
  return (
    <article className="ny-card" aria-labelledby={`${card.id}-h`}>
      <p className="ny-top">
        <Sticker name="needs-you" size={24} />
        <span>
          {position} of {total}
        </span>
        <span aria-hidden="true"> · </span>
        <Link to={`/l/${encodeURIComponent(card.list.id)}`} className="link ny-list">
          <span className="truncate">{card.list.title}</span>
        </Link>
        {(skipHref || onSkip) && (
          <a
            href={skipHref}
            className="ny-skip"
            onClick={(e) => {
              if (!onSkip) return;
              e.preventDefault();
              onSkip();
            }}
          >
            Skip
          </a>
        )}
      </p>
      <h2 id={`${card.id}-h`} className="ny-title">
        <Link to={href}>{title}</Link>
      </h2>
      <p className="ny-context">
        {by && <ActorTag actor={by} compact />}
        <span className="min-w-0 truncate">{by ? "" : card.context}</span>
        <Time ts={card.created_at} />
      </p>
      <ItemFields fields={card.item?.fields} />
      {media.length > 0 && <MediaStrip media={media} count={Math.max(card.media_count, media.length)} />}
      {(card.item?.details_preview || card.latest_entry) && (
        <div className="ny-about">
          {card.item?.details_preview && <p className="ny-details">{card.item.details_preview}</p>}
          {card.latest_entry && (
            <p className="ny-latest">
              Latest: <span className="text-ink">{card.latest_entry.title}</span> · <Time ts={card.latest_entry.created_at} />
            </p>
          )}
        </div>
      )}
      <Ask card={card} />
      <Actions card={card} onAct={onAct} />
      {/* Only the next card's first picture is fetched ahead. */}
      {nextImage && <link rel="prefetch" as="image" href={imageSrc(nextImage)} />}
    </article>
  );
}
