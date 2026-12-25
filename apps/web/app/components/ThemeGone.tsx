import { Link } from "react-router";
import { StickerHeading } from "./Sticker";

/** The head of such a page. */
export const GONE_META = [{ title: "This theme isn't shared any more · The Want MCP" }, { name: "robots", content: "noindex" }];

/** A theme's address with no shared theme at it: stopped sharing, taken down or never there, all in the same words. */
export function ThemeGone() {
  return (
    <div className="wrap grid justify-items-start gap-6 py-16">
      <StickerHeading sticker="layouts-themes" className="serif text-[2.25rem] leading-tight">
        This theme isn't shared any more.
      </StickerHeading>
      <Link to="/themes/community" className="btn btn-want">
        See other themes
      </Link>
    </div>
  );
}
