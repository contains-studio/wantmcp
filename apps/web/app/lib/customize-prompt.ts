/** What a person pastes to have their agent change how Want looks. Plain text: their own words go in as they are. */
const SETUP = (mcpUrl: string) => `Server: ${mcpUrl} (Streamable HTTP). Name it "wantmcp".

1. If you already have wantmcp tools in this session, skip to step 2. Otherwise add the server to your own MCP configuration, for my whole user account if you have the choice, and sign in through your browser when asked. If its tools don't show up in this session, tell me to restart you and paste this again.
2. Call read_skill with "themes" and follow it: it says which colors, type and corners you can set.`;

const words = (ask: string, fallback: string) => ask.replace(/\s+/g, " ").trim().slice(0, 300) || fallback;

export function customizePrompt(mcpUrl: string, ask: string): string {
  return `Connect to The Want MCP and make it look like this: ${words(ask, "[say how you want it to look]")}

${SETUP(mcpUrl)}
3. Call customize to make the theme and switch it on. Then tell me what you changed, and that I can undo it.`;
}

/** The same, starting from someone's shared theme. */
export function remixPrompt(mcpUrl: string, themeUrl: string): string {
  return `Connect to The Want MCP and make me my own version of this theme: ${themeUrl}

${SETUP(mcpUrl)}
3. Ask me what I'd like to be different. Then call customize to make a theme that starts from that link with my changes, and switch it on. Tell me what you changed, and that I can undo it.`;
}

export const EXAMPLE_ASKS = ["a rainy evening in Lisbon", "my favorite old paperback", "a green-on-black terminal", "calm, with more contrast"] as const;
