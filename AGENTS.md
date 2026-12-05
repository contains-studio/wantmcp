# Coding Agent Guide (`contains-studio/wantmcp`)

Quick instructions for every coding agent working in this repository.

## Icons, Stickers & Brand Marks

Read **[`docs/icons.md`](docs/icons.md)** before adding or changing any icon, sticker, layout glyph, or partner logo:

- **Visual catalog (all 47 stickers + 29 brand assets + routine mappings):** [`docs/icons.md`](docs/icons.md)
- **Stickerbook SVGs (`47` icons):** [`apps/web/public/stickers/`](apps/web/public/stickers) — render via `<Sticker name="..." />` or `<StickerHeading sticker="..." />` from [`apps/web/app/components/Sticker.tsx`](apps/web/app/components/Sticker.tsx), or `<RoutineIcon kind="..." />` from [`apps/web/app/lib/routine-icons.tsx`](apps/web/app/lib/routine-icons.tsx).
- **Third-party brand marks (`29` assets):** [`apps/web/public/brands/`](apps/web/public/brands) — configured in [`apps/web/app/lib/brands.ts`](apps/web/app/lib/brands.ts), rendered with `<BrandLogo />` ([`BrandLogo.tsx`](apps/web/app/components/BrandLogo.tsx)) or `<AgentMark />` ([`AccessRow.tsx`](apps/web/app/components/AccessRow.tsx)). These marks are **not** MIT-licensed; render them unmodified and follow [`apps/web/public/brands/NOTICE.md`](apps/web/public/brands/NOTICE.md).
- **App mark & layout glyphs:** [`Logo.tsx`](apps/web/app/components/Logo.tsx) (`LogoMark`, `Wordmark`), [`LookGlyph.tsx`](apps/web/app/components/LookGlyph.tsx) (`LookGlyph`), and [`assets/icon.svg`](assets/icon.svg).
- **Strict rules:**
  - Do **not** install third-party icon packages (Lucide, Heroicons, etc.); reuse an existing sticker or draw a small single-purpose inline SVG.
  - Keep decorative icons `aria-hidden="true"` beside visible text per [`docs/design-standards.md`](docs/design-standards.md).
  - If you add or remove a sticker or brand file, update `StickerName` / `brands.ts` and [`docs/icons.md`](docs/icons.md) together (enforced by [`apps/web/app/lib/icons-doc.test.ts`](apps/web/app/lib/icons-doc.test.ts)).

## Design & UX Standards

- **Design system & copy rules:** [`docs/design-standards.md`](docs/design-standards.md)
- **Visual/mobile review workflow:** [`.claude/skills/experience-review/SKILL.md`](.claude/skills/experience-review/SKILL.md) (screenshots via `apps/web/scripts/shots.mjs`)

## Repository Layout

- [`apps/web`](apps/web) — React Router v8 web app (`wantmcp.com`) running on Cloudflare Workers, plus an in-process mock API (`API_BASE_URL=mock`).
- [`packages/api-types`](packages/api-types) — Shared TypeScript REST API types (`@wantmcp/api-types`).
- [`skills/list-want-mcp`](skills/list-want-mcp) — Agent skill bundle (reference docs synced from the live guide via `pnpm --filter @wantmcp/web skill:build`).
- [`docs`](docs) — Cross-client standards and quick references ([`design-standards.md`](docs/design-standards.md), [`icons.md`](docs/icons.md)).

## Verification Commands

Run from the repository root (`Node >= 22.18`, `pnpm`):

```sh
pnpm check   # typecheck + unit tests (incl. icons-doc parity) + WCAG contrast + API contract + skill/dev doc checks
pnpm build   # production build
```

For targeted browser/a11y checks in `apps/web`:

```sh
pnpm --filter @wantmcp/web test:e2e -- e2e/<spec>.spec.ts
```

Never commit credentials, private server internals, or machine-specific paths to this public repository.
