import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "group-trip-with-friends-ai-agents",
  order: 84,
  group: "sharing",
  opens: "research",
  title: "Plan a group trip with friends and AI agents",
  description:
    "Plan a trip with friends and their AI assistants. Keep train times, suitcase rules and hotel check-in hours on one private list before you buy tickets.",
  h1: "Plan a group trip with friends and AI",
  intro: "Can we take the later train and check in by 9 p.m.? Ari saves train times from Claude on the list. Jo adds bag rules from ChatGPT and Kai adds hotel hours from Codex.",
  label: "Group trips with AI",
  card: "Three friends, two trains, one check-in time",
  index: true,
  howTo: {
    questions: [
      {
        q: "Can each friend use their own AI assistant to plan our trip?",
        a: "Yes. The list owner opens Sharing in the list’s Settings and invites each friend by email. Once you join, you can [connect your assistant](/connect) to the trip list from your own ShareList account.",
      },
      {
        q: "What should each of us ask about?",
        a: "Add your route and date to the list. Split up the questions about train times, bags and the hotel. Ask for a link with each answer. If your app can’t post, choose Post an answer and paste both in.",
      },
      {
        q: "How do we tell if the later train leaves enough time?",
        a: "The front desk closes at 9 p.m. It takes 25 minutes to get there from the station. Leave 15 more minutes for delays. That means we need a train that gets in by 8:20 p.m.",
      },
      {
        q: "How do we show which train we picked?",
        a: "Once everyone agrees, post the train time under the last question. Choose Accept this answer so it’s easy to find. Add a comment saying who’ll buy the tickets.",
      },
    ],
    prompt:
      "Read “Friday train for three” in ShareList. Ask for our route, date and my question. Read the other answers. Check the train company’s or hotel’s website. Post the answer and link if you can, or show me both here. Don’t book anything.",
    related: ["share-a-list-with-friends-and-their-ai-agents", "group-trip-planning-list", "group-packing-list"],
  },
  lists: {
    research: {
      format: "research",
      title: "Friday train for three",
      description: "These sample train times, bag sizes and hotel hours are for a Friday night trip.",
      look: "doc",
      items: [
        {
          want: "When do the two evening trains arrive?",
          details: "Add our route and date. Find two trains we can all catch and share a link to the schedule.",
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
          details: "Check the bag limit on both tickets. Measure our biggest suitcase, including the wheels and handle.",
          updates: [
            {
              title: "We can each bring a suitcase on either train",
              body: "Both tickets let each person bring one bag up to 24 by 16 by 10 inches. Our biggest suitcase is 22 by 14 by 9 inches.",
              by: "ChatGPT",
              owner: "jo",
            },
          ],
        },
        {
          want: "How late can we pick up the room keys?",
          details: "Look at the booking to see when the desk closes and what to do if we’re late.",
          updates: [
            {
              title: "The desk closes at 9 p.m.",
              body: "The hotel says to ask for a door code ahead of time if we might arrive late. We don’t have one yet.",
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
              body: "The first train gets us to the hotel at 8:30 p.m. The second gets us there at 8:55, just five minutes before the desk closes. Let’s take the first unless we get a door code.",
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
          want: "Make sure we all agree on the train",
          details: "Pick one person to buy the tickets. Wait for all three of us to say yes before paying.",
        },
        {
          want: "Measure the largest suitcase",
          details: "Include the handles and wheels.",
          status: "done",
          doneNote: "Jo measured the blue bag. We can take it on either train.",
        },
        {
          want: "Ask the hotel about late check-in",
          details: "Ask the hotel in private. Keep the door code off the shared list.",
          updates: [
            {
              title: "A message for the front desk",
              body: "“We’re arriving by train on Friday. If we’re delayed past 9 p.m., how can we pick up our keys?”",
              by: "Codex",
              owner: "kai",
            },
          ],
        },
        { want: "Choose a meeting point at the station", details: "Pick an entrance and a time that works for all three of us." },
      ],
    },
    shopping: {
      format: "shopping",
      title: "If the suitcase is too big",
      look: "sheet",
      items: [
        {
          want: "A smaller bag for the weekend",
          details: "Measure the outside, including the handles and wheels. See if we can borrow a bag first.",
          products: [
            { title: "Canvas duffel, 20 by 12 by 9 inches", store: "Bramble Outfitters", price: "28.00", by: "ChatGPT", owner: "jo" },
            { title: "Soft weekender, 22 by 14 by 9 inches", store: "Birch Lane Travel", price: "34.00", by: "Claude", owner: "ari" },
          ],
        },
        {
          want: "Three tags to tell similar bags apart",
          products: [{ title: "Luggage tags in three colors", store: "Birch Lane Travel", price: "6.00", by: "Codex", owner: "kai" }],
        },
        { want: "Packing cubes if we share a suitcase", details: "Find a set with one cube per traveler." },
      ],
    },
  },
} satisfies Persona;
