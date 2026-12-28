import { ConnectionLinks, InstallLink } from "~/components/ConnectionLinks";
import { ADDITIONAL, ADDITIONAL_IDS, CLIENT_IDS, CONNECTIONS, installLink, type AdditionalId, type ClientId, type Connection } from "~/lib/connections";
import { appGuide, appId, appSlug } from "~/lib/share-paths";
import { siteShareImage } from "~/lib/share-image";
import { StickerHeading } from "~/components/Sticker";
import { useEffect, useState } from "react";
import { AWAY_PROMPT, SCHEDULERS } from "~/lib/schedulers";
import { data, Form, Link, useActionData, useFetcher } from "react-router";
import { AGENT_PROMPT_WITH_KEY, fillPrompt, promptFacts } from "~/lib/agent-prompt";
import { agentsText } from "~/lib/agents-text";
import { AgentPromptBuilder } from "~/components/AgentPrompt";
import { api, apiOptional, formError } from "~/lib/api.server";
import { afterChange } from "~/lib/prg.server";
import { getUser } from "~/lib/auth.server";
import { assertSameOrigin, getSessionToken } from "~/lib/session.server";
import type { AgentInfo, ListSummary } from "~/lib/types";
import type { Route } from "./+types/connect";
import { CopyButton } from "~/components/CopyButton";
import { Time } from "~/components/Time";
import { apiBaseUrl, mcpUrl, siteOrigin } from "~/lib/config.server";
import { signinUrl, useRootData } from "~/lib/hooks";
import { SHOWN_ONCE, useKept } from "~/lib/shown-once";
import { agentMark, BRANDS, MSGBLAST_WANTS_RELEASED, msgblastNote, type Brand } from "~/lib/brands";
import { BrandArt, BrandLogo } from "~/components/BrandLogo";
import { AgentLine } from "~/components/AgentLine";
import { SKILL_CLAUDE_CODE_DIR, SKILL_INSTALL, SKILL_MEMORY_LINE, SKILL_NAME } from "~/lib/skill";
import { AgentsSwitch } from "./app";

export async function loader({ request }: Route.LoaderArgs) {
  // Signed in: offer the person's own lists in the agent prompt (so the page is private then).
  // Asked, not read off the cookie: with a session that has ended, "make a list first" would be wrong for most.
  const signedIn = Boolean(await getUser(request).catch(() => null));
  const [lists, agentKeys] = signedIn
    ? await Promise.all([
        api<ListSummary[]>(request, "/me/lists").catch(() => [] as ListSummary[]),
        apiOptional<AgentInfo[]>(request, "/me/agent-keys").then((r) => r ?? []).catch(() => [] as AgentInfo[]),
      ])
    : [[] as ListSummary[], [] as AgentInfo[]];
  // Most recently active first; ?list=<id> (from a list page or its settings) preselects that list.
  const mine = [...lists]
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .map((l) => ({ id: l.id, title: l.title, url: l.url, shared: l.my_role !== "owner", format: l.format ?? "shopping" }));
  const asked = new URL(request.url).searchParams.get("list");
  const selected = mine.find((l) => l.id === asked)?.id ?? mine[0]?.id ?? null;
  const base = apiBaseUrl();
  const forAgents = agentsText({ origin: siteOrigin(request), mcp: mcpUrl(), api: base === "mock" ? "https://api.sharelist.app/v1" : base });
  const asked_app = appId(new URL(request.url).searchParams.get("app"));
  const app = CLIENTS.some((c) => c.id === asked_app) ? asked_app : null;
  return data(
    { origin: siteOrigin(request), signedIn, lists: mine, agentKeys, selected, forAgents, app },
    { headers: { "Cache-Control": getSessionToken(request) ? "private, no-store" : "public, max-age=300, s-maxage=3600", Vary: "Cookie" } },
  );
}

/** `agent`: the name the key form posted, so the answer shows in that form and no other. `listId`: the list picked in it, kept after an error. */
type KeyAnswer = { ok?: boolean; intent: "create-key"; agent: string; listId?: string; key?: string; listUrl?: string; error?: string };

/** "Create a key for <app>": a write key for one list, made with the person's session; or remove an account agent key. */
export async function action({ request }: Route.ActionArgs) {
  assertSameOrigin(request);
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  if (intent === "remove-agent-key") {
    try {
      await api(request, `/me/agent-keys/${encodeURIComponent(String(form.get("agent_id") ?? ""))}`, { method: "DELETE" });
      return afterChange(request, { ok: true, intent });
    } catch (err) {
      return data({ intent, ...formError(err) }, 400);
    }
  }
  if (intent !== "create-key") return data({ intent, error: "Unknown action" }, 400);
  const listId = String(form.get("list_id") ?? "");
  const agent = String(form.get("agent_name") ?? "").slice(0, 60);
  try {
    const res = await api<{ key: string }>(request, `/lists/${encodeURIComponent(listId)}/keys`, {
      method: "POST",
      body: { agent_name: agent },
    });
    const list = await api<ListSummary>(request, `/lists/${encodeURIComponent(listId)}`);
    return data({ ok: true, intent, agent, key: res.key, listUrl: list.url } satisfies KeyAnswer, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return data({ intent, agent, listId, ...formError(err) } satisfies KeyAnswer, 400);
  }
}

export function headers({ loaderHeaders }: Route.HeadersArgs) {
  return loaderHeaders;
}

export function meta({ loaderData }: Route.MetaArgs) {
  const origin = loaderData?.origin ?? "https://sharelist.app";
  const description = "Find the MCP server URL, sign-in instructions and provider links for ChatGPT, Claude, Codex, Grok Build, Grok, Gemini CLI, Wabi and other AI apps.";
  return [
    { title: "Connect an agent · ShareList" },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: `${origin}/connect` },
    { property: "og:title", content: "Connect an agent to ShareList" },
    { property: "og:description", content: description },
    { property: "og:url", content: `${origin}/connect` },
    ...siteShareImage(origin),
  ];
}

const CHECKED = "24 Nov 2026";

/** One app: at most three steps and one thing to copy; caveats, other ways and sources behind "Details and troubleshooting". */
type Client = {
  id: ClientId | AdditionalId;
  steps: (ctx: Ctx) => React.ReactNode;
  more?: (ctx: Ctx) => React.ReactNode;
  /** The steps end with their own "Then" (an app where you act rather than say something): no "Then say" box. */
  ownThen?: boolean;
  /** Its key form is in `more`: that opens when the form comes back as a page with its answer. */
  keyInMore?: boolean;
  /** "So it remembers next time": our skill's install command (coding agents), its ZIP (Claude apps), or a line for the app's memory (chat apps). */
  remember?: "command" | "zip" | "memory";
};

/** The server URL with its own Copy, inside a step. */
function UrlCopy({ mcp }: { mcp: string }) {
  return (
    <span className="mt-2 flex items-stretch gap-2">
      <code className="input flex min-w-0 flex-1 items-center break-all py-2 font-mono text-[0.8rem]">{mcp}</code>
      <CopyButton text={mcp} label="Copy" ariaLabel="Copy server URL" className="btn btn-sm" />
    </span>
  );
}

/**
 * The answer the browser's own post of a key form brought back (before JavaScript has loaded, or without it), if there is
 * one. Read once, in Connect, and passed down in Ctx: the form that shows a key and the fold around it must not disagree.
 */
function usePostedKey(): KeyAnswer | undefined {
  const posted = useActionData() as KeyAnswer | undefined;
  const answer = posted?.intent === "create-key" ? posted : undefined;
  return useKept(answer?.key ? answer : undefined) ?? answer;
}

/** Where a key form is on the page. Only the chosen app's steps are shown, and each app has at most one. */
const KEY_FORM = "app-key";

/**
 * A key form's state, for one agent. The answer is the fetcher's, or without JavaScript the page's own; either way only
 * the one for this agent: React keeps the same form when the person switches between two apps with alike steps, and one
 * app's key must not show as the other's. `action` names the app and the form, so a page that comes back is on both.
 */
function useKeyForm(ctx: Ctx, agent: string, app: string) {
  const fetcher = useFetcher<KeyAnswer>();
  const mine = ctx.posted?.agent === agent ? ctx.posted : undefined;
  const answer = fetcher.data?.agent === agent ? fetcher.data : mine;
  const kept = ctx.lists.find((l) => l.id === mine?.listId)?.id;
  const [listId, setListId] = useState(kept ?? ctx.selected ?? ctx.lists[0]?.id ?? "");
  return {
    fetcher,
    listId,
    setListId,
    action: `/connect?${new URLSearchParams({ app: appSlug(app), ...(listId ? { list: listId } : {}) })}#${KEY_FORM}`,
    made: answer?.ok && answer.key ? { key: answer.key, listUrl: answer.listUrl ?? "" } : null,
    error: answer?.error,
  };
}

/**
 * The prompt for apps that need a write key. Signed in: "Create a key for <app>" makes one for the chosen list (the call
 * list settings uses) and fills it in, shown once, leaving only through Copy. Signed out: the placeholders, and a way to
 * sign in to fill them.
 */
function KeyPrompt({ ctx, agent, app }: { ctx: Ctx; agent: string; app: string }) {
  const { fetcher, listId, setListId, action, made, error } = useKeyForm(ctx, agent, app);
  if (made) {
    const text = fillPrompt(AGENT_PROMPT_WITH_KEY, { mcpUrl: ctx.mcp, listUrl: made.listUrl, key: made.key });
    return (
      <div className="grid gap-2" id={KEY_FORM} {...SHOWN_ONCE}>
        <pre className="codeblock text-[0.78rem]" tabIndex={0} role="region" aria-label={`Prompt for ${agent}, with your new key`}>
          {text}
        </pre>
        <div className="flex flex-wrap items-center gap-3">
          <CopyButton text={text} label="Copy prompt" className="btn btn-want btn-sm" />
          <span className="text-[0.85rem] text-ink-3">You’ll only see this key once. It works for this list alone. You can turn it off in the list’s settings.</span>
        </div>
      </div>
    );
  }
  if (!ctx.signedIn) {
    const text = fillPrompt(AGENT_PROMPT_WITH_KEY, { mcpUrl: ctx.mcp, listUrl: "https://sharelist.app/l/YOUR_LIST", key: "wk_YOUR_WRITE_KEY" });
    // Folded like the Claude Code and Codex prompts: the opening (list, server, key) and the whole text behind "Show all".
    return (
      <div className="grid gap-2">
        <p className="text-[0.92rem] text-ink-2">
          <Link to={`/login?next=${encodeURIComponent(`/connect?app=${appSlug(app)}`)}`} className="link tap-44 inline-block">
            Sign in to fill this in
          </Link>{" "}
          with your list and a key.
        </p>
        <div className="prompt-box grid gap-2">
          <span className="codeblock prompt-facts text-[0.78rem]" aria-hidden="true">
            {promptFacts(text)}
          </span>
          <details className="prompt-peek">
            <summary className="add-link text-[0.85rem]">Show all</summary>
            <pre className="codeblock text-[0.78rem]" tabIndex={0} role="region" aria-label={`Prompt for ${agent}`}>
              {text}
            </pre>
          </details>
        </div>
      </div>
    );
  }
  if (!ctx.lists.length) {
    return (
      <p className="text-ink-2">
        <Link to="/app/new" className="link tap-44 inline-block">
          Make a list
        </Link>{" "}
        first, then come back to give it to {agent}.
      </p>
    );
  }
  return (
    <fetcher.Form method="post" action={action} id={KEY_FORM} className="grid gap-2">
      <input type="hidden" name="intent" value="create-key" />
      <input type="hidden" name="agent_name" value={agent} />
      {ctx.lists.length > 1 ? (
        <label className="field max-w-md">
          <span className="label">List</span>
          <select name="list_id" value={listId} onChange={(e) => setListId(e.target.value)} className="select">
            {ctx.lists.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <input type="hidden" name="list_id" value={listId} />
      )}
      <button className="btn btn-want btn-sm w-fit" disabled={fetcher.state !== "idle"}>
        {fetcher.state !== "idle" ? "Creating…" : `Create a key for ${agent}`}
      </button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </fetcher.Form>
  );
}

/**
 * A disclosure's summary with an arrow that turns when open. The arrow is its own flex item after a gap (a trailing space
 * collapses in a flex row), and only the words are underlined: on the summary itself the underline carried into the
 * turned arrow and stood as a stroke over the last letter (WebKit).
 */
function SummaryArrow({ children }: { children: React.ReactNode }) {
  return (
    <summary className="textlink-btn gap-1.5 text-[0.9rem] no-underline">
      <span className="underline decoration-line-strong underline-offset-[3px]">{children}</span>
      <span aria-hidden="true" className="inline-block w-[0.6em] text-center transition group-open:rotate-90">
        ›
      </span>
    </summary>
  );
}

function Code({ children }: { children: string }) {
  return (
    <div className="grid gap-2">
      <pre className="codeblock">{children}</pre>
      <CopyButton text={children} className="btn btn-ghost btn-sm w-fit" />
    </div>
  );
}

function Steps({ children }: { children: React.ReactNode }) {
  return <ol className="grid list-decimal gap-1.5 pl-5 marker:text-ink-3">{children}</ol>;
}

/** A screenshot in a step: its own frame, lazy, with a short caption. */
function Shot({ src, width, height, alt, caption, narrow = false }: { src: string; width: number; height: number; alt: string; caption: string; narrow?: boolean }) {
  return (
    <figure className={`grid gap-1.5 ${narrow ? "max-w-[18rem]" : "max-w-[32rem]"}`}>
      <img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" className="block h-auto w-full rounded-xl border border-line" />
      <figcaption className="text-[0.85rem] text-ink-2">{caption}</figcaption>
    </figure>
  );
}

type Ctx = { mcp: string; origin: string; signedIn: boolean; lists: MyList[]; selected: string | null; posted?: KeyAnswer };
type MyList = { id: string; title: string; url: string; shared: boolean; format?: string };

/** Inline key generator for Wabi's Custom MCP API key field. */
function WabiKeyBox({ ctx }: { ctx: Ctx }) {
  const { fetcher, listId, setListId, action, made, error } = useKeyForm(ctx, "Wabi", "wabi");
  if (made) {
    return (
      <div className="mt-2 grid gap-2" id={KEY_FORM} {...SHOWN_ONCE}>
        <span className="flex items-stretch gap-2">
          <code className="input flex min-w-0 flex-1 items-center break-all py-2 font-mono text-[0.8rem]" aria-label="Wabi key">
            {made.key}
          </code>
          <CopyButton text={made.key} label="Copy key" ariaLabel="Copy Wabi key" className="btn btn-want btn-sm" />
        </span>
        <span className="text-[0.85rem] text-ink-3">You’ll only see this key once. It works for this list alone. You can turn it off in the list’s settings.</span>
      </div>
    );
  }
  if (!ctx.signedIn) {
    return (
      <p className="mt-2 text-[0.92rem] text-ink-2">
        <Link to={`/login?next=${encodeURIComponent("/connect?app=wabi")}`} className="link tap-44 inline-block">
          Sign in to create a Wabi key
        </Link>
        , or leave <strong>API key</strong> blank and Wabi will ask you to sign in on the next page.
      </p>
    );
  }
  if (!ctx.lists.length) {
    return (
      <p className="mt-2 text-[0.92rem] text-ink-2">
        <Link to="/app/new" className="link tap-44 inline-block">
          Make a list
        </Link>{" "}
        first, then come back to create a Wabi key.
      </p>
    );
  }
  return (
    <fetcher.Form method="post" action={action} id={KEY_FORM} className="mt-2 grid gap-2">
      <input type="hidden" name="intent" value="create-key" />
      <input type="hidden" name="agent_name" value="Wabi" />
      {ctx.lists.length > 1 ? (
        <label className="field max-w-md">
          <span className="label">List</span>
          <select name="list_id" value={listId} onChange={(e) => setListId(e.target.value)} className="select">
            {ctx.lists.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <input type="hidden" name="list_id" value={listId} />
      )}
      <button className="btn btn-want btn-sm w-fit" disabled={fetcher.state !== "idle"}>
        {fetcher.state !== "idle" ? "Creating…" : "Create a Wabi key"}
      </button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </fetcher.Form>
  );
}

const CLIENT_STEPS = {
  "wabi": {
    ownThen: true,
    steps: (c) => (
      <Steps>
        <li>
          In <strong>Wabi</strong>, go to <strong>Profile › Connectors › Custom MCP</strong> and tap <strong>Connect</strong>.
        </li>
        <li>
          Copy this address into <strong>Server URL</strong>.
          <UrlCopy mcp={c.mcp} />
        </li>
        <li>
          Leave <strong>API key (optional)</strong> blank to sign in, or paste a <strong>Wabi key</strong> for just one list. Tap <strong>Continue</strong>.
          <WabiKeyBox ctx={c} />
        </li>
      </Steps>
    ),
    more: () => (
      <p>
        A Wabi key (<code>wk_…</code>) lets Wabi use just one list. To pick more than one, leave <strong>API key (optional)</strong> blank and sign in.
        You can turn a key off in <strong>List Settings › Agents</strong> or{" "}
        <Link to="/connect/key?app=Wabi" className="link tap-44 inline-block">
          make a key for Wabi
        </Link>{" "}
        directly.
      </p>
    ),
  },
  "grok-bot": {
    remember: "memory",
    steps: (c) => (
      <>
        <p>On your computer, open Connect apps in Grok Bot. Choose Add a custom connector, then Remote HTTPS. You can also try the prompt below in a private chat. It includes a key that lets Grok Bot edit your list.</p>
        <KeyPrompt ctx={c} agent="Grok Bot" app="grok-bot" />
      </>
    ),
    more: (c) => (
      <>
        <p>To add a connector by hand on desktop, open Connect apps.</p>
        <Steps>
          <li>
            Choose <strong>Add a custom connector</strong>, then <strong>Remote HTTPS</strong>.
          </li>
          <li>
            Enter ShareList as the name and <code>{c.mcp}</code> as the server URL.
          </li>
          <li>
            For the HTTP header, enter <code>Authorization: Bearer wk_…</code> with your own list key. Leave the OAuth fields blank and choose <strong>Add plugin</strong>.
          </li>
        </Steps>
        <p>We haven’t tested this prompt in Grok Bot. A team admin can restrict new servers.</p>
      </>
    ),
  },
  "muse": {
    ownThen: true,
    keyInMore: true,
    steps: () => <p>{CONNECTIONS.muse.setup}</p>,
    more: (c) => (
      <>
        <p>Only try this if you know the app can keep a key private. The prompt includes a key that lets the app edit your list. Keep it out of shared chats and messages to friends.</p>
        <KeyPrompt ctx={c} agent="Muse" app="muse" />
      </>
    ),
  },
  "chatgpt": {
    remember: "memory",
    steps: (c) => (
      <>
        <p className="text-ink-2">OpenAI lists full MCP support on the web for Business, Enterprise and Edu. Your workspace decides which tools can edit lists.</p>
        <Steps>
          <li>
            On chatgpt.com, go to <strong>Plugins</strong> › <strong>+</strong> › <strong>Add custom MCP server</strong>.
          </li>
          <li>
            Name it ShareList and add a short description. Paste the server URL into <strong>Connection</strong>. Choose <strong>OAuth</strong>. Read the notice, check{" "}
            <strong>I understand and want to continue</strong> and press <strong>Create as a plugin</strong>.
            <UrlCopy mcp={c.mcp} />
          </li>
          <li>
            Install it, sign in and select your lists. In a chat, type <kbd>@</kbd> and pick ShareList.
          </li>
        </Steps>
      </>
    ),
    more: () => (
      <p>
        If you can’t add a plugin, ask your workspace admin for help. If ChatGPT can read your list but can’t edit it, paste the answer into ShareList yourself.
      </p>
    ),
  },
  "claude": {
    remember: "zip",
    steps: (c) => (
      <Steps>
        <li>
          In Claude, open <strong>Customize › Connectors</strong>, choose <strong>+ Add</strong> and select <strong>Add custom connector</strong>.
        </li>
        <li>
          Enter the server URL and press <strong>Continue</strong>.
          <UrlCopy mcp={c.mcp} />
        </li>
        <li>
          Check the name and <strong>OAuth</strong> sign-in method, press <strong>Add</strong> and sign in. Select the lists Claude can work on.
        </li>
      </Steps>
    ),
    more: () => (
      <p>At work, an owner may need to add ShareList in Organization settings first. Everyone then connects with their own account.</p>
    ),
  },
  "claude-code": {
    remember: "command",
    steps: (c) => (
      <>
        <p>Type <code>/mcp</code> to see if Claude already has ShareList. If it’s missing, paste this into Claude Code and sign in when asked.</p>
        <AgentPromptBuilder mcpUrl={c.mcp} lists={c.lists} selected={c.selected} signedIn={c.signedIn} />
      </>
    ),
    more: (c) => (
      <>
        <p>Or add it yourself, then run <code>/mcp</code> in a session to sign in:</p>
        <Code>{`claude mcp add --transport http --scope user sharelist ${c.mcp}`}</Code>
        <p>With a key from list settings instead (no sign-in):</p>
        <Code>{`claude mcp add --transport http sharelist ${c.mcp} \\\n  --header "Authorization: Bearer wk_your_key"`}</Code>
        <p>
          Our skill without npx, saved to <code>{SKILL_CLAUDE_CODE_DIR}/</code>:
        </p>
        <Code>{`mkdir -p ~/.claude/skills && curl -fsSL ${c.origin}/skills/${SKILL_NAME}.zip -o /tmp/${SKILL_NAME}.zip \\\n  && unzip -o /tmp/${SKILL_NAME}.zip -d ~/.claude/skills`}</Code>
      </>
    ),
  },
  "codex": {
    remember: "command",
    steps: (c) => (
      <>
        <p>Paste this into Codex and follow the sign-in prompts. Select the list you want it to work on.</p>
        <AgentPromptBuilder mcpUrl={c.mcp} lists={c.lists} selected={c.selected} signedIn={c.signedIn} />
      </>
    ),
    more: (c) => (
      <>
        <p>In the desktop app, open <strong>Settings › MCP servers › Add server</strong>. Choose <strong>Streamable HTTP</strong> and enter the URL. Save and restart, then select <strong>Authenticate</strong>.</p>
        <p>Or sign in from the command line.</p>
        <Code>{`codex mcp add sharelist --url ${c.mcp}\ncodex mcp login sharelist`}</Code>
        <p>
          With a key, in <code>~/.codex/config.toml</code>:
        </p>
        <Code>{`[mcp_servers.sharelist]\nurl = "${c.mcp}"\nbearer_token_env_var = "SHARELIST_TOKEN"`}</Code>
        <p>
          Editor extension: gear › <strong>MCP servers</strong> › <strong>Add server</strong> › <strong>Streamable HTTP</strong>. Enter the URL, save,{" "}
          <strong>Restart extension</strong>, then <strong>Authenticate</strong>.
        </p>
      </>
    ),
  },
  "grok": {
    remember: "memory",
    steps: (c) => (
      <Steps>
        <li>
          Go to <strong>grok.com/connectors › New Connector › Custom</strong>.
        </li>
        <li>
          Paste the server URL.
          <UrlCopy mcp={c.mcp} />
        </li>
        <li>If offered, sign in and pick your lists. Otherwise, add the result to your list by hand.</li>
      </Steps>
    ),
    more: (c) => (
      <>
        <p>These steps are for Grok on the web. For the desktop app with Connect apps, use the <Link to="/connect?app=grok-bot#steps" className="link">Grok Bot steps</Link>.</p>
      </>
    ),
  },
  "openclaw": {
    remember: "command",
    steps: (c) => (
      <>
        <p>{CONNECTIONS.openclaw.setup}</p>
        <p>Or run these commands, then sign in when OpenClaw opens the browser.</p>
        <Code>{`openclaw mcp add sharelist --url ${c.mcp} --transport streamable-http --auth oauth\nopenclaw mcp login sharelist\nopenclaw mcp doctor sharelist --probe`}</Code>
      </>
    ),
    more: (c) => (
      <>
        <p>Or with a key, in your OpenClaw config:</p>
        <Code>{`{ "mcp": { "servers": { "sharelist": {\n  "url": "${c.mcp}",\n  "transport": "streamable-http",\n  "headers": { "Authorization": "Bearer \${SHARELIST_TOKEN}" }\n} } } }`}</Code>
        <p>
          Set <code>transport</code> explicitly: OpenClaw defaults to SSE. With OAuth on, it ignores static headers.
        </p>
      </>
    ),
  },
  "cursor": {
    remember: "command",
    steps: (c) => (
      <Steps>
        <li>
          <InstallLink link={installLink("cursor", c.mcp)} />
        </li>
        <li>Sign in when Grok Build asks.</li>
      </Steps>
    ),
    more: (c) => (
      <>
        <p>
          Or add it to <code>~/.cursor/mcp.json</code> (all projects) or <code>.cursor/mcp.json</code> (one project). Leave out <code>headers</code> to sign in
          with OAuth:
        </p>
        <Code>{`{\n  "mcpServers": {\n    "sharelist": {\n      "url": "${c.mcp}",\n      "headers": { "Authorization": "Bearer \${env:SHARELIST_TOKEN}" }\n    }\n  }\n}`}</Code>
      </>
    ),
  },
  "gemini": {
    remember: "command",
    steps: (c) => (
      <Steps>
        <li>
          Add this to <code>~/.gemini/settings.json</code>:
          <Code>{`{\n  "mcpServers": {\n    "sharelist": { "httpUrl": "${c.mcp}" }\n  }\n}`}</Code>
        </li>
        <li>
          In Gemini CLI, run <code>/mcp auth sharelist</code> and sign in in the browser.
        </li>
      </Steps>
    ),
    more: () => <p>These steps are for Gemini CLI. We couldn’t confirm how to add ShareList in the Gemini chat app.</p>,
  },
  "hermes": {
    // "Not yet checked": these steps are from Hermes Agent's docs and nobody here has run them.
    remember: "command",
    steps: (c) => (
      <>
        <p>
          Add this to <code>~/.hermes/config.yaml</code>, start <code>hermes chat</code>, and sign in when Hermes shows the link:
        </p>
        <Code>{`mcp_servers:\n  sharelist:\n    url: "${c.mcp}"\n    auth: oauth`}</Code>
      </>
    ),
    more: (c) => (
      <>
        <p>Or with a key from your list's settings, kept in <code>~/.hermes/.env</code> as SHARELIST_TOKEN:</p>
        <Code>{`mcp_servers:\n  sharelist:\n    url: "${c.mcp}"\n    headers:\n      Authorization: "Bearer \${SHARELIST_TOKEN}"`}</Code>
        <p>These steps are from Hermes Agent's own docs. We haven't tested this in Hermes yet.</p>
      </>
    ),
  },
  "hark": {
    ownThen: true,
    keyInMore: true,
    steps: () => <p>{CONNECTIONS.hark.setup}</p>,
    more: (c) => (
      <>
        <p>Only try this if you know the app can keep a key private. The prompt includes a key that lets the app edit your list. Keep it out of shared chats and messages to friends.</p>
        <KeyPrompt ctx={c} agent="Hark" app="hark" />
      </>
    ),
  },
  "instinct": {
    ownThen: true,
    keyInMore: true,
    steps: () => <p>{CONNECTIONS.instinct.setup}</p>,
    more: (c) => (
      <>
        <p>Only try this if you know the app can keep a key private. The prompt includes a key that lets the app edit your list. Keep it out of shared chats and messages to friends.</p>
        <KeyPrompt ctx={c} agent="Instinct" app="instinct" />
      </>
    ),
  },
  "msgblast": {
    // From msgblast's docs/wants.md and its app code (27 Nov 2026); nobody here has run them in a released build yet.
    ownThen: true,
    steps: () => (
      <>
        {/* First, not fine print after the steps: nobody should hunt for a menu the download does not have yet. Gone
            the day MSGBLAST_WANTS_RELEASED is true. */}
        {msgblastNote(MSGBLAST_WANTS_RELEASED) && <p className="text-[0.95rem] text-ink-2">{msgblastNote(MSGBLAST_WANTS_RELEASED)}</p>}
        {/* SPEC 24.2: sign-in first (the short way, on a Mac); a key from /connect/key where sign-in isn't there yet. */}
        <h3 className="text-[1rem] font-semibold">On a Mac: sign in</h3>
        <Steps>
          <li>
            Open <strong>View › Show Wants</strong> (⌘3).
          </li>
          <li>
            Choose <strong>Sign In…</strong> and pick your lists in the browser.
          </li>
        </Steps>
        <Shot src="/shots/msgblast-signin-mac.svg" width={760} height={320} alt="Illustration of ShareList sign-in options in msgblast on Mac. Choose Sign In… or Use a Write Key." caption="Sign in to pick your lists, or use one list's key." />
        <p className="text-[0.9rem] text-ink-2">
          Or connect just one list: <Link to="/connect/key?app=msgblast" className="link tap-44 inline-block">make a key for msgblast</Link>, then click <strong>Use a Write Key</strong>, paste it and click{" "}
          <strong>Add</strong>.
        </p>
        <h3 className="text-[1rem] font-semibold">On an iPhone: a key</h3>
        <Steps>
          <li>
            Open <strong>Wants</strong> from the inbox (on an iPhone that isn't paired: <strong>Open Wants</strong>).
          </li>
          <li>
            <Link to="/connect/key?app=msgblast" className="link tap-44 inline-block">
              Make a key for msgblast
            </Link>
            : pick the list, choose <strong>Create key</strong>, then <strong>Copy key</strong>.
          </li>
          <li>
            In msgblast paste it into <strong>List write key</strong> and tap <strong>Connect list</strong>.
          </li>
        </Steps>
        <Shot src="/shots/msgblast-open-wants-iphone.webp" width={600} height={498} narrow alt="msgblast on iPhone, with Open Wants above Pair Your Mac." caption="Wants, on the iPhone's first screen." />
        <h3 className="text-[1rem] font-semibold">Then</h3>
        <Steps>
          <li>Add a want in the field under your lists.</li>
          <li>
            Open it and choose <strong>Find Offers</strong> (shopping) or <strong>Ask Agents</strong> (a task or a question). Replies show under the item.
          </li>
          <li>
            Answer what's under <strong>Waiting on you</strong>. If you like, turn on <strong>Forward Activity</strong> so new comments reach the agents you asked.
          </li>
        </Steps>
        <Shot src="/shots/msgblast-wants-mac.webp" width={1024} height={738} alt="The msgblast Wants window on Mac: a headphones want with two offers, from Claude and from Codex, and a comment. Demo data." caption="A want with its offers in msgblast (demo data)." />
      </>
    ),
  },
  "other": {
    remember: "command",
    steps: (c) => (
      <Steps>
        <li>
          In any app that takes remote MCP servers (Streamable HTTP), add the server URL.
          <UrlCopy mcp={c.mcp} />
        </li>
        <li>Sign in when the app asks.</li>
      </Steps>
    ),
    more: (c) => (
      <>
        <p>
          To use a key instead, send <code>Authorization: Bearer wk_…</code> with a key from your list settings. Reading public lists needs no sign-in.
        </p>
        <p>
          If the app never asks you to sign in, use <code>{signinUrl(c.mcp)}</code> instead. Apps with only local servers need a stdio-to-HTTP proxy.
        </p>
      </>
    ),
  },
} satisfies Record<ClientId, Omit<Client, "id">>;
const PICKER: (Client & Connection)[] = CLIENT_IDS.map((id) => ({ id, ...CONNECTIONS[id], ...CLIENT_STEPS[id] }));
const DOCUMENTED: (Client & Connection)[] = ADDITIONAL_IDS.map((id) => {
  const app = ADDITIONAL[id];
  return {
    id, ...app, ownThen: true,
    steps: ({ mcp }) => (
      <>
        <p>{app.setup}</p>
        {!app.manual && (
          <>
            <UrlCopy mcp={mcp} />
            <InstallLink link={installLink(id, mcp)} />
            <p>If you can sign in, pick just the list you need. If the app can’t save an answer, paste it into ShareList yourself.</p>
          </>
        )}
      </>
    ),
  };
});
const CLIENTS = [...PICKER, ...DOCUMENTED];

/**
 * After the steps, quietly: install our skill (skills/sharelist), so the agent knows in a new session to use ShareList
 * when the person talks about what they want. Coding agents take the installer's command; the Claude apps take the
 * ZIP; chat apps with no skills get a line for their memory instead.
 */
function RemembersNextTime({ kind, app }: { kind: "command" | "zip" | "memory"; app: string }) {
  const lead = <span className="font-semibold text-ink">So it remembers next time:</span>;
  return (
    <div className="grid gap-1.5 text-[0.92rem] text-ink-2">
      {kind === "command" && (
        <>
          <p>{lead} install our skill, so {app} knows to use your lists in a new session.</p>
          <span className="flex items-stretch gap-2">
            <code className="input flex min-w-0 flex-1 items-center break-words py-2 font-mono text-[0.8rem]">{SKILL_INSTALL}</code>
            <CopyButton text={SKILL_INSTALL} label="Copy" ariaLabel="Copy the skill install command" className="btn btn-ghost btn-sm" />
          </span>
        </>
      )}
      {kind === "zip" && (
        <p>
          {lead}{" "}
          <a href={`/skills/${SKILL_NAME}.zip`} download className="link tap-44 inline-block">
            download our skill
          </a>
          , then in Claude open <strong>Customize › Skills › + › Upload a skill</strong>. Skills need code execution on (Settings › Capabilities).
        </p>
      )}
      {kind === "memory" && (
        <>
          <p>{lead} add this line to {app}'s memory or custom instructions.</p>
          <p className="flex flex-wrap items-center gap-2">
            <span className="text-ink">“{SKILL_MEMORY_LINE}”</span>
            <CopyButton text={SKILL_MEMORY_LINE} label="Copy" ariaLabel="Copy the line for memory" className="btn btn-ghost btn-xs" />
          </p>
        </>
      )}
    </div>
  );
}

/** `note`: what "partly" leaves out (docs/marketing-plan.md: sign-in and posting end to end are untested for these). */
const STATUS: Record<Connection["status"], { label: string; cls: string; note?: string } | null> = {
  confirmed: { label: `Checked ${CHECKED}`, cls: "chip chip-live" },
  partial: { label: `Partly checked ${CHECKED}`, cls: "chip chip-warn", note: "Sign-in and posting not tested yet." },
  unchecked: { label: "Not yet checked", cls: "chip", note: "We haven't tried these steps in this app yet." },
  generic: null,
};

/** Each client's mark. Claude Code uses the Claude symbol with its name beside it, as Codex uses OpenAI's. */
const CLAUDE_CODE: Brand = { id: "claude-code", name: "Claude Code", logo: { light: "/brands/claude-spark.svg", width: 2000, height: 2000, nameBeside: true } };
function brandFor(c: Client & Connection): Brand {
  if (c.id === "claude-code") return CLAUDE_CODE;
  return BRANDS.find((x) => x.id === c.id && x.logo) ?? { id: c.id, name: c.name };
}

const ASKS: Array<[string, string]> = [
  ["Shopping", "In ShareList, find two cheaper options for each item on my shopping list."],
  ["Tasks", "Do the next open task in ShareList."],
  ["Research", "Answer my open questions in ShareList and include sources."],
];

export default function Connect({ loaderData, actionData }: Route.ComponentProps) {
  const { mcpUrl, user } = useRootData();
  const showSignedIn = loaderData.signedIn && Boolean(user);
  // A key form shows its own error (useKeyForm).
  const removeError = actionData && "error" in actionData && actionData.intent !== "create-key" ? actionData.error : undefined;
  const app = useChosenApp(loaderData.app);
  const posted = usePostedKey();
  return (
    <div className="wrap grid gap-12 pt-10 sm:pt-14">
      <header className="book-panel book-mint setup-cover">
        <div className="grid content-start gap-4">
          <StickerHeading sticker="connect-agent" className="display text-[2.25rem] sm:text-[2.75rem]">Connect an agent</StickerHeading>
          {showSignedIn && <AgentsSwitch current="connect" />}
          <p className="max-w-[65ch] text-[1.0625rem] text-ink-2">Find your app’s setup steps and choose the lists it can work on.</p>
          <Link to="/share" className="link flex min-h-11 w-fit items-center">Using different AI apps with a friend?</Link>
        </div>
        <div className="grid min-w-0 content-start gap-4">
          {/* The home page's words for an agent, with its copy button. */}
          <AgentLine lead="Tell your agent" className="grid max-w-full justify-items-start gap-1.5" />
          <div className="grid max-w-xl gap-1.5">
            <span id="url-l" className="label">
              Or add the MCP directly
            </span>
            <div className="flex flex-wrap items-stretch gap-2">
              <code aria-labelledby="url-l" className="input flex min-w-0 flex-[1_1_16rem] items-center break-all sm:basis-[19rem] font-mono text-[0.8rem] sm:text-[0.95rem]">
                {mcpUrl}
              </code>
              <CopyButton text={mcpUrl} label="Copy" ariaLabel="Copy server URL" className="btn grow sm:grow-0" />
            </div>
          </div>
        </div>
      </header>

      {showSignedIn && loaderData.agentKeys.length > 0 && <ConnectedAgentKeys keys={loaderData.agentKeys} error={removeError} />}

      <AppPicker
        app={app}
        ctx={{ mcp: mcpUrl, origin: loaderData.origin, signedIn: loaderData.signedIn, lists: loaderData.lists, selected: loaderData.selected, posted }}
        listParam={loaderData.selected}
      />

      <AwaySection />


      {/* The same text agents read at /llms.txt and /agents.txt: folded for people, still in the page for agents reading it. */}
      <section id="for-agents" aria-label="For agents" className="grid scroll-mt-24 gap-3 border-t border-line pt-6">
        <details className="group">
          <SummaryArrow>For agents: the full instructions</SummaryArrow>
          <pre className="mt-3 max-w-3xl font-sans text-[0.88rem] leading-relaxed whitespace-pre-wrap text-ink-2">{loaderData.forAgents}</pre>
        </details>
        <p className="text-[0.9rem] text-ink-3">
          Also at{" "}
          <a href="/llms.txt" className="link tap-44 inline-block">
            /llms.txt
          </a>
          .
        </p>
      </section>

      {/* SPEC 24.3: one line for people building an app, not people connecting one. */}
      <p className="-mt-6 text-[0.95rem] text-ink-2">
        Building an app?{" "}
        <Link to="/developers" className="link tap-44 inline-block">
          Build with ShareList
        </Link>
        : three ways in, the endpoints and code.
      </p>
    </div>
  );
}

function ConnectedAgentKeys({ keys, error }: { keys: AgentInfo[]; error?: string }) {
  return (
    <section aria-labelledby="connected-agents-h" className="card grid max-w-3xl gap-4 p-5 sm:p-6">
      <div>
        <h2 id="connected-agents-h" className="text-xl font-semibold">
          Connected agents
        </h2>
        <p className="hint mt-1">They can work on every list you own. Remove one to cut it off at once.</p>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <ul className="grid gap-2">
        {keys.map((k) => (
          <li key={k.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-line p-3">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{k.name}</p>
              <p className="text-[0.8rem] text-ink-3">
                Added <Time ts={k.created_at} />
                {k.last_used_at && (
                  <>
                    {" "}
                    · last used <Time ts={k.last_used_at} />
                  </>
                )}
              </p>
            </div>
            <Form method="post" onSubmit={(e) => !confirm(`Remove ${k.name}? It loses access to your account and every list right away.`) && e.preventDefault()}>
              <input type="hidden" name="intent" value="remove-agent-key" />
              <input type="hidden" name="agent_id" value={k.id} />
              <button className="btn btn-danger btn-xs">
                Remove<span className="sr-only"> {k.name}</span>
              </button>
            </Form>
          </li>
        ))}
      </ul>
    </section>
  );
}

function AwaySection() {
  const { user } = useRootData();
  const agentKeysHref = user ? "/app/account#agent-keys" : `/login?next=${encodeURIComponent("/app/account#agent-keys")}`;
  return (
    <section aria-labelledby="away-h" className="grid gap-4 lg:grid-cols-[18rem_1fr] lg:gap-10">
      <div className="grid content-start gap-2">
        <h2 id="away-h" className="serif text-[1.75rem] leading-tight">
          Keep it working when you're away
        </h2>
        <p className="text-ink-2">Schedule a run in your agent with this instruction.</p>
      </div>
      <div className="grid min-w-0 max-w-3xl gap-4">
        <div className="copy-row">
          <pre className="codeblock min-w-0" tabIndex={0} role="region" aria-label="Instruction for a scheduled run">
            {AWAY_PROMPT}
          </pre>
          <CopyButton text={AWAY_PROMPT} label="Copy" ariaLabel="Copy the instruction for a scheduled run" className="btn btn-sm" />
        </div>
        <ul className="grid border-t border-line">
          {SCHEDULERS.map(([name, feature, href]) => (
            <li key={name} className="flex flex-wrap items-center justify-between gap-x-4 border-b border-line text-[0.92rem]">
              <span className="font-medium">{name}</span>
              <a href={href} className="link inline-flex min-h-11 items-center text-ink-2" rel="noopener noreferrer">
                {feature}
              </a>
            </li>
          ))}
        </ul>
        <p className="hint">Codex and Gemini CLI also run without you (codex exec, gemini -p); schedule them with cron.</p>
        <p className="text-[0.92rem] text-ink-2">
          Or run routines automatically without an external scheduler by adding a Claude, ChatGPT, Gemini, or OpenAI-compatible API key in{" "}
          <Link to={agentKeysHref} className="link tap-44 inline-block">
            Account › API-key routine agents
          </Link>
          .
        </p>
      </div>
    </section>
  );
}

/** Cloudflare Web Analytics may count views of this page (root.tsx, AnalyticsBeacon). */
export const handle = { analytics: true };

const LAST_APP = "wm_last_app";

/** The app to show: ?app= (works without JavaScript), else #app (links from a list), else the last one used here, else Claude. */
function useChosenApp(fromQuery: string | null): string {
  const [app, setApp] = useState(fromQuery ?? "claude");
  useEffect(() => {
    if (fromQuery) {
      setApp(fromQuery);
      return;
    }
    const hash = window.location.hash.slice(1);
    let last: string | null = null;
    try {
      last = localStorage.getItem(LAST_APP);
    } catch {
      // no storage: fine
    }
    const pick = [hash, last].find((x) => x && CLIENTS.some((c) => c.id === x));
    if (pick) setApp(pick);
  }, [fromQuery]);
  useEffect(() => {
    try {
      localStorage.setItem(LAST_APP, app);
    } catch {
      // ignore
    }
  }, [app]);
  return fromQuery ?? app;
}

/** The logo row picks an app; only that app's steps are on the page. */
function AppPicker({ app, ctx, listParam }: { app: string; ctx: Ctx; listParam: string | null }) {
  const c = CLIENTS.find((x) => x.id === app) ?? CLIENTS.find((x) => x.id === "claude")!;
  const status = STATUS[c.status];
  const checked = c.checked ?? CHECKED;
  const statusLabel = c.status === "confirmed" ? `Checked ${checked}` : c.status === "partial" ? `Partly checked ${checked}` : status?.label;
  const mark = agentMark(c.name);
  // What to say next, in the chosen list's own terms (shopping until there is a list).
  const chosenFormat = ctx.lists.find((l) => l.id === ctx.selected)?.format ?? "shopping";
  const thenSay = (ASKS.find(([k]) => k.toLowerCase() === (chosenFormat === "tasks" ? "tasks" : chosenFormat === "research" ? "research" : "shopping")) ?? ASKS[0])[1];
  const href = (id: string) => `/connect?${new URLSearchParams({ app: appSlug(id), ...(listParam ? { list: listParam } : {}) })}#steps`;
  return (
    <>
      <nav aria-label="Pick your app" className="border-y border-line py-3">
        <ul className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {PICKER.map((x) => (
            <li key={x.id}>
              <Link
                to={href(x.id)}
                replace
                preventScrollReset
                aria-current={x.id === c.id ? "page" : undefined}
                className={`brand-tile ${x.id === c.id ? "is-on" : ""}`}
                aria-label={x.name}
                title={x.name}
              >
                {x.id === "other" ? <span className="text-[0.95rem] font-semibold">{x.name}</span> : <BrandLogo brand={brandFor(x)} />}
              </Link>
            </li>
          ))}
        </ul>
        <details className="mt-1" open={DOCUMENTED.some((x) => x.id === c.id)}>
          <summary className="w-fit cursor-pointer py-3 text-sm font-semibold">More setup guides ({DOCUMENTED.length})</summary>
          <ul className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
            {DOCUMENTED.map((x) => (
              <li key={x.id}>
                <Link to={href(x.id)} replace preventScrollReset aria-current={x.id === c.id ? "page" : undefined}
                  className="link flex min-h-11 w-fit items-center text-sm aria-[current=page]:font-bold">
                  {x.name}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      </nav>

      <section id="steps" aria-labelledby="steps-h" className="grid scroll-mt-24 gap-4 lg:grid-cols-[18rem_1fr] lg:gap-10">
        <div className="grid content-start justify-items-start gap-2">
          <h2 id="steps-h" className="serif flex items-center gap-2.5 text-[1.6rem] leading-tight">
            {mark && (
              <span className="inline-flex items-center text-[1.5rem]" aria-hidden="true">
                <BrandArt art={mark} />
              </span>
            )}
            {c.name}
          </h2>
          {c.manual && <span className="chip text-[0.75rem]">Manual entry</span>}
          {status && !c.manual && <span className={`${status.cls} text-[0.75rem]`}>{statusLabel}</span>}
          {status?.note && !c.manual && <p className="text-[0.82rem] text-ink-3">{status.note}</p>}
          {c.id !== "msgblast" && (
            <Link to={c.id === "other" ? "/share" : appGuide(c.id)} className="link tap-44 text-sm">
              {c.id === "other" ? "Share across apps" : "Share with a friend’s agent"}
            </Link>
          )}
        </div>
        <div className="grid min-w-0 max-w-3xl gap-4 text-[0.97rem] [&_code:not(.input)]:rounded-[3px] [&_code:not(.input)]:bg-sunk [&_code:not(.input)]:px-1 [&_code:not(.input)]:text-[0.85em]">
          <ConnectionLinks connection={c} />
          {c.steps(ctx)}
          {!c.ownThen && !c.manual && (
            // The text, and its Copy to the right of it as the server URL's (under it only on the narrowest screens).
            <div className="copy-row rounded-md bg-sunk px-4 py-3">
              <p className="min-w-0">
                <span className="font-semibold">Then say:</span> “{thenSay}”
              </p>
              <CopyButton text={thenSay} label="Copy" ariaLabel="Copy what to say" className="btn btn-ghost btn-sm" />
            </div>
          )}
          {c.remember && <RemembersNextTime kind={c.remember} app={c.id === "other" ? "your agent" : c.name} />}
          {c.more && (
            <details className="group" open={!!c.keyInMore && ctx.posted?.agent === c.name}>
              <SummaryArrow>Details and troubleshooting</SummaryArrow>
              <div className="mt-4 grid gap-4 text-[0.92rem] text-ink-2">
                {c.more?.(ctx)}
              </div>
            </details>
          )}
        </div>
      </section>
    </>
  );
}
