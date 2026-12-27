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
    setup: "In Plugins, choose + and Add custom MCP server. Enter ShareList and the server URL, choose OAuth and review permissions before creating the plugin.",
    links: [
      ["Open ChatGPT Plugins", "https://chatgpt.com/plugins"],
      ["Add the MCP server", "https://developers.openai.com/plugins/deploy/connect-chatgpt#add-the-mcp-server"],
      ["Access and workspace permissions", "https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt"],
    ],
  },
  codex: {
    name: "Codex", status: "confirmed",
    setup: "In the terminal, add ShareList with codex mcp add and its URL. Run codex mcp login sharelist and choose the list in your browser.",
    links: [
      ["Codex CLI setup", "https://learn.chatgpt.com/docs/extend/mcp?surface=cli#configure-with-the-cli"],
      ["Desktop setup", "https://learn.chatgpt.com/docs/extend/mcp?surface=app#configure-in-the-chatgpt-desktop-app"],
      ["IDE extension setup", "https://learn.chatgpt.com/docs/extend/mcp?surface=ide#configure-in-the-ide-extension"],
    ],
  },
  claude: {
    name: "Claude", status: "confirmed",
    setup: "Open Connectors, choose + Add, then Add custom connector. Enter the server URL. Continue, check that the sign-in method is OAuth and add ShareList.",
    links: [
      ["Open Claude Connectors", "https://claude.ai/customize/connectors"],
      ["Add a custom connector", "https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp#h_3d1a65aded"],
      ["Organization connectors for admins", "https://claude.ai/admin-settings/connectors"],
    ],
  },
  "claude-code": {
    name: "Claude Code", status: "confirmed",
    setup: "Run /mcp in Claude Code to check for ShareList. If it’s missing, add the HTTP server, then use /mcp to sign in.",
    links: [
      ["Claude Code sign-in walkthrough", "https://code.claude.com/docs/en/mcp-quickstart#connect-a-server-that-requires-sign-in"],
      ["Add a remote HTTP server", "https://code.claude.com/docs/en/mcp#option-1-add-a-remote-http-server"],
      ["Desktop setup", "https://code.claude.com/docs/en/desktop#connect-external-tools"],
      ["Reuse Claude connectors", "https://code.claude.com/docs/en/mcp-quickstart#connect-from-other-surfaces"],
    ],
  },
  "grok-bot": {
    name: "Grok Bot", status: "partial",
    setup: "In the desktop app, open Connect apps, choose Add a custom connector, then Remote HTTPS. Enter the URL and review the plugin before adding it.",
    links: [
      ["Grok Bot desktop setup", "https://docs.grok.com/grok-bot/computer-and-apps#connect-an-app"],
      ["Grok Bot authentication", "https://docs.grok.com/grok-bot/mcp#authentication"],
      ["Which plugins have direct links?", "https://docs.grok.com/grok-bot/deep-links#add-a-plugin"],
    ],
  },
  muse: {
    name: "Muse", status: "unchecked", manual: true,
    setup: "In Settings, open Connectors to see available services. Meta says you can ask Muse to create a custom connector. We couldn’t verify a ShareList server field, so use public details and enter the result yourself.",
    links: [["Meta’s Muse connector instructions", "https://www.meta.com/help/superintelligence/1687253048996149/"]],
  },
  openclaw: {
    name: "OpenClaw", status: "partial",
    setup: "In the Control UI, open Settings, MCP, then Add server. Choose Streamable HTTP and OAuth. On shared installations, set up separate accounts first.",
    links: [
      ["OpenClaw settings walkthrough", "https://docs.openclaw.ai/tools/mcp#add-a-server-from-settings"],
      ["Separate accounts for each person", "https://docs.openclaw.ai/cli/mcp/transports#separate-accounts-for-each-person"],
      ["Command line setup", "https://docs.openclaw.ai/tools/mcp#add-a-server-from-the-cli"],
      ["Sign in with OAuth", "https://docs.openclaw.ai/cli/mcp/transports#oauth-workflow"],
    ],
  },
  cursor: {
    name: "Cursor", status: "confirmed",
    setup: "Open the install link on a computer with Cursor installed. Check that the server URL matches ShareList, approve it and sign in when prompted.",
    links: [
      ["MCP setup in Grok Build (formerly Cursor docs)", "https://docs.grok.com/build/agents-window/mcp#installing-mcp-servers"],
      ["How install links work", "https://docs.grok.com/build/agents-window/mcp/install-links#generate-install-link"],
    ],
  },
  grok: {
    name: "Grok", status: "partial",
    setup: "In Grok Connectors, select New Connector, then Custom. Enter the ShareList server URL and check whether Grok offers sign-in.",
    links: [
      ["Open Grok Connectors", "https://grok.com/connectors"],
      ["Custom MCP connectors", "https://docs.grok.com/grok/connectors#custom-mcp-connectors"],
    ],
  },
  gemini: {
    name: "Gemini CLI", status: "partial",
    setup: "In Gemini CLI, add the server as HTTP or set httpUrl in settings.json. Run /mcp auth sharelist to open sign-in. These steps are for the CLI.",
    links: [
      ["Add an HTTP server in Gemini CLI", "https://geminicli.com/docs/tools/mcp-server/#adding-an-http-server"],
      ["Configure settings.json", "https://geminicli.com/docs/tools/mcp-server/#configure-the-mcp-server-in-settingsjson"],
      ["Manage OAuth", "https://geminicli.com/docs/tools/mcp-server/#managing-oauth-authentication"],
    ],
  },
  hermes: {
    name: "Hermes Agent", status: "unchecked",
    setup: "The Hermes CLI accepts a server URL and --auth oauth. Open its authorization link in your own browser and check which list you’re granting.",
    links: [
      ["Add a server to Hermes Agent", "https://hermesagent.com/docs/user-guide/features/mcp#adding-a-server-from-the-command-line"],
      ["OAuth for HTTP servers", "https://hermesagent.com/docs/user-guide/features/mcp#oauth-authenticated-http-servers"],
    ],
  },
  hark: {
    name: "Hark", status: "unchecked", manual: true,
    setup: "Hark describes connected services. We couldn’t verify a custom server screen. Ask about a nonprivate detail in Hark, then add the result yourself.",
    links: [
      ["Hark’s guide to connected services", "https://hark.com/using-hark"],
      ["What Hark Pro supports", "https://hark.com/articles/introducing-hark-pro"],
    ],
  },
  instinct: {
    name: "Instinct", status: "unchecked", manual: true,
    setup: "Open the Instinct workspace or go to Settings and Connectors on mobile. We couldn’t verify an MCP server field. Ask a public question, check the reply and update ShareList yourself.",
    links: [
      ["Open Instinct workspace", "https://app.instinct.com/workspace"],
      ["Instinct’s connected services", "https://instinct.com/privacy-policy#information-from-third-party-platforms-and-services"],
    ],
  },
  wabi: {
    name: "Wabi", status: "confirmed", checked: "30 Nov 2026",
    setup: "In Wabi, open Profile, Connectors, Custom MCP, then Connect. Paste the server URL, leave API key (optional) blank and tap Continue to sign in.",
    links: [
      ["Download Wabi", "https://wabi.ai/download"],
      ["Wabi’s connector privacy information", "https://wabi.ai/privacy"],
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
    setup: "Open Plugins. Choose Add custom, Add MCP connector and Remote. Enter the name and URL. In Advanced, choose OAuth and Streamable HTTP. Review the warning, choose Add as plugin, then Connect if shown.",
    links: [
      ["Open Perplexity Plugins", "https://www.perplexity.ai/plugins"],
      ["Add a remote connector on the web", "https://www.perplexity.ai/help-center/en/articles/13915507-adding-custom-remote-connectors"],
      ["Mac connector instructions", "https://www.perplexity.ai/help-center/en/articles/11502712-local-and-remote-mcps-for-perplexity"],
    ],
  },
  mistral: {
    name: "Mistral Vibe", status: "unchecked",
    setup: "In Vibe Work on the web, an admin can open Connectors, choose Add Connector and Custom MCP Connector, then enter a name and the full URL. Choose Connect and check the sign-in flow.",
    links: [
      ["Open Mistral Connectors", "https://chat.mistral.ai/connections"],
      ["Custom MCP connector setup", "https://docs.mistral.ai/vibe/work/web/connectors/mcp-connectors#configuring-a-custom-connector"],
      ["Le Chat is now Vibe", "https://help.mistral.ai/en/articles/682992-le-chat-is-now-vibe"],
    ],
  },
  "copilot-studio": {
    name: "Copilot Studio", status: "unchecked",
    setup: "In Microsoft Copilot Studio, open the agent’s Tools. Choose Add a tool, New tool, then Model Context Protocol. Enter the name, description and URL. Look for OAuth 2.0 and dynamic discovery.",
    links: [
      ["Open Microsoft Copilot Studio", "https://copilotstudio.microsoft.com/"],
      ["Server wizard with screenshots", "https://learn.microsoft.com/en-us/microsoft-copilot-studio/mcp-add-existing-server-to-agent#configure-basic-server-details"],
      ["OAuth discovery screenshot", "https://learn.microsoft.com/en-us/microsoft-copilot-studio/mcp-add-existing-server-to-agent#dynamic-discovery"],
      ["New agent builder instructions", "https://learn.microsoft.com/en-us/microsoft-copilot-studio/agents-experience/tools-add-mcp-server#add-a-custom-mcp-server-by-url"],
    ],
  },
  "github-copilot": {
    name: "GitHub Copilot in VS Code", status: "unchecked",
    setup: "In VS Code, select Copilot and run “MCP: Add Server” from the Command Palette. Choose HTTP and enter the URL and the name sharelist. Use a personal configuration and review trust before signing in.",
    links: [
      ["Add a server by URL in VS Code", "https://code.visualstudio.com/docs/agent-customization/mcp-servers#_add-a-server-by-url-or-command"],
      ["How Add to VS Code works", "https://code.visualstudio.com/api/extension-guides/ai/mcp#install-an-mcp-server-from-configuration"],
      ["Authentication and secrets", "https://code.visualstudio.com/docs/agents/reference/mcp-configuration#_authentication-and-secrets"],
    ],
  },
  cline: {
    name: "Cline", status: "unchecked",
    setup: "In Cline’s MCP Servers panel, select Remote Servers. Enter a name and URL, choose Streamable HTTP and select Add Server. Look for Authenticate in Configure.",
    links: [
      ["Cline remote server settings", "https://docs.cline.bot/mcp/mcp-overview#manual-config"],
      ["CLI sign-in wizard", "https://docs.cline.bot/mcp/mcp-overview#cli-mcp-wizard"],
    ],
  },
  zed: {
    name: "Zed Agent", status: "unchecked",
    setup: "In Zed’s Settings, open AI and MCP Servers. Choose Add Server, then Add Remote Server. Enter the URL and leave Authorization empty so Zed can request OAuth.",
    links: [["Zed Agent custom server setup", "https://zed.dev/docs/ai/mcp#as-custom-servers"]],
  },
  devin: {
    name: "Devin Desktop", status: "unchecked",
    setup: "In Devin Local, open the Agents window, then Customize, MCPs and This computer. Add the server URL to your user MCP configuration, refresh and authenticate if asked.",
    links: [
      ["Devin Local MCP settings", "https://docs.devin.ai/desktop/devin-local/customizations#mcp-servers"],
      ["Configure remote HTTP", "https://docs.devin.ai/cli/extensibility/mcp/configuration#remote-server-streamable-http"],
      ["Windsurf and Devin Desktop", "https://devin.ai/download"],
    ],
  },
  opencode: {
    name: "OpenCode", status: "unchecked",
    setup: "Run opencode mcp add sharelist --url followed by the quoted server URL. Use opencode mcp auth sharelist to sign in and opencode mcp list to check the result.",
    links: [
      ["OpenCode MCP configuration", "https://opencode.ai/docs/mcp-servers/#setup"],
      ["OpenCode OAuth setup", "https://opencode.ai/docs/mcp-servers/#oauth"],
    ],
  },
  goose: {
    name: "Goose", status: "unchecked",
    setup: "In Goose Desktop, open Extensions and add a custom extension. Choose the remote Streamable HTTP option, enter ShareList and the URL, then check whether the extension can sign in.",
    links: [
      ["Goose extension setup", "https://goose-docs.ai/docs/getting-started/using-extensions/#mcp-servers"],
      ["Remote OAuth requirements", "https://goose-docs.ai/docs/getting-started/using-extensions/#remote-extensions-with-a-pre-registered-oauth-client"],
      ["How Goose install links work", "https://goose-docs.ai/docs/getting-started/using-extensions/#deeplinks"],
    ],
  },
  kiro: {
    name: "Kiro", status: "unchecked",
    setup: "In the Kiro IDE, open the Command Palette and choose “Kiro: Open user MCP config (JSON)”. Under mcpServers, add sharelist with the server URL, save and sign in through your browser.",
    links: [
      ["Add a server in Kiro", "https://kiro.dev/docs/mcp/#adding-an-mcp-server"],
      ["Kiro OAuth configuration", "https://kiro.dev/docs/mcp/configuration/#oauth-authentication"],
      ["How Kiro install links work", "https://kiro.dev/docs/mcp/share/#generate-an-install-link"],
    ],
  },
  jetbrains: {
    name: "JetBrains AI Assistant", status: "unchecked", manual: true,
    setup: "In Settings, choose Tools, AI Assistant and Model Context Protocol. We couldn’t verify private ShareList access in this panel. Post findings by hand. If you use Junie inside AI Assistant, its separate setup supports browser sign-in with /mcp authorize sharelist.",
    links: [
      ["JetBrains HTTP setup with screenshots", "https://www.jetbrains.com/help/ai-assistant/mcp.html#connect-to-an-mcp-server"],
      ["Add a server to Junie", "https://junie.jetbrains.com/docs/junie-cli-mcp-configuration.html#add-an-mcp-server-from-json-configuration"],
      ["Junie sign-in inside AI Assistant", "https://junie.jetbrains.com/docs/junie-cli-mcp-configuration.html#oauth-authorization"],
      ["JetBrains OAuth support request", "https://youtrack.jetbrains.com/issue/LLM-25012"],
    ],
  },
} satisfies Record<string, Connection>;

export type AdditionalId = keyof typeof additional;
export const ADDITIONAL: Record<AdditionalId, Connection> = additional;
export const ADDITIONAL_IDS = Object.keys(ADDITIONAL) as AdditionalId[];

/** The app must still show its install or authorization screen. Never put a list, account or credential in these URLs. */
export function installLink(id: ClientId | AdditionalId | "none", mcp: string) {
  if (id === "cursor") return { label: "Add to Cursor", href: cursorInstallUrl(mcp) };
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
