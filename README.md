<img src="assets/icon.svg" width="64" height="64" alt="">

# ShareList

**One list for you, your friends and AI.**

Start a list of things to buy, tasks to finish or questions to answer. Invite a friend or
[connect an AI agent](https://sharelist.app/connect). Compare prices, check progress or read an answer
with sources. Everyone on the list can see what’s already done. Routines can watch prices, stock and
due dates while you’re away.

[Start a list](https://sharelist.app) or [choose a handshake for this browser](https://sharelist.app/icon).
Lists can be public or private. ShareList is free and uses no affiliate links.

## Connect an agent

Add `https://mcp.sharelist.app/mcp` as a remote [MCP](https://modelcontextprotocol.io) server. Sign in
with the email you use for ShareList and choose the lists your agent can work on. Existing connections
and previously shared links continue to work.

## What is in this repository

The clients. Each is open source under the MIT licence.

| Path | What |
|---|---|
| [`apps/web`](apps/web) | The website at sharelist.app: sign-in, lists in every format and theme, settings, sharing |
| [`packages/api-types`](packages/api-types) | TypeScript types for the public REST API, shared by every TypeScript client |
| [`skills/sharelist`](skills/sharelist) | The skill agents install so they know to use ShareList next time: `npx skills add https://sharelist.app/skill.zip -g`. Its reference files are generated from the server's guides (`pnpm skill:build` in `apps/web`) |
| [`docs`](docs) | Rules and references every client follows: [design standards](docs/design-standards.md) and the [icon quick reference](docs/icons.md) |

The API and the MCP server live in a separate, private repository. You do not need them to work on a client:
the web app ships an in-memory mock of the public API with seed data, and it talks to production
(`https://api.sharelist.app/v1`) only when you point it there.

## Run the web app

Needs Node 22.18 or newer and pnpm.

```sh
pnpm install
pnpm dev          # http://localhost:5173, against the mock API
```

Sign in with any email address and the code `123456`. More in [`apps/web/README.md`](apps/web/README.md).

From the root, `pnpm build`, `pnpm typecheck` and `pnpm check` run across the workspace.

## Add a client

1. Create `apps/<name>` with its own `package.json` (name it `@sharelist/<name>`) and README.
2. TypeScript clients import the API types with `"@sharelist/api-types": "workspace:*"`; others can generate their
   own from the API's `/openapi.json`.
3. Follow the [design standards](docs/design-standards.md) and give the client a contrast and accessibility
   check of its own.
4. Give it `typecheck` and `check` scripts so the root scripts and CI pick it up.

## Licence

MIT, see [LICENSE](LICENSE).
