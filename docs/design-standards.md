# Design standards

The rules every client of ShareList follows, on every screen and in every list theme. They
are based on WCAG 2.2 AA and on the conventions Apple's Human Interface Guidelines and Google's
Material guidelines share, so they carry over to native apps: sizes are given in CSS pixels,
which map to points on iOS and dp on Android.

In the web app (`apps/web`), the shared controls in `app/components/ui.tsx` and the control rules
in `app/app.css` apply them, and `pnpm check:a11y` (axe) and `pnpm check:contrast` test them. A new
client should have the same single source for its controls and the same two checks.

## The look

The web app uses the Stickerbook visual language. Warm paper, plum ink and illustrated stickers
connect discovery, creation and everyday list work.

- **Palette.** The light page uses cream paper (`#fcf8ed`), ivory cards (`#fffdf7`) and plum
  text (`#302436`). Dark mode uses graphite paper (`#1c1d20`), raised cards (`#292a2e`) and warm
  text (`#f0ede5`). The site tokens live in `app/app.css` and `app/themes/site.ts`.
- **Actions.** Use the plum primary action in light mode and the pale lilac action in dark mode.
  Keep green, amber and red status messages identifiable by text. Preserve owners’ layout and
  occasion choices inside lists.
- **Type.** Bricolage Grotesque identifies the brand and section headings. Use the system face
  and Inter for body text, Newsreader for the Doc layout and JetBrains Mono for codes and keys.
- **Materials.** Use lilac, mint, rose and amber for paper covers. A thin edge or short offset
  shadow distinguishes a card from the page. Pills and fields keep the shared control sizes.
- **Stickers.** Use the SVGs in `public/stickers` (cataloged in [the icon quick reference](icons.md))
  beside a visible name. Match shopping, task
  and research stickers across example cards, format pickers and saved lists. The homepage
  can use larger artwork. Keep stickers compact around settings, prices and list entries.
- **Sections.** Pair the homepage introduction with the notebook illustration. Preserve
  the scrolling client logos and example cards. Let multi-column content stack on phones.

## Density

Restraint in colour and type; never emptiness. Working pages (a list, `/app`, settings,
account) are tools, not landing pages:

- **A list shows its work.** On a 1280 by 800 laptop screen a person sees the list header, an
  item and at least three of its products with their prices, without scrolling. On a phone, the
  first item and its first product.
- **Headers take a few lines.** List titles are 26 to 34px. Reserve oversized display type for the
  homepage headline.
- **Comparisons line up.** Prices, retailers and the "Lowest" marker sit in columns the eye can
  run down. Descriptions, price charts, comments and report links go behind a disclosure, never
  inline under every product.
- **Tight rhythm.** 24 to 32px between items, 8 to 12px between an item and its products, 40 to
  48px rows in tables. The generous 80 to 96px bands belong to the home page.

The defaults follow from this: a list nobody has dressed uses Sheet for shopping, Checklist for
tasks and Doc for research.

## The seven questions

Every screen, flow, email and agent-facing text is judged by the owner's seven questions, on a phone
in dark mode with real content, before it is shown to anyone. The questions, how to review and the
screenshot script are in the project skill [`.claude/skills/experience-review`](../.claude/skills/experience-review/SKILL.md).

## Every word earns its place

Chrome is not content. Before any item, a person should read only what tells them something.

1. **A list header is two rows at most**, in every layout, on every screen. Row 1 is the title
   with its actions at the right end (Share, Settings; Report for visitors): icon and word
   from 640px up, the icon alone on phones, each with an accessible name, a tooltip and a full
   touch target. Row 2 is one quiet
   line: a lock and "Private" only when the list is private, then the counts ("1 open · 2
   products"). Visitors also see "by handle", and "updated …" when it is older than a day.
2. **No labels for what the content already shows.** No format word ("Shopping") over a list of
   products, no owner handle to the owner, no "Updated just now", no "2 products compared" over a
   table showing both. A collapsed row may say "from $149.99".
3. **No decoration that reads as text.** A layout may draw a grid or a rule; it may not print
   fake cell names, column letters or "fx".
4. **"Added by" only when it tells the owner something**: an agent or another person added it.
5. **An icon may replace a word only when the icon is a convention people already know** (share,
   a cog for settings, a flag for report, sun and moon for appearance, ⋯ for more). Otherwise keep
   the word. Toolbar actions show icon and word from 640px up; on phones the icon alone, with the
   word as its accessible name and title.
6. **Global preferences live on the account page, not in page chrome.** Light or dark follows the
   device by default; the choice to override it is an Appearance setting on `/account`, saved for
   the browser.
7. **Hints are one short line or none.** A control that explains itself gets no paragraph.
8. **Trust stays.** Who posted a price, when it was checked, its source and "unverified", the
   agent's name on an entry and the private marker are never cut. On a phone, what doesn't fit
   (retailer, coupon, source) moves behind the row, not off the page.
9. **A heading says what the person gets, in the word they would use.** "It reminds you.", not
   "It tells you." (owner, 28 Nov 2026). Choose the everyday verb a person would use about
   their own life ("it reminds me when the price drops") over a verb that only reports the
   system doing its job: tells, notifies, sends, alerts, runs, processes, manages, handles. The
   test: said to a friend, would it sound like something that helps them, or like a description
   of software? A feature tile's heading is "It" and one such verb, four words at most, with a
   period: "It reminds you.", "It keeps things moving." The same goes for buttons and page
   titles: what the person is doing ("Start your list"), not the mechanism ("Sign in").
   Two things the rule does not touch. A routine's own name is the person asking, in their
   voice, and stays as they would say it: "Tell me when it's at my price", "Remind me before
   things are due". And "tells" is the right word for news the person could not have known (a
   price reached their number); "reminds" is for something they already know is coming (a due
   date, the last day to order).

## Spacing

Spacing comes from a 4px scale: 4, 8, 12, 16, 24, 32, 48, 64 (in the web app, Tailwind `1 2 3 4 6 8 12 16`).
Use 8 between related controls, 12 to 16 inside cards and between fields, 24 to 32 between
sections, and 48 or more between page bands. Odd values (6, 10, 14) are only used inside a
component to centre text optically.

## Type

| Role | Size | Face | Notes |
| --- | --- | --- | --- |
| Display (home headline) | 64 to 76px | system/Inter, weight 600 | tracking −0.028em, sentence case, centred, two lines (`.display`) |
| h1 | 26 to 48px | system/Inter, weight 600 | list titles 26 to 34px; one per page |
| Section heading | 28 to 36px | system/Inter, weight 600 | tracking −0.02em (`.serif`, kept as a class name; the serif face is Doc's only) |
| h3 | 18 to 20px | system/Inter, weight 600 | |
| Body | 16px | system/Inter | line height 1.55 |
| Small | 14px | system/Inter | meta lines |
| Label | 13px | system/Inter 500, sentence case, `--ink-3` | `.eyebrow`; sparingly, one per block at most |

Form fields are always 16px (on the web, so phones do not zoom into them; natively, the
platform's body size). Body text is at most about 70
characters per line (65ch).

## Controls

- **One height per size.** `sm` 36px, `md` 44px (the default), `lg` 52px, set by `--ctl-sm`,
  `--ctl` and `--ctl-lg`. Inputs, selects and buttons of one size are exactly the same height.
  On touch screens (`pointer: coarse`) `sm` becomes 44px, so every touch target is at least
  44 by 44px. Text-only buttons and links in running text are at least 24px tall (WCAG 2.5.8).
- **A row shares height and baseline.** Controls in one row use the same size and align to the
  bottom of their fields (`items-end`), so labels of different lengths do not push a control out
  of line. Labels in a row must fit on one line; widen the column rather than wrap.
- **Labels.** Every control has a label. The label sits above its control, never beside it or
  inside it; placeholders are examples, not labels. In one row, either every control has a
  visible label or none do (a single input and its button may rely on the section heading and
  a visually hidden label). Hints go under the control, errors under the hint.
- **Select.** The native `<select>` is restyled to match the input: same border, radius, height,
  padding and focus ring, with a drawn chevron. No native border or outline shows through.
- **Radius and borders.** Buttons, chips and quiet controls are pills; fields have 11px corners;
  menus 14px; cards and panels 18px (`--r-card`). Controls have no outline; fields have a 1px
  `--line-strong` border; dividers are 1px `--line`. Cards may carry the one very soft shadow.
  A look may change card radius, never the shape of a control.
- **Focus.** One focus ring everywhere: a 3px outline in the focus colour (the accent), 2px outside the
  element, shown on keyboard focus (`:focus-visible`; browsers also show it on text fields
  whenever they are focused).
  Never removed, never replaced by a colour change alone. The focus colour has at least 3:1
  contrast with the page.

## Buttons

Three kinds, all pills without outlines: **primary** (the accent fill, one per view),
**secondary** (a quiet grey fill derived from the text colour, with ink text) and **tertiary**
(plain text, `.btn-quiet`); plus **danger** (red text on the quiet fill). In narrow columns
buttons are full width and stack. A destructive action is never the primary one and asks for
confirmation. Button text says what happens ("Add task", "Make private"), not "OK" or "Submit".

## Actions

One action system on every page and in every list layout. A layout keeps its own type and
structure; it takes its neutrals, control shapes and accent from the site. Occasions keep their
own palettes.

1. **One primary per view.** On a list page it is the add button (Add want, Add task, Add
   question): the accent-filled pill. Nothing else on the page is filled with the accent, a look's
   own colour never replaces it, and there is no floating add button.
2. **The list header has one toolbar.** The title is on the left; on the same row at the right sit
   "Copy link" and "Settings" (or "Report" for visitors) as quiet controls: an icon and a label,
   no border. On phones the toolbar is one row under the title. It sits in the same place in every
   layout and never wraps onto a row of its own under the counts.
3. **Status is one control.** An item's status chip is itself the control: it opens a small menu
   with Open, In progress and Done (Answered on research lists), plus Release or Take over when
   someone holds a claim. In Checklist the checkbox is still the way to finish. There are no filled
   buttons at item level.
4. **Row actions are quiet and at the right.** "Mark bought", "Bought this", "Accept this answer"
   and "Done with this" are text-weight buttons at the right end of the row they act on, never
   blocks under the content.
5. **Everything else goes in one menu.** Report, Edit and Remove on an item; Comment, Post a new
   price, Edit, Report and Remove on an entry or comment: one "⋯" menu at the right end of the row,
   labelled for screen readers ("More actions for …"). Remove is red only inside the menu, and asks
   again before it acts.
6. **Adding is a quiet link.** "+ Add a product", "+ Post an update", "+ Post an answer" sit once at
   the end of an item's entries and open their form in place.
7. **Comment boxes are one line** that grows as you type; their Post button is small and plain.
8. **Placement.** An action sits at the right end of the row it acts on. A form's submit button
   sits at the start of the form's last row. A destructive action lives in a menu or at the far
   end, never next to the primary. Settings pages group fields into sections with one Save each,
   and keep deleting in its own zone at the bottom.

Menus are native popovers (`popover` and `popovertarget`): they work without JavaScript, close
on Escape or a click outside, and sit above clipped containers. On phones they open as a sheet at
the bottom of the screen. Quiet controls look light but keep the full touch target (44px on
touch screens).

## Home for signed-in people

`/app` answers two questions in this order: what needs me, then how my lists are doing. One
column, at most 760px wide, cards on the grey band, the same on every screen.

- **Top bar** when signed in: Connect, Lists, Account. Nothing else; counts live on the page.
- **Heading:** h1 "Your lists" with "+ New list" (the one primary action), then a two-link switch,
  Lists | Activity (real links, the current one marked with `aria-current`).
- **Waiting on you** comes first, with its count on the heading: one card per question, each
  option answers in one tap, plus "Something else…". Three shown, then "Show all (n)". An answer
  is confirmed in a live region.
- **A list card** is one link (the title, stretched over the card) and three lines at most:
  the meta line (Private, counts in the list's own words, "Shared with n people" or "by owner",
  "n waiting on you"); a progress bar once something is done; the latest thing an agent did, or
  "No agent has worked on this yet. Connect one". Beside the title: "+ Add" (one field, this
  list's own words, no list picker) and a "⋯" menu (Settings, Share, Delete with confirmation).
- **Activity** is its own view at `/app/activity`: list chips, one or two lines a row, a
  thumbnail only for a real image, Comment the only action. Rows may vanish between loads
  (deleted on the server); the view never breaks on that.
- **First run** is one card with three real actions (make a list, add to it, connect an agent);
  the bio prompt sits inside it. It goes when there is a list and an agent.
- **After making a list**, the list opens with one next step, "Give this list to your agent":
  the prompt with Copy, chat-app shortcuts to their steps on `/connect`, and "Or add what you
  want first". It stays until an agent connects or writes, or the person dismisses it.
- A filter field appears only above eight lists. Everything works without JavaScript.

## Colour roles

| Token | Role |
| --- | --- |
| `--paper` | page background |
| `--card` | fields and media frames |
| `--sunk` | alternate sections, the footer, selected rows |
| `--ink`, `--ink-2`, `--ink-3` | text: primary, secondary, tertiary (all at least 4.5:1 on paper and card) |
| `--line`, `--line-strong` | dividers; field borders (`--line-strong` at least 3:1 where it is the only edge) |
| `--want` / `--want-ink` | the primary action and the mark only; text on it |
| `--deal` | savings, success, "done" |
| `--warn` | deals ending, unverified content |
| `--danger` | errors and destructive actions |
| `--focus` | the focus ring: the accent |

Colour is never the only signal: status also has a word or an icon.

## States

Every control has five states and they look the same in every theme:

- **default**
- **hover:** a slightly stronger border, or a brighter fill for solid buttons; nothing moves
- **focus-visible:** the focus ring above
- **disabled:** 55% opacity and a not-allowed cursor, still readable, and never the only way of
  saying why something cannot be done
- **error:** a red border, `aria-invalid`, and a message under the field linked with
  `aria-describedby`

## Motion

Nothing moves on its own. Transitions are 120ms colour changes; with reduced motion they are
off. Live updates announce themselves in a polite live region, not with animation.

## Account themes

An account theme dresses the whole site for one person: eleven colors in light and dark, a type choice, corners and card
style. It never changes a list that has its own look, and it never reaches control heights, control corners, spacing or
the focus ring. Everything it doesn't name (covers, the notebook, status colors) is worked out from it and must pass the
same contrast check as the built-in palettes. In copy, a theme dresses "your ShareList"; a look dresses a list. After an
agent changes one, the page says which agent did and offers Undo beside it.

## Themes

A list's look is a layout and an optional occasion. There are eleven layouts: Sheet, Checklist,
Agenda, Calendar, Planner, Doc, Board, Sections, Heat, Tracker and Gallery. Lists with dated items also offer
a Calendar tab alongside the chosen layout. Every layout shares this system's type, controls and
spacing. A theme may change colours, fonts, radius, card style, page layout and decoration. It may
not change control heights, spacing rhythm, label placement, the focus ring or contrast, and it
keeps the heading order and the item and entry anchors (`#itm_`, `#ent_` on the web). The contrast
check tests every theme's text, controls and focus colours in light and dark, including text over
gradients and bands.

**Each look must be unmistakably its own at a glance**, and the glance is the top of the page: the
header. A look may lend a page its type, its density and one move of its own. It may not supply
decoration, or print anything that is not real (no drawn grid, no made-up issue numbers, no
monospace for show).

Six layouts were redrawn in November 2026 and share one small stylesheet (`/theme-css/common.css`,
loaded only where one of them is used): a fixed type scale in rem, no counter beside a title,
tabular figures wherever numbers are compared, store names in sentence case that break only
between words, and an occasion's art in its own band above the title. What makes each its own:

| Layout | Its header | Its body |
| --- | --- | --- |
| Sheet | A band of the sheet's own surface, the counts in ruled cells | One card per want on a quiet ground; products in ruled rows; every price ends at the same edge |
| Checklist | The title beside a pie that fills as tasks get done | Round ticks (24px drawn, 44px to touch), a hairline between tasks, updates under their task without a box |
| Agenda | A compact header with the list title, counts and Calendar tab | Items grouped by date (Overdue, Today, Tomorrow, This week, Later, Undated) with quick date chips |
| Calendar | Month navigation, today shortcut and inline due reminders | An interactive month grid alongside the chosen day's items, quick move/reschedule, add onto a day, and undated tray |
| Planner | A workspace header with Smart Views, My Labels and Calendar tab | A structured task list with a sidebar for smart views and labels, plus a docked item inspector on wide screens |
| Board | One solid navy band (an occasion's own band colour when dressed) | Columns as quiet wells with a count; white cards; a mark before each column's name draws its status |
| Sections | The title with the counts, over a rule that fills as items move to Done | Groups that fold; one dense row per item; agent and due date in columns while the table is wide (from 721px), stacked under the title when it is narrow |
| Tracker | A compact title bar on the panel's own surface | Always dark; one panel of rows, each led by a status light; activity down a rail, led by who and when |
| Gallery | A small centred title | A masonry of photos at their natural heights; the price on its own line and the store, in full, on the next |

Board's band is the one place a layout carries a colour of its own beside the site's accent.

**Doc and Heat are deliberately unchanged.** Both were redrawn with the other six and the owner
kept the old ones: "doc and heat i like the old ways better. so only make subtle changes on those."
Doc keeps its numbered headings, the rule beside each answer and its serif; Heat stays always dark,
with its blocks and its header. A change to either that can be seen at arm's length is not subtle,
and is the owner's to approve. One such change is approved (28 Nov 2026): on a phone a Heat bar's
words take the bar's whole width, with its status and count under them, so a long title is not
squeezed into a narrow column.

How the redesign was made, reviewed and decided, with every layout before and after, is at
[/explorations/redesigning-the-looks](https://sharelist.app/explorations/redesigning-the-looks). The
old versions live on only as that essay's exhibits (`app/explorations/looks-before`,
`public/theme-css/explorations`), never in the app.
