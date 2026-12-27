import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "subscription-renewal-tracker",
  order: 77,
  group: "home",
  opens: "tasks",
  title: "Subscription renewal and free trial tracker",
  description:
    "Keep free trials and subscription renewals on a private list. Set reminders in ShareList or by email so you have time to cancel before the next charge.",
  h1: "Track free trials and renewals",
  intro: "Say your trial ends Friday and the last day to cancel is Wednesday. Make Wednesday the due date on your list and set a reminder for Tuesday.",
  label: "Subscription renewals",
  card: "A reminder before the trial ends",
  index: true,
  howTo: {
    questions: [
      {
        q: "What goes in a subscription tracker?",
        a: "Add a task for each plan. Include the price, how often you pay, the next charge date and a link to manage it. In the task menu, choose Add a due date and enter the last day you can cancel.",
      },
      {
        q: "When should I set a free trial reminder?",
        a: "Check the exact time and time zone for cancellations. Set a reminder at least a day before that deadline. If you want more time to decide, add another one a week ahead.",
      },
      {
        q: "How do I get renewal reminders in ShareList?",
        a: "Open Settings on your list, then Routines. Choose New routine, then Get reminders. Pick how many days ahead you want a reminder. Choose whether you also want a daily email, then tap Make this routine.",
      },
      {
        q: "Can ShareList find or cancel subscriptions for me?",
        a: "No. Add each service yourself and cancel with the company that bills you. Save the confirmation as a task update. If you keep the plan, set a new due date for the next cancellation deadline.",
      },
    ],
    prompt:
      "Read “Trials and renewals” in ShareList. Ask me which plans I use and for any missing dates. List the deadlines I confirm, soonest first. Tell me when I need to cancel before the next charge. Don’t change or cancel any plans.",
    related: ["household-admin-list", "freelancer-admin-backlog", "it-admin-hardware-and-renewals"],
  },
  lists: {
    tasks: {
      format: "tasks",
      title: "Trials and renewals",
      description: "Add your own dates and turn on reminders after you copy the list.",
      look: "agenda",
      items: [
        {
          want: "Decide whether to keep the video trial",
          details: "When will I first pay? Write down the last day and time I can cancel, including the time zone. Save a link to manage the trial.",
          dueInDays: 1,
          updates: [
            {
              title: "Cancel the day before the first charge",
              body: "The trial details you shared say to cancel by noon Pacific time the day before the first $14.99 charge.",
              by: "Claude",
            },
          ],
        },
        {
          want: "Check the next meal kit delivery",
          details: "When’s the last day to skip a box? Will I still get one the following week?",
          dueInDays: 3,
        },
        {
          want: "Decide whether to pay for a year of music",
          details: "Would I spend less paying by the month if I don’t use it all year?",
          dueInDays: 9,
          updates: [
            {
              title: "Ten months cost as much as a year",
              body: "You listed $9.60 a month or $96 for a year. After ten monthly payments, you’ve spent $96.",
              by: "ChatGPT",
            },
          ],
        },
        {
          want: "Check cloud storage before the plan renews",
          details: "How much space am I using? Check the next bill and see if my files would fit on a smaller plan.",
          dueInDays: 18,
        },
        {
          want: "Ask who still uses the shared reading plan",
          details: "Check with everyone before the next payment.",
        },
        {
          want: "Confirm the fitness trial ended",
          details: "Add a note with the cancellation date and the last day I can use the app.",
          status: "done",
          doneNote: "The account page shows the trial ended with no charge.",
        },
      ],
    },
    shopping: {
      format: "shopping",
      title: "Things I can buy once",
      look: "sheet",
      items: [
        {
          want: "A photo app I can buy once",
          details: "Which updates are included in the price?",
          products: [
            { title: "Lightmill desktop editor", store: "Lightmill Studio", price: "64.00", by: "Claude", note: "One computer and a year of updates." },
            { title: "Pineframe photo tools", store: "Pineframe Software", price: "89.00", by: "ChatGPT", note: "Two computers and all updates for this version." },
          ],
        },
        { want: "Workout videos I can download", details: "Check that the videos play offline after purchase." },
        { want: "A cookbook for weeknight meals", details: "Look for dishes that take under 30 minutes and use ingredients I keep on hand." },
      ],
    },
    research: {
      format: "research",
      title: "Before the next charge",
      look: "doc",
      items: [
        {
          want: "Who bills me for the video trial?",
          details: "Check my first receipt to see where I need to cancel.",
          updates: [
            {
              title: "The video service bills you directly",
              body: "Your receipt says you pay the video service directly. Its help page says to open your account settings and choose Plan to cancel.",
              links: ["https://example.org/video/manage-plan"],
              by: "Claude",
            },
          ],
        },
        { want: "What happens to saved files if I switch storage plans?", details: "Check what happens if my files take up more space than the new plan allows." },
        { want: "Can I pause the meal kit for a month?", details: "Find out when I’d get my next box and how to change the date." },
      ],
    },
  },
} satisfies Persona;
