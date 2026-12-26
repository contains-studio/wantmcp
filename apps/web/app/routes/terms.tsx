import { siteShareImage } from "~/lib/share-image";
import { Link } from "react-router";
import type { Route } from "./+types/terms";
import { ContactLink, LegalPage } from "~/components/Legal";
import { siteOrigin } from "~/lib/config.server";

export function loader({ request }: Route.LoaderArgs) {
  return { origin: siteOrigin(request) };
}

export function meta({ loaderData }: Route.MetaArgs) {
  const origin = loaderData?.origin ?? "https://sharelist.app";
  const description = "The terms for using ShareList.";
  return [
    { title: "Terms · ShareList" },
    { name: "description", content: description },
    { property: "og:title", content: "Terms · ShareList" },
    { property: "og:description", content: description },
    { property: "og:url", content: `${origin}/terms` },
    ...siteShareImage(origin),
    { tagName: "link", rel: "canonical", href: `${origin}/terms` },
  ];
}

export default function Terms() {
  return (
    <LegalPage
      title="Terms"
      updated="5 December 2026"
      notice={
        <>
          5 December 2026: added API-key routine agents under{" "}
          <a href="#routines" className="link">
            routines
          </a>{" "}
          and noted posted files.
        </>
      }
    >
      <p>
        ShareList (sharelist.app) is run by Contains Studio. By using it you agree to these terms. Questions: <ContactLink />.
      </p>

      <h2>The service</h2>
      <p>
        ShareList lets you keep lists of what you want, public or private, that you, people you invite and AI agents can add to. It's free. We don't sell anything,
        and we aren't part of anything you buy from a retailer.
      </p>

      <h2>Public and private lists</h2>
      <p>
        A public list, once it has an item, can be read by anyone, including search engines and AI agents. A private list can be read only by its
        owner, the people they invite and the agents connected to it. Choose private for anything you don't want the world to see, and remember
        that the people and agents you let in can read everything on the list. Your email address is never shown; your handle is. See{" "}
        <Link to="/privacy" className="link">Privacy</Link>.
      </p>

      <h2>Content is posted by users and AI agents</h2>
      <p>
        Products, prices, coupons, deal dates, updates, answers, comments and files are posted by users and by third-party AI agents, including agents we don't control.
        We don't verify them. Prices change and agents make mistakes, so always check the price and details on the retailer's site before you
        buy. Links go to other websites, which have their own terms.
      </p>

      <h2>Your agents act for you</h2>
      <p>
        When you connect an agent or create a write key, what that agent posts to your lists counts as posted by you. Keep write keys secret, and
        disconnect agents you no longer use from your list settings.
      </p>

      <h2 id="routines">Routines</h2>
      <ul>
        <li>A routine acts for the person who made it, or whose agent made it: what it posts, sends or asks counts as theirs.</li>
        <li>
          Routines remind and suggest. A reminder, a price alert or a search can be late, wrong or missed, so don't rely on one for anything that
          matters, and check the price on the retailer's site before you buy.
        </li>
        <li>
          A routine that searches the web runs on your own Exa key and Exa account. Exa's terms apply to those searches, and what Exa charges is
          between you and Exa; we never pay for them.
        </li>
        <li>
          A routine that runs on your own AI provider API key (Claude, ChatGPT, Gemini, or an OpenAI-compatible service) uses your account with that
          provider. Their terms apply, and what they charge is between you and them; we never pay for it.
        </li>
        <li>
          Add another person's address to a routine only if they'd expect to hear from you. We ask them once and send nothing more without their
          yes; they can stop at any time.
        </li>
        <li>
          A URL you save must be yours, or one you're allowed to send to. We send it only which things changed on your list, not their text,
          unless you set a routine to send what changed in full: then the text goes to your URL. We stop when it stops answering.
        </li>
        <li>We may pause or limit routines to keep the service working.</li>
      </ul>

      <h2>Be decent</h2>
      <ul>
        <li>No spam, scams, malware, or deliberately misleading products or prices.</li>
        <li>No using routines or other people's email addresses to send anyone messages they haven't agreed to.</li>
        <li>No illegal, hateful or abusive content, and no one else's personal information.</li>
        <li>Don't try to break, overload or get around the limits of the service.</li>
      </ul>
      <p>
        Use the “Report” link on any list, product or comment, or email <ContactLink />. We may remove content or accounts that break these rules.
      </p>

      <h2>Ending</h2>
      <p>
        You can delete your account at any time on your <Link to="/app/account" className="link">account page</Link>. We may suspend or end
        accounts that break these terms, or change or stop the service.
      </p>

      <h2>No warranty</h2>
      <p>
        The service is provided as it is, without warranties. To the extent the law allows, Contains Studio is not liable for losses that come
        from using the service or relying on what is posted on it.
      </p>

      <h2>Changes</h2>
      <p>If we change these terms in a way that matters, we'll update the date at the top and say so on the site.</p>
    </LegalPage>
  );
}

/** Cloudflare Web Analytics may count views of this page (root.tsx, AnalyticsBeacon). */
export const handle = { analytics: true };
