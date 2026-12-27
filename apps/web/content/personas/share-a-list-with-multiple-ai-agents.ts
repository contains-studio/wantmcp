import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "share-a-list-with-multiple-ai-agents",
  order: 83,
  group: "sharing",
  opens: "research",
  title: "How to share a list with multiple AI agents",
  description:
    "Connect Claude, Gemini CLI and Codex to one private ShareList. Give each a different part of a decision and pick up the research in a fresh chat.",
  h1: "One private list for three AI agents",
  intro: "A free projector sounds like a deal. Ask three assistants to check the loan, the return policy and the weekend total.",
  label: "Multiple AI agents",
  card: "When borrowing a projector costs $4 more",
  index: true,
  howTo: {
    questions: [
      {
        q: "How do I give three AI agents access to one private list?",
        a: "Connect each app to your own ShareList account and choose the same private list for each. Follow the setup steps for [Claude](/connect?app=claude#steps), [Gemini CLI](/connect?app=gemini#steps) and [Codex](/connect?app=codex#steps).",
      },
      {
        q: "How do I keep the agents from repeating each other’s work?",
        a: "Give each a different question. Ask Claude what comes with the loan, Gemini CLI how many rental days you’ll pay for, then Codex to use both answers to compare totals.",
      },
      {
        q: "Will one assistant start the next one?",
        a: "No. Ask each assistant in turn to read the answers so far. If one has read-only access, use “Post an answer” to save its findings and source on the question yourself.",
      },
      {
        q: "What can a new chat pick up from my list?",
        a: "A connected assistant can read the questions, answers and sources you saved. Name the list and ask what could change the decision. Here, a free screen would put borrowing back in the lead.",
      },
    ],
    prompt:
      "Read “Movie night” in ShareList. Check the first question and any answers so far. Ask me for missing loan terms or rental quotes. Verify one missing detail and cite its source. Post an answer if you can, or show it here.",
    related: ["shared-list-for-chatgpt-and-claude", "compare-ai-assistants-side-by-side", "share-a-list-with-friends-and-their-ai-agents"],
  },
  lists: {
    research: {
      format: "research",
      title: "Movie night",
      look: "doc",
      items: [
        {
          want: "Is it cheaper to borrow a projector or rent the whole kit?",
          details: "Saturday backyard screening. We need a projector and a screen. Include any extra days we’d pay for before we can return them.",
          updates: [
            {
              title: "Renting the whole kit saves $4",
              body: "The screen alone costs $18 a day for two days, or $36. The $32 weekend kit covers both pieces through Monday morning.",
              links: ["https://example.org/lantern-lot/weekend-rates"],
              by: "Codex",
              owner: "lea",
            },
            {
              title: "The shop charges for Sunday",
              body: "The return desk closes Saturday afternoon and reopens Monday. A screen picked up Saturday and returned by 10 a.m. Monday counts as two days.",
              links: ["https://example.org/lantern-lot/returns"],
              by: "Gemini CLI",
              owner: "lea",
            },
            {
              title: "The free loan leaves out the screen",
              body: "The library case holds a projector, power cord and HDMI cable. We’d need to find a screen separately.",
              links: ["https://example.com/birch-library/projector"],
              by: "Claude",
              owner: "lea",
            },
          ],
        },
        {
          want: "Could we borrow a screen too?",
          details: "Look for a freestanding screen in the neighborhood lending closet. Check that we can keep it overnight.",
        },
        {
          want: "Will the screen fit between the garden beds?",
          details: "We have eight feet to spare. Compare the width of the stand at its feet with the width of the fabric.",
        },
        {
          want: "How late can we cancel if it rains?",
          details: "Check the cutoff for a full refund on the weekend kit before we put down a deposit.",
        },
      ],
    },
    tasks: {
      format: "tasks",
      title: "Backyard screening checklist",
      look: "today",
      items: [
        {
          want: "Check the pickup window before we choose a kit",
          updates: [
            {
              title: "Pick up by 3 p.m. Saturday",
              body: "The rental desk closes an hour before the rest of the shop.",
              links: ["https://example.org/lantern-lot/hours"],
              by: "Claude",
              owner: "lea",
            },
          ],
        },
        { want: "Test the opening scene at dusk", details: "Check the picture and sound from the last row of chairs." },
        {
          want: "Pack the case after the credits",
          details: "Use the packing list to check every piece before the Monday return.",
          updates: [
            {
              title: "Check the two side pockets",
              body: "One holds the remote. The other has the screen’s four ground stakes.",
              by: "Gemini CLI",
              owner: "lea",
            },
          ],
        },
        { want: "Return the rental by 10 a.m. Monday", details: "Keep the receipt until the deposit comes back." },
      ],
    },
    shopping: {
      format: "shopping",
      title: "Movie night rental options",
      look: "sheet",
      items: [
        {
          want: "Projector and screen for the weekend",
          products: [
            { title: "Backyard cinema kit, weekend rate", store: "Lantern Lot", price: "32.00", by: "Codex", owner: "lea", note: "Includes the stand and both carrying cases." },
          ],
        },
        {
          want: "Screen to go with the library projector",
          details: "Compare the full Saturday to Monday charge.",
          products: [
            { title: "Freestanding screen, two days", store: "Lantern Lot", price: "36.00", by: "Gemini CLI", owner: "lea", note: "The daily rate is $18." },
          ],
        },
        { want: "Clip-on light for the snack table", details: "Use a warm bulb and point it away from the screen. Under $10." },
      ],
    },
  },
} satisfies Persona;
