# Icons, Stickers & Brand Marks

Quick reference for coding agents working on ShareList.

**Rule #1:** Do **not** install or use third-party icon packages (Lucide, Heroicons, etc.) and do **not** invent duplicate SVG files when an existing sticker fits. Small structural UI glyphs (`×`, chevrons, copy, pencil, person silhouette) are hand-authored inline SVGs; feature/section illustrations use the Stickerbook SVGs below. Follow [design-standards.md](design-standards.md) (`aria-hidden="true"` beside visible text; never replace a label unless the icon is an unmistakable convention like share, settings cog, report flag, sun/moon, or `⋯`).

---

## Quick Usage Cheat Sheet

| Need | Component / Helper | Source | Example |
|---|---|---|---|
| Feature or empty-state sticker | `<Sticker name="..." size={40} />` | [`Sticker.tsx`](../apps/web/app/components/Sticker.tsx) | `<Sticker name="custom-fields" size={34} />` |
| Page `<h1>` with sticker | `<StickerHeading sticker="...">Title</StickerHeading>` | [`Sticker.tsx`](../apps/web/app/components/Sticker.tsx) | Renders `size={52}` beside heading |
| List format sticker (`shopping` \| `tasks` \| `research`) | `formatSticker[format]` | [`Sticker.tsx`](../apps/web/app/components/Sticker.tsx) | `<Sticker name={formatSticker[list.format]} size={38} />` |
| Routine icon (maps `RoutineKind` → `StickerName`) | `<RoutineIcon kind="..." size={44} />` | [`routine-icons.tsx`](../apps/web/app/lib/routine-icons.tsx) | `<RoutineIcon kind="target_price" />` |
| Client logo / lockup (marquee, `/connect`) | `<BrandLogo brand={brand} />` | [`BrandLogo.tsx`](../apps/web/app/components/BrandLogo.tsx) | `{LIVE_BRANDS.map(...)}` |
| Standalone AI agent mark beside an agent name | `<AgentMark name="..." />` / `agentMark(name)` | [`AccessRow.tsx`](../apps/web/app/components/AccessRow.tsx), [`brands.ts`](../apps/web/app/lib/brands.ts) | `<AgentMark name="Claude" />` |
| Person silhouette beside a user name | `<PersonMark />` | [`AccessRow.tsx`](../apps/web/app/components/AccessRow.tsx) | Used in `AccessRow` / `ActorTag` |
| ShareList app mark & wordmark | `<LogoMark />`, `<BrandName />`, `<Wordmark />` | [`Logo.tsx`](../apps/web/app/components/Logo.tsx) | Human and robot handshake (`viewBox="0 0 128 128"`) |
| Layout miniature swatch (`viewBox="0 0 32 22"`) | `<LookGlyph view={view} />` | [`LookGlyph.tsx`](../apps/web/app/components/LookGlyph.tsx) | Theme picker in list Settings / `/themes` |

---

## Stickers (`apps/web/public/stickers/`)

All **47** Stickerbook SVGs live in [`apps/web/public/stickers/`](../apps/web/public/stickers) and are strictly typed by `StickerName` in [`apps/web/app/components/Sticker.tsx`](../apps/web/app/components/Sticker.tsx).

### List Formats & Visibility (5)

| Preview | `StickerName` | `<title>` | File | Where used |
|---|---|---|---|---|
| <img src="../apps/web/public/stickers/shopping-lists.svg" width="32" height="32" alt=""> | `shopping-lists` | Shopping lists | [`apps/web/public/stickers/shopping-lists.svg`](../apps/web/public/stickers/shopping-lists.svg) | `formatSticker.shopping`, `ACCOUNT_PALETTES` (`Market Pad`) |
| <img src="../apps/web/public/stickers/task-lists.svg" width="32" height="32" alt=""> | `task-lists` | Task lists | [`apps/web/public/stickers/task-lists.svg`](../apps/web/public/stickers/task-lists.svg) | `formatSticker.tasks`, Settings Details section, `Project Tabs` |
| <img src="../apps/web/public/stickers/research-lists.svg" width="32" height="32" alt=""> | `research-lists` | Research lists | [`apps/web/public/stickers/research-lists.svg`](../apps/web/public/stickers/research-lists.svg) | `formatSticker.research`, Terms heading, `Field Journal` |
| <img src="../apps/web/public/stickers/private-list.svg" width="32" height="32" alt=""> | `private-list` | Private list | [`apps/web/public/stickers/private-list.svg`](../apps/web/public/stickers/private-list.svg) | `/app/new` visibility, `/login`, Privacy heading |
| <img src="../apps/web/public/stickers/public-list.svg" width="32" height="32" alt=""> | `public-list` | Public list | [`apps/web/public/stickers/public-list.svg`](../apps/web/public/stickers/public-list.svg) | `/app/new` visibility choice |

### Lists, Items & Entries (16)

| Preview | `StickerName` | `<title>` | File | Where used |
|---|---|---|---|---|
| <img src="../apps/web/public/stickers/new-list.svg" width="32" height="32" alt=""> | `new-list` | New list | [`apps/web/public/stickers/new-list.svg`](../apps/web/public/stickers/new-list.svg) | `/app/new`, `/start`, `/connect/key` |
| <img src="../apps/web/public/stickers/add-item.svg" width="32" height="32" alt=""> | `add-item` | Add item | [`apps/web/public/stickers/add-item.svg`](../apps/web/public/stickers/add-item.svg) | `/app`, list add affordances |
| <img src="../apps/web/public/stickers/example-lists.svg" width="32" height="32" alt=""> | `example-lists` | Example lists | [`apps/web/public/stickers/example-lists.svg`](../apps/web/public/stickers/example-lists.svg) | `/app` ("Your lists"), `/for`, `/explorations` |
| <img src="../apps/web/public/stickers/search-lists.svg" width="32" height="32" alt=""> | `search-lists` | Search lists | [`apps/web/public/stickers/search-lists.svg`](../apps/web/public/stickers/search-lists.svg) | Error/not-found shell in `root.tsx` |
| <img src="../apps/web/public/stickers/compare-options.svg" width="32" height="32" alt=""> | `compare-options` | Compare options | [`apps/web/public/stickers/compare-options.svg`](../apps/web/public/stickers/compare-options.svg) | `/compare` and `/compare/:slug` |
| <img src="../apps/web/public/stickers/coupons-deals.svg" width="32" height="32" alt=""> | `coupons-deals` | Coupons and deals | [`apps/web/public/stickers/coupons-deals.svg`](../apps/web/public/stickers/coupons-deals.svg) | `EntryCard` coupon/deal badges |
| <img src="../apps/web/public/stickers/mark-bought.svg" width="32" height="32" alt=""> | `mark-bought` | Mark bought | [`apps/web/public/stickers/mark-bought.svg`](../apps/web/public/stickers/mark-bought.svg) | `EntryCard` purchased indicator |
| <img src="../apps/web/public/stickers/price-history.svg" width="32" height="32" alt=""> | `price-history` | Price history | [`apps/web/public/stickers/price-history.svg`](../apps/web/public/stickers/price-history.svg) | `RoutineIcon` (`price_drop`), price history UI |
| <img src="../apps/web/public/stickers/sourced-answers.svg" width="32" height="32" alt=""> | `sourced-answers` | Sourced answers | [`apps/web/public/stickers/sourced-answers.svg`](../apps/web/public/stickers/sourced-answers.svg) | `ItemWork` research answers |
| <img src="../apps/web/public/stickers/task-progress.svg" width="32" height="32" alt=""> | `task-progress` | Task progress | [`apps/web/public/stickers/task-progress.svg`](../apps/web/public/stickers/task-progress.svg) | `ItemWork` task updates, `Cobalt` palette |
| <img src="../apps/web/public/stickers/comments.svg" width="32" height="32" alt=""> | `comments` | Comments | [`apps/web/public/stickers/comments.svg`](../apps/web/public/stickers/comments.svg) | `EntryCard`, `ItemWork` comments |
| <img src="../apps/web/public/stickers/reactions.svg" width="32" height="32" alt=""> | `reactions` | Reactions | [`apps/web/public/stickers/reactions.svg`](../apps/web/public/stickers/reactions.svg) | List Settings Reactions, `Stickerbook` & `Grape Soda` palettes |
| <img src="../apps/web/public/stickers/suggestions.svg" width="32" height="32" alt=""> | `suggestions` | Suggestions | [`apps/web/public/stickers/suggestions.svg`](../apps/web/public/stickers/suggestions.svg) | `ListView` outside suggestions banner |
| <img src="../apps/web/public/stickers/custom-fields.svg" width="32" height="32" alt=""> | `custom-fields` | Custom fields | [`apps/web/public/stickers/custom-fields.svg`](../apps/web/public/stickers/custom-fields.svg) | List Settings Fields section |
| <img src="../apps/web/public/stickers/layouts-themes.svg" width="32" height="32" alt=""> | `layouts-themes` | Layouts and themes | [`apps/web/public/stickers/layouts-themes.svg`](../apps/web/public/stickers/layouts-themes.svg) | `/themes`, `/explorations/redesigning-the-looks`, Settings, `Aqua Splash` |
| <img src="../apps/web/public/stickers/templates.svg" width="32" height="32" alt=""> | `templates` | Templates | [`apps/web/public/stickers/templates.svg`](../apps/web/public/stickers/templates.svg) | `/templates`, `/templates/:slug`, Settings, `BlueprintGallery` |

### Routines (11)

| Preview | `StickerName` | `<title>` | File | Where used |
|---|---|---|---|---|
| <img src="../apps/web/public/stickers/routines.svg" width="32" height="32" alt=""> | `routines` | Routines | [`apps/web/public/stickers/routines.svg`](../apps/web/public/stickers/routines.svg) | `/app/routines`, list Settings Routines section, `/templates` |
| <img src="../apps/web/public/stickers/find-options.svg" width="32" height="32" alt=""> | `find-options` | Find options | [`apps/web/public/stickers/find-options.svg`](../apps/web/public/stickers/find-options.svg) | `RoutineIcon` (`exa_search`), `Firefly` palette |
| <img src="../apps/web/public/stickers/watch-prices.svg" width="32" height="32" alt=""> | `watch-prices` | Watch prices | [`apps/web/public/stickers/watch-prices.svg`](../apps/web/public/stickers/watch-prices.svg) | `RoutineIcon` (`target_price`) |
| <img src="../apps/web/public/stickers/countdown.svg" width="32" height="32" alt=""> | `countdown` | Countdown | [`apps/web/public/stickers/countdown.svg`](../apps/web/public/stickers/countdown.svg) | `RoutineIcon` (`countdown`) |
| <img src="../apps/web/public/stickers/due-reminders.svg" width="32" height="32" alt=""> | `due-reminders` | Due reminders | [`apps/web/public/stickers/due-reminders.svg`](../apps/web/public/stickers/due-reminders.svg) | `RoutineIcon` (`due_reminders`) |
| <img src="../apps/web/public/stickers/restock.svg" width="32" height="32" alt=""> | `restock` | Restock | [`apps/web/public/stickers/restock.svg`](../apps/web/public/stickers/restock.svg) | `RoutineIcon` (`restock`, `back_in_stock`) |
| <img src="../apps/web/public/stickers/agent-checks.svg" width="32" height="32" alt=""> | `agent-checks` | Agent checks | [`apps/web/public/stickers/agent-checks.svg`](../apps/web/public/stickers/agent-checks.svg) | `RoutineIcon` (`agent_check`), `/app/routines/:id/state` |
| <img src="../apps/web/public/stickers/watch-field.svg" width="32" height="32" alt=""> | `watch-field` | Watch a field | [`apps/web/public/stickers/watch-field.svg`](../apps/web/public/stickers/watch-field.svg) | `RoutineIcon` (`field_watch`) |
| <img src="../apps/web/public/stickers/new-item-notifications.svg" width="32" height="32" alt=""> | `new-item-notifications` | New-item notifications | [`apps/web/public/stickers/new-item-notifications.svg`](../apps/web/public/stickers/new-item-notifications.svg) | `RoutineIcon` (`new_items`) |
| <img src="../apps/web/public/stickers/send-changes.svg" width="32" height="32" alt=""> | `send-changes` | Send changes | [`apps/web/public/stickers/send-changes.svg`](../apps/web/public/stickers/send-changes.svg) | `RoutineIcon` (`list_changes`) |
| <img src="../apps/web/public/stickers/weekly-summary.svg" width="32" height="32" alt=""> | `weekly-summary` | Weekly summary | [`apps/web/public/stickers/weekly-summary.svg`](../apps/web/public/stickers/weekly-summary.svg) | `RoutineIcon` (`weekly_summary`), `/app/routines` |

### Agents, Preferences & Developer (5)

| Preview | `StickerName` | `<title>` | File | Where used |
|---|---|---|---|---|
| <img src="../apps/web/public/stickers/connect-agent.svg" width="32" height="32" alt=""> | `connect-agent` | Connect an agent | [`apps/web/public/stickers/connect-agent.svg`](../apps/web/public/stickers/connect-agent.svg) | `/connect` heading |
| <img src="../apps/web/public/stickers/agent-keys.svg" width="32" height="32" alt=""> | `agent-keys` | Agent keys | [`apps/web/public/stickers/agent-keys.svg`](../apps/web/public/stickers/agent-keys.svg) | `/connect/key`, `/app/account` BYOK keys, Settings Keys section |
| <img src="../apps/web/public/stickers/agent-preferences.svg" width="32" height="32" alt=""> | `agent-preferences` | Agent preferences | [`apps/web/public/stickers/agent-preferences.svg`](../apps/web/public/stickers/agent-preferences.svg) | `/app/preferences`, list Settings page heading |
| <img src="../apps/web/public/stickers/agent-skill.svg" width="32" height="32" alt=""> | `agent-skill` | Agent skill | [`apps/web/public/stickers/agent-skill.svg`](../apps/web/public/stickers/agent-skill.svg) | `/developers` skill callout |
| <img src="../apps/web/public/stickers/developer-api.svg" width="32" height="32" alt=""> | `developer-api` | Developer API | [`apps/web/public/stickers/developer-api.svg`](../apps/web/public/stickers/developer-api.svg) | `/developers` heading |

### Sharing, Questions & Feedback (5)

| Preview | `StickerName` | `<title>` | File | Where used |
|---|---|---|---|---|
| <img src="../apps/web/public/stickers/share-invite.svg" width="32" height="32" alt=""> | `share-invite` | Share and invite | [`apps/web/public/stickers/share-invite.svg`](../apps/web/public/stickers/share-invite.svg) | `/invite/:token`, list Settings Sharing section |
| <img src="../apps/web/public/stickers/claim-handover.svg" width="32" height="32" alt=""> | `claim-handover` | Claim or hand over | [`apps/web/public/stickers/claim-handover.svg`](../apps/web/public/stickers/claim-handover.svg) | `/claim/:token`, list Settings danger/handover section |
| <img src="../apps/web/public/stickers/needs-you.svg" width="32" height="32" alt=""> | `needs-you` | Needs you | [`apps/web/public/stickers/needs-you.svg`](../apps/web/public/stickers/needs-you.svg) | `NeedsYou` banner/cards, `/routine-asks/:token` |
| <img src="../apps/web/public/stickers/email-delivery.svg" width="32" height="32" alt=""> | `email-delivery` | Email delivery | [`apps/web/public/stickers/email-delivery.svg`](../apps/web/public/stickers/email-delivery.svg) | `/login` verification code step, `/unsubscribe/:token`, token pages |
| <img src="../apps/web/public/stickers/feedback.svg" width="32" height="32" alt=""> | `feedback` | Feedback | [`apps/web/public/stickers/feedback.svg`](../apps/web/public/stickers/feedback.svg) | `/feedback`, `/feedback/:id`, `/report` |

### Account, Navigation & Illustration (5)

| Preview | `StickerName` | `<title>` | File | Where used |
|---|---|---|---|---|
| <img src="../apps/web/public/stickers/account.svg" width="32" height="32" alt=""> | `account` | Account | [`apps/web/public/stickers/account.svg`](../apps/web/public/stickers/account.svg) | `/app/account` heading, homepage |
| <img src="../apps/web/public/stickers/activity.svg" width="32" height="32" alt=""> | `activity` | Activity | [`apps/web/public/stickers/activity.svg`](../apps/web/public/stickers/activity.svg) | `/app/activity` heading, `/app`, `RoutineIcon` (`list_watch`) |
| <img src="../apps/web/public/stickers/run-history.svg" width="32" height="32" alt=""> | `run-history` | Run history | [`apps/web/public/stickers/run-history.svg`](../apps/web/public/stickers/run-history.svg) | `/app/routines/:id/runs` |
| <img src="../apps/web/public/stickers/traffic.svg" width="32" height="32" alt=""> | `traffic` | Traffic | [`apps/web/public/stickers/traffic.svg`](../apps/web/public/stickers/traffic.svg) | `/app/traffic` |
| <img src="../apps/web/public/stickers/camping-tent.svg" width="32" height="32" alt=""> | `camping-tent` | Camping tent | [`apps/web/public/stickers/camping-tent.svg`](../apps/web/public/stickers/camping-tent.svg) | Homepage `AgentNotebook` illustration |

---

## Routine Kind → Sticker Mapping

Defined in [`apps/web/app/lib/routine-icons.tsx`](../apps/web/app/lib/routine-icons.tsx). Three newer event-driven kinds reuse existing stickers (noted below); `chase_claims` is reserved in [`packages/api-types/src/index.ts`](../packages/api-types/src/index.ts) and never rendered.

| `RoutineKind` | Title (`ROUTINE_KINDS`) | Sticker (`StickerName`) | Homepage tile (`HOME_ORDER`)? | Notes |
|---|---|---|---|---|
| `exa_search` | Find options | `find-options` | Yes (#1) | |
| `target_price` | Watch prices | `watch-prices` | Yes (#2) | Shopping only |
| `countdown` | Count down | `countdown` | Yes (#3) | |
| `due_reminders` | Get reminders | `due-reminders` | Yes (#4) | |
| `restock` | Restock essentials | `restock` | Yes (#5) | Shopping & tasks |
| `agent_check` | Agent checks | `agent-checks` | Yes (#6) | |
| `new_items` | Get notifications | `new-item-notifications` | Yes (#7) | |
| `list_changes` | Send changes | `send-changes` | Yes (#8) | |
| `weekly_summary` | Weekly summary | `weekly-summary` | No | Account-wide on `/app/routines` |
| `field_watch` | Watch a field | `watch-field` | No | In `NewRoutine` chooser |
| `back_in_stock` | Back in stock | `restock` *(reused)* | No | Shopping only; shares `restock.svg` |
| `price_drop` | Price drops | `price-history` *(reused)* | No | Shopping only; shares `price-history.svg` |
| `list_watch` | Watch activity | `activity` *(reused)* | No | In `NewRoutine` chooser; shares `activity.svg` |

---

## Third-Party Brand Marks (`apps/web/public/brands/`)

> [!IMPORTANT]
> **Trademark notice:** Files in [`apps/web/public/brands/`](../apps/web/public/brands) are trademarks of their respective owners and are **not** covered by this repository's MIT licence. Render them unmodified (via `<BrandLogo>` or `<AgentMark>` / `<BrandArt>`) only to identify supported clients. See [`apps/web/public/brands/NOTICE.md`](../apps/web/public/brands/NOTICE.md) for provenance and vendor terms.

Configured in [`apps/web/app/lib/brands.ts`](../apps/web/app/lib/brands.ts) and rendered with [`BrandLogo.tsx`](../apps/web/app/components/BrandLogo.tsx). Order in `BRANDS` matches the homepage/`/connect` order:

| Preview (light) | Client (`id`) | Files in `apps/web/public/brands/` | `AGENT_MARKS` keys | Notes |
|---|---|---|---|---|
| <img src="../apps/web/public/brands/openai-blossom-on-light.svg" width="24" height="24" alt=""> | ChatGPT (`chatgpt`) | `openai-blossom-on-light.svg`, `openai-blossom-on-dark.svg` | `chatgpt` | Shared OpenAI Blossom (`nameBeside: true`) |
| <img src="../apps/web/public/brands/claude-spark.svg" width="24" height="24" alt=""> | Claude (`claude`) | `claude-on-light.svg`, `claude-on-dark.svg`, `claude-spark.svg` | `claude`, `claude code` | Lockup on marquee; spark in `AGENT_MARKS` |
| <img src="../apps/web/public/brands/grok-bot-on-light.svg" width="24" height="24" alt=""> | Grok Bot (`grok-bot`) | `grok-bot-on-light.svg`, `grok-bot-on-dark.svg` | `grok bot` | `nameBeside: true` |
| <img src="../apps/web/public/brands/muse-mark.svg" width="24" height="24" alt=""> | Muse (`muse`) | `muse-mark.svg` | `muse` | `nameBeside: true` |
| <img src="../apps/web/public/brands/openclaw-on-light.svg" height="20" alt=""> | OpenClaw (`openclaw`) | `openclaw-on-light.svg`, `openclaw-on-dark.svg` | `openclaw` | Horizontal lockup cropped via `bounds` |
| <img src="../apps/web/public/brands/grok-mark.svg" width="24" height="24" alt=""> | Grok (`grok`) | `grok-mark.svg`, `grok-symbol.svg` | `grok` | `grok-symbol.svg` is monochrome + tapered |
| <img src="../apps/web/public/brands/gemini-sparkle.svg" width="24" height="24" alt=""> | Gemini (`gemini`) | `gemini-sparkle.svg` | `gemini` | Excluded from homepage share shortcuts (per product decision) |
| <img src="../apps/web/public/brands/hermes-agent-on-light.webp" width="24" height="24" alt=""> | Hermes (`hermes`) | `hermes-agent-on-light.webp`, `hermes-agent-on-dark.webp`, `hermes-agent-icon.svg`, `hermes-symbol-on-light.webp`, `hermes-symbol-on-dark.webp` | `hermes`, `hermes agent` | SVG used in share image; cropped symbol in `AGENT_MARKS` |
| <img src="../apps/web/public/brands/hark-on-light.svg" width="24" height="24" alt=""> | Hark (`hark`) | `hark-on-light.svg`, `hark-on-dark.svg` | `hark` | Fixed black/white variants |
| <img src="../apps/web/public/brands/instinct-icon.svg" width="24" height="24" alt=""> | Instinct (`instinct`) | `instinct-icon.svg`, `instinct-symbol.svg` | `instinct` | `instinct-symbol.svg` is monochrome |
| <img src="../apps/web/public/brands/wabi-mark-on-light.svg" width="24" height="24" alt=""> | Wabi (`wabi`) | `wabi-on-light.svg`, `wabi-on-dark.svg`, `wabi-mark-on-light.svg`, `wabi-mark-on-dark.svg` | `wabi` | `kind: "app"`; lockup in marquee, 5-dot mark in `AGENT_MARKS` |
| <img src="../apps/web/public/brands/openai-blossom-on-light.svg" width="24" height="24" alt=""> | Codex (`codex`) | Shares `openai-blossom-on-light.svg`, `openai-blossom-on-dark.svg` | `codex` | Placed last in `BRANDS` |
| <img src="../apps/web/public/brands/msgblast.png" width="24" height="24" alt=""> | msgblast (`msgblast`) | `msgblast.png` | `msgblast` | `kind: "app"`; hidden from marquee until `MSGBLAST_WANTS_RELEASED = true` |

### Retired Brand Files Still on Disk

- [`cursor-on-light.svg`](../apps/web/public/brands/cursor-on-light.svg) & [`cursor-on-dark.svg`](../apps/web/public/brands/cursor-on-dark.svg) — Cursor branding is retired from the marquee and `AGENT_MARKS` (`brands.test.ts` asserts `agentMark("Cursor") === null`), though `"Cursor"` still receives chat prompts via `clientKind("Cursor")`. Keep these files untouched or remove alongside `NOTICE.md` updates if instructed.

---

## App Mark, Favicons & Layout Glyphs

- [`Logo.tsx`](../apps/web/app/components/Logo.tsx) exports `LogoMark`, `BrandName`, and `Wordmark`. The default handshake shows a person and an agent on a transparent background.
- At full size the 30px artwork and 35px Bricolage Grotesque wordmark align at their visible top and bottom edges. They scale together when the navigation needs more space. The icon button keeps its 44px tap target.
- [`root.tsx`](../apps/web/app/root.tsx) serves versioned SVG and 180px PNG favicons for the chosen handshake. The default also includes a multi-size ICO. Bump the icon version when replacing the artwork so tabs and link previews can fetch a fresh copy.
- **Static app icons & OG image:**
  - <img src="../assets/handshake.svg" width="24" height="24" alt=""> [Transparent handshake](../assets/handshake.svg) beside the ShareList name on every share card. Refresh [the fallback](../apps/web/public/og.png) from `/og/home.png` after changing the artwork.
  - The [picker](https://sharelist.app/icon) saves one of [four transparent handshakes](../apps/web/public/icons/) for this browser. Changing the theme changes the surface behind the icon. Older preferences keep their handshake. Public cards always show the person and agent together.
  - <img src="../assets/icon.svg" width="24" height="24" alt=""> [`assets/icon.svg`](../assets/icon.svg) — repo README icon
  - <img src="../apps/web/public/favicon.svg" width="24" height="24" alt=""> [`apps/web/public/favicon.svg`](../apps/web/public/favicon.svg), [`favicon.ico`](../apps/web/public/favicon.ico), [`apple-touch-icon.png`](../apps/web/public/apple-touch-icon.png), [`og.png`](../apps/web/public/og.png)
- **Layout Swatch Glyphs (`LookGlyph.tsx`):** [`apps/web/app/components/LookGlyph.tsx`](../apps/web/app/components/LookGlyph.tsx) draws structural `32×22` inline SVG thumbnails styled via the layout's `--tl-*` / `--td-*` CSS custom properties for all 11 templates:
  `sheet`, `today`, `agenda`, `calendar`, `planner`, `doc`, `board`, `sections`, `heat`, `tracker`, `gallery` (plus a 3-row `FALLBACK`).

---

## Checklist When Adding or Updating Icons

1. **Reuse before adding:** check the 47 stickers above and `design-standards.md` first.
2. **Adding a new sticker:**
   - Save `<name>.svg` in `apps/web/public/stickers/` with a concise `<title>`.
   - Add `"<name>"` to `StickerName` in [`apps/web/app/components/Sticker.tsx`](../apps/web/app/components/Sticker.tsx).
   - Add a row for `<name>` in this file (`docs/icons.md`), plus any `ROUTINE_KINDS` / `ICONS` mapping in [`routine-icons.tsx`](../apps/web/app/lib/routine-icons.tsx) if it represents a routine.
3. **Adding or retiring a brand mark:** update [`apps/web/app/lib/brands.ts`](../apps/web/app/lib/brands.ts), [`BrandLogo.tsx`](../apps/web/app/components/BrandLogo.tsx) (`inkBounds` if padded), [`apps/web/public/brands/NOTICE.md`](../apps/web/public/brands/NOTICE.md), and the table above.
4. **Verify:** run `pnpm check` from the repo root — [`icons-doc.test.ts`](../apps/web/app/lib/icons-doc.test.ts) enforces 1:1 parity between `public/stickers/`, `Sticker.tsx`, `public/brands/`, and `docs/icons.md`.
