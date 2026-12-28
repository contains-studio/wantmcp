import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "apartment-comparison-checklist",
  order: 76,
  group: "moving",
  opens: "research",
  title: "Apartment comparison checklist for renters",
  description:
    "Use a six-question checklist to compare rent, fees, commute times and noise. Save your tour notes and share them with a roommate.",
  h1: "How to compare two apartments",
  intro: "Maple’s rent is $100 less than Cedar’s. Add parking and utilities, though, and Maple costs $40 more a month. Put both places on one list to see why.",
  label: "Comparing apartments",
  card: "When lower rent costs $40 more a month",
  index: true,
  howTo: {
    questions: [
      {
        q: "How do I compare apartments with different fees?",
        a: "Add monthly fees and an estimate for utilities to the rent. At Maple, $1,650 plus $210 comes to $1,860. At Cedar, $1,750 plus $70 comes to $1,820. Cedar costs $40 less each month.",
      },
      {
        q: "What should I check on a second apartment tour?",
        a: "Go when you’d usually be home. Close the windows and listen for noise. Open the bedroom door all the way. Would it hit your bed or desk? Check how far the radiator sticks out, too.",
      },
      {
        q: "How do I compare commute times fairly?",
        a: "Plan both trips to get to work by the same time on the same weekday. Include the walk to the bus, the wait and the ride. If you drive, count the time it takes to park and walk in.",
      },
      {
        q: "Can I compare apartments with a roommate?",
        a: "Yes. Invite your roommate by email under Sharing in the list’s Settings. You can both post answers under each question. Start each note with the apartment number so you know which place it’s about.",
      },
    ],
    prompt:
      "Open “Apartment comparison” in ShareList. Ask me for both listings and my tour notes. Answer each question for both places. Include the links and tell me which costs are missing. Keep one-time fees separate from monthly costs.",
    related: ["moving-checklist", "check-fit-before-ordering", "research-a-big-decision"],
  },
  lists: {
    research: {
      format: "research",
      title: "Apartment comparison",
      look: "doc",
      items: [
        {
          want: "What would each apartment cost per month?",
          details: "Add rent, required fees, parking and an estimate for utilities. Save links to both listings.",
          updates: [
            {
              title: "Cedar costs about $40 less a month",
              body: "Maple comes to $1,860 a month. That’s $1,650 in rent, $90 for parking and about $120 for utilities. Cedar’s $1,750 rent includes parking. Add about $70 for utilities and it’s $1,820. Neither listing mentions other monthly fees.",
              links: ["https://example.com/maple/listing", "https://example.org/cedar/listing"],
              by: "Claude",
            },
          ],
        },
        {
          want: "How much is due before I get the keys?",
          details: "Write down the first rent payment, deposits and one-time fees separately. Ask what I can get back when I move out.",
        },
        {
          want: "How long would it take to get to work?",
          details: "I need to be at work by 9 a.m. on weekdays. Count the whole trip from my front door.",
          updates: [
            {
              title: "Maple saves 12 minutes in the morning",
              body: "To get to work by 9 a.m., allow 26 minutes from Maple or 38 from Cedar. Both times include the walk to the bus.",
              links: ["https://example.com/weekday-routes"],
              by: "ChatGPT",
            },
          ],
        },
        {
          want: "What can I hear from the bedroom at night?",
          details: "Note the time of each visit and what I hear with the windows open and shut.",
        },
        {
          want: "Where would the couch, bed and desk fit?",
          details: "Measure the empty wall space, the doorways and the tightest turn on the way in.",
          updates: [
            {
              title: "The desk fits at Cedar",
              body: "Your desk is 48 inches wide. At Cedar, you have 54 inches under the window. At Maple, check how far the radiator sticks out.",
              by: "Claude",
            },
          ],
        },
        {
          want: "Where can I do laundry and how much does it cost?",
          details: "How far is the laundry room? Count the machines and check the hours and price per load.",
        },
      ],
    },
    tasks: {
      format: "tasks",
      title: "Apartment tours",
      look: "today",
      items: [
        { want: "Ask if I can tour the apartment I’d actually rent", details: "Write down the apartment numbers and where to meet." },
        { want: "Ask for a written breakdown of rent and fees", details: "Include parking, utilities and move-in charges." },
        { want: "Measure the bedroom wall and the narrowest doorway", details: "Put the apartment number next to each measurement." },
        { want: "Go back after work to check noise and parking" },
      ],
    },
    shopping: {
      format: "shopping",
      title: "Furniture for a small apartment",
      look: "sheet",
      items: [
        {
          want: "A desk that fits under the window",
          details: "Measure how high the windowsill is and how much room there is across the wall.",
          products: [
            { title: "Ash writing desk, 48 inches wide", store: "Briar Workshop", price: "149.00", by: "Claude" },
            { title: "Folding desk, 36 inches wide", store: "Fernside Home", price: "89.00", by: "ChatGPT" },
          ],
        },
        { want: "A couch with removable legs", details: "Will the couch fit through the door with the legs off?" },
        { want: "A bed frame with storage", details: "Allow room to pull out the drawers." },
      ],
    },
  },
} satisfies Persona;
