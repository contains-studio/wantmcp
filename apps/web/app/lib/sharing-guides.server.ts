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
  answer: "Invite a friend to your list. You can ask your AI app to find a bakery, then your friend can use theirs to check when it opens.",
  questions: [
    ["Can my friend’s AI work on my list?", "Yes, if their app works with ShareList. Invite your friend by email. Once they join, they can connect their app and choose the list. Sending the list link alone won’t let them in."],
    ["Can we both use the same AI app?", "Yes. Sign in separately and each pick the same list. To see whose assistant is whose, open the people and agents at the top of the list."],
    ["Can I use two AI apps on my own?", "Yes. Connect both apps to your ShareList account. Ask one to save a bakery and its prices on the list. Then ask the other to check the bakery’s hours."],
    ["Can my friend help without using AI?", "Yes. They can accept the invite, open the list on their phone or computer and add ideas, leave comments or check things off."],
    ["Do our AI apps talk to each other?", "They can read what you save on the list. Your chats stay separate. When the first app adds a price or a link, ask the other one to check it."],
    ["How do I stop sharing?", "Open Settings on the list. Under Agents, you can disconnect an app. Under Sharing, the owner can cancel an invite or remove a person and their apps. What they already added stays on the list."],
  ] as Guide["questions"],
};

/** Each single-app guide links to the matching two-app guides and the planner. */
export const GUIDES: Record<NamedApp, Guide> = {
  chatgpt: {
    title: "Share a ChatGPT list with a friend’s AI",
    answer: "Ask ChatGPT to save a few workshop spaces on your list. Invite a friend and they can use their own app to check what each room costs.",
    example: "venues", partner: "claude",
    questions: [
      ["Can I share a few ideas without sharing my ChatGPT chat?", "Yes. Save the places you like and their links on the list. Your friend can look up the prices without reading the rest of your chat."],
      ["Why don’t I see Add custom MCP server in ChatGPT?", "Check your plan and ask who can add plugins at work. OpenAI lists full support on the web for Business, Enterprise and Edu. If you can’t add ShareList, paste your answer and its source into the list yourself."],
    ],
  },
  codex: {
    title: "Share a list between Codex and a friend’s agent",
    answer: "Ask Codex to check a page for free classes. Put what you find on a ShareList task so a friend can try the same steps in Grok Build.",
    example: "classes", partner: "cursor",
    questions: [
      ["Does my friend need to open my Codex project?", "They can read the steps on the list and try them on a page you share. They’ll need separate access to run the code themselves."],
      ["Which account do I use for codex mcp login?", "Open the sign-in link on your own device. Check that you’re using the ShareList account that owns the list or accepted the invite."],
    ],
  },
  claude: {
    title: "Share a Claude list with another Claude user",
    answer: "Looking for concert tickets together? Ask Claude to find seats in your budget. Your friend can use their own Claude to check the view from that row.",
    example: "seats", partner: "claude",
    questions: [
      ["How do we know whose Claude found the seats?", "Open the people and agents at the top of the list to see who connected each app. Ask each Claude to save the section, row and link so you can compare the same seats."],
      ["Do we each need to connect Claude?", "Yes. Your friend accepts the invite and connects Claude from their own account. At work, an owner may need to add the connector before you can use it."],
    ],
  },
  "claude-code": {
    title: "Share a Claude Code task list with a friend",
    answer: "Use Claude Code to check a box labeled “Free only” on a class page. Add what happened to your list so a friend can try it too.",
    example: "classes", partner: "chatgpt",
    questions: [
      ["Do I need to add ShareList again if I use Claude?", "Type /mcp in Claude Code. If you’re using the same Claude account, ShareList may already be there. Check which list it can open before adding it again."],
      ["What should I put on the task for my friend?", "Say which box you checked and which classes you saw. Include a preview link if your friend can open it. Leave out passwords, private files and sign-in codes."],
    ],
  },
  "grok-bot": {
    title: "Share a checklist with a Grok Bot user",
    answer: "Use Grok Bot to write a yard sale sign. Save the wording on your list so a friend can print it. If Grok Bot can’t save it, paste it in yourself.",
    example: "sale", partner: "none",
    questions: [
      ["Can I send a link to install ShareList in Grok Bot?", "Grok Bot offers install links for some plugins. We couldn’t find one for custom connections like ShareList. Send your friend the setup steps and invite them to the list."],
      ["Does my friend need Grok Bot to help with the sale?", "No. They can read the sign on the shared task in a browser. Once they put it up, they can check that task off."],
    ],
  },
  muse: {
    title: "Share ideas from Muse on a friend’s list",
    answer: "Ask Muse to find a deal on art supplies. Paste the price and pack size into ShareList so your friend can check how much the whole class needs.",
    example: "supplies", partner: "codex",
    questions: [
      ["Can Muse add things to my private list?", "We couldn’t confirm that Muse can connect to ShareList. Ask about public prices and paste the answer into your list. Keep your sign-in details private."],
      ["What does my friend need to check the cost?", "Save the store link, the price and how many sheets are in a pack. Your friend can then ask their app how many packs to buy for 24 kids."],
    ],
  },
  openclaw: {
    title: "Share a list with a friend using OpenClaw",
    answer: "Planning a train trip? Save two departure times on your list. Before either of you uses OpenClaw, check that you each have your own sign-in.",
    example: "trip", partner: "gemini",
    questions: [
      ["Can two people use the same copy of OpenClaw?", "OpenClaw can use one sign-in for both of you by default. Use separate copies or follow the guide to set up separate accounts first. Open your own sign-in link in private."],
      ["How can we tell which account OpenClaw is using?", "Check the name on each account and the list you picked. Try asking for the train times. If you see the wrong account, disconnect it before you add anything private."],
    ],
  },
  cursor: {
    title: "Share a Grok Build task list with a friend’s AI",
    answer: "Found a bug while working in Grok Build? Put the steps on a shared task. A friend can check the page and tell you what they see.",
    example: "classes", partner: "claude-code",
    questions: [
      ["What happens when I click Add to Grok Build?", "Grok Build opens on your computer and asks to add ShareList. Check the server address before you approve. The link contains no invite, password or private list address."],
      ["Can a friend check a bug without opening my project?", "Yes. Share a preview they can open. Ask them to check “Free only” and tell you if they still see a $12 class. They can add the answer to the task."],
    ],
  },
  grok: {
    title: "Share a Grok list with friends using other AI",
    answer: "Try connecting Grok on the web. Ask it to find a bakery for brunch. If Grok can’t open your list, paste the bakery link in for your friend.",
    example: "brunch", partner: "wabi",
    questions: [
      ["Do I want Grok Connectors or Grok Bot?", "Open Grok Connectors if you’re on the web. In Grok Bot on your computer, open Connect apps. We haven’t tested signing in and saving an answer in either one."],
      ["How can a friend who uses Wabi check the bakery?", "Save the bakery name, price and link on the bagel item. Your friend can check when the order will be ready and add the time in Wabi or their browser."],
    ],
  },
  gemini: {
    title: "Share a Gemini CLI list with a friend’s agent",
    answer: "Ask a friend to save a projector rental price on your movie night list. Use Gemini CLI to check if the shop charges extra for Sunday.",
    example: "movie", partner: "claude",
    questions: [
      ["Can I do this in the Gemini chat app?", "These steps are for Gemini CLI, which runs in your terminal. In the chat app, you can ask about public rental prices and paste the answer and link into the list yourself."],
      ["Gemini CLI shows ShareList. Where’s my private list?", "Check the address in httpUrl and run /mcp auth sharelist. Make sure you’ve joined the list and picked it when you signed in. If that doesn’t work, add the rental details in your browser."],
    ],
  },
  hermes: {
    title: "Share research with a friend using Hermes Agent",
    answer: "Planning a train trip with a friend? Save two trains and their times in ShareList. Try Hermes Agent to check how many bags you can bring.",
    example: "trip", partner: "openclaw",
    questions: [
      ["Can I let Hermes Agent see just the trip list?", "We haven’t tested ShareList with Hermes Agent yet. If you can sign in through your browser, pick just the trip list. Sign out when you’re done on a shared computer."],
      ["How can a friend pick up where I left off in Hermes?", "Put the travel date and a link to the train schedule on the list. Your friend can open that link and check the bag rules. They won’t need your chat."],
    ],
  },
  hark: {
    title: "Share a Hark answer with a friend’s agent",
    answer: "Ask Hark about the view from a concert seat. Paste the answer and a link into ShareList so your friend can check it before you buy tickets.",
    example: "seats", partner: "claude",
    questions: [
      ["Can I add ShareList to Hark?", "We couldn’t find a setting to add ShareList in Hark’s guide. For now, ask about public information and paste what you find into the list yourself."],
      ["What should I copy from my chat with Hark?", "Save the section, the row and the link to the seating chart. Your friend can check whether a railing blocks the view. The rest of the chat can stay private."],
    ],
  },
  instinct: {
    title: "Share an Instinct idea on a friend’s list",
    answer: "Ask Instinct to write a short yard sale sign. Paste your favorite version into ShareList so a friend can print it and check off that task.",
    example: "sale", partner: "none",
    questions: [
      ["Can I text Instinct a link to my private list?", "The link alone won’t open the list. We couldn’t confirm that Instinct can connect to ShareList. Use public details in your text and keep passwords and sign-in codes to yourself."],
      ["Does my friend need Instinct to help with the sign?", "No. Invite them to the list and put the wording on the sign task. They can open it on their phone and check it off once the sign is up."],
    ],
  },
  wabi: {
    title: "Share a Wabi list with a friend’s AI agent",
    answer: "Use Wabi to open your brunch list. Invite a friend to find bagels with their own app. Once they add a bakery, you can check the pickup time.",
    example: "brunch", partner: "grok",
    questions: [
      ["Where do I paste the ShareList address in Wabi?", "Open Profile, then Connectors. Choose Custom MCP and tap Connect. Paste the address in Server URL. Leave the key blank to sign in, or use a key for just this list."],
      ["Should I send my Wabi key to my friend?", "No. Keep the key to yourself. Invite your friend to the list by email. Once they join, they can add the bakery in a browser or connect their own app."],
    ],
  },
  perplexity: {
    title: "Share Perplexity research with a friend’s AI",
    answer: "Ask Perplexity which workshop rooms seat 36. Save the seating chart on the list so your friend can check if everyone gets a spot at a table.",
    example: "venues", partner: "gemini",
    questions: [
      ["Where can I add ShareList in Perplexity?", "Open Plugins on the web and choose Add custom. On a Mac, use the Mac steps below. Work accounts may limit who can add apps. We haven’t tested signing in or saving to ShareList from Perplexity."],
      ["How can a friend check an answer from Perplexity?", "Save the room name, guest count and link to the venue’s chart. Ask your friend to check if the count is for people sitting at tables or standing."],
    ],
  },
  mistral: {
    title: "Share a list from Mistral Vibe or Le Chat",
    answer: "Using Mistral Vibe, formerly Le Chat? Save a projector rental quote on your movie night list. A friend can check what a second day would cost.",
    example: "movie", partner: "perplexity",
    questions: [
      ["Where did the Le Chat connector settings go?", "Follow the Vibe Work steps for adding a custom MCP connector on the web. At work you may need an admin’s help. Check who can use the connection before you give it access to a private list."],
      ["What if I can’t connect Vibe at work?", "Ask Vibe about the shop’s public rental terms. Paste the dates, price and link into ShareList yourself. Your friend can check the weekend rate without joining your workspace."],
    ],
  },
  "copilot-studio": {
    title: "Share a list with a Copilot Studio agent",
    answer: "Want your Copilot Studio agent to help with a class signup page? Check whose account it uses before you let it read a private task list.",
    example: "classes", partner: "github-copilot",
    questions: [
      ["Do these steps also work for GitHub Copilot in VS Code?", "Copilot Studio lets you choose tools for an agent. In VS Code, use the MCP command instead. The screenshots in this guide show Copilot Studio."],
      ["Can everyone on my team use one connection?", "First check who can run the tool and whose account they’ll be using. If people can’t sign in separately, keep the list private. Paste a short update into ShareList yourself."],
    ],
  },
  "github-copilot": {
    title: "Share a GitHub Copilot list from VS Code",
    answer: "Use GitHub Copilot in VS Code to fix a class search. Write the steps on your list so a friend can try them without opening your code.",
    example: "classes", partner: "zed",
    questions: [
      ["Does Global in VS Code give Copilot all my lists?", "No. Global tells VS Code where to save the settings. You choose which lists to share when you sign in to ShareList. Keep passwords and keys out of shared files."],
      ["What should I ask my friend to try on the class page?", "Ask them, “After you check ‘Free only,’ do you still see a $12 class?” Have them clear the box too. They can add what they saw to the task."],
    ],
  },
  cline: {
    title: "Share a Cline checklist with another agent",
    answer: "Use Cline to check the “Free only” box on your class page. Add the steps to a task and invite a friend to see if they get the same results.",
    example: "classes", partner: "opencode",
    questions: [
      ["Where do I add ShareList in Cline?", "In the extension, open Remote Servers. In a terminal, run cline mcp, choose Add server and follow the sign-in steps. We haven’t tested either connection with ShareList yet."],
      ["How much of my Cline chat should I share?", "Just put the steps on the list. Say what you changed, what worked and what your friend should try next. Keep passwords and chat logs private."],
    ],
  },
  zed: {
    title: "Share a Zed Agent task with a friend’s AI",
    answer: "Checking a class search with Zed Agent? Save the search you tried on a shared task. Your friend can try it too and add what they see.",
    example: "classes", partner: "cursor",
    questions: [
      ["What goes in the Authorization field in Zed?", "Zed says to leave it blank to sign in through a browser. These steps are for Zed’s built-in agent. We haven’t tested this sign-in with ShareList yet."],
      ["Zed says it’s connected. Can my friend see the list?", "They still need an invite. Send one from Sharing in the list’s Settings. Once they accept, ask them to open the task in a browser."],
    ],
  },
  devin: {
    title: "Share a Devin Desktop or Windsurf task list",
    answer: "Using Devin on your computer, formerly Windsurf? Put the steps for a bug on your list so a friend can try them on the class page.",
    example: "classes", partner: "cline",
    questions: [
      ["Where are the old Windsurf settings for MCP?", "In Devin Local, open the Agents window. Choose Customize, then MCPs, then This computer. A cloud agent has its own settings."],
      ["Can I send my friend a preview link that starts with localhost?", "That link only works on your computer. Use a preview your friend can open or add a note to the task about what you clicked and what you saw."],
    ],
  },
  opencode: {
    title: "Share an OpenCode list with a friend’s agent",
    answer: "Use OpenCode to check a search for free classes. Save the search and results on a shared task so a friend can try the same thing.",
    example: "classes", partner: "kiro",
    questions: [
      ["How can I tell if OpenCode connected?", "Run opencode mcp list. If you need to sign in, run opencode mcp auth sharelist. Check the account and the list name before you save anything."],
      ["What if OpenCode can’t save my answer?", "Paste what you searched for and the classes you saw into ShareList. A friend can repeat the search and add anything that looks different."],
    ],
  },
  goose: {
    title: "Share a list with a friend using Goose",
    answer: "Planning art supplies for 24 kids? Use Goose to find paper and glue. Save the pack sizes and prices so a friend can check the total.",
    example: "supplies", partner: "codex",
    questions: [
      ["What does the Goose extension link do?", "Open it on a computer with Goose installed. It shows the ShareList address and how Goose will connect. Check those details before you add it. You’ll still need to sign in and invite your friend."],
      ["What if Goose asks for a client ID I don’t have?", "Check the linked Goose sign-in guide. If you get stuck, ask about public store prices and paste what you find into your list by hand."],
    ],
  },
  kiro: {
    title: "Share a Kiro task list with a friend’s agent",
    answer: "Try adding ShareList to Kiro on your computer. Use a shared task to ask a friend to check the class search on their phone.",
    example: "classes", partner: "github-copilot",
    questions: [
      ["Can I open the Kiro setup link on my phone?", "Use a computer with Kiro installed to set it up. Your friend can open ShareList in a browser on their phone and add what they saw."],
      ["Can I give Kiro access to just the class checklist?", "If sign-in works, pick only that list in ShareList. Where you save Kiro’s settings doesn’t change which lists it can read. Ask Kiro to read back the list name."],
    ],
  },
  jetbrains: {
    title: "Share a JetBrains AI Assistant checklist",
    answer: "Found a bug with JetBrains AI Assistant? Add the steps to a ShareList task. Invite a friend to try it and tell you what happens.",
    example: "classes", partner: "claude-code",
    questions: [
      ["Can I sign in to ShareList from JetBrains AI Assistant?", "We haven’t confirmed that yet. The linked JetBrains screenshots show where you can add a server. If you can’t sign in, paste your notes into the list yourself."],
      ["What should I tell my friend about the bug?", "Write down what you clicked, what you thought would happen and what you saw instead. Leave out private details so your friend can try the steps with their own example."],
    ],
  },
};
