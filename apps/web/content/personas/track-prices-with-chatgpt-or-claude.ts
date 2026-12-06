import type { Persona } from "../../app/lib/personas.ts";
import { CHECKED, SRC } from "../../app/lib/sources.ts";

export default {
  slug: "track-prices-with-chatgpt-or-claude",
  order: 69,
  group: "deals",
  title: "Can ChatGPT or Claude track prices?",
  description:
    "ChatGPT and Claude can check a price when you ask, or on a schedule. A list keeps every check, with who looked and when, and reminds you at your number.",
  h1: "Can ChatGPT or Claude track prices?",
  intro: "Yes, when you ask or on a schedule. A list keeps every check and reminds you at your number.",
  label: "Prices with ChatGPT or Claude",
  card: "Every check kept; told when it's at your number",
  index: true,
  guide: {
    action: { label: "Start a list", to: "/app/new" },
    checked: CHECKED,
    sections: [
      {
        q: "Which plans can post prices to a list?",
        rows: [
          ["Claude, every plan", `Yes. Free [allows one custom connector](${SRC.claudeConnectors}), and this can be it.`],
          ["ChatGPT Business, Enterprise and Edu", `Yes, [on the web](${SRC.chatgptCustomMcp}).`],
          ["ChatGPT Pro", `It can [read a list](${SRC.chatgptCustomMcp}). It can't post to one.`],
          ["ChatGPT Free, Go and Plus", `[OpenAI's page](${SRC.chatgptCustomMcp}) on custom servers doesn't list these plans.`],
        ],
      },
      {
        q: "Can ChatGPT track a price?",
        a: `Yes. A [scheduled task](${SRC.chatgptScheduled}) can look again on a schedule and notify you by push or email. Free allows 3 tasks at a time.`,
      },
      {
        q: "Can Claude track a price?",
        a: `On a paid plan, yes. A [scheduled task](${SRC.claudeScheduled}) runs even while your computer is asleep, and can use your connectors.`,
      },
      {
        q: "Where does each price go?",
        a: "On your list, with who looked, when, and whether it was read on the store's own page. The history stays.",
      },
      {
        q: "Does The Want MCP watch prices?",
        a: "Your agent or a scheduled API-key routine checks prices. Routines tell you on price drops, back-in-stock items, or [your number](/for/wait-for-the-right-price).",
      },
      {
        q: "Use a price watcher when",
        rows: [
          ["You want it watched with no assistant", `[Honey's Droplist](${SRC.honeyDroplist}) emails you when a store drops the price, at [select stores](${SRC.honeyStores}).`],
          ["It's on Amazon", `[Amazon's assistant](${SRC.amazonAssistant}) sets price alerts and shows up to a year of price history.`],
          ["You want it bought for you", `[Amazon's](${SRC.amazonAssistant}) can buy at a set price. Google's [agentic checkout](${SRC.googleCheckout}) buys with Google Pay, in the US and Australia. We never buy.`],
        ],
      },
    ],
    next: {
      h: "Start your list",
      line: "Write the exact model and your number. Then connect the AI app you use.",
      primary: { label: "Start a list", to: "/app/new" },
      secondary: { label: "Connect an agent", to: "/connect" },
    },
  },
  lists: {
    shopping: {
      format: "shopping",
      title: "Waiting for my price",
      description: "Each target price is in the details.",
      look: "sheet",
      items: [
        {
          want: "Over-ear noise-canceling headphones",
          details: "Target: $250 or less.",
          products: [
            { title: "Stillwave over-ear headphones, black", store: "Harbor Electronics", price: "279.00", was: "329.00", earlier: ["329.00", "299.00"], by: "Claude" },
            { title: "Stillwave over-ear headphones, open box", store: "Switchyard", price: "259.00", earlier: ["269.00"], by: "ChatGPT", note: "Open box, full warranty, 30-day returns." },
          ],
        },
        {
          want: "Robot vacuum with a self-empty base",
          details: "Target: $400.",
          products: [
            { title: "Sweepline S7 with self-empty base", store: "Maple Street Home", price: "449.99", was: "599.99", earlier: ["599.99", "499.99"], by: "ChatGPT" },
            { title: "Dustwell R5 with self-empty base", store: "Copperline Kitchen", price: "429.00", earlier: ["459.00"], by: "Claude", note: "A smaller dust bag than the S7's; bags are $18 for three." },
          ],
        },
        {
          want: "Hard-shell carry-on suitcase",
          details: "Target: $150. Bought when it got there.",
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
      title: "Keeping the prices fresh",
      look: "today",
      items: [
        {
          want: "Re-check every open item on Sunday mornings",
          details: "Post the new price on the same product, so the history builds up.",
          status: "in_progress",
          claimedBy: "Claude",
          updates: [{ title: "This week's prices are in", body: "The headphones dropped $20. The vacuum didn't move.", by: "Claude" }],
        },
        { want: "Ask for Cyber Monday prices on everything still open", dueInDays: 2 },
        { want: "Write a target price under each item", status: "done", doneNote: "Targets set from the lowest prices found for last year." },
        { want: "Decide if an open-box pair is fine" },
      ],
    },
    research: {
      format: "research",
      title: "Is my number realistic?",
      look: "doc",
      items: [
        {
          want: "Have these headphones ever sold for $250?",
          accepted: 0,
          updates: [
            { title: "Yes, twice this year", body: "Archived store pages show $249 for a few days in July and again in early November.", links: ["https://example.com/headphone-price-archive"], by: "Claude" },
            { title: "Open-box pairs have gone lower", body: "A few open-box listings sold at $229 to $239, with the full warranty.", links: ["https://example.org/open-box"], by: "ChatGPT" },
          ],
        },
        {
          want: "When do robot vacuums usually get marked down?",
          status: "in_progress",
          updates: [{ title: "Late November, and when a new model arrives", body: "Two stores on this list cut last year's model in November and again in March.", links: ["https://example.com/vacuum-markdowns"], by: "ChatGPT" }],
        },
        { want: "Is the self-empty base worth $120 more?" },
      ],
    },
  },
} satisfies Persona;
