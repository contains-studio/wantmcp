import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useFetcher } from "react-router";
import { useRootData } from "~/lib/hooks";
import { accountPalette, MARK_PALETTES, markPalette } from "~/themes/account";
import { LogoMark } from "./Logo";

// The six color samples pivot around a round paper fastener.
const SWATCH_PATH = "M3.197 22.697L22.697 3.197A7.5 7.5 0 0 1 28 1H247.5A7.5 7.5 0 0 1 255 8.5V47.5A7.5 7.5 0 0 1 247.5 55H28A7.5 7.5 0 0 1 22.697 52.803L3.197 33.303A7.5 7.5 0 0 1 3.197 22.697Z";

export function MarkPalettePicker() {
  const { palette, theme, themes } = useRootData();
  const fetcher = useFetcher<{ ok?: boolean; error?: string }>({ key: "account-appearance" });
  const details = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);
  const hoverOnly = useRef(false);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [deviceMode, setDeviceMode] = useState<"light" | "dark">();
  const pending = fetcher.state !== "idle";
  const next = pending ? markPalette(fetcher.formData?.get("preset")) : undefined;
  const mode = next?.mode ?? (theme === "system" ? deviceMode : theme);

  // A theme of one's own is on: no palette is, until one is picked.
  const active = themes?.on && !next ? undefined : MARK_PALETTES.find((p) => p.theme === (next?.theme ?? palette) && p.mode === mode);

  useEffect(() => {
    const query = matchMedia("(prefers-color-scheme: dark)");
    const sync = () => setDeviceMode(query.matches ? "dark" : "light");
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => () => clearTimeout(leaveTimer.current), []);

  function close(restoreFocus = false) {
    clearTimeout(leaveTimer.current);
    if (details.current) details.current.open = false;
    hoverOnly.current = false;
    if (restoreFocus) trigger.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!details.current?.contains(e.target as Node)) close();
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(details.current?.contains(document.activeElement));
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <details className="mark-picker" ref={details}
      onToggle={(e) => {
        const isOpen = e.currentTarget.open;
        setOpen(isOpen);
        if (!isOpen) {
          clearTimeout(leaveTimer.current);
          hoverOnly.current = false;
        }
      }}
      onPointerEnter={(e) => {
        clearTimeout(leaveTimer.current);
        if (e.pointerType === "mouse" && !e.currentTarget.open) {
          hoverOnly.current = true;
          e.currentTarget.open = true;
        }
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse" || !hoverOnly.current) return;
        // A diagonal path from the mark to a leaf can briefly cross the wordmark.
        leaveTimer.current = setTimeout(() => {
          if (hoverOnly.current && !details.current?.querySelector(".mark-tray :focus-visible")) {
            const activeEl = document.activeElement;
            close();
            if (activeEl instanceof HTMLElement && details.current?.contains(activeEl)) activeEl.blur();
          }
        }, 240);
      }}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close();
      }}>
      <summary ref={trigger} role="button" aria-label="Choose a color palette" aria-controls="header-palette-options" aria-expanded={deviceMode ? open : undefined} className="mark-trigger"
        onClick={(e) => {
          if (hoverOnly.current) {
            e.preventDefault();
            hoverOnly.current = false;
          }
        }}>
        <LogoMark />
      </summary>
      <div className="mark-flyout" id="header-palette-options">
        <div className="mark-tray">
          <fetcher.Form method="post" action="/theme" className="mark-swatches" aria-label="Color palettes"
            style={{ "--leaf-count": MARK_PALETTES.length } as CSSProperties}>
            {MARK_PALETTES.map((p, index) => {
              const colors = accountPalette(p.theme)[p.mode];
              return (
                <button key={p.id} type="submit" name="preset" value={p.id}
                  className="mark-swatch" aria-pressed={p === active}
                  style={{
                    "--order": index, "--leaf-fill": p.fill, "--leaf-ink": p.heart,
                    "--chip-paper": colors.paper, "--chip-tint": colors.wantSoft, "--chip-accent": colors.want,
                  } as CSSProperties}>
                  <span className="mark-leaf">
                    <svg className="mark-leaf-face" viewBox="0 0 256 56" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                      <path d={SWATCH_PATH} transform="translate(0 1.4)" fill="#a89aa8" />
                      <path className="mark-leaf-paper" d={SWATCH_PATH} vectorEffect="non-scaling-stroke" />
                    </svg>
                    <span className="mark-chip-strip" aria-hidden="true" />
                    <span className="mark-leaf-name">{p.name}</span>
                  </span>
                </button>
              );
            })}
            <svg className="mark-pin" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <path d="M8 1a7 7 0 1 1 0 14A7 7 0 0 1 8 1Zm0 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" fillRule="evenodd" />
            </svg>
          </fetcher.Form>
          <Link to="/icon" className="mark-icon-link" onClick={() => close(false)}>Choose app icon</Link>
          {themes && (
            <Link to="/themes/community" className="mark-icon-link" onClick={() => close(false)}>
              More themes
            </Link>
          )}
          {fetcher.data?.error && !pending && <p role="alert" className="form-error px-2 py-1">{fetcher.data.error}</p>}
        </div>
      </div>
    </details>
  );
}
