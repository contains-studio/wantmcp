import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { customizePrompt, remixPrompt } from "./customize-prompt.ts";

const MCP = "https://mcp.sharelist.app/mcp";
const STEP_1 =
  "1. If you have a sharelist tool called customize, skip to step 2. If you have sharelist tools but not that one, you are connected with one list's key: connect again with sign-in, using https://mcp.sharelist.app/mcp and no key. If you have no sharelist tools, add that server to your own MCP configuration, for my whole account if you have the choice, and sign in through your browser when asked. If customize still doesn't show up, tell me to restart you and paste this again. If you can't change your own configuration, tell me the steps and stop.";

test("an agent connected with one list's key is sent to sign in, in both prompts, at the address the other prompts use", () => {
  for (const p of [customizePrompt(MCP, "dusk"), remixPrompt(MCP, "https://sharelist.app/t/thm_x")]) {
    assert.equal(p.split("\n").find((l) => l.startsWith("1. ")), STEP_1);
    assert.match(p.split("\n").find((l) => l.startsWith("3. "))!, /Change only my theme, not the look of any list\./);
  }
  // The other prompt people sign agents in with (its module imports the site's own, so its text is read here).
  const signIn = readFileSync(new URL("./agent-prompt.ts", import.meta.url), "utf8").split("AGENT_PROMPT_SIGN_IN")[1]!;
  assert.match(signIn, /^Server: \{MCP_URL\} \(Streamable HTTP\)[\s\S]*sign in through your browser when asked/m);
});

test("with nothing typed the agent asks, instead of being handed a blank", () => {
  for (const empty of ["", "  \n "]) {
    const p = customizePrompt(MCP, empty);
    assert.equal(p.split("\n")[0], "Connect to ShareList and help me change how it looks. First ask me how I'd like it to look.");
    assert.doesNotMatch(p, /\[/);
  }
  assert.equal(customizePrompt(MCP, " a rainy\n evening ").split("\n")[0], "Connect to ShareList and make it look like this: a rainy evening");
});
