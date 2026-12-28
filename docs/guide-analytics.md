# Measuring public ShareList guides

Google Analytics 4 is optional. Visitors can choose **Essentials only** or **Accept all** on the home page, examples, indexed comparisons and sharing guides. **Cookie preferences** in the banner or footer opens the same controls. Visitors can also change their choice under [Privacy](https://sharelist.app/privacy#guide-analytics).

## Reading the reports

Start with **Pages and screens**. Choose **Page path and screen class** and filter by `/share/`. Use **Content group** to separate `pair`, `same_app`, `app`, `directory` and `planner`. The main planner lives at `/share`. The other groups are `home`, `examples`, `article` and `comparison`.

The two directions of a pairing contribute to one page. For example, choosing Grok Build first and Codex second opens the same [Codex and Grok Build guide](https://sharelist.app/share/codex-and-grok-build) as the reverse order. Compare **First app** and **Second app** on the event to see the displayed order at the time. Swapping in place sends a swap event without a second page view. Grok Build keeps the historical app ID `cursor` for continuity. Its page URLs now use `grok-build`.

Use **Traffic acquisition** to compare **Session source / medium** for recognized search, social and AI referrals. An assistant link with a known `utm_source` can supply the source if the browser omits the referrer. An unrecognized site or a stripped source can look direct. These counts cover opted-in visits and cannot measure every search impression, answer citation or referral.

## Events

| Event | What happened |
| --- | --- |
| `page_view` | A public guide or other eligible page opened. The URL is the public canonical path. |
| `guide_friend_open` | The reader opened the friend instructions. This gives no access to a list. |
| `guide_example` | The reader chose “On my own” or “With a friend”. |
| `guide_swap` | The reader reversed app order. |
| `guide_setup` | The reader followed a marked setup link. |
| `guide_install` | The reader clicked an install link. The destination app controls installation. |
| `guide_prompt_copy` | The browser copied a command, example prompt or public question. |
| `guide_url_copy` | The browser copied the public MCP URL. |
| `guide_steps_copy` | The browser copied setup instructions or a link to them. |
| `guide_list_start` | A starter form was submitted. Signing in can require another attempt. |
| `guide_list_created` | The server created a private list and returned its success redirect. Pair guides start empty task lists. Example pages use the selected sample. This is the key event, counted once per creation. |

To compare guides, create a free-form exploration with the page path and event name as rows and event count as the value. Break down by **Guide mode** or **Guide view**. Filter the key event to `guide_list_created`. A copy or setup click alone does not establish that a friend joined, an app connected or an agent wrote to a list.

| Event-scoped dimension | Parameter | Meaning |
| --- | --- | --- |
| First app | `first_app` | First displayed app or the app guide being read |
| Second app | `second_app` | Second displayed app, which can match the first |
| Guide mode | `guide_mode` | `mine` for personal examples or `friends` for shared examples |
| Guide view | `guide_view` | `owner` or `friend` instructions, independent of account status |
| Setup app | `setup_app` | App for a marked setup, installation or copy action |

## Privacy and verification

Account themes (`/app/customize`, `/themes/community`, `/u/…` and `/t/…`) are not eligible pages. They never show the cookie invitation or load the Google tag, whatever the visitor chose. ShareList’s own count records them by route pattern, never by username or theme. The cookies that keep a theme for someone signed out are settings the person asked for, so they are essential and separate from the analytics choice.

The browser keeps the existing choice in local storage. The analytics switch starts off for new visitors. Changes only apply on **Save preferences**. Cancel, Escape, the close button and a click outside the panel discard unsaved changes. Other tabs pick up a saved choice through the storage event.

ShareList’s page counts do not need cookies. With permission, a public page can send a short referral tag or a recognized referring host to `POST /cookie-preferences`. The server saves the first one in the HttpOnly cookie `wm_src` for up to 30 days. A short campaign tag can also live in `wm_ref` for the current tab. **Essentials only** clears those values and the two guide cookies. Sign-in requires permission to include a source even if a browser was offline during removal.

The Google script runs in a separate same-origin document at `/telemetry/guides` only after consent. It uses host-only, session-length cookies at that path. The page discards the frame on navigation away from eligible content. ShareList omits list and account data, arbitrary URLs, search text, full referrers and clipboard contents. Global Privacy Control and Do Not Track keep the tag off.

Keep enhanced measurement, Google signals, user-provided data collection, granular location and device data, and ad personalization off. The property uses a two-month retention setting for individual events and users. Standard aggregate reports can cover longer periods. See [Google’s retention settings](https://support.google.com/analytics/answer/7667196).

The public web-stream identifier lives in `apps/web/wrangler.jsonc`. Set `GA4_MEASUREMENT_ID` to an empty string to disable the integration and the prompt. Only the canonical production origin can load the production tag.

Run `pnpm check`, `pnpm build` and `pnpm --filter @sharelist/web exec playwright test e2e/guide-analytics.spec.ts`. The browser tests activate a fixture on the loopback mock API and intercept external requests. They check consent, canonical reporting, app order, friend links, successful copies, login redirects, withdrawal and blocked scripts. For live verification, use Realtime on an opted-in public guide and avoid generating synthetic list conversions.
