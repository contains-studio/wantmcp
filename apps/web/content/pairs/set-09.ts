import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "cline-and-grok": {
    intro: "Save a course navigation rule from Cline on a shared list. Ask Grok what a learner who skipped the optional lab should see next.",
    mine: {
      title: "Resume an unfinished lesson",
      format: "tasks",
      items: ["Define how Resume picks a step", "Check progress after a skipped lab"],
      prompts: [
        "Define what Resume opens in a lesson with a required reading, an optional lab and a required quiz. Let learners skip the lab.",
        "Apply that rule after the learner finishes the reading and skips the lab. Name the next screen and count completed required steps.",
      ],
      result: "Resume opens the quiz. The lab stays marked as skipped and the progress label reads “1 of 2 required steps complete.”",
    },
    friends: {
      title: "Film club double feature",
      format: "research",
      items: ["How much time is left for discussion?", "Can we fit a full 15-minute discussion?"],
      prompts: [
        "Fit two shorts lasting 42 and 35 minutes into a 7 to 8:40 p.m. screening. Allow a 12-minute break. Find the remaining time.",
        "Keep both films and the closing time. Work out the longest break we could take if the director needs 15 minutes for questions.",
      ],
      result: "A 12-minute break leaves 11 minutes for questions. Cut the break to eight minutes and the director gets the full 15.",
    },
    faq: [
      "Grok shows my connector, so why can’t Cline see the lesson?",
      "Cline needs its own connection. In Remote Servers, open Configure and look for Authenticate. If either sign-in stalls, copy the lesson rule into the task yourself so the review can continue.",
    ],
  },
  "chatgpt-and-claude": {
    intro: "Put a ChatGPT exercise on a shared list and ask Claude to try it as a beginner. Keep the confusing line beside the revised instructions.",
    mine: {
      title: "Draw from spoken instructions",
      format: "tasks",
      items: ["Find two possible drawings", "Write an unambiguous drawing prompt"],
      prompts: [
        "Read “Draw a circle above a square. Put a triangle to its right.” Explain how two learners could draw different pictures.",
        "Rewrite the directions in two sentences. The triangle should sit beside the square with their bottom edges aligned. Keep the circle above.",
      ],
      result: "“Its” could refer to either shape. Try “Draw a circle above a square. Draw a triangle to the right of the square and line up their bottom edges.”",
    },
    friends: {
      title: "Conversation club partner swaps",
      format: "tasks",
      items: ["Plan two rounds of paired practice", "Give everyone one last new partner"],
      prompts: [
        "Pair Mei with Rob and Lin with Ana for round one. Swap Rob and Ana for round two. Write both pairings for each round.",
        "Use those two rounds to find a third pairing where nobody repeats a partner. Check whether everyone will have met all three others.",
      ],
      result: "Mei meets Rob, then Ana, then Lin. Lin starts with Ana and meets Rob next. In the final round, Rob and Ana pair up so everyone has met all three partners.",
    },
    faq: [
      "What if ChatGPT can read our exercise but can’t save revisions?",
      "Workspace permissions can limit writes from ChatGPT. Add the revised directions to the task yourself, then ask Claude to identify the words that fix the ambiguity.",
    ],
  },
  "claude-and-instinct": {
    intro: "Draft a short café dialogue in Claude. Text Instinct a public practice line and type the reply into your shared list for a partner to rehearse.",
    mine: {
      title: "Ordering tea in English",
      format: "tasks",
      items: ["Ask for unsweetened iced tea", "Play the cashier"],
      prompts: [
        "Ask politely for iced tea without sugar in eight words or fewer. Use everyday English.",
        "Answer the customer’s request with a yes, then ask about cup size. Keep the reply under seven words.",
      ],
      result: "The customer asks, “Can I get iced tea without sugar?” The cashier replies, “Yes. Small or large?”",
    },
    friends: {
      title: "Pottery class room change",
      format: "tasks",
      items: ["Draft a sign for the old door", "Add a landmark for late arrivals"],
      prompts: [
        "Write a door sign moving tonight’s pottery class from Room C to Studio 4. Use fewer than ten words.",
        "Keep the class and destination on the sign. Add that Studio 4 is past the blue benches. Use at most twelve words.",
      ],
      result: "A sign on Room C reads “Tonight’s pottery class meets in Studio 4, past the blue benches.”",
    },
    faq: [
      "Does Instinct need my Claude conversation to play the cashier?",
      "No. Text Instinct just the practice sentence and the cashier’s part. We couldn’t verify a direct ShareList connection, so check the reply and add it to the exercise by hand.",
    ],
  },
  "claude-and-claude": {
    intro: "Spot clues that give away a quiz answer in one Claude chat, then revise the question in a second chat. Save both versions on the same list.",
    mine: {
      title: "A fair spelling quiz",
      format: "tasks",
      items: ["Spot the giveaway in the question", "Replace the clue with context"],
      prompts: [
        "Find the giveaway in a quiz titled “Buying stationery.” The first question asks learners to spell the word for writing supplies.",
        "Give the quiz a neutral title. Offer “stationery” and “stationary” as choices in a question about blank cards, then explain the answer.",
      ],
      result: "Rename the quiz “At the card shop.” Ask “Which word names writing supplies such as blank cards, stationery or stationary?” Stationery names the supplies and stationary means still.",
    },
    friends: {
      title: "Memoir workshop reading order",
      format: "research",
      items: ["Which reading order fits our speakers?", "Can we accommodate an early departure?"],
      prompts: [
        "Schedule four short readings. River must open, Harbor follows Bridge immediately, and Hill must close. Give the order.",
        "Move Hill up so the speaker can leave after the second reading. Keep River first and Bridge immediately before Harbor. Give the updated order.",
      ],
      result: "The original order is River, Bridge, Harbor, Hill. Move Hill to second and the two linked readings can still close the evening together.",
    },
    faq: [
      "How do we keep two Claude reviews independent until we compare?",
      "For two chats of your own, give each the original question and hold back the first answer. With a friend, each person connects Claude separately. Save both reviews once you’ve each finished.",
    ],
  },
  "grok-bot-and-instinct": {
    intro: "Keep a story exercise from Grok Bot on a shared list. Text one public sentence to Instinct and add the rewrite yourself for the next round.",
    mine: {
      title: "Seven-word time travel",
      format: "tasks",
      items: ["Write a tiny story in the past", "Move the story into the future"],
      prompts: [
        "Write seven words in the first person about losing a train ticket yesterday. Use the past tense.",
        "Change that sentence to the future with “will” and “tomorrow.” Keep the same object and count the new words.",
      ],
      result: "“I lost my train ticket again yesterday” has seven words. “I will lose my train ticket again tomorrow” has eight.",
    },
    friends: {
      title: "Print studio return bins",
      format: "tasks",
      items: ["Label two apron bins", "Check the labels in poor light"],
      prompts: [
        "Label a green bin for unused aprons and a gray bin for worn ones. Include the color and purpose in each label.",
        "Remove the color words. Make each remaining label a clear direction for someone returning an apron, in four words or fewer.",
      ],
      result: "The labels become “Clean aprons here” and “Used aprons here.” A volunteer can sort the aprons even if the bins switch places.",
    },
    faq: [
      "Does Instinct use the same setup as Grok Bot?",
      "Grok Bot offers Remote HTTPS in its desktop app. We couldn’t verify an Instinct connection, so text only the fictional line you want rewritten and enter the reply in ShareList yourself.",
    ],
  },
  "hermes-and-perplexity": {
    intro: "Bring a course description from Perplexity to a shared list. Give Hermes Agent the exact wording to check whether the fee includes personal feedback.",
    mine: {
      title: "Choosing a writing workshop",
      format: "research",
      items: ["Which course promises individual feedback?", "Will the instructor read a full draft?"],
      prompts: [
        "Compare North’s “group critique of selected pieces” with South’s “one written note on every writer’s opening page.” Identify the guarantee.",
        "Check whether that guarantee covers a six-page story. Draft one question to ask before paying for a place.",
      ],
      result: "South promises every writer a note on page one. Ask whether the instructor also reads pages two through six before choosing the workshop.",
    },
    friends: {
      title: "Club photo archive",
      format: "research",
      items: ["What date does the photo establish?", "Which caption can the exhibit support?"],
      prompts: [
        "Compare the photo stamp “Developed May 1988” with the envelope label “Spring recital.” Explain what the stamp dates and what remains uncertain.",
        "Write a caption under 18 words that includes the envelope’s description and the confirmed month. Leave the performance date open.",
      ],
      result: "The stamp dates development only. A careful caption reads “Spring recital, as labeled on the envelope. Photo developed in May 1988.”",
    },
    faq: [
      "How do I check the same course quote in Hermes Agent and Perplexity?",
      "Save the exact sentence and its source beside the question. Perplexity offers a remote plugin and Hermes Agent uses a browser authorization link. If access fails, compare the public wording by hand.",
    ],
  },
  "github-copilot-and-hermes": {
    intro: "Share a file naming rule from GitHub Copilot in VS Code on a list. Ask Hermes Agent to look for course titles that could overwrite a lesson.",
    mine: {
      title: "Lesson file collisions",
      format: "tasks",
      items: ["Find conflicting lesson names", "Keep existing files intact"],
      prompts: [
        "Turn “Sketch!”, “Sketch” and “Glaze” into lowercase file names by removing punctuation and adding .md. Point out any collision.",
        "Process the same titles in order. If a name is taken, start suffixes at -2 and skip occupied names. Assume sketch-2.md already exists.",
      ],
      result: "Both sketch lessons initially map to sketch.md. Save them as sketch.md and sketch-3.md, preserve sketch-2.md and use glaze.md for the last lesson.",
    },
    friends: {
      title: "Peer review rotation",
      format: "tasks",
      items: ["Assign four anonymous drafts", "Plan a second pass with new readers"],
      prompts: [
        "Give writers A, B, C and D one draft each to review. Each reads the next writer’s work in a circle, starting with A reading B.",
        "Assign each reviewer a different draft for round two by reversing the circle. Check for anyone reviewing their own work or reading a draft twice.",
      ],
      result: "In order from A through D, the first drafts to read are B, C, D and A. The return round assigns D, A, B and C. Every draft gets two different readers.",
    },
    faq: [
      "Should I put my Copilot setup in a shared course project?",
      "Keep your GitHub Copilot setup in your personal VS Code configuration. A coauthor using Hermes Agent should open their own authorization link. You can share the filename examples as text in the meantime.",
    ],
  },
  "copilot-studio-and-cursor": {
    intro: "Write down a tutoring rule for a Copilot Studio agent in ShareList. Use Cursor to work through a learner’s request for a hint before revealing an answer.",
    mine: {
      title: "Hints before solutions",
      format: "tasks",
      items: ["Draft a hint for a fractions exercise", "Handle a request for the answer"],
      prompts: [
        "Give a hint for finding half of three quarters. Tell the learner what to do with the denominator without stating the result.",
        "Suppose the learner tries three sixths and asks for the solution. Explain the correction using the hint and show the answer in one sentence.",
      ],
      result: "The hint says to double the denominator and keep the numerator. The full answer is “Double four to get eight and keep the three, giving three eighths.”",
    },
    friends: {
      title: "Evening school help desk",
      format: "tasks",
      items: ["Route a room change request", "Handle a mixed request"],
      prompts: [
        "Build a routing rule for two desks. The office handles room changes and the tutor handles lesson questions. Route “Where did drawing move?”",
        "Apply the rule to “Where did drawing move and which pencil do we need?” Separate the two requests without guessing either answer.",
      ],
      result: "The office gets the room question in both cases. Only the second request also goes to the tutor, who handles the pencil choice.",
    },
    faq: [
      "Does adding ShareList to Cursor also connect our tutoring agent?",
      "No. Cursor’s install link opens a request in the editor. In Copilot Studio, check the agent’s Tools for Model Context Protocol and confirm whose account it uses before trying a private list.",
    ],
  },
  "goose-and-grok": {
    intro: "Save a music practice loop on a shared list. Ask Goose to describe the replay rule and Grok to check what happens on the last beat.",
    mine: {
      title: "Guitar practice loop",
      format: "research",
      items: ["Which beats play twice?", "Where should playback continue?"],
      prompts: [
        "List the beats heard during two passes through a practice loop. Start at beat 5 and stop just before beat 9 on each pass.",
        "Continue the song after those two passes. Name the next three beats and explain how to keep the first beat outside the loop from playing twice.",
      ],
      result: "Play beats 5, 6, 7 and 8 twice, then continue with 9, 10 and 11. The loop ends just before beat 9, so the transition adds no extra beat.",
    },
    friends: {
      title: "Mystery club spoiler policy",
      format: "tasks",
      items: ["Separate a clue from a spoiler", "Draft a safe discussion card"],
      prompts: [
        "Flag spoilers for readers through chapter four. A silver bell vanishes in chapter two and chapter six reveals the gardener took it.",
        "Using only the details safe through chapter four, ask an open question about the missing object. Avoid naming any suspects.",
      ],
      result: "The gardener’s identity stays out of the discussion. The card asks, “Why do you think someone wanted the silver bell?”",
    },
    faq: [
      "Grok has a Custom option. Where do I try the same list in Goose?",
      "Open Extensions in Goose Desktop and choose a remote Streamable HTTP extension. Check whether it offers sign-in. If it asks for a client you don’t have, enter the beat sequence in ShareList by hand.",
    ],
  },
  "codex-and-mistral": {
    intro: "Use a shared list to compare a Codex spelling check with a second reading in Mistral Vibe. Agree on which differences count before scoring a quiz.",
    mine: {
      title: "Accent marks in a vocabulary quiz",
      format: "tasks",
      items: ["Define which spellings count", "Explain a near miss"],
      prompts: [
        "Compare “ CAFÉ ”, “cafe” and “ca fé” with “café” in a spelling quiz. Ignore capitalization and spaces at either end but keep accents.",
        "Write specific feedback for each rejected spelling under that rule. Tell the learner what to change without repeating the entire word.",
      ],
      result: "The uppercase answer passes after trimming. For the second answer, add an acute accent to the final e. For the third, remove the space in the middle.",
    },
    friends: {
      title: "Editing lab reservations",
      format: "research",
      items: ["Do these two bookings overlap?", "What changes when cleanup time is added?"],
      prompts: [
        "Check for conflicts between two editing suite bookings from 2 to 3 p.m. and 3 to 4 p.m. Treat each end time as available.",
        "Keep the first booking and add a ten-minute reset after each session. Find the earliest start and finish for the second hour of editing.",
      ],
      result: "The original slots touch without overlapping. With the reset, the second editor starts at 3:10 p.m. and finishes at 4:10 p.m.",
    },
    faq: [
      "Why does my coauthor need an admin when I added Codex myself?",
      "Codex offers a CLI sign-in. In Mistral Vibe Work on the web, an admin can add a custom MCP connector. While you wait, send your coauthor the fictional quiz inputs and save their verdict on the task.",
    ],
  },
  "mistral-and-mistral": {
    intro: "Use two Mistral Vibe sessions to plan a workshop and challenge its timing. Carry just the proposed schedule between them on a shared list.",
    mine: {
      title: "Bookbinding studio timetable",
      format: "tasks",
      items: ["Build a 90-minute agenda", "Protect hands-on time after a delay"],
      prompts: [
        "Plan a 90-minute bookbinding session with a 15-minute demo, 50 minutes to sew, 15 minutes to share and 10 minutes to clean up. Start at 6 p.m.",
        "Adjust for a ten-minute delay at the door. Preserve sewing, cleanup and the original end time. Shorten the demo and sharing equally.",
      ],
      result: "The new demo runs from 6:10 to 6:20. Sewing ends at 7:10, sharing ends at 7:20 and cleanup still finishes at 7:30 p.m.",
    },
    friends: {
      title: "Zine folding party",
      format: "shopping",
      items: ["Colored covers for 36 zines", "Folding tools for six tables"],
      prompts: [
        "Choose enough covers for 36 copies. Compare packs of 20 for $7 with packs of 12 for $5. Use whole packs and minimize the total cost.",
        "Use the remainder of a $30 budget after covers. Compare six individual folding tools at $3 each with packs of three for $8. Allow one per table.",
      ],
      result: "Two 20-packs of covers cost $14 and leave four spares. Two three-packs of folding tools cost $16, covering all six tables for exactly $30 overall.",
    },
    faq: [
      "Can my workshop partner join a Vibe chat through my list?",
      "No. Bring the saved agenda into a second Mistral Vibe session for your own review. A partner can check the timing from their own session or use the list in a browser if their admin limits connectors.",
    ],
  },
  "grok-bot-and-hermes": {
    intro: "Put a course kiosk walkthrough from Grok Bot on a list. Ask Hermes Agent to trace a wrong turn and find the shortest way back to the lesson.",
    mine: {
      title: "Museum course kiosk",
      format: "tasks",
      items: ["Trace the visitor’s wrong turn", "Return to the audio lesson"],
      prompts: [
        "Trace a visitor’s path from Home as they open Lessons, select Sculpture and tap Glossary. Show the screens in order.",
        "Find the fewest taps from Glossary to the Play button on Sculpture. Back goes to the previous screen and Home clears the history.",
      ],
      result: "The path runs from Home through Lessons and Sculpture to Glossary. One tap on Back returns to Sculpture, then a tap on Play starts the audio.",
    },
    friends: {
      title: "Wheel throwing rotations",
      format: "research",
      items: ["How many rounds will eight potters need?", "Can the final group finish before closing?"],
      prompts: [
        "Assign eight adults to three pottery wheels. Give everyone one uninterrupted 15-minute turn. Show how many wheels each round uses.",
        "Check a proposed 7 p.m. start with four minutes between rounds for cleanup. The room closes at 7:50 p.m. Find the latest possible start.",
      ],
      result: "The rounds use three, three and two wheels. With two breaks the session takes 53 minutes, so start by 6:57 p.m. or arrange a later close.",
    },
    faq: [
      "Does the museum kiosk reviewer need a separate Grok Bot connection after authorizing Hermes Agent?",
      "Yes. Keep the Hermes Agent link for the person who started that setup. Grok Bot has a separate Remote HTTPS option under Connect apps. Try the fictional kiosk task before relying on either connection.",
    ],
  },
  "chatgpt-and-kiro": {
    intro: "Turn a ChatGPT flashcard idea into two tasks on a shared list. Ask Kiro to trace the review order when someone misses the same word twice.",
    mine: {
      title: "Flashcard retry queue",
      format: "tasks",
      items: ["Trace a missed word", "Check the final card"],
      prompts: [
        "Start a deck with pear, plum and lime in order. A miss moves a card to the end and a correct answer removes it. Miss pear and get plum right.",
        "Continue from that deck. Get lime right, then miss pear again. Show the deck after each answer and explain when practice ends.",
      ],
      result: "Lime and pear remain after the first two answers. Once lime leaves, missing pear puts it back alone. Practice ends when pear is answered correctly.",
    },
    friends: {
      title: "Course catalog import",
      format: "tasks",
      items: ["Preserve a comma in a course title", "Check the imported column count"],
      prompts: [
        "Write one comma-separated row for course 17, title “Ink, Paper and Thread” and level Beginner. Enclose fields containing commas in double quotes.",
        "Compare a reader that respects the quoted title with one that splits at every comma. Count the resulting fields and identify the extra split.",
      ],
      result: "The three fields are 17, “Ink, Paper and Thread” and Beginner. Splitting at every comma breaks the quoted title after Ink and produces four fields.",
    },
    faq: [
      "My friend uses Kiro on a laptop. Can I review the deck on my phone?",
      "Yes. The Kiro setup link targets the IDE, but you can open the list in a mobile browser. Enter the card order there after checking it in ChatGPT so your friend can compare it with the intended behavior.",
    ],
  },
  "claude-code-and-hark": {
    intro: "Use a shared list for a timer rule from Claude Code. Give Hark a fictional classroom example, then add the clearest button wording by hand.",
    mine: {
      title: "Pause a presentation timer",
      format: "tasks",
      items: ["Describe the paused state", "Choose a button label"],
      prompts: [
        "Pause a five-minute presentation timer after 90 seconds. Describe what the display should show during a 30-second pause and when it continues.",
        "Choose between “Start over” and “Resume” for the action that preserves the remaining time. Write a short explanation for a first-time speaker.",
      ],
      result: "The timer holds at 3:30 during the pause. Label the button “Resume” so the speaker knows the countdown will continue from 3:30.",
    },
    friends: {
      title: "Podcast editing class captions",
      format: "tasks",
      items: ["Mark a change of speaker", "Split two voices into caption cards"],
      prompts: [
        "Put each speaker on a separate line without changing any words. A host asks “Ready for take two?” and a guest says “Give me a minute.”",
        "Make each line a separate caption with the speaker in parentheses. Keep each card under 30 characters including spaces and punctuation.",
      ],
      result: "The two cards read “(Host) Ready for take two?” and “(Guest) Give me a minute.” Both fit the limit and the speaker change is explicit.",
    },
    faq: [
      "Can Hark review a timer without access to my Claude Code session?",
      "Yes. Give Hark just the fictional time remaining and the two label options. Its private list connection is unverified, so put the chosen wording in the task yourself.",
    ],
  },
  "goose-and-perplexity": {
    intro: "Collect tutorial excerpts from Perplexity on a shared list. Use Goose to turn a missing step into a clear instruction for first-time photo editors.",
    mine: {
      title: "Photo export walkthrough",
      format: "research",
      items: ["Where does the guide skip a step?", "Which version should a beginner keep?"],
      prompts: [
        "Compare two notes for a practice editor. One says “Choose Export, then Save.” The other says “Export opens a size picker.” Find the gap.",
        "Choose between Original and Web in the picker for a gallery that accepts only Web copies. Rewrite the steps and say what to retain for edits.",
      ],
      result: "The first guide skips the size picker. Choose Export, select Web and save a copy for the gallery. Keep the original for later editing.",
    },
    friends: {
      title: "Field recording class kits",
      format: "shopping",
      items: ["Handheld recorders for three pairs", "Headphones for every listener"],
      prompts: [
        "Compare a $36 recorder rental per pair with a $45 bundle that includes one recorder and two sets of headphones. Find both totals for three pairs.",
        "Price six separate headphone rentals at $5 each. Add them to the recorder-only option and compare with the bundles for all six listeners.",
      ],
      result: "Three recorders cost $108 and six pairs of headphones add $30, for $138 total. Three bundles cost $135 and save the group $3.",
    },
    faq: [
      "How can I share a Perplexity finding if Goose won’t sign in?",
      "Save the short excerpt and its source on the question. Goose may require a registered OAuth client. While you check its extension settings, use the public excerpt to draft a correction and add it yourself.",
    ],
  },
  "grok-and-jetbrains": {
    intro: "Save a Grok data exercise on a shared list. Give JetBrains AI Assistant a fictional row and type in its explanation of how to handle a missing score.",
    mine: {
      title: "Blank cells in a data lesson",
      format: "research",
      items: ["Which cells belong in the average?", "What happens if blanks become zeros?"],
      prompts: [
        "Find the average of four practice rows containing 8, a blank, 0 and 4. Include measured zeros and omit missing values. Show the divisor.",
        "Recalculate after an importer replaces the blank with zero. Compare the two means and name the distinction the importer lost.",
      ],
      result: "The three recorded values average 4. Turning the blank into a fourth score lowers the average to 3 and erases the difference between missing and zero.",
    },
    friends: {
      title: "Tutorial chapters out of order",
      format: "tasks",
      items: ["Reproduce the chapter sorting problem", "Suggest a fix for double digits"],
      prompts: [
        "Sort Lesson 2, Lesson 10 and Lesson 1 as plain text, comparing one character at a time. Describe where a reader gets sent too early.",
        "Keep those display names but sort by the trailing number instead. Give the new order and name one more title that would reveal the old bug.",
      ],
      result: "Text order puts Lesson 10 before Lesson 2. Numeric order gives Lesson 1, Lesson 2, Lesson 10. Adding Lesson 12 would expose the same problem.",
    },
    faq: [
      "Can JetBrains AI Assistant read my Grok exercise over HTTP?",
      "We couldn’t verify private ShareList sign-in for JetBrains AI Assistant. Copy the fictional values into the editor yourself and add the checked calculation to the list. Grok posting is also untested.",
    ],
  },
  "claude-and-codex": {
    intro: "Use Claude to write a word count rule for a course exercise. Save it in ShareList so Codex can work out the expected totals for tricky sentences.",
    mine: {
      title: "Counting words in a writing app",
      format: "tasks",
      items: ["Decide how to count punctuation", "Design a check for extra spaces"],
      prompts: [
        "Count “It’s a well-lit room.” Treat contractions and hyphenated terms as single words. Ignore punctuation at the end and list each word.",
        "Use the same rule with three spaces between each word and a separate dash at the end. Predict the total and specify how to handle punctuation alone.",
      ],
      result: "Count “It’s” as one word, “a” as the second, “well-lit” as the third and “room” as the fourth. Extra spaces and the standalone dash add nothing, so both examples total four.",
    },
    friends: {
      title: "Slide controls for a teaching demo",
      format: "tasks",
      items: ["Specify the last slide behavior", "Check a sequence of key presses"],
      prompts: [
        "Describe how Right and Left should move through a four-slide deck. Stop at either end and show an end message if Right is pressed on slide four.",
        "Start on slide three. Trace Right, Right, Left and give the visible slide after each press. Clear the end message when the viewer goes back.",
      ],
      result: "The sequence shows slide four, slide four with the end message, then slide three with the message cleared. No key press wraps back to the first slide.",
    },
    faq: [
      "If I connected Claude, do I still need to sign in from the Codex CLI?",
      "Yes. Add the ShareList server in Codex and run codex mcp login sharelist. Choose the list you used with Claude, then ask for the exact word count rule before comparing the examples.",
    ],
  },
  "muse-and-openclaw": {
    intro: "Add a public drawing idea from Muse to a shared list by hand. A friend can use OpenClaw to adapt the exercise for a class with limited materials.",
    mine: {
      title: "Still life with desk supplies",
      format: "tasks",
      items: ["Set up a sketch in three shapes", "Adapt the exercise for one pencil"],
      prompts: [
        "Use a mug, a book and an orange for a beginner sketch. Suggest a simple arrangement and a basic shape for each object.",
        "Keep that arrangement but replace all color cues with pencil marks. Give each of the three objects a different texture.",
      ],
      result: "Set a cylindrical mug on a rectangular book with a round orange beside it. Shade the mug smoothly, hatch the book and stipple the orange.",
    },
    friends: {
      title: "Community gallery labels",
      format: "shopping",
      items: ["Reusable label holders for 18 drawings", "Cards that fit the holders"],
      prompts: [
        "Choose holders for 18 drawings on a narrow shelf. Packs of six horizontal holders take 3 by 5 inch cards. Packs of ten upright holders are too tall.",
        "Match the chosen holders to a pack of 20 cards sized 3 by 5 inches or 25 cards sized 4 by 6 inches. We need two spare cards and can’t trim them.",
      ],
      result: "Three packs of horizontal holders fit all 18 drawings. One pack of 20 small cards fits the holders exactly and leaves two for corrections.",
    },
    faq: [
      "Where should a Muse draft go if we share OpenClaw?",
      "Put the reviewed exercise in ShareList yourself. Muse access is unverified. Before trying a private list in OpenClaw, set up separate accounts and check whose sign-in each session uses.",
    ],
  },
} satisfies PairBatch;
