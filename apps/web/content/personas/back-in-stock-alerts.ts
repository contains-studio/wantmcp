import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "back-in-stock-alerts",
  order: 78,
  group: "deals",
  opens: "shopping",
  title: "How to get back-in-stock alerts for your size",
  description:
    "Look for the same shoes in your size at two stores. Set up a ShareList email alert for when an update shows a sold-out pair is back in stock.",
  h1: "Back-in-stock alerts for your size",
  intro: "Looking for green trail shoes in a men’s 10 wide? Ask your AI assistant to check two stores. Turn on Back in stock for an email when your list shows your size is back.",
  label: "Back-in-stock alerts",
  card: "Who has the green shoes in a 10 wide?",
  index: true,
  howTo: {
    questions: [
      {
        q: "How do I set up a back-in-stock alert?",
        a: "On your shopping list, open Settings, then Routines. Choose New routine, then Back in stock. Pick one item or the whole list. Choose how to get the alert and tap Make this routine.",
      },
      {
        q: "Does the Back in stock routine check store websites?",
        a: "No. It compares updates on your list. Ask your assistant to check each store again and update the price and stock on the same product. A new listing starts a separate history.",
      },
      {
        q: "How soon will I get a back-in-stock email?",
        a: "Choose “In the app and by email” and “Email me at once when it's back in stock” to hear as soon as your list shows it’s back. Turn off “Include unverified stock reports” to count store checks only.",
      },
      {
        q: "How is Back in stock different from Restock essentials?",
        a: "Back in stock tells you when your list shows the store has your shoes again. Restock essentials can ask if you need more detergent a few weeks after you mark it bought.",
      },
    ],
    prompt:
      "Open “Trail gear in my size” in ShareList. Check two stores for green trail shoes in men’s 10 wide. Add each store’s link, price and whether that size is in stock. Update the same listings if they’re already there. Say if you can’t check the size.",
    related: ["wait-for-the-right-price", "track-prices-with-chatgpt-or-claude", "shared-grocery-list"],
  },
  lists: {
    shopping: {
      format: "shopping",
      title: "Trail gear in my size",
      look: "sheet",
      items: [
        {
          want: "Green trail shoes, men’s 10 wide",
          details: "Pick green first, then look for size 10 wide. Keep a separate listing for each store.",
          products: [
            {
              title: "Pine Loop 3, green, men’s 10 wide",
              store: "Switchback Supply",
              price: "119.00",
              by: "Claude",
              image: "shoe",
              checkedHoursAgo: 1,
              note: "The store showed the wide pair as sold out yesterday. Today it’s available to ship.",
            },
            {
              title: "Pine Loop 3, green, men’s 10 wide",
              store: "Juniper Ridge Outfitters",
              price: "124.00",
              by: "ChatGPT",
              image: "shoe",
              inStock: false,
              checkedHoursAgo: 2,
              note: "The store has a regular 10, but the 10 wide is still sold out.",
            },
          ],
        },
        {
          want: "Rain jacket, men’s medium tall",
          details: "Any color works. I need the tall size because the regular sleeves are too short.",
          products: [
            { title: "Mistline rain jacket, navy, medium tall", store: "Switchback Supply", price: "89.00", by: "Claude", inStock: false },
          ],
        },
        {
          want: "18-liter backpack for a long torso",
          details: "Both sizes are on the same page. Make sure the store can ship the long one.",
          products: [
            { title: "Creek Bend 18, long", store: "Timber Post Gear", price: "65.00", by: "ChatGPT", note: "The store can ship the long one in orange." },
          ],
        },
        {
          want: "Short trail gaiters, large, one pair",
          details: "These covers keep dirt out of my shoes. I need a pair that fits over wide shoes. Skip single replacements.",
        },
      ],
    },
    tasks: {
      format: "tasks",
      title: "Before the next stock check",
      look: "today",
      items: [
        {
          want: "Write down the size, width and color for each item",
          status: "done",
          doneNote: "Added the full size from the label inside my old shoes.",
        },
        {
          want: "Double-check the size at each store",
          details: "Save a link, the price and whether the store has my size.",
          updates: [
            { title: "One store has the wide pair", body: "Switchback Supply has the green 10 wide for $119. Juniper Ridge has a regular 10 but no wide pairs.", by: "Claude" },
          ],
        },
        { want: "Set up Back in stock on the shopping list", details: "Choose email for items I need before the trip." },
        { want: "Check shipping dates before ordering", details: "If the shoes won’t arrive in time, see if I can pick them up." },
      ],
    },
    research: {
      format: "research",
      title: "Will this gear fit?",
      look: "doc",
      items: [
        {
          want: "How can I tell the wide shoes from the standard pair?",
          accepted: 0,
          updates: [
            {
              title: "Look for 10 W on this model",
              body: "The size chart lists 10 W and 10 separately. The product photo is the same for both.",
              links: ["https://example.org/pine-loop/size-chart"],
              by: "ChatGPT",
            },
          ],
        },
        {
          want: "Do both stores sell the rain jacket in tall?",
          updates: [
            {
              title: "Only Switchback lists a tall size",
              body: "Switchback sells medium tall, but it’s sold out. The other store’s size chart stops at regular length.",
              links: ["https://example.com/mistline/lengths", "https://example.org/juniper/shells"],
              by: "Claude",
            },
          ],
        },
        { want: "Can I return the backpack at the store if the straps sit too low?" },
      ],
    },
  },
} satisfies Persona;
