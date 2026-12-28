import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "share-a-list-between-chat-and-coding-agents",
  order: 87,
  group: "sharing",
  opens: "tasks",
  title: "Share a list between chat and coding agents",
  description:
    "Use one private list to plan a change to your website with ChatGPT. A friend can build it in Grok Build and another can check it with Claude Code.",
  h1: "Share a website idea with a friend who codes",
  intro: "Ava wants a “Free only” box on the class calendar. She saves examples from ChatGPT on a shared task. Leo adds the box with Grok Build. Sam checks which classes show up.",
  label: "Chat and coding agents",
  card: "Does a blank price count as free?",
  index: true,
  howTo: {
    questions: [
      {
        q: "How do I explain what I want my friend to build?",
        a: "Ask [ChatGPT](/connect?app=chatgpt#steps) for examples. With “Free only” checked, a $0 class should show up. A $12 class and one with no price listed should disappear. Choose “Post an update” on the task to save those examples.",
      },
      {
        q: "How can my friend use Grok Build with my list?",
        a: "On your new list, choose Share list and then Share with a person. Enter your friend’s email and choose Send invite. Once they join, they can connect [Grok Build](/connect?app=cursor#steps) to the list from their own ShareList account.",
      },
      {
        q: "Can Grok Build change my site just because I shared the task?",
        a: "No. The invite lets your friend use the list. They still need access to your site’s code. Then they can ask Grok Build to add the box and tell you how to try it.",
      },
      {
        q: "How can another friend check that the box works?",
        a: "Invite them to the list and give them a way to try the new calendar. They can tell [Claude Code](/connect?app=claude-code#steps) which classes showed up and ask it to check that against the examples on the task.",
      },
    ],
    prompt:
      "Read the first task on “Free classes filter” in ShareList. Origami costs $0, Pottery costs $12 and Choir has no price yet. Which classes should I see before and after I check the box? Post an update if you can, or answer here. Don’t edit the site.",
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
          details: "Start with all classes. When someone checks the box, show just the classes priced at $0. Hide paid classes and any class that doesn’t list a price.",
          updates: [
            {
              title: "Sam saw just the free class",
              body: "With “Free only” checked, Sam saw Origami. When Sam unchecked the box, Pottery and Choir came back, just as Ava wanted.",
              by: "Claude Code",
              owner: "sam",
            },
            {
              title: "The checkbox is ready to try",
              body: "Open Saturday’s calendar in the preview. Check “Free only” next to the search box. Classes without a price now disappear. Uncheck it to see them again.",
              by: "Grok Build",
              owner: "leo",
            },
            {
              title: "Three classes to test",
              body: "With the box checked, show Origami ($0). Hide Pottery ($12) and Choir (no price yet). Uncheck the box to see all three.",
              by: "ChatGPT",
              owner: "ava",
            },
          ],
        },
        {
          want: "Search for Pottery before you check the box",
          details: "Pottery should disappear when you check the box. Uncheck it and make sure Pottery comes back without typing it again.",
        },
        {
          want: "Try a search that finds only paid classes",
          details: "Make sure the message explains how to see the paid classes again.",
        },
        {
          want: "Try the checkbox with just a keyboard",
          details: "From the search box, press Tab to reach the checkbox. Press Space to check it and Space again to uncheck it. Can you see the outline around the box both times?",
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
              title: "Use “No price listed yet” for Choir",
              body: "A dash might make people think Choir is free. “No price listed yet” tells them to check again later.",
              by: "ChatGPT",
              owner: "ava",
            },
          ],
        },
        {
          want: "What should the calendar say if a search finds only paid classes?",
          updates: [
            {
              title: "Tell people how to see paid classes",
              body: "Try “No free classes match your search. Uncheck ‘Free only’ to see paid classes too.” Keep what they typed in the search box.",
              by: "Claude Code",
              owner: "sam",
            },
          ],
        },
        { want: "Can you read “Free only” on a phone?", details: "Try a small screen. Make sure there’s room for the number of classes next to the box." },
      ],
    },
    shopping: {
      format: "shopping",
      title: "Try the calendar at the front desk",
      look: "sheet",
      items: [
        {
          want: "Stand for the center’s 10-inch tablet",
          details: "Visitors should be able to turn the tablet sideways and still use the calendar.",
          products: [
            { title: "Rotating counter stand", store: "Cobalt Finch Supply", price: "23.00", by: "Grok Build", owner: "leo", note: "The clamp opens wide enough for the case." },
          ],
        },
        {
          want: "A sign asking visitors to try the calendar",
          products: [
            { title: "Clear half-sheet sign holder", store: "Paper Meadow", price: "6.50", by: "ChatGPT", owner: "ava", note: "Fits a letter-size sheet folded in half." },
          ],
        },
        { want: "Cards for visitors to tell us how it went", details: "Ask which class they found and what they think it costs." },
      ],
    },
  },
} satisfies Persona;
