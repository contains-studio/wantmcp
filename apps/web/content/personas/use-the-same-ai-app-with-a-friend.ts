import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "use-the-same-ai-app-with-a-friend",
  order: 81,
  group: "sharing",
  opens: "research",
  title: "How to use the same AI app with a friend",
  description:
    "Two friends can use Claude with separate accounts and share one list. See how they check concert ticket prices and the view from each row.",
  h1: "Use the same AI app with a friend",
  intro: "Maya and Leo share a list of concert seats. In separate Claude chats, Maya checks the cost with fees and Leo finds out if a railing blocks the stage.",
  label: "One AI app, two friends",
  card: "Maya checks the price, Leo checks the view",
  index: true,
  howTo: {
    questions: [
      {
        q: "Do we have to share an AI account?",
        a: "No. Open Sharing in your list’s Settings and invite your friend by email. Once they join, each of you can follow the [setup steps](/connect) in your own account and pick the same list.",
      },
      {
        q: "How do I tell which assistant wrote each answer?",
        a: "On a computer, move your pointer over the app name under an answer to see whose assistant wrote it. If you’re on your phone, it helps to ask your assistant to put your name in each title.",
      },
      {
        q: "How do we split the work of choosing concert seats?",
        a: "Pick two pairs of seats. Ask your assistant how much each pair costs with fees. Your friend can ask theirs to check photos from those rows. Can you see the whole stage?",
      },
      {
        q: "Can my friend see my private AI chats?",
        a: "No. Your friend sees what you or your assistant post to the list. You can share the seat numbers and leave the rest of the chat private.",
      },
    ],
    prompt:
      "Open “Concert seats” in ShareList. Ask for my name, the show, both pairs of seats and whether to check the price or the view. Put my name in the title. Say what you couldn’t check. Post under the first question if you can, or answer here.",
    related: ["share-a-list-with-friends-and-their-ai-agents", "share-a-list-with-multiple-ai-agents", "manage-access-to-a-shared-list"],
  },
  lists: {
    research: {
      format: "research",
      title: "Concert seats",
      look: "doc",
      items: [
        {
          want: "Which pair gives us a clear view for under $190?",
          details: "For the same show, check balcony seats 5 and 6 in rows A and C. How much would we pay for two tickets? Can we see the stage?",
          updates: [
            {
              title: "Maya found two pairs under $190",
              body: "Row A costs $160 for two. Each ticket is $70 plus $10 in fees. Row C costs $180 for two. Each ticket is $78 plus $12 in fees.",
              by: "Claude",
              owner: "maya",
            },
            {
              title: "Leo found a clear view in row C",
              body: "The seating chart warns that the railing might block the view from row A. The photo from row C shows the whole stage. That view costs $10 more per person.",
              by: "Claude",
              owner: "leo",
            },
          ],
        },
        {
          want: "Are the two seats next to each other?",
          details: "Check the seating chart for an aisle or a gap between the seat numbers.",
          updates: [
            {
              title: "Leo checked that seats 5 and 6 are together",
              body: "The chart shows seats 5 and 6 side by side in row C. The aisle starts after seat 8.",
              by: "Claude",
              owner: "leo",
            },
          ],
        },
        {
          want: "What changes at checkout?",
          details: "Check the final total for taxes, delivery and optional extras before either of us buys.",
        },
        {
          want: "Can we enter separately?",
          details: "Check the ticket transfer rules for this show in case one of us arrives late.",
        },
        {
          want: "Which pair do we both want?",
          details: "Say which row you’d pick and why. Decide who’ll buy both tickets.",
        },
      ],
    },
    tasks: {
      format: "tasks",
      title: "Before we buy concert tickets",
      look: "today",
      items: [
        {
          want: "Agree on a total for both tickets",
          details: "Include all fees and set a separate limit for getting to the show.",
          status: "done",
          doneNote: "We agreed on $190 for the pair.",
        },
        {
          want: "Write down both pairs of seats and their prices",
          details: "Use the same date and showtime for both.",
          updates: [{ title: "Maya found a $20 difference", body: "Row C costs $180 for two, compared with $160 for row A.", by: "Claude", owner: "maya" }],
        },
        {
          want: "Look for a photo from each row",
          updates: [{ title: "Leo spotted a warning about row A", body: "The railing might block the view in row A. In the photo from row C, you can see the whole stage.", by: "Claude", owner: "leo" }],
        },
        { want: "Decide who’s buying and check the total together", details: "Check that both seats are still available before paying." },
      ],
    },
    shopping: {
      format: "shopping",
      title: "Concert night for two",
      look: "sheet",
      items: [
        {
          want: "Two balcony seats next to each other",
          details: "Compare the price for the pair with fees included.",
          products: [
            { title: "Row A, seats 5 and 6", store: "Lantern Hall Box Office", price: "160.00", note: "The railing may block the view.", by: "Claude", owner: "maya" },
            { title: "Row C, seats 5 and 6", store: "Lantern Hall Box Office", price: "180.00", note: "The photo shows the whole stage above the railing.", by: "Claude", owner: "leo" },
          ],
        },
        {
          want: "Parking near the venue",
          details: "Check when the garage closes.",
          products: [{ title: "Evening parking until midnight", store: "Linden Arch Garage", price: "24.00", by: "Claude", owner: "maya" }],
        },
        {
          want: "Round-trip train fares for two",
          details: "Check the last train home before we decide whether to drive.",
          products: [{ title: "Two round-trip fares", store: "Linden Loop Rail", price: "16.00", by: "Claude", owner: "leo" }],
        },
      ],
    },
  },
} satisfies Persona;
