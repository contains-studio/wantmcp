import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "cline-and-kiro": {
    intro: "Save a print naming rule from Cline on a shared list. A friend using Kiro can check where a late proof fits before you rename a whole edition.",
    mine: {
      title: "Numbered print scans",
      format: "tasks",
      items: ["Choose a filename width", "Insert a second proof"],
      prompts: [
        "Name scans 2, 10 and 120 in an edition of 120. Use the prefix Ink and enough leading zeros to sort the names alphabetically.",
        "Give the two proofs of print 2 lowercase suffixes. Show how both names sort between prints 1 and 3 without changing those numbers.",
      ],
      result: "Three digits give Ink002, Ink010 and Ink120. The revised sequence starts Ink001, Ink002a, Ink002b, Ink003.",
    },
    friends: {
      title: "Rehearsal cue jumps",
      format: "research",
      items: ["Which cues play when the director skips ahead?", "Can the cast repeat the last cue?"],
      prompts: [
        "Trace a jump from scene 6 to 9. A bell belongs to scene 7 and shutters close on entry to 9. Play only the destination cue.",
        "Compare pausing and resuming scene 9 with going back to 8 and entering 9 again. Count shutter cues for each route, including the first arrival.",
      ],
      result: "The jump skips the bell and closes the shutters once. A pause leaves the count at one. Reentering from scene 8 calls for a second close.",
    },
    faq: [
      "Does adding ShareList in Kiro set up Cline too?",
      "No. Kiro uses its own configuration, so try Remote Servers in Cline’s MCP panel separately. If either sign-in fails, paste the proposed filenames into the list for review.",
    ],
  },
  "cursor-and-grok-bot": {
    intro: "Share a gallery search example from Cursor on a list. Ask a friend with Grok Bot to spot which painting titles a spelling correction could change.",
    mine: {
      title: "Gray skies in the catalog",
      format: "tasks",
      items: ["Match both spellings of gray", "Protect longer words in titles"],
      prompts: [
        "Design a search for gray that also finds grey as a whole word. Give the matching titles for Gray Sky, Grey Lake and Blue Hill.",
        "Check the same search against Greyhound and A Gray Day. Explain where to handle spelling variants so every title keeps its original lettering.",
      ],
      result: "Expand the search to the two whole words. Gray Sky, Grey Lake and A Gray Day match. Greyhound stays out and the catalog keeps both spellings.",
    },
    friends: {
      title: "One backdrop between shows",
      format: "research",
      items: ["Will the painted skyline reach the matinee?", "What can we move before the first show ends?"],
      prompts: [
        "Start at 1:40 when the backdrop is free. Allow 10 minutes to pack, 20 to travel and 15 to hang it. Compare the finish with a 2:20 curtain.",
        "Recalculate if a helper packs the spare frame during the first show, cutting the later packing step to 3 minutes. State the new margin.",
      ],
      result: "The original plan finishes at 2:25, five minutes late. Packing the spare frame early moves the finish to 2:18 and leaves two minutes.",
    },
    faq: [
      "Why can I add Cursor from a link but have to set up Grok Bot myself?",
      "Cursor has a desktop install link for the server. For a custom Grok Bot connection, open Connect apps on desktop and choose Remote HTTPS under Add a custom connector. ShareList hasn’t tested posting there.",
    ],
  },
  "codex-and-perplexity": {
    intro: "Use a shared list to keep a printer’s quote from Perplexity beside a cost check from Codex. See when a setup fee pays off on a larger run.",
    mine: {
      title: "Two poster press quotes",
      format: "research",
      items: ["Which quote wins for 80 posters?", "At what quantity does the choice change?"],
      prompts: [
        "Compare a screen shop charging $45 setup plus $0.70 per poster with a digital shop charging $1.15 per poster and no setup. Price 80 copies.",
        "Find the quantity where the two quotes tie. Check the decision again for a run of 120 and give the savings.",
      ],
      result: "Digital costs $92 for 80 against $101 at the screen shop. Both charge $115 for 100. At 120 the screen shop saves $9 with a $129 total.",
    },
    friends: {
      title: "Dating a harbor print",
      format: "tasks",
      items: ["Separate the sketch and sale dates", "Correct the gallery caption"],
      prompts: [
        "Read these catalog notes as evidence. A pencil sketch says 1988 and a receipt for the finished print says 1991. Identify what each date establishes.",
        "Revise “Harbor Steps, printed in 1988” using only those two records. Include both dates and make the gap in the evidence clear.",
      ],
      result: "Harbor Steps. The sketch dates to 1988 and a sale of the finished print is recorded in 1991. The printing date remains unknown.",
    },
    faq: [
      "How can I let Codex check a quote if Perplexity can’t post it?",
      "Copy the setup fee, unit price, quantity and source onto the question yourself. In the Codex CLI, use codex mcp login sharelist after adding the server, then select the pricing list.",
    ],
  },
  "mistral-and-opencode": {
    intro: "Put a design change from Mistral Vibe on a shared list. Use OpenCode to look for color names that a broad search and replace would catch by mistake.",
    mine: {
      title: "Studio swatch rename",
      format: "tasks",
      items: ["Limit the edit to one swatch", "Preserve the old poster credit"],
      prompts: [
        "Plan a rename from Rose to Coral in a palette containing Rose, Dusty Rose and Rosewood. Specify which swatch names should change.",
        "Check the rule against a poster whose color field is Rose and whose printed credit reads “Design by Rose”. Describe the two fields after the edit.",
      ],
      result: "Match the exact swatch in color fields only. The poster switches to Coral. Dusty Rose, Rosewood and the credit “Design by Rose” stay intact.",
    },
    friends: {
      title: "Understudy in the web program",
      format: "research",
      items: ["Which performances need a cast change?", "What should the weekend overview say?"],
      prompts: [
        "Name the actor playing Finch on Saturday afternoon, Saturday evening and Sunday evening. Bea has the role and Jo covers Saturday evening only.",
        "Check the proposed headline “Jo plays Finch this weekend” against the schedule. Write a correction that mentions both actors and fits in 14 words.",
      ],
      result: "Bea plays both the matinee and Sunday show. The overview can say “Jo plays Finch Saturday evening. Bea plays Finch at the other shows.”",
    },
    faq: [
      "Can my friend review the cast change without joining Vibe Work?",
      "Yes. Put the three performances in ShareList. Your friend can check their OpenCode connection with opencode mcp list or add the corrected headline in a browser.",
    ],
  },
  "hermes-and-jetbrains": {
    intro: "Copy a studio booking rule from JetBrains AI Assistant into ShareList by hand. Ask Hermes Agent to check a reservation that starts at closing time.",
    mine: {
      title: "Etching press bookings",
      format: "research",
      items: ["Can the next artist start at noon?", "How late can a short session start?"],
      prompts: [
        "Check a new noon to 1 p.m. session against an existing 11 a.m. to noon booking. The press changes hands at the exact end time with no cleanup gap.",
        "Find the latest start for a 30-minute session if the room closes at 5 p.m. and every session must finish by closing. Evaluate a request to start at 5.",
      ],
      result: "Noon is available because the first booking ends then. The last half hour starts at 4:30 p.m. A 5 p.m. start would run past closing.",
    },
    friends: {
      title: "Audio tour stop numbers",
      format: "tasks",
      items: ["Reconcile wall labels with audio tracks", "Resolve a duplicate track number"],
      prompts: [
        "Match wall stops 7, 8 and 9 to tracks 07, 08 and 10 by numeric value. Identify the silent stop and the recording with no label.",
        "Review a proposed recording named 8 for the silent stop. Explain the collision and give the correct two-digit track number.",
      ],
      result: "Stop 9 lacks audio and track 10 has no label. A recording called 8 would compete with 08, so the new recording needs number 09.",
    },
    faq: [
      "Can I use the Hermes Agent sign-in instructions in JetBrains AI Assistant?",
      "The --auth oauth option belongs to the Hermes CLI. ShareList hasn’t verified private sign-in for JetBrains AI Assistant. Enter the track numbers and your checked matches by hand.",
    ],
  },
  "instinct-and-kiro": {
    intro: "Text Instinct a short museum sign idea and type the wording into ShareList. A friend using Kiro can check the same message against the kiosk layout.",
    mine: {
      title: "Print archive empty screens",
      format: "tasks",
      items: ["Write the first visit message", "Give a visitor a way back"],
      prompts: [
        "Draft a message of five words or fewer for a new print collection with no artwork yet.",
        "Rewrite the message for an archive with 80 prints where a search finds none. Suggest a two-word button that restores the full collection.",
      ],
      result: "An empty collection can say “No prints yet.” An unsuccessful search needs “No matching prints” and a “Clear search” button.",
    },
    friends: {
      title: "Open studio kiosk directions",
      format: "tasks",
      items: ["Make the studio easy to find", "Split the sign into two lines"],
      prompts: [
        "Describe the blue studio door as the third door on the left after the elevator. Keep the route clear without mentioning color.",
        "Fit those directions on two kiosk lines of up to 20 characters each, counting spaces. Keep the landmark, side and door number.",
      ],
      result: "The first line reads “After the elevator” and the second reads “Third door on left”. Each takes 18 characters and the route works without color.",
    },
    faq: [
      "How do I get a line from an Instinct text into a Kiro review?",
      "Type just the sign wording into the shared task. Instinct has no verified private connection here. If Kiro can’t read the list, give your reviewer the two lines and the 20-character limit in their browser.",
    ],
  },
  "chatgpt-and-zed": {
    intro: "Draft a museum map description in ChatGPT. Put the route on a private list so a friend using Zed Agent can check the text for the mobile view.",
    mine: {
      title: "Pocket museum map",
      format: "tasks",
      items: ["Describe the route past the fountain", "Replace the missing map legend"],
      prompts: [
        "Write one sentence for a map showing a route from the lobby past a fountain to the first door on the right. The door leads to the print room.",
        "Check the proposed mobile caption “Follow the dotted line to P” when the legend is hidden. Replace it with directions that still work without the drawing.",
      ],
      result: "The letter P needs the missing legend. A standalone caption reads “From the lobby, pass the fountain and take the first door on the right for the print room.”",
    },
    friends: {
      title: "Uncropped portfolio thumbnails",
      format: "research",
      items: ["How much of a wide photo would a square crop lose?", "Can a border keep the whole photo visible?"],
      prompts: [
        "Calculate the width lost from each edge of a 900 by 600 pixel photo in a centered square crop. The artist’s signature sits 40 pixels from the right edge.",
        "Fit the original photo inside a 300 by 300 pixel tile without cropping or stretching. Center it and give the height of each horizontal border.",
      ],
      result: "A square crop removes 150 pixels per side and cuts off the signature. A 300 by 200 image with 50 pixels above and below keeps it visible.",
    },
    faq: [
      "What should I put in Zed’s Authorization field for my ChatGPT list?",
      "Leave it empty when adding the remote server so Zed Agent can request its own sign-in. Check the account and list in the browser. If that fails, copy the map sentence into the review task yourself.",
    ],
  },
  "cline-and-hark": {
    intro: "Ask Hark which parts of a stencil might fall out. Copy the checked answer into a list by hand for a second look at the cutting pattern in Cline.",
    mine: {
      title: "Block letter stencil",
      format: "research",
      items: ["Which letters need paper bridges?", "Where does a second bridge help?"],
      prompts: [
        "Count the enclosed centers in BOAT. B has two, O and A have one each and T has none. Allow one paper bridge to hold each center in place.",
        "Revise the cut plan so the large center of O has a bridge at the top and bottom. Keep the other letters unchanged and give the new count by letter.",
      ],
      result: "The first plan needs four bridges. Reinforcing the O brings the total to five, with two each on B and O, one on A and none on T.",
    },
    friends: {
      title: "Artist slideshow revisions",
      format: "tasks",
      items: ["Keep viewers on the current artwork", "Choose a fallback for a removed slide"],
      prompts: [
        "Keep the viewer on Clay when a title card appears before Ink, Clay and Glass. Give the old and new positions and explain how to identify the slide.",
        "Remove Clay from the revised sequence. Use the next surviving artwork as the fallback and describe what happens to its position.",
      ],
      result: "Following the name keeps Clay in view as it moves from second to third. If Clay is removed, Glass moves up from fourth to third and becomes the active slide.",
    },
    faq: [
      "Can Hark inspect the slideshow in my friend’s Cline session?",
      "A shared list gives no access to an editor session. Give Hark a public example of the slide order and add its suggested fallback to the task manually. Your friend can compare it with the Cline plan.",
    ],
  },
  "cline-and-github-copilot": {
    intro: "Share a poster export rule from Cline as a list item. A friend using GitHub Copilot in VS Code can check the pixel count before the file goes to print.",
    mine: {
      title: "Poster bleed calculator",
      format: "tasks",
      items: ["Allow for bleed on four edges", "Check the exported pixel dimensions"],
      prompts: [
        "Calculate the canvas size for a 10 by 14 inch poster with an extra eighth of an inch on every edge for trimming. Keep the portrait orientation.",
        "Convert the full canvas to pixels at 300 pixels per inch. Explain what a 3000 by 4200 pixel export leaves out.",
      ],
      result: "The canvas measures 10.25 by 14.25 inches, or 3075 by 4275 pixels. The smaller export includes only the trimmed poster.",
    },
    friends: {
      title: "Festival program imports",
      format: "research",
      items: ["Which rows describe the same performance?", "Can two stages use the same title and time?"],
      prompts: [
        "Group three listings for Tin Stars on the Dock stage. Two say Friday at 7 and one says Saturday at 7. Treat an exact repeat as a duplicate.",
        "Add Tin Stars at 7 on Friday on the Loft stage. Identify the fields needed to keep separate performances and give the final count.",
      ],
      result: "The two Friday Dock entries combine. Matching on title, day, time and stage preserves Saturday at the Dock and Friday at the Loft for three shows in all.",
    },
    faq: [
      "Does a personal VS Code setup also configure the Cline extension?",
      "GitHub Copilot uses the HTTP server option in VS Code. Cline has a separate Remote Servers panel with its own authentication step. Check access in both before sharing a print job.",
    ],
  },
  "claude-code-and-devin": {
    intro: "Trace a prop checkout in Claude Code and save the sequence on a shared list. A friend can use Devin Desktop to review what a double scan should do.",
    mine: {
      title: "Backstage prop scanner",
      format: "tasks",
      items: ["Ignore a repeated checkout scan", "Recognize a fresh loan after return"],
      prompts: [
        "Trace two checkout scans for crown C4 in a row. Allow only one active loan per prop. Give the expected message on the second scan.",
        "Continue with a return scan and a new checkout of C4. Count loans opened during the whole sequence and loans still active at the end.",
      ],
      result: "The second scan should say “Already checked out.” A return frees C4 for a new loan. The sequence opens two loans and ends with one active.",
    },
    friends: {
      title: "Stage monitor orientation",
      format: "research",
      items: ["Where should the red chair appear in the mirror view?", "Which labels should stay readable?"],
      prompts: [
        "Reverse this audience view for the cast monitor, from left to right. A red chair sits on the left, a trunk in the center and a lamp on the right.",
        "Place a readable “Chair” caption above its object. Compare flipping the whole labeled image with drawing the caption after the flip.",
      ],
      result: "The cast sees lamp, trunk, chair from left to right. Flip the scene first and draw “Chair” on the right afterward to avoid backward lettering.",
    },
    faq: [
      "Why can’t my friend see a Claude Code preview in Devin Desktop?",
      "A preview on your computer can be local to that machine. Share the object positions and expected caption on the task. Your friend can review the layout in Devin Desktop without opening your local preview.",
    ],
  },
  "grok-and-mistral": {
    intro: "Put a gallery talk schedule from Grok on a list. Use Mistral Vibe to check how much of the tour can stay if visitors arrive ten minutes late.",
    mine: {
      title: "Lunch break gallery talk",
      format: "research",
      items: ["How much time is left for questions?", "Which stop can we skip after a late start?"],
      prompts: [
        "Plan a 35-minute talk with a 3-minute welcome, three 8-minute stops and two 2-minute walks. Give the remaining time for questions.",
        "Shorten the visit by 10 minutes. Keep the first and last stops and the original question time. A direct walk between those two stops takes 2 minutes.",
      ],
      result: "The full talk leaves four minutes for questions. Skipping the middle stop and walking directly to the last saves ten minutes, preserving the full discussion.",
    },
    friends: {
      title: "Zine fair display supplies",
      format: "shopping",
      items: ["Clear sleeves for 36 zines", "Standing holders for six titles"],
      prompts: [
        "Find the cheapest way to cover 36 copies with whole packs of sleeves. Compare packs of 10 at $3 with packs of 20 at $5.50 and count the spares.",
        "Choose six single holders at $2 each or two three-slot racks at $5 each. Include the sleeve expense and check a $22 display budget.",
      ],
      result: "Two packs of 20 leave four spare sleeves and cost $11. Two racks bring the display to $21, a dollar under budget. Singles would push it to $23.",
    },
    faq: [
      "Where can I check the Grok estimate if I can’t add a connector in Vibe Work?",
      "Open the shopping item in ShareList and record the two pack prices by hand. Vibe Work on the web may require an admin to add a custom connector. You can still compare the public quantities in Mistral Vibe.",
    ],
  },
  "copilot-studio-and-openclaw": {
    intro: "Save a museum desk reply from Copilot Studio on a private list. A friend using OpenClaw can check whether it explains what a day pass covers.",
    mine: {
      title: "Day pass desk replies",
      format: "tasks",
      items: ["Explain the two admission rules", "Answer a visitor with a workshop ticket"],
      prompts: [
        "Answer a day pass holder who wants to join the pottery workshop. All gallery visitors need a day pass. The workshop requires a separate ticket.",
        "Handle the reverse case. A pottery ticket admits one person to the workshop only. Explain what the visitor needs to see the galleries afterward.",
      ],
      result: "A pass holder needs a pottery ticket for the workshop. A pottery ticket holder who wants to visit the galleries afterward needs a day pass.",
    },
    friends: {
      title: "Sketch kit return desk",
      format: "research",
      items: ["How many full kits can we lend again?", "Which pieces should the next shift look for?"],
      prompts: [
        "Count complete kits after a workshop returns 12 boards, 21 pencils and 11 erasers. Each kit needs one board, two pencils and one eraser.",
        "Keep the finished kits for the next group of 12 sketchers. Count the loose parts and work out what else is needed for one kit per person.",
      ],
      result: "Ten kits are ready. The remaining two boards, one pencil and one eraser need three more pencils and one more eraser to make 12 kits.",
    },
    faq: [
      "Can two desk volunteers use one sign-in for Copilot Studio and OpenClaw?",
      "Check whose credentials Copilot Studio uses and set up separate accounts on a shared OpenClaw installation. If you can’t tell who can run either tool, use the public pass rules and enter each reviewed reply by hand.",
    ],
  },
  "goose-and-zed": {
    intro: "Share an edit history from Goose on a list. Ask Zed Agent what Redo should offer after a photographer undoes a crop and chooses a new edit.",
    mine: {
      title: "Darkroom undo history",
      format: "tasks",
      items: ["Trace two undo steps", "Start a new edit from that point"],
      prompts: [
        "Build a photo edit history in this order. Brighten the image, crop it and add grain. Predict the visible changes after two undos and the next redo.",
        "Return to the point after two undos. Rotate the image instead of redoing the crop. Apply a rule that discards the redo history after a new edit.",
      ],
      result: "Two undos leave only the brightness change. Redo would restore the crop without the grain. Rotating after the two undos keeps the brightness change and clears Redo.",
    },
    friends: {
      title: "Print storage drawers",
      format: "research",
      items: ["Will the largest etching fit in the shallow drawer?", "Which drawer leaves room for the protective folder?"],
      prompts: [
        "Fit a 19 by 25 inch etching into a drawer with 26 by 20 inches of usable space. Allow a quarter turn and show the clearance on each axis.",
        "Add a folder extending one inch beyond every edge of the print. Compare the first drawer with a second drawer measuring 28 by 22 inches inside.",
      ],
      result: "The bare print fits sideways with an inch to spare in each direction. Its 27 by 21 inch folder needs the second drawer.",
    },
    faq: [
      "What if Goose asks for registration before I can share the edit history?",
      "Use the Goose remote authentication guide to check its requirements. If registration blocks you, type the three edits into ShareList. Your reviewer can replay them on paper or ask Zed Agent about the redo order.",
    ],
  },
  "cursor-and-hark": {
    intro: "Put a pen plotter route from Cursor on a shared list. Give Hark the public drawing instructions and add its review by hand before plotting the design.",
    mine: {
      title: "Single stroke house drawing",
      format: "research",
      items: ["Where can the pen start and finish?", "Which path draws every line once?"],
      prompts: [
        "Sketch a square with a triangular roof sharing the square’s top edge. Count the lines meeting each corner and find the two points with an odd count.",
        "Trace the house from one odd corner to the other. Name each turn in order. Keep the pen down, include the top edge of the square and draw each line once.",
      ],
      result: "The two upper corners each meet three lines. One route goes upper left, lower left, lower right, upper right, roof peak, upper left, upper right.",
    },
    friends: {
      title: "Sailcloth exhibition label",
      format: "tasks",
      items: ["Separate visible details from interpretation", "Write the short wall label"],
      prompts: [
        "Review the claim “These retired sails mourn a lost harbor.” The artist confirms only that six used sails hang in a row with their repaired seams visible.",
        "Write a wall label under 25 words using the confirmed details. Give visitors a question about the seams and leave the artist’s intentions open.",
      ],
      result: "Six used sails hang in a row, their repaired seams still visible. Where does your eye follow the stitching?",
    },
    faq: [
      "Can my friend check a Cursor drawing in Hark without the source file?",
      "Yes. Describe the six lines and their meeting points in plain text. ShareList hasn’t verified a custom connection for Hark, so have your friend enter the reviewed path on the question.",
    ],
  },
  "goose-and-jetbrains": {
    intro: "Compare keyboard navigation ideas from Goose and JetBrains AI Assistant on a list. Copy the JetBrains notes by hand to check an uneven row of photos.",
    mine: {
      title: "Photo grid keyboard controls",
      format: "tasks",
      items: ["Handle a short last row", "Remember the preferred column"],
      prompts: [
        "Lay out seven photos in order with four columns. From photo 4, move down to the closest available column in the final row. Identify the destination.",
        "Predict the return move using the current column and then the original column. Recommend the rule that gets the viewer back to the starting photo.",
      ],
      result: "Down moves from 4 to 7. Following the current column returns to 3. Remembering column four brings the visitor back to photo 4.",
    },
    friends: {
      title: "Two-color workshop rotation",
      format: "research",
      items: ["When can we print the second color?", "Can another group print while the ink dries?"],
      prompts: [
        "Schedule a 12-minute blue pass starting at 10 a.m. followed by 20 minutes of drying before a red pass. Find the earliest red start.",
        "Fit another group’s 15-minute blue pass and a 5-minute color change into the drying window on the same press. Give the handoff times and any spare minutes.",
      ],
      result: "The first blue pass ends at 10:12. The second group can print until 10:27, leaving exactly five minutes to switch to red for 10:32.",
    },
    faq: [
      "Why does my JetBrains review need a manual step even if Goose signs in?",
      "Each app handles sign-in separately. ShareList hasn’t verified OAuth for JetBrains AI Assistant. Record the predicted photo numbers yourself so the Goose reviewer can compare both paths.",
    ],
  },
  "devin-and-instinct": {
    intro: "Describe a print order status in Devin Desktop. Save the rule on a list, text Instinct a sample and enter the clearest pickup wording by hand.",
    mine: {
      title: "Studio pickup messages",
      format: "tasks",
      items: ["Distinguish printing from packing", "Write the ready message"],
      prompts: [
        "Write a short status for a poster that has finished printing but still needs trimming and packing. Tell the customer to wait.",
        "Change the wording for a packed order at the front desk. Keep the pickup message under 45 characters and name the desk.",
      ],
      result: "While the poster is unfinished, show “Trimming and packing. Please wait.” Once packed, show “Ready for pickup at the front desk.”",
    },
    friends: {
      title: "Marquee schedule correction",
      format: "tasks",
      items: ["Correct the matinee notice", "Keep the evening show clear"],
      prompts: [
        "Revise “Saturday matinee 3 PM, Hall A” for a move to 4 PM in Hall B. Keep the day and show type.",
        "Add a second line confirming that Saturday’s 8 PM show stays in Hall A. Fit each line in 30 characters using short day names.",
      ],
      result: "Two marquee lines keep the move specific. “Sat matinee 4 PM, Hall B” and “Sat evening 8 PM, Hall A” both fit.",
    },
    faq: [
      "How can a friend suggest edits by text while I work in Devin Desktop?",
      "Give them the public marquee wording and character limit. They can text Instinct and enter the corrected lines in ShareList by hand. You can compare the result with your local preview in Devin Desktop.",
    ],
  },
  "github-copilot-and-instinct": {
    intro: "Type a title suggestion from Instinct into ShareList. Use GitHub Copilot in VS Code to check line breaks before your friend sets the lettering.",
    mine: {
      title: "Pocket atlas cover lettering",
      format: "research",
      items: ["Where should the cover title break?", "Will a longer subtitle fit on one line?"],
      prompts: [
        "Set “Pocket Atlas of Rain” on two lines with 12 character spaces per line. Keep whole words and fill the first line as far as possible.",
        "Count every character in “Field Notes 2” under the same limit. Suggest a shorter subtitle that keeps the idea of a notebook and the volume number.",
      ],
      result: "“Pocket Atlas” fills 12 spaces and “of Rain” takes seven. “Field Notes 2” needs 13. “Notebook 2” keeps the volume number and fits in ten.",
    },
    friends: {
      title: "Spoiler check for the playbill",
      format: "tasks",
      items: ["Flag the ending in the teaser", "Keep the question open"],
      prompts: [
        "Mark the spoiler in “A violin vanishes at rehearsal. The conductor hid it in the piano.” Preserve the event that starts the mystery.",
        "Turn the safe part into a teaser of 15 words or fewer. End with a question and avoid naming the culprit or hiding place.",
      ],
      result: "The second sentence reveals the culprit and hiding place. A shorter teaser reads “A violin vanishes at rehearsal. Who took it?”",
    },
    faq: [
      "Do I need to give Instinct my VS Code setup to check a title?",
      "No. Text Instinct the public title and line length, then copy your preferred break into the list yourself. A friend using GitHub Copilot in VS Code can count the characters from that example.",
    ],
  },
  "claude-code-and-hermes": {
    intro: "Use a private list to share a storyboard timing check from Claude Code. Ask Hermes Agent to locate the exact frame where the second shot begins.",
    mine: {
      title: "Storyboard frame boundaries",
      format: "research",
      items: ["Which frame starts the second shot?", "How long does the finished sequence run?"],
      prompts: [
        "Number frames from zero at 12 frames per second. The opening shot lasts 2.5 seconds. Give its final frame and the first frame of the next shot.",
        "Add an 18-frame close-up and a 12-frame title card with no overlap. Calculate the total running time and the final frame number.",
      ],
      result: "The opening uses frames 0 through 29. The close-up begins at 30 and the title starts at 48. All 60 frames run for five seconds, ending on frame 59.",
    },
    friends: {
      title: "Mural panel hanging order",
      format: "tasks",
      items: ["Map the alternating panel numbers", "Identify the neighbors of panel seven"],
      prompts: [
        "Arrange panels 1 through 12 in three rows of four. Start at the upper left, move right across the first row and reverse direction on each new row.",
        "Locate panel 7 on that wall. Name the panels immediately above, below, left and right so a second installer can check the seams.",
      ],
      result: "The middle row reads 8, 7, 6, 5 from left to right. Panel 7 sits below 2 and above 10, with 8 on its left and 6 on its right.",
    },
    faq: [
      "How can I compare the panel map if only Claude Code sees the list?",
      "Check the active server in Claude Code with /mcp. Hermes Agent uses its own browser authorization. If that fails, share the three rows as text and have your friend record the neighbor check manually.",
    ],
  },
} satisfies PairBatch;
