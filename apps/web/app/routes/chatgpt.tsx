import { Link } from "react-router";
import { AgentMark, PersonMark } from "~/components/AccessRow";
import { CopyButton } from "~/components/CopyButton";
import { Sticker, type StickerName } from "~/components/Sticker";
import { siteOrigin } from "~/lib/config.server";
import { siteShareImage } from "~/lib/share-image";
import type { Route } from "./+types/chatgpt";

export function loader({ request }: Route.LoaderArgs) {
  return { origin: siteOrigin(request) };
}

export function meta({ loaderData }: Route.MetaArgs) {
  const origin = loaderData?.origin ?? "https://wantmcp.com";
  const title = "ShareList for ChatGPT · The Want MCP";
  const description = "Keep shopping shortlists, checklists and research in ChatGPT. Invite a friend and pick up your shared list in the next chat.";
  const url = origin + "/chatgpt";
  return [
    { title },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:type", content: "website" },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    ...siteShareImage(origin),
  ];
}

const examples = [
  {
    sticker: "compare-options", color: "book-amber", title: "Shop for the tent",
    prompt: "Compare the two tents on my camping list. Which is lighter, and how much more does it cost?",
    detail: "Compare saved options with prices, photos and retailer links.",
  },
  {
    sticker: "task-progress", color: "book-mint", title: "Split the packing",
    prompt: "Jo packed the stove. Check it off our camping list and show me what we still need.",
    detail: "Check off shared tasks and see what everyone has left to do.",
  },
  {
    sticker: "sourced-answers", color: "book-lilac", title: "Check the campsite rules",
    prompt: "Find the dog policy for the campsite on my list. Save the answer with the park’s link.",
    detail: "Keep the source beside the answer for the next person who asks.",
  },
] satisfies Array<{ sticker: StickerName; color: string; title: string; prompt: string; detail: string }>;

export default function ChatGPT() {
  return (
    <div className="home-flow">
      <section className="wrap book-intro">
        <div className="book-cover">
          <div className="book-pitch">
            <p className="mb-3 mt-2 flex items-center gap-2 font-semibold"><AgentMark name="ChatGPT" /> ShareList plugin</p>
            <h1>Keep a list with ChatGPT.</h1>
            <p className="mt-4 max-w-[38ch] text-lg">Save what you find, invite a friend, and pick up where you left off in your next chat.</p>
            <div className="my-5 flex flex-wrap items-center gap-4">
              <Link to="/connect?app=chatgpt#steps" className="btn btn-want btn-lg">Connect ChatGPT</Link>
            </div>
          </div>
          <figure className="notebook-scene" aria-label="Example of a shared camping list">
            <div className="weekend-paper">
              <div className="notebook-binding" aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <i key={i} />)}</div>
              <p className="paper-title">Our camping weekend</p>
              <Sticker name="camping-tent" size={64} className="paper-tent" />
              <ul className="paper-results" role="list">
                <li><AgentMark name="ChatGPT" /><span><strong>ChatGPT</strong> saved two tents.</span></li>
                <li><PersonMark /><span><strong>Jo</strong> packed the stove.</span></li>
                <li><PersonMark /><span><strong>You</strong> added the campsite.</span></li>
              </ul>
            </div>
          </figure>
        </div>
      </section>

      <section className="wrap sec grid gap-6" aria-labelledby="examples-h">
        <div>
          <h2 id="examples-h" className="serif text-3xl sm:text-4xl">One trip, three things to ask.</h2>
          <p className="mt-2 text-ink-2">Try a prompt with your own list in a connected chat.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {examples.map(({ sticker, color, title, prompt, detail }) => (
            <article key={title} className={`book-panel flex flex-col items-start gap-3 ${color}`}>
              <Sticker name={sticker} size={68} />
              <h3 className="serif text-2xl">{title}</h3>
              <p>{detail}</p>
              <blockquote className="my-2 border-l-2 border-current pl-3">“{prompt}”</blockquote>
              <CopyButton text={prompt} label="Copy prompt" ariaLabel={`Copy prompt for ${title.toLowerCase()}`} className="btn btn-ghost mt-auto" />
            </article>
          ))}
        </div>
      </section>

      <section className="wrap sec sec-last" aria-labelledby="share-h">
        <div className="card flex flex-wrap items-center gap-5 p-6 sm:p-8">
          <Sticker name="share-invite" size={76} />
          <div className="min-w-0 flex-1 basis-72">
            <h2 id="share-h" className="serif text-2xl sm:text-3xl">Bring someone onto your list.</h2>
            <p className="mt-2 max-w-[65ch] text-ink-2">Lists start private. Invite a friend by email from the list’s sharing settings. Once they accept, they can add their own finds and use their own assistant if you allow member agents.</p>
          </div>
          <Link to="/app" className="btn btn-ghost">Open my lists</Link>
        </div>
      </section>
    </div>
  );
}
