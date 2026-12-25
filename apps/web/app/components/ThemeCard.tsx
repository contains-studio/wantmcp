import { Link } from "react-router";
import type { PublicTheme } from "~/lib/types";
import { themePath } from "~/lib/theme-data";
import { ThemeTile } from "./ThemePreview";

/** A shared theme in a gallery or on a profile: its picture, name and who made it. The whole card opens its page. */
export function ThemeCard({ theme, by = true }: { theme: PublicTheme; by?: boolean }) {
  const n = theme.install_count;
  const line = [by ? `by ${theme.author.display_name ?? theme.author.handle}` : null, n > 0 ? `${n.toLocaleString("en-US")} ${n === 1 ? "person uses" : "people use"} it` : null].filter(Boolean).join(" · ");
  return (
    <li className="card relative grid content-start overflow-hidden">
      <ThemeTile doc={theme.doc} className="h-32" />
      <div className="grid gap-0.5 border-t border-line p-3.5">
        <Link to={themePath(theme)} className="stretched-link leading-snug font-semibold break-words">
          {theme.name}
        </Link>
        {line && <p className="text-[0.85rem] break-words text-ink-3">{line}</p>}
      </div>
    </li>
  );
}
