import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "share-a-list-with-someone-without-ai",
  order: 82,
  group: "sharing",
  opens: "tasks",
  title: "Share a list with someone who doesn’t use AI",
  description:
    "Plan a yard sale on one private checklist. Your friend can add jobs and check them off in a browser while you use an AI assistant to draft a sign.",
  h1: "Share a list when only one of you uses AI",
  intro: "Nina can check off yard sale jobs in her browser. If you ask an assistant to draft a sign, save the wording on the task so she can use it too.",
  label: "One friend uses AI",
  card: "Nina sets up tables, you draft the sign",
  index: true,
  howTo: {
    questions: [
      {
        q: "Does my friend need an AI account to use ShareList?",
        a: "No. Invite Nina by email under Sharing in your list’s Settings. She opens the invitation, signs in to ShareList and accepts. She can skip connecting an assistant.",
      },
      {
        q: "Can my friend add a task from a phone?",
        a: "Yes. On the checklist in her browser, Nina can type “Bring a roll of tape,” choose Add details or a due date if needed, then tap Add task.",
      },
      {
        q: "How do we tell who’s doing each job?",
        a: "Nina can open the menu on “Set up two tables,” choose Status and select In progress. You’ll see her name beside the task. She taps the circle when the tables are ready.",
      },
      {
        q: "Can my friend see what my assistant wrote?",
        a: "Nina can read what you or your assistant post to the list. If the draft is still in your chat, open the task menu, choose Post an update and paste the wording. She can comment there.",
      },
    ],
    prompt:
      "Read “Saturday yard sale” in ShareList. Draft two short signs using the hours and items in the sign task. Leave out the address. Post both versions as one update if you have write access, or show me the wording here. Leave the task open.",
    related: ["share-a-list-with-friends-and-their-ai-agents", "manage-access-to-a-shared-list", "shared-grocery-list"],
  },
  lists: {
    tasks: {
      format: "tasks",
      title: "Saturday yard sale",
      look: "today",
      items: [
        { want: "Borrow two folding tables", status: "done", doneNote: "Nina found two six-foot tables and will return them on Sunday." },
        { want: "Set up two tables", details: "One for books and one for kitchenware. Leave a spot at the end for checkout." },
        {
          want: "Write the yard sale sign",
          details: "Saturday, 8 a.m. to noon. Books, mugs and lamps. Keep the letters big enough to read from the sidewalk.",
          updates: [
            {
              title: "Two drafts for the front gate",
              body: "“Yard sale Saturday • 8 to noon • Books, mugs and lamps” or “Books and home goods • Saturday yard sale • 8 a.m. to noon.”",
              by: "Claude",
              owner: "lee",
            },
          ],
        },
        { want: "Label the items", details: "Put each person’s initials beside the price so we can sort out sales later." },
        { want: "Hang the sign at the front gate", details: "Walk to the sidewalk and check that you can read the hours." },
        { want: "Keep a tally at checkout", details: "Record the initials and amount for each sale." },
        { want: "Pack up the leftovers", details: "Set aside anything its owner wants back before filling donation boxes." },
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
            { title: "Blank labels, 100 pack", store: "Paper Birch Supply", price: "3.50", note: "Twenty spare labels for last-minute additions.", by: "Claude", owner: "lee" },
            { title: "Color labels, 4 sheets of 24", store: "Pine Desk Goods", price: "4.25", note: "Each seller can use a different color.", by: "Claude", owner: "lee" },
          ],
        },
        { want: "Two sheets of bright poster board", details: "One for the gate and one for prices at the book table." },
        { want: "One thick black marker", details: "Try the one in the kitchen drawer before buying another." },
        { want: "Paper bags for small purchases", details: "Bring extras from home first." },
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
        { want: "How many price labels do we need?", details: "Count individual items and bundles separately. Each bundle needs one sticker." },
        { want: "Where can we take unsold books?", details: "Find a nearby donation site that accepts used books on Saturday afternoon. Check its own page for hours and limits." },
      ],
    },
  },
} satisfies Persona;
