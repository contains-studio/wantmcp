import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "devin-and-wabi": {
    intro: "Save a sample pottery tag from Devin Desktop on a shared list. A friend using Wabi can compare it with the space on a real shelf.",
    mine: {
      title: "Pottery shelf tags",
      format: "tasks",
      items: ["Fit the bowl name on a tag", "Make room for the maker’s mark"],
      prompts: [
        "Break “Dappled cereal bowl” across two lines of up to 12 characters each. Keep whole words and the original order.",
        "Reserve the second line for maker code R17. Shorten the first line to 12 characters, keeping the finish and the word “bowl”.",
      ],
      result: "“Dappled” and “cereal bowl” fit on separate lines. For the maker’s tag, “Dappled bowl” fills the first 12 spaces and leaves the next line free for R17.",
    },
    friends: {
      title: "Two pouches for the fair",
      format: "shopping",
      items: ["Navy zipper", "Striped lining"],
      prompts: [
        "Choose a pair of 20 cm navy zippers. Singles cost $3 each and a pack of four costs $8. Spend as little as possible today.",
        "Use what remains of our $11 budget for two 20 by 30 cm lining panels. Compare one $5 piece measuring 40 by 30 cm with two $3 precut panels.",
      ],
      result: "Buy two loose zippers for $6. The $5 piece divides into two panels without waste, bringing the total to $11.",
    },
    faq: ["Does Wabi need an API key from my friend’s Devin setup?", "Leave the optional key blank in Wabi’s Custom MCP screen and continue to sign in yourself. If Devin Desktop can’t post the sample, your friend can type the two tag lines into ShareList."],
  },
  "cursor-and-jetbrains": {
    intro: "Put a pattern reader’s tricky inputs on a list from Cursor. Add a JetBrains AI Assistant review by hand so you can compare both readings.",
    mine: {
      title: "Inches in a sewing pattern",
      format: "tasks",
      items: ["Normalize the seam measurements", "Flag a broken fraction"],
      prompts: [
        "Design a parser example that converts “1 1/2 in” and “1.50 in” to the same number of inches. Retain the original text for display.",
        "Add “1 1/0 in” to the examples. Specify what to highlight and what the reader should see instead of a calculated width.",
      ],
      result: "Both valid entries store 1.5 and keep their original labels. Highlight the zero in the third entry, leave the width blank and show “Use a denominator greater than zero.”",
    },
    friends: {
      title: "Weaving chart in grayscale",
      format: "research",
      items: ["Which threads look identical on paper?", "How can we mark the difference without color?"],
      prompts: [
        "Review a print preview where rust and moss both print medium gray and cream prints white. Identify the ambiguity in a rust, cream, moss stripe.",
        "Give the two matching grays distinct single-letter marks based on their names. Keep white cells empty and sketch the three-cell row in brackets.",
      ],
      result: "The two outside threads look alike. A legend with R for rust and M for moss makes the row readable as [R][ ][M] on a black and white printer.",
    },
    faq: ["Can I open the Cursor install link in JetBrains AI Assistant?", "The link targets Cursor on a computer. JetBrains AI Assistant has its own HTTP settings, and we couldn’t verify private sign-in. Try the sample fractions there and copy the review back yourself."],
  },
  "devin-and-hermes": {
    intro: "Use a list to carry a booking rule from Devin Desktop to Hermes Agent. Try a cancellation on paper before changing the sewing club calendar.",
    mine: {
      title: "The last embroidery machine",
      format: "tasks",
      items: ["Define the waiting order", "Handle a late cancellation"],
      prompts: [
        "Describe who gets a single embroidery machine if tickets B, A and C arrive in that order. Keep one active reservation and a queue in arrival order.",
        "Walk through the same queue when A withdraws and then B cancels. Give the active ticket and remaining queue after each change.",
      ],
      result: "B starts with the reservation and A waits ahead of C. When A leaves, B keeps the machine. B’s cancellation moves C into the slot and empties the queue.",
    },
    friends: {
      title: "Repair the missing stripe",
      format: "research",
      items: ["What belongs in the gap on row five?", "Does the second copy repeat correctly?"],
      prompts: [
        "Infer the missing stripe in a repeating three-row design. The six rows read gold, ink, ink, gold, blank, ink. Give the complete repeat.",
        "Compare that repeat with a friend’s draft of rows seven through twelve, in order gold, ink, ink, ink, gold, ink. Identify the smallest swap that repairs it.",
      ],
      result: "Row five is ink. Each repeat goes gold, ink, ink. Swapping rows ten and eleven restores the second copy.",
    },
    faq: ["Can I use the Hermes authorization link to set up Devin Desktop too?", "Open the Hermes Agent authorization link in your own browser. Configure Devin Local separately under This computer. Both connections are untested, so keep a browser copy of the queue handy."],
  },
  "grok-bot-and-kiro": {
    intro: "Collect the words shoppers use for a button in Grok Bot. Put them on a list so a Kiro user can turn them into cases for a catalog search.",
    mine: {
      title: "Find a pearl button",
      format: "tasks",
      items: ["Group the catalog aliases", "Keep the pearl beads out"],
      prompts: [
        "Write a search rule for a shop where “pearl” and “mother of pearl” describe the same finish. Keep button and bead as separate product types.",
        "Predict the matches for “pearl button” among a mother of pearl button, a pearl bead and a brass button. Explain each exclusion.",
      ],
      result: "Treat both finish names as pearl and require a type match. Only the mother of pearl button qualifies. The bead has the wrong product type and the brass button has the wrong finish.",
    },
    friends: {
      title: "Studio cubby reminders",
      format: "tasks",
      items: ["Write the cubby reminder", "Check the note on a shared cubby"],
      prompts: [
        "Draft a note under 55 characters asking members to clear cubby 8 by Friday. Leave the member’s name off the note.",
        "Two people share cubby 8, and only the top basket needs clearing. Revise the note to preserve the number, deadline and character limit.",
      ],
      result: "“Clear cubby 8 by Friday” would empty both baskets. “Clear the top basket in cubby 8 by Friday” leaves the second person’s supplies in place.",
    },
    faq: ["Why does Kiro have an install link when Grok Bot needs more steps?", "Kiro offers a link for its IDE. For a custom connector in Grok Bot, use Connect apps on the desktop and choose Remote HTTPS. Keep the catalog examples in ShareList if sign-in fails."],
  },
  "claude-code-and-claude-code": {
    intro: "Pass a stitch chart between two Claude Code sessions on one list. A friend can review the chart’s coordinates without opening your project.",
    mine: {
      title: "Cross-stitch grid origin",
      format: "tasks",
      items: ["Map the corners of the chart", "Catch the shifted heart"],
      prompts: [
        "Map a 5 by 3 chart to zero-based column and row coordinates. Start at the upper left and give the coordinate pair for each corner.",
        "Use that map to check a heart centered on the middle cell. A draft puts its center at column 3, row 2. Give the correction in words and coordinates.",
      ],
      result: "The corners are (0, 0), (4, 0), (0, 2) and (4, 2). Move the heart one cell left and one up to (2, 1).",
    },
    friends: {
      title: "Quilt show program",
      format: "tasks",
      items: ["Sort the entries by title", "Resolve two identical titles"],
      prompts: [
        "Sort “The Bay”, “Orchard” and “A Garden” alphabetically for a program. Ignore leading A and The but preserve each title in print.",
        "A second “The Bay” arrives. The original entry is Q9 and the new one is Q2. Break title ties by ascending entry number and give the full order.",
      ],
      result: "The titles sort under Bay, Garden and Orchard. The final order is The Bay (Q2), The Bay (Q9), A Garden, Orchard. Both quilts stay in the show.",
    },
    faq: ["How can I tell a friend’s Claude Code review from my second session?", "Check the list’s people and agents to see who connected Claude Code. For two sessions of your own, label the notes “chart draft” and “coordinate review” so the roles stay clear."],
  },
  "cline-and-jetbrains": {
    intro: "Give Cline a sleeve sizing example and save the rule on a list. Copy a JetBrains AI Assistant check back by hand before revising the pattern.",
    mine: {
      title: "Sleeve width calculator",
      format: "tasks",
      items: ["Account for both seams", "Prevent a second allowance"],
      prompts: [
        "Write a formula for a flat sleeve panel that needs a 32 cm finished width plus 1.5 cm on each side. Give the cut width.",
        "A maker enters the cut width from that example and selects “allowances included”. Define what the calculator should return and flag the double-counted value.",
      ],
      result: "Add 3 cm to the finished width to get 35 cm. With allowances included, the cut width stays at 35 cm. A result of 38 cm adds both seams twice.",
    },
    friends: {
      title: "Glaze tile archive",
      format: "research",
      items: ["Which tile labels collide?", "Can a short batch code keep them distinct?"],
      prompts: [
        "Look for duplicate labels if the archive uses color and tile number. The samples are blue 4 from May, green 4 from May and blue 4 from June.",
        "Give each sample a unique label using its color initial, tile number and two-digit month in that order. Keep each label to four characters.",
      ],
      result: "Both blue tiles would read “blue 4”. Label the May samples B405 and G405 and the June sample B406 so each archive entry has its own code.",
    },
    faq: ["Where should I look for Authenticate after adding the server?", "In Cline, check Configure under Remote Servers. For JetBrains AI Assistant, ShareList sign-in remains unverified. You can still review the fictional tile codes and enter them by hand."],
  },
  "gemini-and-gemini": {
    intro: "Use one list across Gemini CLI sessions to keep track of yarn lots. A friend can check a substitute against the original order from home.",
    mine: {
      title: "One dye lot per scarf",
      format: "research",
      items: ["Which yarn lots can cover a scarf?", "Can we fill a second order from the leftovers?"],
      prompts: [
        "Plan a scarf using four skeins from one dye lot. Lot Pine has six, Fern has four and Ash has three. Choose the smallest lot that can fill the order.",
        "Set aside the first scarf’s skeins. Determine whether a second scarf needing five matching skeins is possible and give the stock left by lot.",
      ],
      result: "Fern and Pine can cover the first scarf. Use all four Fern skeins, then five Pine for the second scarf. One Pine and three Ash remain.",
    },
    friends: {
      title: "Donation box checklist",
      format: "tasks",
      items: ["Find incomplete collage kits", "Route the loose supplies"],
      prompts: [
        "Each kit needs paper, a glue stick and a stencil. Box A lacks a stencil, B lacks glue and C lacks both. Make a packing checklist by box.",
        "A friend brings one stencil and one glue stick. Allocate them to finish the most kits today and name the next supplies to request.",
      ],
      result: "Give the stencil to A and the glue stick to B. Two kits are ready. C still needs one of each, so ask for a stencil and a glue stick together.",
    },
    faq: ["Do we both run the Gemini CLI sign-in command on my computer?", "For two people, each should run /mcp auth sharelist in their own Gemini CLI and check their account. If you’re resuming your own work, check whether the new session can see the scarf question first."],
  },
  "opencode-and-wabi": {
    intro: "Put the text of a stitch counter from OpenCode on a list. A friend using Wabi can help choose a shorter label for a narrow display.",
    mine: {
      title: "Pocket stitch counter",
      format: "tasks",
      items: ["Choose a compact row label", "Check the jump to three digits"],
      prompts: [
        "Compare “Row 8 of 120” with “8/120” for a display that fits seven characters including spaces. Keep the current row and the total visible.",
        "Expand the shorter label for row 99 and then row 100. Give the exact text and character count for each without adding leading zeros.",
      ],
      result: "The compact label starts at 8/120. It grows from 99/120 at six characters to 100/120 at seven, so the row count fits through the end.",
    },
    friends: {
      title: "Paper lantern kits",
      format: "shopping",
      items: ["Translucent paper sheets", "Matching paper handles"],
      prompts: [
        "Find the fewest packs of 8 sheets for 10 decorative lanterns at 2 sheets apiece. Keep spare sheets available for handles.",
        "Cut two handles per spare sheet. Figure out how many packs of five precut handles a friend should pick up if each lantern needs one.",
      ],
      result: "Three paper packs give 24 sheets. Four spare sheets make eight handles. Buy one pack for the last two handles and save the other three.",
    },
    faq: ["How do I check the OpenCode connection if Wabi already shows the list?", "Run opencode mcp list on the computer running OpenCode. If it needs authorization, try opencode mcp auth sharelist. Wabi’s sign-in covers its own connection only."],
  },
  "copilot-studio-and-goose": {
    intro: "Share a workshop helper’s draft reply from Copilot Studio on a list. Give a Goose user the return rules to check where the reply falls short.",
    mine: {
      title: "Renew a borrowed loom",
      format: "tasks",
      items: ["Calculate the renewal date", "Explain a waitlist exception"],
      prompts: [
        "Reply to a first renewal request for a loom due May 8. The club grants one extra week from the due date if nobody is waiting. The queue is empty.",
        "Check the reply against a corrected record showing a member was already waiting. Explain the decision and tell the borrower when to return the loom.",
      ],
      result: "An empty queue would allow a renewal through May 15. The corrected reply reads “Another member is waiting, so please return the loom on May 8.”",
    },
    friends: {
      title: "Fabric swap intake",
      format: "research",
      items: ["Which donations qualify as yardage?", "What should the helper ask about a mystery roll?"],
      prompts: [
        "Sort a 60 cm strip, a 95 cm piece and a roll of unknown length. Our swap labels pieces of at least 90 cm as yardage and shorter ones as scraps.",
        "Give a volunteer one yes or no question that resolves the unknown roll under that rule. Check how the wording treats a length of exactly 90 cm.",
      ],
      result: "The strip goes to scraps and the 95 cm piece goes to yardage. Ask “Is the roll at least 90 cm long?” Exactly 90 cm earns a yes and goes to yardage.",
    },
    faq: ["Should I add the Goose extension to the Copilot Studio agent?", "Configure each separately. In Copilot Studio, add a tool under the agent’s Tools and check whose sign-in it uses. Goose Desktop has its own Extensions screen for a remote connection."],
  },
  "gemini-and-openclaw": {
    intro: "Put the weaving room rota on a list with notes from Gemini CLI. Someone using OpenClaw can check when both a loom and a tutor are free.",
    mine: {
      title: "First lesson on the loom",
      format: "research",
      items: ["When is a supervised loom free?", "Will the session still fit after setup?"],
      prompts: [
        "Find the overlap between a loom booking window of 2:10 to 3:20 and a tutor’s shift from 2:30 to 3:30. Both are in the afternoon.",
        "Fit 10 minutes of supervised setup and a 45-minute lesson into that overlap. If it falls short, give the longest possible lesson and finish time.",
      ],
      result: "The overlap runs from 2:30 to 3:20. Setup takes the first ten minutes, leaving a 40-minute lesson ending at 3:20. Trim five minutes from the lesson.",
    },
    friends: {
      title: "Maker fair booth map",
      format: "tasks",
      items: ["Place the paper demo", "Find the spare table"],
      prompts: [
        "Four tables run from 1 to 4, left to right. Clay is at table 3 and the paper demo needs two adjoining tables. Find the only pair that works.",
        "A friend needs one free table beside the clay demo. Give directions from the paper demo, including which table to pass and which side to use.",
      ],
      result: "Paper takes tables 1 and 2. From the paper demo, walk right past the clay stall at table 3 to the spare table at 4.",
    },
    faq: ["Can a whole workshop use one OpenClaw sign-in for the rota?", "Set up separate accounts on a shared OpenClaw installation before granting list access. The person working in Gemini CLI should check their own browser sign-in and the selected list too."],
  },
  "devin-and-gemini": {
    intro: "Save a punch card preview from Devin Desktop on a shared list. Use Gemini CLI to check which rows a knitting machine would read twice.",
    mine: {
      title: "Punch card repeat preview",
      format: "tasks",
      items: ["Trace the first two repeats", "Locate a repeated edge row"],
      prompts: [
        "Write the expected row sequence for a four-row card marked A, B, C, D. Cycle from top to bottom twice and return to the top after each D.",
        "Compare the expected trace with A B C D D A B C D. Identify the first mismatch by position and suggest a single deletion.",
      ],
      result: "The expected trace is A B C D A B C D. Position five shows D where A belongs. Delete that extra D to restore the second repeat.",
    },
    friends: {
      title: "Rag rug ribbon trade",
      format: "research",
      items: ["Can we split the ribbon without joins?", "Which piece should my friend bring?"],
      prompts: [
        "Plan three unbroken ribbon lengths of 80, 65 and 55 cm from two pieces measuring 130 and 70 cm. Ignore cutting loss and state whether a split is possible.",
        "Keep the two original pieces. A friend can spare either a 50 cm or a 60 cm piece. Choose one and give a cutting plan that keeps all three lengths whole.",
      ],
      result: "The 80 cm cut leaves a 50 cm offcut, too short for either remaining length. Take the 60 cm offer, then cut 65 cm from the 70 cm piece and 55 cm from the new one.",
    },
    faq: ["Where do I check the server address if Gemini CLI misses the card?", "Check the ShareList entry in Gemini CLI’s settings.json. Devin Desktop keeps its own user configuration in Devin Local. If either connection fails, paste the eight expected row labels into the task by hand."],
  },
  "kiro-and-mistral": {
    intro: "Write a stamp preview rule in Kiro and share it on a list. A Mistral Vibe user can check the lettering against a sample impression.",
    mine: {
      title: "Stamp lettering preview",
      format: "tasks",
      items: ["Reverse the order of the letters", "Check the printed word"],
      prompts: [
        "Show the order of the letter blocks on the stamp face for “BLOOM” if the layout reverses left and right. Ignore glyph shapes.",
        "Trace the block order through one more reversal to simulate the impression. Explain why “LEVEL” alone would be a weak example for this check.",
      ],
      result: "The blocks read MOOLB across the face and BLOOM in the impression. LEVEL reads the same both ways, so it could hide a missing reversal.",
    },
    friends: {
      title: "Patchwork pattern key",
      format: "tasks",
      items: ["Pick symbols for three fabrics", "Translate the corner block"],
      prompts: [
        "Assign a unique uppercase initial to each fabric in the order sky, sand, pine. On a clash, use the fabric’s second letter in uppercase.",
        "Decode a friend’s two by two block with S A on the top row and P S below. Name the fabric that runs along a diagonal.",
      ],
      result: "S means sky, A means sand and P means pine. The top row is sky and sand, the bottom row pine and sky. Sky runs from upper left to lower right.",
    },
    faq: ["Can I share a Kiro pattern review if Vibe Work hides Connectors?", "A Mistral Vibe workspace admin can check the web connector settings. In the meantime, add the symbol key to the task yourself. A friend can decode the block in their own session."],
  },
  "github-copilot-and-mistral": {
    intro: "Save a parts export from GitHub Copilot in VS Code on a list. Ask a Mistral Vibe user to spot duplicate parts before packing frame kits.",
    mine: {
      title: "Picture frame kit export",
      format: "tasks",
      items: ["Combine matching part numbers", "Separate a new finish"],
      prompts: [
        "Sketch a packing report that sums quantities by part number. The export has two oak rails under R1, four corners under C3 and two more oak rails under R1.",
        "A second finish now uses R1 for two walnut rails. Revise the grouping rule so the original oak count survives and give the separate totals.",
      ],
      result: "The first report shows four R1 rails and four C3 corners. Grouping by part number and finish gives four oak rails, two walnut rails and four corners.",
    },
    friends: {
      title: "Exhibit photo credits",
      format: "research",
      items: ["Who gets credit for the weaving?", "What belongs on the small caption card?"],
      prompts: [
        "Read this exhibit note and identify both roles. “Mira photographed a wall hanging woven by Sol.” Keep the maker first in the credit.",
        "Fit the two credits onto a single card with a limit of 35 characters. Use the words “Woven” and “Photo” so visitors can tell the roles apart.",
      ],
      result: "Sol made the piece and Mira took the photograph. “Woven by Sol. Photo by Mira.” fits on the card with both names in the right order.",
    },
    faq: ["Should I commit my VS Code server settings with the parts export?", "Use a personal configuration for GitHub Copilot in VS Code. Share the sample rows and grouping rule on the list. A Mistral Vibe reviewer can work from those rows without your editor settings."],
  },
  "mistral-and-perplexity": {
    intro: "Save two studio quotes from Perplexity on a shared list. Use Mistral Vibe to check the booking terms against your group size.",
    mine: {
      title: "Bookbinding workshop quotes",
      format: "research",
      items: ["Which quote includes all the supplies?", "Which studio costs less for six people?"],
      prompts: [
        "Compare two class quotes. Finch says “$20 per person including all supplies.” Reed says “$15 per person plus a required $24 group materials pack.”",
        "Calculate the full price for six people at each studio. Give the savings and quote the line that explains why the cheaper class still needs a materials charge.",
      ],
      result: "Finch includes supplies and costs $120. Reed costs $90 plus the “required $24 group materials pack” for $114 altogether. Reed saves the group $6.",
    },
    friends: {
      title: "Borrow a quilt stand",
      format: "research",
      items: ["Which stand can hold the full quilt width?", "Can we collect it after work?"],
      prompts: [
        "Check these loan cards for a quilt 180 cm wide. Stand Elm spans 140 to 175 cm, Ash spans 160 to 190 cm and Fir spans 180 to 200 cm. Endpoints count.",
        "A friend can collect at 6 pm. Elm closes at 7 pm, Ash at 5 pm and Fir at 6:30 pm. Pick a suitable stand and give the collection window left at arrival.",
      ],
      result: "Ash and Fir fit the width. Of the two, only Fir is available for pickup at 6 pm, with half an hour before closing. Set the stand to its narrowest width.",
    },
    faq: ["What should accompany a Perplexity price in the Mistral Vibe review?", "Include the exact line about supplies and say whether the fee applies to a person or the whole group. If Perplexity’s remote connector is unavailable, copy that excerpt into the answer yourself."],
  },
  "devin-and-zed": {
    intro: "Move a sewing pattern’s layer rules from Devin Desktop to a shared list. A Zed Agent user can check which lines belong on the printout.",
    mine: {
      title: "Print one pattern size",
      format: "tasks",
      items: ["List the visible pattern layers", "Clear the old size on switching"],
      prompts: [
        "Describe a preview with separate layers for guides, grain arrows, size S and size M. Always show guides and arrows. Select size M and list the visible layers.",
        "Switch the preview to S. A draft still shows both seam outlines. Specify the expected layers and the single layer that needs to disappear.",
      ],
      result: "The first preview shows guides, arrows and M. The second keeps the two common layers, shows S and hides M to leave one seam outline.",
    },
    friends: {
      title: "Bead chart plain text",
      format: "tasks",
      items: ["Preserve empty edge cells", "Check a shortened row"],
      prompts: [
        "Encode a five-cell bead row as text using a dot for each empty cell and B for each bead. Only positions two and four contain beads.",
        "A friend receives “B.B” after an export. Compare it with the intended row and explain how to restore the two outside cells without moving the middle gap.",
      ],
      result: "The full row reads “.B.B.”. The short copy lost an empty cell at each end. Add one dot before the first B and one after the last B.",
    },
    faq: ["Do I copy Devin’s authorization details into Zed Agent?", "Leave Authorization empty when adding the remote server in Zed so it can request OAuth. Check for a separate browser sign-in. If it never appears, share the visible layers as text by hand."],
  },
  "devin-and-jetbrains": {
    intro: "Save a stock correction from Devin Desktop on a list. Enter a JetBrains AI Assistant review by hand to check that undo restores both bins.",
    mine: {
      title: "Undo a spool transfer",
      format: "tasks",
      items: ["Trace a move between bins", "Check what undo restores"],
      prompts: [
        "Model moving three spools from bin A with nine spools to bin B with two. Give the new counts and a total that the transfer must preserve.",
        "An undo restores bin A but leaves bin B unchanged from the transfer. Compare those counts with a correct undo and identify the inventory error.",
      ],
      result: "The move leaves six in A and five in B, still eleven. Restoring A alone would show fourteen. Undo must return both bins to nine and two.",
    },
    friends: {
      title: "Woodwork gallery thumbnails",
      format: "research",
      items: ["Which photos would lose their edges?", "How can we keep the whole carving visible?"],
      prompts: [
        "Predict which photos a centered square crop would trim. A carving is 900 by 600 pixels, a stool is 600 by 600 and a tray is 600 by 900. Width comes first.",
        "Fit the carving photo into a 300-pixel square without cropping or stretching it. Give its displayed size and the equal margins above and below.",
      ],
      result: "The carving loses its sides and the tray loses its top and bottom. The stool fits. Scale the carving to 300 by 200 with 50 pixels of space above and below.",
    },
    faq: ["Can my friend check the gallery layout with JetBrains AI Assistant without the images?", "Yes. Give them the fictional dimensions and crop rule from the Devin Desktop example. JetBrains AI Assistant’s private sign-in is unverified, so have them enter the calculated margins by hand."],
  },
  "codex-and-grok-bot": {
    intro: "Put a crochet pattern formatter’s output from Codex on a shared list. A Grok Bot user can check whether the shorthand still reads clearly.",
    mine: {
      title: "Expand a crochet repeat",
      format: "tasks",
      items: ["Spell out the stitch sequence", "Keep the turning chain separate"],
      prompts: [
        "Expand “(sc, sc, dc) twice” for a pattern where sc means single crochet and dc means double crochet. Count each stitch type.",
        "Add “chain one” after the repeat. Show where the instruction belongs so a reader does it once. Keep it outside the count of single and double crochet stitches.",
      ],
      result: "Work two single crochets and one double crochet, then repeat that group once. That gives four singles and two doubles. Chain one at the end of the row.",
    },
    friends: {
      title: "Paint a mug voucher",
      format: "tasks",
      items: ["Clarify what the voucher covers", "Add the booking condition"],
      prompts: [
        "Replace “Pottery day for two” with one line that promises one mug to paint per guest for two guests. The voucher covers painting only.",
        "Keep the two mugs and guest count clear. Add that guests must book ahead, with a limit of 80 characters for the full voucher text.",
      ],
      result: "The voucher reads “Two guests paint one mug each (painting only). Advance booking required.” That fits the 80-character limit.",
    },
    faq: ["What if Grok Bot can read my crochet example but the reply never appears?", "Check the task in ShareList before trying again. Grok Bot posting is untested. If the reply is missing, add the expanded stitches yourself so the Codex user has one version to review."],
  },
  "claude-code-and-instinct": {
    intro: "Keep a monogram check from Claude Code on a list. Text Instinct a short sample and add the answer yourself to compare the lettering.",
    mine: {
      title: "Monogram preview limit",
      format: "tasks",
      items: ["Arrange the initials", "Add the separators"],
      prompts: [
        "Arrange the invented initials A, B, C for a monogram. C is the family initial and belongs in the middle. Keep the other two in order.",
        "Place a dot between each pair of adjacent letters. A label holds five marks in all. Check whether a final dot would also fit.",
      ],
      result: "Moving the family initial to the center gives ACB. The two separators make “A.C.B” exactly five marks long, leaving no room for a final dot.",
    },
    friends: {
      title: "Ribbon swap by text",
      format: "tasks",
      items: ["Make a short swap offer", "Clarify the ribbon width"],
      prompts: [
        "Draft a text offering two metres of green ribbon for two metres of gold. Keep it under 70 characters.",
        "Both ribbons must be 2 cm wide. Add that detail to the swap offer and keep the text under 90 characters.",
      ],
      result: "“Swap 2 m of green ribbon for 2 m of gold? Both must be 2 cm wide.” gives the lengths, colors and width in one text.",
    },
    faq: ["What should I text Instinct if the monogram task is private?", "Use invented initials and the five-mark limit. Instinct has no verified ShareList setup, so check the text reply and type the example into the task for the Claude Code user."],
  },
} satisfies PairBatch;
