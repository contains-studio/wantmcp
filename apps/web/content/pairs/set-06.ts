import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "cursor-and-openclaw": {
    lead: "friends",
    intro: "Four books came in, but only three show up. Save the tag numbers from Cursor on a shared list so a friend can look for the mix-up in OpenClaw.",
    mine: {
      title: "Waiting for a library book",
      format: "tasks",
      items: ["Choose who gets the first copy", "Check who’s next when Jo gets back"],
      prompts: [
        "Jo, Lee and Kim signed up for a book in that order. While Jo’s away, the library offers the book to the next person. Jo keeps her spot for when she gets back. Who gets the first copy, and who’s still waiting?",
        "Jo gets back after the first person picks up the book. Use the names still in line to decide who gets the next copy and who has to wait.",
      ],
      result: "Lee gets the first copy while Jo is away. Jo still has her spot ahead of Kim, so she gets the next copy and Kim waits for the third.",
    },
    friends: {
      title: "Missing book at the swap",
      format: "research",
      items: ["How many different tag numbers did we scan?", "Which book needs a new tag?"],
      prompts: [
        "We scanned four books, one scan per book. The tag numbers were 14, 14, 19 and 15. Count the different numbers and tell us which one to look for.",
        "Both copies of Fern have tag 14, Moss has 19 and Pine has 15. We have a spare tag numbered 16. How can we give each book its own number?",
      ],
      result: "We scanned three different numbers because both copies of Fern had tag 14. Put tag 16 on one copy of Fern and scan that book again.",
    },
    faq: [
      "The setup link opens Cursor. How does my friend check the tags in OpenClaw?",
      "Your friend can open the list in a browser and copy the four tag numbers into OpenClaw. To try connecting the list, they can open Settings in OpenClaw, choose MCP and select Add server.",
    ],
  },
  "gemini-and-jetbrains": {
    lead: "mine",
    intro: "Put the chapter titles from Gemini CLI on a shared list. Check for missing words in JetBrains AI Assistant and copy any fixes back to the list.",
    mine: {
      title: "Split chapter titles",
      format: "tasks",
      items: ["Put chapter 8 back on one line", "Check where chapter 9 starts"],
      prompts: [
        "Our table of contents prints “8 A Field Guide” on one line and “to Small Bridges” on the next. Only numbered lines start chapters. Write the full title with its number.",
        "The next two lines are “9 Mill Towns” and “after Dark”. Use the same rule to show both chapters, with one complete title per line.",
      ],
      result: "Chapter 8 is “A Field Guide to Small Bridges”. The number 9 starts a new chapter called “Mill Towns after Dark”.",
    },
    friends: {
      title: "Two endings to one story",
      format: "research",
      items: ["Why do both choices open the same ending?", "How can readers get to the other ending?"],
      prompts: [
        "An ebook has endings called “Home!” and “Home?” The app ignores punctuation when it looks up a title and opens the first match. Explain what a reader sees.",
        "Keep “Home!” as the first choice. In the second ending, the hero takes a train home. Give it a new title and say where to put it so the link works.",
      ],
      result: "Both choices look like “Home” to the app, so readers always get the first ending. Call the second one “The Train Home” in both the menu and the chapter heading.",
    },
    faq: [
      "I signed in through Gemini CLI. Can JetBrains AI Assistant see my chapter list too?",
      "That sign-in covers Gemini CLI alone. We haven’t confirmed that JetBrains AI Assistant can open a private list. Paste the sample titles into the chat and add the corrected names to ShareList yourself.",
    ],
  },
  "codex-and-jetbrains": {
    lead: "friends",
    intro: "Ask Codex if a poem will fit at the bottom of a page. Save the line count on a shared list so a friend can check the next page in JetBrains AI Assistant.",
    mine: {
      title: "Copies on the library shelf",
      format: "tasks",
      items: ["Tell the two copies apart", "Count what’s on the shelf after a return"],
      prompts: [
        "The library has a hardback and a paperback of Tide by Kit Elm. Write a short shelf label for each so readers can tell which kind they’re getting.",
        "Use those labels to show the new counts. We had one hardback and no paperbacks on the shelf. Someone just returned a paperback.",
      ],
      result: "The shelf now has one copy of “Tide, hardback” and one of “Tide, paperback”. Readers can see they have a choice.",
    },
    friends: {
      title: "Where the poem starts",
      format: "research",
      items: ["Can we start the poem on page 9?", "How much space would page 10 have left?"],
      prompts: [
        "Page 9 has room for three more lines. The title takes one line and has to stay with at least three lines of the poem. Does it fit?",
        "Page 10 has room for 12 lines. If we start there, count how many lines we’ll have left after the title and all eight lines of the poem.",
      ],
      result: "We need four lines to start, so page 9 is one line short. On page 10, the title and poem take nine lines and leave three free.",
    },
    faq: [
      "Can my friend check whether the poem fits without reading it?",
      "Save the line counts and the rule about keeping the title with the poem on the task. Your friend can paste just those numbers and the rule into JetBrains AI Assistant, then type the answer into ShareList.",
    ],
  },
  "grok-bot-and-openclaw": {
    lead: "mine",
    intro: "Put the clues from Grok Bot on your book club’s shared list. Use OpenClaw to write a question that won’t spoil the ending for anyone on chapter four.",
    mine: {
      title: "Clues through chapter four",
      format: "tasks",
      items: ["Pick clues we can talk about", "Write a question for the group"],
      prompts: [
        "We’ve read through chapter four. There’s a wet coat in chapter two, a lost ticket in four and a confession in six. Which clues can we talk about now?",
        "Replace “Why did the driver confess?” with a question that uses both clues we can discuss. Don’t give away who did it.",
      ],
      result: "We can talk about the coat and the ticket. Ask “What could the wet coat have to do with the lost ticket?” and save the confession for later.",
    },
    friends: {
      title: "An afternoon at the print shop",
      format: "research",
      items: ["When should we leave the bookbinding room?", "Do we have time for the full interview?"],
      prompts: [
        "The printing show starts at 2:30. It takes eight minutes to walk there from the bookbinding room and five more to find seats. When do we need to leave?",
        "We get to the bookbinding room at 2:08. Can we listen to a 12-minute interview before we leave, or should we pick the seven-minute clip?",
      ],
      result: "Leave by 2:17. The full interview ends at 2:20, so pick the short clip. It ends at 2:15 and gives us two minutes to get ready to go.",
    },
    faq: [
      "Can my friend check the tour times if Grok Bot can’t save them?",
      "Yes. Add the show time to ShareList along with the eight-minute walk and five minutes to find seats. Your friend can copy those details into OpenClaw and add the plan in a browser if the app can’t post.",
    ],
  },
  "cline-and-copilot-studio": {
    lead: "mine",
    intro: "Save the Sunday library hours from Cline on one shared list. Check the reply in Copilot Studio before telling someone they can visit the map room.",
    mine: {
      title: "Sunday at the library",
      format: "tasks",
      items: ["Answer a question about Sunday hours", "Check if visitors can see the maps"],
      prompts: [
        "A visitor asks “Are you open on Sunday?” Mention both places in one sentence. The library is open from noon to 5 on Sundays, but the map room opens only on weekdays.",
        "The visitor wants to see the maps at 3 on Sunday. Use the room hours from the first answer to explain when they should come instead.",
      ],
      result: "The library is open Sunday from noon to 5, but the map room is closed. To see the maps, come on a weekday.",
    },
    friends: {
      title: "Waiting for seats at a reading",
      format: "research",
      items: ["Who gets the first two seats?", "Can we seat everyone when four more open up?"],
      prompts: [
        "Two seats open up for a group of three followed by two people who came alone. Skip any group that can’t fit but keep its spot in line. Who gets in and who waits?",
        "Two friends now join the back of the line. Four seats open up together. Use the same rule to tell us who gets in, who waits and how many seats stay empty.",
      ],
      result: "The two people who came alone get in first. When four seats open up, the group of three gets in. That leaves one seat, so the two friends wait.",
    },
    faq: [
      "I set up Cline. What should I check before adding the list to Copilot Studio?",
      "In Copilot Studio, open the agent’s Tools. Check which account it uses and who else can use it. If you can’t tell, keep the list private and copy the sample seat counts into the chat.",
    ],
  },
  "openclaw-and-perplexity": {
    lead: "mine",
    intro: "Use OpenClaw to check the dates on a bill and a newspaper. Put both on a shared list and ask Perplexity which date belongs on the museum sign.",
    mine: {
      title: "The date on the first issue",
      format: "research",
      items: ["What date goes on the museum sign?", "How can we explain the earlier date?"],
      prompts: [
        "The printer’s bill is dated May 2. The first issue of the Town Gazette says May 6 on the front. Explain both dates and pick one for the first issue.",
        "Write a museum sign under 25 words that explains both dates. Stick to what the bill and the front page tell us. We don’t know when the first copy sold.",
      ],
      result: "Use May 6 for the issue. The sign can say “The printer’s bill is dated May 2. The first Town Gazette has May 6 on its front page.”",
    },
    friends: {
      title: "Mailing the club magazine",
      format: "shopping",
      items: ["Envelopes for 32 magazines", "Stickers to seal the envelopes"],
      prompts: [
        "We need one envelope for each of 32 magazines. Packs of 10 cost $5 and packs of 20 cost $9. Find the lowest total, mixing packs if it helps.",
        "We also need one sticker for each of the 32 envelopes we’ll mail. A sheet of 12 costs $2. How much of our $25 will we have left after buying both supplies?",
      ],
      result: "Two packs of 20 envelopes cost $18. Three sheets of stickers cost $6. We’ll have eight envelopes, four stickers and $1 left.",
    },
    faq: [
      "Can a friend double-check the newspaper date if OpenClaw won’t open our list?",
      "Yes. Write down where you saw each date in ShareList. Your friend can read that note in a browser and ask Perplexity which date belongs on the sign without seeing your OpenClaw chat.",
    ],
  },
  "devin-and-opencode": {
    lead: "mine",
    intro: "Added music to an audiobook? Put the new start time from Devin Desktop on a shared list. Use OpenCode to check where the next chapter should start.",
    mine: {
      title: "Music before the first chapter",
      format: "tasks",
      items: ["Find the new start of chapter one", "Check the button for chapter two"],
      prompts: [
        "We added 25 seconds of music at the very start of an audiobook. Chapter one used to start 50 seconds in. Give its new start time in minutes and seconds.",
        "Chapter two used to start at 8:45. After we added the same 25 seconds of music, the chapter button jumps to 8:50. Where should it go, and how far off is it?",
      ],
      result: "Chapter one now starts at 1:15 and chapter two at 9:10. Tapping the chapter two button starts the audio 20 seconds too early.",
    },
    friends: {
      title: "Broken bookmarks for poems",
      format: "research",
      items: ["Why can’t readers get to the poems?", "Where should the old bookmarks take them?"],
      prompts: [
        "The old Verse page sends readers to Poems. The Poems page sends them to Verse. Describe what happens when someone opens a bookmark for Verse.",
        "The poems now live on a page called Poetry. How should we change both old pages so readers can use either bookmark and get there in one step?",
      ],
      result: "Readers keep going from Verse to Poems and back to Verse. Both old pages should send them straight to Poetry.",
    },
    faq: [
      "I saved the start time in OpenCode. Why can’t I find it in Devin Desktop?",
      "Open the task in ShareList to see if the time is there. If it is, check the connection in Devin Local under Customize, MCPs and This computer. You can also copy the start time into Devin Desktop.",
    ],
  },
  "codex-and-kiro": {
    lead: "friends",
    intro: "Someone tapped “Book” twice. Put the seat count from Codex on your shared list so a friend can use Kiro to check if there’s room for one more.",
    mine: {
      title: "A typo the author wants to keep",
      format: "tasks",
      items: ["Decide which typos to fix", "Check the line Jo reads out loud"],
      prompts: [
        "The author misspelled “the” as “teh” on purpose when Jo reads a card aloud. Write a rule for fixing that typo everywhere except inside the quotes.",
        "Apply that rule and count the changes in this passage. I found teh card. “It says teh moon,” said Jo. We kept teh original.",
      ],
      result: "Fix the two typos outside Jo’s words. The passage reads “I found the card. ‘It says teh moon,’ said Jo. We kept the original.”",
    },
    friends: {
      title: "Booking a reading room",
      format: "research",
      items: ["Did we book two seats or four?", "Is there room for another reader?"],
      prompts: [
        "We asked for two seats and tapped “Book” twice. Both replies show booking number 37. If each booking number counts once, how many seats did we take?",
        "The room has four seats. Besides our booking, one new reader asks for a seat. Can they join us, and how many seats will be left?",
      ],
      result: "Both replies show the same booking, so we took two seats. The new reader can join us, and we’ll still have one empty seat.",
    },
    faq: [
      "Can I check the typo in Kiro without copying my whole Codex chat?",
      "Put the short passage and the rule about quotes on one ShareList task. Ask Kiro to check just that task. If it can’t open the list, paste the passage and rule into Kiro yourself.",
    ],
  },
  "github-copilot-and-muse": {
    lead: "friends",
    intro: "Save button names from GitHub Copilot in VS Code on ShareList. A friend can ask Muse how to move a book up the list and paste back the answer.",
    mine: {
      title: "A book cover you can tap",
      format: "tasks",
      items: ["Tell readers what the cover opens", "Make sure readers hear the title once"],
      prompts: [
        "Tapping the cover of Blue Orchard opens the first few pages. Write a short link label that names the book and tells readers what they’ll get.",
        "The cover and your label share a link. The picture adds no new details, but a screen reader reads the title twice. What can we leave out so people hear it once?",
      ],
      result: "Use “Read a sample of Blue Orchard” as the link label. Since the cover adds no other details, leave its image description empty so the title plays just once.",
    },
    friends: {
      title: "What to read next",
      format: "research",
      items: ["How can we move a book without dragging it?", "What can we do with the first book?"],
      prompts: [
        "Readers want to move a book one spot higher or lower on a reading list. Suggest two button names, each at most ten characters including spaces.",
        "The books are Ash, Bay and Elm in that order. Use one of those buttons to put Bay first. Give the new order and say which button Bay can still use.",
      ],
      result: "Use “Move up” and “Move down”. Move Bay up once and the order is Bay, Ash, Elm. At the top, Bay only needs “Move down”.",
    },
    faq: [
      "Can I send the VS Code setup link to a friend who uses Muse?",
      "That link opens VS Code. We haven’t confirmed that Muse can open a private list. Your friend can copy the sample book titles and buttons into Muse, then paste the answer into ShareList.",
    ],
  },
  "jetbrains-and-wabi": {
    lead: "friends",
    intro: "Copy the chapter and page number from JetBrains AI Assistant to a shared list. A friend can open it in Wabi and add the page from their copy.",
    mine: {
      title: "Putting magazines in order",
      format: "tasks",
      items: ["Put the oldest issues first", "Find a spot for the special issue"],
      prompts: [
        "Our shelf has issues 1, 10, 11 and 2 of a magazine. Lower numbers came out first. Put them in order from oldest to newest.",
        "We found a special issue marked 2A. It came out just after issue 2. Show the order of all five magazines on the shelf now.",
      ],
      result: "Issue 2 goes right after issue 1. Once we add the special issue, the shelf should read 1, 2, 2A, 10, 11.",
    },
    friends: {
      title: "Finding our book club chapter",
      format: "research",
      items: ["Where does chapter six start in the old copy?", "What should we write on the club bookmark?"],
      prompts: [
        "My older book lists “The Bay” on page 70, “The Pier” on page 81 and “The Ship” on page 95. Which page should we turn to for chapter 6, “The Pier”?",
        "Chapter 6 starts on page 93 in the new copy. How many pages later is that? Write a bookmark with the chapter name and page numbers for both copies.",
      ],
      result: "Chapter 6 starts 12 pages later in the new copy. Label the bookmark “The Pier, chapter 6. Old copy p. 81, new copy p. 93.”",
    },
    faq: [
      "My friend uses Wabi. How do I add the page number I found in JetBrains AI Assistant?",
      "Open the shared question in a browser and type in the chapter name, page number and which copy you used. We’ve checked the Wabi connection, but we haven’t confirmed private list access in JetBrains AI Assistant.",
    ],
  },
  "copilot-studio-and-kiro": {
    lead: "mine",
    intro: "Put a book club packing list from Copilot Studio on ShareList. When the books come back, ask Kiro what’s missing before you lend them out again.",
    mine: {
      title: "Book club bags",
      format: "tasks",
      items: ["List what goes in each bag", "Check a bag with a loose bookmark"],
      prompts: [
        "Each book club bag needs six books and a guide with questions for the group. Write a short checklist for a helper who lends out only full bags.",
        "A bag comes back with six books and a bookmark. Use the checklist to tell the helper what’s missing and whether another club can borrow it yet.",
      ],
      result: "Each bag needs six books and the guide. This one has a bookmark, but the guide is missing. Hold the bag until the guide comes back.",
    },
    friends: {
      title: "Two readings called Harbor",
      format: "research",
      items: ["How can we tell which reading a guest wants?", "Where should the evening guest go?"],
      prompts: [
        "Two readings are called Harbor. List both options, poetry at noon in the Loft and stories at 7 pm in the Garden. What should we ask a guest who wants directions?",
        "The guest says “The one after dinner.” Pick the likely reading and ask the guest to confirm the time, place and kind of reading in one short question.",
      ],
      result: "Ask “Do you mean the noon poetry reading in the Loft or the 7 pm stories in the Garden?” If they say it’s after dinner, confirm “The 7 pm stories in the Garden?”",
    },
    faq: [
      "Can I let a Copilot Studio agent check our private book club list?",
      "First check which account the agent uses and who can ask it to open the list. If others could use your sign-in, leave the list disconnected. You can still try the sample bag in Copilot Studio and add the answer by hand.",
    ],
  },
  "grok-and-openclaw": {
    lead: "mine",
    intro: "Save a book sale sign from Grok on your shared list. Use OpenClaw to check what a shopper would pay for a mix of paperbacks and hardbacks.",
    mine: {
      title: "Prices at the book sale",
      format: "tasks",
      items: ["Write the paperback special", "Add up a stack of six books"],
      prompts: [
        "Make a two-line sale sign. Paperbacks are $2 each or three for $5. Hardbacks are $4 each and don’t count toward the deal.",
        "A shopper brings up five paperbacks and one hardback. Use the sign to find the best price and show how to explain it at the register.",
      ],
      result: "Paperbacks are $2 each or three for $5. Hardbacks are $4 each. This stack costs $13, with $5 for three paperbacks, $4 for the other two and $4 for the hardback.",
    },
    friends: {
      title: "A detective in the wrong place",
      format: "research",
      items: ["Which street is the witness on?", "Could the detective see the witness?"],
      prompts: [
        "A witness stands in a shop’s only doorway on the east side of the building. Mill Street runs along the east wall and King Street along the west. Which street does the door face?",
        "The detective is on King Street behind the shop, which has solid walls and no windows. Can the detective see the witness? Suggest a better place to stand.",
      ],
      result: "The door faces Mill Street. From King Street, the shop blocks the detective’s view. Put the detective across Mill Street from the door.",
    },
    faq: [
      "Why can’t I find Connect apps in Grok when I try to share the sale prices?",
      "Connect apps is in Grok Bot on desktop. For Grok on the web, open Connectors and choose New Connector, then Custom. If you can’t sign in, copy the prices to ShareList so a friend can check them in OpenClaw.",
    ],
  },
  "chatgpt-and-goose": {
    lead: "friends",
    intro: "Planning an open mic? Put the end time from ChatGPT on your shared list. A friend can use Goose to see if a shorter poem gives the host time to wrap up.",
    mine: {
      title: "The wrong ferry stop",
      format: "tasks",
      items: ["Write a note about the ferry stop", "Pick the copies that need the note"],
      prompts: [
        "The map on page 18 of Willow Walk says the ferry leaves from pier B. It should say pier D. Write a short note to tuck into the book.",
        "The first copies we printed say pier D, the second batch says pier B and the ebook says pier D. Which readers need the correction?",
      ],
      result: "Only the second batch needs the note. Write “On page 18, the ferry leaves from pier D. The map shows pier B by mistake.”",
    },
    friends: {
      title: "Time for all three poets",
      format: "research",
      items: ["Will the last poem end by 7?", "Can the host still thank everyone?"],
      prompts: [
        "We start at 6:40 pm and close at 7. The poems take six, eight and five minutes, with one minute between poets. What time will the last poem end?",
        "The middle poet can read for six minutes instead of eight. Keep both breaks and all three poets. How much time will the host have to thank everyone before 7?",
      ],
      result: "The last poem would end at 7:01. With the shorter middle poem, it ends at 6:59 and the host gets a minute to say thanks.",
    },
    faq: [
      "Can I check the note from ChatGPT if Goose asks for registration details I don’t have?",
      "Yes. Open the task in a browser to read the note. If Goose asks for details you don’t have, paste just the sample map labels into Goose and add your answer to ShareList yourself.",
    ],
  },
  "goose-and-muse": {
    lead: "mine",
    intro: "Put the birthday you checked in Goose on a shared list. Ask Muse if a line in your story gets the age right, then paste the fix back on the list.",
    mine: {
      title: "Nell’s birthday in the story",
      format: "research",
      items: ["How old is Nell at the reunion?", "Which line should we change?"],
      prompts: [
        "Nell turned ten on June 3, 1994. The family reunion in our story takes place on June 2, 1999. How old is she that day?",
        "At the reunion Nell says “I’m fifteen.” Her brother says “Your birthday is tomorrow.” Use the age you found to fix just one line.",
      ],
      result: "Nell is still fourteen. Her brother has the date right, so change Nell’s line to “I’ll be fifteen tomorrow.”",
    },
    friends: {
      title: "Labels for pocket guides",
      format: "tasks",
      items: ["Make short labels for Birds and Boats", "Mark the two copies of Birds"],
      prompts: [
        "There’s room for four letters or numbers on each book’s spine. Make labels for Birds and Boats using the first three letters in capitals. Leave the last spot free.",
        "We have an older and a newer version of Birds. Add 1 to the old label and 2 to the new one. Show all three labels, keeping Boats as it was.",
      ],
      result: "Birds starts with BIR and Boats gets BOA. Use BIR1 for the older Birds guide, BIR2 for the newer one and BOA for Boats.",
    },
    faq: [
      "Do I have to paste my whole story into Muse to check the birthday?",
      "Just give Muse the two made-up dates and the lines the characters say. We haven’t confirmed that Muse can read private lists. Copy the corrected line to ShareList so you can check it in Goose later.",
    ],
  },
  "goose-and-goose": {
    lead: "friends",
    intro: "You and a friend can each use Goose to check a new book index. Save the new page numbers on one shared list so your friend can add the photo page.",
    mine: {
      title: "The last two pages of our booklet",
      format: "tasks",
      items: ["Find the last page of the stories", "Make room for a thank-you and a drawing"],
      prompts: [
        "Our 32-page booklet opens with a title and welcome on pages 1 and 2. Four stories follow, each seven pages long. Where does the last story end?",
        "After the stories, we want a page to thank the printer and a drawing on the very last page. Can we fit both? Give each a page number.",
      ],
      result: "The stories take pages 3 through 30. That leaves page 31 to thank the printer and page 32 for the drawing.",
    },
    friends: {
      title: "Finding bridges in a guidebook",
      format: "research",
      items: ["Which pages mention bridges now?", "Where should the new photo go in the index?"],
      prompts: [
        "Our old guide mentioned bridges on pages 8, 20 and 22. We added four pages just before page 20. What are the three page numbers in the new guide?",
        "There’s also a new photo of a bridge on page 21. Write one line for the index that starts with “Bridges” and lists all four pages in order.",
      ],
      result: "Page 8 stays the same. Pages 20 and 22 become 24 and 26. With the photo, the index reads “Bridges, 8, 21, 24, 26.”",
    },
    faq: [
      "Do I need a second account to check the booklet in another Goose chat?",
      "Use your own account for both chats. If a friend checks the index, they join the list with their own account and set up Goose separately. Either of you can add page numbers in a browser.",
    ],
  },
  "grok-and-wabi": {
    lead: "friends",
    intro: "Ask Grok which books the whole club can borrow. Save the titles on a shared list so a friend can open it in Wabi and pick the shorter book.",
    mine: {
      title: "A stand for the book table",
      format: "shopping",
      items: ["Clear cover for the display book", "Stand wide enough for the cover"],
      prompts: [
        "Our book is 14 cm wide and 21 cm tall. Pick the smallest cover at least 1 cm wider and 1 cm taller. The sizes are 14 by 22, 15 by 22 and 17 by 24 cm.",
        "One stand has 14 cm between the sides and the other has 16 cm. Which holds the covered book flat? Center the book and give the space left on each side.",
      ],
      result: "Pick the 15 by 22 cm cover and the 16 cm stand. The covered book will have half a centimeter of space on each side.",
    },
    friends: {
      title: "A book everyone can borrow",
      format: "research",
      items: ["Which books have enough copies for five readers?", "Which of the tied books is shorter?"],
      prompts: [
        "All five of us need library copies at the same time. Six copies of Drift, four of Quarry and five of Plum are available. Which books can we choose from?",
        "Drift and Plum each got two votes and one person didn’t vote. We pick the shorter book in a tie. Which wins if Drift has 128 pages and Plum has 116?",
      ],
      result: "Drift and Plum both have enough copies. Plum wins the tie by 12 pages, and there’s one copy for each of us.",
    },
    faq: [
      "Do I need to give my friend a Grok key to open the book list in Wabi?",
      "No. Your friend can open Custom MCP in Wabi under Profile and Connectors, leave the optional key blank and sign in. If Grok can’t save the titles, add them to ShareList yourself.",
    ],
  },
  "hark-and-perplexity": {
    lead: "friends",
    intro: "Copy two print shop prices from Hark onto a shared list. A friend can use Perplexity to see if the cheaper shop can finish in time for your show.",
    mine: {
      title: "Did the bookshop move?",
      format: "research",
      items: ["Why does Oak Books have two addresses?", "What number should we put on the old map?"],
      prompts: [
        "Oak Books was at 7 Lane Row in the 1929 town guide and 19 Lane Row in the 1932 guide. The town changed number 7 to 19 in 1931. Did the shop have to move?",
        "We’re making a map of the town as it looked in 1930. Label the shop and add a note so someone with the 1932 guide can find it.",
      ],
      result: "The street number changed, so the shop could have stayed put. Label the map “Oak Books, 7 Lane Row” and add “The town changed 7 to 19 in 1931.”",
    },
    friends: {
      title: "Newsletter photos for the show",
      format: "research",
      items: ["Who can scan 60 photos in color for less?", "Can the cheaper shop finish by Thursday?"],
      prompts: [
        "Park Print charges $12 to scan 60 photos in black and white, plus $9 for color. River Copy charges $18 for 60 color scans. Find the cheaper color price.",
        "River Copy can finish Friday and Park Print can finish Wednesday. The show opens Thursday. Which shop should we pick, and how much extra will we pay?",
      ],
      result: "River Copy costs $18 but would finish a day late. Park Print can finish Wednesday for $21, so we’d pay $3 more to have the photos in time.",
    },
    faq: [
      "How can my friend check the prices without seeing my Hark chat?",
      "Copy the two sample offers into ShareList, including the extra charge for color. We haven’t confirmed that Hark can post to a private list. Your friend can use just the prices and dates in Perplexity.",
    ],
  },
  "claude-and-kiro": {
    lead: "friends",
    intro: "Put the star ratings from Claude on a shared list. A friend can ask Kiro how to count book reviews when readers skip the stars.",
    mine: {
      title: "A missing book in search",
      format: "tasks",
      items: ["Explain why Dunes didn’t show up", "Check what the Clear title button does"],
      prompts: [
        "A reader looks for Dunes under Travel. Travel has Coast and Peak, but Dunes is under Fiction. Write a short message that helps the reader find it.",
        "The reader taps “Clear title” and stays in Travel, which has Coast and Peak. Which books should appear now? Explain why Dunes is still missing.",
      ],
      result: "Tell the reader “Dunes is in Fiction. Try looking there.” Clearing the title keeps Travel open, so Coast and Peak should appear.",
    },
    friends: {
      title: "Book reviews without stars",
      format: "research",
      items: ["Does a review without stars change the average?", "What if nobody gave the book a star rating?"],
      prompts: [
        "One reader gave a book four stars and another gave it five. A third wrote a review but skipped the stars. Find the average using only the two ratings.",
        "Another book has two reviews and both readers skipped the stars. Use the same rule to suggest what we should show beside the title.",
      ],
      result: "The first book gets 4.5 stars. For the second, say “2 reviews, no star ratings yet” and leave the average blank.",
    },
    faq: [
      "Will Kiro see the book titles as soon as I add them in Claude?",
      "Save the titles on the task first. Kiro needs its own connection to that list. If sign-in doesn’t work, paste the sample titles and the sections they belong to into Kiro yourself.",
    ],
  },
} satisfies PairBatch;
