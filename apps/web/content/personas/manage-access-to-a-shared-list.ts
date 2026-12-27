import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "manage-access-to-a-shared-list",
  order: 86,
  group: "sharing",
  opens: "tasks",
  title: "How to manage access to a shared list",
  description:
    "See who can use a shared list, remove an AI assistant or a member, and keep the notes your volunteers added before the event ended.",
  h1: "Review who can use your list",
  intro: "Rae still handles pickups after the game swap. Sam’s shift is over. In list settings, remove Rae’s assistant under Agents and Sam under Sharing.",
  label: "Shared list access",
  card: "Keep the club’s notes when a helper leaves",
  index: true,
  howTo: {
    questions: [
      {
        q: "Who can see the people and AI agents on a shared list?",
        a: "In list settings, Sharing shows people and pending invites. Under Agents, owners can see and remove other members’ assistants from this list. Members manage their own.",
      },
      {
        q: "How do I remove my AI assistant from just one list?",
        a: "In Agents, choose Remove beside the app. If it says “All your lists,” choose “Yes, remove” to keep the other lists connected. Some agents have a “Manage in Account” link instead.",
      },
      {
        q: "How do I remove a member from a private list?",
        a: "An owner opens Sharing, selects Remove beside the member and confirms “Yes, remove.” The member and their agents lose access to that list. For a pending invitation, use “Cancel invite.”",
      },
      {
        q: "Does removing someone erase what they added?",
        a: "No. Their items, updates and comments stay, even if they choose “Leave this list” themselves. Anyone with the link can still read a public list. An owner can select Private in Sharing.",
      },
    ],
    prompt:
      "Read “Game swap wrap-up” in ShareList. Ask me who is staying, who is leaving and which assistants are finished. Draft a checklist here for the list owner. Separate people from agents and flag any uncertain cases. Leave access unchanged.",
    related: ["use-the-same-ai-app-with-a-friend", "share-a-list-with-someone-without-ai", "community-event-volunteer-plan"],
  },
  lists: {
    tasks: {
      format: "tasks",
      title: "Game swap wrap-up",
      look: "today",
      items: [
        {
          want: "Check which helpers are staying",
          details: "Ask who still needs to match leftover games to their owners.",
          updates: [
            {
              title: "One pickup is still open",
              body: "Your notes say Rae is handling the last pickup. Sam finished check-in and has no games left to return.",
              by: "Claude",
              owner: "rae",
            },
          ],
        },
        {
          want: "Check the game swap list’s visibility",
          details: "Open Sharing in that list’s settings. Choose Private if the notes are for the club alone.",
        },
        {
          want: "Cancel unused volunteer invitations",
          details: "The list owner can choose Cancel invite beside each pending invitation for the event.",
        },
        {
          want: "Remove the assistant that compared supply prices",
          details: "Open Agents on the game swap list. Check the app and the person who connected it. Keep the helper who handles pickups on the list.",
        },
        {
          want: "Remove members who finished their shifts",
          details: "The owner can remove the check-in volunteer in Sharing after confirming the last handoff.",
        },
        {
          want: "Review the remaining access after the last pickup",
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
              body: "The return log shows five collected on Sunday and one still waiting. Keep the pickup table in next year’s plan.",
              by: "Claude",
              owner: "rae",
            },
          ],
        },
        {
          want: "Which supplies ran out at check-in?",
          details: "Compare the opening count with the final supply notes.",
          updates: [
            {
              title: "We ran short of labels",
              body: "The club brought 100 labels for 114 games. The last 14 got handwritten tags.",
              by: "ChatGPT",
              owner: "sam",
            },
          ],
        },
        { want: "Which shifts need a second volunteer?", details: "Check when the line grew and who was covering returns at the time." },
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
          want: "Six baskets for games awaiting pickup",
          details: "One per table. Look for baskets that stack between events.",
          products: [{ title: "Stackable baskets, set of six", store: "Folding Table Supply", price: "21.00", by: "ChatGPT", owner: "sam" }],
        },
        { want: "Resealable bags for loose pieces", details: "Choose clear bags so volunteers can count the pieces without opening them." },
      ],
    },
  },
} satisfies Persona;
