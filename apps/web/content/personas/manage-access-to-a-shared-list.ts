import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "manage-access-to-a-shared-list",
  order: 86,
  group: "sharing",
  opens: "tasks",
  title: "How to manage access to a shared list",
  description:
    "See who can still use your shared list after an event. Remove a volunteer or just their AI assistant and keep the notes everyone added.",
  h1: "Choose who can still use your shared list",
  intro: "After the game swap, Rae has one game left to return. Sam’s done. You can take Sam off the list and disconnect Rae’s AI assistant. Rae can still use the list.",
  label: "Shared list access",
  card: "Keep the club’s notes when a helper leaves",
  index: true,
  howTo: {
    questions: [
      {
        q: "Where can I see who has access to my list?",
        a: "Open Settings on the list. Sharing shows who’s joined and who still has an invite. In Agents, owners can see and remove other people’s assistants. Members can manage their own.",
      },
      {
        q: "How do I remove my AI assistant from just one list?",
        a: "In Agents, choose Remove next to the app. Even if it says “All your lists,” choosing “Yes, remove” keeps the app connected to your other lists. Some apps show Manage in Account instead.",
      },
      {
        q: "How do I remove a member from a private list?",
        a: "In Sharing, the owner chooses Remove next to the person’s name. Choosing “Yes, remove” takes that person and their assistants off the list. If they haven’t joined yet, choose Cancel invite.",
      },
      {
        q: "Does removing someone erase what they added?",
        a: "No. Their items, updates and comments stay, even if they choose Leave this list. If the list is public, anyone with the link can still read it. The owner can choose Private in Sharing.",
      },
    ],
    prompt:
      "Read “Game swap wrap-up” in ShareList. Ask me who still needs the list and which AI apps they still use. Make a checklist here for the owner. List people and apps separately. Say what we still need to check. Don’t change anyone’s access.",
    related: ["use-the-same-ai-app-with-a-friend", "share-a-list-with-someone-without-ai", "community-event-volunteer-plan"],
  },
  lists: {
    tasks: {
      format: "tasks",
      title: "Game swap wrap-up",
      look: "today",
      items: [
        {
          want: "Ask who still needs the list",
          details: "Find out who’s returning the games people left behind.",
          updates: [
            {
              title: "One game still needs to go home",
              body: "Your notes say Rae has one game left to return. Sam finished at the check-in table and has no games to return.",
              by: "Claude",
              owner: "rae",
            },
          ],
        },
        {
          want: "Check whether the game swap list is public",
          details: "In the list’s Settings, open Sharing. Choose Private if the notes are just for the club.",
        },
        {
          want: "Cancel invites for volunteers who didn’t join",
          details: "The list owner can choose Cancel invite next to each unused invite.",
        },
        {
          want: "Disconnect the assistant that checked supply prices",
          details: "In Agents, find Claude and check that Rae added it. Remove Claude from this list. Keep Rae on the list until the last game is back with its owner.",
        },
        {
          want: "Remove Sam once check-in is done",
          details: "Ask Sam if there’s anything left to do. If Sam’s done, the owner can remove Sam in Sharing.",
        },
        {
          want: "Check who’s still on the list after the last pickup",
          details: "Check Sharing and Agents again. Keep the supply counts and return notes for next year.",
        },
      ],
    },
    research: {
      format: "research",
      title: "Notes for the next game swap",
      look: "doc",
      items: [
        {
          want: "How many games needed a pickup after the swap?",
          details: "Count the games that were left when the doors closed.",
          updates: [
            {
              title: "Six games needed a pickup",
              body: "People picked up five games on Sunday. One is still here. Let’s set up a pickup table again next year.",
              by: "Claude",
              owner: "rae",
            },
          ],
        },
        {
          want: "Which supplies ran out at check-in?",
          details: "Check how many labels we started with and how many games came in.",
          updates: [
            {
              title: "We ran short of labels",
              body: "The club brought 100 labels for 114 games. The last 14 got handwritten tags.",
              by: "ChatGPT",
              owner: "sam",
            },
          ],
        },
        { want: "When did we need an extra pair of hands?", details: "Check when the line got long and who was at the returns table then." },
      ],
    },
    shopping: {
      format: "shopping",
      title: "Game swap supplies",
      look: "sheet",
      items: [
        {
          want: "Removable labels for 120 games",
          details: "Allow for a few mistakes at check-in.",
          products: [
            { title: "Removable labels, 125 pack", store: "Juniper Label Co.", price: "8.50", by: "Claude", owner: "rae" },
            { title: "Peel-off labels, 150 pack", store: "Folding Table Supply", price: "9.00", by: "Claude", owner: "rae", note: "25 more labels for 50 cents extra." },
          ],
        },
        {
          want: "Six baskets for games people will pick up later",
          details: "One per table. Look for baskets that stack between events.",
          products: [{ title: "Stackable baskets, set of six", store: "Folding Table Supply", price: "21.00", by: "ChatGPT", owner: "sam" }],
        },
        { want: "Resealable bags for loose pieces", details: "Choose clear bags so volunteers can count the pieces without opening them." },
      ],
    },
  },
} satisfies Persona;
