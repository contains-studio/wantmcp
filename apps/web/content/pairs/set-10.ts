import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "kiro-and-zed": {
    lead: "friends",
    intro: "Ask Kiro how much space a desk leaves for your chair. Save it on a list so a friend can use Zed Agent to check the fit when you pull out the tray.",
    mine: {
      title: "Labels for the moving boxes",
      format: "tasks",
      items: ["Put the room on each box", "Mark the box to open first"],
      prompts: [
        "Write short labels for three boxes. Pots go in the kitchen, towels go in the bathroom and books go in the den. Start each label with the room.",
        "We’ll need towels as soon as we arrive. Add “Open first” to the right label and keep the room and contents on it.",
      ],
      result: "Write “Kitchen, pots” and “Den, books” on two boxes. Mark the third “Bathroom, towels, open first” so you can find a towel without unpacking everything.",
    },
    friends: {
      title: "A desk with room for a chair",
      format: "research",
      items: ["How much space will the desk leave?", "Will the chair fit with the keyboard tray out?"],
      prompts: [
        "There are 62 inches from the wall to the bed. A desk against that wall is 24 inches deep. How much room is left for a chair between the desk and bed?",
        "The wall and the bed are 62 inches apart. Allow 32 inches for the chair and 9 for the keyboard tray. Will our desk fit? How deep could it be?",
      ],
      result: "The desk leaves 38 inches. Pull the tray out and you’re down to 29, which is 3 inches too tight. Look for a desk no more than 21 inches deep.",
    },
    faq: [
      "Does my friend need my Kiro settings to check the desk size in Zed Agent?",
      "No. Put the measurements on the list. Your friend can copy them into Zed Agent and add the answer by hand if they can’t sign in to ShareList from Zed.",
    ],
  },
  "claude-and-github-copilot": {
    lead: "mine",
    intro: "Ask Claude to plan kitchen duty and save the order on a shared list. Use GitHub Copilot in VS Code to see whose turn it is when a roommate is away.",
    mine: {
      title: "Who cleans the kitchen on Tuesdays?",
      format: "tasks",
      items: ["Decide who fills in for Jo", "Plan the next two Tuesdays"],
      prompts: [
        "Jo, Ben and Liv take turns cleaning the kitchen in that order. It’s Jo’s turn today, but she’s away. Who’s next in line to cover for her?",
        "The order is Jo, Ben, Liv, then back to Jo. Jo returns next week. Starting after today’s cleaner, who cleans the next two Tuesdays?",
      ],
      result: "Ben covers for Jo today. Liv comes after Ben, so she cleans next Tuesday. Jo takes the Tuesday after that.",
    },
    friends: {
      title: "A second look at the spare room",
      format: "research",
      items: ["What did we forget to count?", "What should we ask on the next visit?"],
      prompts: [
        "The rental ad lists a desk, two window shades and three shelves. My notes say “one desk, both shades, shelves.” Which numbers can I confirm?",
        "Write one quick question for the friend who’s going back to see the room. Ask them to check just the number we’re missing.",
      ],
      result: "We saw the desk and both shades. The note for our friend is “Can you check whether there are three shelves in the spare room?”",
    },
    faq: [
      "Why can’t I see the chore list in VS Code after I connect Claude?",
      "Claude and GitHub Copilot in VS Code each need their own setup. If you can’t open the list in VS Code, copy the cleaning order into Copilot and add the next two names to the list yourself.",
    ],
  },
  "cline-and-cursor": {
    lead: "friends",
    intro: "Put both van prices on a shared list before you move. Ask Cline what two trips would cost and have a friend use Cursor to price one trip in a bigger van.",
    mine: {
      title: "A tray for the silverware drawer",
      format: "tasks",
      items: ["Find the widest tray I can use", "Pick the tray that fits"],
      prompts: [
        "The inside of my drawer is 24 inches wide. I want at least a quarter inch of space on each side of the tray. What’s the widest tray I can buy?",
        "One tray is 23.5 inches wide and another is 23.6 inches. Which one leaves enough space? Tell me how close the other one comes.",
      ],
      result: "The widest tray that fits is 23.5 inches. Buy that one. The 23.6-inch tray is just a tenth of an inch too wide to leave the gaps you want.",
    },
    friends: {
      title: "One trip or two on moving day",
      format: "research",
      items: ["What will two trips in the small van cost?", "Is one trip in the big van cheaper?"],
      prompts: [
        "The small van costs $40 for the day plus $1 per mile. Add up the cost of two trips of 12 miles each on the same day.",
        "The big van costs $60 for the day plus 50 cents per mile. It can do the whole move in 12 miles. Which van is cheaper, and by how much?",
      ],
      result: "The small van costs $64 for both trips. The big van costs $66. For $2 more we can do the move in one trip.",
    },
    faq: [
      "Can we check the price in Cursor if Cline can’t save its answer?",
      "Yes. Type the small van’s daily rate, total miles and cost into the first question on ShareList. Your friend can use those numbers in Cursor to check the big van price.",
    ],
  },
  "gemini-and-hark": {
    lead: "friends",
    intro: "Save the basket size you picked with Gemini CLI on a shared list. A friend can paste it into Hark to check if the handle will stick out past the bench.",
    mine: {
      title: "Which cord goes to the lamp?",
      format: "tasks",
      items: ["Label the plugs under the desk", "Make the labels easy to read"],
      prompts: [
        "Two black cords run to the same power strip. The left plug powers my desk lamp and the right one powers my computer screen. Which label goes where?",
        "The labels have space for six letters each. Shorten the names if needed so I can unplug the lamp without switching off the screen.",
      ],
      result: "Write “Lamp” on the left tag and “Screen” on the right. Both fit the six-letter limit, and you can unplug the lamp without turning off the screen.",
    },
    friends: {
      title: "Baskets that fit under the bench",
      format: "shopping",
      items: ["A basket with room on both sides", "A handle that won’t stick out"],
      prompts: [
        "The opening under the bench is 13 inches wide. We want half an inch of space on each side. Should we buy a basket that’s 12 or 13 inches wide?",
        "That basket is 14 inches deep. We can add a handle that sticks out half an inch or 2 inches. Which one fits inside the 15-inch space under the bench?",
      ],
      result: "Choose the 12-inch basket and the half-inch handle. You’ll have half an inch to spare on each side and another half inch in front.",
    },
    faq: [
      "Can I ask Hark about the plugs without sharing my whole list?",
      "Yes. Copy just the two sample labels from Gemini CLI into Hark, then type the shorter labels into ShareList yourself. We couldn’t confirm a way to connect Hark to a private list.",
    ],
  },
  "instinct-and-instinct": {
    lead: "friends",
    intro: "You and a friend can use separate Instinct chats to sort the sheets. Copy your count to one shared list so your friend can make shelf labels.",
    mine: {
      title: "Three piles of clothes",
      format: "tasks",
      items: ["Name the piles on the bed", "Add a reminder for Sunday"],
      prompts: [
        "I’m sorting clothes I wear, clothes to give away and clothes I need to try on. Give me a short label for each pile.",
        "For the pile I’m unsure about, write a reminder to try the clothes on and decide by Sunday. Keep it under ten words.",
      ],
      result: "Label the piles “Keep”, “Donate” and “Try on”. Tuck a note in the last pile that says “Try these on and decide by Sunday.”",
    },
    friends: {
      title: "Sheets and matching pillowcases",
      format: "research",
      items: ["How many full sets can we put together?", "What do we write on each shelf?"],
      prompts: [
        "One set needs a sheet and two matching pillowcases. We have two blue sheets, four blue pillowcases, one tan sheet and one tan pillowcase. What can we put together?",
        "Use the counts to write one shelf label for blue bedding and one for tan. Say how many sets are ready and name any missing pieces.",
      ],
      result: "The blue shelf gets “2 full sets, ready to use”. The tan shelf gets “No full sets yet, still need 1 tan pillowcase”.",
    },
    faq: [
      "Will my friend see my Instinct chat when I share the sheet count?",
      "Your friend sees what you add to the list. Copy over just the count and have them add their shelf labels by hand. We haven’t verified a direct way to connect Instinct to ShareList.",
    ],
  },
  "copilot-studio-and-instinct": {
    lead: "mine",
    intro: "Use Copilot Studio to draft a question for someone who lost a scarf. Save it on your list and paste it into Instinct for a shorter version.",
    mine: {
      title: "A scarf in the laundry room",
      format: "tasks",
      items: ["Ask the finder and the owner different questions", "Shorten the question for the owner"],
      prompts: [
        "Someone saw a scarf in the laundry room. Someone else lost one. Ask the finder where they saw it and ask the owner to describe it.",
        "Rewrite the question for the owner in eight words or fewer. Ask about the pattern without giving away what the scarf looks like.",
      ],
      result: "Ask the finder “Where did you see the scarf?” Ask the owner “What pattern is on your scarf?”",
    },
    friends: {
      title: "Two loads before noon",
      format: "research",
      items: ["When can my roommate use the washer?", "Can we get both loads out by noon?"],
      prompts: [
        "My wash starts at 10:15 am and takes 45 minutes. Give me 10 minutes to empty the washer. What time can my roommate start a load?",
        "My roommate starts as soon as the washer is free. Their wash also takes 45 minutes, plus 10 minutes to empty it. How close do we get to noon?",
      ],
      result: "The washer is free at 11:10 am. The next wash ends at 11:55, but the clothes won’t be out until 12:05 pm. We miss noon by five minutes.",
    },
    faq: [
      "Do I have to connect Instinct to Copilot Studio to save the scarf question?",
      "No. Give Instinct just the sample question. Check the shorter version and paste it into the task yourself. We haven’t verified a way for Instinct to save it directly.",
    ],
  },
  "copilot-studio-and-copilot-studio": {
    lead: "mine",
    intro: "Make a move-out photo checklist in one Copilot Studio chat. Save it on ShareList and use a second chat to spot the missing photo of the bedroom.",
    mine: {
      title: "Photos before we move out",
      format: "tasks",
      items: ["List the photos we need in each room", "Find the missing photo"],
      prompts: [
        "We need photos of the bedroom and kitchen before we move out. For each room, take one shot from the door and one from the window. Make a checklist.",
        "We took two bedroom photos from the door. In the kitchen we took one from the door and one from the window. What’s left on the checklist?",
      ],
      result: "We need four views, two in each room. The kitchen is done. Take one more bedroom photo from the window because both shots we have are from the door.",
    },
    friends: {
      title: "Books to share in the lobby",
      format: "research",
      items: ["Which shelf should each book go on?", "Where do we put a set that’s missing a book?"],
      prompts: [
        "Our top shelf is for full sets of books. The bottom shelf is for books you can read on their own. Where should a three-book story and a cookbook go?",
        "We just noticed book two of the story is missing. The books only make sense in order. What should we do with books one and three until we find it?",
      ],
      result: "A full set goes on top and the cookbook goes below. Set books one and three aside together with a note that says “Waiting for book 2”.",
    },
    faq: [
      "Can my friend help sort the books from their own Copilot Studio account?",
      "Yes. Give your friend the shelf rules on the shared list. If it’s unclear whose account Copilot Studio uses to open the list, your friend can read the rules in a browser and add the answer there.",
    ],
  },
  "chatgpt-and-gemini": {
    lead: "mine",
    intro: "Ask ChatGPT to count the kitchen boxes in your packing notes. Save the count in ShareList so you can check it against the truck list with Gemini CLI.",
    mine: {
      title: "Did all the kitchen boxes make it?",
      format: "tasks",
      items: ["Count the boxes we packed", "Check the boxes on the truck"],
      prompts: [
        "My packing notes say “Box 1, mugs. Box 2, plates. Box 3, pans. Box 1, fragile.” How many boxes did I pack? Tell me what’s in each one.",
        "The truck has boxes 1 and 2 and a box marked “Pans” with no number. What should I check before I say a box is missing?",
      ],
      result: "You packed three boxes. The fragile one holds mugs, box 2 holds plates and box 3 holds pans. Check if the box marked “Pans” is box 3 before you go looking for it.",
    },
    friends: {
      title: "Curtains and rings for two windows",
      format: "shopping",
      items: ["Curtains wide enough for both windows", "Enough rings for all the curtains"],
      prompts: [
        "Each window needs at least 72 inches of fabric so the curtains hang in folds. Each curtain is 40 inches wide. How many do we need for two windows?",
        "Each curtain needs six rings. Packs of 10 cost $5 and packs of 8 cost $4. Which pack size gets us enough rings for less money? Pick just one size.",
      ],
      result: "Buy two curtains for each window, four in all. You’ll need 24 rings. Three packs of 8 cost $12, which saves $3 over three packs of 10.",
    },
    faq: [
      "Why can ChatGPT open the packing list when Gemini CLI can’t?",
      "Each app needs a separate sign-in. In Gemini CLI, try /mcp auth sharelist to sign in. If the list still won’t open, paste in the box count and add the answer to the list yourself.",
    ],
  },
  "gemini-and-grok": {
    lead: "friends",
    intro: "Getting ready for guests? Save a cleaning plan from Gemini CLI on a shared list. A friend can ask Grok which chores will fit while the floor dries.",
    mine: {
      title: "Which way should the rug go?",
      format: "research",
      items: ["How far does the rug stick out on each side?", "Will the chairs still fit if I turn the rug?"],
      prompts: [
        "My table is 60 by 36 inches and the rug is 96 by 72 inches. Center the table on the rug with the long sides lined up. How much rug shows on each side?",
        "The chairs at the two ends need 15 inches of rug past the table. If I turn just the rug so its 72-inch side runs along the table’s 60-inch side, will that work?",
      ],
      result: "The first way leaves 18 inches of rug on every side. Turning the rug leaves only 6 inches at each end. Keep the long sides lined up so the chairs fit.",
    },
    friends: {
      title: "A clean floor by four",
      format: "tasks",
      items: ["Work out when to start sweeping", "Fit in the folding and the games"],
      prompts: [
        "Guests arrive at 4 pm. We need 10 minutes to sweep, 15 to mop and 30 for the kitchen floor to dry. What’s the latest we can start? When will we finish mopping?",
        "Once the floor starts drying, we can fold towels for 12 minutes and lay out games in the den for 15 minutes. What time will we finish each job?",
      ],
      result: "Start at 3:05 pm and finish mopping at 3:30. Fold towels until 3:42 and set out the games by 3:57. The kitchen floor will be dry at 4.",
    },
    faq: [
      "Which Grok app should my friend open to check the cleaning plan?",
      "For Grok on the web, open Grok Connectors and choose New Connector, then Custom. If there’s no way to sign in to ShareList, your friend can copy the times into Grok and type the plan into the list.",
    ],
  },
  "grok-and-opencode": {
    lead: "mine",
    intro: "Ask Grok when your first hour with the moving cart ends. Save the time on your list, then use OpenCode to check what one more minute would cost.",
    mine: {
      title: "When to return the moving cart",
      format: "tasks",
      items: ["Find out when the price goes up", "Check the cost of being one minute late"],
      prompts: [
        "The cart costs $8 for the first hour. Each extra half hour costs $3, even if I only use part of it. If I start at 9 am, how long can I keep it for $8?",
        "The first hour costs $8. After that, each extra half hour or part of one costs $3. What would I pay at 10:00, 10:01, 10:30 and 10:31?",
      ],
      result: "Bring it back by 10:00 for $8. At 10:01 it costs $11, and it’s still $11 at 10:30. At 10:31 the price goes up to $14.",
    },
    friends: {
      title: "Keys for the storage room",
      format: "research",
      items: ["Which keys have clear tags?", "Can we tell which locker the last key opens?"],
      prompts: [
        "We need keys for lockers 4, 14 and 41. Two tags clearly say 4 and 14. A third starts with 4 but the last digit has worn off. Which keys can we hand out?",
        "We found out there are also keys for lockers 42 and 43 in the drawer. Can we give the worn key to the person with locker 41? Write a note for the next helper.",
      ],
      result: "Hand out keys 4 and 14. Set the worn key aside with a note that says “This could be 41, 42 or 43. Check the number before giving it out.”",
    },
    faq: [
      "How do I know if OpenCode can see the cart price I saved from Grok?",
      "Ask OpenCode for the first hour’s price from your list. If it can’t find it, run opencode mcp list to check the connection. You can also copy the hourly price and late fees into the chat yourself.",
    ],
  },
  "gemini-and-grok-bot": {
    lead: "friends",
    intro: "Ask Gemini CLI if two armchairs fit under the table. Share the sizes on a list so a friend can ask Grok Bot if a smaller chair would help.",
    mine: {
      title: "Making space on the pantry shelf",
      format: "tasks",
      items: ["Line up the bags of oats", "Make room for one more bag"],
      prompts: [
        "I opened the oats I bought in May. My April and July bags are still sealed. Put the open bag first, then the sealed ones from oldest to newest.",
        "I found a sealed bag from June. Keep the same order, but only three bags fit on the shelf. Which one should I store in the cupboard?",
      ],
      result: "Start with May in front, then April and July. Put the June bag behind April and move July to the cupboard.",
    },
    friends: {
      title: "Two chairs at the kitchen table",
      format: "research",
      items: ["Will both armchairs fit between the table legs?", "What if we swap one for a smaller chair?"],
      prompts: [
        "There are 47 inches between the table legs. Each armchair is 23 inches wide. Can we fit two with an inch between them and an inch next to each table leg?",
        "Replace one armchair with a 19-inch chair and leave the same gaps. How much space do we have left now?",
      ],
      result: "Two armchairs and the gaps need 49 inches, so we’re 2 inches short. One armchair and the smaller chair need 45 inches with the gaps. We’ll have 2 inches to spare.",
    },
    faq: [
      "Can I send my friend one link to open the chair list in Grok Bot?",
      "Send a ShareList invite first. Grok Bot doesn’t offer a direct setup link for this list. If your friend can’t connect the desktop app, they can still copy the measurements and add the answer in a browser.",
    ],
  },
  "hermes-and-openclaw": {
    lead: "friends",
    intro: "Plan the guest room chores with Hermes Agent. Put the jobs you can do today on a shared list so a friend can use OpenClaw to see what’s left.",
    mine: {
      title: "Tools to take back to the neighbor",
      format: "research",
      items: ["Which set is missing a wrench?", "Does the loose wrench fill the gap?"],
      prompts: [
        "The red case should hold six wrenches and the blue case should hold eight. I counted five in the red case and eight in the blue one. What’s missing?",
        "The empty spot is marked 10 mm. I found a loose 12 mm wrench, but both sets already have one that size. Which size should I keep looking for?",
      ],
      result: "The blue set is complete. The red case still needs a 10 mm wrench. Set the spare 12 mm wrench aside so it doesn’t end up in the wrong spot.",
    },
    friends: {
      title: "Fresh bedding for our guests",
      format: "tasks",
      items: ["Plan the first trip to the guest room", "Leave a note for the friend coming back"],
      prompts: [
        "The bedspread needs a wash and the guest room needs fresh towels. We only have one bedspread. What can I get done before it’s dry?",
        "A friend is coming by once the bedspread is dry. Write them a one-line note that mentions just the job that’s left.",
      ],
      result: "Wash the bedspread, hang it up and put out clean towels. Leave your friend a note that says “Once the bedspread is dry, please put it back on the bed.”",
    },
    faq: [
      "Can we share the guest room list if we use OpenClaw on the same computer?",
      "Set up separate OpenClaw accounts first. Each of you should check whose name appears at sign-in. If you also use Hermes Agent, open its sign-in link in your own browser.",
    ],
  },
  "hark-and-hark": {
    lead: "friends",
    intro: "You and a friend can plan a move in two Hark chats. Copy the times for the elevator and loading dock to one list so you can work out how many trips fit.",
    mine: {
      title: "Does the apartment come with a washer?",
      format: "research",
      items: ["What does the ad say about laundry?", "What should I ask before the tour?"],
      prompts: [
        "An apartment ad says “Laundry on every floor. Washer hookup in unit.” Does that mean I’ll have my own washer? Tell me what the ad leaves out.",
        "Turn what’s missing into one question for the person showing the apartment. I want to know if I’ll have both a washer and a dryer inside when I move in.",
      ],
      result: "There’s a place to hook up a washer. The ad never says one comes with the apartment. Ask “Will there be a washer and a dryer in my apartment on move-in day?”",
    },
    friends: {
      title: "Moving day elevator times",
      format: "tasks",
      items: ["Find when we can use the dock and elevator together", "Plan the cart trips and cleanup"],
      prompts: [
        "The loading dock is open from 1:30 to 3 pm. We booked the elevator from 2 to 3:30 pm. When can we use both at the same time?",
        "Each round trip with a cart takes 20 minutes. Leave 10 minutes at the end to clean up. How many trips fit, and when should we start each one?",
      ],
      result: "We can use both from 2 to 3 pm. Start one trip at 2 and the next at 2:20. After cleanup we’ll be done at 2:50, with 10 minutes to spare.",
    },
    faq: [
      "How do I share the moving times without giving Hark my private list?",
      "Paste the sample hours into Hark and add the time you can use both spaces to the list yourself. Your friend can use that hour in their own chat. We couldn’t verify a direct Hark connection.",
    ],
  },
  "chatgpt-and-wabi": {
    lead: "friends",
    intro: "Save the hanger prices from ChatGPT on your closet list. A friend can open it in Wabi and check whether the skirt hangers fit your budget.",
    mine: {
      title: "The first box to unpack",
      format: "tasks",
      items: ["Pack what we’ll need overnight", "Mark the box for the movers"],
      prompts: [
        "We’ll want to sleep, shower and have coffee before we unpack. Which of these belong in the overnight box? We have sheets, two towels, mugs, shelf paper and bookends.",
        "Use the overnight items to write a box label under 50 characters. Tell the movers to load this box last so it’s the first one off the truck.",
      ],
      result: "Save the shelf paper and bookends for later. Write “Load last, sheets, 2 towels and mugs” on the box you’ll want first.",
    },
    friends: {
      title: "Hangers for the new closet",
      format: "shopping",
      items: ["Hangers for 32 shirts", "Hangers with clips for eight skirts"],
      prompts: [
        "We need hangers for 32 shirts. A pack of 12 costs $7 and a pack of 20 costs $13. What’s the cheapest way to buy enough? We can mix pack sizes.",
        "We have $32 for all the hangers. After buying the shirt hangers, can we also get one clip hanger for each of eight skirts? They cost $6 for four.",
      ],
      result: "One pack of 12 and one of 20 cover all 32 shirts for $20. Two packs of clip hangers add $12. We have a hanger for everything and spend exactly $32.",
    },
    faq: [
      "How can my friend use Wabi to check the box label I got from ChatGPT?",
      "Save the label on the packing list. After your friend joins, they can connect Wabi under Profile, then Connectors and Custom MCP. They can also open the list in a browser while they pack.",
    ],
  },
  "cursor-and-devin": {
    lead: "friends",
    intro: "Use a shared list to plan a weekend chore swap. Save the new jobs you worked out in Cursor and ask a friend to check next week’s plan in Devin Desktop.",
    mine: {
      title: "A chair that turns when I type",
      format: "tasks",
      items: ["Explain when the R key should turn a chair", "Try naming the room without moving the chair"],
      prompts: [
        "In my floor plan app, I press R to turn a chair a quarter turn to the right. I also need to type room names. When should pressing R just type a letter?",
        "I select a chair, type “Rec room” in the name box, then click the chair and press R once. How many times should the chair turn?",
      ],
      result: "The chair stays put as you type “Rec room”, even though the name has two r’s. Once you click the chair, pressing R turns it a quarter turn to the right.",
    },
    friends: {
      title: "Trading chores for one weekend",
      format: "research",
      items: ["Who vacuums and who waters the plants?", "When do we go back to our usual jobs?"],
      prompts: [
        "Pat vacuums on Saturdays and Kit waters the plants on Sundays. This weekend, swap who does each job. Keep vacuuming on Saturday and watering on Sunday. Who does what?",
        "On Monday we’ll put up next weekend’s chores. Write the two names and jobs so we don’t keep the swap going by mistake.",
      ],
      result: "Kit vacuums this Saturday and Pat waters the plants on Sunday. On Monday, put Pat back on vacuum duty for next Saturday and Kit on watering for Sunday.",
    },
    faq: [
      "Does the Cursor setup link let my friend see our chores in Devin Desktop?",
      "No. Your friend joins your list with their own account. They can then try connecting Devin Desktop or copy the swap into their chat and put the plan for next weekend on the list by hand.",
    ],
  },
  "cursor-and-mistral": {
    lead: "mine",
    intro: "Two loads of laundry and one drying rack? Put the times you worked out in Cursor on a list. Use Mistral Vibe to see when the second load will be dry.",
    mine: {
      title: "One drying rack for two loads",
      format: "tasks",
      items: ["Find when the rack will be free", "Work out when the second load will be dry"],
      prompts: [
        "I hung the first load on the rack at 1:50 pm. It takes 90 minutes to dry. The next wash ends at 2:55 pm. How long will it have to wait for the rack?",
        "Hang the second load as soon as the rack is free. It takes another 90 minutes to dry. Will it be ready before I leave at 5 pm?",
      ],
      result: "The rack is free at 3:20 pm, so the second load waits 25 minutes. It should be dry at 4:50 pm, ten minutes before you leave.",
    },
    friends: {
      title: "Shelves for our records",
      format: "shopping",
      items: ["A shelf tall enough for the records", "Dividers that fit between the albums"],
      prompts: [
        "Our records stand 12.5 inches tall in their covers. We need an inch above them to get our fingers in. Should we buy shelves with 13 or 14 inches of space?",
        "Pick the tallest divider that fits on that shelf with a quarter inch to spare above it. We can get dividers that are 13.5 or 14 inches tall.",
      ],
      result: "Go with 14 inches of shelf space. That leaves an inch and a half above the records. The 13.5-inch dividers fit with half an inch to spare.",
    },
    faq: [
      "What if I can see the laundry times in Cursor but can’t open the list in Mistral Vibe?",
      "In Vibe Work on the web, an admin may need to set up the connection. For now, copy the time the rack will be free into Mistral Vibe and add the finish time to ShareList yourself.",
    ],
  },
  "cursor-and-goose": {
    lead: "friends",
    intro: "Keep your moving crate numbers on one list. Ask Cursor which ones are missing from the first receipt so a friend can check a second receipt with Goose.",
    mine: {
      title: "Paint left over from the move",
      format: "tasks",
      items: ["Add up the paint left for the den", "Set aside the paint for the hall"],
      prompts: [
        "I have two cans of gray wall paint for the den. One has a quart left and the other has two quarts. I also have a quart of gray paint for the trim. How much of each kind is left?",
        "I found one more quart of gray wall paint marked “Hall”. Keep it for the hall. List how much we have for each job and how many quarts we have in all.",
      ],
      result: "We have 3 quarts for the den walls, 1 for the den trim and 1 for the hall walls. That’s 5 quarts in all, with the hall paint set aside.",
    },
    friends: {
      title: "Did we return all the crates?",
      format: "research",
      items: ["Which crates are missing from the first receipt?", "Does the second receipt cover the rest?"],
      prompts: [
        "We rented crates 17, 18, 19 and 20. Our return receipt lists 17, 19 and 19 again. Count each number once. Which crates still need proof of return?",
        "A second receipt shows 18 and 21. Which crate do we still need to check, and what should we ask the rental shop about the extra number?",
      ],
      result: "The first receipt is missing 18 and 20. The second covers 18. Ask the shop “Did you mean to put 20 on the receipt where it says 21?”",
    },
    faq: [
      "Will the Goose setup link take my friend to our crate list?",
      "The link opens setup in Goose Desktop. Your friend still needs a ShareList invite. Once they join, they can check the crate numbers in a browser even if Goose can’t open the list.",
    ],
  },
  "copilot-studio-and-hark": {
    lead: "friends",
    intro: "Save a note from Copilot Studio about the chairs missing from your delivery. A friend can use Hark to draft a question for the rental shop.",
    mine: {
      title: "Where to leave donated books and towels",
      format: "tasks",
      items: ["Tell donors where each item goes", "Write signs for the bin and cart"],
      prompts: [
        "A donor has towels and books in one bag. Write a friendly reply that sends towels to the blue bin and books to the cart. Ask them to take the bag home.",
        "Turn that reply into two signs, one for the bin and one for the cart. Use eight words or fewer per sign. Remind people to take their bags on both.",
      ],
      result: "Ask donors to separate the books and towels. Put “Towels here, please take your bag home” on the blue bin and “Books here, please take your bag home” on the cart.",
    },
    friends: {
      title: "A bench instead of chairs",
      format: "research",
      items: ["What’s different about the dining set we got?", "What should we ask the rental shop?"],
      prompts: [
        "We rented one table and four chairs. The delivery slip says one table, two chairs and a bench. What changed between our order and the delivery?",
        "Write a friendly question for the shop. Check if the change was on purpose and ask how we can get what we ordered.",
      ],
      result: "We got a bench in place of two chairs. Ask the shop “Did you mean to send a bench, and could we trade it for the two chairs we ordered?”",
    },
    faq: [
      "How do I get the signs from Hark back to the person using Copilot Studio?",
      "Copy the two signs into the task yourself. We haven’t verified a way for Hark to post them. Your friend can check the wording against the directions from Copilot Studio on the same list.",
    ],
  },
} satisfies PairBatch;
