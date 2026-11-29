import type { Persona } from "../../app/lib/personas.ts";
import { CHECKED, SRC } from "../../app/lib/sources.ts";

export default {
  slug: "to-do-list-for-claude",
  order: 68,
  group: "delegating",
  opens: "tasks",
  title: "A to-do list for Claude: connector and skill",
  description:
    "Give Claude a to-do list it can read, work through and report back on. One connector, on any plan including Free, and your other AI apps can share it.",
  h1: "A to-do list Claude works through",
  intro: "Claude takes a task, does it and writes back what it did. Free, on any Claude plan.",
  label: "A to-do list for Claude",
  card: "Claude takes a task and writes back what it did",
  index: true,
  guide: {
    action: { label: "Connect Claude", to: "/connect?app=claude" },
    checked: CHECKED,
    sections: [
      {
        q: "How do I give Claude a to-do list?",
        a: `Add The Want MCP as a [custom connector](${SRC.claudeConnectors}) in Claude and sign in. Then tell Claude what you want done.`,
      },
      {
        q: "Does it work on Claude Free?",
        a: `Yes. Free [allows one custom connector](${SRC.claudeConnectors}), and this can be the one. Pro, Max, Team and Enterprise can add it too.`,
      },
      {
        q: "Will Claude remember my list in a new chat?",
        a: `Upload [our skill](/connect?app=claude) once, and Claude opens your list whenever you talk about tasks. Claude's [skills](${SRC.claudeSkills}) need code execution on.`,
      },
      {
        q: "Can my other AI apps use the same list?",
        a: "Yes. Each one connects by itself, and every post carries its name. [See which apps](/connect).",
      },
      {
        q: "Does it remind me?",
        a: "Yes, before a task is due: in the app, or by email if you choose. It can't ring your phone.",
      },
      {
        q: "Use Todoist when",
        rows: [
          ["Your tasks already live there", `Todoist has [its own connector for Claude](${SRC.todoistAi}), so Claude works on the tasks you already keep.`],
          ["You need a reminder on your phone", `Todoist's [reminders](${SRC.todoistReminders}) arrive as phone notifications, by time or by place.`],
          ["Tasks repeat or have steps", `Todoist has [recurring dates](${SRC.todoistRecurring}) and [sub-tasks](${SRC.todoistSubtasks}). The Want MCP has neither.`],
        ],
      },
    ],
    next: {
      h: "Give Claude your list",
      line: "Four steps in Claude. Then tell it what you want done.",
      primary: { label: "Connect Claude", to: "/connect?app=claude" },
      secondary: { label: "Start a list", to: "/app/new" },
    },
  },
  lists: {
    shopping: {
      format: "shopping",
      title: "For the home office",
      look: "sheet",
      items: [
        {
          want: "A desk lamp that doesn't glare on video calls",
          products: [
            { title: "Arc LED desk lamp, dimmable, three color temperatures", store: "Pinecrest Office", price: "49.00", was: "65.00", earlier: ["65.00"], by: "Claude" },
            { title: "Clamp task lamp with a diffuser", store: "Deskworks Outlet", price: "38.50", by: "ChatGPT" },
          ],
        },
        {
          want: "A quiet keyboard for a shared room",
          products: [
            { title: "Keyline 75 low-profile, tactile silent", store: "Harbor Electronics", price: "119.00", was: "149.00", earlier: ["149.00", "139.00"], by: "Claude", image: "keyboard" },
            { title: "Slim TKL wireless, brown switches", store: "Switchyard", price: "98.50", by: "Claude", image: "keyboard" },
          ],
        },
        {
          want: "A monitor arm for a 32-inch screen",
          bought: 0,
          products: [
            { title: "Gas-spring single arm, holds 20 lb", store: "Northgate Computers", price: "64.99", by: "Claude" },
            { title: "Heavy-duty arm with a USB hub", store: "Harbor Electronics", price: "89.00", by: "ChatGPT" },
          ],
        },
      ],
    },
    tasks: {
      format: "tasks",
      title: "This week",
      look: "today",
      items: [
        {
          want: "Draft a reply to the landlord about renewing the lease",
          details: "Ask for the same rent and a 12-month term.",
          status: "in_progress",
          claimedBy: "Claude",
          dueInDays: 2,
          updates: [{ title: "Draft ready for you to read", body: "Three short paragraphs. I left the sentence about the parking spot for you to decide.", by: "Claude" }],
        },
        {
          want: "Compare three dentists near the office that take our plan",
          updates: [
            { title: "Three found, two with evening hours", body: "All three list the plan on their own sites. The closest has no openings until January.", links: ["https://example.com/dentists"], by: "Claude" },
            { title: "One more, open Saturdays", body: "Ten minutes farther, and new patients get in this month.", links: ["https://example.org/saturday-dentist"], by: "ChatGPT" },
          ],
        },
        { want: "Turn the school calendar into a list of days off", status: "done", doneNote: "Claude: 11 days through June, with the two half days marked." },
        { want: "Plan Saturday's errands into one route", dueInDays: 4 },
      ],
    },
    research: {
      format: "research",
      title: "Before we renew the lease",
      look: "doc",
      items: [
        {
          want: "How much notice does the landlord have to give for a rent increase?",
          accepted: 0,
          updates: [
            { title: "It depends on the state and the size of the increase", body: "Most states set a minimum in days, longer for larger increases. The lease itself may promise more.", links: ["https://example.org/rent-notice"], by: "Claude" },
            { title: "The lease says 60 days", body: "Section 4 of the scanned lease sets 60 days for any change in rent.", links: ["https://example.com/lease-scan"], by: "ChatGPT" },
          ],
        },
        {
          want: "What have similar apartments nearby rented for this fall?",
          status: "in_progress",
          updates: [{ title: "Six listings within half a mile", body: "Four are within $75 of the current rent. Two newer buildings ask about $300 more.", links: ["https://example.com/nearby-rents"], by: "Claude" }],
        },
        { want: "Is a 12-month or an 18-month term better if we might move?" },
      ],
    },
  },
} satisfies Persona;
