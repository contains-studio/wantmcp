import type { Persona } from "../../app/lib/personas.ts";
import { CHECKED, SRC } from "../../app/lib/sources.ts";

export default {
  slug: "sharelist-vs-todoist",
  path: "/compare/todoist",
  order: 71,
  group: "compare",
  opens: "tasks",
  title: "ShareList vs Todoist: when to use which",
  description:
    "Todoist is where you keep your tasks. ShareList is where your AI agents do work you can check. What each does best, what each costs, and using both.",
  h1: "Todoist or ShareList?",
  intro: "Plan your day in Todoist. Use ShareList to see the prices, answers and files your AI apps find.",
  label: "ShareList vs Todoist",
  card: "Daily tasks and help from AI apps",
  index: true,
  guide: {
    action: { label: "Start a list", to: "/app/new" },
    checked: CHECKED,
    sections: [
      {
        q: "Is ShareList a Todoist alternative?",
        a: "Not for running your own day: Todoist is better at that. It's the other choice for work you hand to AI agents and want to check.",
      },
      {
        q: "Use Todoist when",
        rows: [
          ["You plan your own day", `It has [recurring dates](${SRC.todoistRecurring}), [sub-tasks](${SRC.todoistSubtasks}) and [apps](${SRC.todoistApps}). Here: no recurring tasks; due-date reminders and restock routines cover some of it.`],
          ["You need a reminder on your phone", `Its [reminders](${SRC.todoistReminders}) come as phone notifications, by time or by place. Ours come in the app or by email.`],
          ["Your assistant should manage those tasks", `Todoist has [its own MCP server](${SRC.todoistMcp}) on every plan, and [connectors](${SRC.todoistAi}) for Claude and ChatGPT.`],
        ],
      },
      {
        q: "Use ShareList when",
        rows: [
          ["Several AI apps share the work", "Each one connects by itself, and every post carries its name: who took a task, who found a price."],
          ["You want prices, research or files on a task", "See who found each price and where an answer came from. Your apps can attach PDFs, images and spreadsheets to a list item."],
          ["You want Planner, Agenda, or Calendar", "Use Planner to see labels and task details in a side panel. You can also open Agenda or the Calendar tab alongside your tasks."],
          ["You haven't signed up for anything", "Your agent can start a list before you have an account. You keep it by confirming your email."],
        ],
      },
      {
        q: "What does each cost?",
        a: `Todoist's [Beginner plan](${SRC.todoistPricing}) is free, with 5 personal projects. Pro is $5 a month, billed yearly. ShareList is free, with no paid plan.`,
      },
      {
        q: "Can I use both?",
        a: "Yes. Keep your daily tasks in Todoist. Use ShareList to find prices and check answers with your AI apps.",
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
      title: "Before the yard sale",
      look: "sheet",
      items: [
        {
          want: "Two folding tables, six feet long",
          products: [
            { title: "Fold-in-half table, 6 ft, carry handle", store: "Northway Supply", price: "54.00", was: "69.00", earlier: ["69.00"], by: "Claude" },
            { title: "Resin folding table, 6 ft", store: "Maple Street Home", price: "48.99", by: "ChatGPT" },
          ],
        },
        {
          want: "Price stickers and a marker that won't smear",
          products: [
            { title: "Pre-priced stickers, 1,000 count", store: "Pinecrest Office", price: "6.50", by: "ChatGPT" },
            { title: "Blank round labels and two paint markers", store: "Deskworks Outlet", price: "9.25", by: "Claude" },
          ],
        },
        {
          want: "A cash box with a coin tray",
          bought: 0,
          products: [
            { title: "Steel cash box with a key lock", store: "Pinecrest Office", price: "19.99", by: "Claude" },
            { title: "Cash box with a combination lock", store: "Northway Supply", price: "27.00", by: "ChatGPT" },
          ],
        },
      ],
    },
    tasks: {
      format: "tasks",
      title: "Yard sale on the 14th",
      look: "today",
      items: [
        {
          want: "Price the furniture from what similar pieces sold for",
          status: "in_progress",
          claimedBy: "Claude",
          dueInDays: 3,
          updates: [{ title: "Six pieces priced", body: "From sold listings within 25 miles. The oak dresser has a wide range, $90 to $160: your call.", links: ["https://example.com/sold-listings"], by: "Claude" }],
        },
        {
          want: "Write the listing and the yard signs",
          updates: [{ title: "A listing draft and three sign wordings", body: "The listing is 80 words. Each sign fits a standard poster board.", by: "ChatGPT" }],
        },
        { want: "Check if the city needs a permit", status: "done", doneNote: "Claude: no permit for two sales a year. Signs come down within 24 hours." },
        { want: "Borrow two folding tables", dueInDays: 6 },
      ],
    },
    research: {
      format: "research",
      title: "Questions before the sale",
      look: "doc",
      items: [
        {
          want: "What sells best at a yard sale, and what doesn't?",
          accepted: 0,
          updates: [
            { title: "Tools, furniture and kids' gear go first", body: "Three guides agree. Clothes sell slowly unless they are priced by the bag.", links: ["https://example.org/yard-sale-guide"], by: "ChatGPT" },
            { title: "Books sell if they are sorted", body: "Boxes by subject sold out at a neighborhood sale; mixed boxes didn't.", links: ["https://example.com/neighborhood-sale"], by: "Claude" },
          ],
        },
        {
          want: "Where can the leftovers go the same afternoon?",
          status: "in_progress",
          updates: [{ title: "Two places pick up, one takes drop-offs until 5", body: "Pickups need two days' notice. Neither takes mattresses.", links: ["https://example.org/donation-pickup"], by: "Claude" }],
        },
        { want: "Is Saturday or Sunday morning better for turnout?" },
      ],
    },
  },
} satisfies Persona;
