import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "share-a-list-with-friends-and-their-ai-agents",
  order: 80,
  group: "sharing",
  opens: "shopping",
  title: "Share a list with friends and their AI agents",
  description:
    "Share a private brunch list with a friend. Use Claude to find six bagels under $15 and let your friend check Sunday pickup times with Codex.",
  h1: "One list for friends and their AI agents",
  intro: "Ask Claude to find six bagels for under $15 and save the bakery link on your brunch list. Your friend Alex can ask Codex if pickup by 9 a.m. Sunday works.",
  label: "Friends and their AI agents",
  card: "Claude finds bagels, Codex checks pickup",
  index: true,
  howTo: {
    questions: [
      {
        q: "Can a friend bring their own AI agent to my private list?",
        a: "Yes. In your list’s Settings, open Sharing, enter your friend’s email and choose Send invite. Once they sign in and accept, they can connect their own AI app to the list.",
      },
      {
        q: "Can we use two different AI apps on the same list?",
        a: "Yes. You can [set up Claude](/connect?app=claude#steps) while Alex [sets up Codex](/connect?app=codex#steps). Each of you signs in to your own ShareList account and picks “Brunch for six” as the list. Keep your logins and keys private.",
      },
      {
        q: "What should each of us ask our AI app to do?",
        a: "Ask Claude to post a bakery link and a price. Then Alex can ask Codex, “Can we pick up those bagels by 9 a.m. Sunday? If we can’t, add a bakery where we can.”",
      },
      {
        q: "How do we avoid ordering the bagels twice?",
        a: "Pick one person to order. The $9 box won’t be ready in time, so you could comment “I’ll order the $12 box for 8:30.” After you pay, tap Bought this on the $12 box.",
      },
    ],
    prompt:
      "Open “Brunch for six” in ShareList. Ask for my neighborhood. Find a bakery that sells three plain and three everything bagels for under $15. Add the link, flavors and total to the bagel item. Alex will check pickup times. Don’t place an order.",
    related: ["use-the-same-ai-app-with-a-friend", "share-a-list-with-someone-without-ai", "potluck-sign-up-sheet"],
  },
  lists: {
    shopping: {
      format: "shopping",
      title: "Brunch for six",
      look: "sheet",
      items: [
        {
          want: "Six bagels under $15",
          details: "Three plain and three everything. We need Sunday pickup by 9 a.m.",
          products: [
            {
              title: "Three plain and three everything bagels",
              store: "Daybreak Bakes",
              price: "9.00",
              note: "Both flavors cost $1.50 each. The order page doesn’t say when Sunday pickup starts.",
              by: "Claude",
              owner: "lee",
              checkedHoursAgo: 3,
            },
            {
              title: "Six bagels, 8:30 a.m. pickup",
              store: "Foxglove Bagels",
              price: "12.00",
              note: "Foxglove can have both flavors ready by 8:30 a.m. on Sunday. Daybreak’s first pickup is at 10.",
              by: "Codex",
              owner: "alex",
              checkedHoursAgo: 1,
            },
          ],
        },
        {
          want: "Plain cream cheese, 8 oz",
          details: "Can we pick it up with the bagels?",
          products: [{ title: "Plain cream cheese, 8 oz tub", store: "Foxglove Bagels", price: "3.50", note: "You can pick it up with the bagels at 8:30.", by: "Codex", owner: "alex" }],
        },
        { want: "Orange juice, at least 48 fl oz", details: "One 8 oz glass per person." },
        { want: "Fruit for six", details: "Look for a tray under $12 or two baskets of berries." },
        { want: "Ground coffee, 12 oz", details: "Medium roast for a drip coffee maker." },
      ],
    },
    tasks: {
      format: "tasks",
      title: "Before Sunday brunch",
      look: "today",
      items: [
        {
          want: "Find the price of six bagels",
          details: "Three plain and three everything for under $15 total.",
          updates: [{ title: "Six for $9 at Daybreak", body: "Three plain and three everything cost the same as six plain.", by: "Claude", owner: "lee" }],
        },
        {
          want: "Check the first Sunday pickup time",
          details: "If pickup starts after 9 a.m., check another bakery.",
          updates: [{ title: "Foxglove has an 8:30 a.m. pickup", body: "Daybreak starts pickup at 10 a.m. The bagels at Foxglove cost $3 more, but we can get them 90 minutes earlier.", by: "Codex", owner: "alex" }],
        },
        { want: "Choose a bakery and place the order", details: "Post the pickup time here so the other person can plan around it." },
        { want: "Pick up breakfast", details: "Check the bag for both flavors and the cream cheese before leaving." },
        { want: "Set out six plates and start the coffee" },
      ],
    },
    research: {
      format: "research",
      title: "Can we get everything in one stop?",
      look: "doc",
      items: [
        {
          want: "How much extra does early pickup cost per person?",
          details: "Compare a $12 box at 8:30 a.m. with a $9 box at 10 a.m. Split the difference six ways.",
          updates: [{ title: "50 cents each", body: "We can pick up the bagels 90 minutes earlier for $3 more. Split six ways, that’s 50 cents each.", by: "Codex", owner: "alex" }],
        },
        {
          want: "Is one bottle of juice enough?",
          details: "The bottle holds 52 fl oz. We have six 8 oz glasses.",
          updates: [{ title: "Yes, with 4 fl oz left over", body: "Six full glasses take 48 fl oz. A second bottle would cover refills.", by: "Claude", owner: "lee" }],
        },
        { want: "Can we get everything at one bakery?", details: "Check which bakery also sells cream cheese, juice, fruit and coffee. What do we still need from the grocery store?" },
      ],
    },
  },
} satisfies Persona;
