import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "copilot-studio-and-jetbrains": {
    intro: "Draft a court booking reply in Copilot Studio. Put the tricky questions on a shared list and add your JetBrains AI Assistant review by hand.",
    mine: {
      title: "The last open court",
      format: "tasks",
      items: ["Draft the desk reply", "Check the booking cutoff"],
      prompts: [
        "Write a one-line reply to “Can we play at 8?” if Court 4 is free from 8 to 9 pm and bookings last 45 minutes. Don’t promise a reservation.",
        "Use that court window to find the latest possible start. Give the expected replies to requests for 8:15 and 8:16 pm.",
      ],
      result: "“Would you like to book Court 4 for 45 minutes at 8 pm?” A start at 8:15 fits exactly. At 8:16 the desk should offer an earlier time.",
    },
    friends: {
      title: "Which Ravens team?",
      format: "tasks",
      items: ["Flag ambiguous team names", "Write the follow-up exchange"],
      prompts: [
        "Design a lookup for “When do the Ravens play?” with Ravens East at noon and Ravens West at 3 pm. Handle both a partial and a full team name.",
        "Script both desk replies using the lookup rule. The fan asks about the Ravens, then clarifies with just “West”. Keep the second reply under ten words.",
      ],
      result: "A full name gets its own kickoff time. “Ravens” prompts “East or West?” The desk can then answer “Ravens West play at 3 pm.”",
    },
    faq: ["Can my friend review the Copilot Studio replies in JetBrains without connecting our agent?", "Yes, give them the fictional questions and proposed replies. They can check each branch in JetBrains AI Assistant and enter corrections by hand. We couldn’t verify private list sign-in there."],
  },
  "github-copilot-and-jetbrains": {
    intro: "Use a shared list to take a race timer bug from GitHub Copilot in VS Code to JetBrains AI Assistant. Enter the expected split by hand.",
    mine: {
      title: "Lap timer rollover",
      format: "tasks",
      items: ["Isolate the missing minute", "Specify the timer display"],
      prompts: [
        "Explain why subtracting just the seconds fields fails for consecutive lap marks of 0:58.70 and 1:02.15. Calculate the split in hundredths.",
        "Format that split as minutes, two seconds digits and two fractional digits. Add a case where the split is exactly one minute.",
      ],
      result: "The seconds field resets at the minute mark. Subtracting 5,870 from 6,215 gives 345 hundredths, shown as 0:03.45. A full minute reads 1:00.00.",
    },
    friends: {
      title: "Undo the winning throw",
      format: "tasks",
      items: ["Trace the final two darts", "Restore the scorer after undo"],
      prompts: [
        "Sketch the scorer state for a player with 32 left who throws 12 and then 20. Finishing at zero closes the game and disables scoring.",
        "Reverse only the last dart from that state. List the score, throw history and controls a second scorer should see before correcting the throw to 18.",
      ],
      result: "The 20 closes the game. Undo leaves 20 to go, keeps the 12 in the history and enables scoring again. Entering 18 now leaves 2.",
    },
    faq: ["Does adding ShareList in VS Code also set up my JetBrains editor?", "No. The VS Code command configures GitHub Copilot there. JetBrains AI Assistant has separate HTTP settings and unverified ShareList sign-in, so copy the timer cases into the list yourself."],
  },
  "kiro-and-opencode": {
    intro: "Put a tournament draw from Kiro on a shared list. Use OpenCode to look for a team sitting out twice before you print the bracket.",
    mine: {
      title: "Five teams, two courts",
      format: "tasks",
      items: ["Draw the second round", "Check the next bye"],
      prompts: [
        "Round one had A vs B, C vs D and E resting. Make round two with A resting and B playing C. Use each team once and avoid repeat matches.",
        "Keep both rounds. For round three, find two new pairings with B resting. Check the three bye assignments for repeats.",
      ],
      result: "Round two has B vs C and D vs E. Round three can use A vs D and C vs E. Each team that sits out gets just one bye, in the order E, A, B.",
    },
    friends: {
      title: "Two bookings at noon",
      format: "tasks",
      items: ["Define a court conflict", "Check adjacent reservations"],
      prompts: [
        "Write a short overlap rule for two bookings. They conflict only on the same court, and one group can start the minute another finishes.",
        "Apply the rule to Court 2 from 11 am to noon. Check noon on Court 2, 11:55 am on Court 2 and 11:55 am on Court 3, each for 30 minutes.",
      ],
      result: "Compare court IDs first, then check whether each start is earlier than the other finish. Only the 11:55 booking on Court 2 conflicts.",
    },
    faq: ["Kiro shows the draw but OpenCode can’t find it. What should I check?", "Check that you saved the pairings in ShareList. Run opencode mcp list and, if needed, opencode mcp auth sharelist. Choose the list containing the draw and verify its title."],
  },
  "openclaw-and-opencode": {
    intro: "Share a sample finish sheet on a list. Ask OpenClaw to flag a timing dispute and OpenCode to turn it into an import rule for race day.",
    mine: {
      title: "Double scan at the finish",
      format: "tasks",
      items: ["Find the duplicate scan", "Check the relay exception"],
      prompts: [
        "A finish sheet shows bib 42 at 9:07:10, bib 17 at 9:07:11 and bib 42 at 9:07:12. Keep each runner’s first scan and flag discarded rows.",
        "Adapt the rule for a relay. All three scans were on leg 1. Add a leg 2 finish for bib 42 at 9:21:00 and identify which rows to keep.",
      ],
      result: "The 9:07:12 scan is a repeat. Grouping by bib and leg keeps both 9:07:10 and 9:21:00 for team 42, plus bib 17’s finish.",
    },
    friends: {
      title: "Quiz night answer checker",
      format: "tasks",
      items: ["Define a fair match", "Challenge the spelling rule"],
      prompts: [
        "Set a matching rule for the quiz answer “Blue Moon”. Ignore case, extra spaces and a final period. Keep the space between words meaningful.",
        "Classify “BLUE MOON.” with three spaces between the words, “BlueMoon” and “Blue Moons”. Explain one risk of checking only whether a response starts with the answer.",
      ],
      result: "Only “BLUE MOON.” with the extra spaces earns the point. Joining the words changes the answer, and a prefix check would wrongly credit the plural “Blue Moons”.",
    },
    faq: ["Can the quiz host and scorer use one OpenClaw sign-in for a review with OpenCode?", "Give each person a separate OpenClaw account on a shared installation. The scorer can also use OpenCode with their own authorization. Try a sample answer before relying on either connection."],
  },
  "codex-and-openclaw": {
    intro: "Give Codex a substitution rule and save a sample lineup on the list. Use OpenClaw to check how much time each player gets on the field.",
    mine: {
      title: "Equal minutes for six",
      format: "tasks",
      items: ["Plan the bench rotation", "Audit playing time"],
      prompts: [
        "Give players A through F equal time with four on the field. Split 24 minutes into three equal shifts and start with E and F on the bench.",
        "From the bench pairs, total each player’s minutes on the field. Cross-check the sum against the number of field spots over the whole game.",
      ],
      result: "Sit E and F, then A and B, then C and D. Everyone plays two shifts for 16 minutes each. The total is 96 player minutes, matching four spots for 24 minutes.",
    },
    friends: {
      title: "A keypress in the wrong box",
      format: "tasks",
      items: ["Protect the team name field", "Rehearse the scorer shortcuts"],
      prompts: [
        "Define when pressing H should add a home point on a scoreboard. Typing in a team name or holding the key down must never add extra points.",
        "Start at 4 home points. Type “Hawks” in the name field, move focus to the board, hold H for three repeat events, release it and tap H once. Trace the score.",
      ],
      result: "Typing “Hawks” leaves the score at 4. The first press on the board makes it 5, the repeats do nothing and the fresh tap brings it to 6.",
    },
    faq: ["How do I hand off a Codex lineup if OpenClaw can’t post the audit?", "Save the bench pairs with Codex and check them in ShareList. Enter the minutes yourself if OpenClaw can’t write. Its sign-in and posting flow is still untested here."],
  },
  "hark-and-openclaw": {
    intro: "Copy a public route idea from Hark onto your shared list. Have a friend use OpenClaw to spot where a first-time runner could turn the wrong way.",
    mine: {
      title: "The fork by the pond",
      format: "tasks",
      items: ["Write the course signs", "Check the return route"],
      prompts: [
        "Write two signs of five words or fewer for a fun run. At the pond, the short loop goes left and the long loop goes right.",
        "Review the signs from the opposite direction. Returning runners on both loops head straight to the arch. Decide which signs face each direction.",
      ],
      result: "Outbound runners see “Short loop left” and “Long loop right”. Turn both signs away from returning runners and face “Finish straight ahead” toward them.",
    },
    friends: {
      title: "Borrowed board game sets",
      format: "research",
      items: ["How many tables can start?", "Can a substitute piece open another table?"],
      prompts: [
        "Work out how many games can start together with 5 boards, 23 pawns and 8 dice. Each table needs one board, five pawns and two dice.",
        "Keep the same supplies. Players offer four coins as spare pawns. Check whether that solves every shortage for five tables and name what’s still missing.",
      ],
      result: "Four tables can start. Two coins cover the pawn shortage for a fifth game, but the group still needs two more dice.",
    },
    faq: ["Where should I put Hark’s sign wording for the course marshal?", "Copy just the public wording into the sign task yourself. Hark’s custom server setup is unverified. The marshal can read it in a browser if their OpenClaw connection is still pending."],
  },
  "github-copilot-and-zed": {
    intro: "Share a jersey sorting bug from GitHub Copilot in VS Code on a task list. A friend using Zed Agent can check the order against sample team shirts.",
    mine: {
      title: "Jersey numbers with leading zeros",
      format: "tasks",
      items: ["Sort the shirt labels", "Handle an unassigned number"],
      prompts: [
        "Sort the jersey labels 12, 02, 7 and 2 by numeric value. Keep the original text and preserve the input order when two values tie.",
        "Insert an empty label before 12 and a real jersey marked 0 after 7. Give the new order if unassigned shirts always come last.",
      ],
      result: "The first order is 02, 2, 7, 12. With the additions it becomes 0, 02, 2, 7, 12, then the blank. The printed zero stays distinct from an empty label.",
    },
    friends: {
      title: "A medal shared by two teams",
      format: "tasks",
      items: ["Rank the relay teams", "Review the medal icons"],
      prompts: [
        "Assign places for relay times of 61, 62, 62 and 65 seconds. Faster wins, and a team’s place is one plus the number of teams strictly faster.",
        "Award gold, silver and bronze icons by place. Compare that with giving icons to the first three rows in order. Identify the display error.",
      ],
      result: "The places are 1, 2, 2 and 4. Both 62-second teams get silver. Row order would give one of them bronze even though nobody placed third.",
    },
    faq: ["Should my Zed reviewer copy the GitHub Copilot server configuration from VS Code?", "Have them add a remote server in Zed’s AI settings and leave Authorization empty for OAuth. Keep VS Code’s personal settings separate. Both ShareList connections still need testing."],
  },
  "wabi-and-wabi": {
    intro: "Keep one sideline kit list across your Wabi sessions, or share it with a teammate. Each of you can check a different supply before the game.",
    mine: {
      title: "Sideline kit for two squads",
      format: "shopping",
      items: ["Reversible practice bibs", "Flat field markers"],
      prompts: [
        "Choose enough reversible bibs for two squads of eight plus one spare per squad. Packs of six cost $14 and packs of ten cost $25. Minimize total cost.",
        "Use the rest of a $60 kit budget for 12 markers. A bag of eight costs $10 and a bag of twelve costs $17. Find an option that fits.",
      ],
      result: "Three six-packs of bibs cost $42. One bag of twelve markers takes the kit to $59, leaving $1 and a spare bib for each squad.",
    },
    friends: {
      title: "Room for a late quiz team",
      format: "research",
      items: ["Where can the first four teams sit?", "Can a team of five join late?"],
      prompts: [
        "Seat teams of 6, 5, 4 and 3 at tables that seat 8, 6, 4 and 4. Allow teams to share a table but keep each team together. Leave the largest possible table empty.",
        "Add a team of five to that seating plan. Find a way to fit everyone by moving just one original team, or explain the obstacle.",
      ],
      result: "Seat 6 alone, 5 and 3 together at the eight, and 4 at a four. That leaves four seats. A team of five would take attendance to 23 in a room for 22.",
    },
    faq: ["Do two Wabi sessions on my account count as two teammates?", "No. Use your own sessions for separate passes over the kit. A teammate should join under their own account and connect Wabi through Profile and Connectors so you can see who connected it."],
  },
  "gemini-and-wabi": {
    intro: "Work out a scavenger hunt route in Gemini CLI and keep the stops on a shared list. A friend can use Wabi to check the clues in walking order.",
    mine: {
      title: "Clues around the bandstand",
      format: "tasks",
      items: ["Order the clue stops", "Repair the ambiguous clue"],
      prompts: [
        "Arrange the gate, fountain, mural and bandstand. Start at the gate, finish at the bandstand and put the mural immediately before the fountain.",
        "Rewrite “Find the blue bird” for the second stop in eight words or fewer. Both the wall painting and the fountain tiles show a blue bird.",
      ],
      result: "Walk from the gate to the mural, then the fountain and bandstand. “Find the blue bird painted on the wall” steers teams away from the tiles.",
    },
    friends: {
      title: "Table tennis welcome desk",
      format: "shopping",
      items: ["Numbered paddle tags", "Clip rings for the tags"],
      prompts: [
        "Pick a tag set for 14 loan paddles. Two identical sets numbered 1 to 8 cost $4 each, or one set numbered 1 to 16 costs $11. Every paddle needs a unique number.",
        "Fit one ring per active paddle plus two spares into a $20 total budget including the chosen tags. Compare rings in tens at $5 with a pack of 16 at $8.",
      ],
      result: "The $11 set gives every paddle a unique tag and leaves two unused. A pack of 16 rings covers the desk for $19 total. Two ten-packs would put it $1 over.",
    },
    faq: ["Does my friend need the Gemini CLI command to open the route in Wabi?", "No. They can use Custom MCP in Wabi and leave the optional API key blank for sign-in. The /mcp auth sharelist command belongs in Gemini CLI on your side."],
  },
  "gemini-and-goose": {
    intro: "Take a ladder challenge rule from Gemini CLI to Goose with a shared list. Keep the old standings next to the proposed change for a second review.",
    mine: {
      title: "An upset on the squash ladder",
      format: "tasks",
      items: ["Move the challenger up", "Check Ed’s challenge menu"],
      prompts: [
        "Start with Ada, Bo, Cy, Di and Ed in that order. Di beats Bo and takes Bo’s spot. Show the ladder if Bo and anyone between them move down one place.",
        "Use the revised standings to list everyone Ed may challenge. A player can challenge either of the two players immediately above them.",
      ],
      result: "The ladder becomes Ada, Di, Bo, Cy, Ed. Ed can challenge Cy or Bo. A menu built from the old order would still offer Di.",
    },
    friends: {
      title: "Gear room return slip",
      format: "tasks",
      items: ["Reconcile the borrowed gear", "Handle a repeated return slip"],
      prompts: [
        "Calculate what remains on loan from 4 bats and 10 balls. Slip A returned 3 bats and 7 balls. Slip B returned 1 bat and 2 balls.",
        "A volunteer scans slip B again. Give the expected balance if each slip ID counts once. Explain why hiding negative balances would miss this bug.",
      ],
      result: "All four bats are back and one ball is still out. Counting B twice would leave negative balances for both items. Showing zero for each would hide the missing ball.",
    },
    faq: ["Why can I see the ladder in Gemini CLI but get a registration prompt in Goose?", "Goose may need a pre-registered OAuth client for a remote extension. Check its remote authentication guide. If you lack the required credentials, add your ladder review in ShareList by hand."],
  },
  "github-copilot-and-openclaw": {
    intro: "Turn a schedule change into a shared list task. Use GitHub Copilot in VS Code to compare the fixtures and OpenClaw to draft a note for the teams.",
    mine: {
      title: "Saturday fixture changes",
      format: "tasks",
      items: ["Compare the two schedules", "Draft the captains’ notice"],
      prompts: [
        "Compare by game number. Old order was 31 at 9 on Elm, 32 at 10 on Elm, 33 at 11 on Pine. New order is 33 unchanged, 31 at 9 on Pine, 32 at 10:30 on Elm.",
        "Use only the changed games in a Saturday morning notice. For each one, name the new field and time and call out what changed. Stay under 35 words.",
      ],
      result: "“On Saturday, game 31 moves to Pine at 9 am. Game 32 stays on Elm with a later start at 10:30 am.” Reordering game 33 needs no announcement.",
    },
    friends: {
      title: "Spectator view during halftime",
      format: "tasks",
      items: ["Choose the public scoreboard fields", "Preview the halftime card"],
      prompts: [
        "Pick the public fields for a scoreboard from team names, scores, match phase, referee note and draft correction. Keep desk discussions private.",
        "Preview that view for Foxes 8, Otters 7 at halftime. The desk note says “Check last play” and a draft would put Otters at 8. Use only confirmed fields.",
      ],
      result: "The public card reads “Halftime · Foxes 8 · Otters 7”. The referee’s note stays private and the proposed tie won’t appear unless the desk confirms it.",
    },
    faq: ["How can a volunteer review the public score without using my VS Code setup?", "Put the sample desk record on the list. A volunteer can review it in OpenClaw under their own account or in a browser. Your personal GitHub Copilot configuration can stay in VS Code."],
  },
  "gemini-and-perplexity": {
    intro: "Save rink rental terms from Perplexity on a shared research list. Use Gemini CLI to check the practice schedule against the fine print.",
    mine: {
      title: "Ice time after resurfacing",
      format: "research",
      items: ["How much of each slot can we skate?", "Which booking fits the drills?"],
      prompts: [
        "Compare usable ice time. North gives 75 minutes including 15 for resurfacing. South gives 65 minutes and resurfaces before the rental starts.",
        "Allow 8 minutes for warmup, three 16-minute drills and 7 minutes for a final scrimmage. Use the rental terms to find which rink fits and by how much.",
      ],
      result: "North gives 60 minutes on the ice and South gives 65. Practice takes 63 minutes, so South leaves two minutes to spare and North falls three minutes short.",
    },
    friends: {
      title: "When does a rain pass expire?",
      format: "research",
      items: ["Which day counts as day one?", "Will either makeup date work?"],
      prompts: [
        "Find the first and last days of a rain pass for a Monday cancellation. The club says “Seven calendar days starting the day after cancellation.”",
        "Compare next Monday and the following Tuesday with that window. The park is closed Wednesday this week and the policy grants no extensions for closures.",
      ],
      result: "The pass runs from Tuesday through the next Monday, including the closed Wednesday. Monday’s game qualifies. Tuesday’s game falls outside the window.",
    },
    faq: ["What should I keep from a Perplexity answer so the rink calculation is reproducible?", "Save each offer’s exact time allowance, resurfacing clause and source together. Give Gemini CLI those terms and the drill lengths. You can paste the terms by hand if the remote plugin is unavailable."],
  },
  "cline-and-devin": {
    intro: "Collect a chessboard keyboard bug on a shared list. Cline can outline the moves and a friend using Devin Desktop can check the corner squares.",
    mine: {
      title: "Chessboard focus at the edge",
      format: "tasks",
      items: ["Trace the arrow keys", "Flip the board"],
      prompts: [
        "On a board with a1 at bottom left and h8 at top right, trace keyboard focus from g8 through Right, Right, Up, Left. Stop at edges without wrapping.",
        "Rotate the board 180 degrees and keep arrow keys tied to screen direction. Repeat the sequence from g8. Give the square after each key.",
      ],
      result: "The first path is h8, h8, h8, g8. On the flipped board it becomes f8, e8, e7, f7. The repeated edge taps in the first view should leave focus in place.",
    },
    friends: {
      title: "One spot at the clinic",
      format: "tasks",
      items: ["Resolve simultaneous signups", "Check the second screen"],
      prompts: [
        "Design a booking rule for the last clinic spot. If two people click together, only the first confirmed request should get it.",
        "The desk confirms B before A, but A’s screen still shows one opening. Write A’s message on submission and state the number of bookings added.",
      ],
      result: "Check capacity and claim the spot in one operation. B adds the only booking. A sees “That last spot was just taken” and an updated count of zero openings.",
    },
    faq: ["My friend uses Devin Desktop. Can they open the chessboard running on my machine in Cline?", "A localhost link points to their own machine. Save the board orientation, start square and keystrokes on the list so they can reproduce the path in a local copy with Devin Desktop."],
  },
  "perplexity-and-zed": {
    intro: "Keep a league rule and its worked example on a shared list. Use Perplexity to interpret the wording and Zed Agent to check the standings logic.",
    mine: {
      title: "The head-to-head tiebreak",
      format: "research",
      items: ["Which rule breaks a two-team tie?", "What changes with a third team?"],
      prompts: [
        "Rank Pines (+2) and Oaks (+5), tied on 12 points. Pines beat Oaks. Break two-team ties by head-to-head and larger ties by overall goal difference.",
        "Add Reeds with 12 points and a goal difference of +3. Apply the rule to all three at once and explain why comparing teams in pairs could mislead.",
      ],
      result: "Pines lead the two-team tie on their win. With Reeds involved the order is Oaks, Reeds, Pines. Comparing Pines to Oaks in isolation would use the wrong rule.",
    },
    friends: {
      title: "Finding a quiet games room",
      format: "research",
      items: ["Which rooms meet the club’s requirements?", "What should the room filter do with missing data?"],
      prompts: [
        "Find quiet rooms for 12 and flag unknowns. Birch seats 12 and is quiet, Ash seats 16 and has loud music, and Oak seats 14 with no noise details.",
        "Use the shortlist to define results for “quiet rooms only” and “include unknowns”. Keep the minimum capacity at 12. Add a quiet room called Elm with 10 seats.",
      ],
      result: "Birch is the only confirmed fit. Including unknowns adds Oak with a note to check noise. Ash fails the quiet requirement and Elm misses the seating minimum.",
    },
    faq: ["Can a Zed Agent reviewer check the tiebreak without opening my Perplexity thread?", "Yes. Add the rule, its source and the three team records to the same research list. Ask the reviewer to compare both outcomes in Zed Agent or record their reading in a browser."],
  },
  "chatgpt-and-hermes": {
    intro: "Save a practice plan from ChatGPT on a shared list. A co-coach using Hermes Agent can adapt the session for late arrivals and limited equipment.",
    mine: {
      title: "One net for three groups",
      format: "tasks",
      items: ["Plan three practice stations", "Fit in late arrivals"],
      prompts: [
        "At 4 pm, A serves at the only net, B tosses and C does footwork. Plan three ten-minute blocks, rotating from serving to tossing to footwork and back.",
        "Choose a group for two players arriving at 4:10 who want to serve in the last block. Name their two stations and the drill they missed.",
      ],
      result: "A serves, tosses and does footwork. B starts with tossing and C with footwork, both following the same cycle. The late pair join B for footwork and serving and miss tossing.",
    },
    friends: {
      title: "A shorter trivia final",
      format: "tasks",
      items: ["Trim the last round", "Write the host’s announcement"],
      prompts: [
        "Fit as many 90-second questions as possible into a 12-minute final. Reserve 2 minutes for scoring and 2 for prizes.",
        "Announce the change from eight questions to the new count. Each answer earns two points. Give the new maximum in an announcement under 25 words.",
      ],
      result: "Five questions leave 30 seconds spare. “We’re shortening the final from eight questions to five. Each is worth two points, for a possible ten.”",
    },
    faq: ["Can I limit a Hermes Agent review to the practice plan I made in ChatGPT?", "Put the plan on its own list. Use the Hermes Agent authorization link in your browser and check which list is selected before you approve. ShareList hasn’t tested that connection yet."],
  },
  "muse-and-wabi": {
    intro: "Ask Muse about a public game idea and add the rules to a shared list by hand. A friend using Wabi can check what the group needs to play.",
    mine: {
      title: "Sidewalk memory game",
      format: "tasks",
      items: ["Write the chalk game rules", "Adapt the game for pairs"],
      prompts: [
        "Set a scoring rule for six chalk shapes. A caller names three in order and a player has one try to point to them in sequence.",
        "Keep the scoring rule and adapt the game for two pairs with one caller per pair. Give everyone one turn in each role and say how to settle a tie.",
      ],
      result: "A correct sequence earns one point. Each pair swaps caller and pointer after one turn. If scores tie, both pairs try a longer sequence and compare again.",
    },
    friends: {
      title: "Neighborhood trading card swap",
      format: "shopping",
      items: ["Display sleeves", "Tabletop dividers"],
      prompts: [
        "Cover six cards at each of eight spots as cheaply as possible. Choose singles in packs of 50 for $6 or four-pocket sheets in packs of ten for $5.",
        "Keep the total under $15 including sleeves. Each of the eight spots needs a divider. Compare two packs of four at $4 per pack with a set of ten at $9.",
      ],
      result: "One $6 pack covers 48 cards and leaves two sleeves. Two four-packs of dividers bring the total to $14. The set of ten would hit the $15 limit.",
    },
    faq: ["Do I need to find Custom MCP in Muse to share a game with a Wabi user?", "Custom MCP is the Wabi setup path. We couldn’t verify a ShareList server field in Muse. Ask about the game using public details, then type the rules you chose into ShareList."],
  },
  "gemini-and-zed": {
    intro: "Use Gemini CLI to sketch a scoreboard export and share a sample row on a list. Zed Agent can help a reviewer check the fields before game night.",
    mine: {
      title: "A comma in the team name",
      format: "tasks",
      items: ["Specify the score export", "Check a round trip"],
      prompts: [
        "Describe a CSV row for team, wins and losses when the team is “Ready, Set, Go” with 4 wins and 1 loss. Quote any field containing commas.",
        "Compare reading that row with a CSV reader and splitting it at every comma. Count the fields each way and identify the team name the reader should preserve.",
      ],
      result: "Quote the whole team name before adding the two number fields. A CSV reader returns three fields, preserving “Ready, Set, Go”. Splitting on every comma produces five fields.",
    },
    friends: {
      title: "A frozen game clock",
      format: "tasks",
      items: ["Trace a timeout", "Check the final horn"],
      prompts: [
        "Trace a 45-second countdown through 12 seconds of play, a 20-second timeout and 30 more seconds of play. Show the display at each stage.",
        "Predict the next five one-second ticks and count the horn sounds. The clock must stop at zero and sound once when it reaches zero.",
      ],
      result: "The display holds at 33 throughout the timeout and falls to 3 after play resumes for 30 seconds. The next five readings are 2, 1, 0, 0, 0 with one horn on the third tick.",
    },
    faq: ["Why does Gemini CLI need an auth command when my friend left Authorization empty in Zed?", "Zed can request OAuth when the remote server’s Authorization field is empty. Gemini CLI starts sign-in with /mcp auth sharelist. Check each connection with a harmless export row first."],
  },
  "hermes-and-instinct": {
    intro: "Save a game night plan from Hermes Agent on your list. Text Instinct one public detail and add the checked answer yourself for the host to use.",
    mine: {
      title: "Last call for bingo",
      format: "tasks",
      items: ["Pick the final start time", "Shorten the lobby sign"],
      prompts: [
        "Doors close at 9 pm. Allow 20 minutes for a final bingo game and 10 for cleanup. Find the latest start and close entries five minutes earlier.",
        "Write a lobby sign with both times from the plan. Label the entry cutoff and final game clearly in 60 characters or fewer.",
      ],
      result: "The last game starts at 8:30 pm and finishes by 8:50. The sign reads “Entries close 8:25 pm. Last game 8:30 pm.”",
    },
    friends: {
      title: "Beanbag toss rematch",
      format: "research",
      items: ["Who won the opening round?", "Can one toss force a draw?"],
      prompts: [
        "Compare totals at three points in the hole and one on the board. Red has two in and one on. Gold has one in and three on.",
        "Give Gold one bonus toss. Use the first round’s margin to name the landing that ties the game and the one that wins outright.",
      ],
      result: "Red leads 7 to 6. A bag on the board ties it at 7. A bag in the hole moves Gold to 9 for a two-point win.",
    },
    faq: ["What should I text Instinct if the score was worked out in Hermes Agent?", "Send just the sample scores and the points per landing. Review the reply and enter the bonus toss outcome yourself. We couldn’t verify an Instinct connector for private lists."],
  },
} satisfies PairBatch;
