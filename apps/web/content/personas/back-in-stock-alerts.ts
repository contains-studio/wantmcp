import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "back-in-stock-alerts",
  order: 78,
  group: "deals",
  opens: "shopping",
  title: "How to get back-in-stock alerts for your size",
  description:
    "Track the same size and color at several stores. Set up a ShareList alert when a new stock report shows a sold-out product is available again.",
  h1: "Back-in-stock alerts for your size",
  intro: "Ask your agent to post stock checks for your size. Turn on Back in stock for an email when a new report shows it’s available again.",
  label: "Back-in-stock alerts",
  card: "The green pair in a 10 wide, at two stores",
  index: true,
  howTo: {
    questions: [
      {
        q: "How do I set up a back-in-stock alert?",
        a: "Open your shopping list’s Settings, then Routines. Choose New routine and Back in stock. Pick one item or the whole list, choose how to hear about it and select Make this routine.",
      },
      {
        q: "Does the Back in stock routine check store websites?",
        a: "No. It compares stock reports on your list. Ask your agent to recheck each store and post the price and stock on the same product. A new listing starts its own history.",
      },
      {
        q: "Can I get an email as soon as my size comes back?",
        a: "Choose “In the app and by email” and check “Email me at once.” The email depends on a new stock report. For store checks only, turn off “Include unverified stock reports.”",
      },
      {
        q: "How is Back in stock different from Restock essentials?",
        a: "Back in stock tells you when a store has the shoes again. Restock essentials offers to put an item like detergent back on your list a few weeks after you mark it bought.",
      },
    ],
    prompt:
      "Open “Trail gear in my size” in ShareList. Check the green trail shoes in men’s 10 wide at two stores. Post each store’s link, price and stock for that size. Update existing listings where possible. If the size is unclear, say so.",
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
          details: "Select green first, then check the wide width in size 10. Keep a separate listing for each store.",
          products: [
            {
              title: "Pine Loop 3, green, men’s 10 wide",
              store: "Switchback Supply",
              price: "119.00",
              by: "Claude",
              image: "shoe",
              checkedHoursAgo: 1,
              note: "The wide pair is available for shipping. The store showed it as sold out yesterday.",
            },
            {
              title: "Pine Loop 3, green, men’s 10 wide",
              store: "Juniper Ridge Outfitters",
              price: "124.00",
              by: "ChatGPT",
              image: "shoe",
              inStock: false,
              checkedHoursAgo: 2,
              note: "Size 10 is available in standard width. The wide pair is still sold out.",
            },
          ],
        },
        {
          want: "Rain shell, men’s medium tall",
          details: "Check the tall cut in any color. The regular sleeves are too short.",
          products: [
            { title: "Mistline shell, navy, medium tall", store: "Switchback Supply", price: "89.00", by: "Claude", inStock: false },
          ],
        },
        {
          want: "Daypack, 18 liters, long torso",
          details: "The long and short versions share a product page. Check which one ships.",
          products: [
            { title: "Creek Bend 18, long", store: "Timber Post Gear", price: "65.00", by: "ChatGPT", note: "The long pack ships in orange." },
          ],
        },
        {
          want: "Short trail gaiters, large, one pair",
          details: "Look for a pair that fits over wide shoes. Skip single replacements.",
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
          want: "Check the selected size on each store page",
          details: "Save each store’s product link with its price and stock.",
          updates: [
            { title: "One store has the wide pair", body: "Switchback Supply has the green 10 wide for $119. Juniper Ridge still has just the standard width.", by: "Claude" },
          ],
        },
        { want: "Set up Back in stock on the shopping list", details: "Choose email for items I need before the trip." },
        { want: "Check shipping dates before ordering", details: "Compare pickup if the delivery window is too late." },
      ],
    },
    research: {
      format: "research",
      title: "Is it the right version?",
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
          want: "Does the rain shell come in tall at both stores?",
          updates: [
            {
              title: "Only one lists a tall cut",
              body: "Switchback Supply lists medium tall as sold out. The other store’s size chart stops at regular length.",
              links: ["https://example.com/mistline/lengths", "https://example.org/juniper/shells"],
              by: "Claude",
            },
          ],
        },
        { want: "Can I return the daypack in store if the straps sit too low?" },
      ],
    },
  },
} satisfies Persona;
