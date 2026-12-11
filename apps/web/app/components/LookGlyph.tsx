import { useId, type CSSProperties, type ReactNode } from "react";
import type { ThemeView } from "~/themes/view";

/**
 * A layout as a small swatch (list settings › Look): its structure drawn without words (a table for Sheet, boxes to
 * tick for Checklist, columns for Board, and so on) in the look's own colours, so a board is blue-banded, Heat is its
 * gradient from hot to cool (owner, 27 Nov 2026), Tracker is dark, and an occasion re-colours all of them. It stands where a miniature of the page was too
 * small to read; one large real picture (LookFrame) shows the chosen look. The colours are the look's own custom
 * properties (`view.style`), never copied here. Decorative: the name beside it is the label.
 */
const GLYPHS: Record<string, ReactNode | ((id: string) => ReactNode)> = {
  // A table: names and a price column, under the sheet's accent line.
  sheet: (
    <>
      <rect className="g-want" x="0" y="0" width="32" height="2" />
      <path className="g-rule" d="M3 9.4h26M3 14.6h26M21 4.6v15" />
      {[5.6, 10.9, 16.1].map((y, i) => (
        <g key={y}>
          <rect x="4" y={y} width={[12, 9, 13][i]} height="2" rx="1" />
          <rect x="23.5" y={y} width="4.5" height="2" rx="1" opacity="0.6" />
        </g>
      ))}
    </>
  ),
  // Boxes to tick, the first one done.
  today: (
    <>
      <rect className="g-want" x="4" y="3.6" width="4" height="4" rx="1.1" />
      <path className="g-tick" d="M4.9 5.7l0.9 0.9 1.5-1.8" />
      <rect className="g-box" x="4.5" y="9.5" width="3" height="3" rx="0.8" />
      <rect className="g-box" x="4.5" y="14.9" width="3" height="3" rx="0.8" />
      <rect x="11" y="4.6" width="11" height="2" rx="1" opacity="0.45" />
      <rect x="11" y="10" width="16" height="2" rx="1" />
      <rect x="11" y="15.4" width="13" height="2" rx="1" />
    </>
  ),
  // Daily agenda: serif-style date bar, two-tab pill bar, rounded card with circle checkboxes and tag pills.
  agenda: (
    <>
      <rect x="3.5" y="2.2" width="14" height="2.2" rx="1" />
      <rect className="g-box" x="3.5" y="5.7" width="25" height="3.2" rx="1.6" />
      <rect className="g-want" x="4.1" y="6.2" width="12" height="2.2" rx="1.1" />
      <rect className="g-box" x="3.5" y="10.4" width="25" height="9.4" rx="2" />
      <circle className="g-box" cx="6.5" cy="13.2" r="1.2" />
      <rect x="9.3" y="12.2" width="13" height="1.5" rx="0.75" />
      <rect x="9.3" y="14.3" width="5" height="1.1" rx="0.55" opacity="0.45" />
      <path className="g-rule" d="M5 16.4h22" />
      <circle className="g-box" cx="6.5" cy="18" r="1.2" />
      <rect x="9.3" y="17.3" width="10" height="1.5" rx="0.75" />
    </>
  ),
  // Interactive month calendar: accent header bar, 7-column day grid with highlighted day, and day items underneath.
  calendar: (
    <>
      <rect className="g-want" x="3.4" y="2.3" width="11" height="2" rx="1" />
      <rect x="23" y="2.5" width="5.6" height="1.6" rx="0.8" opacity="0.35" />
      {[0, 1, 2, 3, 4, 5, 6].map((col) => {
        const x = 3.4 + col * 3.8;
        return (
          <g key={col}>
            <rect
              x={x}
              y="6"
              width="2.4"
              height="2.1"
              rx="0.6"
              className={col === 3 ? "g-want" : undefined}
              opacity={col === 3 ? 1 : col === 0 ? 0.2 : 0.45}
            />
            <rect x={x} y="9.2" width="2.4" height="2.1" rx="0.6" opacity={col === 5 ? 0.8 : 0.35} />
          </g>
        );
      })}
      <path className="g-rule" d="M3.4 13.1h25.2" />
      <circle className="g-want" cx="4.7" cy="15.7" r="1.15" />
      <rect x="7.4" y="14.9" width="14.5" height="1.6" rx="0.8" />
      <circle className="g-box" cx="4.7" cy="18.8" r="1.05" />
      <rect x="7.4" y="18" width="10.5" height="1.6" rx="0.8" opacity="0.65" />
    </>
  ),
  // Split panel + map pins: list rows on left, roads and pins on right.
  map: (
    <>
      <path className="g-rule" d="M12.5 2v18" />
      <rect className="g-want" x="2.5" y="4" width="7.5" height="2" rx="1" />
      <rect x="2.5" y="8" width="6.2" height="1.5" rx="0.75" opacity="0.65" />
      <rect x="2.5" y="11.2" width="7.2" height="1.5" rx="0.75" opacity="0.5" />
      <rect x="2.5" y="14.4" width="5.5" height="1.5" rx="0.75" opacity="0.4" />
      <path className="g-rule" d="M14.5 7.5l14-2.5M16 17l12-4.5M20.5 3.2l2.2 15.6" />
      <circle className="g-want" cx="19" cy="9.2" r="2.2" />
      <circle className="g-want" cx="25.5" cy="13.8" r="1.9" />
      <circle className="g-box" cx="24.5" cy="6.2" r="1.5" />
    </>
  ),
  // 3-pane workspace: left sidebar, center task rows with selected highlight, right inspector pane.
  planner: (
    <>
      <path className="g-rule" d="M8.5 2v18M21.5 2v18" />
      <rect x="2.2" y="3.5" width="4.4" height="1.6" rx="0.8" opacity="0.55" />
      <rect className="g-want" x="2.2" y="6.8" width="4.4" height="1.8" rx="0.9" />
      <rect x="2.2" y="10.4" width="4.4" height="1.6" rx="0.8" opacity="0.4" />
      <rect x="2.2" y="13.6" width="3.6" height="1.6" rx="0.8" opacity="0.4" />
      <rect x="10.2" y="3.5" width="6.5" height="1.8" rx="0.9" />
      <rect className="g-want" x="10.2" y="7" width="9.6" height="2.6" rx="1" opacity="0.3" />
      <rect x="11.2" y="7.7" width="6.4" height="1.2" rx="0.6" />
      <rect x="10.2" y="11.3" width="8.5" height="1.4" rx="0.7" opacity="0.7" />
      <rect x="10.2" y="14.5" width="7.2" height="1.4" rx="0.7" opacity="0.5" />
      <rect x="23.2" y="3.5" width="6.6" height="1.8" rx="0.9" />
      <rect x="23.2" y="7.2" width="6.2" height="1.3" rx="0.65" opacity="0.55" />
      <rect x="23.2" y="10.1" width="5.2" height="1.3" rx="0.65" opacity="0.45" />
      <rect className="g-want" x="23.2" y="15.8" width="6.6" height="2.4" rx="1.2" />
    </>
  ),
  // A written page: a heading, then lines of text.
  doc: (
    <>
      <rect x="4" y="4" width="12" height="3.2" rx="1" />
      <rect x="4" y="10" width="24" height="1.5" rx="0.75" opacity="0.6" />
      <rect x="4" y="13.2" width="24" height="1.5" rx="0.75" opacity="0.6" />
      <rect x="4" y="16.4" width="15" height="1.5" rx="0.75" opacity="0.6" />
    </>
  ),
  // Columns of cards under the board's band.
  board: (
    <>
      <rect className="g-band" x="0" y="0" width="32" height="6.5" />
      <rect x="3" y="9" width="7.4" height="5" rx="1.2" opacity="0.85" />
      <rect x="3" y="15.2" width="7.4" height="3.6" rx="1.2" opacity="0.5" />
      <rect x="12.3" y="9" width="7.4" height="3.4" rx="1.2" opacity="0.85" />
      <rect x="12.3" y="13.6" width="7.4" height="5.2" rx="1.2" opacity="0.5" />
      <rect x="21.6" y="9" width="7.4" height="6.4" rx="1.2" opacity="0.85" />
    </>
  ),
  // Groups that fold, each under its own heading.
  sections: (
    <>
      <rect className="g-box" x="3.5" y="3.5" width="25" height="15" rx="2" />
      <path className="g-rule" d="M3.5 11h25" />
      <path className="g-tick g-ink" d="M6 6.3l1.3 1.4 1.3-1.4M6 13.8l1.3 1.4 1.3-1.4" />
      <rect x="11" y="6" width="9" height="2" rx="1" />
      <rect x="11" y="13.5" width="12" height="2" rx="1" />
    </>
  ),
  // Bars, one gradient from hot to cool running down all of them (the same sRGB mix the look itself uses).
  heat: (id) => (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="3" x2="0" y2="19" gradientUnits="userSpaceOnUse">
          <stop offset="0" className="g-hot" />
          <stop offset="1" className="g-cool" />
        </linearGradient>
      </defs>
      {[3, 6.3, 9.6, 12.9, 16.2].map((y) => (
        <rect key={y} x="3" y={y} width="26" height="2.8" rx="1" fill={`url(#${id})`} />
      ))}
    </>
  ),
  // Dense rows: an id, a title, a state.
  tracker: (
    <>
      {[4, 9.5, 15].map((y, i) => (
        <g key={y}>
          <rect className="g-box" x="3.5" y={y} width="6.5" height="3" rx="1.5" />
          <rect x="12" y={y + 0.5} width={[11, 8, 10][i]} height="2" rx="1" />
          {i === 0 ? <circle className="g-want" cx="27" cy={y + 1.5} r="1.7" /> : <circle className="g-box" cx="27" cy={y + 1.5} r="1.3" />}
        </g>
      ))}
    </>
  ),
  // Photo cards of different heights.
  gallery: (
    <>
      <rect x="3" y="3" width="12.3" height="9.4" rx="1.6" opacity="0.3" />
      <circle cx="6.6" cy="6.3" r="1.3" />
      <path d="M4.4 11.2l3.3-3.4 2.2 2.1 1.6-1.4 2.6 2.7z" />
      <rect x="16.7" y="3" width="12.3" height="5" rx="1.6" opacity="0.55" />
      <rect x="3" y="13.8" width="12.3" height="5.2" rx="1.6" opacity="0.55" />
      <rect x="16.7" y="9.4" width="12.3" height="9.6" rx="1.6" opacity="0.3" />
      <circle cx="20.3" cy="12.7" r="1.3" />
      <path d="M18.1 17.8l3.3-3.4 2.2 2.1 1.6-1.4 2.6 2.7z" />
    </>
  ),
};

/** A layout nobody has drawn yet: plain rows. */
const FALLBACK = (
  <>
    <rect x="4" y="5" width="24" height="2.4" rx="1.2" />
    <rect x="4" y="9.8" width="24" height="2.4" rx="1.2" opacity="0.6" />
    <rect x="4" y="14.6" width="24" height="2.4" rx="1.2" opacity="0.6" />
  </>
);

/** The few of a look's colours the swatch uses, light and dark. */
const KEYS = ["paper", "ink", "want", "want-ink", "occ-band", "occ-hot", "occ-cool"];

export function LookGlyph({ view, className = "" }: { view: Pick<ThemeView, "template" | "style">; className?: string }) {
  // A gradient is found by its id, and each swatch has its own colours: an id of its own.
  const id = `lg${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const glyph = GLYPHS[view.template] ?? FALLBACK;
  const style: Record<string, string> = {};
  for (const mode of ["tl", "td"]) for (const k of KEYS) if (view.style[`--${mode}-${k}`]) style[`--${mode}-${k}`] = view.style[`--${mode}-${k}`];
  return (
    <svg viewBox="0 0 32 22" className={`look-glyph ${className}`} style={style as CSSProperties} aria-hidden="true" focusable="false">
      {typeof glyph === "function" ? glyph(id) : glyph}
    </svg>
  );
}
