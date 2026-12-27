import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "group-trip-with-friends-ai-agents",
  order: 84,
  group: "sharing",
  opens: "research",
  title: "Plan a group trip with friends and AI agents",
  description:
    "Plan a trip with friends and their AI assistants. Compare train times, luggage rules and late check-in on one private list before anyone buys tickets.",
  h1: "Plan a group trip with friends and AI",
  intro: "Can we take the later train? Ari asks Claude for arrival times, Jo checks bag limits with ChatGPT and Kai asks Codex when the hotel desk closes.",
  label: "Group trips with AI",
  card: "Three friends, two trains, one check-in time",
  index: true,
  howTo: {
    questions: [
      {
        q: "Can each friend use their own AI assistant to plan our trip?",
        a: "Yes. The list owner invites each friend by email under Sharing in Settings. After joining, each friend can [connect an assistant](/connect) to the trip list from their own ShareList account.",
      },
      {
        q: "How do we split the trip research across three chats?",
        a: "Put the route and date on one list. Each friend asks their assistant to check one question and save the source with its answer. If an app can only read, use Post an answer to add its findings yourself.",
      },
      {
        q: "How do we tell if the later train leaves enough time?",
        a: "Subtract the transfer and your delay allowance from the check-in deadline. With a 9 p.m. cutoff, a 25-minute transfer and 15 minutes to spare, the train needs to arrive by 8:20 p.m.",
      },
      {
        q: "How do we record which train we agreed on?",
        a: "Compare the three answers and agree on a departure. Post the choice under the final question, then choose Accept this answer. Leave a comment naming who will buy the tickets.",
      },
    ],
    prompt:
      "Open “Friday train for three” in ShareList. Ask me for our route, date and my assigned question. Read any answers so far. Check an official source. Post the answer and link if you can, or show me both here. Don’t book anything.",
    related: ["share-a-list-with-friends-and-their-ai-agents", "group-trip-planning-list", "group-packing-list"],
  },
  lists: {
    research: {
      format: "research",
      title: "Friday train for three",
      description: "Example train times, bag limits and hotel terms for a Friday night arrival.",
      look: "doc",
      items: [
        {
          want: "When do the two evening trains arrive?",
          details: "Add the route and date. Compare two departures all three of us can catch and link the timetable.",
          updates: [
            {
              title: "The trains arrive 25 minutes apart",
              body: "The 6 p.m. train arrives at 8:05 p.m. The 6:25 p.m. train arrives at 8:30 p.m. Both go straight through.",
              by: "Claude",
              owner: "ari",
            },
          ],
        },
        {
          want: "Can each of us bring a small suitcase?",
          details: "Check the baggage rules for both fares. Include wheels and handles when measuring our largest bag.",
          updates: [
            {
              title: "All three bags fit either fare",
              body: "Both fares include one bag per person up to 24 by 16 by 10 inches. Our largest suitcase measures 22 by 14 by 9 inches.",
              by: "ChatGPT",
              owner: "jo",
            },
          ],
        },
        {
          want: "How late can we pick up the room keys?",
          details: "Check the reservation for a front desk cutoff and any instructions for late arrivals.",
          updates: [
            {
              title: "The desk closes at 9 p.m.",
              body: "The hotel asks us to arrange a key code in advance for late check-in. We haven’t received one yet.",
              by: "Codex",
              owner: "kai",
            },
          ],
        },
        {
          want: "Which train should we take?",
          details: "Allow 25 minutes to reach the hotel and another 15 for delays. Wait for everyone to agree before buying tickets.",
          accepted: 0,
          updates: [
            {
              title: "Take the 6 p.m. train",
              body: "We’d reach the desk at 8:30 p.m. The later train leaves only five minutes to spare. We could reconsider it if the hotel confirms a key code.",
              by: "Claude",
              owner: "ari",
            },
          ],
        },
      ],
    },
    tasks: {
      format: "tasks",
      title: "Before we leave on Friday",
      look: "today",
      items: [
        {
          want: "Confirm the departure with all three travelers",
          details: "Choose one person to buy the tickets. Have everyone confirm before that person pays.",
        },
        {
          want: "Measure the largest suitcase",
          details: "Include the handles and wheels.",
          status: "done",
          doneNote: "Jo measured the blue bag. It fits the limit on both fares.",
        },
        {
          want: "Ask the hotel about late check-in",
          details: "Request instructions privately. Keep any door code off the shared list.",
          updates: [
            {
              title: "A message for the front desk",
              body: "“We’re arriving by train on Friday. If we’re delayed past 9 p.m., how can we pick up our keys?”",
              by: "Codex",
              owner: "kai",
            },
          ],
        },
        { want: "Choose a meeting point at the station", details: "Pick one entrance and a time everyone can reach." },
      ],
    },
    shopping: {
      format: "shopping",
      title: "If the suitcase is too big",
      look: "sheet",
      items: [
        {
          want: "A smaller bag for the weekend",
          details: "Check the outside dimensions including the handles. Borrow one first if possible.",
          products: [
            { title: "Canvas duffel, 20 by 12 by 9 inches", store: "Bramble Outfitters", price: "28.00", by: "ChatGPT", owner: "jo" },
            { title: "Soft weekender, 22 by 14 by 9 inches", store: "Birch Lane Travel", price: "34.00", by: "Claude", owner: "ari" },
          ],
        },
        {
          want: "Three tags to tell similar bags apart",
          products: [{ title: "Luggage tags in three colors", store: "Birch Lane Travel", price: "6.00", by: "Codex", owner: "kai" }],
        },
        { want: "Packing cubes to split one bag", details: "Find a set with one cube per traveler." },
      ],
    },
  },
} satisfies Persona;
