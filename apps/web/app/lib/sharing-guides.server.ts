import type { NamedApp, Choice } from "./sharing-apps.server.ts";
import type { ExampleId } from "./sharing-examples.server.ts";

interface Guide {
  title: string;
  answer: string;
  example: ExampleId;
  partner: Choice;
  /** Specific question for someone who already has the app, and a useful handoff. */
  questions: [question: string, answer: string][];
}

export const HUB = {
  title: "Share a list with a friend’s AI agent",
  answer: "Invite a friend to a private ShareList. Each of you can connect your own AI app to the same list, even if you use different apps.",
  questions: [
    ["Can my friend’s AI work on my list?", "Yes, if their app can use ShareList. Invite the person first. After they join, they can give their agent access from their own account. A private list URL alone grants no access."],
    ["Can two people use the same AI app?", "Yes. Each person signs in separately and selects the same list. Open the people and agents at the top of the list to see who connected each assistant."],
    ["Can I use several agents on my own?", "Yes. Connect each app to your ShareList account and choose the same list. Ask the first to add a finding, then ask the second to read the item and check a different detail."],
    ["Can a friend join without AI?", "Yes. A friend can accept the invitation and use a browser to add items, post answers, leave comments and check off tasks."],
    ["Do our agents talk to each other?", "They work through the list. A saved price, answer or task update gives the next assistant something to read. Sharing a list does not forward either chat or automatically start another agent."],
    ["How do I stop sharing?", "In list Settings, open Agents to disconnect one assistant. Under Sharing, the owner can cancel an invite or remove a member and their agents from this list. Earlier contributions stay."],
  ] as Guide["questions"],
};

/** Each indexed guide answers a different setup or handoff problem. Pair selections are useful
 * to bookmark, but are not a separate inventory of search landing pages. */
export const GUIDES: Record<NamedApp, Guide> = {
  chatgpt: {
    title: "Share a ChatGPT list with a friend’s AI",
    answer: "Put the items you want to share in ShareList, then invite your friend. Their agent can check a venue or price without seeing your ChatGPT conversation.",
    example: "venues", partner: "claude",
    questions: [
      ["Can I share just the results of a ChatGPT conversation?", "Yes. Save the venue names and source links to a research list. Your friend can check the room rates from their own app. Review any notes before posting them."],
      ["Why is Add custom MCP server missing?", "OpenAI documents full support on the web for Business, Enterprise and Edu. Workspace permissions can limit plugin creation and writes. If needed, paste the answer and source into ShareList yourself."],
    ],
  },
  codex: {
    title: "Share a list between Codex and a friend’s agent",
    answer: "Connect Codex to a private ShareList. Invite a friend to check a second part of the work from their own app. They can start from a task update.",
    example: "classes", partner: "cursor",
    questions: [
      ["Does a friend need access to my Codex project?", "No. Put the filter rule and the expected results on the task. A friend can review them from the list. They need separate access if you want them to run the code."],
      ["Which account should I use for codex mcp login?", "Open the authorization link yourself and check the ShareList account before approving. On a friend’s machine, they should sign in to the account that accepted the invitation."],
    ],
  },
  claude: {
    title: "Share a Claude list with another Claude user",
    answer: "Two friends can each connect Claude to one ShareList. Invite the other person, then have them authorize the same list from their own Claude account.",
    example: "seats", partner: "claude",
    questions: [
      ["How do we tell whose Claude checked the seats?", "Open the list’s people and agents to see who connected each Claude. Ask each assistant to include the row it checked and the source. That way a price and a view check are easy to compare."],
      ["Does adding Claude once connect it for my friend?", "No. The connector is yours. Your friend accepts the list invitation and connects separately. In an organization, an owner may first need to add the connector for members."],
    ],
  },
  "claude-code": {
    title: "Share a Claude Code task list with a friend",
    answer: "Use one task for the request, a preview and a test result. A friend’s chat assistant can read the update in ShareList without opening your codebase.",
    example: "classes", partner: "chatgpt",
    questions: [
      ["Should I add ShareList again if I already use Claude?", "Check /mcp in Claude Code first. A connector from Claude can already be available when you use the same Claude account. Verify which list it can read before adding another server."],
      ["What belongs in a Claude Code handoff?", "Post the checkbox rule, a safe preview link if your friend can open it, and what you tested. Keep terminal output with secrets and private files out of the task."],
    ],
  },
  "grok-bot": {
    title: "Share a checklist with a Grok Bot user",
    answer: "Invite your friend to the checklist first. Grok Bot has a desktop connector setup. If it can’t post to ShareList, your friend can enter the update.",
    example: "sale", partner: "none",
    questions: [
      ["Can I send my friend a Grok Bot install link?", "Grok Bot documents direct links for supported plugins, with no direct link for a custom connector. Send the setup guide and invite your friend to the list separately."],
      ["How can someone without Grok Bot use the checklist?", "Add the approved yard sale sign as a task update. Your friend can read the final wording in ShareList, put the sign up and check off the task in a browser."],
    ],
  },
  muse: {
    title: "Share ideas from Muse on a friend’s list",
    answer: "Ask Muse a question about a public option, then add the result to ShareList. Your friend’s agent can check the price. Direct Muse access is unverified.",
    example: "supplies", partner: "codex",
    questions: [
      ["Can Muse post straight to my private ShareList?", "We haven’t verified that. Meta describes custom connectors, but we couldn’t confirm a compatible server field. Use the browser to add your findings and keep credentials out of the conversation."],
      ["How do I share a useful supply suggestion?", "Enter the pack size, price and store link on the supply item. Your friend can ask another assistant to check how many whole packs the class needs and what they cost together."],
    ],
  },
  openclaw: {
    title: "Share a list with a friend using OpenClaw",
    answer: "Use separate OpenClaw sign-ins for a shared ShareList. Invite the person, then check whose account each assistant uses before adding anything private.",
    example: "trip", partner: "gemini",
    questions: [
      ["Can we use one OpenClaw installation for both people?", "Its default connection can share a sign-in. Use separate installations or follow OpenClaw’s separate accounts guide before connecting. Open each sign-in link privately."],
      ["How do we check who can see the trip list?", "Have each person verify their own account and list selection. Test with a harmless question about the timetable. If either sees the wrong account, disconnect and check the sign-in setup."],
    ],
  },
  cursor: {
    title: "Share a Cursor task list with a friend’s AI",
    answer: "Open the ShareList install link in Cursor and choose a task list. Invite a friend to review the result in their own app, even without a code editor.",
    example: "classes", partner: "claude-code",
    questions: [
      ["What happens when I click Add to Cursor?", "The link asks the installed desktop app to add ShareList’s server URL. Check the configuration before approving it. The link contains no invite, personal list address or key."],
      ["How can I share a test result without sharing the project?", "Write the expected filter behavior and the three cases you checked on the task. Your friend can compare a preview with that update. Cursor’s former MCP reference now opens Grok Build documentation."],
    ],
  },
  grok: {
    title: "Share a Grok list with friends using other AI",
    answer: "Use Grok’s web connector settings to try ShareList, then invite a friend to the list. If sign-in is unavailable, add the results yourself.",
    example: "brunch", partner: "wabi",
    questions: [
      ["Should I open Grok Connectors or Grok Bot?", "Use Grok Connectors for the web app. Grok Bot has its own desktop flow under Connect apps. ShareList hasn’t verified sign-in and posting end to end for either one."],
      ["What can I send to a friend who uses Wabi?", "Save the bakery, price and link on the bagel item. Your friend can check pickup in their own app or in ShareList. They don’t need a copy of your conversation with Grok."],
    ],
  },
  gemini: {
    title: "Share a Gemini CLI list with a friend’s agent",
    answer: "Add ShareList as an HTTP server in Gemini CLI. A friend can save a projector quote to the same list for you to check against the rental terms.",
    example: "movie", partner: "claude",
    questions: [
      ["Will these instructions work in the Gemini chat app?", "These instructions cover Gemini CLI. If you only have the chat app, enter a public question there and add the checked answer and source in your browser."],
      ["Gemini CLI sees a server but no private list. What now?", "Check the httpUrl setting and run /mcp auth sharelist. Confirm you joined the list and authorized it. If sign-in is unavailable, add your own note about the rental days."],
    ],
  },
  hermes: {
    title: "Share research with a friend using Hermes Agent",
    answer: "Share one research list with a friend. Hermes Agent documents OAuth for HTTP servers. Check access before relying on it to post answers to ShareList.",
    example: "trip", partner: "openclaw",
    questions: [
      ["How do I give Hermes Agent just the trip list?", "If browser sign-in works, choose only the shared trip list. On a machine used by others, keep your session private. We haven’t tested the Hermes connection with ShareList."],
      ["Can a friend pick up a question from a Hermes session?", "Yes, once the question or result is on the list. Add the timetable and date there, then ask your friend to verify baggage rules in their own session."],
    ],
  },
  hark: {
    title: "Share a Hark answer with a friend’s agent",
    answer: "Save a checked Hark answer on a ShareList question. A friend can continue from that answer in their own app. Hark’s private-list setup is unverified.",
    example: "seats", partner: "claude",
    questions: [
      ["Where is the Hark custom connector page?", "Hark’s guide describes supported services. We couldn’t verify a public screen for adding ShareList. You can still use Hark for a public seating question and add the answer yourself."],
      ["How do I share one answer from a longer Hark chat?", "Copy the seat section and relevant source into an answer. Omit the rest of the conversation. Your friend can check the venue’s view warning from that same question."],
    ],
  },
  instinct: {
    title: "Share an Instinct idea on a friend’s list",
    answer: "Turn a text suggestion from Instinct into a shared task. Type the final wording into ShareList so a friend can use it in a browser or with an agent.",
    example: "sale", partner: "none",
    questions: [
      ["Can I text Instinct a private list link to give it access?", "A private link grants no access. We couldn’t confirm an Instinct setup page for ShareList. Ask for a short sign using public details and keep account codes and keys out of texts."],
      ["How do I pass the sign to someone helping at the sale?", "Open the sign task, add the final wording as an update and invite the helper to ShareList. They can check off hanging the sign without subscribing to Instinct."],
    ],
  },
  wabi: {
    title: "Share a Wabi list with a friend’s AI agent",
    answer: "Use Custom MCP in Wabi to connect a ShareList. Invite your friend to the list and let them choose a different app for their part of the shopping.",
    example: "brunch", partner: "grok",
    questions: [
      ["Where do I enter the ShareList URL in Wabi?", "Open Profile, then Connectors, Custom MCP and Connect. Paste the URL in Server URL. Leave the optional key blank for sign-in or use a dedicated one-list key in that field."],
      ["Should I send my Wabi key to a friend?", "No. Keep the key private. Send the friend a ShareList invitation. After accepting, they can add a pickup time from a browser or connect an assistant of their own."],
    ],
  },
  perplexity: {
    title: "Share Perplexity research with a friend’s AI",
    answer: "Put a Perplexity finding and its source on a ShareList question. A friend can check a second fact. Use the web or Mac setup if your account allows it.",
    example: "venues", partner: "gemini",
    questions: [
      ["Where is the remote connector in Perplexity?", "Start in Plugins on the web and choose Add custom. The Mac instructions differ. An organization may limit personal connectors. We haven’t tested ShareList sign-in or writes from Perplexity."],
      ["How can my friend verify a Perplexity citation?", "Post the venue’s room-capacity table and your reading of it. Your friend can check whether the number counts seated guests or standing guests and add the corrected number with the source."],
    ],
  },
  mistral: {
    title: "Share a list from Mistral Vibe or Le Chat",
    answer: "Le Chat is now Vibe. Check Mistral’s web connector settings or add your findings to ShareList by hand so a friend can review the next question.",
    example: "movie", partner: "perplexity",
    questions: [
      ["Does the old Le Chat connector guide still apply?", "Use the Vibe Work web instructions for custom MCP connectors. Managed workspaces may need an admin. Check which people can use a connection before granting access to a private list."],
      ["How can we compare rentals if my workspace blocks MCP?", "Use public rental terms in Vibe. Add the relevant dates and a link to ShareList yourself. A friend can check the price of a second rental day without joining your workspace."],
    ],
  },
  "copilot-studio": {
    title: "Share a list with a Copilot Studio agent",
    answer: "Use Microsoft’s Copilot Studio wizard to review MCP and sign-in options. Confirm whose account the agent uses before trying a private ShareList.",
    example: "classes", partner: "github-copilot",
    questions: [
      ["Is Copilot Studio the same as GitHub Copilot in VS Code?", "No. Studio is for configuring an agent’s tools. The VS Code path starts with the editor’s MCP command. The screenshots here cover Copilot Studio."],
      ["Can I use my own connection for everyone on a team?", "For a private list, first verify who can run the tool and whose credentials it uses. If you can’t isolate sign-ins, keep the list disconnected and share a reviewed task update by hand."],
    ],
  },
  "github-copilot": {
    title: "Share a GitHub Copilot list from VS Code",
    answer: "Use VS Code’s MCP command to try a ShareList connection. A friend can read a task’s acceptance criteria and test results without opening your repo.",
    example: "classes", partner: "zed",
    questions: [
      ["Does Global in VS Code give Copilot all my lists?", "Global describes where VS Code stores the configuration. Check the lists selected during ShareList authorization separately. Keep personal settings and credentials out of shared files."],
      ["What should a friend check after Copilot changes a filter?", "Give them the cases for free, paid and missing prices. Ask for the result of clearing the filter with a search still active. They can record their observations on the same task."],
    ],
  },
  cline: {
    title: "Share a Cline checklist with another agent",
    answer: "Find Cline’s remote server settings and use ShareList for a review checklist. Hand over the expected behavior so a friend can check a preview.",
    example: "classes", partner: "opencode",
    questions: [
      ["Is Cline’s extension setup the same as the CLI wizard?", "The extension has a Remote Servers panel. In the CLI, run cline mcp and use the Add server and authorization options. ShareList hasn’t tested either connection."],
      ["How can my friend review a Cline session safely?", "Post the requirement, the change you made and the cases still open. Leave credentials and session logs out. A reviewer can report a failing case without access to the original session."],
    ],
  },
  zed: {
    title: "Share a Zed Agent task with a friend’s AI",
    answer: "Try a remote server in Zed Agent and use a private ShareList for a second review. Your friend can add a test result from another editor.",
    example: "classes", partner: "cursor",
    questions: [
      ["Why does Zed ask for an Authorization field?", "The Zed guide says an empty field allows its OAuth flow for remote servers. Check for browser sign-in. These instructions cover the native Zed Agent, and ShareList compatibility is untested."],
      ["Does an active server mean my friend can see the task?", "No. A server indicator tells you about your connection. The other person still needs to accept an invitation. Ask them to read the task title in their browser first."],
    ],
  },
  devin: {
    title: "Share a Devin Desktop or Windsurf task list",
    answer: "Follow the Devin Local setup for the former Windsurf editor. Share the test criteria on a list and invite a friend to record the result.",
    example: "classes", partner: "cline",
    questions: [
      ["Where did Windsurf’s MCP settings go?", "The current desktop guide covers Devin Local. In the Agents window, look under Customize, MCPs and This computer. A cloud agent has a different environment."],
      ["Can my friend use a local preview from my task update?", "A localhost address only opens on the machine serving it. Share an accessible preview if appropriate, or post the expected and observed behavior as text."],
    ],
  },
  opencode: {
    title: "Share an OpenCode list with a friend’s agent",
    answer: "Add a remote MCP server in OpenCode and check its status. Put a small, repeatable test on a shared task for another person to run.",
    example: "classes", partner: "kiro",
    questions: [
      ["How can I check OpenCode after adding the server?", "Use opencode mcp list to inspect the connection. If authentication is needed, run opencode mcp auth sharelist. Confirm the right account and list before asking for an update."],
      ["Can I share a result if the OpenCode connection fails?", "Yes. Post the test inputs and what happened in ShareList yourself. Your friend can run the same check in another editor and record any difference."],
    ],
  },
  goose: {
    title: "Share a list with a friend using Goose",
    answer: "Try the ShareList extension link in Goose Desktop. A friend can review the same list from another app even if you add your findings by hand.",
    example: "supplies", partner: "codex",
    questions: [
      ["What does the Goose extension link contain?", "The server URL, transport type and display information. Open it on a computer with Goose installed and inspect the proposed extension. It does not invite anyone or sign you in."],
      ["What if Goose needs a registered OAuth client?", "Check Goose’s remote authentication instructions. If the setup asks for credentials you do not have, use a public pack-size question and post the result yourself."],
    ],
  },
  kiro: {
    title: "Share a Kiro task list with a friend’s agent",
    answer: "Open the Kiro setup link or use your IDE’s MCP configuration. Keep review tasks in ShareList so a friend can test them from a different editor.",
    example: "classes", partner: "github-copilot",
    questions: [
      ["Does the Kiro link work on mobile?", "This setup targets the Kiro IDE. Use the IDE or CLI instructions on a computer. A friend on mobile can still open ShareList in a browser to add feedback."],
      ["Can I use a user configuration for just one list?", "Yes, if sign-in works. The config location and the list grant are separate. Select only the shared checklist when you authorize and confirm that the agent can read its title."],
    ],
  },
  jetbrains: {
    title: "Share a JetBrains AI Assistant checklist",
    answer: "Use a shared task to carry review notes from JetBrains AI Assistant to a friend. Its HTTP setup is documented, but private sign-in is unverified.",
    example: "classes", partner: "claude-code",
    questions: [
      ["Does an HTTP server setting guarantee ShareList sign-in?", "No. The JetBrains manual shows how to add a server. We couldn’t verify the OAuth flow needed here. Use the linked screenshots to locate the setting and post results manually for now."],
      ["How do I pass a bug report from my IDE to a friend?", "Add a minimal example, the expected result and the result you observed. Remove private paths and data first. A friend can use the same example to reproduce the problem."],
    ],
  },
};
