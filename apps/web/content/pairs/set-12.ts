import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "chatgpt-and-copilot-studio": {
    lead: "friends",
    intro: "You and a friend need a sign for game returns. Put a draft from ChatGPT on your list. Your friend can use Copilot Studio to add a line about lost dice.",
    mine: {
      title: "A game for my lunch break",
      format: "tasks",
      items: ["Pick a game I can play alone", "Check if I can finish in 20 minutes"],
      prompts: [
        "Which game can I play alone in 30 minutes? Kite Post takes 25 minutes for one person, but Pond Rush takes 15 and needs two. Explain why one won’t work.",
        "My lunch break is down to 20 minutes and I’m still playing alone. Can I finish either game? Tell me why.",
      ],
      result: "Kite Post leaves five minutes to spare on a half-hour break. With only 20 minutes, you’d run out of time. You’d need someone else to play Pond Rush.",
    },
    friends: {
      title: "Returning a borrowed game",
      format: "tasks",
      items: ["Write a sign for the return cart", "Add a line about missing pieces"],
      prompts: [
        "Write a short sign for players returning a game. If all the pieces are there, put the box on the blue cart. If anything is missing, bring it to the counter.",
        "Someone counted five dice in a box that should have six. Add one line to the sign telling that player where to go and what to tell the staff.",
      ],
      result: "Leave boxes with all the pieces on the blue cart. Bring boxes with missing pieces to the counter. If you found only five of the six dice, tell us you’re one short.",
    },
    faq: ["Who can see our game return list if I connect Copilot Studio?", "Check who can use the agent and whose account it uses to open ShareList. If you’re unsure, leave it disconnected. Try the sample about lost dice and paste the reply into the list yourself."],
  },
  "claude-and-cursor": {
    lead: "friends",
    intro: "The bus to your picnic only goes one way. Plan the trip in Claude and save it on a shared list so your friend can check the ride home in Cursor.",
    mine: {
      title: "Stuck in the lighthouse",
      format: "tasks",
      items: ["Find out where the player gets stuck", "Give the player a way back to the pier"],
      prompts: [
        "A player enters my lighthouse without the only lamp, which is on the pier. The door locks behind them and they need light to climb the stairs. Why are they stuck?",
        "Change how the door works so a player who forgot the lamp can still get upstairs. They still need light to climb. Walk me through what they’d do.",
      ],
      result: "The player can’t climb the stairs or get back to the pier. Let them open the door from inside, pick up the lamp on the pier and come back to climb the stairs.",
    },
    friends: {
      title: "Getting to the beach picnic",
      format: "research",
      items: ["How do we get to the picnic?", "Can we get back to the library the same way?"],
      prompts: [
        "A bus runs one way from the library to the dock. A ferry goes both ways between the dock and the beach. Plan our trip from the library to the beach picnic and flag the one-way ride.",
        "We need to get back to the library after the picnic. Can we take the same bus and ferry home? Where should we ask someone to pick us up?",
      ],
      result: "Take the bus to the dock and the ferry to the beach. You can catch the ferry back, but the bus only goes one way. Arrange a ride from the dock to the library.",
    },
    faq: ["What should I put on the list so Cursor can check the lighthouse problem?", "Write down where the player starts, what they left behind and when the door locks. Include the steps Claude suggested so you can see if the player could really get back to the pier."],
  },
  "devin-and-perplexity": {
    lead: "mine",
    intro: "In Devin Desktop, check which shop can print your cards. Put its name on your shared list, then ask Perplexity how many sheets you need.",
    mine: {
      title: "Printing a deck of 38 cards",
      format: "research",
      items: ["Which shop can print cards this size?", "How many sheets should I order?"],
      prompts: [
        "My cards are 65 mm wide and 90 mm tall. Fern prints up to 64 by 95 mm and Ink up to 70 by 90 mm, width first. Which shop can print them without turning them?",
        "Fern fits ten cards on a sheet and Ink fits nine. How many sheets does the shop we picked need for 38 cards? How many spots will be empty on the last sheet?",
      ],
      result: "Your cards are 1 mm too wide for Fern. Ink can fit nine cards per sheet. Four sheets give you 36 cards, so you’ll need a fifth sheet with two cards and seven empty spots.",
    },
    friends: {
      title: "The arcade pass sign",
      format: "tasks",
      items: ["Spot the problem with the sign", "Write a new sign by the games"],
      prompts: [
        "The sign at the arcade says “All games included.” The pass only covers racing and dance games. What might someone at the claw machine get wrong?",
        "Rewrite the sign so a friend with a pass knows which games cost extra. We have a racing game, a dance game and a claw machine. Use the pass rules from the first answer.",
      ],
      result: "The sign makes the claw machine sound free with a pass. Try “Your pass covers racing and dancing. The claw machine costs extra.”",
    },
    faq: ["Why can’t my friend open the card preview from Devin Desktop?", "If the address says “localhost,” it only works on the computer running the preview. Put the card size and the number of cards per sheet on your list. Your friend can check the math in Perplexity."],
  },
  "chatgpt-and-codex": {
    lead: "mine",
    intro: "Who wins a prize if two pinball players tie? Save the rule from ChatGPT on a shared list, then ask Codex to try it with four scores.",
    mine: {
      title: "Prizes at the pinball contest",
      format: "tasks",
      items: ["Explain what happens when two players tie", "Check who takes home a prize"],
      prompts: [
        "Only the top three players get prizes. If two people tie for second, they each get a prize. Write a short rule that tells the next player what place they’re in and why.",
        "Use that rule for four players who scored 910, 880, 880 and 850. What place did each player finish in? Who gets a prize?",
      ],
      result: "Both players with 880 share second place. They take two of the three prizes, and the winner with 910 gets the other one. The player with 850 finishes fourth.",
    },
    friends: {
      title: "Keeping a card selected",
      format: "tasks",
      items: ["Find out why the wrong card lights up", "Check where the chosen card should go"],
      prompts: [
        "My cards read Pine, Ash, Oak and I tap Ash. After I sort them from A to Z, the game still lights up the second spot. What did I pick and what lights up now?",
        "My friend wants the card they picked to stay lit even after it moves. Show how Pine, Ash and Oak should look after sorting. Which card should light up and where?",
      ],
      result: "Oak lights up by mistake. The cards now read Ash, Oak, Pine. You picked Ash, so it should still light up, this time in the first spot.",
    },
    faq: ["Can my friend try the pinball scores in Codex without seeing my ChatGPT answer?", "Put just the scores and prize rule on the list. Keep your answer in ChatGPT until your friend has worked out the prizes. Then add it to the list and see if you agree."],
  },
  "chatgpt-and-muse": {
    lead: "mine",
    intro: "Hide a word in a poem with ChatGPT and save it on your list. Copy the poem into Muse for a hint, then paste the hint into ShareList.",
    mine: {
      title: "A postcard with a hidden word",
      format: "tasks",
      items: ["Hide WAVE in a beach poem", "Give the reader a hint"],
      prompts: [
        "Write four short lines about the beach for a postcard. The first letters should spell WAVE from top to bottom. Don’t use the word itself in the poem.",
        "Check that the first letters of the lines spell WAVE. Give readers a hint about where to look without giving away any letters.",
      ],
      result: "“Wind rises / Anchors sway / Vessels bob / Evening falls” spells WAVE. For a hint, try “Look at the start of each line.”",
    },
    friends: {
      title: "Game pieces for two teams",
      format: "shopping",
      items: ["Pieces we can tell apart by touch", "A case with a side for each team"],
      prompts: [
        "My friend needs to tell the teams apart by touch. The shop has smooth round pieces in red and blue, or wooden stars and circles. Which set should we get?",
        "Each team needs 14 pieces. The small case holds 12 per side and the large one holds 16 per side. Pick a case and tell me what goes on each side.",
      ],
      result: "Go with stars and circles so you can feel the difference. Put 14 stars on one side of the large case and 14 circles on the other. Each side has room for two more.",
    },
    faq: ["Can I let a friend try the poem in Muse without giving away the word?", "The first task names the word, so keep that list to yourself. Copy just the four lines for your friend to try in Muse. You can paste their hint into ShareList once they’ve guessed."],
  },
  "hermes-and-muse": {
    lead: "friends",
    intro: "Let Hermes Agent help you pick a room for puzzle night. Save it on your list. Your friend can count chairs in Muse and paste the total into ShareList.",
    mine: {
      title: "Shelves at the puzzle swap",
      format: "tasks",
      items: ["Make signs for the three shelves", "Find a shelf for each box"],
      prompts: [
        "Write three signs for a puzzle swap. Save damaged puzzles for crafts and trade only full sets we’ve checked. People can borrow sets we haven’t checked yet.",
        "We haven’t checked the first box yet. The second has every piece, but one is torn. Which shelf gets each box, and can we trade either one?",
      ],
      result: "Put the first box on the “Borrow” shelf until you count the pieces. The torn piece means the second box goes on the “Crafts” shelf. Neither belongs on the “Trade” shelf.",
    },
    friends: {
      title: "Setting up puzzle night",
      format: "tasks",
      items: ["Pick a room with enough tables", "Work out how many chairs to bring"],
      prompts: [
        "We need five tables for puzzle night. The reading room has four tables and 24 chairs, and the art room has six tables and 16 chairs. Pick a room and note its chair count.",
        "Three teams have four people each and two teams have three each. How many chairs will we need? How many extra chairs should I bring to the room we picked?",
      ],
      result: "The art room has six tables and 16 chairs. Three teams of four plus two teams of three make 18 people. Bring two more chairs.",
    },
    faq: ["Should I paste the sign-in link from Hermes Agent into Muse?", "No, that link is for signing in to Hermes Agent in your browser. Give Muse just the sample shelf signs and box descriptions. Add its answers to your list by hand."],
  },
  "muse-and-opencode": {
    lead: "mine",
    intro: "In your game, typing “pull the rope” rings a bell. Paste ideas from Muse onto your list. Ask OpenCode what changes when you add a second rope.",
    mine: {
      title: "Ringing the bell in a game",
      format: "tasks",
      items: ["Try two ways to ring the bell", "Ask which rope the player means"],
      prompts: [
        "My game has a tower with one bell and one rope. Players type what they want to do. Give me two short ways to make the bell ring, one using “bell” and one using “rope.”",
        "One rope rings the bell and a new rope lifts a bucket. Which of the two phrases still works? When should the game ask which rope the player means?",
      ],
      result: "With one rope, “ring the bell” and “pull the rope” both work. With two ropes, “ring the bell” still works. If someone types “pull the rope,” ask “Do you mean the bell or the bucket?”",
    },
    friends: {
      title: "The kitchen treasure hunt",
      format: "research",
      items: ["Where could we hide the next clue?", "Can we make the clue less obvious?"],
      prompts: [
        "My friend is hiding a clue in a play kitchen. Choose a toy teapot or a toy cup based on which has a lid and a spout. Write a clue that mentions both.",
        "Make the clue harder. Write it as if the hiding place were talking. Keep the spout as a hint, but leave out the lid and the name of the hiding place.",
      ],
      result: "Hide it in the toy teapot. Start with “Look under my lid, next to my spout.” A harder version could be “I’ve got a spout. Tip me over to fill a cup.”",
    },
    faq: ["What should I copy from Muse so my friend can try the game in OpenCode?", "Copy the exact words the player would type into the shared task. Add what’s in the room, too. “Pull the rope” makes sense with one rope, but your friend needs to know when a second one appears."],
  },
  "devin-and-muse": {
    lead: "mine",
    intro: "Will starting over erase my map? Save a warning from Devin Desktop on your list. Ask Muse what each button does and paste the answer into ShareList.",
    mine: {
      title: "Starting a new game",
      format: "tasks",
      items: ["Warn players before they erase a map", "Explain what each button does"],
      prompts: [
        "My game asks “Ready?” before players start over. They lose their map but keep their badges. Write a warning and name the buttons to start over or go back.",
        "A player has a forest map and four badges. Starting over gives them a blank map. For each button, tell me which map they’ll see and how many badges they’ll keep.",
      ],
      result: "“Start over? You’ll lose this map but keep your badges.” Tap “Erase map” for a blank one or “Keep playing” to stay in the forest. You keep all four badges either way.",
    },
    friends: {
      title: "Scores in a dance game",
      format: "tasks",
      items: ["Explain why the score says zero", "Show the best run of steps"],
      prompts: [
        "My friend got three dance steps right and missed the fourth. Why is “Streak 0” confusing? Name two labels for their latest and longest runs of correct steps.",
        "I get two steps right, miss one, get three right and miss the last step. Each miss ends a run. What number should go under each of those labels?",
      ],
      result: "A zero at the end hides the three steps your friend got right in a row. For the new dance, show “Current run” with 0 and “Best run” with 3.",
    },
    faq: ["Does Muse need to see my whole game in Devin Desktop?", "No, the sample warning and button names are enough for Muse. Leave out private details from your project. On your shared list, paste the wording you’d want a player to see."],
  },
  "github-copilot-and-goose": {
    lead: "mine",
    intro: "Use GitHub Copilot in VS Code to count your seeds in a garden game. Save the count on a shared list. Ask Goose what’s left after planting a lily.",
    mine: {
      title: "Undo in a garden game",
      format: "tasks",
      items: ["Count my seeds after I tap Undo", "Try planting a lily instead"],
      prompts: [
        "My game starts with an empty garden and three seeds. I use one to plant a rose, then tap Undo to take back that move. What’s planted and how many seeds do I have?",
        "After I tap Undo, I use a seed to plant a lily. That turns off Redo, the button that would bring back the rose. What flowers and seeds do I have now?",
      ],
      result: "Undo takes the rose out and gives you all three seeds back. Planting the lily leaves you with two seeds. Redo is off, so the lily is the only flower in the garden.",
    },
    friends: {
      title: "Numbering the puzzle shelf",
      format: "tasks",
      items: ["Find two boxes with the same number", "Write a note for the next volunteer"],
      prompts: [
        "Each puzzle needs its own number. We found Harbor marked 7, Tower marked 8 and Attic marked 7, in that order. Which two share a number and which came first?",
        "Keep the number on the first box we found. Write a note telling my friend which box needs a new number and which puzzle already has that number.",
      ],
      result: "Harbor and Attic both have 7. Leave 7 on Harbor since we found it first. Please give Attic a new number before putting it back on the shelf.",
    },
    faq: ["Can I see the seed count from Goose when I switch to GitHub Copilot in VS Code?", "Yes, if you save it on the ShareList task and both apps can open the list. In VS Code, use the Command Palette to add ShareList as an HTTP server. Sign in with the same ShareList account you used in Goose."],
  },
  "chatgpt-and-opencode": {
    lead: "friends",
    intro: "Who goes first at game night? Save the order from ChatGPT on a shared list. Your friend can use OpenCode to work out what changes if someone sits out.",
    mine: {
      title: "Free games at the arcade",
      format: "research",
      items: ["When do I earn a free game?", "Can I get a stamp for my free game?"],
      prompts: [
        "I have four stamps on my arcade card and get one per paid game. Five stamps pay for the next game. If I pay for one more game, when can I play for free?",
        "I use all my stamps to play the free game right away. Do free games earn a stamp under that rule? How many paid games until I can play for free again?",
      ],
      result: "Pay for one game to earn stamp number five. The game after that is free. You’ll have no stamps left, so you need to pay for five more games to earn another free one.",
    },
    friends: {
      title: "Who starts each round",
      format: "tasks",
      items: ["List the first player for four rounds", "Let Ben sit out the second round"],
      prompts: [
        "At game night, Ana goes first. Ben starts the next round, then Jo, then it’s back to Ana. Who starts each of the first four rounds?",
        "Ben misses round two only. Skip his turn, then keep going in order from the person who took his place. Who goes first in each of the four rounds now?",
      ],
      result: "Usually it’s Ana, Ben, Jo, Ana. When Ben sits out, Jo takes his place in round two. Ana is next after Jo, so the new order is Ana, Jo, Ana, Ben.",
    },
    faq: ["Why can’t OpenCode find the order we worked out in ChatGPT?", "Open the list in ShareList and check that you saved the names on the first task. OpenCode can’t read your ChatGPT conversation through ShareList. Check that it has access to the right list, too."],
  },
  "wabi-and-zed": {
    lead: "mine",
    intro: "A game button on your phone has room for eight letters. Put a short label on your shared list in Wabi. Try two more labels in Zed Agent.",
    mine: {
      title: "Buttons for a tiny maze",
      format: "tasks",
      items: ["Shorten the words on the tunnel button", "Name the buttons for leaving and starting over"],
      prompts: [
        "I’m making a maze game for a phone. The only way in is a tunnel. Can you shorten “Enter the tunnel” to eight letters or fewer so it fits on a button?",
        "Add two more buttons, one to leave the tunnel and one to start the maze over. Each can fit eight letters. List all three names and what each one does.",
      ],
      result: "“Enter” takes you into the tunnel and “Exit” takes you back outside. “Restart” starts the maze over. Even the longest label fits with one letter to spare.",
    },
    friends: {
      title: "Finding supplies in the shop",
      format: "research",
      items: ["Why does shelf A10 come before A2?", "What’s the easiest order to visit the shelves?"],
      prompts: [
        "A shop app sorts one letter or digit at a time and gives us A1, A10, A2, B1. Why is A10 before A2? How should we sort the shelves to walk down each aisle?",
        "Use that rule to put B1, A10, A2, B12 and B3 in walking order. Start in aisle A and walk from the lowest shelf number to the highest in each aisle.",
      ],
      result: "Reading one digit at a time puts the 1 in A10 before the 2 in A2. Use the whole number after each letter. Visit A2, A10, B1, B3 and B12 in that order.",
    },
    faq: ["Do I have to copy a key from Wabi into Zed Agent to use the same list?", "No. To sign in through your browser, leave “API key (optional)” blank in Wabi and “Authorization” empty in Zed Agent. Check that you can open the list in each app."],
  },
  "openclaw-and-openclaw": {
    lead: "friends",
    intro: "You and a friend can each use your own OpenClaw chat for game night. Put the first two games on one list so your friend can plan the last one.",
    mine: {
      title: "Shelves for my model village",
      format: "tasks",
      items: ["Find room for the towers and houses", "See if a tall arch will fit too"],
      prompts: [
        "Both shelves fit four models each, but only the top one fits tall models. Place three tall towers and four short houses. Keep the houses together and point out any open spots.",
        "I found a tall arch that takes up one spot. Can I add it without moving anything? Tell me what will be on each shelf.",
      ],
      result: "The four houses fill the bottom shelf. The three towers leave one spot on top, just right for the arch. You don’t have to move a thing.",
    },
    friends: {
      title: "Three teams and one table",
      format: "tasks",
      items: ["List who sits out the first two games", "Pick the teams for the last game"],
      prompts: [
        "Three teams share one table. The Moths play the Bees first, then the Bees play the Owls. List each game and the team that gets a break.",
        "We want every team to play each of the other teams once. Which two should play the last game? Make sure everyone gets one break across the three games.",
      ],
      result: "The Owls sit out the first game and the Moths sit out the second. Let the Owls play the Moths last so the Bees get a break too.",
    },
    faq: ["Can my friend and I use OpenClaw on the same computer?", "Use separate accounts. OpenClaw may still be signed in as the last person who used it. Check whose name you see in ShareList before you add the next game."],
  },
  "cursor-and-gemini": {
    lead: "mine",
    intro: "Ask Cursor which level to start on after a game update. Put the number on your shared list so you can check a skipped level in Gemini CLI.",
    mine: {
      title: "Saving my place in a game",
      format: "tasks",
      items: ["Find my level after the update", "Check what happens when I play again"],
      prompts: [
        "I saved my game on level 4. An update adds one new level at the start, so all the old levels move up by one. Which level should the game open so I can pick up where I left off?",
        "I save at the start of that level, quit and come right back. There’s no new update, but the game moves me up one more level. Where did I land and where should I be?",
      ],
      result: "Your old level 4 is now level 5. Opening the game again sent you to level 6 by mistake. You should still be on level 5.",
    },
    friends: {
      title: "Squares for a patchwork quilt",
      format: "tasks",
      items: ["Check that every row has four squares", "Pick a color for the missing square"],
      prompts: [
        "My friend wants four squares per quilt row. The top and bottom rows have four each, but the middle has red, blue, red. Name the short row and list its colors.",
        "We want the colors in that row to go back and forth between red and blue. Which color goes at the end? Read the full row back to me so I can lay it out.",
      ],
      result: "The middle row needs one more square. Add a blue one at the end so the row goes red, blue, red, blue.",
    },
    faq: ["Can I try the game example in my usual Gemini chat?", "These steps are for Gemini CLI, the app you use by typing commands. In the chat app, copy in the sample level numbers from Cursor and paste the answer back on your list yourself."],
  },
  "grok-bot-and-opencode": {
    lead: "mine",
    intro: "Ask Grok Bot how many tokens you get for one order at the arcade. Save the total on your list. Use OpenCode to see if two small orders get you more.",
    mine: {
      title: "Extra tokens at the arcade",
      format: "research",
      items: ["How many tokens do I get for buying 20?", "Would I get more if I bought ten twice?"],
      prompts: [
        "The arcade gives you two free tokens when you buy ten or more, once per order. If I buy 20 tokens at once, how many do I take home? Explain the rule.",
        "Try two orders of ten tokens each with the same offer. There’s no daily limit. How many tokens do I get in all, and how many more is that than one order of 20?",
      ],
      result: "If you buy 20 at once, you get 22 tokens. If you buy ten twice, you get 12 each time. That’s 24 in all, two more than you’d get in one order.",
    },
    friends: {
      title: "Keeping game roles secret",
      format: "tasks",
      items: ["Hide my role before I pass the phone", "Keep the last role hidden if I tap Back"],
      prompts: [
        "We pass a phone around so everyone can see their role in a spy game. Describe a screen that shows only the next player’s name and a button to see their role.",
        "My friend taps Back and sees my secret role. What should they see instead? Use the button from the first answer and say when the game should show their role.",
      ],
      result: "Show the next player’s name and a “Show my role” button. Back should keep that same screen in place. Only show the new role after the next player taps the button.",
    },
    faq: ["OpenCode can see the list. Where do I sign in for Grok Bot?", "On a computer, open Connect apps in Grok Bot. Choose Add a custom connector, then Remote HTTPS. If you can’t sign in, paste the token offer and your answer into the list yourself."],
  },
  "claude-and-hermes": {
    lead: "friends",
    intro: "Ask Claude how much you’ll spend on brushes for paint night. Save that cost on your list so a friend can check the budget for trays in Hermes Agent.",
    mine: {
      title: "A mystery at the dock",
      format: "tasks",
      items: ["Recap what the players really saw", "Write the next scene without spoiling it"],
      prompts: [
        "The players saw a boat leave with the only bell. Later, someone said it was back, but nobody checked. Sum up what the players saw and what they only heard.",
        "My next scene starts with “The old bell hangs over the empty dock.” Rewrite it so the players still have to find out if the story they heard was true. Give them a reason to look.",
      ],
      result: "The players saw the boat leave with the bell but only heard it was back. Try opening with “Something rings out in the fog. Who wants a closer look at the dock?”",
    },
    friends: {
      title: "Paint night for six",
      format: "shopping",
      items: ["Six pairs of paintbrushes", "Six trays for mixing paint"],
      prompts: [
        "We have $24 for brushes and trays. A pair of brushes costs $3, or we can get three pairs for $8. Find the cheapest way to get six pairs and tell me what’s left.",
        "With the money left, can we get six trays? Four cost $5 and a single tray costs $1.40. Find the cheapest mix and tell us the total for trays and brushes.",
      ],
      result: "Two packs of brushes cost $16, leaving $8. Buy a pack of four trays and two singles for $7.80. You’ll spend $23.80 in all and have 20 cents left.",
    },
    faq: ["Can I use Hermes Agent to check a scene without sharing the ending I wrote in Claude?", "Put just the part your players know on a separate list. If Hermes Agent lets you sign in, choose only that list. Leave the ending in your private chat."],
  },
  "github-copilot-and-perplexity": {
    lead: "mine",
    intro: "Can you finish a game before your train? Save play times from GitHub Copilot in VS Code on one list. Use Perplexity to allow for cleanup.",
    mine: {
      title: "A game before the train",
      format: "research",
      items: ["How long does each game take for beginners?", "Can I play and pack up in 45 minutes?"],
      prompts: [
        "Roost takes 35 minutes including time to teach the rules. Ferry takes 30 minutes to play and 12 more to explain. How long does each take if everyone is new?",
        "I have 45 minutes before I leave for the train. Add five minutes to pack up after each game. Which one fits and how close would I be with each game?",
      ],
      result: "Roost takes 35 minutes to learn and play, or 40 with cleanup. You’ll have five minutes left. Ferry takes 42 minutes before cleanup and 47 with it, two minutes too long.",
    },
    friends: {
      title: "Games to bring to the cabin",
      format: "research",
      items: ["Does the Festival pack need another game?", "Which games could my friend bring on their own?"],
      prompts: [
        "The Festival pack says “You need the Meadow game to play.” The travel box says “Complete game.” Which one could I bring on its own, and why?",
        "My friend also has Meadow, a full game. All three boxes have cards, but we can pack only one box. Which ones work alone, and why isn’t it enough to check for cards?",
      ],
      result: "The travel box works by itself. So does Meadow. Festival comes with cards, but you’d have to pack Meadow too, so leave Festival at home.",
    },
    faq: ["Which details should I put on the list so we don’t count the time to learn a game twice?", "Copy the time on each box and say if it includes teaching the rules. If Perplexity has already added the 12 minutes for Ferry, your friend can use that total in GitHub Copilot in VS Code."],
  },
  "codex-and-cursor": {
    lead: "friends",
    intro: "You and a friend are building a booking page. Ask Codex to check who gets the last seat. Your friend can pick up the same list in Cursor.",
    mine: {
      title: "Why did I get two booking emails?",
      format: "tasks",
      items: ["Try clicking Book twice", "Check how many emails go out"],
      prompts: [
        "Write a quick test for our booking page. I click Book twice while the page is still loading. How many bookings should I see? Use a pretend booking.",
        "Add a check for the confirmation email. What should land in my inbox after those two clicks? Don’t send any real emails.",
      ],
      result: "Even if you click twice, you should see one booking and get one confirmation email.",
    },
    friends: {
      title: "Can two people book the last seat?",
      format: "tasks",
      items: ["See who gets the last seat", "Try canceling the same booking twice"],
      prompts: [
        "Write a test for a pottery class with one seat left. Mia books it just before Leo tries. What should each person see on the page?",
        "Add a step to the test. Mia clicks Cancel twice. How many seats should the page show now, and can Leo try again?",
      ],
      result: "Mia gets the seat and Leo sees “Class full.” After Mia cancels, Leo can book the one open seat. A second click on Cancel shouldn’t open up another seat.",
    },
    faq: ["Does my friend need my Codex chat to check the booking page in Cursor?", "No. Put the steps you tried and what you saw on the list. Your friend can follow those steps in Cursor and add what happened when they tried it."],
  },
  "copilot-studio-and-hermes": {
    lead: "mine",
    intro: "Running puzzle night? Put a welcome message from Copilot Studio on your shared list. Use Hermes Agent to rewrite it for guests who arrive late.",
    mine: {
      title: "Joining puzzle night late",
      format: "tasks",
      items: ["Greet a guest who arrives at 6:20", "Explain the choices at 6:30"],
      prompts: [
        "At puzzle night you can join a team before 6:30, watch any time or join the next round at 7. Write a friendly reply to someone who arrives at 6:20. Include all three options.",
        "Now someone arrives at exactly 6:30. We’ve just closed sign-ups for this round. Use the first reply to tell them what they can still do and when.",
      ],
      result: "At 6:20, you can still join a team, watch or wait for the next round. At 6:30, try “We just closed sign-ups. You’re welcome to watch now or join the next round at 7.”",
    },
    friends: {
      title: "Tables at board game night",
      format: "research",
      items: ["Who gets the first open table?", "Who gets the next table when the host comes back?"],
      prompts: [
        "Pine, Lake and Sky line up in that order for one table. Only Pine needs the host, who’s away. Which group is first in line out of those ready to play? Who waits?",
        "The host is back and a second table opens. Any group we skipped kept its place in line. Who gets this table and who still has to wait?",
      ],
      result: "Lake is ready, so they get the first table. Pine keeps the first spot in line and gets the second table when the host returns. Sky waits.",
    },
    faq: ["How can we check the welcome message if we can’t sign in through Copilot Studio?", "Try the sample arrival time in Copilot Studio. Paste the draft and the sign-up times into ShareList yourself. Your friend can use Hermes Agent to check what the desk should say at 6:30."],
  },
} satisfies PairBatch;
