import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "instinct-and-jetbrains": {
    intro: "Text Instinct for a shorter RSVP label. Copy it to a shared list by hand so a friend can check the fit in JetBrains AI Assistant.",
    mine: {
      title: "Room on the RSVP button",
      format: "tasks",
      items: ["Shorten the plus-one button", "Check the narrow layout"],
      prompts: [
        "Shorten “I would like to bring one more person” to a button label of 12 characters or fewer. Start with a verb.",
        "Check the label against a 100-pixel button with 10 pixels of padding on each side. Allow 8 pixels per character, including spaces.",
      ],
      result: "“Add guest” uses nine characters. The text takes 72 of the 80 available pixels, leaving room for one more character.",
    },
    friends: {
      title: "Two Sams at the reunion",
      format: "research",
      items: ["How can guests tell the Sams apart?", "Will both badges print?"],
      prompts: [
        "Suggest short badges for two guests named Sam. One plays drums and one draws comics. Keep their shared name first.",
        "A badge printer keeps just the first entry per first name. Explain what happens to the two badges and how to use ticket numbers 8 and 9 instead.",
      ],
      result: "“Sam · Drums” and “Sam · Comics” are easy to tell apart. Grouping by Sam drops the second badge. Printing once per ticket preserves both.",
    },
    faq: ["Can I move a label from an Instinct text into JetBrains AI Assistant through ShareList?", "Copy the label to the task and paste it into JetBrains AI Assistant yourself. Its HTTP settings are documented, but private list sign-in is unverified. Add the width check by hand too."],
  },
  "claude-and-grok": {
    intro: "Put a wedding invitation draft from Claude on a shared list. Ask a friend using Grok to read it as a guest arriving in the rain.",
    mine: {
      title: "A room for the early riser",
      format: "research",
      items: ["Who gets the garden room?", "Where can breakfast go?"],
      prompts: [
        "Assign a pair and a solo visitor to a garden double and a single off the kitchen. Only the solo visitor gets up at dawn. Nobody shares with a stranger.",
        "Plan a quiet breakfast for the early riser. The coffee grinder wakes the garden room, the kettle is quiet and the visitor likes tea or coffee.",
      ],
      result: "Give the pair the garden double and the early riser the single off the kitchen. Leave tea and a mug beside the kettle so the grinder stays quiet until everyone is up.",
    },
    friends: {
      title: "Rain on the wedding morning",
      format: "tasks",
      items: ["Draft the ceremony insert", "Give late arrivals a landmark"],
      prompts: [
        "Write a two-sentence invitation insert for a 3 pm orchard wedding. Rain moves the ceremony to the barn. The couple decides at noon.",
        "Revise the insert for someone arriving after noon without a phone. A chalkboard at the east gate will show the final location.",
      ],
      result: "“Join us at 3 pm in the orchard, or in the barn if it rains. We’ll choose at noon and mark the spot on the chalkboard at the east gate.”",
    },
    faq: ["What if Grok can’t open the wedding draft that Claude saved?", "Look for sign-in after choosing Custom in Grok Connectors. If that step is missing, open the list in a browser, give Grok the sample insert and copy the revised wording back yourself."],
  },
  "github-copilot-and-grok": {
    intro: "Save a guestbook bug from GitHub Copilot in VS Code on a shared list. A friend can use Grok to check what a guest would see after a retry.",
    mine: {
      title: "A potluck with two pies",
      format: "tasks",
      items: ["Group dishes on the buffet card", "Handle a withdrawn dish"],
      prompts: [
        "Sketch a grouping rule for “Pie”, “pie ” and “Soup”. Ignore case and extra spaces, keep the first spelling for display and show a count per dish.",
        "Apply the rule after the first pie is withdrawn. Specify which label should remain if the card is rebuilt from active entries only.",
      ],
      result: "The first card reads “Pie × 2, Soup × 1”. After withdrawal it reads “pie × 1, Soup × 1” because the lowercase spelling is now first.",
    },
    friends: {
      title: "The guestbook that echoes",
      format: "research",
      items: ["Why does a retry repeat a wish?", "What if two guests write the same thing?"],
      prompts: [
        "A kiosk saves “Cheers!” but loses the confirmation and creates another entry on retry. Propose a way to recognize the same submission.",
        "Walk through a retry from guest A followed by guest B writing “Cheers!” too. State how many wishes should appear and why comparing text fails.",
      ],
      result: "Give each new wish an ID and reuse it on retry. A’s retry adds nothing. B has a fresh ID, so the book shows two identical wishes from two guests.",
    },
    faq: ["Do we have to put the guestbook project in VS Code on both computers?", "No. The Grok reviewer only needs the sample sequence and expected screen. On the GitHub Copilot side, keep the VS Code server configuration personal and review trust before signing in."],
  },
  "muse-and-perplexity": {
    intro: "Add a party rental suggestion from Muse to a list by hand. Use Perplexity to compare the offer with the fine print your friend found.",
    mine: {
      title: "A box of old postcards",
      format: "shopping",
      items: ["Clear postcard sleeves", "Keepsake box with a lid"],
      prompts: [
        "Choose sleeves for 22 cards measuring 10 by 15 cm. Allow 0.5 cm extra in each dimension. Compare packs of 25 in sizes 10 by 16 and 11 by 16 cm.",
        "Find a box for the chosen sleeves, which form a 4 cm stack. Compare interiors of 12 by 17 by 3 cm and 12 by 18 by 5 cm. Keep the cards flat.",
      ],
      result: "One pack of 11 by 16 cm sleeves leaves three spare. The 12 by 18 by 5 cm box has a centimeter above the stack for the lid to close.",
    },
    friends: {
      title: "The photo booth’s last print",
      format: "research",
      items: ["How much booth time can guests use?", "Does the print allowance cover everyone?"],
      prompts: [
        "Compare the ad’s “three hours on site” to the quote’s “first 40 minutes for setup, final 20 for packing”. Work out the usable time.",
        "The quote includes 90 strips. Each group of 4 wants a strip per person and takes 5 minutes. Check both limits for 80 guests in groups of 4.",
      ],
      result: "Guests get two hours at the booth. Twenty groups need 100 minutes and 80 strips, leaving 20 minutes and 10 strips to spare.",
    },
    faq: ["Which part of a Muse suggestion will help a friend check the booth quote in Perplexity?", "We couldn’t verify a ShareList server field in Muse. Enter the advertised hours and the setup and packing clauses by hand. Your friend can ask Perplexity to compare those terms with the time each group needs."],
  },
  "claude-code-and-codex": {
    intro: "Use a shared list to pass a seating chart rule from Claude Code to Codex. A second reviewer can catch table 10 slipping in ahead of table 2.",
    mine: {
      title: "Wedding tables in walking order",
      format: "tasks",
      items: ["Sort the numbered tables", "Fit in the head table"],
      prompts: [
        "An usher’s printout sorts the labels Table 2, Table 10 and Table 1 as text. Show the current order and suggest how to get ascending table numbers.",
        "Extend the new sort to include Head and Terrace. Put Head first and keep any unnumbered overflow areas after the numbered tables. Give the full expected order.",
      ],
      result: "Sorting as text gives 1, 10, 2. Sort by table number and put the special areas at either end. Print Head, Table 1, Table 2, Table 10, Terrace.",
    },
    friends: {
      title: "One envelope per household",
      format: "research",
      items: ["Which guests belong on one envelope?", "Can a correction split a household?"],
      prompts: [
        "Design an envelope export for Jo and Lu in household A and Kit in B. All three live in one building. Identify the grouping field and the addressees.",
        "Use that export rule after Lu corrects the building spelling on one reply. Decide whether to print, split or flag that envelope if both spellings remain.",
      ],
      result: "Group by household ID. Jo and Lu share envelope A, and Kit gets B. Hold A for an address check when the spellings disagree and print B as planned.",
    },
    faq: ["How do I check that Claude Code and Codex can see the same seating task?", "Use /mcp in Claude Code to check the connection. In Codex, run codex mcp login sharelist and choose the seating list. Ask each to read the table labels before comparing sort orders."],
  },
  "chatgpt-and-hark": {
    intro: "Bring a line from Hark to a shared list by hand. A friend can use ChatGPT to weave it into a short toast without seeing the rest of your chat.",
    mine: {
      title: "A visit between trains",
      format: "research",
      items: ["How long can lunch last?", "Is there time to see the mural?"],
      prompts: [
        "Find the lunch window between an 11:40 am arrival and a 1:10 pm departure. Allow a 10-minute walk each way and 15 minutes on the platform before departure.",
        "Start a 40-minute lunch as early as possible. Add 8 minutes of walking and a 5-minute mural stop on the way back. Give the return time and spare minutes.",
      ],
      result: "Lunch can run from 11:50 to 12:45. Finish at 12:30 and take the mural route to reach the platform at 12:53, two minutes before the planned buffer starts.",
    },
    friends: {
      title: "A toast to the spare chair",
      format: "tasks",
      items: ["Find the telling detail", "Write the last two lines"],
      prompts: [
        "Pick the warmer image for a toast to generous hosts. They polish every glass and always pull up another chair when someone turns up late. Explain the choice.",
        "Turn the chosen image into a two-line toast under 30 words. Start the last line with “To” and avoid inside jokes.",
      ],
      result: "The chair shows how a late guest feels welcome. “There’s always room for one more chair at your table. To the two of you, and all the people you’ve made room for.”",
    },
    faq: ["Can Hark read a toast draft from my ChatGPT plugin?", "The ChatGPT plugin connects that account to ShareList. We couldn’t verify a Hark server screen. Give Hark the public anecdote separately and type the line you choose into the toast task."],
  },
  "cline-and-grok-bot": {
    intro: "Save a sample RSVP from Cline on a shared list. Ask Grok Bot what should happen to the dinner order when a guest changes plans.",
    mine: {
      title: "Dinner after a change of plans",
      format: "tasks",
      items: ["Clear the old dinner choice", "Write the return visit check"],
      prompts: [
        "A guest chooses Attending and Pasta, then switches to Declining. The form hides the menu but still submits Pasta. Specify what should change in the saved reply.",
        "Walk through switching back to Attending after that correction. Dinner is required for attendees. Describe the first screen and when Save should work.",
      ],
      result: "A decline clears the meal. Returning to Attending should show an empty menu and require a fresh dinner choice before Save becomes available.",
    },
    friends: {
      title: "A birthday treasure trail",
      format: "research",
      items: ["Which clue sends players in circles?", "Can a player skip the middle stop?"],
      prompts: [
        "A treasure trail leads from Gate to Pond, Pond to Oak and Oak to Pond. The prize is at Bench. Change only the final clue to make the prize reachable.",
        "Check the revised trail against a game screen that accepts any stop code. Suggest a rule that blocks a jump from Gate to Bench but allows the full route.",
      ],
      result: "Point Oak to Bench. The game should accept only the next stop in Gate, Pond, Oak, Bench. A jump from Gate to Bench leaves Pond as the next clue.",
    },
    faq: ["Why don’t the Grok web instructions match my friend’s Grok Bot screen?", "In the Grok Bot desktop app, open Connect apps and choose a custom connector with Remote HTTPS. Cline uses Remote Servers and Streamable HTTP. If either connection fails, copy the sample reply by hand."],
  },
  "claude-and-wabi": {
    intro: "Draft a welcome note in Claude and keep it on a list connected to Wabi. Your cohost can check the arrival details while setting up the room.",
    mine: {
      title: "A long table in two colors",
      format: "shopping",
      items: ["Blue linen runners", "Amber bud vases"],
      prompts: [
        "Cover two 180 cm tables with one centered blue runner each. Allow at least 15 cm overhang at both ends. Choose 200 cm runners at $8 or 220 cm runners at $10.",
        "Keep both runners and three amber vases per table within $35 total. Minimize vase costs with $5 pairs and $9 boxes of four. Mixing whole packs is fine.",
      ],
      result: "Two 220 cm runners cost $20 and hang 20 cm over each end. One box of four and a pair give six vases for $14. The decorations cost $34, leaving $1.",
    },
    friends: {
      title: "Welcome to the upstairs room",
      format: "tasks",
      items: ["Write a welcome card", "Check it after dark"],
      prompts: [
        "Write a friendly welcome card for the front door in under 35 words. Mention fresh towels in the wardrobe and breakfast in the kitchen from 8 to 10.",
        "Make the card useful to a guest arriving after dark. The hall light switch is behind the door. Put that tip first and stay under the original limit.",
      ],
      result: "“The hall light switch is behind the door. You’ll find fresh towels in the wardrobe. Come join us for breakfast in the kitchen anytime from 8 to 10.”",
    },
    faq: ["Do I need to copy a key from Claude when connecting Wabi?", "Leave Wabi’s optional API key field blank and tap Continue to sign in. Choose the list with the welcome card. Review the wording in ShareList before printing it."],
  },
  "cline-and-codex": {
    intro: "Give Cline and Codex the same sample gift registry on a shared list. One can trace a reservation while the other checks what Undo should restore.",
    mine: {
      title: "The last two soup bowls",
      format: "tasks",
      items: ["Trace two separate reservations", "Undo the first reservation"],
      prompts: [
        "A registry requests six bowls. Guest A reserves two, then B reserves two more. Sketch the remaining count after each step and the records needed for Undo.",
        "Review an Undo action that restores the total from just before A reserved. Explain how to cancel A alone and give the expected remaining count.",
      ],
      result: "Availability falls from six to four to two. Releasing A’s two bowls brings it back to four. Restoring the old total of six would erase B’s reservation.",
    },
    friends: {
      title: "Reunion slides with missing captions",
      format: "research",
      items: ["Why is the boat labeled “Picnic”?", "How should the loop restart?"],
      prompts: [
        "A slideshow updates captions only for slides with text. A slide marked “Picnic” precedes an unlabeled boat. Predict the error and suggest a fix.",
        "Use that rule for a loop with an unlabeled boat first, then “Picnic” and “Dance”. Give the caption sequence for four slides starting on the boat.",
      ],
      result: "The boat inherits “Picnic” if the old text stays visible. Set the caption on every slide, even when empty. The loop should show blank, Picnic, Dance, blank.",
    },
    faq: ["Can I keep reviewing the Undo rule if Cline doesn’t show a sign-in prompt?", "Check Configure for Authenticate in Cline. You can also enter the two sample reservations in ShareList yourself and ask Codex to trace the cancellation from those numbers."],
  },
  "gemini-and-hermes": {
    intro: "Use a shared list to compare a reunion schedule from Gemini CLI with a second pass in Hermes Agent. Give both the same room changeover times.",
    mine: {
      title: "A one-room family reunion",
      format: "research",
      items: ["Can the dance lesson start at 4?", "How should the calendar flag a clash?"],
      prompts: [
        "Lunch finishes at 3:45 pm. Clearing takes 20 minutes and the dance lesson needs the same floor. Find the earliest start and the delay to a 4 pm lesson.",
        "Turn the changeover into a calendar rule. Classify proposed dance slots starting at 4 pm, 4:05 and 4:10. Allow a start as soon as clearing ends.",
      ],
      result: "The floor is free at 4:05. Flag a start earlier than the prior end plus 20 minutes. The 4 pm slot misses by five minutes, while 4:05 and 4:10 work.",
    },
    friends: {
      title: "Initials on the party marquee",
      format: "tasks",
      items: ["Define the marquee initials", "Check a hyphen and extra spaces"],
      prompts: [
        "A marquee accepts two letters. For “Lou Ann Park” it should display LP. Propose a rule using the first and last words, and decide how to display a single name.",
        "Apply the rule to “May-Lin Fox” with extra spaces between words and to “Sky”. Treat hyphens as part of a word. Say what to show for spaces alone.",
      ],
      result: "Trim outer spaces and split on runs of whitespace. May-Lin Fox becomes MF and Sky becomes S. Leave the marquee blank for an empty name.",
    },
    faq: ["Does signing in from Gemini CLI also authorize Hermes Agent on the same laptop?", "Each client has its own setup. Use /mcp auth sharelist in Gemini CLI and open the authorization link from Hermes Agent separately. Check the list title in each before relying on the schedule."],
  },
  "hermes-and-hermes": {
    intro: "Keep clues about a family recipe on one list for two Hermes Agent sessions. A relative can weigh the evidence for a credit in the reunion booklet.",
    mine: {
      title: "Who gets credit for the cake?",
      format: "research",
      items: ["What does the recipe card prove?", "Which credit will survive a fact check?"],
      prompts: [
        "A card reads “Copied by Dee, 1982, from Pat’s notebook.” Separate the roles of copyist, notebook owner and original baker using only that wording.",
        "Review “Pat’s original cake, invented in 1982” against the evidence. Write a replacement credit of at most 12 words that keeps both names and the year.",
      ],
      result: "The card identifies a copyist and a notebook owner. The inventor and date of invention remain unknown. Use “Cake copied by Dee from Pat’s notebook in 1982.”",
    },
    friends: {
      title: "Reunion bingo for newcomers",
      format: "tasks",
      items: ["Replace two family trivia squares", "Try a round with a new guest"],
      prompts: [
        "Replace “Name the eldest cousin” and “Recall the 1999 picnic” with two bingo squares a newcomer can fill by asking about hobbies. Use one craft and one sport.",
        "Check the new squares with a guest who meets only one person who does both hobbies. Write a short rule that encourages at least two conversations.",
      ],
      result: "Use “Find someone who knits” and “Find someone who swims”. Add “A different person signs each square.” Meeting one swimmer who knits earns just one square.",
    },
    faq: ["How do we separate two passes of my own from a relative’s Hermes Agent review?", "Label your own saved notes “evidence” and “credit”. A relative should open their own Hermes Agent authorization link and select the joined list. If access fails, they can add a signed note in the browser."],
  },
  "copilot-studio-and-muse": {
    intro: "Collect a visitor’s question from Muse on a list by hand. Use it in Copilot Studio to check whether a welcome agent gives directions guests can follow.",
    mine: {
      title: "Two doors at the hall",
      format: "tasks",
      items: ["Write the visitor’s question", "Specify the welcome agent’s reply"],
      prompts: [
        "Write a natural question from a guest facing two doors marked Deliveries and Tickets at a party hall. The guest has an invitation and no ticket.",
        "Draft an answer to that guest. The host says invitees use Tickets, show the invitation and pay nothing. Keep the door label exact and use under 25 words.",
      ],
      result: "“Which door do I use if I have an invitation but no ticket?” A helpful reply is “Use the door marked Tickets and show your invitation. Entry is free.”",
    },
    friends: {
      title: "Keep the birthday present secret",
      format: "research",
      items: ["Which detail gives the surprise away?", "What should the helper say if pressed?"],
      prompts: [
        "Review “Leave parcels under the table beside the new red bicycle.” The bicycle is the surprise, and a blue cloth covers the table. Pick a safer landmark.",
        "Use the safer landmark in a response to “What’s under the wrapping?” Keep the present a mystery and tell the guest where to put a parcel.",
      ],
      result: "Mention the blue cloth and drop the bicycle reference. “We’re saving the reveal for later! Please leave your parcel under the table with the blue cloth.”",
    },
    faq: ["Can a volunteer using Muse help test the Copilot Studio agent without access to its tools?", "Yes. Have them enter a sample guest question in Muse and copy it to ShareList by hand. You can compare the proposed answer in Copilot Studio without giving the volunteer access to the agent’s Tools."],
  },
  "cline-and-instinct": {
    intro: "Ask Instinct for a party notice that fits in a text. Copy it to a list yourself so a friend using Cline can check when the notice should appear.",
    mine: {
      title: "A banner for a garden party",
      format: "tasks",
      items: ["Write the indoor notice", "Set the banner condition"],
      prompts: [
        "Write a notice of at most eight words moving a garden party into the sunroom. Keep the 2 pm start.",
        "Show the notice only after the host confirms a move. Specify the banner for three states, undecided, garden confirmed and sunroom confirmed.",
      ],
      result: "Use “Party moves to the sunroom at 2 pm” only for a confirmed move. Keep the banner hidden while undecided and when the garden is confirmed.",
    },
    friends: {
      title: "A place card for every guest",
      format: "research",
      items: ["What can we print on a blank card?", "When does a name count as blank?"],
      prompts: [
        "Suggest a friendly two-word greeting for a place card when a guest has yet to give a name. Avoid titles and numbers.",
        "Compare an empty field, three spaces and “Kit” with spaces on each side. Trim spaces before choosing what to print. Give all three outputs.",
      ],
      result: "“Welcome, friend!” works for both the empty field and the spaces. The last card reads “Kit” with the surrounding spaces removed.",
    },
    faq: ["Can I text Instinct the whole place card list for the blank-name check?", "A made-up name and a blank field are enough. Instinct has no verified ShareList setup. Copy the greeting to the task yourself so the Cline reviewer can check all three inputs."],
  },
  "gemini-and-github-copilot": {
    intro: "Pass a countdown rule from Gemini CLI to GitHub Copilot in VS Code on a shared list. Check the instant a surprise party page can reveal the venue.",
    mine: {
      title: "The invitation that opens at six",
      format: "tasks",
      items: ["Set the venue reveal time", "Handle a tab left open"],
      prompts: [
        "A birthday page replaces a countdown with the venue at 6 pm local time on party day. Give the expected display at 5:59:59, 6:00:00 and 6:00:01 pm.",
        "A guest opens the page at 5:58 and returns to the tab at 6:03 after the timer paused. Describe how to refresh the display using the current time.",
      ],
      result: "Show one second remaining, then the venue at six and afterward. When the tab resumes at 6:03, compare the clock with the reveal time and show the venue immediately.",
    },
    friends: {
      title: "The printable brunch menu",
      format: "research",
      items: ["Which dish lost its description?", "Where should the print break move?"],
      prompts: [
        "The first dishes use 11 of the 12 lines on page one. The waffles entry needs one title line and two description lines. Trace the split.",
        "Design a print rule that keeps the whole Waffles entry together. Compare the original layout with one where only nine lines are already used.",
      ],
      result: "With 11 lines used, the title sits alone at the foot of the page. Move all three lines to page two. With nine used, the complete entry fits on page one.",
    },
    faq: ["Can my friend use the VS Code install link for a Gemini CLI setup?", "That link opens the VS Code server dialog for GitHub Copilot. For Gemini CLI, add the HTTP server and run /mcp auth sharelist. If sign-in stalls, copy the three clock readings from the list."],
  },
  "hermes-and-mistral": {
    intro: "Put a houseguest itinerary on a list for Hermes Agent and Mistral Vibe. One person can choose a route and a friend can spot a missed pickup.",
    mine: {
      title: "A guestbook worth reading aloud",
      format: "tasks",
      items: ["Cut the guestbook prompt", "Try a one-sentence answer"],
      prompts: [
        "Replace “Please leave your thoughts” with one question that invites a specific memory of cooking with the hosts. Keep it under 14 words.",
        "Answer that question in one sentence from a guest who dropped a pancake and got a round of applause. Keep the joke on the guest.",
      ],
      result: "“What do you remember making in our kitchen?” A guest could write, “I made a pancake land on the floor and earned a round of applause.”",
    },
    friends: {
      title: "Picking up a visiting cousin",
      format: "research",
      items: ["Can the host stop at the bakery?", "Who should collect the cake?"],
      prompts: [
        "The host leaves at 2:20 for a 3 pm station pickup. Compare arrival times for a 25-minute direct route and a 45-minute route including cake pickup.",
        "The cake is ready at 2:45 and the bakery closes at 3:10. A friend can leave at 2:40 and walk there in 12 minutes. Assign both errands to avoid delays.",
      ],
      result: "The host reaches the station at 2:45 directly or 3:05 via the bakery. Go straight to the station while the friend sets off at 2:40 and reaches the bakery at 2:52.",
    },
    faq: ["What if I can run Hermes Agent but my cohost can’t add a connector in Mistral Vibe?", "Vibe Work on the web may need an admin to add a custom connector. Your cohost can put the pickup times in ShareList manually. Check which list Hermes Agent can read before asking it to compare routes."],
  },
  "hark-and-hermes": {
    intro: "Save a craft idea from Hark on a shared list by hand. A friend can use Hermes Agent to turn the idea into a shopping plan for the party.",
    mine: {
      title: "The invitation with two shuttles",
      format: "tasks",
      items: ["Untangle the departure times", "Add a last shuttle reminder"],
      prompts: [
        "Rewrite “Shuttles at 4 and 9” for a wedding invitation. At 4 pm a bus leaves the hotel for the mill. At 9 pm it leaves the mill for the hotel.",
        "Add a reminder to the return line. Guests need to gather 10 minutes before departure at the mill’s side gate. Make it clear this is the only ride back.",
      ],
      result: "“Hotel to mill, depart at 4 pm. Mill to hotel, meet at the mill’s side gate at 8:50 pm for the only return shuttle at 9 pm.”",
    },
    friends: {
      title: "Make a flag for the birthday bunting",
      format: "shopping",
      items: ["Blank paper flags", "Clips for the display cord"],
      prompts: [
        "Allow one paper flag for each of 14 guests and three more for mistakes. Minimize leftover flags using whole packs of 6 or 10, allowing a mix.",
        "Allow two clips for every flag purchased in case we hang them all. Clips come in bags of 15. Work out how many bags to bring and the number left over.",
      ],
      result: "Three packs of six give 18 flags, one more than the 17 needed including spares. Bring three bags of clips. Hanging all 18 flags uses 36 clips and leaves nine.",
    },
    faq: ["How much of the Hark craft idea does the Hermes Agent shopper need?", "Enter the guest count, spare flags and pack sizes in ShareList by hand. We couldn’t verify a custom server screen in Hark. The shopper can use those figures in Hermes Agent even if its connection is unavailable."],
  },
  "hark-and-opencode": {
    intro: "Ask Hark to draft a gift tag and copy the wording onto a list. A friend using OpenCode can check how the text wraps on a sheet of tags.",
    mine: {
      title: "Tea for the hosts",
      format: "tasks",
      items: ["Write a short thank-you tag", "Wrap the message for printing"],
      prompts: [
        "Write a thank-you for a weekend stay to go on a gift of tea. Mention tea and keep the message under 30 characters, including spaces.",
        "Lay out that message in at most three lines of 12 characters each. Keep whole words together and show the proposed line breaks.",
      ],
      result: "Print “Tea for you” on line one, “with our” on line two and “thanks!” on line three. The longest line uses 11 characters.",
    },
    friends: {
      title: "A family quiz with a tie",
      format: "research",
      items: ["How can two teams share a win?", "What should the scoreboard display?"],
      prompts: [
        "Suggest a ranking rule for a reunion quiz with joint winners and no tiebreaker. Leave a gap in the ranks for each tied team after the first.",
        "Apply that rule to Pines with 7 points, Oaks with 9, Elms with 9 and Ash with 5. Show the scoreboard in score order, alphabetically within a tie.",
      ],
      result: "A team’s rank is one plus the number of teams ahead. Elms and Oaks share first on nine points. Pines takes third on seven and Ash fourth on five.",
    },
    faq: ["How can a friend check that OpenCode has the right tag task after I use Hark?", "First enter the wording from Hark yourself. Your friend can run opencode mcp list to check the connection, then ask OpenCode to read the tag. Compare the exact text before measuring the lines."],
  },
  "gemini-and-mistral": {
    intro: "Put a potluck sign-up rule from Gemini CLI on a shared list. A friend can use Mistral Vibe to check what happens when two cooks claim one spot.",
    mine: {
      title: "Invitations after a typo fix",
      format: "tasks",
      items: ["Plan a correction preview", "Protect the unsent invitations"],
      prompts: [
        "Batch A has 12 sent invitations and batch B has eight drafts. Both say “Firday”. Design a preview that separates fixing the typo from contacting guests.",
        "The host wants corrected drafts and a count of guests sent the typo. Use one invitation per guest. Specify the preview totals and what remains unsent.",
      ],
      result: "Preview “Firday” changing to “Friday” on eight drafts. Flag the 12 sent copies for review. All eight drafts stay unsent and no correction goes out automatically.",
    },
    friends: {
      title: "Two cooks claim the last dessert",
      format: "research",
      items: ["What happens to the final dessert slot?", "What does the second cook see?"],
      prompts: [
        "Two of the potluck’s three dessert slots are taken. Two cooks see one opening. Define a save rule that respects the limit when requests arrive together.",
        "Assume the tart saves just before the cake. The cake cook typed a long note. Describe the next screen, preserving their work and offering an open fruit slot.",
      ],
      result: "Check capacity and reserve in one step. The tart fills slot three. Show the cake cook “Desserts are full” with the note intact and an option to switch to fruit.",
    },
    faq: ["Can I follow an old Le Chat guide while my friend works in Gemini CLI?", "Look for Mistral Vibe, the current name for Le Chat. Its web connector instructions cover Vibe Work and may require an admin. Your friend can use Gemini CLI’s HTTP setup independently."],
  },
} satisfies PairBatch;
