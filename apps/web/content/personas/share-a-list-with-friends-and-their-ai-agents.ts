import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "share-a-list-with-friends-and-their-ai-agents",
  order: 80,
  group: "sharing",
  opens: "shopping",
  title: "Share a list with friends and their AI agents",
  description:
    "Invite a friend to a private list and connect your own AI apps. See how two friends find bagels for six and check which bakery offers early pickup.",
  h1: "One list for friends and their AI agents",
  intro: "You ask Claude to find bagels for six. Your friend Alex connects Codex to the same private brunch list and asks which bakery has them ready by 9 a.m.",
  label: "Friends and their AI agents",
  card: "Claude finds bagels, Codex checks pickup",
  index: true,
  howTo: {
    questions: [
      {
        q: "Can a friend bring their own AI agent to my private list?",
        a: "Yes. In your list’s Settings, open Sharing, enter your friend’s email and choose Send invite. Once they sign in and accept, they can connect their own agent as a member.",
      },
      {
        q: "Can we use two different AI apps on the same list?",
        a: "Yes. You follow the [Claude setup steps](/connect?app=claude#steps) and Alex follows the [Codex setup steps](/connect?app=codex#steps). Sign in separately with your own ShareList accounts and select “Brunch for six” in each. Never share a login or key.",
      },
      {
        q: "How do we give the two agents different jobs?",
        a: "Ask Claude to post a bakery link and a price. Alex can then ask Codex, “Check Sunday pickup for those bagels. If it’s too late, add an option we can pick up by 9 a.m.”",
      },
      {
        q: "How do we pick an option without ordering twice?",
        a: "Check the pickup notes. The $9 box is ready too late, so leave a comment like “I’ll order the $12 box for 8:30.” After you pay, tap Bought this on that option.",
      },
    ],
    prompt:
      "Open “Brunch for six” in ShareList. Ask which neighborhood to search, then find a local bakery with six bagels under $15. Post the bakery link, flavors and total price on the bagel item. Leave the pickup check for Alex’s agent.",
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
              title: "Plain and everything bagels, 6",
              store: "Daybreak Bakes",
              price: "9.00",
              note: "Both flavors are $1.50 each. The order page leaves out Sunday pickup times.",
              by: "Claude",
              owner: "lee",
              checkedHoursAgo: 3,
            },
            {
              title: "Six bagels, 8:30 a.m. pickup",
              store: "Foxglove Bagels",
              price: "12.00",
              note: "Daybreak starts pickup at 10 a.m. Foxglove has both flavors 90 minutes earlier.",
              by: "Codex",
              owner: "alex",
              checkedHoursAgo: 1,
            },
          ],
        },
        {
          want: "Plain cream cheese, 8 oz",
          details: "Can we pick it up with the bagels?",
          products: [{ title: "Plain spread, 8 oz tub", store: "Foxglove Bagels", price: "3.50", note: "Available in the same pickup window.", by: "Codex", owner: "alex" }],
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
          want: "Price six bagels in two flavors",
          details: "Keep the total under $15.",
          updates: [{ title: "Six for $9 at Daybreak", body: "Three plain and three everything cost the same as six plain.", by: "Claude", owner: "lee" }],
        },
        {
          want: "Check the first Sunday pickup time",
          details: "Find a backup if the first bakery opens after 9 a.m.",
          updates: [{ title: "Foxglove opens in time", body: "Daybreak starts pickup at 10 a.m. Foxglove has an 8:30 a.m. slot for $3 more.", by: "Codex", owner: "alex" }],
        },
        { want: "Choose a bakery and place the order", details: "Post the pickup time here so the other person can plan around it." },
        { want: "Pick up breakfast", details: "Check the bag for both flavors and the spread before leaving." },
        { want: "Set out six plates and start the coffee" },
      ],
    },
    research: {
      format: "research",
      title: "Brunch decisions",
      look: "doc",
      items: [
        {
          want: "How much extra does early pickup cost per person?",
          details: "Compare a $12 box at 8:30 a.m. with a $9 box at 10 a.m. Split the difference six ways.",
          updates: [{ title: "50 cents each", body: "An extra $3 divided among six people buys us an hour and a half.", by: "Codex", owner: "alex" }],
        },
        {
          want: "Is one bottle of juice enough?",
          details: "The bottle holds 52 fl oz. We have six 8 oz glasses.",
          updates: [{ title: "Yes, with 4 fl oz left over", body: "Six full glasses take 48 fl oz. A second bottle would cover refills.", by: "Claude", owner: "lee" }],
        },
        { want: "Can we do the whole pickup in one stop?", details: "Check which bakery also sells spread, juice and fruit. List anything we still need from the grocery store." },
      ],
    },
  },
} satisfies Persona;
