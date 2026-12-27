import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "share-a-list-between-chat-and-coding-agents",
  order: 87,
  group: "sharing",
  opens: "tasks",
  title: "Share a list between chat and coding agents",
  description:
    "Plan a feature in ChatGPT, build it with a friend in Cursor and review it with Claude Code. Keep the request and test results on one private ShareList.",
  h1: "Take a feature from chat to code",
  intro: "Ava defines “Free only” for a class calendar. Leo adds the checkbox. Sam checks that a class with a missing price stays out.",
  label: "Chat and coding agents",
  card: "Does a blank price count as free?",
  index: true,
  howTo: {
    questions: [
      {
        q: "How do I turn a chat idea into a task a friend can build?",
        a: "Ask [ChatGPT](/connect?app=chatgpt#steps) for a rule and a few examples. Save them on one ShareList task with “Post an update.” For a free class filter, say what to do with $0, $12 and a blank price.",
      },
      {
        q: "How do I bring in a friend who uses a coding agent?",
        a: "On your new list, choose “Share list” and “Share with a person.” Enter your friend’s email and choose “Send invite.” Once they join, they can connect [Cursor](/connect?app=cursor#steps) to that list from their own account.",
      },
      {
        q: "Does sharing a task give the coding agent access to my site?",
        a: "No. The invitation covers the list. A friend who already works on the site can ask their coding agent to make the one change, then post what changed and how to test it.",
      },
      {
        q: "How can a third person review the change from the list?",
        a: "Invite the reviewer too. They can try all three prices in a preview they can access, then ask [Claude Code](/connect?app=claude-code#steps) to compare what they saw with the saved rule and flag any mismatch on the task.",
      },
    ],
    prompt:
      "Open “Free classes filter” in ShareList. Turn the first task’s rule into three examples with expected results. Post them as an update if you can, or show them here. Leave the site unchanged.",
    related: ["share-a-list-with-friends-and-their-ai-agents", "break-a-big-task-into-steps", "shared-task-board-for-team-agents"],
  },
  lists: {
    tasks: {
      format: "tasks",
      title: "Free classes filter",
      look: "today",
      items: [
        {
          want: "Add a “Free only” checkbox to the class calendar",
          details: "Show classes with an explicit $0 price. Hide paid classes and classes with a missing price. Keep the full calendar visible until someone checks the box.",
          updates: [
            {
              title: "All three prices passed Sam’s preview check",
              body: "Sam saw only Origami with the box checked. Clearing it brought Pottery and Choir back, matching Ava’s examples.",
              by: "Claude Code",
              owner: "sam",
            },
            {
              title: "The checkbox is ready to try",
              body: "Open Saturday’s calendar in the preview. Check “Free only” beside the search field, then clear it. The filter now treats a blank price separately from zero.",
              by: "Cursor",
              owner: "leo",
            },
            {
              title: "Three classes to test",
              body: "Keep Origami at $0. Hide Pottery at $12 and Choir with its price still blank. Clearing the box should bring all three back.",
              by: "ChatGPT",
              owner: "ava",
            },
          ],
        },
        {
          want: "Try the filter with a search already entered",
          details: "Search for Pottery, then check the box. Clear the box and make sure the search still says Pottery.",
        },
        {
          want: "Check the message when no free classes match",
          details: "A visitor should be able to tell whether the class is missing or the filter hid it.",
        },
        {
          want: "Try the checkbox with just a keyboard",
          details: "Tab from search to the checkbox. Press Space twice and check that focus stays visible through both changes.",
        },
      ],
    },
    research: {
      format: "research",
      title: "Class calendar wording",
      look: "doc",
      items: [
        {
          want: "How should we label a class with no price yet?",
          details: "It still needs to appear on the full calendar.",
          updates: [
            {
              title: "Use “Price pending” for Choir",
              body: "A dash leaves people guessing. “Price pending” tells visitors the center still needs to confirm the fee.",
              by: "ChatGPT",
              owner: "ava",
            },
          ],
        },
        {
          want: "What should the calendar say if a search finds only paid classes?",
          updates: [
            {
              title: "Give the visitor a way back",
              body: "Try “No free classes match your search. Clear Free only to see all matching classes.” Keep the search words in place.",
              by: "Claude Code",
              owner: "sam",
            },
          ],
        },
        { want: "Does the filter label fit on a phone?", details: "Check the narrowest layout with the class count beside the checkbox." },
      ],
    },
    shopping: {
      format: "shopping",
      title: "Try the calendar at the front desk",
      look: "sheet",
      items: [
        {
          want: "Stand for the center’s 10-inch tablet",
          details: "Visitors should be able to try the calendar in portrait or landscape.",
          products: [
            { title: "Rotating counter stand", store: "Cobalt Finch Supply", price: "23.00", by: "Cursor", owner: "leo", note: "The clamp opens wide enough for the case." },
          ],
        },
        {
          want: "Table sign for the five-minute trial",
          products: [
            { title: "Clear half-sheet sign holder", store: "Paper Meadow", price: "6.50", by: "ChatGPT", owner: "ava", note: "Fits a letter-size sheet folded in half." },
          ],
        },
        { want: "Blank cards for visitor feedback", details: "Ask which class they found and what they think it costs." },
      ],
    },
  },
} satisfies Persona;
