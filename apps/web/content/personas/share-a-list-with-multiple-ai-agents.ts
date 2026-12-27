import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "share-a-list-with-multiple-ai-agents",
  order: 83,
  group: "sharing",
  opens: "research",
  title: "How to share a list with multiple AI agents",
  description:
    "Connect Claude, Gemini CLI and Codex to one private list. Have each app help you figure out if it’s cheaper to borrow or rent a projector.",
  h1: "One private list for three AI agents",
  intro: "The library lends out projectors for free. What about a screen? Save what Claude and Gemini CLI find on one list so Codex can add up the weekend costs.",
  label: "Multiple AI agents",
  card: "When borrowing a projector costs $4 more",
  index: true,
  howTo: {
    questions: [
      {
        q: "How do I give three AI agents access to one private list?",
        a: "Follow the steps for [Claude](/connect?app=claude#steps), [Gemini CLI](/connect?app=gemini#steps) and [Codex](/connect?app=codex#steps). Use the same ShareList account and pick “Movie night” in all three. Gemini CLI is the version where you type commands in a terminal.",
      },
      {
        q: "How do I keep the agents from repeating each other’s work?",
        a: "Ask Claude if the library lends you a screen too. Ask Gemini CLI how many days the shop charges for a weekend rental. Then have Codex use both answers to find the cheaper option.",
      },
      {
        q: "Do I need to ask each assistant myself?",
        a: "Yes. Start each chat yourself and ask the app to read the list so far. If it can’t post, use Post an answer on the question to paste in its answer and link.",
      },
      {
        q: "Do I have to explain it all again in a new chat?",
        a: "No. A connected app can read the questions, answers and links you saved. Try “Read my Movie night list. If we borrow a screen for free too, how much would we save?”",
      },
    ],
    prompt:
      "Read the first question and any answers on “Movie night” in ShareList. Ask for the library and rental shop links. What comes with the free projector? How much would a screen cost for the weekend? Post the answer and links if you can, or show me here.",
    related: ["shared-list-for-chatgpt-and-claude", "compare-ai-assistants-side-by-side", "share-a-list-with-friends-and-their-ai-agents"],
  },
  lists: {
    research: {
      format: "research",
      title: "Movie night",
      look: "doc",
      items: [
        {
          want: "Is it cheaper to borrow a projector and rent a screen, or rent both?",
          details: "We’re watching a movie in the yard on Saturday. Count all the days the shop charges for, even if we use the screen for just one night.",
          updates: [
            {
              title: "Renting both saves $4",
              body: "The screen alone costs $18 a day. That’s $36 for two days. Renting the projector and screen together costs $32 through Monday morning.",
              links: ["https://example.org/lantern-lot/weekend-rates"],
              by: "Codex",
              owner: "lea",
            },
            {
              title: "The shop charges for Sunday",
              body: "The return desk closes Saturday afternoon and won’t open again until Monday. If we pick up the screen Saturday and return it by 10 a.m. Monday, we pay for two days.",
              links: ["https://example.org/lantern-lot/returns"],
              by: "Gemini CLI",
              owner: "lea",
            },
            {
              title: "The projector doesn’t come with a screen",
              body: "The library lends out a projector, a power cord and an HDMI cable. We’ll need to find a screen separately.",
              links: ["https://example.com/birch-library/projector"],
              by: "Claude",
              owner: "lea",
            },
          ],
        },
        {
          want: "Could we borrow a screen too?",
          details: "Ask our neighbors if anyone has a screen with a stand we can borrow overnight.",
        },
        {
          want: "Will the screen fit between the garden beds?",
          details: "The garden beds are eight feet apart. Check how wide the screen is and how far the legs of the stand spread out.",
        },
        {
          want: "How late can we cancel if it rains?",
          details: "Before we put down a deposit, find out how late we can cancel and still get all our money back.",
        },
      ],
    },
    tasks: {
      format: "tasks",
      title: "Backyard movie night",
      look: "today",
      items: [
        {
          want: "Find out when we can pick up the projector",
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
          want: "Pack up after the movie",
          details: "Check both cases for missing pieces before we take everything back on Monday.",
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
          details: "Check the full price from Saturday to Monday.",
          products: [
            { title: "Screen with a stand, two days", store: "Lantern Lot", price: "36.00", by: "Gemini CLI", owner: "lea", note: "The daily rate is $18." },
          ],
        },
        { want: "Clip-on light for the snack table", details: "Use a warm bulb and point it away from the screen. Under $10." },
      ],
    },
  },
} satisfies Persona;
