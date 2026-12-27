import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "subscription-renewal-tracker",
  order: 77,
  group: "home",
  opens: "tasks",
  title: "Subscription renewal and free trial tracker",
  description:
    "Track free trials and subscription renewals on a private list. Add cancellation deadlines and get reminders in the app or by email before the next charge.",
  h1: "Track free trials and renewals",
  intro: "Set the last day to cancel as the due date. Turn on reminders a week and a day before the cutoff.",
  label: "Subscription renewals",
  card: "A reminder before the trial ends",
  index: true,
  howTo: {
    questions: [
      {
        q: "What goes in a subscription tracker?",
        a: "Save the price, billing cycle, next charge date and plan link in the task details. Choose “Add a due date” in the task menu for the cancellation deadline.",
      },
      {
        q: "When should I set a free trial reminder?",
        a: "Check the cutoff and time zone. If billing starts Friday but you must cancel by Wednesday, make Wednesday the due date and set a reminder for Tuesday.",
      },
      {
        q: "How do I get renewal reminders in ShareList?",
        a: "In list settings, open Routines. Choose “New routine” and “Get reminders.” Pick the days, choose app reminders with or without a daily email and select “Make this routine.”",
      },
      {
        q: "Can ShareList find or cancel subscriptions for me?",
        a: "No. Add each service yourself and cancel with the provider. Save the confirmation as a task update. If you renew, move the due date to the next cutoff.",
      },
    ],
    prompt:
      "Review my Trials and renewals list in ShareList. Ask which services I use and which dates are missing. Put the cancellation deadlines I confirm in order and flag any that come before the next charge. Leave every plan unchanged.",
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
          details: "Note the first charge, the cancellation cutoff and its time zone. Save the link to manage the trial.",
          dueInDays: 1,
          updates: [
            {
              title: "The cutoff is a day before billing starts",
              body: "The trial terms you shared say to cancel by noon Pacific the day before the first $14.99 charge.",
              by: "Claude",
            },
          ],
        },
        {
          want: "Check the next meal kit delivery",
          details: "Find the deadline to skip a box. Check whether skipping leaves the next order active.",
          dueInDays: 3,
        },
        {
          want: "Review the annual music plan",
          details: "Compare the annual renewal price with the monthly rate for the months I'll use it.",
          dueInDays: 9,
          updates: [
            {
              title: "Ten monthly payments equal the annual price",
              body: "At the rates you entered, ten months at $9.60 each comes to $96, the cost of a full year.",
              by: "ChatGPT",
            },
          ],
        },
        {
          want: "Check cloud storage before the plan renews",
          details: "Record current usage, the next charge and how much space the smaller plan includes.",
          dueInDays: 18,
        },
        {
          want: "Ask who still uses the shared reading plan",
          details: "Find out who needs access before the next billing period.",
        },
        {
          want: "Confirm the fitness trial ended",
          details: "Save the provider's confirmation and the last day of access as a task update.",
          status: "done",
          doneNote: "The account page shows the trial ended with no charge.",
        },
      ],
    },
    shopping: {
      format: "shopping",
      title: "One-time purchases to compare with subscriptions",
      look: "sheet",
      items: [
        {
          want: "A photo editor with a one-time price",
          details: "Check which updates the license includes.",
          products: [
            { title: "Lightmill desktop editor", store: "Lightmill Studio", price: "64.00", by: "Claude", note: "One computer and a year of updates." },
            { title: "Pineframe photo tools", store: "Pineframe Software", price: "89.00", by: "ChatGPT", note: "Two computers and all updates for this version." },
          ],
        },
        { want: "A downloadable workout series", details: "Check that the videos play offline after purchase." },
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
          details: "Check the signup receipt for the service that handles cancellations.",
          updates: [
            {
              title: "The video service bills you directly",
              body: "The receipt you shared names the video service. Its help page puts cancellation under Plan in account settings.",
              links: ["https://example.org/video/manage-plan"],
              by: "Claude",
            },
          ],
        },
        { want: "What happens to saved files if I switch storage plans?", details: "Check the provider's terms for accounts over the new limit." },
        { want: "Can I pause the meal kit for a month?", details: "Find out when deliveries would resume and how to change that date." },
      ],
    },
  },
} satisfies Persona;
