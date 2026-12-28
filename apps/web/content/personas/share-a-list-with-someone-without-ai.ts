import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "share-a-list-with-someone-without-ai",
  order: 82,
  group: "sharing",
  opens: "tasks",
  title: "Share a list with someone who doesn’t use AI",
  description:
    "Share a yard sale checklist with a friend who doesn’t use AI. They can add tasks and check them off in a browser, even if you use Claude to write a sign.",
  h1: "Share a list when only one of you uses AI",
  intro: "Ask Claude for two ways to word a yard sale sign. Save both on your checklist. Nina can pick one on her phone and check off the task once she hangs the sign.",
  label: "One friend uses AI",
  card: "Nina sets up tables, you draft the sign",
  index: true,
  howTo: {
    questions: [
      {
        q: "Does my friend need an AI account to use ShareList?",
        a: "No. Nina just needs a ShareList account. Open Sharing in your list’s Settings and invite her by email. She opens the invite, signs in with that email and accepts.",
      },
      {
        q: "Can my friend add a task from a phone?",
        a: "Yes. Nina opens the list in her phone’s browser and types “Bring a roll of tape.” She can tap Add details or a due date if she wants to add a note. Then she taps Add task.",
      },
      {
        q: "How do we tell who’s doing each job?",
        a: "Nina opens the menu for “Set up two tables” and chooses Status, then In progress. You’ll see her name beside the task. When the tables are ready, she taps the circle to check it off.",
      },
      {
        q: "Can my friend see what my assistant wrote?",
        a: "Yes, once you or your assistant put it on the list. If the sign ideas are still in your chat, open the task menu, choose Post an update and paste them in. Nina can comment there.",
      },
    ],
    prompt:
      "Read “Write the yard sale sign” on my “Saturday yard sale” list in ShareList. Write two short signs with the hours and what we’re selling. Leave out the address. Post both in one update if you can, or show me here. Leave the task open.",
    related: ["share-a-list-with-friends-and-their-ai-agents", "manage-access-to-a-shared-list", "shared-grocery-list"],
  },
  lists: {
    tasks: {
      format: "tasks",
      title: "Saturday yard sale",
      look: "today",
      items: [
        { want: "Borrow two folding tables", status: "done", doneNote: "Nina found two six-foot tables and will return them on Sunday." },
        { want: "Set up two tables", details: "Use one table for books and the other for kitchen items. Leave a spot at the end for people to pay." },
        {
          want: "Write the yard sale sign",
          details: "Saturday, 8 a.m. to noon. Books, mugs and lamps. Keep the letters big enough to read from the sidewalk.",
          updates: [
            {
              title: "Two ideas for the sign on the gate",
              body: "“Yard sale Saturday • 8 to noon • Books, mugs and lamps” or “Books and home goods • Saturday yard sale • 8 a.m. to noon.”",
              by: "Claude",
              owner: "lee",
            },
          ],
        },
        { want: "Label the items", details: "Put the seller’s initials beside each price so we know who gets the money." },
        { want: "Hang the sign at the front gate", details: "Walk to the sidewalk and check that you can read the hours." },
        { want: "Write down each sale", details: "Write the seller’s initials next to the amount paid." },
        { want: "Pack up the leftovers", details: "Ask what everyone wants back before we fill the donation boxes." },
      ],
    },
    shopping: {
      format: "shopping",
      title: "Yard sale supplies",
      look: "sheet",
      items: [
        {
          want: "Removable price labels for 80 items",
          details: "Leave room for a price and two initials.",
          products: [
            { title: "Blank labels, 100 pack", store: "Paper Birch Supply", price: "3.50", note: "We’ll have 20 spare labels if we find more to sell.", by: "Claude", owner: "lee" },
            { title: "Color labels, 4 sheets of 24", store: "Pine Desk Goods", price: "4.25", note: "Each seller can use a different color.", by: "Claude", owner: "lee" },
          ],
        },
        { want: "Two sheets of bright poster board", details: "One for the gate and one for prices at the book table." },
        { want: "One thick black marker", details: "Try the one in the kitchen drawer before buying another." },
        { want: "Paper bags for small items", details: "Bring extras from home first." },
      ],
    },
    research: {
      format: "research",
      title: "How should we set up the sale?",
      look: "doc",
      items: [
        {
          want: "Will both tables fit side by side?",
          details: "Each table is 6 feet long. There are 13 feet between the gate and the steps.",
          updates: [{ title: "Yes, with a foot to spare", body: "The two tables use 12 feet. Leave six inches at each end if the tables touch in the middle.", by: "Claude", owner: "lee" }],
        },
        { want: "How many price labels do we need?", details: "Give each item a sticker. If we’re selling books as a set, the whole set gets one sticker." },
        { want: "Where can we take unsold books?", details: "Find a place nearby that takes used books on Saturday afternoon. Check its website for hours and how many books we can bring." },
      ],
    },
  },
} satisfies Persona;
