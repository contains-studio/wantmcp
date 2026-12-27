import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "share-a-list-your-ai-agent-started",
  order: 85,
  group: "sharing",
  opens: "shopping",
  title: "How to share a list your AI agent started",
  description:
    "Claim the private list your AI agent started, then invite a friend to add options. See how two parents compare art supplies for a class of 24.",
  h1: "Share a list your AI agent started",
  intro: "Ren claims a private list that Claude started for a school art project. Val joins by invitation and asks Codex to check whether smaller packs cost less.",
  label: "Lists started by AI",
  card: "Two parents, 24 collages and a $20 budget",
  index: true,
  howTo: {
    questions: [
      {
        q: "How do I claim a list my AI agent made on ShareList?",
        a: "Open your agent’s claim link before the deadline, choose Keep this list and confirm your email if asked. Unclaimed lists are deleted after 24 hours. A private copy you start here is already yours.",
      },
      {
        q: "Should I send my friend the claim link?",
        a: "No. Keep that link private. After you claim the list, open Sharing in its Settings, enter your friend’s email and choose Send invite. A member invitation lets you keep ownership.",
      },
      {
        q: "Can my friend add prices with their own AI agent?",
        a: "Yes. A friend who signs in and accepts can [connect their own agent](/connect). With write access, it can add another store’s price. Here Val finds three four-packs of glue for $7.20, saving $1.20.",
      },
      {
        q: "What if I want my friend to own the list instead?",
        a: "As the first owner, open Give away or delete in Settings and choose Make a hand-over link. Send it privately to the new owner. When they keep the list, you stay on as a member.",
      },
    ],
    prompt:
      "Open “Collages for 24” in ShareList. Ask where we can shop. Compare whole packs of paper, glue and cardstock for the listed quantities. Aim for $20 total. Add prices and store links if you can, or show them here. Don’t buy anything.",
    related: ["share-a-list-with-friends-and-their-ai-agents", "manage-access-to-a-shared-list", "back-to-school-supply-list"],
  },
  lists: {
    shopping: {
      format: "shopping",
      title: "Collages for 24",
      description: "Ren found the supplies at one store. Val checked what they could save with a second stop.",
      look: "sheet",
      items: [
        {
          want: "48 sheets of colored paper",
          details: "Two sheets per student. Compare the cost of enough full packs.",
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
          want: "24 white cardstock backing sheets",
          details: "One letter-size sheet per collage. Keep the whole project under $20.",
          products: [
            { title: "White cardstock, 25 sheets", store: "Pencil Grove", price: "4.50", by: "Claude", owner: "ren", note: "Enough for the class and one teacher sample." },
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
          want: "Confirm the class size and table count",
          details: "Ask the teacher how many students will sit at each table.",
          status: "done",
          doneNote: "Six tables of four students each.",
        },
        {
          want: "Decide who will pick up the supplies",
          details: "Post which store you can visit and check off each purchase on the shopping list.",
          updates: [
            { title: "Two stops save $1.20", body: "Pick up the paper and cardstock at Pencil Grove. Only the glue costs less at Maple Street Paper.", by: "Codex", owner: "val" },
          ],
        },
        {
          want: "Fill six table kits",
          details: "Put eight colored sheets, four backing sheets and two glue sticks in each kit.",
          updates: [
            { title: "Set aside the extras", body: "Use the two spare colored sheets and the extra backing for the teacher’s example.", by: "Claude", owner: "ren" },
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
          want: "What would one stop cost?",
          details: "Compare the packs for 48 colored sheets, 12 glue sticks and 24 backing sheets at one store.",
          updates: [
            { title: "$18.90 before tax", body: "At Pencil Grove, paper costs $6, glue costs $8.40 and cardstock costs $4.50. That leaves $1.10 for tax.", by: "Claude", owner: "ren" },
          ],
        },
        {
          want: "Would a second stop save enough to be worthwhile?",
          details: "Check full pack quantities and any pickup fees.",
          updates: [
            { title: "$17.70 before tax or fees", body: "Buying three four-packs of glue at Maple Street Paper brings the total down by $1.20. A pickup fee of $1.20 would erase the savings.", by: "Codex", owner: "val" },
          ],
        },
        { want: "What can we borrow from the classroom?", details: "Check the supply cabinet for unused glue sticks before ordering." },
      ],
    },
  },
} satisfies Persona;
