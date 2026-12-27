import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "copilot-studio-and-jetbrains": {
    lead: "mine",
    intro: "Save a reply about tennis court hours from Copilot Studio on your list. Check the times in JetBrains AI Assistant and paste any fixes back.",
    mine: {
      title: "The last tennis game tonight",
      format: "tasks",
      items: ["Offer the 8 pm game", "Find the latest time to start"],
      prompts: [
        "Court 4 is free from 8 to 9 pm. Games last 45 minutes. Write a short reply to “Can we play at 8?” that offers the court without booking it.",
        "A player asks to start a bit later. Check whether a full game fits at 8:15 or 8:16 pm. Give the latest start that works.",
      ],
      result: "“Would you like Court 4 for 45 minutes at 8 pm?” They can start as late as 8:15 and finish at 9. At 8:16 they’d run a minute over.",
    },
    friends: {
      title: "Two teams called the Ravens",
      format: "tasks",
      items: ["Ask which team the fan means", "Give the right game time"],
      prompts: [
        "A fan asks “When do the Ravens play?” Ravens East play at noon and Ravens West play at 3 pm. Write one question to make sure we give the right time.",
        "The fan answers your question with just “West.” The schedule says Ravens East at noon and Ravens West at 3 pm. Reply in under ten words with the full name and time.",
      ],
      result: "Ask “Do you mean Ravens East or Ravens West?” Once the fan says “West,” the desk can say “Ravens West play at 3 pm.”",
    },
    faq: ["Can my friend check the game times without access to my Copilot Studio agent?", "Yes. Put the sample schedule and the fan’s question on the list. Your friend can paste both into JetBrains AI Assistant and copy the reply back by hand. We haven’t verified private list access there."],
  },
  "github-copilot-and-jetbrains": {
    lead: "mine",
    intro: "Put two race times on one list. Use GitHub Copilot in VS Code to work out a lap time and JetBrains AI Assistant to check what the timer should show.",
    mine: {
      title: "How long was that lap?",
      format: "tasks",
      items: ["Work out the runner’s second lap", "Write the time for the screen"],
      prompts: [
        "The clock reads 54.70 seconds after lap one and 1 minute 42.15 seconds after lap two. Convert both to seconds and find the time for lap two alone.",
        "Show that lap time on a clock that reads 0:00.00 at the start. Show how a lap of exactly one minute would look too.",
      ],
      result: "The second reading is 102.15 seconds. Take away the first 54.70 and you get a lap of 47.45 seconds. The clock should show 0:47.45 for that lap and 1:00.00 for a full minute.",
    },
    friends: {
      title: "Fixing the last dart score",
      format: "tasks",
      items: ["Check when the game ends", "Undo the score we typed wrong"],
      prompts: [
        "A player needs 32 points to win. We enter 12 for the first dart and 20 for the next. Show what’s left after each dart. At zero the game stops taking scores.",
        "The last dart was really worth 18. Describe what Undo should bring back so we can fix the score. Then work out how many points the player still needs.",
      ],
      result: "The 12 leaves 20 to go, then the 20 ends the game. Undo keeps the 12 and lets us enter another score. With 18 in place of 20, the player still needs 2.",
    },
    faq: ["I added ShareList in VS Code. How do I get the lap time into JetBrains AI Assistant?", "Copy the two sample times from the list into JetBrains AI Assistant. Paste your checked answer back on the lap task. We haven’t verified that the AI Assistant panel can open private lists."],
  },
  "kiro-and-opencode": {
    lead: "mine",
    intro: "Five teams have to share two courts. Save a game schedule from Kiro on a list so you can use OpenCode to check that nobody sits out twice.",
    mine: {
      title: "Court time for five teams",
      format: "tasks",
      items: ["Plan the second round", "Give another team a break"],
      prompts: [
        "In round one Red played Blue, Green played Gold and Pink rested. Next, Red rests and Blue plays Green. Pair up the two teams left for the other court and show both rounds.",
        "Let Blue rest in round three. Use the first two rounds to give the other four teams new opponents. Check who’s had a break so far.",
      ],
      result: "Red played Blue and Green played Gold. Next, Blue plays Green and Gold plays Pink. Red can then play Gold while Green plays Pink, so Pink, Red and Blue each sit out once.",
    },
    friends: {
      title: "Is Court 2 free at noon?",
      format: "tasks",
      items: ["Explain when two games clash", "Check three requests for a court"],
      prompts: [
        "Explain when two groups would get in each other’s way. Different courts can run games at the same time. A group can start as soon as the last one finishes.",
        "Court 2 is booked from 11 am to noon. Check three half-hour games, one at a time. Can we start on Court 2 at noon, on Court 2 at 11:55 or on Court 3 at 11:55?",
      ],
      result: "Only the 11:55 start on Court 2 is a problem. The first group still has five minutes left. Starting at noon works, and the 11:55 game can go on Court 3.",
    },
    faq: ["I have the schedule in Kiro. Why can’t I find it in OpenCode?", "Open ShareList in your browser and look for the games. If you see them, run opencode mcp list to check the connection. To sign in again, run opencode mcp auth sharelist and choose the list with the games."],
  },
  "openclaw-and-opencode": {
    lead: "mine",
    intro: "Did a runner get counted twice? Save the finish times from OpenClaw on a list. Use OpenCode to spot the second scan and check which time counts.",
    mine: {
      title: "Two scans at the finish line",
      format: "tasks",
      items: ["Spot the extra finish time", "Count both parts of a relay"],
      prompts: [
        "The finish line scanner reads runner 42 at 9:07:10, runner 17 at 9:07:11 and runner 42 again at 9:07:12. List the times we should keep if only the first scan counts for each runner.",
        "In a relay, a team keeps the same number for each part of the race. Those scans were for part one. Team 42 finishes part two at 9:21. Which times should count now?",
      ],
      result: "Skip the second scan of 42 at 9:07:12. For the relay, count 9:07:10 and 9:21 for team 42 because they’re for different parts of the race. Keep 9:07:11 for team 17.",
    },
    friends: {
      title: "A close call at trivia night",
      format: "tasks",
      items: ["Agree on how to score Blue Moon", "Decide which answers earn a point"],
      prompts: [
        "The answer is “Blue Moon.” Write a rule that accepts extra spaces, capital letters and a period at the end. Players still need both words, spelled right and kept apart.",
        "Apply the rule to “BLUE MOON” with three spaces between the words, “BlueMoon” and “Blue Moons”. Say why checking only the start of each answer could give away a point.",
      ],
      result: "Give a point for “BLUE MOON” even with the extra spaces. “BlueMoon” runs the words together. “Blue Moons” starts right but adds an extra letter at the end.",
    },
    faq: ["Can the quiz host and I share the list if we use the same copy of OpenClaw?", "Set up separate OpenClaw accounts first so each of you signs in as yourself. If you score the quiz in OpenCode, use your own sign-in there too. Try a sample answer before quiz night."],
  },
  "codex-and-openclaw": {
    lead: "mine",
    intro: "Ask Codex to plan who sits out during the game. Put the breaks on a shared list, then use OpenClaw to check that everyone gets equal time on the field.",
    mine: {
      title: "Equal minutes for six players",
      format: "tasks",
      items: ["Choose who sits out each time", "Count each player’s minutes"],
      prompts: [
        "Six players share four spots on the field for 24 minutes. Split the game into three equal parts. Kim and Max sit out first. Plan breaks for Jo, Sam, Lee and Pat too.",
        "Use those breaks to count the minutes each player gets on the field. Check that all six get the same amount of time and four play at once.",
      ],
      result: "Kim and Max sit out first, then Jo and Sam, then Lee and Pat. Each break lasts eight minutes. Four play at a time and everyone gets 16 minutes on the field.",
    },
    friends: {
      title: "Why typing Hawks changes the score",
      format: "tasks",
      items: ["Keep team names from adding points", "Try a long press and a quick tap"],
      prompts: [
        "Pressing H on the scoreboard adds one home point. Explain how to stop it from adding a point when I type a team name or adding more points when I hold H down.",
        "Start with 4 home points. Type “Hawks” in the team name box, click the scoreboard, hold H down for three seconds, let go and tap H once. Give the score after each step.",
      ],
      result: "Typing “Hawks” leaves the score at 4. Once you click the board, pressing H adds one point and holding it there keeps the score at 5. The next tap makes it 6.",
    },
    faq: ["What if OpenClaw can work out the minutes but can’t save them?", "Check that the breaks you planned in Codex are on the list. Then paste the minutes from OpenClaw under the second task yourself. We haven’t tested sign-in or posting from OpenClaw yet."],
  },
  "hark-and-openclaw": {
    lead: "friends",
    intro: "Ask Hark how many games you can play at once. Paste the count into your list so a friend can use OpenClaw to see if coins could replace missing pawns.",
    mine: {
      title: "Which way around the pond?",
      format: "tasks",
      items: ["Point runners toward their loop", "Help runners find the finish"],
      prompts: [
        "Write two signs for runners reaching the pond. The short loop goes left and the long one goes right. Keep each sign to five words or fewer.",
        "Both groups pass the same spot on their way back. They need to go straight to the finish. Say which way the first signs should face and write a sign for the trip back.",
      ],
      result: "Runners heading out see “Short loop left” and “Long loop right”. Face those signs away from the returning runners so the only one they see says “Finish straight ahead.”",
    },
    friends: {
      title: "Enough pieces for game night?",
      format: "research",
      items: ["How many tables can play at once?", "Would coins let us set up a fifth game?"],
      prompts: [
        "Count how many tables we can set up with 5 game boards, 23 pawns and 8 dice. Each table needs one board, five pawns and two dice.",
        "A friend can bring four coins to use as pawns. Check what else we’d need for five tables, using the pieces we already counted.",
      ],
      result: "We can start four games now. Two coins would give us enough pawns for a fifth table, but we’re still short two dice.",
    },
    faq: ["How can a friend check the signs if Hark can’t open the list?", "Copy the public sign text from Hark onto the first task yourself. We couldn’t verify a way to connect Hark to ShareList. Your friend can read the signs there and use OpenClaw to check the way back."],
  },
  "github-copilot-and-zed": {
    lead: "friends",
    intro: "Two teams tied for second. Save the race times from GitHub Copilot in VS Code on your list so a friend can check the medals in Zed Agent.",
    mine: {
      title: "Jerseys numbered 02 and 2",
      format: "tasks",
      items: ["Put the jerseys in number order", "Find a place for a blank jersey"],
      prompts: [
        "Put jerseys 12, 02, 7 and 2 in order from lowest to highest. Keep each number as printed. When two count as the same number, keep them in the order they came in.",
        "Two more jerseys arrive. One says 0 and one has no number yet. Add them to the first group and sort again. Put jerseys with no number at the end.",
      ],
      result: "Start with 02, 2, 7, 12. The new order is 0, 02, 2, 7, 12, then the blank jersey. The player who wears zero goes first.",
    },
    friends: {
      title: "A tie in the relay",
      format: "tasks",
      items: ["Work out who came in second", "Check the medals on the results page"],
      prompts: [
        "Four teams finish in 61, 62, 62 and 65 seconds. Rank them from fastest to slowest. Teams with the same time share a place and each takes up a spot.",
        "The page gives gold, silver and bronze to the first three rows. Use the places you worked out to say which medal needs to change and why.",
      ],
      result: "The teams finish first, second, second and fourth. Both teams with 62 seconds earned silver, so change the bronze to silver. Nobody finished third.",
    },
    faq: ["Should my friend copy my VS Code settings to check the medals in Zed Agent?", "No. Your friend can add ShareList in Zed under AI and MCP Servers. Leave Authorization blank so Zed can ask them to sign in. If either connection fails, copy the times and places to the list by hand."],
  },
  "wabi-and-wabi": {
    lead: "friends",
    intro: "You and a friend can use Wabi to plan seats for quiz night on one list. Save the table sizes so your friend can see if one more team will fit.",
    mine: {
      title: "Practice gear for two teams",
      format: "shopping",
      items: ["Practice vests in two colors", "Flat markers for the field"],
      prompts: [
        "Find the cheapest way to buy practice vests for two teams of eight, plus a spare for each team. Each vest can be worn in either color. Six cost $14 and ten cost $25.",
        "We have $60 for vests and field markers together. After buying the vests, can we get 12 markers? Bags of eight cost $10 and bags of twelve cost $17.",
      ],
      result: "Three packs of six vests cost $42 and give each team a spare. Add the bag of 12 markers for $17. That’s $59 in all, with a dollar left.",
    },
    friends: {
      title: "One more team for quiz night",
      format: "research",
      items: ["Can we leave a whole table free?", "Can five more people squeeze in?"],
      prompts: [
        "Seat teams of 6, 5, 4 and 3 at tables for 8, 6, 4 and 4 people. Teams can share a table but can’t split up. Try to leave one table open.",
        "A team of five just showed up. Count the spare seats in that plan and check whether moving any teams around would make room.",
      ],
      result: "Seat the teams of 5 and 3 together at the big table. Give the teams of 6 and 4 their own tables. Only four seats are left, so moving teams won’t make room for five.",
    },
    faq: ["Can I use my own Wabi account twice to plan the seating?", "Yes, if you’re doing both checks yourself. If a friend is helping, have them join the list with their own account and connect Wabi under Profile and Connectors."],
  },
  "gemini-and-wabi": {
    lead: "friends",
    intro: "Ask Gemini CLI how much it’ll cost to number 14 ping-pong paddles. Save the price on a list so a friend can check the rest of the budget in Wabi.",
    mine: {
      title: "The blue bird clue",
      format: "tasks",
      items: ["Plan the walk from the gate", "Tell players which bird to find"],
      prompts: [
        "Put four stops in order for a scavenger hunt. Start at the gate and finish at the bandstand. Visit the wall painting just before the fountain.",
        "Both the wall painting and the fountain tiles show a blue bird. Rewrite “Find the blue bird” so players know which one to look for at stop two. Use eight words or fewer.",
      ],
      result: "Go from the gate to the wall painting, then the fountain and the bandstand. The clue for stop two can say “Find the blue bird painted on the wall.”",
    },
    friends: {
      title: "Tags for ping-pong paddles",
      format: "shopping",
      items: ["Number tags for 14 paddles", "Rings to clip the tags on"],
      prompts: [
        "All 14 paddles need different numbers. Choose between two $4 sets that both run from 1 to 8 and one $11 set numbered 1 to 16. Explain which works.",
        "Our $20 has to cover the tags and one ring per paddle, plus two spare rings. Check the total with bags of 10 rings for $5 each or a bag of 16 for $8.",
      ],
      result: "The $11 set gives every paddle its own number. Add 16 rings for $8 and we’ll spend $19. Two bags of 10 would bring us to $21.",
    },
    faq: ["Does my friend have to run a Gemini CLI command to see the clues in Wabi?", "No. Once your friend joins the list, they can use Custom MCP in Wabi and leave the optional API key blank to sign in. You only need the Gemini CLI command on your side."],
  },
  "gemini-and-goose": {
    lead: "mine",
    intro: "Put your squash club’s new rankings from Gemini CLI on one list. Use Goose to see who the player in last place can challenge next.",
    mine: {
      title: "Who can Ed play next?",
      format: "tasks",
      items: ["Move Di up after a win", "Find Ed’s next two choices"],
      prompts: [
        "Our squash club ranks players from first to last as Ada, Bo, Cy, Di and Ed. Di beats Bo and moves into second place. Move Bo and everyone between them down one place. Show the new order.",
        "Players can challenge either of the two people right above them. Use the new order to name Ed’s choices. Who used to be an option for Ed but isn’t now?",
      ],
      result: "The new order is Ada, Di, Bo, Cy, Ed. Ed can ask Cy or Bo to play. Di moved up to second, so Ed can’t challenge Di anymore.",
    },
    friends: {
      title: "Bats and balls on loan",
      format: "tasks",
      items: ["Count the bats and balls still out", "Catch a slip we counted twice"],
      prompts: [
        "We lent out 4 bats and 10 balls. One return slip lists 3 bats and 7 balls. The next lists 1 bat and 2 balls. Count what we’re still waiting for.",
        "A volunteer scans the slip for 1 bat and 2 balls again. We lent out 4 bats and 10 balls. Add the extra scan to the first count and explain why we should ignore it.",
      ],
      result: "We got all 4 bats back and 9 of the 10 balls. Counting the second slip twice would give us 5 bats and 11 balls. Count it once and keep looking for one ball.",
    },
    faq: ["What if Goose asks for sign-in details I don’t have?", "Copy the sample rankings from Gemini CLI into Goose, then enter Ed’s two choices on the list yourself. If you want to connect later, the Goose guide covers extra sign-in steps that some servers need."],
  },
  "github-copilot-and-openclaw": {
    lead: "mine",
    intro: "Two Saturday games got moved. Save the changes from GitHub Copilot in VS Code on a shared list, then use OpenClaw to write a note for the teams.",
    mine: {
      title: "Saturday’s new fields and times",
      format: "tasks",
      items: ["Spot the changes to Saturday’s games", "Write a note for the captains"],
      prompts: [
        "Saturday’s games were 31 at 9 am on Elm, 32 at 10 am on Elm and 33 at 11 am on Pine. Now 31 is at 9 on Pine, 32 at 10:30 on Elm and 33 hasn’t moved. Tell me what changed.",
        "Write a note under 35 words for the teams whose games changed. For each one, give the game number, field and start time. Make it clear what’s new.",
      ],
      result: "The captains need two updates. “On Saturday, game 31 moves to Pine at 9 am. Game 32 stays on Elm but starts later, at 10:30 am.”",
    },
    friends: {
      title: "What fans see at halftime",
      format: "tasks",
      items: ["Pick what belongs on the scoreboard", "Show the score while a call is under review"],
      prompts: [
        "We have team names, scores, how far along the game is, a note from the referee and a possible score change. Pick what fans should see if only confirmed scores go on the board.",
        "It’s halftime. The score is Foxes 8, Otters 7. The referee wrote “Check last play” and might give the Otters one more point. Show what the board should say right now.",
      ],
      result: "Show “Halftime · Foxes 8 · Otters 7” on the board. Leave out the referee’s note. The Otters stay at 7 until the referee awards another point.",
    },
    faq: ["Does my friend need my VS Code settings to check the score?", "No. Put the sample scores and the possible change on the list. Your friend can check them in OpenClaw with their own account or use the browser. Keep your personal settings in VS Code."],
  },
  "gemini-and-perplexity": {
    lead: "mine",
    intro: "Ask Gemini CLI how much time you’ll get on the ice at two rinks. Save the times on a list and use Perplexity to see if you can fit in a short game.",
    mine: {
      title: "Picking a rink for practice",
      format: "research",
      items: ["How long can we skate at each rink?", "Will we have time for a short game?"],
      prompts: [
        "North Rink rents us 75 minutes but takes 15 of them to clean the ice. South Rink gives us 65 minutes and cleans the ice before we start. Count the skating time at each.",
        "We need 8 minutes to warm up, 16 minutes for each of three drills and 7 minutes for a game at the end. Check each rink’s skating time against that plan.",
      ],
      result: "We need 63 minutes on the ice. North gives us 60, so we’d have to cut three minutes. South gives us 65 and leaves two minutes to spare.",
    },
    friends: {
      title: "Rain canceled our game",
      format: "research",
      items: ["When can we use our free pass?", "Can we wait until next Tuesday?"],
      prompts: [
        "Rain canceled Monday’s game. We get a free pass for seven days starting the next day. Name the first and last days we can use it.",
        "The park is closed this Wednesday. Closed days still count toward the seven days. Check whether we can use the pass next Monday or the Tuesday right after it.",
      ],
      result: "The pass runs from this Tuesday through next Monday. Wednesday still counts even though the park is closed. Go on Monday because the pass will be out of date by Tuesday.",
    },
    faq: ["What should I save from Perplexity so I can check ice time in Gemini CLI?", "Copy each rink’s offer and where you found it to the same list. Include the line about when the crew cleans the ice. That’s what tells you how many minutes to take off."],
  },
  "cline-and-devin": {
    lead: "friends",
    intro: "Two kids want the last spot at soccer camp. Put the signup steps from Cline on your list so a friend can check the message in Devin Desktop.",
    mine: {
      title: "Picking a seat at the game",
      format: "tasks",
      items: ["Try the arrow keys in the front row", "Check the end of the row"],
      prompts: [
        "The seat map shows row A above row B. Each row has seats 1 to 4 from left to right. Start on B2 and press Up, Right, Right. Name the seat after each key.",
        "From that last seat, press Right once more, then Down. At the end of a row, Right should leave you where you are. Show the two seats you’d see.",
      ],
      result: "You’d move from B2 to A2, then A3, then A4. Pressing Right again should keep you on A4. Down takes you to B4.",
    },
    friends: {
      title: "One spot left at soccer camp",
      format: "tasks",
      items: ["Set a rule for the last spot", "Tell the second player the camp is full"],
      prompts: [
        "Two players try to book the last spot at soccer camp. The first booking the desk confirms gets it. Explain what should happen to the other request.",
        "The desk confirms Kim first, but Jo’s screen still says one spot is open. Write the message Jo should see after clicking Book. Say how many spots are left.",
      ],
      result: "Only Kim gets a spot. Jo should see “Someone just took the last spot. Soccer camp is full.” The page should now show zero spots left.",
    },
    faq: ["Can my friend check the seats in Devin Desktop without opening my project in Cline?", "Yes. List the rows, your starting seat and the keys you pressed. Your friend can follow the same steps on paper or in Devin Desktop and tell you where they ended up."],
  },
  "perplexity-and-zed": {
    lead: "mine",
    intro: "Put the soccer league’s rules for ties on a list with the scores. Use Perplexity to read the rules and Zed Agent to check who takes first place.",
    mine: {
      title: "Three teams tied for first",
      format: "research",
      items: ["Who wins a tie between Pines and Oaks?", "What if Reeds tie for first too?"],
      prompts: [
        "Pines and Oaks finish tied on points. When two teams tie, the winner of their game takes first place. Pines beat Oaks. Say who finishes first and why.",
        "Reeds tie with Pines and Oaks. For a three-way tie, subtract the goals each team gave up from the goals it scored. Pines scored 9 and gave up 7, Oaks 10 and 5, Reeds 9 and 6. Rank them from highest to lowest.",
      ],
      result: "Pines beat Oaks, so Pines win the two-team tie. With three teams, Oaks lead by scoring 5 more goals than they gave up. Reeds come next with 3 more, then Pines with 2 more.",
    },
    friends: {
      title: "A quiet room for game night",
      format: "research",
      items: ["Which rooms are quiet enough for us?", "Which rooms should the search show?"],
      prompts: [
        "We need a quiet room for 12. Birch seats 12 and is quiet. Ash seats 16 and plays loud music. Oak seats 14 but says nothing about noise. Pick a room and flag any we should ask about.",
        "Add Elm, a quiet room for 10. List what we should see when we search for quiet rooms for 12. Then show what changes if we also include rooms with no noise details.",
      ],
      result: "Birch is the only sure pick. Oak can show up too if we’re willing to ask about noise first. Ash is too loud and Elm is two seats short.",
    },
    faq: ["Can my friend check who won in Zed Agent without reading my Perplexity chat?", "Yes. Save the two rules and all three teams’ scores on the list. Include where you found the rules so your friend can check why the winner changed when a third team tied."],
  },
  "chatgpt-and-hermes": {
    lead: "friends",
    intro: "Ask ChatGPT how many trivia questions will fit before prizes. Save the count on your list so a friend can use Hermes Agent to write the announcement.",
    mine: {
      title: "Sharing one volleyball net",
      format: "tasks",
      items: ["Give each group a turn to serve", "Find a group for two late players"],
      prompts: [
        "At 4 pm, Red serves at the net, Blue tosses the ball and Green practices footwork. Every ten minutes, switch from serving to tossing to footwork and back. Plan the first 30 minutes.",
        "Two players arrive at 4:10 and want to serve at 4:20. Pick a group for them from the plan. Tell them what to join now and which drill they missed.",
      ],
      result: "Red serves first, then Green at 4:10 and Blue at 4:20. The two late players can join Blue for footwork and then serve. They missed the ball toss.",
    },
    friends: {
      title: "A shorter trivia final",
      format: "tasks",
      items: ["Count how many questions will fit", "Give the host a quick announcement"],
      prompts: [
        "We have 12 minutes for the trivia final. Save two minutes to add up scores and two for prizes. How many full questions fit if each takes 90 seconds?",
        "We planned on eight questions. Tell the teams the new number and the most points they can earn at two per question. Keep it under 25 words.",
      ],
      result: "Five questions fit with 30 seconds left. The host can say “We’ve cut the final from eight questions to five. Each is worth two points, so you can earn ten.”",
    },
    faq: ["Can I keep my other coaching notes out of the list I share with Hermes Agent?", "Yes. Put just the practice plan from ChatGPT on a new list. If Hermes Agent offers a sign-in link, open it in your own browser and choose only that list. We haven’t tested the connection yet."],
  },
  "muse-and-wabi": {
    lead: "mine",
    intro: "Get a sidewalk chalk game from Muse and copy the rules onto your list. Open it in Wabi to work out how four people can play in pairs.",
    mine: {
      title: "Remember the chalk shapes",
      format: "tasks",
      items: ["Explain how to earn a point", "Give four people a turn"],
      prompts: [
        "We have six chalk shapes on the sidewalk. One person calls out three shapes in order and the other points to them. Write a simple rule for earning a point on the first try.",
        "Keep that rule for two teams of two. Make sure everyone gets to call out shapes once and point once. Suggest a way to break a tie.",
      ],
      result: "Get all three shapes in the right order to earn a point. Each pair swaps jobs after one turn. If the teams tie, have both try four shapes in a row.",
    },
    friends: {
      title: "Trading cards at the block party",
      format: "shopping",
      items: ["Clear sleeves for the cards", "Dividers between displays"],
      prompts: [
        "Each of eight spots needs a cover for six cards. Find the cheapest way to cover them all. A pack of 50 single sleeves costs $6. Ten sheets that hold four cards each cost $5.",
        "We also need one divider for each spot. Check which keeps the total under $15 with the card covers, two packs of four for $4 each or one pack of ten for $9.",
      ],
      result: "One $6 pack has enough sleeves for all 48 cards and two to spare. Two packs of four dividers bring us to $14. The ten-pack would put us right at $15.",
    },
    faq: ["I can see Custom MCP in Wabi. Do I need to find it in Muse too?", "No. We couldn’t verify a place to add ShareList in Muse. Ask Muse about the chalk game using only the public rules, then copy the answer to the list yourself. You can review it in Wabi."],
  },
  "gemini-and-zed": {
    lead: "friends",
    intro: "Ask Gemini CLI how much time is left after a timeout. Save the answer on a shared list so a friend can check in Zed Agent when the horn should sound.",
    mine: {
      title: "A team name with commas",
      format: "tasks",
      items: ["Keep the team name in one column", "Check what the spreadsheet shows"],
      prompts: [
        "The team “Ready, Set, Go” has 4 wins and 1 loss. Write a line for a spreadsheet with commas between the name, wins and losses. Put quotes around any name with commas in it.",
        "Count the columns if the spreadsheet keeps the words inside quotes together. What name and numbers should we see? Count again if it starts a new column at every comma.",
      ],
      result: "Put quotes around the full name so the sheet shows “Ready, Set, Go” in the first column, 4 in the next and 1 in the last. Splitting at every comma would give five columns.",
    },
    friends: {
      title: "When should the horn sound?",
      format: "tasks",
      items: ["Pause the clock for a timeout", "Check the horn at zero"],
      prompts: [
        "Start with 45 seconds left. Play for 12 seconds, stop the clock for a 20-second timeout, then play for 30 more seconds. Give the time left at each step.",
        "From the time you got, show what the clock reads after each of the next five seconds. It should stop at zero and sound the horn once. Say when we’ll hear it.",
      ],
      result: "The clock drops to 33 and stays there for the timeout. After 30 more seconds of play, it’s down to 3. The next readings are 2, 1, 0, 0, 0 with one horn at the first zero.",
    },
    faq: ["Why does Gemini CLI need a command if my friend left Authorization blank in Zed?", "That’s how each app starts sign-in. In Gemini CLI, run /mcp auth sharelist. In Zed, leave Authorization blank so the app can ask your friend to sign in. Check that you both see the same clock task."],
  },
  "hermes-and-instinct": {
    lead: "mine",
    intro: "Use Hermes Agent to plan the last bingo game. Ask Instinct for a short sign with the times and paste it onto the same list for the host.",
    mine: {
      title: "Last call for bingo",
      format: "tasks",
      items: ["Set the last game and signup times", "Write a short sign for the door"],
      prompts: [
        "We have to leave by 9 pm. The last bingo game takes 20 minutes and cleanup takes 10. Find the latest start time and stop signups five minutes before it.",
        "Use the two times you worked out to write a sign for the door. Say when signups close and when the last game starts. Keep it to 60 characters or fewer.",
      ],
      result: "Start the last game at 8:30 pm so there’s time to clean up. The sign can read “Signups close at 8:25 pm. Last game at 8:30 pm.”",
    },
    friends: {
      title: "One more beanbag toss",
      format: "research",
      items: ["Which team is ahead after round one?", "Can Gold tie or win with one more toss?"],
      prompts: [
        "A bag in the hole scores three points. A bag on the board scores one. Red got two in the hole and one on the board. Gold got one in and three on. Add up the scores.",
        "Gold gets one last throw. Use the scores from round one to show where the bag needs to land for a tie and where it needs to land for a win.",
      ],
      result: "Red leads 7 to 6. If Gold lands on the board, it’s 7 to 7. A bag in the hole gives Gold a 9 to 7 win.",
    },
    faq: ["Can I check a score in Instinct without sharing our whole game night list?", "Yes. Give Instinct just the sample scores from Hermes Agent and the points for each throw. We couldn’t verify a way to connect Instinct to a private list, so copy the answer back yourself."],
  },
} satisfies PairBatch;
