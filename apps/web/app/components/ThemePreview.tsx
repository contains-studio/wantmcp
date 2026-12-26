/**
 * An account theme, drawn as the pages people use: the top bar, a card with a list row, both kinds of button, a field
 * and all three weights of text. A picture, not controls: one image with a name, nothing in it can be focused.
 */
import type { ThemeColors, ThemeDoc } from "~/lib/types";
import { nameSeed, scopeStyle, tileStyle, THEME_KEYS, THEME_LABELS, type Scheme } from "~/themes/theme-doc";
import type { ReactNode } from "react";
import { useRootData } from "~/lib/hooks";
import { Handshake } from "./Logo";

/** Something drawn in one mode. `mode` null: in both, of which the device's own setting shows one, without a script. */
export function ByDevice({ mode, children }: { mode: Scheme | null; children: (mode: Scheme) => ReactNode }) {
  if (mode) return children(mode);
  return (
    <>
      <div className="when-light">{children("light")}</div>
      <div className="when-dark">{children("dark")}</div>
    </>
  );
}

export function ThemePreview({ doc, mode, name, large = false }: { doc: ThemeDoc; mode: Scheme; name: string; large?: boolean }) {
  const { icon } = useRootData();
  return (
    <div role="img" aria-label={`${name}, ${mode} mode: a page with a list, buttons and a field`} className={`theme-scope theme-preview ${large ? "is-large" : ""}`} style={scopeStyle(doc, mode)} data-preview={mode}>
      <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
        <Handshake icon={icon} size={22} />
        <span className="font-display mr-auto text-[1.1rem] leading-none font-extrabold tracking-[-0.055em]">ShareList</span>
        <span className="text-[0.8rem] font-medium underline decoration-1 underline-offset-4">Lists</span>
        <span className="text-[0.8rem] font-medium text-ink-2">Agents</span>
      </div>
      <div className="grid gap-3 p-4">
        <span className="font-display text-[1.35rem] leading-tight font-bold tracking-[-0.03em]">Weekend away</span>
        <div className="card grid gap-2.5 p-3.5">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 h-5 w-5 flex-none rounded-md border-[1.5px] border-line-strong" />
            <div className="grid min-w-0 flex-1 gap-0.5">
              <span className="leading-snug font-semibold">A tent for two</span>
              <span className="text-[0.85rem] text-ink-2">Under 5 pounds, dry in the rain</span>
              <span className="text-[0.78rem] text-ink-3">Found by Claude, 2 hours ago</span>
            </div>
            <span className="font-semibold">$189</span>
          </div>
          <div className="flex items-center gap-2 border-t border-line pt-2.5 text-[0.8rem]">
            <span className="rounded-full bg-want-soft px-2.5 py-0.5 font-semibold text-want">Best price</span>
            <span className="text-ink-3">3 products</span>
          </div>
        </div>
        <span className="input flex items-center text-ink-3">Add something you want</span>
        <div className="flex flex-wrap gap-2">
          <span className="btn btn-want">Add it</span>
          <span className="btn btn-ghost">Share</span>
        </div>
      </div>
    </div>
  );
}

/** A small picture of a theme for a card: its light and dark pages side by side. */
export function ThemeTile({ doc, className = "" }: { doc: ThemeDoc; className?: string }) {
  return (
    <span className={`theme-pair ${className}`} aria-hidden="true">
      {(["light", "dark"] as const).map((mode) => (
        <span key={mode} className="theme-scope theme-mini" style={tileStyle(doc, mode)}>
          <span className="font-display text-[1.05rem] font-bold tracking-[-0.02em]">Aa</span>
          <span className="theme-mini-card">
            <span className="h-1.5 w-4/5 rounded-full bg-ink" />
            <span className="h-1.5 w-3/5 rounded-full bg-ink-3" />
          </span>
          <span className="h-3.5 w-9 rounded-[5px] bg-want" />
        </span>
      ))}
    </span>
  );
}

/** The eleven colors of one mode, named. */
export function ThemeSwatches({ colors }: { colors: ThemeColors }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-2 min-[480px]:grid-cols-3 sm:grid-cols-4">
      {THEME_KEYS.map((k) => (
        <li key={k} className="flex items-center gap-2.5">
          <span aria-hidden="true" className="h-9 w-9 flex-none rounded-md border border-line-strong" style={{ background: colors[k] }} />
          <span className="grid min-w-0 text-[0.82rem] leading-tight">
            <span className="font-medium">{THEME_LABELS[k]}</span>
            <code className="text-[0.75rem] text-ink-3">{colors[k]}</code>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** An avatar drawn from a username, in a theme's colors: no uploads. Mirrored, so it reads as a small creature or crest. */
export function Avatar({ handle, colors, size = 72 }: { handle: string; colors: ThemeColors; size?: number }) {
  const seed = nameSeed(handle), more = nameSeed(`${handle}/`);
  const cells: Array<[number, number, boolean]> = [];
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 3; x++) {
      const bit = y * 3 + x;
      // The middle column's heart is always filled, so no name comes out empty.
      if (!((seed >>> bit) & 1) && !(x === 2 && y === 2)) continue;
      const strong = ((more >>> bit) & 3) !== 0;
      cells.push([x, y, strong]);
      if (x < 2) cells.push([4 - x, y, strong]);
    }
  return (
    <svg width={size} height={size} viewBox="0 0 7 7" aria-hidden="true" className="flex-none rounded-[24%] border border-line-strong">
      <rect width="7" height="7" fill={colors.accent_soft} />
      {cells.map(([x, y, strong]) => (
        <rect key={`${x}${y}`} x={x + 1} y={y + 1} width="1.02" height="1.02" fill={strong ? colors.accent : colors.ink_3} />
      ))}
    </svg>
  );
}
