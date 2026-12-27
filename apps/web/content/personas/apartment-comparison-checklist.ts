import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "apartment-comparison-checklist",
  order: 76,
  group: "moving",
  opens: "research",
  title: "Apartment comparison checklist for renters",
  description:
    "Compare two apartments by monthly cost, commute, noise and usable space. Copy six questions into a private list and add notes from each tour.",
  h1: "How to compare two apartments",
  intro: "Compare the monthly total with fees, then check the commute, bedroom noise and space for your furniture.",
  label: "Comparing apartments",
  card: "When lower rent costs $40 more a month",
  index: true,
  howTo: {
    questions: [
      {
        q: "How do I compare apartments with different fees?",
        a: "Include every monthly fee and estimate utilities. A $1,650 rental with $210 in extras costs $40 more a month than a $1,750 rental with $70 in extras.",
      },
      {
        q: "What should I check on a second apartment tour?",
        a: "Visit when you'd usually be home. Listen for noise with the windows shut. Check how much space an open door or a radiator takes up.",
      },
      {
        q: "How do I compare commute times fairly?",
        a: "Use the same weekday and arrival time. Count the walk to the stop, the wait and the ride. If you drive, include time to park and walk in.",
      },
      {
        q: "Can I compare apartments with a roommate?",
        a: "Yes. In ShareList, invite your roommate by email. You can both post answers under each question. Lead with the unit number to keep tours straight.",
      },
    ],
    prompt:
      "Open my Apartment comparison list in ShareList. Ask me for both listings and my tour notes. Compare the units under each question, link each source and flag missing costs. Keep one-time charges separate from monthly totals.",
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
          details: "Include rent, required fees, parking and estimated utilities. Save both listing links.",
          updates: [
            {
              title: "Cedar costs about $40 less a month",
              body: "Maple totals $1,860 ($1,650 rent + $90 parking + $120 estimated utilities). Cedar totals $1,820 ($1,750 rent with parking + $70 estimated utilities). Neither lists other monthly fees.",
              links: ["https://example.com/maple/listing", "https://example.org/cedar/listing"],
              by: "Claude",
            },
          ],
        },
        {
          want: "How much is due before I get the keys?",
          details: "Separate the first rent payment, deposits and one-time fees. Ask which amounts are refundable.",
        },
        {
          want: "How long is the door-to-door commute?",
          details: "Compare both routes at my usual arrival time.",
          updates: [
            {
              title: "Maple saves 12 minutes in the morning",
              body: "For a weekday arrival by 9 a.m., allow 26 minutes from Maple and 38 from Cedar, including the walk to the bus.",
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
          details: "Measure clear wall space, doorways and the tightest turn on the way in.",
          updates: [
            {
              title: "The desk fits at Cedar",
              body: "Your tour notes give the desk a width of 48 inches. Cedar has 54 inches under the window. At Maple, check how far the radiator sticks out.",
              by: "Claude",
            },
          ],
        },
        {
          want: "What would laundry day look like?",
          details: "Check the walk from the unit, machine count, hours and cost per load.",
        },
      ],
    },
    tasks: {
      format: "tasks",
      title: "Apartment tours",
      look: "today",
      items: [
        { want: "Confirm I can tour the exact units on offer", details: "Save the unit numbers and meeting spots." },
        { want: "Ask for a written breakdown of rent and fees", details: "Include parking, utilities and move-in charges." },
        { want: "Measure the bedroom wall and the narrowest doorway", details: "Record the unit number with every measurement." },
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
          details: "Check the height of the sill as well as the width of the opening.",
          products: [
            { title: "Ash writing desk, 48 inches wide", store: "Briar Workshop", price: "149.00", by: "Claude" },
            { title: "Folding desk, 36 inches wide", store: "Fernside Home", price: "89.00", by: "ChatGPT" },
          ],
        },
        { want: "A couch with removable legs", details: "Compare the frame depth with the doorway clearance." },
        { want: "A bed frame with storage", details: "Allow room to pull out the drawers." },
      ],
    },
  },
} satisfies Persona;
