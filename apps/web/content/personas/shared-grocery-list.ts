import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "shared-grocery-list",
  order: 72,
  group: "home",
  title: "Shared grocery list for families and roommates",
  description:
    "Make a shared grocery list for your family or roommates. Say how much to buy, suggest swaps if the store runs out and check off what you’ve bought.",
  h1: "Keep one shared grocery list",
  intro: "You grab the oat milk and check it off. Your roommate sees it’s covered and picks up the eggs. You both use the same grocery list.",
  label: "Shared grocery list",
  card: "Who’s picking up the oat milk?",
  index: true,
  howTo: {
    questions: [
      {
        q: "How do I share a grocery list with someone?",
        a: "Open your grocery list in ShareList. Go to Settings, choose Sharing and send an email invite. Once the other person joins, you can both add groceries, leave comments and check off what you buy.",
      },
      {
        q: "How do we avoid buying the same groceries twice?",
        a: "Leave a comment like “I’ll get the milk” before you head to the store. Once you buy it, tap the circle next to it in the Checklist layout. Everyone can see it’s checked off.",
      },
      {
        q: "Where can I say what to buy if the store runs out?",
        a: "Put the amount in the item name, like “Oat milk, two 32 oz cartons.” In Details, write what else would work. Try “A half gallon is fine too. Unsweetened only.”",
      },
      {
        q: "Can I add the same groceries back each week?",
        a: "Yes. In Settings, open Routines. Choose New routine, then Restock essentials. Pick an item and set the wait to one week. A week after you check it off, you can choose Add it back or Not this time.",
      },
    ],
    prompt:
      "Read “This week’s groceries” in ShareList. Ask where I shop. Which sizes of yogurt and oat milk cost the least for the amounts I need? Add a store link, total price and price per ounce for each. Tell me if you can’t check a price.",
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
          details: "A half gallon is fine too. Unsweetened only.",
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
        { want: "Check the fridge for eggs and yogurt", details: "How many eggs and how much yogurt do we have left?", status: "done", doneNote: "Six eggs left. We’re out of yogurt." },
        {
          want: "Count the peppers for dinner and lunches",
          updates: [{ title: "Three peppers cover both meals", body: "The fajitas take two peppers. Cut the third into strips for lunch boxes.", by: "Claude" }],
        },
        { want: "Split the shopping by aisle", details: "One of us can get the fruit, vegetables and yogurt. The other can get beans, oats and tortillas." },
        { want: "Check the list one more time before we pay" },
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
        { want: "Can we get a half gallon of unsweetened oat milk?", details: "Look for “unsweetened” on the carton." },
        { want: "Which store sells tortillas in a pack of 12?", details: "Does it cost less than two packs of six?" },
      ],
    },
  },
} satisfies Persona;
