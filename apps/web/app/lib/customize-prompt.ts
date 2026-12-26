/**
 * What a person pastes to have their agent change how ShareList looks. Plain text: their own words go in as they are. Only an
 * agent connected by sign-in (or an account key) is given `customize` and the guide called themes; one connected with a
 * single list's key has other sharelist tools but not these, so step 1 looks for the tool itself and sends the rest to
 * sign in at the same address /connect and app/lib/agent-prompt.ts give for signing in.
 */
const SETUP = (mcpUrl: string) => `Server: ${mcpUrl} (Streamable HTTP). Name it "sharelist".

1. If you have a sharelist tool called customize, skip to step 2. If you have sharelist tools but not that one, you are connected with one list's key: connect again with sign-in, using ${mcpUrl} and no key. If you have no sharelist tools, add that server to your own MCP configuration, for my whole account if you have the choice, and sign in through your browser when asked. If customize still doesn't show up, tell me to restart you and paste this again. If you can't change your own configuration, tell me the steps and stop.
2. Call read_skill with "themes" and follow it: it says which colors, type and corners you can set.`;
const ONLY_MINE = "Change only my theme, not the look of any list.";

const words = (ask: string) => ask.replace(/\s+/g, " ").trim().slice(0, 300);

export function customizePrompt(mcpUrl: string, ask: string): string {
  const look = words(ask);
  return `${look ? `Connect to ShareList and make it look like this: ${look}` : "Connect to ShareList and help me change how it looks. First ask me how I'd like it to look."}

${SETUP(mcpUrl)}
3. Call customize to make the theme and switch it on. ${ONLY_MINE} Then tell me what you changed, and that I can undo it.`;
}

/** The same, starting from someone's shared theme. */
export function remixPrompt(mcpUrl: string, themeUrl: string): string {
  return `Connect to ShareList and make me my own version of this theme: ${themeUrl}

${SETUP(mcpUrl)}
3. Ask me what I'd like to be different. Then call customize to make a theme that starts from that link with my changes, and switch it on. ${ONLY_MINE} Tell me what you changed, and that I can undo it.`;
}

export const EXAMPLE_ASKS = ["a rainy evening in Lisbon", "my favorite old paperback", "a green-on-black terminal", "calm, with more contrast"] as const;
