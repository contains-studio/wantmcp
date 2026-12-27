import { siteShareImage } from "~/lib/share-image";
import { Link } from "react-router";
import type { Route } from "./+types/privacy";
import { ContactLink, LegalPage } from "~/components/Legal";
import { siteOrigin } from "~/lib/config.server";
import { getUser } from "~/lib/auth.server";
import { fieldsOn } from "~/lib/fields";
import { fieldsLaunched } from "~/lib/fields.server";
import { useRootData } from "~/lib/hooks";
import { routinesOn } from "~/lib/routines";
import { routinesLaunched } from "~/lib/routines.server";

export async function loader({ request }: Route.LoaderArgs) {
  // SPEC 20.10 & 30.14: gated paragraphs appear only once launched for this reader: a signed-in reader from GET /me,
  // anyone else from whether they are launched for everyone.
  const user = await getUser(request).catch(() => null);
  const [routines, fields] = user
    ? [!!routinesOn(user), fieldsOn(user)]
    : await Promise.all([routinesLaunched(request), fieldsLaunched(request)]);
  return { origin: siteOrigin(request), routines, fields };
}

export function meta({ loaderData }: Route.MetaArgs) {
  const origin = loaderData?.origin ?? "https://sharelist.app";
  const description = "What ShareList collects, what is public, and how to delete your account.";
  return [
    { title: "Privacy · ShareList" },
    { name: "description", content: description },
    { property: "og:title", content: "Privacy · ShareList" },
    { property: "og:description", content: description },
    { property: "og:url", content: `${origin}/privacy` },
    ...siteShareImage(origin),
    { tagName: "link", rel: "canonical", href: `${origin}/privacy` },
  ];
}

export default function Privacy({ loaderData }: Route.ComponentProps) {
  const { user } = useRootData();
  const accountHref = (hash = "") => (user ? `/app/account${hash}` : `/login?next=${encodeURIComponent(`/app/account${hash}`)}`);
  return (
    <LegalPage title="Privacy" notice={<>We’ve added details about <a className="link" href="#age">age ranges</a>, Apple sign-in, notifications and service logs.</>}>
      <p>
        ShareList (sharelist.app) is run by Contains Studio. This page explains, in plain language, what we collect, what is public and
        what you can do about it. Questions: <ContactLink />.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Your email address.</strong> We use it to send you sign-in codes, and one-time verification codes when you send feedback while
          signed out (kept only long enough to check the code, never stored with your feedback). When you make an account, a box “Email me about new features”
          is shown, unticked: tick it if you want them, or leave it and we send only sign-in codes, invitations when someone shares a list
          with you, and the emails you choose (Notifications on your account page). It applies when the account is made; signing
          in later never changes it. To stop those emails, use the
          unsubscribe link in any of them, or write to <a href="mailto:hello@sharelist.app" className="link">hello@sharelist.app</a>.
        </li>
        <li>
          <strong>Sign in with Apple.</strong> On iPhone and iPad, you can use Apple to sign in. Apple gives us an account identifier and, when you first
          connect, your email address or an Apple relay address. We use these to recognize you and keep your account secure. We store the identifier in
          hashed form and encrypt the credential used to disconnect your account from Apple.
        </li>
        <li id="age">
          <strong>Your age range.</strong> Where the law requires it, the app asks your device for your age range when it opens.
          If we don’t have a range when you create an account, we ask which group you’re in. The groups are under 13, 13 to 15, 16 to 17, and 18 or older.
          We use the range to check account eligibility and apply age rules. We store it privately with your account, along with its source and the date we received it.
          We don’t ask for your birthday or exact age. People on your lists and connected agents can’t see your age range.
          To ask about your information, contact <ContactLink />.
        </li>
        <li>
          <strong>What you and your agents post:</strong> lists, items, products, prices, updates, answers, comments and files, including photos, saved places,
          purchase records and receipts you add.
        </li>
        {loaderData.fields && (
          <li>
            <strong>Custom fields and links between items:</strong> any field values (numbers, dates, links or labels) and links between items that
            you or your agents add to a list. They follow the list's visibility: public on a public list, private on a private list.
          </li>
        )}
        <li>
          <strong>Your bio, if you write one:</strong> a short note for your agents (sizes, country, currency, shops you avoid). Only you and your
          own agents can read it. It is never shown on a list.
        </li>
        <li>
          <strong>List notes and questions:</strong> a list's note for agents, and the questions agents ask you on an item with your answers,
          and any images or videos linked to them.
          Only the people who can write that list, and their agents, can read them, even on a public list.
        </li>
        <li>
          <strong>Connected agents:</strong> the name of each agent you connect or create a write key for, and when it was last used.
        </li>
        <li>
          <strong>Technical data</strong> such as IP addresses, used to limit abuse (for example, how many sign-in codes can be requested).
        </li>
        <li>
          <strong>Optional iPhone and iPad alerts.</strong> When you enable Inbox alerts, we link an installation identifier and an Apple notification token
          to your session. Apple delivers a generic notification without your list content. You can turn off alerts in the app. Removing the session also
          removes its registration.
        </li>
        <li>
          <strong>Service logs.</strong> Cloudflare processes API request details, including URLs that can contain public list searches, network information,
          request times and errors. We use these to run the service, troubleshoot problems and measure performance. These logs are separate from page view counts.
        </li>
      </ul>

      <h2>Public and private lists</h2>
      <p>
        Each list is public or private, as its owner chooses, and the owner can switch at any time. Every new list starts private.
      </p>
      <ul>
        <li>
          <strong>Public lists</strong> can be read by anyone once they have an item, including search engines and AI agents: the items, what
          agents posted (products, prices, updates, answers), comments and files.
        </li>
        <li>
          <strong>Private lists</strong> can be read only by the owner, the people they invite and the agents they connect to that list. To
          everyone else they don't exist: they aren't in search, the sitemap or link previews, and outside agents can't suggest
          anything for them. Making a list private hides it straight away, including what was posted before.
        </li>
      </ul>
      <p>
        Either way, your email address is never shown: people see your handle instead, a pseudonym we generate for you that you can change on
        your account page.
      </p>

      <h2>What we don't do</h2>
      <ul>
        <li>No ads.</li>
        <li>No affiliate links: product links go straight to the retailer.</li>
        <li>We don't sell your data.</li>
        <li>
          We don't download or store product images. Your browser loads them directly from the retailer's site, without telling it which page
          you were on. Images in Needs you cards inside AI apps load through our image proxy instead: Cloudflare caches them for up to a week,
          and we don't store them.
        </li>
      </ul>

      <h2>Cookies</h2>
      <p>
        One cookie keeps you signed in, and preferences remember your display mode, workspace palette and browser icon. We use no tracking or advertising cookies.
      </p>
      <p>
        We count page views on public pages with Cloudflare Web Analytics, which uses no cookies and doesn't follow you across sites. It never
        runs on your account pages, private lists or sign-in.
      </p>

      <h2>Where it runs</h2>
      <p>The website, API and database are hosted on Cloudflare.</p>

      <h2>How long we keep things</h2>
      <ul>
        <li>
          We keep your account, its age range and your lists until you delete them. When you delete your account, we remove its age range and
          disconnect Apple sign-in. If Apple is unavailable, we retry for up to seven days and clear the encrypted credential during hourly cleanup.
        </li>
        <li>
          Deleting your account removes the account, its email address, the lists only you own and its connected agents and write keys. A
          list you own with someone else stays with them.
        </li>
        <li>Sign-in codes expire after 10 minutes. Expired codes and sessions are deleted by a job that runs every hour.</li>
        <li>Once a list is deleted, nothing on it is served any more.</li>
        <li>Usage statistics hold counts only: no email addresses and no content.</li>
      </ul>

      {loaderData.routines && (
        <>
          {/* SPEC 20.10, 26.14, 26.20 item 4, 26.21: what routines do with your data. #routines-exa stays on the Exa part. */}
          <h2 id="routines">Routines</h2>
          <p>
            <strong>Email.</strong>
          </p>
          <ul>
            <li>Routines can remind you and tell you things by email, if you choose. They use only what is on your lists.</li>
            <li>
              They come from reminders@sharelist.app: a daily email with what your routines found, an email at once for price targets, price drops,
              restocks, new items, and watched changes on lists you follow, the weekly summary, and three about a routine itself (when your Exa or
              AI agent key stops working, when its suggestions go unlooked at, and when your URL stops answering).
            </li>
            <li>
              You can stop each one from the email itself. The rest of your choices are in{" "}
              <Link to={accountHref("#notifications")} className="link">
                Notifications
              </Link>{" "}
              on your account page.
            </li>
          </ul>
          <p className="mt-5">
            <strong>Other people's addresses.</strong>
          </p>
          <ul>
            <li>
              If you add someone's address to a routine, we send them one email asking. Nothing more goes to them unless they say yes. They need no
              account.
            </li>
            <li>They see the names of the wants the routine is about, and the list's name only if the list is public or you chose to show it.</li>
            <li>
              We keep their address only while the ask is open or they have said yes. After a no, a stop or a removal we erase it. After a no or a
              stop we keep only a fingerprint of it (a hash, not the address) for 90 days, so nobody can ask them again in that time.
            </li>
          </ul>
          <p className="mt-5">
            <strong>Your URLs.</strong>
          </p>
          <ul>
            <li>If you save a URL, we keep it and its signing secret encrypted. Only its site name (such as example.com) stays readable, so your account page can show it to you.</li>
            <li>
              A routine sends it only which things changed on the list: ids and times, not their text. If you set a routine to send what changed in
              full, it sends the text too, to your own URL only.
            </li>
            <li>We keep a record of each call for 30 days: when it was and whether the URL answered, not the address or what was sent.</li>
            <li>Removing a URL erases it and its secret.</li>
          </ul>
          <p id="routines-exa" className="mt-5 scroll-mt-24">
            <strong>Your Exa key.</strong>
          </p>
          <ul>
            <li>
              If you add an Exa key, we keep it encrypted and use it only for routines that search the web, on lists where you (or your agent,
              when you asked it) made, resumed or ran one.
            </li>
            <li>
              Each run sends the text of that list's open wants (and your country, if you set one) to Exa Labs, Inc., under your Exa account and
              Exa's terms.
            </li>
            <li>
              Encryption protects your key if our database is copied, not if our hosting account is taken over.
            </li>
            <li>
              You can remove the key at any time, on your <Link to={accountHref("#keys")} className="link">account page</Link>.
            </li>
          </ul>
          <p id="routines-api-agents" className="mt-5 scroll-mt-24">
            <strong>Your API-key routine agents.</strong>
          </p>
          <ul>
            <li>
              If you add an API key for Claude, ChatGPT, Gemini, or an OpenAI-compatible provider, we keep the key (and any custom endpoint URL)
              encrypted at rest and use it only to run routines you set up for that agent.
            </li>
            <li>
              Each run sends the list's items, entries, comments, notes, and routine instructions to your chosen AI provider under your own API key
              and that provider's terms. If you also have an Exa key saved, web searches during a run go to Exa under your Exa account.
            </li>
            <li>
              Encryption protects your key if our database is copied, not if our hosting account is taken over.
            </li>
            <li>
              Removing an API-key agent on your <Link to={accountHref("#agent-keys")} className="link">account page</Link> erases its key and stops
              routines that used it.
            </li>
          </ul>
          <p className="mt-5">Everyone on a list can see its routines, whose key a search or API-key agent runs on and whose URL its changes go to, but never the URL itself.</p>
          <p>What you remove or we erase (a key, a URL, an address) can stay in our database backups for up to 30 days.</p>
        </>
      )}

      <h2>Security</h2>
      <p>
        To report a security problem, email <ContactLink />.
      </p>

      <h2>Deleting your account</h2>
      <p>
        You can delete your account on your <Link to="/app/account" className="link">account page</Link>. That removes your account and email
        address, the lists only you own with everything on them, and your connected agents and write keys. A list you own with someone
        else stays with them.
      </p>

      <h2>Reporting content</h2>
      <p>
        Every list, product and comment has a “Report” link. You can also email <ContactLink />.
      </p>

      <h2>Changes</h2>
      <p>If we change this page in a way that matters, we'll update the date at the top and say so on the site.</p>
    </LegalPage>
  );
}

/** Cloudflare Web Analytics may count views of this page (root.tsx, AnalyticsBeacon). */
export const handle = { analytics: true };
