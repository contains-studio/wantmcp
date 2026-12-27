import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "shared-list-for-chatgpt-and-claude",
  order: 79,
  group: "delegating",
  opens: "research",
  title: "How to share a list between ChatGPT and Claude",
  description:
    "Use ChatGPT and Claude with one private list. Save a room link from ChatGPT and ask Claude to check whether 36 people can sit at tables.",
  h1: "Use one list in ChatGPT and Claude",
  intro: "ChatGPT finds a room with 48 seats. But can 36 people sit at tables? Save the room link on your list so Claude can check the seating chart.",
  label: "ChatGPT and Claude",
  card: "Can a room with 48 seats fit 36 at tables?",
  index: true,
  howTo: {
    questions: [
      {
        q: "How do I connect both AI apps to the same private list?",
        a: "If both apps let you add a custom connection, follow the steps for [ChatGPT](/connect?app=chatgpt#steps) and [Claude](/connect?app=claude#steps). Sign in to the same ShareList account each time and pick “Workshop venues” in both apps.",
      },
      {
        q: "Can Claude see my ChatGPT conversation through ShareList?",
        a: "No. ShareList doesn’t share your chats. Add the room link and a note like “We need tables for 36 people with laptops.” Then either app can read those details from your list.",
      },
      {
        q: "What do I ask Claude after ChatGPT finds a room?",
        a: "Try “On my Workshop venues list, how many people can sit at tables in North Hall?” Check the seating chart yourself before you choose Accept this answer.",
      },
      {
        q: "What if one app can read my list but can’t post?",
        a: "Ask the app to give you the answer and a link in your chat. Check the link, then open the question on your list and choose Post an answer. Paste in both.",
      },
    ],
    prompt:
      "Open “Workshop venues” in ShareList. Which room seats 36 people at tables? Check each room’s seating chart. Ask me for any links you need. Post the answer with the links if you can, or show me both here.",
    related: ["private-list-your-assistant", "compare-ai-assistants-side-by-side", "research-a-big-decision"],
  },
  lists: {
    research: {
      format: "research",
      title: "Workshop venues",
      look: "doc",
      items: [
        {
          want: "Which room seats 36 people at tables?",
          details: "Everyone needs room for a laptop. Look for tables on each room’s seating chart.",
          updates: [
            {
              title: "Cedar Loft fits 40 at tables",
              body: "North Hall seats 48 in rows, but just 28 with tables. Cedar Loft has ten tables with four seats each. That gives us four extra seats.",
              links: ["https://example.org/cedar-loft/layouts", "https://example.com/north-hall/seating"],
              by: "Claude",
            },
            {
              title: "North Hall lists 48 seats",
              body: "The room page says it seats 48. It doesn’t say if that leaves room for tables.",
              links: ["https://example.com/north-hall/rooms"],
              by: "ChatGPT",
            },
          ],
        },
        {
          want: "How much time should we book for a four-hour workshop, and what will it cost?",
          details: "We’ll need 30 minutes before the workshop and 30 minutes after it. Check if we have to pay for staff too.",
          updates: [
            {
              title: "Cedar Loft comes to $550",
              body: "We need the room for five hours at $100 an hour. The $50 setup fee also covers cleanup.",
              links: ["https://example.org/cedar-loft/rates"],
              by: "ChatGPT",
            },
          ],
        },
        {
          want: "Can we get to the room without using stairs?",
          details: "Look for a floor plan and confirm which entrance is open on weekends.",
        },
        {
          want: "Can all 36 laptops get online at once?",
          details: "Ask how many laptops can use the guest Wi-Fi at once and whether the speakers need their own login.",
        },
        {
          want: "Which equipment is included in the room rental?",
          details: "Check the projector, screen, adapters and microphones before we rent extras.",
        },
      ],
    },
    tasks: {
      format: "tasks",
      title: "Before we reserve a room",
      look: "today",
      items: [
        {
          want: "Save a link and a seating chart for each room",
          status: "done",
          updates: [
            {
              title: "Found both floor plans",
              body: "Both places have a chart that shows where the tables go.",
              links: ["https://example.com/north-hall/seating", "https://example.org/cedar-loft/layouts"],
              by: "ChatGPT",
            },
          ],
        },
        {
          want: "Count how many people can sit at tables",
          details: "Use the charts from the first task. Note any measurements we still need.",
          updates: [
            { title: "Cedar Loft has four seats to spare", body: "With tables, North Hall seats 28. We’d be eight seats short.", by: "Claude" },
          ],
        },
        { want: "Walk the route from the weekend entrance to the room", details: "Check the signs, doors and any elevator along the way." },
        { want: "Check the total and pick a room", details: "Confirm the rental covers all five hours before booking." },
      ],
    },
    shopping: {
      format: "shopping",
      title: "Workshop supplies for 36",
      look: "sheet",
      items: [
        {
          want: "Reusable name badges for 36 people",
          details: "We’ll need four extras. Look for a pack that comes with blank name cards.",
          products: [
            { title: "Clip badges with inserts, 40 pack", store: "Paper Lantern Supply", price: "24.00", by: "ChatGPT" },
            { title: "Clip badges with inserts, 50 pack", store: "Desk Orchard", price: "27.50", by: "Claude", note: "Ten extra badges for $3.50 more." },
          ],
        },
        {
          want: "One marker set for each of ten tables",
          products: [
            { title: "Ten sets of four washable markers", store: "Paper Lantern Supply", price: "32.00", by: "Claude" },
          ],
        },
        { want: "Sticky notes in two colors for each table", details: "Twenty pads total, ten of each color." },
      ],
    },
  },
} satisfies Persona;
