import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "use-the-same-ai-app-with-a-friend",
  order: 81,
  group: "sharing",
  opens: "research",
  title: "How to use the same AI app with a friend",
  description:
    "Use the same AI app with separate accounts. Ask your assistants to compare concert ticket prices and sightlines on one list and see who checked each.",
  h1: "Use the same AI app with a friend",
  intro: "Maya and Leo each connect Claude to one list from separate accounts. Maya asks about ticket prices. Leo checks the view from the same seats.",
  label: "One AI app, two friends",
  card: "Maya checks the price, Leo checks the view",
  index: true,
  howTo: {
    questions: [
      {
        q: "Do we have to share an AI account?",
        a: "No. In list settings, open Sharing and invite your friend by email. After they join, follow the [setup steps](/connect) separately. Each of you picks the same list in your own ShareList account.",
      },
      {
        q: "How do I tell which assistant wrote each answer?",
        a: "On a computer, hover over the app name under an answer to see whose assistant posted it. On a phone, it helps to have each assistant include your name in the answer title.",
      },
      {
        q: "How do we split the work of choosing concert seats?",
        a: "Agree on two pairs of seats. Ask one assistant to total the tickets and fees for each pair. Ask the other to check those exact rows for railings or side views.",
      },
      {
        q: "Can my friend see my private AI chats?",
        a: "No. ShareList doesn’t copy your chat history. Your friend can read what you and your assistant post to the list, so include seat numbers and leave out private chat details.",
      },
    ],
    prompt:
      "Open “Concert seats” in ShareList. Ask for my name, the two seat pairs and whether I’m checking price or view. Put my name in the answer title. Flag any gaps. Post under the first question if you can, or show me the answer here.",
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
          details: "Compare the same show and seat numbers. Post the price and sightline checks here.",
          updates: [
            {
              title: "Maya’s price check puts both pairs under $190",
              body: "For balcony seats 5 and 6, row A costs $160 for two ($70 plus $10 in fees per seat). Row C costs $180 for two ($78 plus $12 in fees per seat).",
              by: "Claude",
              owner: "maya",
            },
            {
              title: "Leo’s view check favors row C",
              body: "The seat map you shared flags the front rail in row A. The photo from row C shows the stage above the rail. That view costs $10 more per person.",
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
              title: "Leo found both seats in the same block",
              body: "The row C diagram puts seats 5 and 6 together. The aisle starts after seat 8.",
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
          details: "Leave a pick and a reason. Agree on one person to buy the pair.",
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
          want: "Save both seat pairs and their prices",
          details: "Use the same date and showtime for both.",
          updates: [{ title: "Maya found a $20 difference", body: "Row C costs $180 for two, compared with $160 for row A.", by: "Claude", owner: "maya" }],
        },
        {
          want: "Check the view from the exact section",
          updates: [{ title: "Leo found a rail warning", body: "The venue flags the first balcony row. The row C photo shows the full stage.", by: "Claude", owner: "leo" }],
        },
        { want: "Pick one buyer and confirm the total together", details: "Check that both seats are still available before paying." },
      ],
    },
    shopping: {
      format: "shopping",
      title: "Concert night for two",
      look: "sheet",
      items: [
        {
          want: "Two adjacent balcony seats",
          details: "Compare the price for the pair with fees included.",
          products: [
            { title: "Row A, seats 5 and 6", store: "Lantern Hall Box Office", price: "160.00", note: "Front rail warning.", by: "Claude", owner: "maya" },
            { title: "Row C, seats 5 and 6", store: "Lantern Hall Box Office", price: "180.00", note: "The stage is visible above the rail in the seat photo.", by: "Claude", owner: "leo" },
          ],
        },
        {
          want: "Parking near the venue",
          details: "Check when the garage closes.",
          products: [{ title: "Evening parking until midnight", store: "Linden Arch Garage", price: "24.00", by: "Claude", owner: "maya" }],
        },
        {
          want: "Round-trip train fares for two",
          details: "Check the last train home before choosing the train over parking.",
          products: [{ title: "Two round-trip fares", store: "Linden Loop Rail", price: "16.00", by: "Claude", owner: "leo" }],
        },
      ],
    },
  },
} satisfies Persona;
