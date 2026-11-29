/**
 * The pages of other products that the guides (Persona.guide) rest on. Every one was opened and read on CHECKED, and a
 * guide says only what the page it links to says. Re-check them together: change a fact here and in the guide that
 * uses it, then move CHECKED. What could not be read on a product's own page is not here, and not on any guide.
 */
export const CHECKED = "28 Nov 2026";

export const SRC = {
  // Anthropic
  claudeConnectors: "https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp",
  claudeSkills: "https://support.claude.com/en/articles/12512180-using-skills-in-claude",
  claudeScheduled: "https://support.claude.com/en/articles/13854387-schedule-recurring-tasks-in-cowork",
  claudeCodeTeams: "https://code.claude.com/docs/en/agent-teams",
  // OpenAI
  chatgptScheduled: "https://help.openai.com/en/articles/10291617-scheduled-tasks-in-chatgpt",
  chatgptCustomMcp: "https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt",
  // Todoist
  todoistAi: "https://www.todoist.com/ai-tools",
  todoistMcp: "https://www.todoist.com/help/articles/connect-todoist-to-an-ai-assistant-xMSzFfHng",
  todoistPricing: "https://www.todoist.com/pricing",
  todoistApps: "https://www.todoist.com/downloads",
  todoistRecurring: "https://www.todoist.com/help/articles/introduction-to-recurring-dates-YUYVJJAV",
  todoistReminders: "https://www.todoist.com/help/articles/introduction-to-reminders-9PezfU",
  todoistSubtasks: "https://www.todoist.com/help/articles/introduction-to-sub-tasks-kMamDo",
  // Other to-do apps
  ticktickMcp: "https://help.ticktick.com/articles/7438129581631995904",
  anydoMcp: "https://www.any.do/developers",
  // Project tools and trackers
  linearMcp: "https://linear.app/docs/mcp",
  linearCycles: "https://linear.app/docs/use-cycles",
  atlassianMcp: "https://support.atlassian.com/atlassian-rovo-mcp-server/docs/getting-started-with-the-atlassian-remote-mcp-server/",
  asanaMcp: "https://developers.asana.com/docs/using-asanas-mcp-server",
  notionMcp: "https://developers.notion.com/docs/mcp",
  trelloMcp: "https://support.atlassian.com/trello/docs/connect-trello-to-ai-assistants-with-trello-mcp/",
  beads: "https://github.com/gastownhall/beads",
  // Price watchers and stores
  honeyDroplist: "https://help.joinhoney.com/article/79-what-is-droplist",
  honeyStores: "https://www.joinhoney.com/features/droplist",
  amazonAssistant: "https://www.aboutamazon.com/news/retail/alexa-for-shopping-ai-assistant",
  googleCheckout: "https://support.google.com/googlepay/answer/16421147?hl=en",
} as const;
