import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "chatgpt-and-copilot-studio": {
    intro: "Save a game shop question and a model reply from ChatGPT on a shared list. Use that pair to review how a Copilot Studio agent handles exceptions.",
    mine: {
      title: "Solo game recommendations",
      format: "tasks",
      items: ["Draft a shelf recommendation", "Handle a shorter lunch break"],
      prompts: [
        "Recommend one game for a solo player with 30 minutes. Kite Post takes 25 minutes solo. Pond Rush takes 15 and needs two players.",
        "Rewrite the reply for a 20-minute break. Keep the player count fixed and explain any near miss without making a sale.",
      ],
      result: "Kite Post fits the first break with five minutes to spare. The shorter break rules it out, and Pond Rush needs a second player.",
    },
    friends: {
      title: "Demo shelf returns",
      format: "tasks",
      items: ["Explain where to return a game", "Catch the missing die"],
      prompts: [
        "Write a one-line reply for a guest returning a complete demo box. Complete sets go on the blue cart and incomplete ones go to the counter.",
        "Review the reply for my friend’s case. There are five dice in a box that lists six. Give the guest a clear destination and something to tell staff.",
      ],
      result: "A complete box goes on the blue cart. For the second guest the reply changes to “Please take the box to the counter and tell us one die is missing.”",
    },
    faq: ["Can everyone who uses our Copilot Studio agent see the game shop list?", "Check who can run the tool and whose sign-in it uses before connecting. If that’s unclear, leave Copilot Studio disconnected and copy only the sample shop questions from ChatGPT."],
  },
  "claude-and-cursor": {
    intro: "Put a story choice from Claude on a ShareList task. In Cursor, use the choice to check whether a player can get stuck on the next screen.",
    mine: {
      title: "The lighthouse staircase",
      format: "tasks",
      items: ["Trace the unlit route", "Add a way back"],
      prompts: [
        "Trace a player who leaves the pier without the lamp. The stair door locks behind them, the steps require light and the only lamp is on the pier.",
        "Change one door rule to fix the dead end. Give the expected sequence for a player who forgot the lamp, keeping the dark steps impassable.",
      ],
      result: "The player is trapped at the foot of the stairs. Let the door open from inside so they can return to the pier, collect the lamp and climb.",
    },
    friends: {
      title: "River courier map",
      format: "research",
      items: ["Which dock can a courier reach?", "Can the courier get back to Mill?"],
      prompts: [
        "Find a legal route from Mill to Quay. A raft runs only from Mill to Reed, a ferry runs both ways between Reed and Quay, and no paths exist.",
        "My friend wants to retrace the route from Quay to Mill. Check each crossing in reverse and identify the first leg that needs a new service.",
      ],
      result: "The courier can raft to Reed and take the ferry to Quay. On the return, the ferry reaches Reed but there’s no raft back to Mill.",
    },
    faq: ["What should I give Claude if Cursor flags a route I thought was playable?", "Copy the starting location, inventory and allowed moves to the task. Ask Claude to trace those moves in order. If it assumes a return crossing, compare that step with the map in Cursor."],
  },
  "devin-and-perplexity": {
    intro: "Compare card printing quotes in Perplexity. Save the size limits on a shared list so you can check a deck layout in Devin Desktop.",
    mine: {
      title: "Postcard deck proof",
      format: "research",
      items: ["Which printer takes our card size?", "How many blank slots remain?"],
      prompts: [
        "Check a 65 by 90 mm card against two quotes without rotating it. Fern accepts up to 64 by 95 mm and Ink accepts up to 70 by 90 mm.",
        "Calculate the last sheet layout for 38 cards at the eligible printer. Fern fits ten per sheet and Ink fits nine. Fill sheets in order.",
      ],
      result: "Fern’s width limit rules it out. Ink needs five sheets, with two cards and seven empty slots on the final sheet.",
    },
    friends: {
      title: "Arcade pass listings",
      format: "research",
      items: ["Which games are included in the pass?", "What should a pass holder see?"],
      prompts: [
        "Reconcile the lobby sign “All games included” with the pass terms “Racing and rhythm only.” Treat the terms as binding and check a crane game too.",
        "Choose a label for each game on my friend’s directory using that finding. It lists Drum Walk under rhythm, Loop under racing and Plush under crane.",
      ],
      result: "Drum Walk and Loop get an “Included” label. Plush gets “Outside pass” and the lobby sign needs a narrower promise.",
    },
    faq: ["Can a friend in Perplexity open a localhost deck preview from Devin Desktop?", "A localhost address points to the computer opening it. Write the card dimensions and sheet count on the list so your friend can compare them with the quote in Perplexity."],
  },
  "chatgpt-and-codex": {
    intro: "Agree on a tie rule in ChatGPT and put it on a shared list. Ask Codex for a scoreboard example that exposes the difference between two ranking systems.",
    mine: {
      title: "Pinball prize board",
      format: "tasks",
      items: ["Write the ranking rule", "Check the prize cutoff"],
      prompts: [
        "Describe a scoreboard where tied players share a rank and each uses a place. Contrast it with a board that never skips rank numbers.",
        "Apply both rules to scores of 910, 880, 880 and 850. Prizes go to ranks one through three. Flag any difference for the last player.",
      ],
      result: "The first board shows 1, 2, 2, 4 and gives three prizes. The second shows 1, 2, 2, 3 and also awards a prize to the player with 850 points.",
    },
    friends: {
      title: "Sorting a hand of cards",
      format: "tasks",
      items: ["Track the selected card", "Write a regression case"],
      prompts: [
        "Start with Pine, Ash and Oak. A player selects Ash in the second slot and sorts the hand alphabetically. Predict what a selection tied to the slot shows.",
        "Turn my friend’s example into a test for a fix that tracks the selected card by ID. Include the card and its position after sorting.",
      ],
      result: "Tracking the slot would highlight Oak by mistake. After the fix, the test should expect Ash to stay selected in the first slot.",
    },
    faq: ["How can a friend check the Codex scoreboard example in ChatGPT without seeing the answer first?", "Share the two tie rules, the scores and the prize cutoff. Have your friend work out the ranks in ChatGPT before you add the expected Codex output for comparison."],
  },
  "chatgpt-and-muse": {
    intro: "Ask Muse for a clue using a fictional puzzle, then type the clue into ShareList. A second reader can use ChatGPT to check for accidental giveaways.",
    mine: {
      title: "Seaside puzzle postcard",
      format: "tasks",
      items: ["Hide a word in four lines", "Write a gentle hint"],
      prompts: [
        "Write four short lines about the shore. Make their first letters spell WAVE and keep the answer out of the lines themselves.",
        "Check the initials in the verse, then give a hint that points to where to read without naming a letter or the hidden word.",
      ],
      result: "“Wind rises / Anchors sway / Vessels bob / Evening falls” spells WAVE down the left edge. A first hint could be “Watch where each line begins.”",
    },
    friends: {
      title: "Pieces for the café tournament",
      format: "shopping",
      items: ["Two sets of team markers", "Divided travel case"],
      prompts: [
        "Choose team markers my friend can tell apart by touch. The shop has smooth disks in two colors or a set of wooden stars and circles.",
        "Pick a case that keeps the two chosen shapes separate. Each team has 14 pieces. The small case holds 12 per side and the large holds 16 per side.",
      ],
      result: "The wooden stars and circles give the teams distinct shapes. The large case fits both sets with room for two more pieces on each side.",
    },
    faq: ["How do I keep the postcard answer out of a friend’s Muse prompt?", "Ask ChatGPT for the verse, then send your friend only the four lines to try in Muse. Enter their guess by hand in ShareList. We couldn’t verify a private ShareList connection for Muse."],
  },
  "hermes-and-muse": {
    intro: "Enter a public puzzle swap idea from Muse on your list by hand. Use the same item to check the club’s exchange rules with Hermes Agent.",
    mine: {
      title: "Puzzle swap intake",
      format: "tasks",
      items: ["Draft the intake labels", "Sort two donated boxes"],
      prompts: [
        "Write shelf labels for a puzzle swap. Send damaged sets to crafts first. Of the rest, verified complete sets earn credit and unchecked sets are for borrowing.",
        "Apply the labels to a sealed gift with an unknown piece count and a counted set with a torn corner piece. Say whether either earns credit.",
      ],
      result: "The sealed gift goes to “Borrow only” until counted. The torn piece sends the other box to “Crafts.” Neither qualifies for the “Swap credit” shelf.",
    },
    friends: {
      title: "Tabletop weather dial",
      format: "tasks",
      items: ["Sketch the weather cycle", "Resolve the captain’s shortcut"],
      prompts: [
        "Give a four-position dial a fixed clockwise cycle from calm to mist to rain to wind and back. Write a short rule for a normal one-step turn.",
        "Work out my friend’s captain move. It advances two steps clockwise from wind and triggers only the weather where the pointer stops.",
      ],
      result: "A normal turn advances to the next weather. The captain passes calm and lands on mist, so only the mist effect applies.",
    },
    faq: ["Can I use the Hermes Agent authorization link to bring Muse into the puzzle swap?", "Open the Hermes Agent link in your own browser for that connection alone. For Muse, use the sample box descriptions and enter the shelf choices yourself."],
  },
  "muse-and-opencode": {
    intro: "Copy a player’s sample command from Muse into a ShareList task yourself. Give OpenCode the phrase to check which action a text adventure should take.",
    mine: {
      title: "The bell tower parser",
      format: "tasks",
      items: ["Collect ways to ring the bell", "Protect the rope command"],
      prompts: [
        "Suggest two commands a player might type to sound a tower bell. Use the bell as the object in one phrase and the only rope in the other.",
        "Assign both phrases to a bell action, then handle a room with a bell rope and a lift rope. Specify what a bare “pull rope” should do there.",
      ],
      result: "“Ring bell” and “pull rope” can both sound the bell in the tower. With two ropes, ask “Bell or lift?” and wait for the player’s choice.",
    },
    friends: {
      title: "Tea room password",
      format: "research",
      items: ["Which spellings should unlock the room?", "Could a longer answer slip through?"],
      prompts: [
        "Compare “teapot”, “Tea Pot” and “tea-pot” with the password TEAPOT. Ignore letter case and ordinary spaces but keep punctuation.",
        "Review my friend’s idea of accepting any input that contains the cleaned password. Use “teapots” to decide whether that matches the rule.",
      ],
      result: "Both “teapot” and “Tea Pot” work, while “tea-pot” fails. A contains check would also admit “teapots”, so compare the entire cleaned answer.",
    },
    faq: ["What do I copy from Muse when OpenCode needs a parser example?", "Type the exact phrase into ShareList yourself, preserving spaces and punctuation. Put the expected action beside it so the OpenCode reviewer can see which differences matter."],
  },
  "devin-and-muse": {
    intro: "Bring a fictional player complaint to Muse, then add the useful wording to a list yourself. Use it in Devin Desktop to plan a clear recovery screen.",
    mine: {
      title: "A fresh expedition",
      format: "tasks",
      items: ["Explain what starting over costs", "Check both dialog buttons"],
      prompts: [
        "Rewrite “Proceed?” for a player starting a new expedition. It erases the current map but keeps earned badges. Suggest two clear button labels.",
        "Use those labels to describe the expected map and badge state after each choice. Start with map C and four badges. A new expedition has a blank map.",
      ],
      result: "Ask “Start over? You’ll lose this map but keep your badges.” Both choices keep all four badges. “Erase map” opens a blank map and “Keep playing” leaves map C in place.",
    },
    friends: {
      title: "Dance cabinet results",
      format: "tasks",
      items: ["Find the misleading streak label", "Check a last-beat miss"],
      prompts: [
        "My friend’s results screen says “Streak 0” after three hits and a miss. Explain the confusion and name two values a player might want to see.",
        "Give expected values for those two labels after hit, hit, miss, hit, hit, hit, miss. A miss ends a run and each hit adds one.",
      ],
      result: "“Current streak” ends at zero. “Best streak” shows three, so the last miss no longer hides the player’s longest run.",
    },
    faq: ["Should I send Muse a screenshot of the whole Devin Desktop session to review a dialog?", "The dialog text and a fictional save state are enough. Ask Muse about the wording and write your chosen labels on the task by hand. Keep local project details in Devin Desktop."],
  },
  "github-copilot-and-goose": {
    intro: "Share a short game replay on a task. Use GitHub Copilot in VS Code to outline an undo test and Goose to check what happens when play takes a new turn.",
    mine: {
      title: "Garden tiles undo stack",
      format: "tasks",
      items: ["Define one undo step", "Check redo after a new move"],
      prompts: [
        "Model a turn that places a rose at B2 and spends one seed. Start with an empty board and three seeds. Show the board and seed count before and after undo.",
        "After undoing the rose, place a lily at A1 for one seed. New moves clear redo history. Predict the board and seed count if the player taps redo.",
      ],
      result: "Undo removes the rose and restores all three seeds. The lily then leaves two seeds. Redo is unavailable, so B2 stays empty.",
    },
    friends: {
      title: "Puzzle archive import",
      format: "tasks",
      items: ["Check for duplicate puzzle IDs", "Keep the original entry"],
      prompts: [
        "Review an import with entries 07 Harbor, 08 Tower and 07 Attic. Identify the conflicting rows if a puzzle ID must be unique even when titles differ.",
        "Write the expected archive and warning for my friend’s first-entry-wins policy. Include the skipped title and the shared ID in the warning.",
      ],
      result: "Keep 07 Harbor and 08 Tower. The warning reads “Skipped Attic because puzzle 07 already belongs to Harbor.”",
    },
    faq: ["I added Goose for the garden puzzle. How do I open the same task in GitHub Copilot?", "In VS Code, add ShareList as an HTTP server from the Command Palette. Sign in with the same account you used in Goose. If either app can’t sign in, enter the replay on the task yourself."],
  },
  "chatgpt-and-opencode": {
    intro: "Put a card effect drafted in ChatGPT on a shared list. Walk through a tricky play in OpenCode to find out whether the wording needs another condition.",
    mine: {
      title: "The glass orchard deck",
      format: "research",
      items: ["When does the orchard grant fruit?", "Can a full basket start a chain?"],
      prompts: [
        "Clarify the rule “Gain one fruit when a seed sprouts.” A basket holds three fruit and excess gains vanish. Distinguish an attempted gain from an actual one.",
        "Trace two sprouts with two fruit already in the basket. The glass bird sings once per fruit actually added. Count its songs and explain the second sprout.",
      ],
      result: "The first sprout fills the basket and the bird sings once. The second sprout attempts a gain but adds nothing, so there’s no second song.",
    },
    friends: {
      title: "Rotating the first player",
      format: "tasks",
      items: ["Map the starting seats", "Skip a vacant seat"],
      prompts: [
        "List the first player for four rounds at a table seated Fox, Hare, Owl clockwise. Fox starts the first round and the marker advances one seat per round.",
        "Amend the order for my friend’s house rule. Hare sits out round two only. Skip absent players and advance from whoever actually started the last round.",
      ],
      result: "Normally the starts go Fox, Hare, Owl, Fox. With Hare away in round two, the order becomes Fox, Owl, Fox, Hare.",
    },
    faq: ["OpenCode lists the server, so why can’t I see the orchard rule I wrote in ChatGPT?", "Check that the rule made it onto the ShareList item in your browser. Then review OpenCode’s authorization for that list. Text left in a ChatGPT conversation stays there."],
  },
  "wabi-and-zed": {
    intro: "Connect Wabi to your playtest list and record the labels that crowd a small screen. Give Zed Agent the exact text and space limit for a focused fix.",
    mine: {
      title: "Pocket maze controls",
      format: "tasks",
      items: ["Fit the tunnel button", "Keep return distinct from restart"],
      prompts: [
        "Shorten “Enter the tunnel” for a game button with room for eight characters including spaces. The tunnel is the only visible entrance.",
        "Choose two more labels within that limit. One must leave the tunnel and the other must restart the entire maze. Review all three for confusion.",
      ],
      result: "“Enter” opens the tunnel, “Exit” goes back outside and “Restart” begins the maze again. All three labels fit without truncation.",
    },
    friends: {
      title: "Hobby shop shelf finder",
      format: "research",
      items: ["Why is shelf 10 before shelf 2?", "Which order matches the aisle?"],
      prompts: [
        "Explain why sorting shelf codes as plain text could produce A1, A10, A2, B1. The shop groups by letter and walks each group in ascending shelf number.",
        "Give my friend a test order for B1, A10, A2, B12 and B3 using the aisle rule. Specify which part of each code needs a numeric comparison.",
      ],
      result: "A text comparison puts the 1 in A10 ahead of the 2 in A2. Sorting by letter, then by the full numeric suffix, gives A2, A10, B1, B3, B12.",
    },
    faq: ["Do Wabi and Zed Agent need the same key for our shelf finder list?", "For browser sign-in, leave Wabi’s optional API key blank. In Zed Agent, leave Authorization empty so it can request OAuth. Check list access in each app separately."],
  },
  "openclaw-and-openclaw": {
    intro: "Use one list to carry a display plan between two OpenClaw sessions. With a friend, keep separate sign-ins so each person can check a different round.",
    mine: {
      title: "Miniatures display cabinet",
      format: "tasks",
      items: ["Place the tall models", "Leave room for the scenery"],
      prompts: [
        "Plan two shelves with four spaces each. Only the top fits tall models. Place three tall towers and four short houses, keeping all the houses on one shelf.",
        "Revisit the plan for a tall arch that needs the spare space. Keep all towers together and specify the final contents of both shelves.",
      ],
      result: "The houses fill the bottom shelf. Three towers leave a top space for the arch, so all eight models fit without moving the houses.",
    },
    friends: {
      title: "Three rivals, one table",
      format: "tasks",
      items: ["Schedule the first two matches", "Complete the round robin"],
      prompts: [
        "Start a three-team round robin with Moths against Bees. Owls must play second against Bees. List each match and the team resting.",
        "Find the match my friend still needs to host so each pair plays exactly once. Check that every team rests for one match across the schedule.",
      ],
      result: "Owls rest during Moths versus Bees. Moths rest during Bees versus Owls. The last match is Owls versus Moths, with Bees resting.",
    },
    faq: ["Can two club hosts use one OpenClaw installation for the match list?", "Set up separate accounts first, since a shared installation can reuse a sign-in. For two sessions of your own, check that both show your account and the same list before relying on them."],
  },
  "cursor-and-gemini": {
    intro: "Write the old and new save rules on a shared list in Cursor. Use the same example in Gemini CLI to check whether a returning player keeps their progress.",
    mine: {
      title: "Restoring a saved island",
      format: "tasks",
      items: ["Convert an old checkpoint", "Protect a newer save"],
      prompts: [
        "Convert an old save with stage 4 into a new one with a zero-based stage index. The old numbering starts at 1. Keep the island name Moss.",
        "Design a check for loading the converted save a second time. Only records with the old stage field should need conversion. Give the expected index.",
      ],
      result: "Moss moves from stage 4 to index 3. A second load must preserve index 3 or the player will lose a stage each time they open the game.",
    },
    friends: {
      title: "Patchwork puzzle editor",
      format: "tasks",
      items: ["Catch a short grid row", "Reject an unknown symbol"],
      prompts: [
        "Inspect three grid rows “XX..”, “.X.” and “..XX”. Every row must contain exactly four cells. Report the first problem using row numbers starting at one.",
        "My friend replaces the middle row with “.X?.”. Only X and a dot are legal. Give the next error with its row and column, both starting at one.",
      ],
      result: "Row 2 starts one cell short. The revised row has the right length, but the question mark in row 2, column 3 is invalid.",
    },
    faq: ["Can I follow the Gemini CLI instructions from my usual Gemini chat to check a Cursor task?", "The setup here applies to Gemini CLI. If you use the chat app, copy the fictional save values into your question and enter the result on the Cursor task yourself."],
  },
  "grok-bot-and-opencode": {
    intro: "Keep the arcade’s token offer on a shared list. Draft a customer question in Grok Bot and use it to check the checkout rule in OpenCode.",
    mine: {
      title: "Bonus tokens at the counter",
      format: "research",
      items: ["Does the bonus repeat?", "Can splitting a purchase help?"],
      prompts: [
        "Interpret “Buy at least ten tokens and get two extra, once per purchase.” Phrase a customer question about buying twenty tokens and answer it.",
        "Compare that purchase with two separate purchases of ten tokens each. There’s no daily limit or transaction fee. Show the difference in tokens received.",
      ],
      result: "“Do I get four extras if I buy twenty?” One purchase gives 22 tokens. Two purchases of ten give 24, so splitting earns two more.",
    },
    friends: {
      title: "Secret roles on one phone",
      format: "tasks",
      items: ["Plan the handoff screen", "Check the back button"],
      prompts: [
        "Design the handoff screen for a hidden-role game on one phone. After a player reads their role, the next player sees only their own name and a button.",
        "A friend finds that Back reveals the last role after handoff. Specify the expected screen after Back and the only action that may reveal a new role.",
      ],
      result: "The handoff shows the next name and “Show my role.” Back should leave that screen in place. Only tapping the button reveals the next role.",
    },
    faq: ["Where should I look if Grok Bot offers no sign-in but OpenCode can read the token question?", "Check Connect apps in Grok Bot on desktop and review the custom Remote HTTPS connector. If sign-in is unavailable, add the offer wording yourself so OpenCode can use it."],
  },
  "claude-and-hermes": {
    intro: "Save a campaign recap from Claude on a shared list. Use Hermes Agent to look for a contradiction before you read the next scene aloud.",
    mine: {
      title: "The vanished ferry bell",
      format: "tasks",
      items: ["Separate rumors from facts", "Repair the opening scene"],
      prompts: [
        "Summarize the session in two lines. The crew saw the ferryman leave with the only bell. A tavern guest claimed the bell was back, but nobody checked.",
        "Revise “The old bell hangs over the empty dock” to preserve the uncertainty in the recap. Give players a reason to investigate without resolving the rumor.",
      ],
      result: "The crew witnessed the departure and only heard about the return. A new opening could read “A metallic note drifts through the fog. Who’s out on the dock?”",
    },
    friends: {
      title: "Paint night supply run",
      format: "shopping",
      items: ["Brush packs for beginners", "Mixing trays for the table"],
      prompts: [
        "Find the cheapest way to give six painters a fine and a broad brush each. Packs of three matched pairs cost $8 and single pairs cost $3.",
        "Use what’s left of our $24 budget for six mixing trays. My friend found four for $5 or individual trays for $1.40. Find the cheapest combination.",
      ],
      result: "Two brush packs cost $16. A four-pack of trays and two singles cost $7.80, bringing the total to $23.80 with 20 cents left.",
    },
    faq: ["Can I give Hermes Agent the recap without sharing my private Claude notes about the ending?", "Make a list with just the player recap. If Hermes Agent offers browser authorization, choose that list alone. Keep the planned ending out of the recap and its comments."],
  },
  "github-copilot-and-perplexity": {
    intro: "Save a game’s timing notes from Perplexity on a shared list. Use GitHub Copilot in VS Code to check which games a session planner should recommend.",
    mine: {
      title: "Games before the last train",
      format: "research",
      items: ["Which play time includes instruction?", "What fits a 45-minute slot?"],
      prompts: [
        "Calculate total time for beginners from two box notes. Roost takes 35 minutes including instruction. Ferry takes 30 minutes plus 12 to explain the rules.",
        "Allow five more minutes per game to pack up. Apply a filter that includes sessions ending exactly at 45 minutes and give the result for each title.",
      ],
      result: "Roost takes 35 minutes before cleanup and fits at 40. Ferry takes 42 before cleanup and misses the cutoff by two minutes.",
    },
    friends: {
      title: "Expansion compatibility chart",
      format: "research",
      items: ["Can the festival pack stand alone?", "Which boxes belong in the starter view?"],
      prompts: [
        "Compare a festival pack marked “Requires Meadow” with a travel box marked “Complete game”. Explain which is usable without any other purchase.",
        "Review a filter showing any box with cards. Meadow is a complete game and all three boxes contain cards. Give a better test and expected titles.",
      ],
      result: "Card contents let the festival pack through by mistake. A filter for games playable on their own shows Meadow and the travel box.",
    },
    faq: ["What part of a Perplexity result helps someone writing the duration filter in GitHub Copilot?", "Keep the box wording about instruction beside the reported play time and its source. The reviewer in VS Code can then tell which title needs extra minutes before applying the cutoff."],
  },
  "codex-and-cursor": {
    intro: "Hand a small turn sequence from Codex to Cursor through a shared task. Two editors can compare expected moves even when their projects differ.",
    mine: {
      title: "A dash with a cooldown",
      format: "tasks",
      items: ["Mark the unavailable turns", "Check a rejected dash"],
      prompts: [
        "A fox dashes on turn 6. It must wait two full turns before dashing again. List the blocked turns and the earliest legal turn.",
        "Trace an attempted dash on the first blocked turn. Rejected actions neither spend a turn nor reset the wait. Show when dash becomes available after two walks.",
      ],
      result: "Turns 7 and 8 are blocked. A rejected dash on turn 7 changes nothing. Walking on turns 7 and 8 makes dash legal again on turn 9.",
    },
    friends: {
      title: "One copy left to lend",
      format: "tasks",
      items: ["Order two checkout requests", "Check a repeated return"],
      prompts: [
        "Write a test for the club’s only copy of Dunes. Red checks it out just before Blue tries. Reject requests for unavailable copies without queuing them.",
        "Add two identical return messages for Red’s loan. A loan can close only once. Give the expected stock and Blue’s status before a new request.",
      ],
      result: "Red gets the copy and Blue’s request fails. The repeated return leaves exactly one copy available. Blue still has no loan.",
    },
    faq: ["How can we check that Cursor and Codex are reviewing the same version of a turn rule?", "Put the rule revision and numbered moves on the task before either review. If your friend has a different checkout in Cursor, compare the expected turns first and flag the version difference."],
  },
  "copilot-studio-and-hermes": {
    intro: "Share the rules for a game night on one list. Draft a welcome reply for a Copilot Studio agent and check an awkward arrival time with Hermes Agent.",
    mine: {
      title: "Late arrivals at puzzle night",
      format: "tasks",
      items: ["Write the welcome desk reply", "Check the exact cutoff"],
      prompts: [
        "Draft a short reply to someone arriving at 6:20. Team entry closes at 6:30 sharp, spectators can stay all evening and the next team round opens at 7:00.",
        "Adapt that reply for an arrival at exactly 6:30. The desk admits teams only before the closing time. Give both remaining options.",
      ],
      result: "At 6:20 there’s still time to join a team. At 6:30 the guest can watch the current round or return to the desk at 7:00 for team entry.",
    },
    friends: {
      title: "Board game teaching queue",
      format: "research",
      items: ["Who gets the next demo table?", "What changes when the host returns?"],
      prompts: [
        "Seat the first ready group from the queue of Pine, Lake and Sky at one open table. Pine needs a host who is away, while Lake and Sky can play unaided.",
        "My friend returns to host as a second table opens. A skipped group keeps its original place. Decide who sits at the second table and who still waits.",
      ],
      result: "Lake takes the first table. With a host back, Pine is ready and still ahead of Sky. Pine gets the second table and Sky waits.",
    },
    faq: ["Can I share a welcome reply while our Copilot Studio sign-in is still uncertain?", "Yes. Put the desk rule and sample reply on ShareList yourself. Have the Hermes Agent user check the cutoff in their own session and enter the result by hand if needed."],
  },
} satisfies PairBatch;
