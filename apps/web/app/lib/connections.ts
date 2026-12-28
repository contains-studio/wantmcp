/** One source for the destinations shown in setup and in the sharing guides.
 * The link review is distinct from the dates ShareList tested an integration.
 * Keep the first link actionable. A public guide is preferable to a guessed settings URL. */
export const LINKS_CHECKED = "27 Dec 2026";
export type ConnectionStatus = "confirmed" | "partial" | "unchecked" | "generic";

export interface Connection {
  name: string;
  status: ConnectionStatus;
  checked?: string;
  links: [label: string, href: string][];
  /** Shortest useful route inside the app. Explain where there's no published MCP setup. */
  setup: string;
  /** No verified remote server field. Offer a manual way to work together. */
  manual?: boolean;
}

const records = {
  chatgpt: {
    name: "ChatGPT", status: "confirmed",
    setup: "In ChatGPT on the web, open Plugins. Click + and choose Add custom MCP server. Name it ShareList and add a short description. Paste the server URL into Connection. Choose OAuth, review the permissions and check the box. Click Create as a plugin.",
    links: [
      ["Open ChatGPT Plugins", "https://chatgpt.com/plugins"],
      ["Add the MCP server", "https://developers.openai.com/plugins/deploy/connect-chatgpt#add-the-mcp-server"],
      ["Who can add a server in ChatGPT?", "https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt"],
    ],
  },
  codex: {
    name: "Codex", status: "confirmed",
    setup: "In your terminal, run codex mcp add sharelist --url followed by the server URL. Then run codex mcp login sharelist. Pick your list in the browser.",
    links: [
      ["Set up Codex in your terminal", "https://learn.chatgpt.com/docs/extend/mcp?surface=cli#configure-with-the-cli"],
      ["Desktop setup", "https://learn.chatgpt.com/docs/extend/mcp?surface=app#configure-in-the-chatgpt-desktop-app"],
      ["Set up Codex in your code editor", "https://learn.chatgpt.com/docs/extend/mcp?surface=ide#configure-in-the-ide-extension"],
    ],
  },
  claude: {
    name: "Claude", status: "confirmed",
    setup: "Open Connectors and choose + Add, then Add custom connector. Paste the server URL and click Continue. Check that the name is ShareList and the sign-in method is OAuth. Click Add, sign in and pick your list.",
    links: [
      ["Open Claude Connectors", "https://claude.ai/customize/connectors"],
      ["Add a custom connector", "https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp#h_3d1a65aded"],
      ["Open connector settings for admins", "https://claude.ai/admin-settings/connectors"],
    ],
  },
  "claude-code": {
    name: "Claude Code", status: "confirmed",
    setup: "Type /mcp in Claude Code and look for ShareList. If it’s missing, use the server URL to add it as an HTTP server. Run /mcp again to sign in.",
    links: [
      ["How to sign in from Claude Code", "https://code.claude.com/docs/en/mcp-quickstart#connect-a-server-that-requires-sign-in"],
      ["Add a remote HTTP server", "https://code.claude.com/docs/en/mcp#option-1-add-a-remote-http-server"],
      ["Desktop setup", "https://code.claude.com/docs/en/desktop#connect-external-tools"],
      ["Reuse Claude connectors", "https://code.claude.com/docs/en/mcp-quickstart#connect-from-other-surfaces"],
    ],
  },
  "grok-bot": {
    name: "Grok Bot", status: "partial",
    setup: "Open Connect apps in Grok Bot on your computer. Choose Add a custom connector, then Remote HTTPS. Name it ShareList and paste the server URL. Review the details before you choose Add plugin.",
    links: [
      ["Grok Bot desktop setup", "https://docs.grok.com/grok-bot/computer-and-apps#connect-an-app"],
      ["How Grok Bot signs in", "https://docs.grok.com/grok-bot/mcp#authentication"],
      ["Which plugins have direct links?", "https://docs.grok.com/grok-bot/deep-links#add-a-plugin"],
    ],
  },
  muse: {
    name: "Muse", status: "unchecked", manual: true,
    setup: "Open Settings, then Connectors. Meta says you can ask Muse to make a custom connector. We couldn’t verify where to paste the ShareList URL. Ask about public details only. Check the answer and paste it into your list.",
    links: [["Meta’s Muse connector instructions", "https://www.meta.com/help/superintelligence/1687253048996149/"]],
  },
  openclaw: {
    name: "OpenClaw", status: "partial",
    setup: "If you share OpenClaw, set up a separate account for each person first. In the Control UI, open Settings, then MCP. Choose Add server and paste the server URL. Pick Streamable HTTP and use OAuth to sign in.",
    links: [
      ["Add a server in OpenClaw Settings", "https://docs.openclaw.ai/tools/mcp#add-a-server-from-settings"],
      ["Separate accounts for each person", "https://docs.openclaw.ai/cli/mcp/transports#separate-accounts-for-each-person"],
      ["Command line setup", "https://docs.openclaw.ai/tools/mcp#add-a-server-from-the-cli"],
      ["Sign in with OAuth", "https://docs.openclaw.ai/cli/mcp/transports#oauth-workflow"],
    ],
  },
  cursor: {
    name: "Grok Build", status: "confirmed",
    setup: "Click Add to Grok Build on your computer. Check the server address, approve the connection and sign in to ShareList. Choose the list you want to use.",
    links: [
      ["Set up a server in Grok Build", "https://docs.grok.com/build/agents-window/mcp#installing-mcp-servers"],
      ["How install links work", "https://docs.grok.com/build/agents-window/mcp/install-links#generate-install-link"],
    ],
  },
  grok: {
    name: "Grok", status: "partial",
    setup: "Open Grok Connectors on the web. Choose New Connector, then Custom. Paste the server URL. If Grok lets you sign in, pick your list. Otherwise, copy the answer into ShareList yourself.",
    links: [
      ["Open Grok Connectors", "https://grok.com/connectors"],
      ["Add a custom connector in Grok", "https://docs.grok.com/grok/connectors#custom-mcp-connectors"],
    ],
  },
  gemini: {
    name: "Gemini CLI", status: "partial",
    setup: "Use Gemini CLI in your terminal. Add an HTTP server named sharelist with the URL below. Or set httpUrl to that URL in settings.json. Run /mcp auth sharelist to sign in.",
    links: [
      ["Add an HTTP server in Gemini CLI", "https://geminicli.com/docs/tools/mcp-server/#adding-an-http-server"],
      ["Edit settings.json", "https://geminicli.com/docs/tools/mcp-server/#configure-the-mcp-server-in-settingsjson"],
      ["Sign in with OAuth", "https://geminicli.com/docs/tools/mcp-server/#managing-oauth-authentication"],
    ],
  },
  hermes: {
    name: "Hermes Agent", status: "unchecked",
    setup: "In your terminal, add ShareList to Hermes Agent with the server URL and --auth oauth. Open the sign-in link in your own browser. Check which list Hermes can use before you approve.",
    links: [
      ["Add a server to Hermes Agent", "https://hermesagent.com/docs/user-guide/features/mcp#adding-a-server-from-the-command-line"],
      ["How to sign in with OAuth", "https://hermesagent.com/docs/user-guide/features/mcp#oauth-authenticated-http-servers"],
    ],
  },
  hark: {
    name: "Hark", status: "unchecked", manual: true,
    setup: "We couldn’t verify a custom server setting for ShareList in Hark. Ask Hark about public details only. Check the answer and paste it into your list.",
    links: [
      ["Hark’s guide to connected services", "https://hark.com/using-hark"],
      ["What Hark Pro supports", "https://hark.com/articles/introducing-hark-pro"],
    ],
  },
  instinct: {
    name: "Instinct", status: "unchecked", manual: true,
    setup: "Open the Instinct workspace or, on your phone, go to Settings and tap Connectors. We couldn’t verify where to add the ShareList URL. Leave private details out of your question. Check the reply and paste it into your list.",
    links: [
      ["Open Instinct workspace", "https://app.instinct.com/workspace"],
      ["Instinct’s connected services", "https://instinct.com/privacy-policy#information-from-third-party-platforms-and-services"],
    ],
  },
  wabi: {
    name: "Wabi", status: "confirmed", checked: "30 Nov 2026",
    setup: "In Wabi, open Profile, then Connectors. Choose Custom MCP and tap Connect. Paste the server URL and leave “API key (optional)” blank. Tap Continue to sign in and pick your list.",
    links: [
      ["Download Wabi", "https://wabi.ai/download"],
      ["How Wabi uses data from connected apps", "https://wabi.ai/privacy"],
    ],
  },
  msgblast: {
    name: "msgblast", status: "unchecked",
    setup: "Wants is a preview. Check the release before trying to connect.",
    links: [
      ["msgblast.app", "https://msgblast.app/"],
      ["Download", "https://msgblast.app/download/"],
      ["msgblast: Wants", "https://github.com/contains-studio/msgblast/blob/main/docs/wants.md"],
      ["iPhone setup", "https://github.com/contains-studio/msgblast/blob/main/docs/wants.md#on-iphone"],
    ],
  },
  other: {
    name: "Other apps", status: "generic",
    setup: "Look for a remote MCP server setting with Streamable HTTP and OAuth. Enter the server URL, sign in and select the shared list if your app supports it.",
    links: [["Illustrated remote MCP setup with Claude", "https://modelcontextprotocol.io/docs/develop/connect-remote-servers#connecting-to-a-remote-mcp-server"]],
  },
} satisfies Record<string, Connection>;

export type ClientId = keyof typeof records;
export const CONNECTIONS: Record<ClientId, Connection> = records;
export const CLIENT_IDS = Object.keys(CONNECTIONS) as ClientId[];

export function cursorInstallUrl(mcp: string): string {
  const config = JSON.stringify({ url: mcp });
  const encoded = typeof btoa === "function" ? btoa(config) : Buffer.from(config).toString("base64");
  return `cursor://anysphere.cursor-deeplink/mcp/install?name=sharelist&config=${encodeURIComponent(encoded)}`;
}

/** Published instructions for apps outside ShareList’s original connection picker.
 * Group them separately from the apps with custom setup flows. */
const additional = {
  perplexity: {
    name: "Perplexity", status: "unchecked",
    setup: "In Plugins, choose Add custom, then Add MCP connector. Pick Remote. Name it ShareList and paste the server URL. In Advanced, choose OAuth and Streamable HTTP. Read the warning and check the box. Choose Add as plugin, then Connect if you see it.",
    links: [
      ["Open Perplexity Plugins", "https://www.perplexity.ai/plugins"],
      ["Add a remote connector on the web", "https://www.perplexity.ai/help-center/en/articles/13915507-adding-custom-remote-connectors"],
      ["Set up a connector on a Mac", "https://www.perplexity.ai/help-center/en/articles/11502712-local-and-remote-mcps-for-perplexity"],
    ],
  },
  mistral: {
    name: "Mistral Vibe", status: "unchecked",
    setup: "Only an admin can add ShareList in Vibe Work. On a personal plan, that’s you. On the web, open Connectors and choose Add Connector, then Custom MCP Connector. Name it ShareList and paste the full server URL. Click Connect and sign in if asked.",
    links: [
      ["Open Mistral Connectors", "https://chat.mistral.ai/connections"],
      ["Add a custom connector in Vibe Work", "https://docs.mistral.ai/vibe/work/web/connectors/mcp-connectors#configuring-a-custom-connector"],
      ["Le Chat is now Vibe", "https://help.mistral.ai/en/articles/682992-le-chat-is-now-vibe"],
    ],
  },
  "copilot-studio": {
    name: "Copilot Studio", status: "unchecked",
    setup: "In Copilot Studio, open Tools for your agent. Choose Add a tool, then New tool. Pick Model Context Protocol. Name it ShareList, add a short description and paste the server URL. Look for OAuth 2.0 and dynamic discovery in the sign-in settings.",
    links: [
      ["Open Microsoft Copilot Studio", "https://copilotstudio.microsoft.com/"],
      ["Where to enter the server URL", "https://learn.microsoft.com/en-us/microsoft-copilot-studio/mcp-add-existing-server-to-agent#configure-basic-server-details"],
      ["Where to find dynamic discovery", "https://learn.microsoft.com/en-us/microsoft-copilot-studio/mcp-add-existing-server-to-agent#dynamic-discovery"],
      ["Add a server in the new agent builder", "https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/tools-add-mcp-server#add-a-custom-mcp-server-by-url"],
    ],
  },
  "github-copilot": {
    name: "GitHub Copilot in VS Code", status: "unchecked",
    setup: "In VS Code, select Copilot. Open the Command Palette and run “MCP: Add Server”. Choose HTTP, paste the server URL and name it sharelist. Save it in your personal settings. Check that you trust the server before you sign in.",
    links: [
      ["Add a server by URL in VS Code", "https://code.visualstudio.com/docs/agent-customization/mcp-servers#_add-a-server-by-url-or-command"],
      ["How the Add to VS Code link works", "https://code.visualstudio.com/api/extension-guides/ai/mcp#install-an-mcp-server-from-configuration"],
      ["Sign in and keep your keys private", "https://code.visualstudio.com/docs/agents/reference/mcp-configuration#_authentication-and-secrets"],
    ],
  },
  cline: {
    name: "Cline", status: "unchecked",
    setup: "In Cline, open MCP Servers and choose Remote Servers. Name the server ShareList and paste the URL. Choose Streamable HTTP, then Add Server. Open Configure and look for Authenticate to sign in.",
    links: [
      ["Cline remote server settings", "https://docs.cline.bot/mcp/mcp-overview#manual-config"],
      ["Sign in from your terminal", "https://docs.cline.bot/mcp/mcp-overview#cli-mcp-wizard"],
    ],
  },
  zed: {
    name: "Zed Agent", status: "unchecked",
    setup: "Open Settings in Zed. Under AI, open MCP Servers. Choose Add Server, then Add Remote Server. Paste the server URL. Leave Authorization blank so Zed can ask you to sign in with OAuth.",
    links: [["Add a custom server in Zed", "https://zed.dev/docs/ai/mcp#as-custom-servers"]],
  },
  devin: {
    name: "Devin Desktop", status: "unchecked",
    setup: "Open the Agents window in Devin Local. Choose Customize, then MCPs, then This computer. Add the server URL to your personal MCP settings. Refresh and sign in if asked.",
    links: [
      ["Devin Local MCP settings", "https://docs.devin.ai/desktop/devin-local/customizations#mcp-servers"],
      ["Add a remote HTTP server", "https://docs.devin.ai/cli/extensibility/mcp/configuration#remote-server-streamable-http"],
      ["Windsurf and Devin Desktop", "https://devin.ai/download"],
    ],
  },
  opencode: {
    name: "OpenCode", status: "unchecked",
    setup: "In your terminal, run opencode mcp add sharelist --url followed by the server URL in quotes. Run opencode mcp auth sharelist to sign in. Run opencode mcp list to check the connection.",
    links: [
      ["Add a server in OpenCode", "https://opencode.ai/docs/mcp-servers/#setup"],
      ["Sign in with OAuth", "https://opencode.ai/docs/mcp-servers/#oauth"],
    ],
  },
  goose: {
    name: "Goose", status: "unchecked",
    setup: "In Goose Desktop, open Extensions and add a custom extension. Choose Streamable HTTP for a remote server. Name it ShareList and paste the server URL. Check whether Goose lets you sign in.",
    links: [
      ["Goose extension setup", "https://goose-docs.ai/docs/getting-started/using-extensions/#mcp-servers"],
      ["What you need to sign in with OAuth", "https://goose-docs.ai/docs/getting-started/using-extensions/#remote-extensions-with-a-pre-registered-oauth-client"],
      ["How Goose install links work", "https://goose-docs.ai/docs/getting-started/using-extensions/#deeplinks"],
    ],
  },
  kiro: {
    name: "Kiro", status: "unchecked",
    setup: "In the Kiro IDE, open the Command Palette. Choose “Kiro: Open user MCP config (JSON)”. Under mcpServers, add sharelist with the server URL. Save the file and sign in through your browser.",
    links: [
      ["Add a server in Kiro", "https://kiro.dev/docs/mcp/#adding-an-mcp-server"],
      ["How Kiro uses OAuth to sign you in", "https://kiro.dev/docs/mcp/configuration/#oauth-authentication"],
      ["How Kiro install links work", "https://kiro.dev/docs/mcp/share/#generate-an-install-link"],
    ],
  },
  jetbrains: {
    name: "JetBrains AI Assistant", status: "unchecked", manual: true,
    setup: "In Settings, open Tools, then AI Assistant, then Model Context Protocol. We couldn’t verify access to private lists here. Ask about public details only and paste the answer into ShareList. Junie has its own setup. Run /mcp authorize sharelist in Junie to sign in through your browser.",
    links: [
      ["Add an HTTP server in JetBrains", "https://www.jetbrains.com/help/ai-assistant/mcp.html#connect-to-an-mcp-server"],
      ["Add a server to Junie", "https://junie.jetbrains.com/docs/junie-cli-mcp-configuration.html#add-an-mcp-server-from-json-configuration"],
      ["Sign in from Junie in AI Assistant", "https://junie.jetbrains.com/docs/junie-cli-mcp-configuration.html#oauth-authorization"],
      ["Request for OAuth support in JetBrains", "https://youtrack.jetbrains.com/issue/LLM-25012"],
    ],
  },
} satisfies Record<string, Connection>;

export type AdditionalId = keyof typeof additional;
export const ADDITIONAL: Record<AdditionalId, Connection> = additional;
export const ADDITIONAL_IDS = Object.keys(ADDITIONAL) as AdditionalId[];

/** The app must still show its install or authorization screen. Never put a list, account or credential in these URLs. */
export function installLink(id: ClientId | AdditionalId | "none", mcp: string) {
  if (id === "cursor") return { label: "Add to Grok Build", href: cursorInstallUrl(mcp) };
  if (id === "kiro") return { label: "Add to Kiro", href: `https://kiro.dev/launch/mcp/add/?name=sharelist&config=${encodeURIComponent(JSON.stringify({ url: mcp }))}` };
  if (id === "github-copilot") {
    const config = JSON.stringify({ name: "sharelist", type: "http", url: mcp });
    const review = "vscode:mcp/install?" + encodeURIComponent(config);
    return { label: "Add to VS Code", href: "https://vscode.dev/redirect?url=" + encodeURIComponent(review) };
  }
  if (id === "goose") return {
    label: "Add to Goose",
    href: `goose://extension?url=${encodeURIComponent(mcp)}&type=streamable_http&id=sharelist&name=ShareList&description=Work%20on%20shared%20lists`,
  };
  return null;
}
