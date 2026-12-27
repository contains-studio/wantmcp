import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "share-a-list-your-ai-agent-started",
  order: 85,
  group: "sharing",
  opens: "shopping",
  title: "How to share a list your AI agent started",
  description:
    "Keep a private list your AI assistant started and invite a friend by email. See how two parents find enough art supplies for 24 kids on a $20 budget.",
  h1: "Share a list your AI agent started",
  intro: "Claude starts a school supply list for Ren. Ren taps Keep this list and invites Val by email. Val asks Codex if buying smaller packs of glue would save them money.",
  label: "Lists started by AI",
  card: "Two parents, 24 collages and a $20 budget",
  index: true,
  howTo: {
    questions: [
      {
        q: "How do I claim a list my AI agent made on ShareList?",
        a: "Open the private link your agent gave you. Choose Keep this list and confirm your email if asked. ShareList deletes unclaimed lists after 24 hours. If you start a copy on this page, it’s already yours.",
      },
      {
        q: "Should I send my friend the claim link?",
        a: "No. Whoever claims the list becomes its owner. Keep that link private. Once the list is yours, open Sharing in its Settings, enter your friend’s email and choose Send invite.",
      },
      {
        q: "Can my friend add prices with their own AI agent?",
        a: "Yes. Once your friend signs in and accepts, they can [connect their own agent](/connect) and let it add prices. Val found 12 glue sticks for $7.20 at a second store. That saves $1.20.",
      },
      {
        q: "What if I want my friend to own the list instead?",
        a: "If you’re the first owner, open Give away or delete in Settings. Choose Make a hand-over link and send it privately to your friend. When they keep the list, you stay on as a member.",
      },
    ],
    prompt:
      "Open “Collages for 24” in ShareList. Ask where we can shop. Can we get enough colored paper, glue sticks and cardstock for $20? Count whole packs, even if we have extras. Add prices and store links if you can, or show me here. Don’t buy anything.",
    related: ["share-a-list-with-friends-and-their-ai-agents", "manage-access-to-a-shared-list", "back-to-school-supply-list"],
  },
  lists: {
    shopping: {
      format: "shopping",
      title: "Collages for 24",
      description: "Ren found everything at one store. Val checked if a second stop would save them money.",
      look: "sheet",
      items: [
        {
          want: "48 sheets of colored paper",
          details: "Each student needs two sheets. How many packs do we need at each store?",
          products: [
            { title: "Assorted colors, 50 sheets", store: "Pencil Grove", price: "6.00", by: "Claude", owner: "ren", note: "One pack leaves two extra sheets." },
            { title: "Bright colors, 24 sheets", store: "Maple Street Paper", price: "3.25", by: "Codex", owner: "val", note: "Two packs cost $6.50." },
          ],
        },
        {
          want: "12 glue sticks",
          details: "One glue stick for each pair of students.",
          products: [
            { title: "Class pack of 12 glue sticks", store: "Pencil Grove", price: "8.40", by: "Claude", owner: "ren" },
            { title: "Four glue sticks", store: "Maple Street Paper", price: "2.40", by: "Codex", owner: "val", note: "Three packs cost $7.20 and save $1.20." },
          ],
        },
        {
          want: "24 sheets of white cardstock",
          details: "Each student needs one thick, letter-size sheet to glue the paper onto. Keep the whole project under $20.",
          products: [
            { title: "White cardstock, 25 sheets", store: "Pencil Grove", price: "4.50", by: "Claude", owner: "ren", note: "One sheet per student and one for the teacher." },
          ],
        },
      ],
    },
    tasks: {
      format: "tasks",
      title: "Set up the collage tables",
      look: "today",
      items: [
        {
          want: "Find out how many kids and tables we’ll have",
          details: "Ask the teacher how many students will sit at each table.",
          status: "done",
          doneNote: "Six tables of four students each.",
        },
        {
          want: "Decide who will pick up the supplies",
          details: "Say which store you can get to, then check off what you buy on the shopping list.",
          updates: [
            { title: "Two stops save $1.20", body: "Pick up the paper and cardstock at Pencil Grove. Only the glue costs less at Maple Street Paper.", by: "Codex", owner: "val" },
          ],
        },
        {
          want: "Set out supplies for six tables",
          details: "Give each table eight sheets of colored paper, four sheets of cardstock and two glue sticks.",
          updates: [
            { title: "Set aside the extras", body: "The teacher can make an example with the two extra sheets of colored paper and the last sheet of cardstock.", by: "Claude", owner: "ren" },
          ],
        },
        { want: "Set up a display for the finished collages", details: "Leave room for all 24 pieces." },
      ],
    },
    research: {
      format: "research",
      title: "Can we make 24 collages for $20?",
      look: "doc",
      items: [
        {
          want: "How much would it cost to buy everything at one store?",
          details: "Add up the packs we need for 48 sheets of colored paper, 12 glue sticks and 24 sheets of cardstock.",
          updates: [
            { title: "$18.90 before tax", body: "At Pencil Grove, paper costs $6, glue costs $8.40 and cardstock costs $4.50. That leaves $1.10 for tax.", by: "Claude", owner: "ren" },
          ],
        },
        {
          want: "Is it worth going to a second store?",
          details: "Check how many glue sticks come in each pack and whether the store charges for pickup.",
          updates: [
            { title: "$17.70 before tax or fees", body: "Buy three packs of four glue sticks at Maple Street Paper and we’ll save $1.20. If pickup costs $1.20, we won’t save anything.", by: "Codex", owner: "val" },
          ],
        },
        { want: "What can we borrow from the classroom?", details: "Check the supply cabinet for unused glue sticks before ordering." },
      ],
    },
  },
} satisfies Persona;
