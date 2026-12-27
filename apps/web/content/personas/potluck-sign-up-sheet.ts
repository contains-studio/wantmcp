import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "potluck-sign-up-sheet",
  order: 73,
  group: "events",
  opens: "tasks",
  title: "Potluck sign-up sheet for dishes and servings",
  description:
    "Make a potluck sign-up sheet for 12. Invite friends to choose a dish and say how many people it serves. See what’s still missing before dinner.",
  h1: "Potluck sign-up sheet for 12",
  intro: "Maya’s bringing eight lemon bars for 12 people. Add “Bring four cookies” to the shared sign-up sheet so a friend can take care of the rest.",
  label: "Potluck sign-up sheet",
  card: "Eight lemon bars, four more servings to go",
  index: true,
  howTo: {
    questions: [
      {
        q: "What goes on a potluck sign-up sheet?",
        a: "For each dish, write down who’s bringing it and how many people it serves. Two pots of chili that serve six each give everyone one bowl. Add drinks, bowls, spoons and napkins too.",
      },
      {
        q: "Can people sign up with just a link?",
        a: "No. A public link lets people read the list. To let them sign up, open Sharing in the list’s Settings and invite them by email. They sign in with that address and accept the invite.",
      },
      {
        q: "How do we avoid bringing the same dish?",
        a: "Pick a dish nobody’s taken yet. Open its menu, choose Status, then In progress. Your name will show up beside it. Post an update like “I’ll bring black bean chili for six.”",
      },
      {
        q: "What if there aren’t enough servings for everyone?",
        a: "Add a task for exactly what’s missing. If you have eight lemon bars and need dessert for 12, ask someone to bring four cookies. That’s one treat per person.",
      },
    ],
    prompt:
      "Read the updates and comments on “Chili night for 12” in ShareList. Who’s bringing each dish? How many does it serve? Tell me if two people picked the same dish or if we’re short on anything. Say which amounts are missing. Don’t change the list.",
    related: ["shared-grocery-list", "community-event-volunteer-plan", "group-trip-planning-list"],
  },
  lists: {
    tasks: {
      format: "tasks",
      title: "Chili night for 12",
      look: "today",
      items: [
        { want: "Black bean chili for 6", details: "Bring a ladle and tell us which toppings you’ll bring." },
        { want: "Turkey chili for 6", details: "Bring a second ladle. Say how spicy it is in your update." },
        { want: "Cornbread, 12 squares", details: "Cut it before you come so everyone can take a piece." },
        { want: "Slaw for 12", details: "Bring the dressing on the side and a pair of tongs." },
        {
          want: "Dessert, 12 pieces",
          details: "Tell us what you’re bringing and how many pieces you’ll have.",
          updates: [{ title: "We still need dessert for four", body: "Maya can bring eight lemon bars. Can someone bring four cookies?", by: "Claude" }],
        },
        { want: "Drinks, 12 cans", details: "A mix of plain and flavored sparkling water works." },
        { want: "Bowls, spoons and napkins for 12", details: "Check the hall kitchen before you buy anything.", status: "done", doneNote: "Sam found a full set in the hall kitchen." },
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
          want: "12 folded cards to label the dishes",
          details: "Leave space to write the ingredients.",
          products: [{ title: "12 blank place cards", store: "Paper Birch Supply", price: "3.25", by: "ChatGPT" }],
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
          want: "What’s in the hall kitchen already?",
          accepted: 0,
          updates: [
            {
              title: "Bowls and spoons for 16",
              body: "The hall has 16 bowls and 16 spoons. It doesn’t have ladles or tongs, so ask the cooks to bring those.",
              links: ["https://example.org/hall-kitchen-inventory"],
              by: "Claude",
            },
          ],
        },
        { want: "How early can we get in to set up?", details: "Ask when we can pick up the key and whether we’ll have time to arrange the tables." },
        { want: "What needs cleaning before we return the key?", details: "Check the hall’s rules for dishes, trash and folding chairs." },
      ],
    },
  },
} satisfies Persona;
