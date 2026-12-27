import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "devin-and-grok": {
    lead: "friends",
    intro: "The waitlist notice sounds like a promise of a seat. Use Devin Desktop to spot the confusing line. Save it on a list for a friend to rewrite with Grok.",
    mine: {
      title: "My gallery keeps switching to Popular",
      format: "tasks",
      items: ["Show how the photo order changes", "Try the Back button from Help"],
      prompts: [
        "Write down what I did so someone else can try it. I chose Newest in my photo gallery, opened a photo and tapped Back. Now the gallery shows Popular again.",
        "I can also open Help from the gallery. How can I use that page to check if the order only changes when I come back from a photo?",
      ],
      result: "Choose Newest, open a photo and tap Back. It switches to Popular. Choose Newest again, open Help and go back. If it still says Newest, the photo page looks like the problem.",
    },
    friends: {
      title: "Waitlist or confirmed seat?",
      format: "research",
      items: ["Why might a guest think they have a seat?", "What should we tell guests before they leave home?"],
      prompts: [
        "An event app says “You’re in!” at the top and “First on the waitlist” in small print. What might a guest get wrong if they only read the big print?",
        "Our guest is first on the waitlist. We’ll confirm a seat before they travel. Write a heading of six words or fewer and tell them when to leave home.",
      ],
      result: "“You’re in!” makes it sound like you have a seat. Try “You’re first on the waitlist. Please wait until we confirm your seat before you head out.”",
    },
    faq: ["I added ShareList in Grok. Why can’t I see the waitlist notes?", "In Grok, open Connectors, choose New Connector and then Custom. Check for a sign-in option. We haven’t tested sign-in or posting there. You can paste the sample wording into Grok and add its reply to the list yourself."],
  },
  "cline-and-goose": {
    lead: "mine",
    intro: "Two beach photos have the same file name. Save short descriptions from Cline on a list, then ask Goose for names you’ll recognize next year.",
    mine: {
      title: "Two photos called beach.jpg",
      format: "tasks",
      items: ["Tell the beach photos apart", "Suggest a name for each photo"],
      prompts: [
        "I have two photos called beach.jpg in separate folders. One shows a red kite at the beach in May. The other shows a sandcastle there in July. What details set them apart?",
        "Suggest a different file name for each photo using the month and what’s in the picture. Keep the .jpg ending. Just show me the names.",
      ],
      result: "Look for the red kite in May and the sandcastle in July. I’d call the photos May-red-kite.jpg and July-sandcastle.jpg.",
    },
    friends: {
      title: "Missing picnic photos",
      format: "tasks",
      items: ["Find the right month for the picnic photos", "Write a tip for the family album"],
      prompts: [
        "Our album groups photos by the day we took them. We added our June 8 picnic photos on July 2. Why can’t the family find them under July?",
        "Write a one-line tip for the album that tells everyone where to look for the picnic and why. Mention both dates.",
      ],
      result: "The album sorts by date taken. Try “Look under June 8, the day of the picnic, even though we added the photos on July 2.”",
    },
    faq: ["Does the Goose setup link add ShareList to Cline too?", "No. The link opens Goose Desktop. In Cline, add ShareList under Remote Servers, then look for Authenticate under Configure. We haven’t tested either app with ShareList yet."],
  },
  "devin-and-goose": {
    lead: "friends",
    intro: "Is the school play running long? Save the times from Devin Desktop on a shared list so a friend can check the printed schedule with Goose.",
    mine: {
      title: "Two maps on my laptop",
      format: "research",
      items: ["Will the park map stay zoomed out?", "How can I tell if Reset Zoom changed both maps?"],
      prompts: [
        "I want a close look at my street and a wide view of the park in separate windows. Each map keeps its own zoom. The park is at 80%. If I zoom the street to 200%, what should each window show?",
        "I click Reset Zoom on the park map. It should set just that map to 100%. What numbers should I see, and what would show that both maps changed?",
      ],
      result: "The street should be at 200% and the park at 80%. After Reset Zoom, the park should show 100%. If the street drops to 100% too, the button changed both maps.",
    },
    friends: {
      title: "Six minutes for the school play",
      format: "tasks",
      items: ["Time each part of the show", "Find the mistake on the printed schedule"],
      prompts: [
        "Our six-minute show starts with a song. The skit starts 1 minute 30 seconds in. We take our bows at 5 minutes 15 seconds. How long does each part last?",
        "Our schedule allows 1 minute 30 seconds for the song, 5 minutes 15 seconds for the skit and 45 seconds for bows. Which time is wrong, and why?",
      ],
      result: "The song takes 1 minute 30 seconds, the skit 3 minutes 45 seconds and the bows 45 seconds. Someone used the time the bows start for the length of the skit.",
    },
    faq: ["What should I save so a friend can check the play schedule in Goose?", "Put the length of each part on the list. Your friend can copy those three times into Goose along with the printed schedule. They don’t need your whole Devin Desktop chat."],
  },
  "cline-and-perplexity": {
    lead: "friends",
    intro: "Use Cline to pick a trail map that prints well in black and white. Save your pick on a shared list so a friend can write directions with Perplexity.",
    mine: {
      title: "A poster that fits the website",
      format: "research",
      items: ["Which poster can I upload?", "Can I use a file that’s exactly 200 KB?"],
      prompts: [
        "My website takes images at least 900 pixels wide and up to 200 KB in size. My blue poster is 960 pixels wide and 180 KB. My red one is 800 pixels wide and 140 KB. Which fits and why?",
        "I saved three copies of the poster that fits. They’re all 960 pixels wide. The files are 199 KB, 200 KB and 201 KB. Which will the site accept?",
      ],
      result: "Use the blue poster. The red one is too narrow. The site takes files up to and including 200 KB, so 199 and 200 KB both work. Only 201 KB is too big.",
    },
    friends: {
      title: "A trail map without color",
      format: "tasks",
      items: ["Pick marks that still show up on paper", "Explain how to get to the lake"],
      prompts: [
        "We have two trail maps to print in black and white. One uses red and green lines that print the same shade of gray. The other uses dots for the lake and dashes for the hill. Which should we print?",
        "Write one sentence for hikers using that map. At the fork, the dashed path turns left and the dotted path crosses a bridge. Send them toward the lake.",
      ],
      result: "Print the map with dots and dashes so people can tell the paths apart. Tell hikers “At the fork, follow the dotted path across the bridge to the lake.”",
    },
    faq: ["How do I check if Perplexity can see my trail map idea from Cline?", "Look for ShareList under Plugins in Perplexity, then try opening the list by name. We haven’t tested either app with ShareList. If the list won’t open, paste the map idea into Perplexity and add the directions yourself."],
  },
  "mistral-and-wabi": {
    lead: "mine",
    intro: "Draft a sign in Mistral Vibe and save it on your list. Open the list in Wabi to check if the first line tells guests which gate to use.",
    mine: {
      title: "Use the garden gate today",
      format: "tasks",
      items: ["Write a sign for the front steps", "Put the new entrance on the first line"],
      prompts: [
        "Write a short sign for visitors. The front steps are closed today. Everyone should use the garden gate. Doors still open at noon.",
        "The first line of the sign fits 20 letters and spaces. Tell people where to go on that line. Put what’s closed and when doors open on the second line.",
      ],
      result: "“Use the garden gate” fits in 19 letters and spaces. Under it, write “Front steps closed today. Doors open at noon.”",
    },
    friends: {
      title: "Picking up photo booth prints",
      format: "research",
      items: ["Which ticket is easier to call out?", "How will guests know which booth to visit?"],
      prompts: [
        "We call out tickets when photos are ready. Guests have to repeat what they heard in a noisy hall. Which is easier to say back, “B8B” or “Moon 8”? Why?",
        "The blue booth and gold booth each gave out that same ticket. Write what each booth should call so guests go to the right place.",
      ],
      result: "“Moon 8” gives people a whole word and a number to listen for. Call “Blue booth, Moon 8!” at one end of the hall and “Gold booth, Moon 8!” at the other.",
    },
    faq: ["Can I check the sign in Wabi if I can’t add ShareList in Mistral Vibe?", "Yes. Paste the sign into your list in a browser and open it in Wabi. In Vibe Work on the web, an admin can add ShareList under Connectors. We haven’t tested that sign-in yet."],
  },
  "kiro-and-kiro": {
    lead: "friends",
    intro: "The scoreboard cuts off long team names. You and a friend can use separate Kiro chats to try shorter names and keep the ones that fit on one list.",
    mine: {
      title: "Search without a mouse",
      format: "tasks",
      items: ["Find the Next button with Tab", "Go back to writing with the keyboard"],
      prompts: [
        "I’m typing in a search box. Tab takes me to Previous, then Next, then Close. How many times do I press Tab to reach Next, and what do I pass?",
        "From that button, Shift and Tab together take me back one step. Escape closes search. How do I get back to the search box first, then return to my document?",
      ],
      result: "Press Tab once for Previous and again for Next. Hold Shift and press Tab twice to get back to the search box. Press Escape to keep writing.",
    },
    friends: {
      title: "Team names on the scoreboard",
      format: "research",
      items: ["Which teams look the same on the board?", "How can we make all three names fit?"],
      prompts: [
        "The scoreboard shows the first nine letters and spaces of each team name. What will fans see for Northside Foxes, Northside Owls and East Bees? Which two will they mix up?",
        "Fit Northside Foxes, Northside Owls and East Bees into nine characters each. Keep each animal’s full name and at least the first letter of its neighborhood.",
      ],
      result: "The Foxes and Owls both show up as “Northside”. Use “N Foxes” and “N Owls” so fans can tell them apart. “East Bees” already fits.",
    },
    faq: ["Does my friend need to see my Kiro chat to help with the scoreboard?", "No. Save the full team names and the limit of nine letters and spaces on the list. Once your friend joins, they can use their own Kiro chat. If Kiro can’t open the list, they can paste in the names and add their picks by hand."],
  },
  "devin-and-github-copilot": {
    lead: "friends",
    intro: "Plan a party playlist in Devin Desktop. Save the song order on a shared list so a friend can use GitHub Copilot in VS Code to check what plays last.",
    mine: {
      title: "A late chapter change in my podcast",
      format: "tasks",
      items: ["Check when the demo starts", "Explain why the chapter changes late"],
      prompts: [
        "My podcast app shows the current chapter on screen. My first chapter is Intro. The next one, Demo, starts 45 seconds in. Which name should I see at 44, 45 and 46 seconds?",
        "The app waits until more than 45 seconds have passed to show Demo. Which of those three times will be wrong? Say when the app should switch instead.",
      ],
      result: "At 44 seconds you should see Intro. At 45 and 46 you should see Demo. The app still says Intro at 45 seconds, so have it switch right at 45.",
    },
    friends: {
      title: "Last song at the party",
      format: "tasks",
      items: ["Put Run just before the last song", "Check the order in the music app"],
      prompts: [
        "Our party playlist starts with Fog, then Run, Kite and Bell. We want Run just before Bell. Write out the new order if we move only Run.",
        "The music app now shows Fog, Kite, Bell, Run. Which song would close the party? Tell us how to fix the order with one move so Bell plays last.",
      ],
      result: "We want Fog, Kite, Run, Bell. The app would play Run last. Drag Run up one spot, between Kite and Bell, so the party ends with Bell.",
    },
    faq: ["Should I send my friend my Devin Desktop settings to check the songs?", "No. Share the list with the song order. Your friend can set up GitHub Copilot in VS Code for their own account. If it can’t open the list, they can paste the four titles into their chat and add the fix by hand."],
  },
  "jetbrains-and-opencode": {
    lead: "mine",
    intro: "Why did a poster print with half a title? Paste the answer from JetBrains AI Assistant onto your list. Use OpenCode to write a tip for the order form.",
    mine: {
      title: "The poster should say Blue Moon",
      format: "tasks",
      items: ["Find out why Moon is missing", "Write a tip for the order form"],
      prompts: [
        "A poster form prints only what’s in Title. Someone put Blue in Title and Moon in Notes. What will the poster say? Where should they put both words?",
        "Turn that fix into a short tip under Title. Use Blue Moon as the example and explain what happens to anything typed in Notes.",
      ],
      result: "Only Blue would print. Try “Put the full title here, like Blue Moon. Anything in Notes stays off the poster.”",
    },
    friends: {
      title: "Fewer names for the same stickers",
      format: "research",
      items: ["Why is Ocean in our sticker menu twice?", "Which sticker names should we keep?"],
      prompts: [
        "Our sticker menu lists Ocean, ocean, Blue sky and Blue-sky. It treats capital and small letters as different. Which names would combine if we ignored that difference? How many would be left?",
        "We also want a dash to count as a space. Show the final menu with one name for each set of stickers. Start each name with a capital and use spaces.",
      ],
      result: "Ocean and ocean become one name, leaving three. Count a dash as a space too and you’re down to two choices, Ocean and Blue sky.",
    },
    faq: ["Can JetBrains AI Assistant see the poster tip I saved with OpenCode?", "We couldn’t confirm that JetBrains AI Assistant can open your private list. Copy just the sample tip into your chat. Check the new wording and paste it onto the task yourself."],
  },
  "devin-and-mistral": {
    lead: "mine",
    intro: "Did your notes app save milk or just bread? Put the answer from Devin Desktop on your list. Ask Mistral Vibe when to show “Saved”.",
    mine: {
      title: "Did my grocery note save?",
      format: "research",
      items: ["Which groceries did the app save?", "When should the note say Saved?"],
      prompts: [
        "I typed bread in a note and tapped Save. While I waited, I added milk. The app says it saved the first version and hasn’t started saving the new one. What’s on my screen and what’s saved?",
        "Pick a message for the note right now, while it saves the new version and once it finishes. Use “Saved”, “Saving” or “Unsaved changes” each time.",
      ],
      result: "I can see bread and milk, but only bread is saved. Show “Unsaved changes” for now, “Saving” while the app saves milk and “Saved” once it’s done.",
    },
    friends: {
      title: "Four drawings for the class album",
      format: "tasks",
      items: ["Fix the message after adding one drawing", "Name a button to try adding the rest"],
      prompts: [
        "Our class album says “1 drawings added”. Fix that line and show how it should read if all four drawings make it into the album.",
        "This time only one of the four drawings made it. Say how many we added and how many are missing. Name a button that lets us try again with just the missing drawings.",
      ],
      result: "Use “1 drawing added” or “4 drawings added”. If only one makes it, say “1 drawing added. 3 still missing.” Call the button “Try those 3 again”.",
    },
    faq: ["I used Le Chat. Where can I add ShareList to check the grocery note?", "Le Chat is now Mistral Vibe. In Vibe Work on the web, an admin can add ShareList under Connectors. If you can’t sign in, copy the bread and milk example into your chat and paste the answer onto the list."],
  },
  "hermes-and-wabi": {
    lead: "mine",
    intro: "Will your reading app work on a train with no signal? Put ideas from Hermes Agent on a list and open it in Wabi to plan a quick test before you leave.",
    mine: {
      title: "Reading on the train",
      format: "tasks",
      items: ["Pick two things to try without a signal", "Check if I can pick up where I left off"],
      prompts: [
        "My reading app saves stories, remembers where I stopped and shows what’s popular right now. Which two can I check on a train with no signal?",
        "I saved a story at home. Give me a quick way to try both features on the train. I’ll stop at the seventh paragraph and close the story.",
      ],
      result: "Try the saved story and the bookmark. With no signal, open the story, read to paragraph seven and close it. Open it again to see if it goes straight back to that paragraph.",
    },
    friends: {
      title: "Two comics with the same title",
      format: "research",
      items: ["Which file name hides the title?", "How can we tell the two comics apart?"],
      prompts: [
        "Our school magazine gets a lot of files. Each name should give the title and type of work, like River-poem.pdf. A comic called Moss came in as final.pdf. Which name needs a fix and what should it be?",
        "Another comic called Moss just came in. The artists have numbers 12 and 34. Give each file its own name using those numbers. Keep the title first so both comics stay together.",
      ],
      result: "Change final.pdf to Moss-comic.pdf. When there are two, use Moss-comic-12.pdf and Moss-comic-34.pdf so you can pick the right one at a glance.",
    },
    faq: ["Do I paste the sign-in link from Hermes Agent into Wabi?", "No. Open that link in your own browser and check which list you’re sharing. In Wabi, open Custom MCP under Connectors. Paste the ShareList server address there and leave the optional key blank."],
  },
  "claude-and-zed": {
    lead: "mine",
    intro: "A menu in your book app has a new name. Keep the edits to your guide on one list. Draft the first change in Claude and check the next line in Zed Agent.",
    mine: {
      title: "A new name for the book menu",
      format: "tasks",
      items: ["Update the steps for adding a book", "Check which use of Library should change"],
      prompts: [
        "The Library menu is now called Collection. The Import button is the same. How should I update “Open Library and choose Import to add a book” in my guide?",
        "The next line says “If your Library is empty, open Library and choose Import.” Fix the menu name here too. The shelf is still called Library.",
      ],
      result: "The first line becomes “Open Collection and choose Import to add a book.” Keep the shelf name in “If your Library is empty, open Collection and choose Import.”",
    },
    friends: {
      title: "Who plays the last song?",
      format: "research",
      items: ["Which band plays the encore?", "What should we put on the last line of the program?"],
      prompts: [
        "Our concert program lists the songs under each band. The Pines play Rise. The next heading is The Oaks, followed by Drift and Encore. Which band plays what?",
        "A friend wants to share just the last line, which says “Encore”. Rewrite it in under 30 letters and spaces so anyone reading that line knows who plays it.",
      ],
      result: "The Pines play Rise. The Oaks play Drift and the encore. Change the last line to “Encore by The Oaks” so it makes sense on its own.",
    },
    faq: ["Should I put my Claude sign-in details in the Authorization box in Zed?", "No. Leave Authorization empty when you add ShareList for Zed Agent. That lets Zed ask you to sign in. We haven’t tested this step with Zed yet. You can always paste the sample guide into your chat."],
  },
  "kiro-and-perplexity": {
    lead: "mine",
    intro: "Moving recipes to a new app? Save a plan from Kiro on your list. Use Perplexity to check if your notes and star ratings will come along.",
    mine: {
      title: "Keep my notes when I move recipes",
      format: "research",
      items: ["Which copy keeps my recipe notes?", "What should I check on my pear tart recipe?"],
      prompts: [
        "I can save a copy of my recipes in two ways. One keeps names, photos and ratings. The other keeps names, notes and ratings. I want to keep the notes I wrote about ingredients. Which should I pick?",
        "My pear tart has five stars, a photo and the note “Use ripe pears”. With that choice, what should I check in the new app? What’s okay to lose?",
      ],
      result: "Pick the copy with notes and ratings. Look for Pear tart, five stars and “Use ripe pears” in the new app. The photo won’t come along with that choice.",
    },
    friends: {
      title: "Two captions at once",
      format: "tasks",
      items: ["Find where the captions overlap", "Check the switch from rain to wind"],
      prompts: [
        "A video shows the word Rain from 1 to 4 seconds and Wind from 3 to 6 seconds. We want one caption at a time. When do the words overlap? When should Rain end if Wind stays put?",
        "With that fix, the old word disappears as the new one appears. Which word should we see just before 3 seconds, right at 3 seconds and just after?",
      ],
      result: "Both words show from 3 to 4 seconds. End Rain at 3 seconds. You should see Rain just before the switch, then only Wind at 3 seconds and afterward.",
    },
    faq: ["Will the Kiro setup link bring over my recipe notes from Perplexity?", "No. The link starts setup in Kiro. Put your choice and the sample tart note on the list first. If either app can’t open the list, paste just those details into your chat. Keep the rest of your chat private."],
  },
  "jetbrains-and-mistral": {
    lead: "mine",
    intro: "Ask JetBrains AI Assistant why a game won’t take the name “Fog Cat”. Paste the answer onto your list and use Mistral Vibe to write a tip for players.",
    mine: {
      title: "Why can’t I use Fog Cat?",
      format: "tasks",
      items: ["Find the problem with Fog Cat", "Tell the player how to fix the name"],
      prompts: [
        "A game allows names with 4 to 12 letters or numbers and no spaces. Why did it turn down “Fog Cat”? Is the name too short?",
        "Replace “Invalid input” with a message that explains what went wrong. Suggest a name that keeps all six letters in the same order.",
      ],
      result: "Six letters fit the rule. The space is the problem. Try “Take the space out of your name. You could use FogCat.”",
    },
    friends: {
      title: "A puzzle hint without the answer",
      format: "research",
      items: ["Which clue gives the answer away?", "How can players ask for just a hint?"],
      prompts: [
        "A puzzle can show two lines. One says “Look at the first letter of each line.” The other says “The letters spell FROST.” Which is a hint and which gives the answer away?",
        "Both buttons now say “Show more”. Give each line its own button name of three words or fewer so a player who wants a hint can stop there.",
      ],
      result: "The first line is a hint. The second gives away FROST. Use “Show hint” for the first button and “Reveal answer” for the second.",
    },
    faq: ["How can we try the puzzle example if neither app opens our list?", "Paste the two sample clues into JetBrains AI Assistant and add its reply to the list by hand. A friend can copy that answer into Mistral Vibe and paste the button names back on the list."],
  },
  "chatgpt-and-devin": {
    lead: "friends",
    intro: "Put the tea and pasta times from ChatGPT on a shared list. A friend can use Devin Desktop to write one phone alert that covers both timers.",
    mine: {
      title: "Put a book back on my reading list",
      format: "tasks",
      items: ["Find the book’s old spot", "Check what happens if I add a book first"],
      prompts: [
        "My reading list starts with Oak, then Pond, then Iris. I took Pond off by mistake. If I tap Undo, which two books should it go between?",
        "Before I tap Undo, I add Fern at the top. Put Pond back between its old neighbors. What’s the full order now? Why would putting it second be wrong?",
      ],
      result: "Pond goes between Oak and Iris. With the new book, the order is Fern, Oak, Pond, Iris. Putting Pond second would move it ahead of Oak.",
    },
    friends: {
      title: "Kitchen timers on a silent phone",
      format: "research",
      items: ["Which timer has gone off after four minutes?", "What should the phone say about tea and pasta?"],
      prompts: [
        "We start an eight-minute pasta timer and a three-minute tea timer at the same time. Four minutes later, which one has finished? How much time is left on the other one?",
        "Write an alert we can read at a glance with the sound off. In ten words or fewer, say what’s ready and how much time is left on the other timer.",
      ],
      result: "The tea timer went off a minute ago and the pasta has four minutes left. The phone could say “Tea is ready. Pasta has 4 minutes left.”",
    },
    faq: ["Can I use the timer example if Devin Desktop can’t open ShareList?", "Yes. Save the times from ChatGPT on the list. A friend who’s joined can copy them into Devin Desktop, then paste the short alert back on the second question in a browser."],
  },
  "hark-and-jetbrains": {
    lead: "friends",
    intro: "An artist’s hand hides the eraser button. Paste a note from Hark on a shared list so a friend can suggest a fix with JetBrains AI Assistant.",
    mine: {
      title: "How do I stop the sound?",
      format: "research",
      items: ["Why is the Playing button confusing?", "What should the button say after I stop the sound?"],
      prompts: [
        "A sound plays over and over until I tap a button marked “Playing”. What does the label tell me? What might I still need to know before I tap it?",
        "Give the button a two-word name that tells me how to stop the sound. After it stops, what two words would tell me how to play it again?",
      ],
      result: "“Playing” tells me the sound is on. I can’t tell that tapping it will stop the sound. Show “Stop sound” while it plays and “Play sound” once it stops.",
    },
    friends: {
      title: "Drawing with my left hand",
      format: "tasks",
      items: ["Explain why the eraser is hard to find", "Make it easy to switch sides"],
      prompts: [
        "I draw on a tablet with my left hand. My palm rests on the left edge, right over the brush and eraser buttons. Sum up the problem for the person who made the app.",
        "Suggest a way for me to move the tools without moving my drawing. Let other people keep the buttons where they are. What choice would you give us?",
      ],
      result: "My left hand covers the brush and eraser. Let me choose the left or right side for the buttons. Leave the drawing where it is when I switch.",
    },
    faq: ["What should my friend paste into JetBrains AI Assistant from Hark?", "Just the note about the artist’s hand covering the buttons. We couldn’t confirm private list access for either app. Each of you can copy your own reply onto the list and leave the rest of your chat out."],
  },
  "opencode-and-perplexity": {
    lead: "friends",
    intro: "Why does a search for “pen” find an open box? Put the results from OpenCode on a shared list. A friend can ask Perplexity how to fix the search.",
    mine: {
      title: "Will the app stay in dark mode?",
      format: "research",
      items: ["Why do the two help pages disagree?", "How can I tell which setting the app uses?"],
      prompts: [
        "One help page says my reading app always uses my phone’s light or dark mode. Another says the choice I make in the app wins. When would those two tips give me different answers?",
        "My phone is in dark mode and I chose light mode in the app. What would I see if each tip were right? Why can’t I tell if both are set to dark?",
      ],
      result: "You’ll only see a difference when the settings disagree. The first page says you’ll see a dark screen and the second says light. If both settings are dark, either tip fits.",
    },
    friends: {
      title: "A pen search in the craft store",
      format: "tasks",
      items: ["Find out why an open box shows up", "Keep pencils in the search results"],
      prompts: [
        "We search for “pen” in a shop that sells a pen case, a pencil tin and an open box. What comes up if “pen” has to be a whole word? What if it can be any part of a word?",
        "We want both the pen case and the pencil tin, but the open box gets in the way. Where in a word should the shop look for “pen” to give us just those two results?",
      ],
      result: "The whole word finds only the pen case. Looking anywhere finds all three, even the “pen” in “open”. Match the start of a word to keep the pen case and pencil tin.",
    },
    faq: ["Do I have to send my friend my OpenCode chat to try the pen search?", "No. Put the search word, the three products and what came up on the list. Your friend can use just those details in Perplexity and add the new search rule to the same list."],
  },
  "jetbrains-and-muse": {
    lead: "mine",
    intro: "Paste a photo description from JetBrains AI Assistant onto your list. Use Muse to cut what the caption already says, then add the shorter version.",
    mine: {
      title: "A kite in the branches",
      format: "tasks",
      items: ["Describe the kite photo for someone who can’t see it", "Keep just the detail the caption leaves out"],
      prompts: [
        "Write one short sentence for someone who can’t see this photo. A yellow kite is caught in a bare tree above a row of rooftops. Stick to what’s in the picture.",
        "The caption right beside that sentence already says “A yellow kite above the rooftops”. Write a shorter line that adds what’s missing from the caption.",
      ],
      result: "Start with “A yellow kite is caught in a bare tree above the rooftops.” Next to the caption, use “The kite is caught in the branches of a bare tree.”",
    },
    friends: {
      title: "Two clay classes on Saturday",
      format: "research",
      items: ["Which classes sound the same out loud?", "How can a listener pick the afternoon class?"],
      prompts: [
        "Saturday’s classes are Clay at 10 am, Drawing at noon and Clay at 3 pm. A phone reads only the class names out loud. Which ones will be hard to tell apart?",
        "Write three short lines for the phone to read so someone can pick the right class. Give the class name first, then the day and time.",
      ],
      result: "Both clay classes sound the same. Try “Clay, Saturday at 10 am”, “Drawing, Saturday at noon” and “Clay, Saturday at 3 pm”.",
    },
    faq: ["Can Muse read the photo description straight from my list?", "We couldn’t confirm that Muse or JetBrains AI Assistant can open private lists. Paste the sample description and caption into Muse, then copy the shorter line back to the second task yourself."],
  },
  "copilot-studio-and-grok": {
    lead: "friends",
    intro: "Check the museum hours in Copilot Studio. Put what you know on a shared list so a friend can answer a question about lunch with help from Grok.",
    mine: {
      title: "A question at the library printer",
      format: "tasks",
      items: ["Find two ways to read the printer question", "Ask which number the visitor wants"],
      prompts: [
        "A library printer shows how many copies I picked and how many free copies I have left today. I ask the help bot “How many copies?” Which two numbers could I mean?",
        "Give the bot one short question to ask me so it can tell which number I want. Don’t start a print job.",
      ],
      result: "I could mean the copies I picked or the free ones I have left. Try “Do you mean copies for this job or free copies left today?”",
    },
    friends: {
      title: "Lunch at the museum café",
      format: "research",
      items: ["Which part of the museum is open at noon?", "Can we tell visitors the café will be open?"],
      prompts: [
        "The museum sign says “Gallery open Saturday from 10 am to 4 pm. Café hours vary.” What do we know for sure about the gallery and the café at noon on Saturday?",
        "A visitor asks “Can we eat there after we see the gallery?” Write a friendly reply using just the facts we have. Say what they should check before making plans.",
      ],
      result: "The gallery is open at noon. We don’t know about the café. Try “You can visit the gallery until 4 pm on Saturday. Please check the café’s hours before you count on lunch there.”",
    },
    faq: ["Can we try the museum question without sharing our sign-in details?", "Yes. Share the sample hours on the list. Check which account Copilot Studio uses before you give it access. We haven’t tested sign-in or posting in Grok, so your friend can paste the reply onto the list by hand."],
  },
} satisfies PairBatch;
