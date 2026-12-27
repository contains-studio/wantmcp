import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "cline-and-kiro": {
    lead: "mine",
    intro: "Keep a few photo names from Cline on your list. Ask Kiro how to name a second scan of one photo so it stays next to the first.",
    mine: {
      title: "Photos in album order",
      format: "tasks",
      items: ["Name the scans so they stay in order", "Make room for a second scan"],
      prompts: [
        "I’m scanning 120 photos. Name photos 2, 10 and 120 so they sort by name in album order. Start with Photo and put zeros before short numbers.",
        "I scanned photo 2 twice. Add a and b to the two versions of its name. Show all the files for photos 1, 2 and 3, including both scans of photo 2.",
      ],
      result: "Use three digits, as in Photo002, Photo010 and Photo120. With both scans of photo 2, the folder starts with Photo001, Photo002a, Photo002b and Photo003.",
    },
    friends: {
      title: "Sound effects for the school play",
      format: "research",
      items: ["Which sound plays if we skip a scene?", "Will we hear the thunder twice?"],
      prompts: [
        "Our sound app plays a bell when we start scene 7 and thunder when we start scene 9. What should we hear if we jump from scene 6 straight to scene 9?",
        "Count the thunder sounds if we pause and resume scene 9. What if we go back to scene 8 and start scene 9 again? Include the first time we played it.",
      ],
      result: "We hear thunder and skip the bell. A pause won’t play the thunder again, so we hear it once. If we go back and start scene 9 again, we hear it twice in all.",
    },
    faq: [
      "I added my photo list in Kiro. How do I find it in Cline?",
      "Cline needs its own connection. Open MCP Servers in Cline and choose Remote Servers to add ShareList. If sign-in fails, copy the sample photo names from your list into Cline.",
    ],
  },
  "cursor-and-grok-bot": {
    lead: "friends",
    intro: "Moving a stage backdrop between shows? Save the plan from Cursor on a shared list. A friend can ask Grok Bot how to get it there on time.",
    mine: {
      title: "Searching for gray or grey",
      format: "tasks",
      items: ["Find titles with either spelling", "Check a title that starts with Greyhound"],
      prompts: [
        "A gallery search for “gray” should find “gray” or “grey” as a whole word, even with a capital G. Which titles match out of Gray Sky, Grey Lake and Blue Hill?",
        "Try that search with Greyhound and A Gray Day too. Give all the matches and explain how to keep the artist’s spelling on each painting.",
      ],
      result: "Look for both words in the search and leave the titles alone. Gray Sky, Grey Lake and A Gray Day match. Greyhound doesn’t count because “grey” is part of a longer word.",
    },
    friends: {
      title: "One backdrop for two shows",
      format: "research",
      items: ["Will the backdrop be up by 2:20?", "Would packing the frame early help?"],
      prompts: [
        "The first show ends at 1:40. It takes 10 minutes to pack the backdrop, 20 to drive and 15 to hang it. How early or late will we be for the 2:20 show?",
        "I can pack the spare frame during the first show. If packing takes 3 minutes after the show instead of 10, when will we be ready?",
      ],
      result: "We’d finish at 2:25, five minutes late. If you pack the frame early, the backdrop will be up at 2:18 with two minutes to spare.",
    },
    faq: [
      "Can my friend use the Cursor setup link for Grok Bot?",
      "That link opens Cursor. Your friend can try Connect apps in Grok Bot on a computer, then Add a custom connector and Remote HTTPS. If that doesn’t work, they can type the new time into the list.",
    ],
  },
  "codex-and-perplexity": {
    lead: "mine",
    intro: "Keep two print shops’ prices on one list. Ask Codex which shop costs less for 80 posters, then use Perplexity to see if you’d still pick it for 120.",
    mine: {
      title: "Where to print our posters",
      format: "research",
      items: ["Which print shop is cheaper for 80 posters?", "Would a bigger order change our pick?"],
      prompts: [
        "Oak Print charges $45 plus 70 cents per poster. Hill Print charges $1.15 each with no setup fee. Show each rate and the total for 80 posters.",
        "Use the same prices to find how many posters would cost the same at both shops. Then price 120 posters and tell me how much I’d save at the cheaper shop.",
      ],
      result: "For 80 posters, Hill costs $92 and Oak costs $101. They both charge $115 for 100. At 120, Oak wins at $129, saving $9 over Hill’s $138.",
    },
    friends: {
      title: "A date for the gallery label",
      format: "tasks",
      items: ["Check the dates on the sketch and receipt", "Fix the label for Harbor Steps"],
      prompts: [
        "An artist dated a sketch of Harbor Steps in 1988. A sales receipt for a print of it says 1991. What does each date tell us about the finished print?",
        "Use those two dates to fix the label “Harbor Steps, printed in 1988”. Explain what we still don’t know in a sentence a visitor can follow.",
      ],
      result: "The artist sketched Harbor Steps in 1988, and someone bought a print in 1991. We don’t know exactly when the artist made the print.",
    },
    faq: [
      "What should I save if Perplexity can’t add the print prices to my list?",
      "Copy the setup fee, price per copy and number of posters onto the question. Link to the shop’s price sheet so you can check the math from Codex later.",
    ],
  },
  "mistral-and-opencode": {
    lead: "friends",
    intro: "Put the cast for each show on a shared list with help from Mistral Vibe. A friend can use OpenCode to fix the website before it names the wrong actor.",
    mine: {
      title: "Rose designed the poster",
      format: "tasks",
      items: ["Rename just the color called Rose", "Keep the designer’s name on the poster"],
      prompts: [
        "Our design app lists three colors, Rose, Dusty Rose and Rosewood. We’re changing the name of the first one to Coral. What should the list look like now?",
        "The poster uses the color Rose and says “Design by Rose”. Explain how to apply the new color name without changing the designer’s name.",
      ],
      result: "The colors are now Coral, Dusty Rose and Rosewood. Change Rose to Coral only in the color menu and leave “Design by Rose” on the poster.",
    },
    friends: {
      title: "The weekend cast for Finch",
      format: "research",
      items: ["Who plays Finch at each show?", "How can we make the cast announcement clear?"],
      prompts: [
        "Bea plays Finch, but Jo fills in on Saturday night. List who plays Finch on Saturday afternoon, Saturday night and Sunday night.",
        "Check “Jo plays Finch this weekend” against those three shows. Write a clearer line for the website in 14 words or fewer. Name both actors.",
      ],
      result: "Bea plays Finch on Saturday afternoon and Sunday night. The website can say “Jo plays Finch Saturday night. Bea plays Finch at both other shows.”",
    },
    faq: [
      "Does my friend have to join my Mistral Vibe workspace to check the cast?",
      "No. Add all three show times and the actors’ names to the shared list. Your friend can read it in a browser and paste the schedule into OpenCode if they can’t connect it.",
    ],
  },
  "hermes-and-jetbrains": {
    lead: "friends",
    intro: "Save audio tour numbers from Hermes Agent on your list. A friend can check for gaps in JetBrains AI Assistant and paste the answer into the list.",
    mine: {
      title: "Booking the studio printer",
      format: "research",
      items: ["Can I book the printer for noon?", "When can I start my last half hour?"],
      prompts: [
        "The printer is booked from 11 am to noon. The next person can start as soon as that booking ends. Can I take the noon to 1 pm slot?",
        "Use the same booking rule. The studio closes at 5 pm and I need 30 minutes to print. What’s the latest I can start and why won’t a 5 pm booking work?",
      ],
      result: "You can start at noon as soon as the first person finishes. For the last half hour, start at 4:30 pm. Starting at 5 would keep you there until 5:30.",
    },
    friends: {
      title: "A missing museum recording",
      format: "tasks",
      items: ["Match the signs to the recordings", "Choose a number for the missing recording"],
      prompts: [
        "Match museum stops 7, 8 and 9 with recordings 07, 08 and 10. Ignore the first zero. Which stop needs a recording and which recording needs a sign?",
        "Someone wants to call the missing recording 8. Check if that number is taken and give the new recording a two-digit number that matches its sign.",
      ],
      result: "Stop 9 has no recording and recording 10 has no sign. The player treats 8 and 08 as the same number, so call the new recording 09.",
    },
    faq: [
      "Can my friend add the missing number straight from JetBrains AI Assistant?",
      "We haven’t confirmed that JetBrains AI Assistant can open a private list from its settings. Ask your friend to copy the answer into ShareList so you can check it against the Hermes Agent notes.",
    ],
  },
  "instinct-and-kiro": {
    lead: "friends",
    intro: "Ask Instinct to shorten the directions to your studio. Paste the reply into a shared list so a friend can use Kiro to fit it on a two-line sign.",
    mine: {
      title: "When a gallery page looks empty",
      format: "tasks",
      items: ["Explain why there’s no art yet", "Help visitors clear a search"],
      prompts: [
        "A new online gallery hasn’t added its first print yet. Write a note in five words or fewer so visitors know why the page is empty.",
        "Change that note for a gallery with 80 prints when none match a visitor’s search. Write a two-word button label that helps visitors see all 80 again.",
      ],
      result: "A new gallery can say “No prints yet.” If the search came up empty, show “No matching prints” with a button that says “Clear search.”",
    },
    friends: {
      title: "Directions to the art studio",
      format: "tasks",
      items: ["Give directions from the elevator", "Fit the directions on the sign"],
      prompts: [
        "Help visitors find the blue studio door, the third door on the left after the elevator. Write directions that will still work if we repaint it.",
        "Fit those directions on two lines with up to 20 characters each, including spaces. Keep the elevator, which side to look on and which door to take.",
      ],
      result: "Use “After the elevator” on the first line and “Third door on left” on the second. Both lines take 18 characters, and the color of the door doesn’t matter.",
    },
    faq: [
      "What does my friend need to check the studio sign in Kiro?",
      "Paste the wording you like from Instinct into the sign task with the limit of 20 characters per line. If Kiro can’t open the list, your friend can copy those details from a browser.",
    ],
  },
  "chatgpt-and-zed": {
    lead: "mine",
    intro: "Ask ChatGPT for directions to the museum’s print room. Keep them on your list so you can use Zed Agent to check if they still make sense without a map.",
    mine: {
      title: "Finding the print room",
      format: "tasks",
      items: ["Describe the walk from the lobby", "Write directions for a phone screen"],
      prompts: [
        "Write one sentence that takes a visitor from the lobby past the fountain to the first door on the right. That’s the print room.",
        "On a phone, visitors see “Follow the dotted line to P” but no map. Use the route from the lobby to write short directions that name the room.",
      ],
      result: "Without a map, visitors can’t tell what P means. Try “From the lobby, walk past the fountain. The print room is the first door on your right.”",
    },
    friends: {
      title: "Keeping the artist’s signature in view",
      format: "research",
      items: ["Will a square photo cut off the signature?", "How can we show the whole photo in a square?"],
      prompts: [
        "A photo is 900 pixels wide and 600 tall. The signature is 40 pixels from the right. If we trim both sides equally to make a square, will we lose the signature?",
        "Keep the signature by shrinking the whole photo to fit a 300 by 300 pixel square. Keep its shape and center it. How much space will we have above and below it?",
      ],
      result: "Cutting 150 pixels off each side would lose the signature. Shrink the photo to 300 by 200 pixels and leave 50 pixels above and below it to show the whole thing.",
    },
    faq: [
      "Do I need a ChatGPT password for the Authorization box in Zed?",
      "Leave that box empty when you add the server. Zed Agent can then ask you to sign in through your browser. Check that you’ve picked the list with the museum directions.",
    ],
  },
  "cline-and-hark": {
    lead: "mine",
    intro: "Put your stencil plan from Cline on a list. Ask Hark how to keep the middle of the O in place, then paste the tip next to your plan.",
    mine: {
      title: "A paper stencil for BOAT",
      format: "research",
      items: ["How do I keep the letter centers in place?", "What if the O needs extra support?"],
      prompts: [
        "I’m cutting BOAT out of paper. B has two centers, O and A have one each and T has none. If I leave one strip to hold each center, how many strips do I need?",
        "The middle of the O is big. Leave a strip at the top and another at the bottom of the O. How many strips will each letter need now, and how many in all?",
      ],
      result: "Start with four strips. Giving the O extra support brings it to five in all, with two for B, two for O, one for A and none for T.",
    },
    friends: {
      title: "A slideshow that keeps your place",
      format: "tasks",
      items: ["Keep Clay on screen when a slide moves", "Pick the next slide if Clay goes away"],
      prompts: [
        "The slides are Ink, Clay and Glass. I’m on Clay when a title slide goes in at the start. Where does Clay move and how can the show keep it on screen?",
        "Now someone removes Clay. Show the next piece of art in its place. Which slide will I see, and where does it sit in the new order?",
      ],
      result: "Follow the name Clay as it moves from second to third. Once Clay goes away, Glass moves up to third and takes its place on screen.",
    },
    faq: [
      "Can my friend use Hark to check the slideshow I’m making in Cline?",
      "Yes. Give them the sample slide names and the order they appear in. They can paste that example into Hark and copy the answer onto the task without opening your project.",
    ],
  },
  "cline-and-github-copilot": {
    lead: "mine",
    intro: "Save the poster size from Cline on your list. Use GitHub Copilot in VS Code to check if the image leaves enough room to trim the edges.",
    mine: {
      title: "Extra room to trim a poster",
      format: "tasks",
      items: ["Leave space around all four edges", "Find the image size in pixels"],
      prompts: [
        "My poster should be 10 inches wide and 14 inches tall after I cut it out. Add an eighth of an inch to each edge for trimming. What size should I print?",
        "Use that full size at 300 pixels per inch. How wide and tall should the image be in pixels? Would an image of 3,000 by 4,200 pixels leave room to trim?",
      ],
      result: "Print at 10.25 by 14.25 inches. That takes 3,075 by 4,275 pixels. At 3,000 by 4,200 you’d have the exact poster size with no room to trim.",
    },
    friends: {
      title: "Repeated shows in the festival guide",
      format: "research",
      items: ["Which show did we list twice?", "Does a different stage count as another show?"],
      prompts: [
        "Our festival guide lists Tin Stars on the Dock stage three times, twice on Friday at 7 pm and once on Saturday at 7 pm. Which listing should we remove?",
        "Add Tin Stars at 7 pm on Friday on the Loft stage. How many shows do we have now? What should we check before deleting a repeat?",
      ],
      result: "Drop one Friday listing for the Dock. Keep Friday at the Loft and Saturday at the Dock for three shows in all. Check the title, day, time and stage before deleting anything.",
    },
    faq: [
      "I use GitHub Copilot in VS Code. Can Cline see my poster list too?",
      "Cline has its own setup. Open MCP Servers in Cline and choose Remote Servers. After you sign in, check that both apps can find the task with the poster size.",
    ],
  },
  "claude-code-and-devin": {
    lead: "mine",
    intro: "Save a note from Claude Code on your list about a crown scanned twice by mistake. Use Devin Desktop to check when another actor can borrow it.",
    mine: {
      title: "Borrowing the stage crown",
      format: "tasks",
      items: ["Catch a second scan of the same crown", "Lend the crown again after it comes back"],
      prompts: [
        "A stagehand scans a crown twice when an actor borrows it. Only one person can borrow it at a time. What should the scanner say the second time?",
        "The actor returns the crown and someone else borrows it. Count how many times people have borrowed it since the first scan and how many loans are still open.",
      ],
      result: "The second scan should say “Already checked out.” The crown came back and went out again, so two people have borrowed it and one still has it.",
    },
    friends: {
      title: "A backstage screen for the cast",
      format: "research",
      items: ["Which side will the chair be on?", "How can the cast read the label?"],
      prompts: [
        "A red chair sits on the left, a trunk in the middle and a lamp on the right. The cast sees a mirror image. What do they see from left to right?",
        "We want the word “Chair” above the chair on that screen. Should we add the word before or after we flip the picture? Explain where it goes and why.",
      ],
      result: "The cast sees the lamp, the trunk and then the chair. Flip the picture first and add “Chair” on the right so the letters don’t come out backward.",
    },
    faq: [
      "Why can’t my friend open the stage preview I made in Claude Code?",
      "A preview that runs on your own computer may only open there. Put the order of the props and the label on the list so your friend can check the scene in Devin Desktop.",
    ],
  },
  "grok-and-mistral": {
    lead: "mine",
    intro: "Save the gallery tour you planned with Grok on a shared list. If the group is late, ask Mistral Vibe which stop to cut so there’s time for questions.",
    mine: {
      title: "A gallery tour over lunch",
      format: "research",
      items: ["Will we have time for questions?", "What can we skip if we start ten minutes late?"],
      prompts: [
        "On a 35-minute tour, we spend 3 minutes on the welcome, 8 at each of three paintings and 2 on each of two walks. How long do we have for questions?",
        "We start 10 minutes late. Can we keep the welcome and all the time for questions if we walk straight from the first painting to the last in 2 minutes?",
      ],
      result: "We have four minutes for questions. Skip the middle painting and walk straight to the last one. That saves eight minutes of talking and two of walking, so we still finish on time.",
    },
    friends: {
      title: "Our table at the book fair",
      format: "shopping",
      items: ["Clear covers for 36 booklets", "Stands for six different booklets"],
      prompts: [
        "We need a clear cover for each of 36 booklets. A pack of 10 costs $3 and a pack of 20 costs $5.50. Find the cheapest mix and count the extras.",
        "Include the cost of the covers in our $22 budget. For six booklets, can we afford six stands at $2 each or two racks at $5 each that hold three apiece?",
      ],
      result: "Two packs of 20 cost $11 and leave four spare covers. Buy the two racks for $10 and we’ll have $1 left. The six stands would put us $1 over budget.",
    },
    faq: [
      "Can I check a price from Grok if my work account won’t let me connect Mistral Vibe?",
      "Yes. Copy the pack sizes and prices from the list into Mistral Vibe and add the total yourself. Your Vibe Work admin can help if you want to connect the list later.",
    ],
  },
  "copilot-studio-and-openclaw": {
    lead: "friends",
    intro: "Ask Copilot Studio to count art kits for a class. Save the count on your shared list so a friend can use OpenClaw to see what’s missing for 12 people.",
    mine: {
      title: "Museum passes and pottery tickets",
      format: "tasks",
      items: ["Tell a visitor what the day pass covers", "Explain how to visit the galleries after class"],
      prompts: [
        "A museum day pass covers only the galleries. A pottery ticket covers only the class. How would you answer a visitor who asks if their day pass covers pottery?",
        "Now a visitor has only the pottery ticket. Use the same rules to explain what they can do with it and what else they need to see the galleries after class.",
      ],
      result: "Your day pass covers the galleries. For pottery, you’ll need a class ticket. If you only have a class ticket, pick up a day pass to see the galleries afterward.",
    },
    friends: {
      title: "Art kits for the next class",
      format: "research",
      items: ["How many kits can we put together?", "What do we still need for 12 students?"],
      prompts: [
        "We have 12 boards, 21 pencils and 11 erasers. How many kits can we make with one board, two pencils and an eraser each? Include what’s left.",
        "Use the leftover supplies to finish a kit for each of 12 students. Each kit needs a board, two pencils and an eraser. What else should I bring?",
      ],
      result: "We can make ten kits. That leaves two boards, a pencil and an eraser. Bring three more pencils and one more eraser to finish the last two kits.",
    },
    faq: [
      "Can two museum volunteers share a computer to check the kit list?",
      "Set up a separate OpenClaw account for each volunteer first. Check which account Copilot Studio uses too. If you’re unsure who has access, copy just the supply counts and type the answer into the list.",
    ],
  },
  "goose-and-zed": {
    lead: "friends",
    intro: "Put the print and drawer sizes you checked with Goose on a shared list. A friend can ask Zed Agent if the print will still fit once it’s framed.",
    mine: {
      title: "Undoing a photo edit",
      format: "tasks",
      items: ["See what two taps on Undo leave behind", "Try a different edit before tapping Redo"],
      prompts: [
        "I made a photo brighter, cut off the edges and turned it black and white. What will it look like if I tap Undo twice? What would one tap on Redo bring back?",
        "I tap Undo twice and then turn the photo sideways. In this app a new change clears Redo. What will I see, and can I still redo the cut?",
      ],
      result: "Two taps on Undo leave a brighter color photo at full size. Redo would cut the edges again. If you turn it sideways first, it stays bright and full size and Redo is gone.",
    },
    friends: {
      title: "A drawer for an art print",
      format: "research",
      items: ["Will the print fit if we turn it sideways?", "Which drawer should we use once it’s framed?"],
      prompts: [
        "The print is 19 inches wide and 25 tall. Can we lay it sideways in a drawer that measures 26 by 20 inches inside? How much room is left?",
        "The frame adds one inch to each edge. Both drawers are deep enough. Will the print still fit in the first drawer or do we need the 28 by 22 inch one?",
      ],
      result: "The print fits sideways with one inch left in each direction. With the frame it measures 27 by 21 inches, so use the bigger drawer.",
    },
    faq: [
      "What can I do if Goose asks me to register before I can share my edits?",
      "You can type the three changes into your list in the order you made them. Your friend can ask Zed Agent what Undo should do without needing the photo or a Goose account.",
    ],
  },
  "cursor-and-hark": {
    lead: "mine",
    intro: "Ask Cursor how to draw a house without lifting your pen. Save the steps on your list, then paste in any changes Hark suggests.",
    mine: {
      title: "A house in one pen stroke",
      format: "research",
      items: ["Which corners should I start and end at?", "Can I draw the whole house without lifting my pen?"],
      prompts: [
        "Draw a house as a square with a triangle on top, sharing one side. I need to start and end where three lines meet. Which two corners are those?",
        "Start at one of those corners and give me the route in order. Draw all four sides of the square and both slopes of the roof with no gaps or repeated lines.",
      ],
      result: "Three lines meet at each top corner of the square. Start at the top left, go down, right, up, over the roof peak and back to the top left. Finish straight across to the top right.",
    },
    friends: {
      title: "A gallery label for six sails",
      format: "tasks",
      items: ["Check what the artist actually said", "Write a label that lets visitors decide"],
      prompts: [
        "The artist says six old sails hang side by side and you can see where they were sewn up. What does our draft add when it says “These sails mourn a lost harbor”?",
        "Write a label in under 25 words. Use only what the artist told us and ask a question about the stitching. Let visitors decide what the sails mean.",
      ],
      result: "The artist never mentioned a lost harbor. Try “Six old sails hang side by side. Can you follow the stitches where someone mended them?”",
    },
    faq: [
      "Does Hark need the drawing file I’m working on in Cursor?",
      "No. Paste a description of the square and roof into Hark and ask for the steps. We haven’t confirmed that Hark can connect to your list, so add the steps yourself.",
    ],
  },
  "goose-and-jetbrains": {
    lead: "friends",
    intro: "Save a print schedule from Goose on a shared list. A friend can ask JetBrains AI Assistant when the second group can print, then paste in the time.",
    mine: {
      title: "Arrow keys in a photo album",
      format: "tasks",
      items: ["Move down from the last photo in a row", "Make the Up key take me back"],
      prompts: [
        "My album shows photos 1 to 4 in the top row and 5 to 7 in the next. From photo 4, pressing Down picks the closest photo below. Which photo do I land on?",
        "If I press Up now, which photo is straight above me? Suggest a way for the album to remember where I started so Up brings me back to photo 4.",
      ],
      result: "Down lands on photo 7. Going straight up would land on photo 3. If the album remembers you started in the fourth column, Up can take you back to photo 4.",
    },
    friends: {
      title: "Two groups and one printing press",
      format: "research",
      items: ["When can we add the red ink?", "Can the other group print while our ink dries?"],
      prompts: [
        "We start printing in blue at 10 am. It takes 12 minutes to print and 20 minutes for the ink to dry. What’s the earliest we can print red over the blue?",
        "The other group can use our blue ink right away. Can they print for 15 minutes while our ink dries if we need 5 minutes afterward to switch to red? Give each group a start time.",
      ],
      result: "The other group can start at 10:12 and finish at 10:27. That gives us just enough time to change the ink and start printing in red at 10:32.",
    },
    faq: [
      "Goose can see the photo list. Why do I have to paste in the JetBrains answer?",
      "Each app needs its own sign-in. We haven’t confirmed that JetBrains AI Assistant can open a private list from its settings. Copy the photo numbers into the task yourself so both people can check them.",
    ],
  },
  "devin-and-instinct": {
    lead: "mine",
    intro: "Keep a note from Devin Desktop on your list while a poster prints. Once it’s ready, paste in a short pickup message from Instinct.",
    mine: {
      title: "When to pick up a poster",
      format: "tasks",
      items: ["Tell customers why they need to wait", "Let them know where to pick up the order"],
      prompts: [
        "A poster is done printing, but we still need to trim it and wrap it up. Write a short note so customers know to wait before coming in.",
        "Now the poster is wrapped and waiting at the front desk. Replace the first note with a pickup message under 45 characters that names the desk.",
      ],
      result: "First show “We’re trimming and wrapping your poster. Please wait.” Once it’s ready, change the note to “Pick up your poster at the front desk.”",
    },
    friends: {
      title: "Two Saturday shows",
      format: "tasks",
      items: ["Fix the time and room for the afternoon show", "Add a line for the evening show"],
      prompts: [
        "Our sign says “Saturday afternoon 3 pm, Hall A”. The show has moved to 4 pm in Hall B. Update the sign and keep the day and time of day.",
        "Add a line for the Saturday evening show, which is still at 8 pm in Hall A. Fit each show on one line of up to 30 characters. You can shorten Saturday.",
      ],
      result: "Use “Sat afternoon 4 pm, Hall B” on the first line and “Sat evening 8 pm, Hall A” on the second. The evening crowd can see their show hasn’t moved.",
    },
    faq: [
      "How can my friend help with the sign if they don’t use Devin Desktop?",
      "Put the two lines and the space limit on the list. Your friend can try the public wording in Instinct and paste their edit into the list. You can check how it looks in Devin Desktop.",
    ],
  },
  "github-copilot-and-instinct": {
    lead: "mine",
    intro: "Use GitHub Copilot in VS Code to fit a book title on two lines. Save it on your list and paste in a shorter subtitle from Instinct.",
    mine: {
      title: "A title for a tiny book",
      format: "research",
      items: ["Where should the title start a new line?", "Can we fit the subtitle too?"],
      prompts: [
        "Split “Pocket Atlas of Rain” over two lines of 12 characters each, counting spaces. How much can fit on the first line if we keep words whole?",
        "Does “Field Notes 2” fit on its own line under the title? Use the same limit. If it’s too long, suggest a shorter name for a notebook that keeps the number 2.",
      ],
      result: "“Pocket Atlas” fills the first line and “of Rain” goes on the next. “Field Notes 2” needs 13 characters. “Notebook 2” fits with two spaces to spare.",
    },
    friends: {
      title: "A play without spoilers",
      format: "tasks",
      items: ["Find the line that gives away the ending", "Turn the mystery into a question"],
      prompts: [
        "Our theater program says “A violin vanishes at rehearsal. The conductor hid it in the piano.” Which line gives away the ending, and which should we keep?",
        "Use the part we can keep to get people curious about the play. End with a question and stay under 15 words. Leave out who took the violin and where it went.",
      ],
      result: "Cut the second line because it gives away who took the violin and where it’s hidden. Try “A violin vanishes at rehearsal. Who took it?”",
    },
    faq: [
      "What should I give Instinct to check how the title fits?",
      "Copy just the title and the 12-character limit into Instinct. Paste the two lines into ShareList so you can check them with GitHub Copilot in VS Code.",
    ],
  },
  "claude-code-and-hermes": {
    lead: "friends",
    intro: "Hanging a mural with a friend? Save the order of the pieces from Claude Code on a shared list. Your friend can ask Hermes Agent which pieces go together.",
    mine: {
      title: "Timing a cartoon close-up",
      format: "research",
      items: ["Which picture starts the close-up?", "How long will the whole clip last?"],
      prompts: [
        "My cartoon plays 12 pictures per second, numbered from 0. The first scene lasts 2.5 seconds. Which picture ends it and which starts the close-up?",
        "The close-up adds 18 pictures and the title adds 12 more. With no breaks between scenes, how many seconds will the clip last? What number is on the last file?",
      ],
      result: "The first scene runs from picture 0 to 29 and the close-up starts at 30. All 60 pictures take five seconds to play. The last file is number 59.",
    },
    friends: {
      title: "Hanging a mural in twelve pieces",
      format: "tasks",
      items: ["Lay out the three rows", "Check what goes around piece 7"],
      prompts: [
        "Lay out mural pieces 1 to 12 in three rows of four. Start at the top left and count right across the top, left across the middle and right across the bottom.",
        "Use that layout to help a friend hang piece 7. Which pieces touch it at the top, bottom, left and right?",
      ],
      result: "From left to right, the rows read 1, 2, 3, 4 then 8, 7, 6, 5 then 9, 10, 11, 12. Piece 7 goes below 2 and above 10, with 8 on the left and 6 on the right.",
    },
    faq: [
      "What if I saved the layout with Claude Code but my friend can’t see it in Hermes Agent?",
      "Ask your friend to open the list in a browser first. If all three rows are there, they can copy the numbers into Hermes Agent and add the answer about piece 7 by hand.",
    ],
  },
} satisfies PairBatch;
