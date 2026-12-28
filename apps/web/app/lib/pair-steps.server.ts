import { connectionCard } from "./sharing.server.ts";
import type { NamedApp } from "./sharing-apps.server.ts";

type Step = { text: string; value?: string; label?: string };
const line = (text: string): Step => ({ text });
const command = (text: string, value: string, label: string): Step => ({ text, value, label });
export const listCheck = "Which lists can you open in ShareList?";

/** The on-page steps and the instructions a friend can copy use the same public information.
 * Keep setup links, install payloads and provider status in the connection catalog. */
function steps(id: NamedApp, mcp: string, cli: boolean, setup: string): Step[] {
  const url = (text: string): Step => ({ text, value: mcp });
  switch (id) {
    case "codex":
      return cli ? [
        command("Run this command in your terminal.", "codex mcp add sharelist --url " + mcp, "Copy the command to add ShareList"),
        command("Sign in and choose your list. If the browser doesn’t open, run this command.", "codex mcp login sharelist", "Copy the sign-in command"),
      ] : [
        line("In the ChatGPT desktop app, open **Settings**, then **MCP servers**. Click **Add server**."),
        url("Name it **ShareList**. Choose **Streamable HTTP** and paste this URL."),
        line("Click **Save**, then **Restart**. Select **Authenticate**, sign in to ShareList and choose just this list."),
      ];
    case "cursor":
      return [
        line("Allow your browser to open **Grok Build**. You’ll see a request to add ShareList."),
        url("Check that the server address matches this one."),
        line("Approve the connection and sign in to ShareList. Choose the list you’re sharing."),
      ];
    case "claude":
      return [
        url("Open **Connectors** and choose **+ Add**, then **Add custom connector**. Paste this URL and click **Continue**."),
        line("Check that the name is **ShareList** and the sign-in method is **OAuth**. Click **Add**, sign in and choose your list."),
      ];
    case "chatgpt":
      return [
        line("In **Plugins** on the web, click **+** and choose **Add custom MCP server**."),
        url("Name it **ShareList**, add a short description and paste this URL into **Connection**."),
        line("Choose **OAuth**, review the permissions and check the box. Click **Create as a plugin**. When you sign in, choose just this list."),
      ];
    case "claude-code":
      return [
        command("Type **/mcp** in Claude Code. If ShareList is missing, run this in your terminal.", "claude mcp add --transport http sharelist " + mcp, "Copy the Claude Code command"),
        line("Back in Claude Code, type **/mcp** again. Choose ShareList, sign in and pick your list."),
      ];
    case "gemini":
      return [
        command("In your terminal, add ShareList as an HTTP server.", "gemini mcp add --transport http sharelist " + mcp, "Copy the Gemini CLI command"),
        command("In Gemini CLI, use this command to sign in and choose your list.", "/mcp auth sharelist", "Copy the Gemini CLI sign-in command"),
      ];
    case "hermes":
      return [
        command("Run this command in your terminal.", "hermes mcp add sharelist --url " + mcp + " --auth oauth", "Copy the Hermes Agent command"),
        line("Open the sign-in link in your own browser. Check which list Hermes can use before you approve."),
      ];
    case "opencode":
      return [
        command("In your terminal, add ShareList to OpenCode.", 'opencode mcp add sharelist --url "' + mcp + '"', "Copy the OpenCode command"),
        command("Run this command to sign in and choose a list.", "opencode mcp auth sharelist", "Copy the OpenCode sign-in command"),
        line("Run **opencode mcp list** to check the connection."),
      ];
    case "wabi":
      return [
        url("In Wabi, open **Profile**, then **Connectors**. Choose **Custom MCP**, tap **Connect** and paste this URL."),
        line("Leave **API key (optional)** blank. Tap **Continue**, sign in and pick the list."),
      ];
    case "grok":
      return [
        url("On the web, open **Connectors**. Choose **New Connector**, then **Custom**. Paste this URL."),
        line("If Grok lets you sign in to ShareList, choose just this list."),
      ];
    case "grok-bot":
      return [
        url("On your computer, open **Connect apps** in Grok Bot. Choose **Add a custom connector**, then **Remote HTTPS**. Name it **ShareList** and paste this URL."),
        line("Review the details before you choose **Add plugin**. If you’re asked to sign in, pick just this list."),
      ];
    case "openclaw":
      return [
        line("If you share OpenClaw, set up a separate account for each person first."),
        url("In the Control UI, open **Settings**, then **MCP**. Choose **Add server** and paste this URL."),
        line("Pick **Streamable HTTP** and use **OAuth** to sign in. Choose the list you want to share."),
      ];
    case "perplexity":
      return [
        url("In **Plugins**, choose **Add custom**, then **Add MCP connector**. Pick **Remote**, name it **ShareList** and paste this URL."),
        line("In **Advanced**, choose **OAuth** and **Streamable HTTP**. Review the warning and check the box. Choose **Add as plugin**, then **Connect** if you see it."),
      ];
    case "mistral":
      return [
        line("Only an admin can add ShareList in Vibe Work. On a personal plan, that’s you."),
        url("On the web, open **Connectors**. Choose **Add Connector**, then **Custom MCP Connector**. Name it **ShareList** and paste this URL."),
        line("Click **Connect** and sign in if asked."),
      ];
    case "copilot-studio":
      return [
        line("Open **Tools** for your agent. Choose **Add a tool**, then **New tool**. Pick **Model Context Protocol**."),
        url("Name it **ShareList**, add a short description and paste this URL."),
        line("Look for **OAuth 2.0** and **dynamic discovery** in the sign-in settings."),
      ];
    case "hark":
      return [
        line("We couldn’t confirm a way to connect Hark to ShareList. Ask Hark about public information only."),
        line("Check the answer, then paste it into the item in ShareList."),
      ];
    case "muse":
      return [
        line("Muse has a **Connectors** section in **Settings**. We couldn’t confirm a way to add ShareList there."),
        line("Leave private details out of your question. Check the reply and paste it into your list."),
      ];
    case "instinct":
      return [
        line("You can find **Connectors** in Instinct’s settings. We couldn’t confirm a way to add ShareList there."),
        line("Ask about public information only. Check the reply and paste it into the item in ShareList."),
      ];
    case "jetbrains":
      return [
        line("JetBrains AI Assistant has MCP settings, but we couldn’t confirm that it can sign in to ShareList."),
        line("Ask about public information only. Check the answer and paste it into your list. If you use Junie, follow its separate setup guide below."),
      ];
    case "github-copilot":
      return [
        line("Use the button above, or add ShareList yourself in VS Code."),
        url("Open the Command Palette and run **MCP: Add Server**. Choose **HTTP** and paste this URL."),
        line("Name it **sharelist** and save it in your personal settings. Check the server address before you sign in."),
      ];
    case "kiro":
      return [
        line("Use the button above, or open the Command Palette in Kiro and choose **Kiro: Open user MCP config (JSON)**."),
        url("Under **mcpServers**, add **sharelist** with this URL."),
        line("Save the file and sign in through your browser."),
      ];
    case "goose":
      return [
        url("Use the button above, or open **Extensions** in Goose Desktop and add a custom extension. Choose **Streamable HTTP**, name it **ShareList** and paste this URL."),
        line("Check the server address and see if Goose lets you sign in."),
      ];
    default:
      return [url(setup)];
  }
}

export function pairApp(id: NamedApp, mcp: string, cli: boolean) {
  const { setup, links, ...app } = connectionCard(id, mcp)!;
  const instructions = steps(id, mcp, cli, setup);
  const [primary, ...rest] = links;
  const direct = primary[0].startsWith("Open ") ? primary : null;
  const help = id === "codex" ? [
    ["Codex setup guide", links[cli ? 0 : 1][1]], ["Using a code editor?", links[2][1]],
  ] : id === "cursor" ? [
    ["Grok Build setup guide", primary[1]], ["How the button works", links[1][1]],
  ] : direct ? rest : links;
  const caveat = app.manual || app.status === "confirmed" ? null :
    app.status === "partial" ? "We haven’t tested signing in or saving changes here." : "We haven’t tested this setup with ShareList yet.";
  return { ...app, id, instructions, direct, help, caveat };
}

export type PairApp = ReturnType<typeof pairApp>;

export function friendSteps(app: PairApp, guestUrl: string) {
  const check = app.id === "wabi" ? "Check that you can open our list in Wabi." :
    "Ask " + app.name + ", “" + listCheck + "” Look for our list in the answer.";
  return [
    "I invited you to a list on ShareList. Open the invite in your email and accept it with your own account.",
    "Here are your steps for " + app.name + ". This link only shows the instructions.\n" + guestUrl,
    app.install ? "On your computer, choose “" + app.install.label + "” on that page." : app.direct?.[1],
    ...app.instructions.map(({ text, value }) => text.replaceAll("**", "").replace("the button above", "the install button on that page") + (value ? "\n" + value : "")),
    app.caveat && app.caveat + " If it won’t connect, you can update the list in your browser.",
    !app.manual && check,
    app.help[0] && "More help from " + app.name + "\n" + app.help[0][1],
  ].filter(Boolean).join("\n\n");
}
