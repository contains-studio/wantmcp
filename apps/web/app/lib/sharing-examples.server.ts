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
      "Find a nearby bakery that sells six bagels for under $15. What flavors can I get? Include the total and a link.",
      "Can we pick up six bagels there by 9 a.m. on Sunday? If we can’t, find a bakery that opens earlier. Include a link and the price.",
      "How much would an 8 oz tub of plain cream cheese cost at that bakery?",
    ],
    finish: "Pick a bakery and leave a comment saying who’ll order.",
  },
  seats: {
    slug: "use-the-same-ai-app-with-a-friend", apps: ["claude", "claude"],
    jobs: [
      "Check the box office for balcony seats 5 and 6 in rows A and C. Is either pair under $190 after fees? Include a link and say if any fees are missing.",
      "Look up balcony seats 5 and 6 in rows A and C on the seating chart. Would a railing block our view in either row? Link to the chart.",
      "What could change the ticket price at checkout? Show which fees we have to pay and which extras we can skip. Include the link.",
    ],
    finish: "Pick a pair with a good view that fits your budget. Tap the people and agents at the top of the list to see who found what.",
  },
  sale: {
    slug: "share-a-list-with-someone-without-ai", apps: ["claude", "none"],
    jobs: [
      "Write a yard sale sign in three short lines. Leave out the street address.",
      "Help me set up one table for books and one for kitchen stuff. Where should people pay?",
      "Sketch a simple way to track sales on paper. Leave space for each seller’s initials and the price paid.",
    ],
    finish: "Once the sign is up at the gate, whoever put it up can check it off on their phone.",
  },
  movie: {
    slug: "share-a-list-with-multiple-ai-agents", apps: ["claude", "gemini", "codex"], mine: true,
    jobs: [
      "Can we borrow the projector overnight? Does it come with a screen? Link to the borrowing rules.",
      "Can we return the rental on Sunday? How many days will the shop charge us for? Include a link to its rules.",
      "What’s cheaper for the weekend, borrowing a projector and renting a screen, or renting both? Show me both totals.",
    ],
    finish: "Double-check when everything has to go back. Even with a free projector, you might pay for two days with the screen.",
  },
  trip: {
    slug: "group-trip-with-friends-ai-agents", apps: ["claude", "chatgpt", "codex"],
    jobs: [
      "Find two Friday evening trains. What time does each arrive? Include a link to the schedule.",
      "Can each of the three of us bring a small suitcase on those trains? Link to the train company’s rules.",
      "What time does the hotel stop handing out keys? Allow 25 minutes to get there and 15 minutes in case the train is late. How late can we arrive at the station?",
    ],
    finish: "Choose a train that gets everyone there in time to pick up the keys. Leave a note about who’ll book.",
  },
  supplies: {
    slug: "share-a-list-your-ai-agent-started", apps: ["claude", "codex"],
    jobs: [
      "Find packs with enough paper and glue for 24 kids. We need 48 sheets of colored paper, 12 glue sticks and 24 sheets of white cardstock. Can we get it all for $20? Include prices and links.",
      "Would smaller packs of glue sticks cost less for 12? Include a store link and tell me if we’d need to make another stop.",
      "Each child needs two sheets of colored paper and one sheet of cardstock. Do we have enough for all 24? How many sheets are left over?",
    ],
    finish: "Decide whether the savings are worth another stop and pick who’ll go.",
  },
  swap: {
    slug: "manage-access-to-a-shared-list", apps: ["claude", "claude"],
    jobs: [
      "Make a short list for the end of our game swap. Include the last shift, the last pickup and a reminder to check who still needs the list. Don’t change anyone’s access.",
      "Write a reminder to check for unanswered invites after the last shift. Leave names out. Don’t send it.",
      "What should the owner check after the game swap? Include a step for people and one for connected apps. Don’t change any settings.",
    ],
    finish: "In Settings, the owner can check who’s on the list under Sharing and which apps can use it under Agents.",
  },
  classes: {
    slug: "share-a-list-between-chat-and-coding-agents", apps: ["chatgpt", "cursor", "claude-code"],
    jobs: [
      "Which classes should I see when I check “Free only”? One costs $0, one costs $12 and one has no price listed. What should I see when I uncheck it?",
      "The class page shows classes with a blank price as free. How can I make sure only classes marked $0 show up? Suggest a fix without changing the code.",
      "Search for Pottery and check “Free only.” What do you see? If you can’t open the page, tell me how to try it myself.",
    ],
    finish: "Add what you saw to the task before you check it off. Sharing the list doesn’t give anyone access to the code.",
  },
  venues: {
    slug: "shared-list-for-chatgpt-and-claude", apps: ["chatgpt", "claude"], mine: true,
    jobs: [
      "Which room has space for 36 people seated at tables? Link to the seating chart.",
      "What would we pay for a four-hour workshop plus time to set up and clean up? Include a link to the prices.",
      "Can we get from the entrance to the workshop room without using stairs? Check the venue’s guide. What do we need to call and ask about?",
    ],
    finish: "Before you pick a room, make sure everyone can get in and sit down, and check the total cost.",
  },
} satisfies Record<string, Example>;

export type ExampleId = keyof typeof examples;
export const EXAMPLES: Record<ExampleId, Example> = examples;
export const EXAMPLE_IDS = Object.keys(EXAMPLES) as ExampleId[];
