import { Link } from "react-router";
import { useRootData } from "~/lib/hooks";
import { StickerHeading } from "./Sticker";

/** The head of such a page. */
export const PAUSED_META = [{ title: "Sharing is paused · The Want MCP" }, { name: "robots", content: "noindex" }];

/** In place of any page of shared themes or profiles while sharing is paused on the server. */
export function SharingPaused() {
  const { user } = useRootData();
  return (
    <div className="wrap grid justify-items-start gap-4 py-16">
      <StickerHeading sticker="layouts-themes" className="serif text-[2.25rem] leading-tight">
        Sharing is paused
      </StickerHeading>
      <p className="max-w-[60ch] text-ink-2">Shared themes and profiles can't be opened for now. Your own themes still work.</p>
      <Link to={user ? "/app/customize" : "/"} className="btn btn-want">
        {user ? "Your themes" : "Go to the start page"}
      </Link>
    </div>
  );
}
