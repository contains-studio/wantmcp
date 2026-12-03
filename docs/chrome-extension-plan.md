# A Chrome extension: add what you're looking at to a list

Plan, phase 1 (research and design). Asked for by the owner on 2 Dec 2026: "create a chrome extension for add things to
a list.. it should parse the page content based on the list with prefilled fields and then allowing the user to edit or
add their own information. review the best practices of the top extensions like pinterest etc".

Phase 2 is built (2 Dec 2026): `apps/extension`, and the server's first-party client (SPEC 35). See section 5 for what
was built, how to install it, and what differs from this plan.

## The recommendation, in short

- **A toolbar popup, not an in-page panel.** Open it by clicking the icon, with Alt+Shift+S, or from the right-click
  menu on a selection, an image or a link. Pick a list (last used first, searchable), and the form takes that list's
  kind: a product for **To buy**, a task for **To get done**, a question for **To research**. Every prefilled field can
  be edited, and the list's own fields (Room, Need by…) come with it. Notes are always there for your own words.
- **Read only the page you open it on.** The extension asks for `activeTab`, `scripting`, `contextMenus`, `storage` and
  `identity`, and no host permissions. So Chrome shows no "read and change all your data on all websites" warning, and
  nothing runs on a page until you click.
- **Fill from the page's own product data first.** In order: JSON-LD (schema.org `Product`/`Offer`), then microdata,
  then OpenGraph and the `product:` meta tags, then plain heuristics (the h1, the largest image near it, a price next to
  a currency sign). The popup says which fields came from the page, and a price read from the page is saved with
  `price_source: retailer_page` and the page as its source. A price the person edits is saved as `user`.
- **Let the person pick the picture.** A row of up to 6 candidate images (the product data's images first), and "None".
- **Sign in with the OAuth we already run.** PKCE through `chrome.identity.launchWebAuthFlow`, the same consent page
  every agent sees (pick lists, or all lists). No keys pasted by hand. The token stays in the extension's own storage.
- **After Add: "Added to Home office refresh", with View list and Undo.** It stays until you close it. Shopping lists
  already refuse a product that's on the list, so the popup can say so and link to it.
- **Nothing about browsing is sent anywhere.** The extension talks only to `api.wantmcp.com` and `mcp.wantmcp.com`, and
  only when the person presses something. No analytics, no affiliate links, no background page reading.

Server asks (section 7): one is needed before launch (whose words a save is), two would make it better.

## 1. What the best "save from any page" extensions do

Read on 2 Dec 2026 from store listings, official docs and reviews. Ratings are that day's. Where something could not
be confirmed from a primary source, it says so.

**Who is still around.** Pocket shut down on 8 Jul 2025 ([Mozilla](https://support.mozilla.org/kb/future-of-pocket)).
Amazon Assistant, Amazon's "add to list" extension, ended on 28 Mar 2023
([Tom's Guide, 2023](https://www.tomsguide.com/news/amazon-is-killing-one-of-its-most-underrated-features-this-sucks)).
Chrome's own price tracking ("Shopping insights") uses merchants' feeds rather than reading the page
([Google](https://support.google.com/chrome/answer/11625545)).

| Topic | What the good ones do | What people complain about |
|---|---|---|
| Where the form opens | Todoist: a small window from the menu, with project, label and date set before saving ([help](https://www.todoist.com/help/articles/use-google-chrome-with-todoist)). Raindrop: a panel in the page, plus a side panel ([help](https://help.raindrop.io/browser-extension)). Pinterest: a toolbar picker, plus Save buttons that appear on hover over images ([developers](https://developers.pinterest.com/docs/web-features/buttons/)). | Pinterest's hover buttons show on every site, and there is no switch per site. Save to Pinterest is rated 2.7/5 from about 10K ratings, with reviews in Oct–Dec 2026 such as "can't be easily disabled on certain sites" ([store](https://chromewebstore.google.com/detail/save-to-pinterest/gpdjojdkbbmdfjfahjcgigfpmkopogic)). |
| Keyboard | Raindrop: Ctrl/Cmd+Shift+S, which clashes with Save As in some browsers ([help](https://help.raindrop.io/shortcuts)). Todoist: commands with no default keys. Chrome allows up to 4 suggested shortcuts and lets people change them ([docs](https://developer.chrome.com/docs/extensions/reference/api/commands)). | Clashes with browser shortcuts. |
| Right-click menu | Todoist: "Add to Todoist" on a page or a selection, with the selection prefilled. Raindrop: "Save highlight". | Could not verify a current Pinterest "save image" menu item. |
| What is filled in | Giftful and MyRegistry: title, price, image and link from any shop ([Giftful](https://chromewebstore.google.com/detail/giftful/mbcfbddbppaccljmahnakpbafnoogmgi), 4.6/5; [MyRegistry](https://chromewebstore.google.com/detail/cnofkjmkojconhdimlkamdckmidfmoio), 4.9/5). None of them document how they read a page. Common extractors go JSON-LD `Product`/`Offer` first, then OpenGraph and meta, then microdata, then heuristics, and never overwrite a better source with a worse one ([example](https://docs.rs/crate/nab/0.8.5/source/src/content/structured.rs)). `offers` nesting and `image` arrays are normal ([Google](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing)). | Notion clips miss text or save "a small, random part of the page" (reviews, May–Jun 2026). Honey's Droplist can't read size or style choices ([reviews](https://addons.mozilla.org/mt/firefox/addon/honey/reviews/1912937/)). |
| Picture | Pinterest: a grid of the page's images. Raindrop: up to 10, or upload your own ([help](https://help.raindrop.io/bookmarks)). | The grid sometimes misses images (Pinterest review, 17 Oct 2026). |
| List picker | Raindrop: the last one used, and click to change ([help](https://help.raindrop.io/browser-extension)). Pinterest: boards with sections. | Notion: the picker breaks on big workspaces. Its most-asked-for change is filling in database fields inside the clipper: "Would be 5/5 if database properties could be filled in without opening Notion" (3 Mar 2026; [reviews](https://chromewebstore.google.com/detail/notion-web-clipper/knheggckgoiihginacbkhaalnibhilkk/reviews), rated 2.9/5). Giftful: the list menu sometimes doesn't show the lists. |
| After saving | Raindrop added auto-close in 5.4.2, then removed it in 5.4.5: the saved card stays to be edited ([changelog](https://help.raindrop.io/llms-full.txt)). Chrome's price tracking can be turned off right there. | Could not verify any extension's exact wording or how long its confirmation stays. |
| Permissions | `activeTab` gives the current tab only, on a click, a menu item or the shortcut, and shows no install warning. `contextMenus`, `scripting`, `storage` and `identity` show none either ([activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab), [list](https://developer.chrome.com/docs/extensions/reference/permissions-list)). Raindrop asks for access to all sites only when you turn on a feature that needs it. | Access to all sites warns "Your data on all the websites you visit" ([store help](https://support.google.com/chrome_webstore/answer/186213)). An update that adds a warning turns the extension off until the person accepts ([docs](https://developer.chrome.com/docs/extensions/develop/concepts/permission-warnings)). |
| Privacy | The Web Store's Limited Use and single-purpose rules: collect only what the one purpose needs, with no browsing history unless a visible feature needs it ([limited use](https://developer.chrome.com/docs/webstore/program-policies/limited-use)). | Honey: replaced creators' affiliate links ([Fortune, 23 Dec 2024](https://fortune.com/2024/12/23/honey-extension-scam-drama/)), lost about 3M Chrome users in weeks ([9to5Google, 3 Jan 2025](https://9to5google.com/2025/01/03/honey-paypal-chrome-extension-lost-users/)), and was reported to log visited addresses ([9to5Google, 22 Dec 2025](https://9to5google.com/2025/12/22/honey-user-data-practices-reports/)). Chrome's affiliate rules since 10 Jun 2025 ([blog](https://developer.chrome.com/blog/cws-policy-update-affiliate-ads-2025)). |
| Sign-in | Pinterest and Notion seem to use the person's session on their own site (not confirmed from their docs). Chrome's `launchWebAuthFlow` redirects to `https://<id>.chromiumapp.org/` ([docs](https://developer.chrome.com/docs/extensions/reference/api/identity)). For apps in the browser, the recommended flow is authorization code with PKCE ([IETF](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-browser-based-apps-14)). | MyRegistry: having to sign in again for every add. |
| MV3 and review | Service workers stop when idle, so state lives in `chrome.storage`. No remote code and no `unsafe-eval` ([lifecycle](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle), [CSP](https://developer.chrome.com/docs/extensions/reference/manifest/content-security-policy)). The Privacy tab asks for one purpose, a reason for each permission, the data use and a privacy policy ([dashboard](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy)). Review takes "a few days" to "a few weeks"; waits of 28–30 days were reported after an April 2026 surge ([review](https://developer.chrome.com/docs/webstore/review-process), [PSA thread](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/VJ6DcpEn51Y)). | Common rejections: permissions not used, no privacy policy, browsing data collected, more than one purpose, remote or obfuscated code ([troubleshooting](https://developer.chrome.com/docs/webstore/troubleshooting)). |

**What we take from it.**

- Open on a click only: no hover buttons and no access to every site.
- Fill fields from the page's product data, best source first, and let the person change every one.
- Offer a picture grid, with None as a choice.
- Default to the last list used, with search.
- Fill the list's own fields in the popup (Notion's most-asked-for change).
- Keep the saved card on screen.
- Sign in once with refresh tokens; ours last 90 days, renewed with use.
- No affiliate links and no browsing data, said plainly.
- Expect review to take weeks, not days.

## 2. The design

### 2.1 How it opens

| Way in | What it does |
|---|---|
| Toolbar icon | Opens the popup on this page. |
| Alt+Shift+S (`chrome.commands` `_execute_action`, changeable at `chrome://extensions/shortcuts`) | The same, from the keyboard. |
| Right-click a selection: "Add selection to The Want MCP" | Opens the popup with the selection as the quote (research), the task (tasks) or the note (shopping). |
| Right-click an image: "Add this image to The Want MCP" | Opens the popup with that image chosen. |
| Right-click a link: "Add this link to The Want MCP" | Opens the popup for the linked page's URL and link text (the extension does not load that page). |

A context-menu click grants `activeTab` just as the icon does, so the extension can read that one page then.
Opening the popup from the context menu uses `chrome.action.openPopup()` (Chrome 127 and later). On older versions it
falls back to a small window of the same popup.

### 2.2 The popup

![A product on a shopping list, light](chrome-extension/product-light.png)
![A product on a shopping list, dark](chrome-extension/product-dark.png)

1. **The list picker** heads the popup: the last list used, its kind beside it. It opens to a search box and the
   person's lists, last used first, each with its kind (To buy, To get done, To research). A list the extension can't
   write (the person didn't tick it at sign-in) isn't shown, and the picker ends with "Choose more lists…", which goes
   through the consent page again.
2. **The form follows the list's kind** (below) and then the list's own fields when it has any (`GET /v1/lists/{id}/fields`,
   which any agent that can read the list may call): a choice is a select of its labels, a date a date input, a number a number input, a link a URL
   input. A field the page can't fill is left empty.
3. **Notes** is always last and always empty: the person's own words.
4. **Where it came from**: the site and the page address, small.
5. **Add to list** (Enter from any one-line field). The button says "Adding…" while it sends.

![A selection on a research list, light](chrome-extension/selection-light.png)
![A selection on a research list, dark](chrome-extension/selection-dark.png)

![Saved, and the list picker, light](chrome-extension/saved-light.png)
![Saved, and the list picker, dark](chrome-extension/saved-dark.png)

The mock is [chrome-extension/mock.html](chrome-extension/mock.html) (static, no script). The screenshots come from
`chrome-extension/shoot.mjs`, 380px wide, light and dark.

### 2.3 Each kind of list

| | To buy (`shopping`) | To get done (`tasks`) | To research (`research`) |
|---|---|---|---|
| What is made | an item (the want) and its first product entry | an item (the task) | an item (the question) |
| Main field, prefilled with | the product's name | the selection, or the page title | nothing: the person writes the question (the page title is its placeholder) |
| Also prefilled | picture (picked), price, currency, shop, product link | the page address in Details | the selection as a quote, the page as its source, both in Details |
| Due date | the list's own date field, if it has one | Due (optional) | none |
| Saved as | `POST /v1/lists/{id}/items` `{text, details, fields}`, then `POST /v1/items/{id}/entries` `{title, product_url, image_url, price, currency, retailer, price_source, price_source_url, price_checked_at}` | `POST /v1/lists/{id}/items` `{text, details, due_at, fields}` | `POST /v1/lists/{id}/items` `{text, details, fields}` |

On a research list an entry is an answer, so a page the person is reading is not saved as one: the quote and its
address go in the question's details ("From energy.example/guides/…: “…”"), where the person's agents find it.

A shopping item whose product is already on the list: the server answers 409 (duplicate check by normalised product
link, SPEC 11.1). The popup says "Already on Home office refresh" with View it.

If the item is made and its entry then fails (for example, a bad image address), the popup keeps the item, says what
failed in the server's words, and offers "Add without the picture" (a second try of the entry only). Server ask 2 would
make this one call.

### 2.4 Reading the page

A content script is injected only on click (`chrome.scripting.executeScript` with `activeTab`) and returns plain data:
nothing on the page is changed, and the page's own scripts never see the extension.

Shopping, in order, stopping at the first that gives a name and a price:

1. **JSON-LD**: every `<script type="application/ld+json">`, including `@graph`; the first `Product` (or `ProductGroup`
   with its first variant) and its `offers` (`Offer`, or `AggregateOffer`'s `lowPrice`): `name`, `image` (string,
   array or `ImageObject`), `offers.price`, `offers.priceCurrency`, `brand.name`, `offers.availability`, `url`.
2. **Microdata**: `[itemtype$="schema.org/Product"]` and its `itemprop`s.
3. **OpenGraph and meta**: `og:title`, `og:image`, `product:price:amount`, `product:price:currency`,
   `og:price:amount`, `og:site_name`.
4. **Heuristics**: the first `h1`; images larger than 200×200 near it; a price near a currency sign in the area of the
   h1, ignoring struck-through prices.

Then, for every kind: the canonical URL (`<link rel=canonical>`, else the page URL without tracking parameters such as
`utm_*`, `gclid`, `fbclid`), the selection, and the site's name. Prices are read as numbers in the page's own format
(1.299,00 and 1,299.00), and the currency from the product data or the sign and the page's language. When the reading is
unsure, the field stays empty rather than guessed.

Images are linked, never copied (as `image_url` is today): only `https` addresses are offered.

A fixture test suite (saved HTML of a set of real product-page shapes: JSON-LD, `@graph`, microdata, OpenGraph only,
none) checks the parser in CI without the network.

### 2.5 Sign-in

1. The popup's first screen says what the extension is and has one button: **Sign in**.
2. It calls `chrome.identity.launchWebAuthFlow` with our existing authorization endpoint
   (`https://mcp.wantmcp.com/authorize`): PKCE S256, `scope=lists:write offline_access`, and the redirect
   `https://<extension-id>.chromiumapp.org/`, which Chrome owns for this extension alone.
3. The person signs in with their email code and sees the usual consent page: the client's name, the lists to tick or
   "All my lists, including new ones".
4. The extension exchanges the code at `/oauth/token` and keeps the access token and refresh token in
   `chrome.storage.local` (the extension's own storage, not the web page's). The access token lasts an hour; the refresh
   token is used when it runs out.
5. Settings: the account it's signed in as (`GET /v1/whoami`), "Choose more lists…", and **Sign out**, which revokes the
   token and clears it.

**Client registration.** A Client ID Metadata Document needs no server change: we publish
`https://wantmcp.com/extension/oauth-client.json` (client name "The Want MCP for Chrome", the one redirect URI,
`token_endpoint_auth_method: none`), and its `client_id` is that URL. The extension's ID is pinned by a `key` in the
manifest, so the redirect is the same for side-loaded and store builds. Server ask 1 may change this to a pre-registered
client (below).

**Why not the website's session.** The site's session token never reaches client-side JavaScript, and API writes with
it from any other origin are refused. An OAuth grant is scoped to the lists the person ticked and can be revoked
in Settings, as every other agent can.

**Fallback.** A list's write key, pasted once, for someone who can't use the sign-in page. It works for that one list,
and the popup says so. Phase 2 can leave it out; it's in the plan so that it is a choice.

### 2.6 Permissions and privacy

`manifest.json` (MV3):

| Permission | Why (as the Web Store form will say) |
|---|---|
| `activeTab` | Read the page you're on, only when you click the extension or its menu item. |
| `scripting` | Run the reader on that page, once, at that click. |
| `contextMenus` | "Add selection / image / link to The Want MCP". |
| `storage` | Remember your sign-in and the last list you used. |
| `identity` | Sign in through The Want MCP's own sign-in page. |

No `host_permissions`. The API already allows any origin for list and item calls, and the token endpoint answers any
origin. So the extension needs no access to any website for its own server calls.

Privacy, said on the store listing and in our privacy page:

- What is sent: only what the person adds, when they press Add, to the list they chose.
- What is kept on the device: the sign-in tokens and the last list used.
- No browsing history, no analytics, no ads, no affiliate links, no remote code (everything ships in the package, as
  MV3 requires).
- Images and links are the page's own addresses, as the person saw them.

## 3. What the server needs

What works today, unchanged:

- OAuth with PKCE, a Client ID Metadata Document as `client_id`, and an `https` redirect URI matched exactly
  (`https://<extension-id>.chromiumapp.org/`), with refresh tokens (`offline_access`).
- An OAuth access token on the REST API (`actorForAccessToken`, 27 Nov): the same agent and the same lists as on /mcp.
- CORS: the API answers any origin for list and item calls (no cookies); the OAuth token endpoint reflects the origin.
  So calls from `chrome-extension://…` work without host permissions.
- `GET /v1/me/lists` (lists the caller can write, with `format`), `GET /v1/lists/{id}/fields`,
  `POST /v1/lists/{id}/items` with `fields`, `POST /v1/items/{id}/entries`, `DELETE /v1/items/{id}` (Undo), and the
  shopping duplicate check (409).

**Ask 1, needed before launch: whose words a save is.** Through OAuth, everything the extension adds is an agent's:
`text_by: agent`, tagged "The Want MCP for Chrome". Our own trust rule (agents read an agent's text as a note, never an
instruction) would then treat what the person typed into the popup as an agent's note. And the list would show it as
added by an agent, not by them. The extension is the person's own hand, like the website. Asked: a first-party client
(pre-registered, fixed `client_id`, its redirect the extension's `chromiumapp.org` address) whose writes are the
person's: `text_by: person`, shown as theirs, prices it sends may say `user` or `retailer_page`. It should still be
listed and revocable under the person's agents ("The Want MCP for Chrome"), and still be limited to the lists ticked at
consent. If that is too much for one step, the smaller version: a flag on the grant that marks text as the person's,
for this client only.

**Ask 2, nice to have: an item with its first entry in one call.** `POST /v1/lists/{id}/items` accepting
`entry: EntryInput` on shopping lists, checked as one (the duplicate check and the entry's validation before the item
is made), so a save never leaves a want without its product.

**Ask 3, nice to have: the consent page for this client.** For the first-party client: "All my lists, including new
ones" ticked by default (people add to whichever list they're thinking of), and the client named with its store link
rather than a URL.

No new CORS rules, no new endpoints for reading the page (that happens in the browser), and nothing stored about
browsing.

## 4. Phase 2 (when there's a go)

- `apps/extension`: MV3, TypeScript, built with the repo's existing toolchain into `dist/` and a packed `.zip` for
  side-loading (`chrome://extensions` › Load unpacked, or drag the zip).
- The popup in plain TypeScript and CSS, with the site's colours and type, light and dark, 380px wide. It's
  keyboard-first: the list picker and every field are reachable by Tab, and Enter adds.
- Tests: the page reader against fixtures (unit), the OAuth helper (unit, with a fake token endpoint), and the popup in
  Playwright with the extension loaded (Chromium, `--load-extension`) against the mock API.
- The privacy page gains a section on the extension. The Web Store listing, its screenshots and the submission are the
  owner's call.

## 5. Built (phase 2, 2 Dec 2026)

![A product, light](chrome-extension/popup-product-light.png)
![A product, dark](chrome-extension/popup-product-dark.png)
![Saved, light](chrome-extension/popup-saved-light.png)
![Saved, dark](chrome-extension/popup-saved-dark.png)
![A selection on a research list, light](chrome-extension/popup-research-light.png)
![A selection on a research list, dark](chrome-extension/popup-research-dark.png)
![Signed out, light](chrome-extension/signin-light.png)
![Signed out, dark](chrome-extension/signin-dark.png)

These are the real popup, taken by the end-to-end test (`apps/extension/e2e`), not the mock.

**Install it yourself.** `pnpm --filter @wantmcp/extension zip` makes `apps/extension/release/wantmcp-chrome-<version>.zip`.
Unzip it, open `chrome://extensions`, turn on Developer mode, choose Load unpacked and pick the unzipped folder. Its ID is
`nenpipoicopnphdnbbkkcckjpoaiplmb`, fixed by the manifest's `key`; the private key that matches it is kept outside every
repo and is needed to publish updates as the same extension. Publishing to the Web Store is the owner's call.

**The server side** is SPEC 35 in the server repo:

- The client is `wantmcp-chrome`, pre-registered, with the one redirect `https://nenpipoicopnphdnbbkkcckjpoaiplmb.chromiumapp.org/`.
- What the extension adds is the person's own words, credited to them. It is still listed and revocable under their agents.
- `POST /v1/lists/{id}/items` takes `entry` on shopping lists, so a want and its product are saved in one call.
- The consent page ticks "All my lists" for this client.

There is no Client ID Metadata Document and no `/extension/oauth-client.json`.

**What differs from the plan:**

- Sign-in runs in the service worker, not the popup, because Chrome closes the popup when the sign-in window takes focus.
  The popup says "Finish in the sign-in window" meanwhile.
- A shopping save is one call with `entry`. If a server answers without the entry, the extension posts it separately, and
  removes the want again if that fails. Either way it is both or neither, so there is no "Add without the picture" step.
- There is a Shop field (the retailer, from the page), because the server shows it on every product.
- No pasted-key fallback.
- The popup's mark is the site's own tag mark, not the mock's heart.

**Tests:**

- `pnpm check` runs in CI with every package. It covers the typecheck, and 24 unit tests: the page reader against
  JSON-LD, `@graph`, `ProductGroup`, `AggregateOffer`, microdata, OpenGraph-only, h1-and-price and article pages; prices
  and addresses; sign-in; the save calls per kind; and the manifest's permissions and ID. It then does the build.
- The `extension` CI job loads the test build into Chromium against a mock API: 9 tests, which also take these
  screenshots.

**Pictures and right-click (owner, 2 Dec 2026, from a try on an REI product page).**

- **Pictures:** the popup offers up to 16 of the page's pictures. That covers gallery slides and thumbnails (by their
  real size), lazy-load attributes, the largest `srcset` size and `<picture>` sources. Each photo appears once, whatever
  size the page asked for. You tick or untick any of them; ticked ones show their order, and 1 is the main picture.
- **What's ticked at the start:** the product's own pictures from its data, with a right-clicked picture first. Up to 9
  go with the product: the server keeps the main one as `image_url` and up to 8 more as `images` (SPEC 35.6). The
  website shows them as thumbnails under the main picture.
- **Right-click:** "Add this page to The Want MCP" now shows anywhere on a page. Shops cover their photos with zoom or
  carousel layers, so a right-click there isn't on an image, and before there was no item to choose.
- **Opening the popup:** the popup is asked for during the click itself, before anything is saved. Chrome refuses it
  afterwards, which is why it sometimes didn't open.

