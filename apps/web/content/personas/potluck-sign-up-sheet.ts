import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "potluck-sign-up-sheet",
  order: 73,
  group: "events",
  opens: "tasks",
  title: "Potluck sign-up sheet for dishes and servings",
  description:
    "Start a potluck sign-up sheet for 12. Invite people to pick a dish, say how many servings they’ll bring and see which spots still need a volunteer.",
  h1: "Potluck sign-up sheet for 12",
  intro: "Invite people by email to take a dish. Count the servings to see what’s still missing.",
  label: "Potluck sign-up sheet",
  card: "Eight lemon bars, four more servings to go",
  index: true,
  howTo: {
    questions: [
      {
        q: "What goes on a potluck sign-up sheet?",
        a: "List each dish, who’s bringing it and how many it serves. Include drinks, utensils and tableware. Two mains that serve six each cover 12 single portions.",
      },
      {
        q: "Can people sign up with just a link?",
        a: "No. Anyone can read a public list on ShareList. To let people sign up, invite them by email under Sharing in the list’s settings. They sign in with that address to join.",
      },
      {
        q: "How do we avoid bringing the same dish?",
        a: "Choose an open dish. In its menu, pick Status, then In progress. Others can see who took it. Post an update with the dish and serving count.",
      },
      {
        q: "What if there aren’t enough servings for everyone?",
        a: "Make the gap its own task. If Maya can bring eight lemon bars for 12 people, add “Four more cookies” so another person can take that spot.",
      },
    ],
    prompt:
      "Read “Chili night for 12” in ShareList. From the updates and comments, list who’s bringing each dish, how many servings are confirmed and what’s still missing. Flag duplicates and unknown amounts. Leave all task statuses as they are.",
    related: ["shared-grocery-list", "community-event-volunteer-plan", "group-trip-planning-list"],
  },
  lists: {
    tasks: {
      format: "tasks",
      title: "Chili night for 12",
      look: "today",
      items: [
        { want: "Black bean chili for 6", details: "Bring a ladle and note which toppings you’re bringing." },
        { want: "Turkey chili for 6", details: "Bring a second ladle. Say how spicy it is in your update." },
        { want: "Cornbread, 12 squares", details: "Cut it before you come so everyone can take a piece." },
        { want: "Slaw for 12", details: "Bring the dressing on the side and a pair of tongs." },
        {
          want: "Dessert, 12 pieces",
          details: "Post the dessert and the number of pieces you can bring.",
          updates: [{ title: "Four more servings needed", body: "Maya offered eight lemon bars. Four cookies would cover the rest.", by: "Claude" }],
        },
        { want: "Drinks, 12 cans", details: "A mix of plain and flavored sparkling water works." },
        { want: "Bowls, spoons and napkins for 12", details: "Check the kitchen supplies first.", status: "done", doneNote: "Sam found a full set in the hall kitchen." },
      ],
    },
    shopping: {
      format: "shopping",
      title: "Supplies for the potluck table",
      look: "sheet",
      items: [
        {
          want: "Two serving ladles",
          details: "One per chili pot. Check whether the cooks have extras first.",
          products: [{ title: "Stainless ladles, set of 2", store: "Hearthside Goods", price: "9.50", by: "Claude" }],
        },
        {
          want: "Tent cards for dish names, pack of 12",
          details: "Leave space to write the ingredients.",
          products: [{ title: "Folded place cards, 12 blank", store: "Paper Birch Supply", price: "3.25", by: "ChatGPT" }],
        },
        { want: "Sparkling water, 12 cans", details: "Check the sign-up sheet before buying drinks." },
      ],
    },
    research: {
      format: "research",
      title: "Before we use the community hall",
      look: "doc",
      items: [
        {
          want: "What serving supplies come with the kitchen?",
          accepted: 0,
          updates: [
            {
              title: "Tableware for 16, no serving utensils",
              body: "The kitchen inventory lists 16 bowls and spoons. Ask the cooks to bring ladles and tongs.",
              links: ["https://example.org/hall-kitchen-inventory"],
              by: "Claude",
            },
          ],
        },
        { want: "How early can we get in to set up?", details: "Find out whether the booking includes time to arrange the tables." },
        { want: "What needs cleaning before we return the key?", details: "Check the hall’s rules for dishes, trash and folding chairs." },
      ],
    },
  },
} satisfies Persona;
