import type { Choice } from "./sharing-apps.server.ts";

/** Each job works as a standalone question, including in an app with no list access.
 * Only a public template and its example jobs ever go into the setup plan. */
interface Example {
  slug: string;
  apps: [Choice, Choice, Choice?];
  mine?: boolean;
  jobs: [string, string, string];
  finish: string;
}

const examples = {
  brunch: {
    slug: "share-a-list-with-friends-and-their-ai-agents", apps: ["claude", "codex"],
    jobs: [
      "Find a local bakery selling six bagels for under $15. Include the price, flavors and bakery link.",
      "Check whether six bagels can be ready by 9 a.m. If pickup is later, find an earlier option and give its price and source.",
      "Check the cost of an 8 oz tub of plain cream cheese at the bakery.",
    ],
    finish: "Compare pickup times, then leave a comment naming the person who will order.",
  },
  seats: {
    slug: "use-the-same-ai-app-with-a-friend", apps: ["claude", "claude"],
    jobs: [
      "Check the same two pairs of adjacent seats for a total under $190. Cite the box office and note any unknown fees.",
      "Check the same two seat pairs on the venue’s chart for a railing or a restricted view. Cite the section and row.",
      "Check what could change the cost at checkout. Separate mandatory fees from optional extras and include the source.",
    ],
    finish: "Compare the price and view for the same seats. Open the list’s people and agents to check who connected each assistant.",
  },
  sale: {
    slug: "share-a-list-with-someone-without-ai", apps: ["claude", "none"],
    jobs: [
      "Draft a yard sale sign in three short lines. Leave the street address off the sign.",
      "Plan two tables, one for books and one for kitchenware. Describe where to leave space for checkout.",
      "Suggest a paper tally for the yard sale with spaces for seller initials and the amount paid.",
    ],
    finish: "The person at the gate can hang the sign and mark that task done in a browser.",
  },
  movie: {
    slug: "share-a-list-with-multiple-ai-agents", apps: ["claude", "gemini", "codex"], mine: true,
    jobs: [
      "Check whether a projector loan includes a screen and an overnight loan. Cite the policy.",
      "Check Sunday returns and how many days the renter pays for. Include the rental terms.",
      "Compare borrowing plus a screen rental with renting the whole kit. Show both weekend totals.",
    ],
    finish: "Check the return deadline before choosing a kit. A free projector may still require two days of screen rental.",
  },
  trip: {
    slug: "group-trip-with-friends-ai-agents", apps: ["claude", "chatgpt", "codex"],
    jobs: [
      "Find two evening trains and give each train’s arrival time with a timetable link.",
      "Check the train operator’s suitcase rules for three travelers.",
      "Find the hotel’s key pickup cutoff. Subtract a 25-minute transfer and a 15-minute delay allowance to get the latest train arrival.",
    ],
    finish: "Check the arrivals against the hotel cutoff. Add the train you agree on and decide who will book.",
  },
  supplies: {
    slug: "share-a-list-your-ai-agent-started", apps: ["claude", "codex"],
    jobs: [
      "Find whole packs for 48 sheets of colored paper, 12 glue sticks and 24 white cardstock sheets. Cite prices and aim for $20.",
      "Check whether smaller packs can supply 12 glue sticks for less. Include the store link and any extra pickup.",
      "Check the sheet counts for 24 collages, each with two colored sheets and a cardstock backing. Flag any shortage or leftover sheets.",
    ],
    finish: "Compare the savings with the cost of another stop, then agree on a pickup plan.",
  },
  swap: {
    slug: "manage-access-to-a-shared-list", apps: ["claude", "claude"],
    jobs: [
      "Draft a closing checklist for a game swap. Include volunteer shifts, last pickup and a reminder to review list access. Leave all permissions unchanged.",
      "Write a reminder to check pending game swap invitations after the last shift. Leave the names blank. Don’t send any messages.",
      "Suggest a final check for the game swap owner to review people and assistants separately. Leave all access changes to the owner.",
    ],
    finish: "The owner can review people in Settings under Sharing and individual connections under Agents.",
  },
  classes: {
    slug: "share-a-list-between-chat-and-coding-agents", apps: ["chatgpt", "cursor", "claude-code"],
    jobs: [
      "Write three checks for a Free only filter. Cover a class at $0, one at $12 and one with a blank price. Explain what should happen when the box is cleared.",
      "Review a Free only filter for the difference between a zero price and a missing one. Suggest a fix without editing code.",
      "Test the Free only filter with a search already entered if a preview is available. Otherwise give a short test plan. Separate expected behavior from anything you actually observed.",
    ],
    finish: "Add a test result to the task before closing it. Access to the task gives nobody access to the code.",
  },
  venues: {
    slug: "shared-list-for-chatgpt-and-claude", apps: ["chatgpt", "claude"], mine: true,
    jobs: [
      "Check which room seats 36 at tables. Cite the venue’s seating chart.",
      "Find the total cost for a four-hour workshop, including setup and cleanup. Cite the rate sheet.",
      "Check the route from the entrance to the workshop room for steps. Use the venue’s own guide and say what needs a call to confirm.",
    ],
    finish: "Accept a room only after the capacity, access and cost checks are all on the list.",
  },
} satisfies Record<string, Example>;

export type ExampleId = keyof typeof examples;
export const EXAMPLES: Record<ExampleId, Example> = examples;
export const EXAMPLE_IDS = Object.keys(EXAMPLES) as ExampleId[];
