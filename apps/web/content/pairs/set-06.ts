import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "cursor-and-openclaw": {
    intro: "Save a library hold rule from Cursor on a ShareList task. Use the queue on that task to check in OpenClaw who gets the next copy.",
    mine: {
      title: "Paused library holds",
      format: "tasks",
      items: ["Pick the first borrower", "Work out who gets copy two"],
      prompts: [
        "Walk through a queue of A, B and C. A has paused their hold. Skip paused holds in place and remove each borrower who gets a copy.",
        "Resume A’s hold after the first pickup. Show the remaining queue just before a second copy arrives and pick its recipient.",
      ],
      result: "B gets the first copy. A keeps the original spot and comes back ahead of C in time for the second copy.",
    },
    friends: {
      title: "Book swap check-in",
      format: "research",
      items: ["How many copies came in?", "Which book needs a new tag?"],
      prompts: [
        "Count distinct tags in this scan log. The order was T4, T4, T9, T5. A volunteer counted four physical books.",
        "Compare the log with the table. Both copies of Fern carry T4, while Moss has T9 and Pine has T5. Suggest the smallest fix using spare tag T6.",
      ],
      result: "Three tags account for four books. Retag one copy of Fern with T6 and scan that copy again so each book has its own record.",
    },
    faq: [
      "Where does my friend add the book swap list in OpenClaw if the install link opens Cursor?",
      "Start from Settings in OpenClaw. Under MCP, choose Add server, then Streamable HTTP and OAuth. Try the sample queue first. The install link is for Cursor on a computer.",
    ],
  },
  "gemini-and-jetbrains": {
    intro: "Copy a chapter title from JetBrains AI Assistant to ShareList by hand. Use Gemini CLI to check a contents export that splits the title over two rows.",
    mine: {
      title: "Chapter export proof",
      format: "tasks",
      items: ["Rejoin a wrapped chapter title", "Protect the next chapter heading"],
      prompts: [
        "Rebuild a contents entry from two printed lines, “8 A Field Guide” and “to Small Bridges”. Only numbered lines start chapters. Join the title with one space.",
        "Continue with “9 Mill Towns” followed by “after Dark”. Show the two exported entries and explain why chapter 9 stays separate.",
      ],
      result: "The export has two rows, “8 A Field Guide to Small Bridges” and “9 Mill Towns after Dark”. The number 9 starts a new row. Each unnumbered line completes the title above it.",
    },
    friends: {
      title: "Two endings in one ebook",
      format: "research",
      items: ["Why do both links open the first ending?", "Which link should change?"],
      prompts: [
        "Derive link targets for chapters called Home! and Home? by lowercasing and removing punctuation. Explain the risk when the first match wins.",
        "Keep existing bookmarks to Home! working. Pick a different target for Home? using its chapter number, 12, and specify the contents edit.",
      ],
      result: "Both headings produce “home”. Keep that target for the first ending. Give chapter 12 the target “home-12” and update its contents link to match.",
    },
    faq: [
      "Will signing in through Gemini CLI let JetBrains AI Assistant read the chapter list?",
      "Gemini CLI sign-in applies to its own connection. We haven’t verified private sign-in in JetBrains AI Assistant. Copy the fictional chapter titles over yourself and enter the reviewed targets by hand.",
    ],
  },
  "codex-and-jetbrains": {
    intro: "Put a catalog example from Codex on a shared list. A friend can check it in JetBrains AI Assistant and enter the expected book matches by hand.",
    mine: {
      title: "Paperback or hardback",
      format: "tasks",
      items: ["Choose an edition identifier", "Count copies after a return"],
      prompts: [
        "Find the field that separates two editions of Tide by Kit Elm. The hardback carries edition H7 and the paperback carries P2.",
        "Use the chosen field to update available stock. Start with one H7 and no P2 copies, then return a paperback. Show both counts.",
      ],
      result: "Keep stock by edition code. The return brings P2 to one, while H7 stays at one. A single total of two would hide which binding is available.",
    },
    friends: {
      title: "Poem at the page break",
      format: "research",
      items: ["Can the poem start on page 9?", "What fits after the page turn?"],
      prompts: [
        "Check a print rule that keeps the title with the first three lines of verse. Page 9 has three lines free and the title takes one.",
        "Lay out the title and all eight lines of verse on the earliest page allowed. Page 10 holds twelve lines. Count the space left.",
      ],
      result: "Page 9 is one line short of the minimum. Start on page 10, where the title and eight lines of verse leave three lines free.",
    },
    faq: [
      "What should I take from a JetBrains layout review into Codex?",
      "Copy the line counts, the rule for keeping a title with its verse and the expected page into the task yourself. Ask Codex to check the boundary case where exactly four lines remain.",
    ],
  },
  "grok-bot-and-openclaw": {
    intro: "Keep a spoiler cutoff on a shared reading list. Draft a question in Grok Bot and check it against the chapter notes in OpenClaw.",
    mine: {
      title: "Mystery club discussion",
      format: "tasks",
      items: ["Draw the chapter four cutoff", "Rewrite the opening question"],
      prompts: [
        "Choose what readers can discuss after chapter four. A wet coat appears in chapter two, a lost ticket in four and the driver’s confession in six.",
        "Rewrite “Why did the driver confess?” using both clues allowed by the cutoff. Leave room for readers who disagree about the culprit.",
      ],
      result: "The coat and ticket are fair game. Open with “How might the wet coat and the lost ticket be connected?” and save the confession for next time.",
    },
    friends: {
      title: "The printer’s walking tour",
      format: "research",
      items: ["When must we leave the bindery?", "Can we hear the full interview?"],
      prompts: [
        "Work backward from a 2:30 print demonstration. Allow eight minutes to walk from the bindery and five to find seats.",
        "Fit a 12-minute recording into a bindery visit starting at 2:08. Compare the full version with a seven-minute excerpt before we leave.",
      ],
      result: "Leave by 2:17. The full interview would end at 2:20, so play the excerpt from 2:08 to 2:15 and allow two minutes to regroup.",
    },
    faq: [
      "Where do I start if our tour notes never appear in Grok Bot?",
      "Check Connect apps in Grok Bot on desktop and look for the Remote HTTPS connector. OpenClaw has its own sign-in. If either app can’t post, enter the departure time directly on the list.",
    ],
  },
  "cline-and-copilot-studio": {
    intro: "Use a ShareList task to compare an answer drafted in Copilot Studio with a library hours rule in Cline. Include the room and day in the example.",
    mine: {
      title: "Sunday at the library",
      format: "tasks",
      items: ["Draft the Sunday hours reply", "Check a request for the map room"],
      prompts: [
        "Answer “Are you open Sunday?” in one sentence. The library opens noon to five on Sundays and its map room opens only on weekdays.",
        "Check whether the reply could send someone to see maps at 3 pm Sunday. Give a direct answer to that visitor using the room schedule.",
      ],
      result: "The library opens Sunday from noon to five. For a map visit, the answer is “The map room is closed Sunday. Please visit on a weekday.”",
    },
    friends: {
      title: "Festival standby seats",
      format: "research",
      items: ["Who gets the first two seats?", "What changes when a row opens?"],
      prompts: [
        "Apply the standby rule to two open seats. A party of three is first, then two solo readers. Seat whole parties that fit and keep skipped parties in line.",
        "Continue from the remaining queue when four seats open together. A pair has just joined the back of the line. Count any seats still open.",
      ],
      result: "Both solo readers get in first. The party of three takes the next row, leaving a single seat. The new pair stays together on standby.",
    },
    faq: [
      "Does a Cline server entry configure the festival agent in Copilot Studio?",
      "Configure the agent separately in Copilot Studio under Tools. Check whose account it uses before connecting a private list. Use the sample party sizes in a browser if sign-in is unclear.",
    ],
  },
  "openclaw-and-perplexity": {
    intro: "Bring two dates from Perplexity to a shared research list. Use OpenClaw to check which one belongs in the caption for a local history exhibit.",
    mine: {
      title: "Dating the town gazette",
      format: "research",
      items: ["Which date belongs to the first issue?", "How should the exhibit describe the earlier date?"],
      prompts: [
        "Compare two records. A printer’s bill dated May 2 covers typesetting. The front page of issue one bears May 6. Pick a date for the issue label.",
        "Write a caption under 25 words using both records. Preserve what the bill proves and avoid guessing when readers first bought the paper.",
      ],
      result: "“The printer billed for typesetting on May 2. The first issue of the Town Gazette bears the date May 6.” Sales timing remains unknown.",
    },
    friends: {
      title: "Zine mailout supplies",
      format: "shopping",
      items: ["Envelopes for 32 zines", "Seals for the envelopes"],
      prompts: [
        "Choose the cheaper way to pack 32 zines individually. Envelope packs cost $5 for 10 or $9 for 20. You can mix sizes.",
        "Budget for one seal per mailed zine using sheets of 12 at $2 each. Check whether the chosen envelopes and seals fit a $25 supply budget.",
      ],
      result: "Two packs of 20 envelopes cost $18. Three sheets provide 36 seals for $6. The $24 order leaves eight envelopes, four seals and $1 to spare.",
    },
    faq: [
      "How can my friend check the Perplexity date if OpenClaw can’t open our list?",
      "Keep the bill date and the issue date beside their sources in ShareList. Your friend can read both in a browser, check the public caption in OpenClaw and add any correction by hand.",
    ],
  },
  "devin-and-opencode": {
    intro: "Move an audiobook timing check from Devin Desktop to OpenCode on a shared list. Save the original cue so a second editor can spot any drift.",
    mine: {
      title: "Audiobook opening music",
      format: "tasks",
      items: ["Shift the first chapter cue", "Locate the stale timestamp"],
      prompts: [
        "Add a 25-second musical introduction ahead of the whole recording. Chapter one used to begin at 0:50. Give its new cue in minutes and seconds.",
        "Apply the same edit to chapter two, originally at 8:45. An export now puts chapter two at 8:50. State how far the jump misses the chapter.",
      ],
      result: "Chapter one moves to 1:15 and chapter two to 9:10. The exported chapter two button would start playback 20 seconds too early.",
    },
    friends: {
      title: "Press archive redirects",
      format: "research",
      items: ["Why does the old poetry link loop?", "Where should the two old paths lead?"],
      prompts: [
        "Trace a visit to Verse when Verse redirects to Poems and Poems redirects to Verse. Stop at the first repeated page.",
        "Sketch the two replacement redirects if the collection now lives on a page called Poetry. Give each old bookmark a route with exactly one hop.",
      ],
      result: "The request comes back to Verse after two redirects. Point both Verse and Poems straight to Poetry to preserve both sets of bookmarks.",
    },
    faq: [
      "OpenCode shows a connection. Why is the timing task missing from Devin Desktop?",
      "OpenCode reports its own status. In Devin Local, look under Customize, MCPs and This computer, then refresh and check sign-in. If the task stays hidden, carry over the original cue by hand.",
    ],
  },
  "codex-and-kiro": {
    intro: "Share a proofreading rule between Codex and Kiro on one task. Give the second reviewer a line of dialogue that the correction must leave alone.",
    mine: {
      title: "A deliberate misspelling",
      format: "tasks",
      items: ["Limit the spelling correction", "Proof the mixed paragraph"],
      prompts: [
        "Define a rule to change the whole word “teh” to “the” in narration. The author wants all spelling inside quoted dialogue preserved.",
        "Apply the rule to this paragraph and count the changes. I found teh card. “It says teh moon,” said Jo. We kept teh original.",
      ],
      result: "Make two corrections. The proof reads “I found the card. ‘It says teh moon,’ said Jo. We kept the original.”",
    },
    friends: {
      title: "Reading room reservations",
      format: "research",
      items: ["How many places does a retry take?", "Should the next guest see a full room?"],
      prompts: [
        "Calculate the booking count when request R7 for two seats arrives twice. Each request ID can reserve seats only once.",
        "Start with the seats taken by R7 in a room for four. A new request R8 asks for one place. Say whether it fits and what availability to display afterward.",
      ],
      result: "R7 reserves two seats across both attempts. R8 fits, so three places are taken and the room should display one seat left.",
    },
    faq: [
      "Do I need to copy my Codex configuration into Kiro for a second proofread?",
      "Use the Kiro install link or its user MCP settings to add ShareList separately. If sign-in works, select the proofreading list and check the sample paragraph before using a longer draft.",
    ],
  },
  "github-copilot-and-muse": {
    intro: "Add a short Muse suggestion to ShareList by hand. Use that wording in a GitHub Copilot review in VS Code to check what a book cover link says.",
    mine: {
      title: "Book cover link text",
      format: "tasks",
      items: ["Name the cover link", "Remove the repeated title"],
      prompts: [
        "Write a short label for a link that contains only the cover image and opens an excerpt from Blue Orchard. Say what opens and name the book.",
        "Put the proposed label in visible text inside the same link as the cover. The image adds no extra information. Choose alt text that avoids repetition.",
      ],
      result: "Use “Read a sample of Blue Orchard” as the visible link text. With that text inside the link, the decorative cover can have empty alt text.",
    },
    friends: {
      title: "Reordering a reading queue",
      format: "research",
      items: ["How could readers move a book without dragging?", "Which control belongs on the top book?"],
      prompts: [
        "Propose two button labels for moving a book one position at a time in a reading queue. Each should fit in ten characters including spaces.",
        "Try the labels on a queue ordered Ash, Bay, Elm. Move Bay to the top, show the new order and name the one direction still available for Bay.",
      ],
      result: "Use “Move up” and “Move down”. After moving Bay up, the queue reads Bay, Ash, Elm. Only “Move down” is available for Bay.",
    },
    faq: [
      "Can I give Muse the VS Code install link to review our labels?",
      "The install link is for VS Code. Give Muse just the fictional titles and button labels, then enter the response yourself. We couldn’t verify a ShareList server field in Muse.",
    ],
  },
  "jetbrains-and-wabi": {
    intro: "Put a sort order from JetBrains AI Assistant on ShareList by hand. A friend using Wabi can compare that order with the issue numbers on a zine.",
    mine: {
      title: "Back issues out of order",
      format: "tasks",
      items: ["Sort the issue numbers", "Place a special edition"],
      prompts: [
        "Reorder issues 1, 10, 11 and 2 from oldest to newest using the numeric issue value. Identify which issue should come second.",
        "Insert issue 2A into the corrected sequence. Our press files lettered supplements immediately after their base issue. Show the whole shelf.",
      ],
      result: "Issue 2 moves up to follow 1. With the supplement in place, the shelf reads 1, 2, 2A, 10, 11.",
    },
    friends: {
      title: "Bookmarks across editions",
      format: "research",
      items: ["Where did the chapter move?", "What belongs on the new bookmark?"],
      prompts: [
        "Match chapter six, The Pier, in two editions. It begins on page 81 in the old printing and 93 in the new one. Calculate the shift at the chapter opening.",
        "Write a bookmark label for the first line of that chapter. Include both editions’ page numbers without assuming the same shift holds for other chapters.",
      ],
      result: "The chapter opens 12 pages later. Label the bookmark “Chapter 6, The Pier, opening line” and include page 81 for the old printing and 93 for the new.",
    },
    faq: [
      "If Wabi can see the zine list, how do I add my JetBrains sorting notes?",
      "Enter the expected issue order in ShareList yourself. Wabi has a Custom MCP sign-in, but we haven’t verified private-list OAuth for JetBrains AI Assistant. Keep the sample numbers with the task.",
    ],
  },
  "copilot-studio-and-kiro": {
    intro: "Write a book kit return rule in Copilot Studio and put it on a shared list. Use Kiro to work through a return with a missing discussion guide.",
    mine: {
      title: "Reading kit returns",
      format: "tasks",
      items: ["Define a complete kit", "Explain a partial return"],
      prompts: [
        "Write a desk rule for checking in a cloth bag containing six novels and one discussion guide. Only complete kits can go back on the shelf.",
        "Draft the desk message for a returned bag holding all six novels and a loose bookmark. Name the missing piece and say what to do with the kit.",
      ],
      result: "The bag needs six novels and its guide. Tell the desk “The discussion guide is missing. Keep the kit off the shelf until the guide is back.”",
    },
    friends: {
      title: "Two readings called Harbor",
      format: "research",
      items: ["What should the festival assistant ask first?", "Where does the evening guest go?"],
      prompts: [
        "Find one question that sorts out “Where is Harbor?” when a noon poetry reading uses the Loft and a 7 pm fiction reading uses the Garden.",
        "Use the visitor’s answer “The one after dinner” to choose a session. Include the time, genre and room so the visitor can confirm the choice.",
      ],
      result: "Ask which time the visitor wants. For the evening guest, offer “Do you mean the 7 pm fiction reading of Harbor in the Garden?”",
    },
    faq: [
      "Whose account should I check before sharing the kit list with a Copilot Studio agent?",
      "Check which ShareList account the Copilot Studio tool uses and who can run it. If other users could act under your sign-in, leave the tool disconnected and enter the kit decision yourself.",
    ],
  },
  "grok-and-openclaw": {
    intro: "Save a book sale offer from Grok on a shared list. Double-check the tricky bundles in OpenClaw before volunteers print the signs.",
    mine: {
      title: "Paperback sale signs",
      format: "tasks",
      items: ["State the bundle price", "Price a mixed stack"],
      prompts: [
        "Write a two-line sign for $2 paperbacks, three paperbacks for $5 and $4 hardbacks. Make it clear which books count toward a bundle.",
        "Use the sign to give the lowest total for five paperbacks and a hardback. Show the grouping so a volunteer can explain the receipt.",
      ],
      result: "The sign offers paperbacks at $2 each or three for $5, with hardbacks separate at $4. One bundle, two singles and one hardback cost $13.",
    },
    friends: {
      title: "A detective’s street map",
      format: "research",
      items: ["Which street does the witness face?", "Can the detective see the witness?"],
      prompts: [
        "Sketch the scene in words. The witness stands in a shop doorway facing east. Mill Street runs along the east wall and King Street along the west wall.",
        "Check the sightline from a detective on King Street to that doorway. The shop has solid walls and no side passage. Suggest a street for a clear view.",
      ],
      result: "The witness faces Mill Street. The shop blocks the detective’s view from King Street, so move the detective across Mill Street from the doorway.",
    },
    faq: [
      "Should I use Grok’s desktop Connect apps instructions for the sale list?",
      "For Grok on the web, go to Connectors, New Connector and Custom. The desktop instructions cover Grok Bot. In OpenClaw, look for MCP under Settings and check which account signs in.",
    ],
  },
  "chatgpt-and-goose": {
    intro: "Use a shared list to carry a correction from ChatGPT into a Goose review. Include the edition so the same fix reaches the right version of a book.",
    mine: {
      title: "Errata for the second printing",
      format: "tasks",
      items: ["Draft the correction slip", "Flag editions that need a fix"],
      prompts: [
        "Write a correction for the second printing of Willow Walk. The map key on page 18 labels the ferry stop as pier B. It should say pier D.",
        "Compare the correction with three map keys. The first printing says D, the second B and the ebook D. Decide where the slip belongs.",
      ],
      result: "Add a slip to the second printing that reads “On page 18, the ferry stop is at pier D.” Both the first printing and the ebook already say D.",
    },
    friends: {
      title: "Open mic running order",
      format: "research",
      items: ["How late would the last poem finish?", "Which cut keeps all three poets?"],
      prompts: [
        "Time a set starting at 6:40 with poems of six, eight and five minutes. Include two one-minute changeovers and compare the finish with a 7 pm close.",
        "Keep the changeovers and all three poets. The middle poet offers a six-minute version. Work out how much time the host would have to close.",
      ],
      result: "The original set runs to 7:01. The shorter middle poem brings the finish to 6:59, leaving the host a minute for thanks.",
    },
    faq: [
      "Can I still pass a ChatGPT correction along if Goose asks for an OAuth client?",
      "Yes. Put the edition and corrected wording on the task. If Goose asks for registration details you don’t have, check the sample editions separately and enter your finding in ShareList.",
    ],
  },
  "goose-and-muse": {
    intro: "Copy a timeline idea from Muse to a shared list. Give Goose the two dates and the character’s age to catch a continuity slip before the next draft.",
    mine: {
      title: "The missing birthday",
      format: "research",
      items: ["How old is Nell at the reunion?", "Which line breaks the timeline?"],
      prompts: [
        "Work out Nell’s age on June 2, 1999. She turns ten on June 3, 1994 and the reunion takes place the day before her birthday.",
        "Compare the age with two lines from the reunion scene. Nell says “I’m fifteen” and her brother says “Your birthday is tomorrow.” Change only one line.",
      ],
      result: "Nell is fourteen at the reunion. Keep her brother’s reminder and change her line to “I’ll be fifteen tomorrow.”",
    },
    friends: {
      title: "Pocket guide spine labels",
      format: "tasks",
      items: ["Shorten two shelf labels", "Distinguish a second birds guide"],
      prompts: [
        "Make uppercase spine labels for the Birds and Boats pocket guides. Use the first three letters of each subject and leave room for one digit.",
        "Two Birds editions now share a shelf. Assign 1 to the older edition and 2 to the newer one. Show all three labels, leaving Boats unnumbered.",
      ],
      result: "Print BIR1 for the old Birds guide, BIR2 for the new edition and BOA for Boats. Each label fits the four-character spine.",
    },
    faq: [
      "What part of the manuscript should I give Muse if the review starts in Goose?",
      "Give Muse a fictional timeline with just the dates and two disputed lines. Its private ShareList connection is unverified. Record the age and corrected line yourself so the next review has both.",
    ],
  },
  "goose-and-goose": {
    intro: "Use one list for two Goose sessions. Save the page count for a fresh pass, or have a friend check the index against a new edition in their own session.",
    mine: {
      title: "Room for the colophon",
      format: "tasks",
      items: ["Count the anthology pages", "Find space for the printer credit"],
      prompts: [
        "Map a 32-page booklet with pages 1 and 2 reserved for front matter, then four stories of seven pages each. Name the last story page.",
        "Reserve the final page for a drawing. Fit a one-page printer credit after the last story and before that drawing. Give both page numbers.",
      ],
      result: "The four stories occupy pages 3 through 30. The printer credit fits on page 31, leaving page 32 for the drawing.",
    },
    friends: {
      title: "Bridge entries in the index",
      format: "research",
      items: ["Which references move in the new edition?", "What is the corrected bridge entry?"],
      prompts: [
        "Shift old page numbers for an insert of four pages immediately before old page 20. The bridge appears on old pages 8, 20 and 22.",
        "Build one index line under “Bridges” from the shifted references. A new photograph also appears on new page 21. Sort all references in page order.",
      ],
      result: "The original references become 8, 24 and 26. With the photograph included, the new index line reads “Bridges, 8, 21, 24, 26.”",
    },
    faq: [
      "I’m checking my booklet in a second Goose session. Should I create another account?",
      "Use your own account for both passes on the booklet. A friend checking the index joins with their own account and tries Goose separately. If the extension can’t sign in, either of you can add page numbers by hand.",
    ],
  },
  "grok-and-wabi": {
    intro: "Collect book display options in a shared shopping list. Bring a cover measurement from Grok and use it to check a stand with a friend using Wabi.",
    mine: {
      title: "Counter display for a novella",
      format: "shopping",
      items: ["Clear book jacket", "Tabletop book stand"],
      prompts: [
        "Pick the smallest clear jacket that covers a 14 by 21 cm book face with room for 1 cm extra in each dimension. Choices are 14 by 22, 15 by 22 and 17 by 24 cm.",
        "Use the chosen jacket width to compare stands with 14 and 16 cm between their side rails. Choose one that leaves the jacket flat and give the spare width.",
      ],
      result: "The 15 by 22 cm jacket adds 1 cm to each dimension. The 16 cm stand leaves half a centimeter on each side when the book sits in the middle.",
    },
    friends: {
      title: "Choosing a club novella",
      format: "research",
      items: ["Which books can everyone borrow?", "How do we break the tie?"],
      prompts: [
        "Find titles with one loan copy for each of five readers. Drift has six copies, Quarry has four and Plum has five. Keep every title that covers the group.",
        "Apply our shorter-book tiebreaker to the eligible titles. Drift and Plum each have two votes. Drift runs to 128 pages and Plum to 116.",
      ],
      result: "Drift and Plum have enough copies. The votes tie, so the club picks Plum, which is 12 pages shorter and has exactly one copy per reader.",
    },
    faq: [
      "Does my friend need a key from Grok to check the book stand in Wabi?",
      "No. In Wabi, your friend can choose Custom MCP under Profile and Connectors, leave the optional key blank and continue to sign in. Add the jacket dimensions yourself if Grok can’t post.",
    ],
  },
  "hark-and-perplexity": {
    intro: "Put a public history question to Hark and add the answer to ShareList yourself. A friend can weigh the evidence for the old address in Perplexity.",
    mine: {
      title: "Two addresses for Oak Books",
      format: "research",
      items: ["Could both addresses describe one shop?", "Which number belongs on a 1930 map?"],
      prompts: [
        "Compare a 1929 directory listing Oak Books at 7 Lane Row with a 1932 listing at 19 Lane Row. A town notice renumbered 7 as 19 in 1931. Explain the change.",
        "Use the notice date to label a map showing the street in 1930. Include a brief cross-reference for readers consulting the 1932 directory.",
      ],
      result: "The renumbering explains the two listings without a move. Mark the 1930 map “Oak Books, 7 Lane Row” and add “Renumbered 19 in 1931.”",
    },
    friends: {
      title: "Scanning a neighborhood newsletter",
      format: "research",
      items: ["Which quote costs less for 60 color scans?", "Will the files arrive before the exhibit?"],
      prompts: [
        "Price 60 color scans. Studio A offers 60 grayscale scans for $12 with a $9 color upgrade. Studio B charges $18 for 60 color scans. Compare like for like.",
        "Check the cheaper offer against a Thursday deadline. Studio B delivers Friday and Studio A delivers Wednesday. Find the extra cost of meeting the deadline.",
      ],
      result: "Studio B costs $18 for color but would miss the exhibit. Pay Studio A $21 for Wednesday delivery. The extra $3 buys a day to review the scans.",
    },
    faq: [
      "How can a friend check a Hark answer in Perplexity without seeing my chat?",
      "Type the two public directory entries and the date of the notice into ShareList. Your friend can compare those details in Perplexity even if their workspace limits custom plugins.",
    ],
  },
  "claude-and-kiro": {
    intro: "Pass a catalog search example from Claude to Kiro on a shared list. Specify which filters should stay active when a reader clears the search box.",
    mine: {
      title: "An empty travel shelf",
      format: "tasks",
      items: ["Explain why the shelf is empty", "Define the clear button"],
      prompts: [
        "Draft a short empty state for a title search for Dunes in the Travel category. Travel contains Coast and Peak. Dunes is in Fiction.",
        "Describe the result of a button labeled “Clear title” on that screen. Keep the reader’s category selection and name every book that should appear.",
      ],
      result: "Show “No titles match Dunes in Travel.” Clearing the title keeps Travel selected and restores Coast and Peak. Dunes stays in Fiction.",
    },
    friends: {
      title: "Reader ratings on book cards",
      format: "research",
      items: ["How should we count a skipped rating?", "What should a card with no ratings say?"],
      prompts: [
        "Compute the average of a four-star review, a five-star review and a review with no score. Include only readers who picked a star value.",
        "Apply that rule to a second book with two written reviews and no star selections. Suggest a label that shows the reviews without implying a score of zero.",
      ],
      result: "The first book earns 4.5 stars from two ratings. The second card can say “2 reviews, no star ratings yet” and leave the average blank.",
    },
    faq: [
      "Will a Claude connector make the search checklist appear in Kiro?",
      "Kiro needs its own setup in the IDE. If browser sign-in works, choose the same list you authorized in Claude. Check for the Travel example before handing over the rest of the catalog review.",
    ],
  },
} satisfies PairBatch;
