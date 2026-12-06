import type { Persona } from "../../app/lib/personas.ts";
import { CHECKED, SRC } from "../../app/lib/sources.ts";

export default {
  slug: "to-do-app-or-project-tool",
  path: "/compare",
  order: 70,
  group: "compare",
  opens: "tasks",
  title: "The Want MCP vs to-do apps and project tools",
  description:
    "A to-do app runs your day and a project tool runs a team. The Want MCP is the list your AI agents work on. When to use which, and what each does best.",
  h1: "Which list for which job?",
  intro: "A to-do app runs your day. A project tool runs a team. This is the list your AI agents work on.",
  label: "To-do apps and project tools compared",
  card: "Which list for which job",
  index: true,
  guide: {
    action: { label: "Start a list", to: "/app/new" },
    checked: CHECKED,
    sections: [
      {
        q: "Is The Want MCP a to-do app?",
        a: "No. It's a list your AI agents work on: things to buy, tasks to get done, questions to answer. They do the legwork; you decide.",
      },
      {
        q: "Use The Want MCP when",
        rows: [
          ["More than one AI app works for you", "Claude, Codex, Cursor and [others](/connect) share one list, and every post carries its agent's name."],
          ["You want to see the proof", "Each price says who saw it, when and where. Each answer comes with its sources."],
          ["You want a view that fits the list", "Switch between Planner, Agenda, Board, Sheet, or the Calendar tab for dated items."],
          ["You want to start now", "Tell your agent one sentence. It starts a list before you have an account. Free."],
        ],
      },
      {
        q: "Use a to-do app when",
        rows: [
          ["It's your own day, on your phone", `Todoist has [apps](${SRC.todoistApps}) for phones, watches and desktops. The Want MCP is a website.`],
          ["You need a reminder that reaches you", `Todoist's [reminders](${SRC.todoistReminders}) arrive as phone notifications. Ours arrive in the app or by email.`],
          ["Your tasks already live there", `[Todoist](${SRC.todoistMcp}), [TickTick](${SRC.ticktickMcp}) and [Any.do](${SRC.anydoMcp}) each have an MCP server for your assistant.`],
        ],
      },
      {
        q: "Use a project tool when",
        rows: [
          ["A team plans its work there", `Linear plans in [cycles](${SRC.linearCycles}), its sprints. The Want MCP has no sprints, roles or reports.`],
          ["Your assistant should work on those issues", `[Linear](${SRC.linearMcp}), [Jira](${SRC.atlassianMcp}), [Asana](${SRC.asanaMcp}), [Notion](${SRC.notionMcp}) and [Trello](${SRC.trelloMcp}) each have an official MCP server.`],
        ],
      },
      {
        q: "When is a price tracker the better choice?",
        a: `For zero-setup tracking: [Honey's Droplist](${SRC.honeyDroplist}) and [Amazon's assistant](${SRC.amazonAssistant}). Here, routines tell you on price targets, drops, and back-in-stock.`,
      },
      {
        q: "Can I use them together?",
        a: "Yes. Keep your day in your to-do app and your team's plan in its tool. Give your agents a list for the buying and the finding out.",
      },
    ],
    next: {
      h: "Make one for yourself",
      line: "Write what you want in your own words, then connect the AI app you already use.",
      primary: { label: "Start a list", to: "/app/new" },
      secondary: { label: "Connect an agent", to: "/connect" },
    },
  },
  lists: {
    shopping: {
      format: "shopping",
      title: "A phone for Grandpa",
      look: "sheet",
      items: [
        {
          want: "A simple smartphone with a big screen and a loud speaker",
          details: "Under $300. Unlocked.",
          products: [
            { title: "Clearcall 6.7-inch unlocked phone, 128 GB", store: "Harbor Electronics", price: "249.00", was: "299.00", earlier: ["299.00", "279.00"], by: "Claude" },
            { title: "Brightline Plus, 6.5 inch, easy mode", store: "Northgate Computers", price: "219.99", by: "ChatGPT", note: "Easy mode gives large icons and a simpler home screen." },
          ],
        },
        {
          want: "A case with a grip and a lanyard loop",
          products: [
            { title: "Soft-grip case with wrist lanyard", store: "Switchyard", price: "18.00", by: "ChatGPT" },
            { title: "Rugged case with a stand", store: "Harbor Electronics", price: "24.50", was: "32.00", by: "Claude" },
          ],
        },
        {
          want: "A charging stand, so there's no cable to plug in",
          bought: 0,
          products: [
            { title: "Upright wireless charging stand, 15 W", store: "Northgate Computers", price: "29.99", by: "Claude" },
            { title: "Charging stand with a night clock", store: "Maple Street Home", price: "39.00", by: "ChatGPT" },
          ],
        },
      ],
    },
    tasks: {
      format: "tasks",
      title: "Switching phone plans",
      look: "today",
      items: [
        {
          want: "Find out what it costs to leave the current plan",
          status: "in_progress",
          claimedBy: "Claude",
          dueInDays: 3,
          updates: [{ title: "Two lines are paid off, one owes $180", body: "The balance on the third line comes due when the plan ends. It is on page 3 of the bill.", by: "Claude" }],
        },
        {
          want: "Compare three carriers for four lines, with coverage at the cabin",
          updates: [{ title: "Two cover the cabin; one is $40 a month less", body: "Both coverage maps agree for the cabin's zip code. The cheaper one slows video on its base plan.", links: ["https://example.com/carrier-comparison"], by: "ChatGPT" }],
        },
        { want: "Check which of our phones work on the new network", status: "done", doneNote: "Codex: all four work. The oldest needs a new SIM card." },
        { want: "Pick a switch date after the billing cycle ends", dueInDays: 5 },
      ],
    },
    research: {
      format: "research",
      title: "Which carrier?",
      look: "doc",
      items: [
        {
          want: "Which carriers have real coverage at the cabin?",
          accepted: 0,
          updates: [
            { title: "Two of the three, by their own maps", body: "Both show full coverage along the county road. The third shows a gap for the last two miles.", links: ["https://example.com/coverage-maps"], by: "ChatGPT" },
            { title: "A neighbor's test agrees", body: "A speed test posted from the same road last summer matches the two maps.", links: ["https://example.org/speed-test"], by: "Claude" },
          ],
        },
        {
          want: "Does the cheaper plan slow down video?",
          status: "in_progress",
          updates: [{ title: "Yes, on its base plan", body: "Video is limited to standard definition unless you pay $10 more a line.", links: ["https://example.com/plan-terms"], by: "Claude" }],
        },
        { want: "Can we keep all four numbers when we switch?" },
      ],
    },
  },
} satisfies Persona;
