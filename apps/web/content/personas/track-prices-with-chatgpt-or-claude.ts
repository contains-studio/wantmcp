import type { Persona } from "../../app/lib/personas.ts";
import { CHECKED, SRC } from "../../app/lib/sources.ts";

export default {
  slug: "track-prices-with-chatgpt-or-claude",
  order: 69,
  group: "deals",
  title: "Can ChatGPT or Claude track prices?",
  description:
    "Ask ChatGPT or Claude to check prices on a schedule. Save each price in ShareList and set an alert for when the headphones you want drop to $250.",
  h1: "Can ChatGPT or Claude track prices?",
  intro: "Yes. Ask for a price check or set a schedule. Save each price on your list to see what changed.",
  label: "Prices with ChatGPT or Claude",
  card: "Waiting for $279 headphones to drop to $250",
  index: true,
  guide: {
    action: { label: "Start a list", to: "/app/new" },
    checked: CHECKED,
    sections: [
      {
        q: "Which plans can add prices to ShareList?",
        rows: [
          ["All Claude plans", `On the free plan, you can [add one custom connector](${SRC.claudeConnectors}). That’s how you link Claude to ShareList.`],
          ["ChatGPT Business, Enterprise and Edu", `Use [ChatGPT on the web](${SRC.chatgptCustomMcp}). Your workspace has to let ChatGPT make changes to the list.`],
          ["Other ChatGPT plans", `Check [what your plan allows](${SRC.chatgptCustomMcp}). If ChatGPT can read the list but can’t add prices, type them in yourself.`],
        ],
      },
      {
        q: "Can ChatGPT track a price?",
        a: `Yes. Set up a [scheduled task](${SRC.chatgptScheduled}) to check again and send a push notification or email. The free plan allows three tasks at once.`,
      },
      {
        q: "Can Claude track a price?",
        a: `Yes, on a paid plan. A [scheduled task](${SRC.claudeScheduled}) can use the apps you’ve connected and check a price even while your computer is asleep.`,
      },
      {
        q: "Can I see who checked the price and when?",
        a: "Yes. Your list keeps the prices people and apps post. You can see who checked each price, when and whether it came from the store’s own page.",
      },
      {
        q: "Who checks the store for a new price?",
        a: "Ask your AI app to check. You can also schedule Agent checks in ShareList with your own API key, a private code from your AI provider.",
      },
      {
        q: "When can ShareList send me an alert?",
        a: "Set up alerts in Routines. When your list gets an update, you can hear about a price drop, a restock or [the price you want](/for/wait-for-the-right-price).",
      },
      {
        q: "Use a price watcher when",
        rows: [
          ["You want an email without using AI", `[Honey’s Droplist](${SRC.honeyDroplist}) can email you when a price drops at a [store it supports](${SRC.honeyStores}).`],
          ["You’re shopping on Amazon", `[Amazon’s assistant](${SRC.amazonAssistant}) can set a price alert and show up to a year of past prices.`],
          ["You want an app to buy it for you", `[Amazon](${SRC.amazonAssistant}) can buy at a price you set. In the US and Australia, [Google](${SRC.googleCheckout}) can buy with Google Pay. ShareList never buys anything.`],
        ],
      },
    ],
    next: {
      h: "Start your list",
      line: "Add the exact model and the most you’d pay. Connect your AI app, then ask it to check the price.",
      primary: { label: "Start a list", to: "/app/new" },
      secondary: { label: "Connect an agent", to: "/connect" },
    },
  },
  lists: {
    shopping: {
      format: "shopping",
      title: "What I’m waiting to buy",
      description: "I wrote the most I’d pay in each item’s details.",
      look: "sheet",
      items: [
        {
          want: "Over-ear noise-canceling headphones",
          details: "I’d pay up to $250.",
          products: [
            { title: "Stillwave over-ear headphones, black", store: "Harbor Electronics", price: "279.00", was: "329.00", earlier: ["329.00", "299.00"], by: "Claude" },
            { title: "Stillwave over-ear headphones, open box", store: "Switchyard", price: "259.00", earlier: ["269.00"], by: "ChatGPT", note: "The box has been opened. You still get the full warranty and 30 days to return them." },
          ],
        },
        {
          want: "Robot vacuum that empties itself",
          details: "I’d like to spend $400 or less.",
          products: [
            { title: "Sweepline S7 with self-emptying base", store: "Maple Street Home", price: "449.99", was: "599.99", earlier: ["599.99", "499.99"], by: "ChatGPT" },
            { title: "Dustwell R5 with self-emptying base", store: "Copperline Kitchen", price: "429.00", earlier: ["459.00"], by: "Claude", note: "The dust bag is smaller than the S7’s. Three bags cost $18." },
          ],
        },
        {
          want: "Hard-shell carry-on suitcase",
          details: "I wanted to stay under $150 and bought this one for $148.",
          bought: 0,
          products: [
            { title: "Hard-shell carry-on, 21 inch, spinner wheels", store: "Northway Supply", price: "148.00", was: "189.00", earlier: ["189.00", "169.00"], by: "Claude" },
            { title: "Expandable carry-on, 22 inch", store: "Lakeside Outfitters", price: "165.00", by: "ChatGPT" },
          ],
        },
      ],
    },
    tasks: {
      format: "tasks",
      title: "When to check prices again",
      look: "today",
      items: [
        {
          want: "Check prices every Sunday morning for anything I still need",
          details: "Add each new price to the same product so I can see how the price has changed.",
          status: "in_progress",
          claimedBy: "Claude",
          updates: [{ title: "The headphones are down $20 this week", body: "The black headphones went from $299 to $279. The vacuum still costs the same.", by: "Claude" }],
        },
        { want: "Check Cyber Monday prices on what’s left", dueInDays: 2 },
        { want: "Write down the most I’d pay for each item", status: "done", doneNote: "I used last year’s lowest prices to pick a budget for each item." },
        { want: "Decide if I’d buy headphones in an opened box" },
      ],
    },
    research: {
      format: "research",
      title: "Are these prices worth waiting for?",
      look: "doc",
      items: [
        {
          want: "Have these headphones ever sold for $250 or less?",
          accepted: 0,
          updates: [
            { title: "Yes, twice this year", body: "Past store listings show a price of $249 for a few days in July and again in early November.", links: ["https://example.com/headphone-price-archive"], by: "Claude" },
            { title: "An opened box could save more", body: "A few pairs in opened boxes sold for $229 to $239 and still had the full warranty.", links: ["https://example.org/open-box"], by: "ChatGPT" },
          ],
        },
        {
          want: "When do robot vacuums go on sale?",
          status: "in_progress",
          updates: [{ title: "Late November and when a new model comes out", body: "Two stores on this list cut the price of last year’s model in November and again in March.", links: ["https://example.com/vacuum-markdowns"], by: "ChatGPT" }],
        },
        { want: "Is it worth $120 more for a vacuum that empties itself?" },
      ],
    },
  },
} satisfies Persona;
