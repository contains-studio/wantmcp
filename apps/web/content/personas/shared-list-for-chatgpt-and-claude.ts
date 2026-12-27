import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "shared-list-for-chatgpt-and-claude",
  order: 79,
  group: "delegating",
  opens: "research",
  title: "How to share a list between ChatGPT and Claude",
  description:
    "Connect ChatGPT and Claude to the same private ShareList. Save a question with its sources in one chat, then check a missing detail in the other.",
  h1: "Use one list in ChatGPT and Claude",
  intro: "Give both apps access to one ShareList. Ask one to find a source and the other to check a detail.",
  label: "ChatGPT and Claude",
  card: "One finds the room, one checks the seating",
  index: true,
  howTo: {
    questions: [
      {
        q: "How do I connect both AI apps to the same private list?",
        a: "If both apps support custom connections, follow the [ChatGPT](/connect?app=chatgpt#steps) and [Claude](/connect?app=claude#steps) setup steps. Use the same ShareList account and choose the same list each time.",
      },
      {
        q: "Can Claude see my ChatGPT conversation through ShareList?",
        a: "No. ShareList doesn’t sync chat histories. Save the question, constraints and source links on the list so either connected app can read them in a new chat.",
      },
      {
        q: "How do I pick up the research in a second chat?",
        a: "Name the list and the question. If ChatGPT found a room for 48, ask Claude to check how many fit at tables. Open the seating chart yourself before choosing “Accept this answer.”",
      },
      {
        q: "What if one app can read my list but can’t post?",
        a: "Posting answers requires write access. Ask the read-only app to review a source in chat, then use “Post an answer” on the question to save what you checked.",
      },
    ],
    prompt:
      "Read “Workshop venues” in ShareList. Which room seats 36 at tables? Check the seating charts and ask me for missing links. Cite each source. Post an answer if you have write access, or show me the findings here.",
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
          details: "Everyone needs space for a laptop. Check the classroom layout on each venue’s seating chart.",
          updates: [
            {
              title: "Cedar Loft fits 40 at tables",
              body: "North Hall’s 48 seats are in rows. Its classroom layout fits 28. Cedar Loft has ten tables with four seats each.",
              links: ["https://example.org/cedar-loft/layouts", "https://example.com/north-hall/seating"],
              by: "Claude",
            },
            {
              title: "North Hall lists 48 seats",
              body: "The room overview gives a capacity of 48. It leaves out the table layout.",
              links: ["https://example.com/north-hall/rooms"],
              by: "ChatGPT",
            },
          ],
        },
        {
          want: "What would four hours cost with setup and cleanup?",
          details: "Allow a half hour on each side of the workshop. Include any required staffing fees.",
          updates: [
            {
              title: "Cedar Loft comes to $550",
              body: "Five hours at $100 plus a $50 setup fee. The rental sheet includes cleanup in that fee.",
              links: ["https://example.org/cedar-loft/rates"],
              by: "ChatGPT",
            },
          ],
        },
        {
          want: "Is there a step-free route from the entrance to the room?",
          details: "Look for a floor plan and confirm which entrance is open on weekends.",
        },
        {
          want: "Can all 36 laptops get online at once?",
          details: "Check the guest network’s device limit and whether presenters need a separate login.",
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
          want: "Collect the room pages and seating charts",
          status: "done",
          updates: [
            {
              title: "Found both floor plans",
              body: "Each venue has a separate chart for workshops with tables.",
              links: ["https://example.com/north-hall/seating", "https://example.org/cedar-loft/layouts"],
              by: "ChatGPT",
            },
          ],
        },
        {
          want: "Check the classroom layout for 36 people",
          details: "Use the floor plans from the first task. Flag missing measurements.",
          updates: [
            { title: "Cedar Loft has four seats to spare", body: "North Hall falls short by eight once the tables go in.", by: "Claude" },
          ],
        },
        { want: "Walk the route from the weekend entrance to the room", details: "Check the signs, doors and any elevator along the way." },
        { want: "Review the quote and choose a venue", details: "Confirm the rental covers all five hours before booking." },
      ],
    },
    shopping: {
      format: "shopping",
      title: "Workshop supplies for 36",
      look: "sheet",
      items: [
        {
          want: "Reusable name badges for 36 people",
          details: "Allow four extras. Compare packs with inserts included.",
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
