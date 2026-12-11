import { useState } from "react";
import { Link } from "react-router";
import { LogoMark } from "~/components/Logo";
import { AgentMark } from "~/components/AccessRow";
import { CopyButton } from "~/components/CopyButton";
import { Sticker } from "~/components/Sticker";
import { siteOrigin } from "~/lib/config.server";
import { siteShareImage } from "~/lib/share-image";
import type { Route } from "./+types/chatgpt";

export function loader({ request }: Route.LoaderArgs) {
  return { origin: siteOrigin(request) };
}

export function meta({ loaderData }: Route.MetaArgs) {
  const origin = loaderData?.origin ?? "https://wantmcp.com";
  const title = "ShareList, the shared list plugin for ChatGPT · The Want MCP";
  const description = "Open your lists inside ChatGPT. Compare saved finds in a reply, move tasks on a board and answer your dot’s questions from the ShareList dashboard.";
  return [
    { title },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: origin + "/chatgpt" },
    { property: "og:type", content: "website" },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: origin + "/chatgpt" },
    ...siteShareImage(origin),
  ];
}

const places = [
  { title: "Chat and the composer", text: "Choose ShareList in the plugin picker or mention it in a chat. Ask your dot to start a private list, save a find or reopen yesterday’s work." },
  { title: "Sidebar and thread panel", text: "Open ShareList from the sidebar for your dashboard, or open its panel beside a conversation. Switch between Recent lists and All lists, or start a new one." },
  { title: "Cards in a reply", text: "Browse a list and open an item for its details. Shopping cards show saved products and prices. Task cards show progress. Research cards keep answers with their sources." },
  { title: "Needs You", text: "See questions, outside suggestions, held items and notices waiting for you. Answer a question or review a suggestion without searching through old chats." },
  { title: "The editable workspace", text: "Follow a list or item link into its saved layout. Add items, edit fields and dates, attach files to entries, leave comments and move tasks on a Kanban board." },
  { title: "Sharing and invitations", text: "Invite someone by email to one list. Once they accept, they can bring their own dot when member-agent access is enabled. Public lists can also be shared by link." },
  { title: "Watches and updates", text: "Catch up on new entries, prices, reactions and completed tasks. Set reminders and price or stock watches. In a Work cloud chat or dot that supports events, ask for list activity in the conversation." },
  { title: "Settings and connections", text: "Reconnect in ChatGPT to choose which lists your dot can use. In plugin settings, choose which lists appear first. Open account preferences, agent instructions, notifications, list themes, custom fields and routines." },
  { title: "Templates and the web app", text: "Start with a template for groceries, travel or research. The same list opens on the web, where you can also import a Notion page or database and export a list back to Notion." },
];

const lamps = [
  { name: "Dome lamp", image: "dome-lamp", price: "$64", finish: "Plum lacquer" },
  { name: "Paper lantern", image: "paper-lamp", price: "$82", finish: "Pleated ivory" },
] as const;
const screens = ["Compare", "Needs You", "Board"] as const;

function PluginTour() {
  const [screen, setScreen] = useState<(typeof screens)[number]>("Compare");
  const [pick, setPick] = useState<string>();
  const [done, setDone] = useState(false);
  return (
    <figure className="sl-tour">
      <div className="sl-window">
        <div className="sl-window-head">
          <span className="inline-flex items-center gap-2"><LogoMark size={20} /> ShareList</span>
          <span>Interactive example</span>
        </div>
        <div className="sl-window-body">
          <h2 className="serif text-2xl">Our reading corner</h2>
          <div className="sl-switch" role="group" aria-label="Preview a plugin surface">
            {screens.map(name => <button type="button" key={name} aria-pressed={screen === name}
              onClick={() => setScreen(name)}>{name}</button>)}
          </div>
          {screen === "Compare" && (
            <div className="sl-products">
              {lamps.map(lamp => <div key={lamp.name}>
                <img src={`/sharelist/${lamp.image}.webp`} width="640" height="640" alt={lamp.name + " in " + lamp.finish.toLowerCase()} />
                <p className="sl-product-name"><strong>{lamp.name}</strong><span>{lamp.price}</span></p>
                <p className="text-sm text-ink-2">{lamp.finish}</p>
              </div>)}
            </div>
          )}
          {screen === "Needs You" && (
            <div className="sl-decision">
              <Sticker name="needs-you" size={46} />
              <h3 className="serif text-xl">Which lamp should we try?</h3>
              <p className="text-ink-2">Jo asked on the reading corner list.</p>
              <div className="flex flex-wrap gap-2">{lamps.map(lamp => <button type="button" key={lamp.name} className="btn btn-ghost"
                aria-pressed={pick === lamp.name} onClick={() => setPick(lamp.name)}>{lamp.name}</button>)}</div>
              <p role="status" className="font-semibold">{pick ? "Your answer: " + pick : ""}</p>
            </div>
          )}
          {screen === "Board" && (
            <div className="sl-board">
              {["To do", "Done"].map((column, index) => <div key={column}>
                <h3 className="mb-3 font-semibold">{column}</h3>
                {index === 0 && <p>Choose a bulb</p>}
                {Number(done) === index && <div className="sl-task">
                  <strong>Measure the shelf</strong>
                  <button className="link tap-44" type="button" onClick={() => setDone(!done)}>{done ? "Move to To do" : "Mark done"}</button>
                </div>}
                {index === 1 && <p>Save two lamps</p>}
              </div>)}
            </div>
          )}
        </div>
      </div>
      <figcaption>Illustrative plugin tour · Sample products and prices</figcaption>
    </figure>
  );
}

export default function ChatGPT() {
  return (
    <div className="home-flow">
      <section className="wrap book-intro">
        <div className="sl-hero">
          <div className="sl-pitch">
            <p className="mb-4 flex items-center gap-2 font-semibold"><AgentMark name="ChatGPT" /> Plugin for ChatGPT</p>
            <h1>ShareList for ChatGPT</h1>
            <p className="mt-5 max-w-[37ch] text-lg">Give your chat a shared list. You and a friend can save finds with your own dots, compare them side by side, and open the same list tomorrow.</p>
            <div className="mt-6 flex flex-wrap gap-4">
              <a href="#setup" className="btn btn-want btn-lg">Set up ShareList</a>
              <a href="#inside" className="link tap-44">Explore the plugin</a>
            </div>
          </div>
          <PluginTour />
        </div>
      </section>

      <section id="inside" className="wrap sec scroll-mt-20" aria-labelledby="inside-h">
        <h2 id="inside-h" className="serif text-3xl sm:text-4xl">Where ShareList shows up</h2>
        <div className="mt-6 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
          {places.map(({ title, text }) => (
            <article key={title} className="grid content-start gap-2 border-t border-line py-5">
              <h3 className="serif text-xl">{title}</h3>
              <p className="text-ink-2">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="setup" className="wrap sec sec-last scroll-mt-20" aria-labelledby="setup-h">
        <div className="book-panel bg-card grid gap-8 md:grid-cols-2">
          <div>
            <h2 id="setup-h" className="serif text-3xl">Connect your lists</h2>
            <p className="mt-3">ShareList is currently a private plugin. If you have access, open its details in ChatGPT, choose <strong>Set up</strong>, sign in and select the lists your dot can use.</p>
            <p className="mt-3">To connect through a custom MCP server, follow the <Link to="/connect?app=chatgpt#steps" className="link">ChatGPT connection guide</Link>.</p>
          </div>
          <div className="grid content-center justify-items-start gap-3 rounded-2xl bg-sunk p-5">
            <h3 className="serif text-xl">Try it in a connected chat</h3>
            <blockquote>“{starter}”</blockquote>
            <CopyButton label="Copy prompt" text={starter} className="btn btn-ghost" />
          </div>
        </div>
      </section>
    </div>
  );
}

const starter = "Start a private list for our reading corner with a lamp, a chair and a shelf. Open the sharing settings so I can invite Jo.";
