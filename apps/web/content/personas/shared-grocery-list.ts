import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "shared-grocery-list",
  order: 72,
  group: "home",
  title: "Shared grocery list for families and roommates",
  description:
    "Start a shared grocery list with quantities and backup choices. Invite your household to add items, check off purchases and see what’s left to buy.",
  h1: "Keep one shared grocery list",
  intro: "Add quantities and backup choices. Check off the milk so nobody buys it twice.",
  label: "Shared grocery list",
  card: "Two cartons of oat milk or a half gallon",
  index: true,
  howTo: {
    questions: [
      {
        q: "How do I share a grocery list with someone?",
        a: "In ShareList, open your list’s Settings, choose Sharing and invite them by email. Once they join, you can both add groceries, leave comments and mark items bought.",
      },
      {
        q: "How do we avoid buying the same groceries twice?",
        a: "Split the aisles or comment on an item to say you’re getting it. In the Checklist layout, tap the circle beside it to mark it bought.",
      },
      {
        q: "Where do I put substitutes if something is sold out?",
        a: "Put the amount in the item name and the backup in Details. For two 32 oz cartons of oat milk, try “A half gallon also works. Unsweetened only.”",
      },
      {
        q: "Can I repeat grocery items every week?",
        a: "Yes. Under Routines in Settings, choose New routine, then Restock essentials. Set a one-week wait for an item. A week after you mark it bought, choose Add it back or Not this time.",
      },
    ],
    prompt:
      "Open “This week’s groceries” in ShareList. Ask which store I use, then compare package sizes for the yogurt and oat milk. Post the store links, total price for the amount I need and cost per ounce. Flag any prices you can’t verify.",
    related: ["shared-shopping-list-for-couples", "potluck-sign-up-sheet", "household-admin-list"],
  },
  lists: {
    shopping: {
      format: "shopping",
      title: "This week’s groceries",
      look: "today",
      items: [
        {
          want: "Plain yogurt, 32 oz",
          details: "Two smaller tubs work too. Check the price per ounce.",
          products: [
            { title: "Plain yogurt, 32 oz tub", store: "Clover Lane Market", price: "4.16", note: "13 cents per ounce.", by: "Claude" },
            { title: "Plain yogurt, two 16 oz tubs", store: "Orchard Row Foods", price: "4.80", note: "15 cents per ounce.", by: "ChatGPT" },
          ],
        },
        {
          want: "Oat milk, two 32 oz cartons",
          details: "A half gallon also works. Unsweetened only.",
          products: [{ title: "Unsweetened oat milk, half gallon", store: "Clover Lane Market", price: "3.84", note: "6 cents per ounce.", by: "Claude" }],
        },
        { want: "Eggs, 1 dozen", details: "We still have half a carton. Skip the 18-pack." },
        { want: "Bell peppers, 3", details: "Any color. Two for fajitas and one for lunches." },
        { want: "Black beans, two 15 oz cans", details: "Pinto beans are fine too." },
        { want: "Tortillas, 12", details: "Small corn or flour tortillas." },
        { want: "Bananas, 6", details: "Three ripe and three green." },
        {
          want: "Rolled oats, 18 oz",
          details: "Old-fashioned oats for breakfast.",
          bought: 0,
          products: [{ title: "Old-fashioned rolled oats, 18 oz", store: "Orchard Row Foods", price: "2.70", by: "ChatGPT" }],
        },
      ],
    },
    tasks: {
      format: "tasks",
      title: "Before the grocery run",
      look: "today",
      items: [
        { want: "Check the fridge before adding dairy", details: "Count eggs and check how much yogurt is left.", status: "done", doneNote: "Six eggs left. We’re out of yogurt." },
        {
          want: "Combine ingredients for dinners and packed lunches",
          updates: [{ title: "Three peppers cover both meals", body: "The fajitas take two peppers. Cut the third into strips for lunch boxes.", by: "Claude" }],
        },
        { want: "Split the shopping by aisle", details: "One person can pick up produce and dairy while the other gets pantry items." },
        { want: "Check for last-minute additions before checkout" },
      ],
    },
    research: {
      format: "research",
      title: "Which package should we buy?",
      look: "doc",
      items: [
        {
          want: "Is one large tub of yogurt cheaper than two small ones?",
          accepted: 0,
          updates: [
            {
              title: "The big tub saves 64 cents",
              body: "Both options give you 32 oz. The large tub costs $4.16 and the two smaller tubs cost $4.80 together.",
              links: ["https://example.com/yogurt-tub", "https://example.org/yogurt-pair"],
              by: "Claude",
            },
          ],
        },
        { want: "Does the half-gallon carton come in an unsweetened version?", details: "Check the label for the exact variety." },
        { want: "Which store sells tortillas in a pack of 12?", details: "Compare the pack price with two packs of six." },
      ],
    },
  },
} satisfies Persona;
