import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "kiro-and-zed": {
    intro: "Put a box numbering rule from Kiro on a shared list. Give Zed Agent a few labels that sort badly and compare the corrected order.",
    mine: {
      title: "Moving label printer",
      format: "tasks",
      items: ["Design a sortable box label", "Check a mixed stack of labels"],
      prompts: [
        "Give a label printer a rule for sorting by room and then box number. It sorts text alphabetically and each room has up to 99 boxes.",
        "Apply that rule to Den 11, Loft 1 and Den 2. Show the labels in the order a helper should see them.",
      ],
      result: "Two digits keep each room in packing order. The print queue reads Den 02, Den 11, Loft 01.",
    },
    friends: {
      title: "Desk in the alcove",
      format: "research",
      items: ["How much space is left for the chair?", "Can we extend the keyboard tray?"],
      prompts: [
        "Start with a 62-inch-deep alcove and a desk 24 inches deep against the back wall. Allow 32 inches behind the front edge for a chair.",
        "Check whether a tray that slides out 9 inches will leave at least 32 inches for the chair. Find the deepest desk we could use with the tray.",
      ],
      result: "The desk leaves 38 inches for the chair. Extending the tray cuts that to 29 inches, three short of the minimum. A desk at most 21 inches deep would work.",
    },
    faq: [
      "Should I copy Kiro’s configuration into Zed to share the box labels?",
      "No. Kiro has its own user MCP configuration. In Zed, add a remote server under AI and MCP Servers, leaving Authorization empty so it can request OAuth.",
    ],
  },
  "claude-and-github-copilot": {
    intro: "Sketch a chore rotation with Claude. Save the rule on a list so GitHub Copilot in VS Code has a concrete case to check when someone skips a week.",
    mine: {
      title: "Kitchen duty rotation",
      format: "tasks",
      items: ["Write a rule for skipped turns", "Predict the next three Tuesdays"],
      prompts: [
        "Describe a weekly rotation in the order Red, Blue, Gold. Skip anyone away, then resume after whoever did the chore. Nobody owes a makeup turn.",
        "Start with Red due this Tuesday but away for that day alone. Give the next three assignments starting today, with a reason for the last one.",
      ],
      result: "Blue covers this Tuesday. Gold goes next because the rotation resumes after Blue, and Red takes the third Tuesday.",
    },
    friends: {
      title: "The spare room walk-through",
      format: "research",
      items: ["Which rental notes need a second look?", "What would settle the missing detail?"],
      prompts: [
        "Compare the inventory of two shades, one desk and three shelves with the tour notes “desk, both shades, shelves.” Separate confirmed counts from gaps.",
        "Draft one short question for the person doing the second walk-through. Ask only about the count still in doubt.",
      ],
      result: "The desk and both shades match. The follow-up is “Can you count the shelves in the spare room and confirm whether there are three?”",
    },
    faq: [
      "Will adding ShareList in Claude make the chore task appear in VS Code?",
      "No. For GitHub Copilot in VS Code, try adding an HTTP server from the Command Palette with a personal configuration. Check whether you can open the rotation task after signing in.",
    ],
  },
  "cline-and-cursor": {
    intro: "Save a drawer sizing rule from Cline on a shared list. Ask Cursor to check an insert that fits exactly and one a tenth of an inch wider.",
    mine: {
      title: "Drawer divider calculator",
      format: "tasks",
      items: ["Define the maximum insert width", "Check the fit at the cutoff"],
      prompts: [
        "Give a drawer sizing tool a rule for a 24-inch opening. Each side needs at least a quarter inch of space. Accept an insert right at the limit.",
        "Classify inserts that measure 23.5 inches and 23.6 inches. Explain the problem with rounding the widths to whole inches.",
      ],
      result: "The limit is 23.5 inches, so the first insert fits. The second is a tenth of an inch too wide. Both would round to 24.",
    },
    friends: {
      title: "One van or two trips",
      format: "research",
      items: ["What would two small van trips cost?", "Which quote wins with the extra mileage?"],
      prompts: [
        "Price two 12-mile trips in a small van that costs $40 for the day plus $1 per mile. Both trips fit in the same rental day.",
        "Compare the small van total with a large van at $60 for the day plus 50 cents per mile for one 12-mile trip. Find the cheaper rental and the difference.",
      ],
      result: "The small van costs $64 with a single day fee. The large one costs $66, so a second trip saves just $2.",
    },
    faq: [
      "Cursor has the drawer rule. Where can I check sign-in for Cline?",
      "In Cline’s MCP Servers panel, add a remote server using Streamable HTTP. Look for Authenticate in Configure. If Cline can’t read the task, paste the two insert widths and the rule into your review.",
    ],
  },
  "gemini-and-hark": {
    intro: "Sort a tangle of cable labels with Gemini CLI. Take a sample label to Hark for a clarity check and add the wording to the list yourself.",
    mine: {
      title: "Cables behind the desk",
      format: "tasks",
      items: ["Match loose labels to devices", "Make each end readable on its own"],
      prompts: [
        "Pair the loose tags “screen to dock” and “dock to screen” as one cable. Keep “dock to lamp” separate. Give each cable a short ID.",
        "Write a tag for each end with its cable ID and the device at the far end. Show how to tell the two ends beside the dock apart.",
      ],
      result: "Use A for the screen cable and B for the lamp. The dock ends read “A to screen” and “B to lamp.” At the other ends use “A to dock” and “B to dock.”",
    },
    friends: {
      title: "Entry bench storage",
      format: "shopping",
      items: ["Baskets for the bench openings", "Pull tabs for the basket fronts"],
      prompts: [
        "Choose a 12-inch or 13-inch basket for a 13-inch opening. Leave half an inch on each side. Both baskets are 14 inches deep.",
        "Choose between tabs that stick out half an inch or 2 inches. The basket and tab together need to fit inside a 15-inch-deep bench.",
      ],
      result: "The 12-inch basket leaves the side gaps. The shorter tab keeps the full depth at 14½ inches, with half an inch left in front.",
    },
    faq: [
      "Can Hark check the cable tags without opening my private list?",
      "Yes. Give Hark just the fictional device names and label rule, then enter the checked tags yourself. The HTTP setup for Gemini CLI doesn’t establish a connection for Hark.",
    ],
  },
  "instinct-and-instinct": {
    intro: "Save a short Instinct reply on a list by hand. Use it in a second text or let a friend check whether the closet labels make sense.",
    mine: {
      title: "Closet sorting cards",
      format: "tasks",
      items: ["Name three sorting piles", "Give the uncertain pile a deadline"],
      prompts: [
        "Suggest one-word labels for clothes to wear now, pass along or try on again. Avoid two labels starting with the same letter.",
        "Add a six-word instruction to the try-on card. It should tell me to decide by Sunday.",
      ],
      result: "The cards read “Wear,” “Donate” and “Retry.” The last one adds “Try on and decide by Sunday.”",
    },
    friends: {
      title: "Matching sheet sets",
      format: "research",
      items: ["Which sheets belong with which cases?", "What should the bundle tags say?"],
      prompts: [
        "Match two blue sheets and one tan sheet to four blue cases and one tan case. A complete set needs two cases of the same color.",
        "Write a short shelf tag for each color. Include the number of ready sets and what the incomplete bundle still needs.",
      ],
      result: "Blue gets “2 sets ready.” Tan gets “0 ready, needs 1 tan case.” Both blue sets can go straight on the shelf.",
    },
    faq: [
      "How do we keep two Instinct text threads straight?",
      "On your own, copy the first answer into your next text. With a friend, each person can enter their checked answer under the matching question. ShareList hasn’t verified direct access from Instinct.",
    ],
  },
  "copilot-studio-and-instinct": {
    intro: "Draft a lost and found question for Copilot Studio. Text the public wording to Instinct, then put the clearest version on the shared list by hand.",
    mine: {
      title: "Laundry room lost and found",
      format: "tasks",
      items: ["Separate a sighting from a pickup", "Shorten the pickup question"],
      prompts: [
        "Write one follow-up for “I saw a scarf” and one for “I left a scarf.” A sighting needs a location. A pickup needs a description.",
        "Cut the pickup question to eight words or fewer. Ask for the scarf’s pattern without hinting at its appearance.",
      ],
      result: "Ask the finder “Where did you see it?” Ask the person collecting it “What pattern is on your scarf?”",
    },
    friends: {
      title: "Washer handoff",
      format: "research",
      items: ["When is the washer free?", "Can a second load finish by noon?"],
      prompts: [
        "Work out when a 45-minute wash starting at 10:15 ends. Allow 10 more minutes to empty the machine.",
        "Use that opening for a second 45-minute wash. Include another 10 minutes to empty it and check against noon.",
      ],
      result: "The washer is free at 11:10. The second wash ends at 11:55 but emptying it takes until 12:05, five minutes late.",
    },
    faq: [
      "Do I need to add Instinct as a tool in Copilot Studio?",
      "No. Check Instinct’s text reply and enter it in ShareList yourself. The Model Context Protocol option in Copilot Studio’s Tools applies to the Studio agent’s own connection.",
    ],
  },
  "copilot-studio-and-copilot-studio": {
    intro: "Use ShareList to compare two Copilot Studio drafts. Save how the first handles missing move-out photos, then challenge it with a partial set.",
    mine: {
      title: "Empty room photo checklist",
      format: "tasks",
      items: ["Define a complete room record", "Review a second doorway photo"],
      prompts: [
        "Draft a rule for a room checklist that needs a doorway view and a window view. Ask only for the missing view when a room has one.",
        "Use the rule on a bedroom with two doorway shots and a kitchen with one of each view. Write the single follow-up the photographer needs.",
      ],
      result: "The kitchen is complete. Ask the photographer “Could you add a bedroom view from the window?” Both bedroom photos came from the doorway.",
    },
    friends: {
      title: "Lobby book exchange",
      format: "research",
      items: ["Where should a boxed set go?", "What if one volume is missing?"],
      prompts: [
        "Sort a complete trilogy and a standalone cookbook. The top shelf takes complete sets. The lower shelf takes books that make sense on their own.",
        "Reconsider the trilogy if the middle volume is missing and the books need to be read in order. Suggest a holding label if neither shelf fits.",
      ],
      result: "Put the complete set up top and the cookbook below. If book two is missing, keep the other volumes together under “Waiting for volume 2.”",
    },
    faq: [
      "Can a friend repeat my Copilot Studio review from their workspace?",
      "For a second Copilot Studio session, reuse the photo rule and sample rooms on the task. For a friend’s agent, first check whose sign-in the tool uses. Compare drafts manually if access is unclear.",
    ],
  },
  "chatgpt-and-gemini": {
    intro: "Turn a packing note into a room inventory with ChatGPT. Save it on a list and ask Gemini CLI to spot the box counted under two names.",
    mine: {
      title: "Kitchen box count",
      format: "tasks",
      items: ["Build a count from the packing notes", "Reconcile the truck manifest"],
      prompts: [
        "Group these labels by box number. K1 holds mugs, K2 holds plates, K3 holds pans and K1 also says “fragile.” Give the number of distinct boxes.",
        "Compare that inventory with a truck sheet showing K1, K2 and a box marked “pans” with no number. Flag what to check before calling anything missing.",
      ],
      result: "There are three kitchen boxes. K1 has two labels. Check whether the unnumbered pan box is K3 before reporting K3 missing.",
    },
    friends: {
      title: "Curtains for two windows",
      format: "shopping",
      items: ["Curtain panels for matching windows", "Rings for every panel"],
      prompts: [
        "Cover two 48-inch rods with 40-inch panels. Allow at least one and a half times each rod’s width in fabric and use whole panels.",
        "Choose enough rings for the panel count. Each panel needs six. Compare packs of ten at $5 with packs of eight at $4 and use one pack size.",
      ],
      result: "Two panels per window give 80 inches of fabric per rod. For 24 rings, three packs of eight cost $12 with none left over. Three packs of ten cost $15.",
    },
    faq: [
      "Why can ChatGPT see my inventory while Gemini CLI only shows a server?",
      "A ChatGPT plugin and Gemini CLI have separate sign-ins. Check the CLI’s httpUrl setting and run /mcp auth sharelist. If the list still doesn’t appear, use the sample box labels and enter the comparison yourself.",
    ],
  },
  "gemini-and-grok": {
    intro: "Keep a room sketch in words on a shared list. Use Gemini CLI to check the rug dimensions and ask Grok what changes when you rotate it.",
    mine: {
      title: "Rug under the table",
      format: "research",
      items: ["How much rug shows along each edge?", "Would turning the rug help the end chairs?"],
      prompts: [
        "Center a 60 by 36 inch table on a 96 by 72 inch rug with the long edges parallel. Calculate how far the rug extends on each side.",
        "Turn just the rug a quarter turn. Compare the new extension at each short end of the table with the original. We want at least 15 inches there.",
      ],
      result: "The first layout leaves 18 inches on all four sides. Turning the rug leaves just 6 inches at the ends, so keep the long edges parallel.",
    },
    friends: {
      title: "Which room to clean first",
      format: "tasks",
      items: ["Plan around the drying floor", "Fit the quiet chores into the wait"],
      prompts: [
        "Find the latest start for a 10-minute kitchen sweep, 15 minutes of mopping and 30 minutes of drying before guests arrive at 4:00.",
        "Use the drying window for 12 minutes of folding and 15 minutes of setting out games in the den. Show the finish time if folding comes first.",
      ],
      result: "Start sweeping at 3:05 and finish mopping at 3:30. Fold until 3:42 and set out games until 3:57. The floor gets its full half hour.",
    },
    faq: [
      "Should I use a Grok Bot connector for the rug question?",
      "For Grok on the web, use New Connector and Custom in Grok Connectors. Grok Bot has a separate desktop setup. If sign-in isn’t offered, copy the measurements from Gemini CLI and add the result by hand.",
    ],
  },
  "grok-and-opencode": {
    intro: "Use Grok to spell out a moving cart rental rule. Save the terms on a shared list so OpenCode can check what happens one minute over the limit.",
    mine: {
      title: "Cart rental price display",
      format: "tasks",
      items: ["Describe when another fee applies", "Check the minute after the cutoff"],
      prompts: [
        "Write a billing rule for a moving cart that costs $8 for the first 60 minutes and $3 for every additional half hour or part of one.",
        "Give the expected price display for a cart picked up at 9:00 and returned at 10:00, 10:01, 10:30 or 10:31. Keep the times in order.",
      ],
      result: "The four totals are $8, $11, $11 and $14. Returning the cart exactly on the half hour avoids the next $3 charge.",
    },
    friends: {
      title: "Keys for the storage lockers",
      format: "research",
      items: ["Which locker labels can we match?", "Which number should stay unresolved?"],
      prompts: [
        "Match locker numbers 4, 14 and 41 to inventory labels L04, L14 and a smudged tag reading L4 followed by one unreadable digit. List only confirmed pairs.",
        "Decide whether to mark the remaining locker as matched if spare tags from other sets may be in the box. Suggest a note for the next volunteer.",
      ],
      result: "L04 and L14 match lockers 4 and 14. Leave 41 open with the note “Check the last digit against the original inventory before relabeling.”",
    },
    faq: [
      "How can I tell whether OpenCode is ready for the rental rule?",
      "In OpenCode, run opencode mcp list to check the server and opencode mcp auth sharelist if it needs sign-in. Look up the cart task by name before handing over the billing rule.",
    ],
  },
  "gemini-and-grok-bot": {
    intro: "Plan the pantry with Gemini CLI. Save the shelf order on a list, then ask Grok Bot how a new grocery delivery changes what goes up front.",
    mine: {
      title: "Pantry shelf order",
      format: "tasks",
      items: ["Put the open bag first", "Fit a new bag into the row"],
      prompts: [
        "Order three oat bags from front to back. Put open bags first, then sealed ones by purchase date, oldest first. May is open, April and July are sealed.",
        "Insert a sealed June bag that was in a different box. The shelf fits three bags in a row. Mark the bag that should go into overflow.",
      ],
      result: "The open May bag stays in front. April and June take the next two spots, moving the July bag to overflow.",
    },
    friends: {
      title: "Chairs for a secondhand table",
      format: "research",
      items: ["Will two armchairs slide under one side?", "Could we mix chair styles instead?"],
      prompts: [
        "Check a 47-inch opening between table legs against two 23-inch armchairs. Leave 1 inch between the chairs and 1 inch beside each leg.",
        "Replace one armchair with a 19-inch dining chair. Keep the same three gaps and say how much room is left after the swap.",
      ],
      result: "Two armchairs need 49 inches, which is 2 too many. The mixed pair needs 45 inches and leaves 2 inches to spare.",
    },
    faq: [
      "Can I send my friend a Grok Bot install link for this list?",
      "Grok Bot’s direct links cover supported plugins. For ShareList, your friend can try Connect apps and a custom Remote HTTPS connector on desktop. Use the browser to enter the chair measurements if needed.",
    ],
  },
  "hermes-and-openclaw": {
    intro: "Draft a tool return checklist with Hermes Agent. Save the borrowed sets on a shared list for an OpenClaw review of what still needs a second look.",
    mine: {
      title: "Borrowed tool kits",
      format: "research",
      items: ["Which case is short a piece?", "Can the loose bit complete that set?"],
      prompts: [
        "Compare a red case meant to hold six bits with a blue case meant to hold eight. The red case has five and the blue has eight. One bit is loose.",
        "The empty red slot is R4 and the blue case already has a B4. Require exact code matches. Decide where the loose B4 goes and suggest a label.",
      ],
      result: "The red case is missing R4 even though the combined piece count looks right. Label the loose B4 as an extra and keep the red case open.",
    },
    friends: {
      title: "Guest room reset",
      format: "tasks",
      items: ["Group the room reset by visit", "Plan a handoff without a spare cover"],
      prompts: [
        "Split stripping the bed, washing the cover, putting it back and restocking towels into two visits. Do all possible work before the cover dries.",
        "Draft a one-sentence handoff for the helper coming back when the cover is dry. Name only the unfinished work.",
      ],
      result: "The first helper strips the bed, washes the cover, hangs it to dry and restocks towels. The handoff reads “When the cover is dry, put it back on the bed.”",
    },
    faq: [
      "Can I reuse my Hermes Agent sign-in on a shared OpenClaw installation?",
      "Set up separate OpenClaw accounts first so each helper can check their own list access. Open the Hermes Agent authorization link in your own browser. Verify the task title before adding any household notes.",
    ],
  },
  "hark-and-hark": {
    intro: "Bring a checked Hark answer to a shared list by hand. Use a fresh chat or a friend’s second opinion to catch assumptions in a rental description.",
    mine: {
      title: "Laundry in the listing",
      format: "research",
      items: ["What does the rental actually promise?", "Which question would clear up the ambiguity?"],
      prompts: [
        "Read the sample listing “Laundry on every floor. Washer hookup in unit.” Separate what is in the apartment from what could be shared.",
        "Write one question that would establish whether a washer and dryer will both be inside the apartment on move-in day.",
      ],
      result: "The listing confirms a hookup. It leaves the appliances in doubt. Ask “Will the apartment contain both a washer and a dryer when I move in?”",
    },
    friends: {
      title: "Freight elevator booking",
      format: "tasks",
      items: ["Find the overlap with the loading dock", "Choose a slot for the final cart"],
      prompts: [
        "Find the time available to a moving crew if the dock is open from 1:30 to 3:00 and the freight elevator is reserved from 2:00 to 3:30.",
        "Allow 20 minutes per cart using both facilities and 10 minutes at the end for cleanup. Schedule as many whole cart trips as fit in the overlap.",
      ],
      result: "Both spaces are available from 2:00 to 3:00. Start carts at 2:00 and 2:20. Cleanup ends at 2:50, leaving ten minutes before the dock closes.",
    },
    faq: [
      "Do two Hark chats need access to the rental list?",
      "No. Use the sample listing in both chats or give your friend just the public wording. Add checked answers by hand because we couldn’t verify a Hark screen for connecting a private list.",
    ],
  },
  "chatgpt-and-wabi": {
    intro: "Work out a packing order with ChatGPT and keep it on one list. A friend using Wabi can follow the same plan while you sort the first-night boxes.",
    mine: {
      title: "First night in the apartment",
      format: "tasks",
      items: ["Split essentials from unpacking supplies", "Label the box that travels last"],
      prompts: [
        "Sort sheets, two towels, mugs, shelf paper and bookends into “first night” and “later.” Plan for two people and a morning drink.",
        "Write a label under 50 characters for the first-night box. List the contents and tell the loader to put it in the van last.",
      ],
      result: "Shelf paper and bookends can wait. The priority box reads “Load last • sheets, 2 towels, mugs” so it comes out first.",
    },
    friends: {
      title: "Matching closet hangers",
      format: "shopping",
      items: ["Slim hangers for 32 shirts", "Clip hangers for eight skirts"],
      prompts: [
        "Choose between packs of 12 slim hangers for $7 and packs of 20 for $13. Cover all 32 shirts at the lowest cost. Mixing sizes is fine.",
        "Spend the rest of a $32 budget on clip hangers in packs of four for $6. Check whether all eight skirts get hangers and give the combined cost.",
      ],
      result: "A pack of 12 and a pack of 20 cover the shirts for $20. Two clip packs cost $12, so all 40 garments get hangers for exactly $32.",
    },
    faq: [
      "Does setting up ChatGPT also connect the packing list in Wabi?",
      "No. In Wabi, open Profile, Connectors, Custom MCP and Connect. Enter the server URL, leave the optional API key blank and tap Continue to sign in.",
    ],
  },
  "cursor-and-devin": {
    intro: "Use a shared list to bring a room planner shortcut from Cursor to Devin Desktop. Spell out what should happen when someone is typing a room name.",
    mine: {
      title: "Room planner shortcuts",
      format: "tasks",
      items: ["Define when R rotates a chair", "Check the room name field"],
      prompts: [
        "Design a keyboard rule for a room planner. R should turn a selected chair a quarter turn clockwise on the canvas. Keep normal typing in text fields.",
        "Predict the chair angle after starting at zero, typing “Rec room” in a title field and pressing R once back on the canvas with the chair selected.",
      ],
      result: "The capital R and lowercase r stay in “Rec room” without moving the chair. Pressing R on the canvas turns it to 90 degrees.",
    },
    friends: {
      title: "Weekend chore swap",
      format: "research",
      items: ["Who handles each chore this weekend?", "What should Monday’s list show?"],
      prompts: [
        "Swap Pat’s Saturday vacuuming and Kit’s Sunday watering duties for this weekend only. Keep each chore on its original day and change who does it.",
        "Describe the next weekend’s preview when it appears on Monday. Explain what would reveal a permanent change to the rotation.",
      ],
      result: "Kit vacuums Saturday and Pat waters Sunday. Monday’s preview should return vacuuming to Pat and watering to Kit. A second swapped weekend would signal a problem.",
    },
    faq: [
      "Where should a friend look for the planner task in Devin Desktop?",
      "For Devin Local, open Customize in the Agents window, then MCPs and This computer. Refresh after adding the server and check sign-in. The Cursor install link won’t configure a friend’s editor.",
    ],
  },
  "cursor-and-mistral": {
    intro: "Draft a laundry timer rule in Cursor and save it on a list. Give Mistral Vibe the tricky case of a second load that finishes before the rack is free.",
    mine: {
      title: "Drying rack timer",
      format: "tasks",
      items: ["Define the next open drying slot", "Handle two loads with one rack"],
      prompts: [
        "Set a rule for a laundry timer with one drying rack. A load can start drying once the wash is done and the rack is free. Show the wait separately.",
        "Apply the rule when the rack frees up at 3:20 and the wash ends at 2:55. Give the wait and finish time for a 90-minute drying slot.",
      ],
      result: "The timer shows a 25-minute wait. The load takes the rack at 3:20 and finishes at 4:50.",
    },
    friends: {
      title: "Shelves for record sleeves",
      format: "shopping",
      items: ["A shelf with room above the sleeves", "Dividers that clear the shelf"],
      prompts: [
        "Choose a 13-inch or 14-inch clear shelf height for sleeves that stand 12.5 inches tall. Allow at least an inch above them for fingers.",
        "Compare dividers that stand 13.5 or 14 inches tall. Leave a quarter inch above each divider and choose the tallest that fits the selected shelf.",
      ],
      result: "Use the 14-inch opening for the sleeves. The 13.5-inch divider leaves half an inch above it. The taller divider leaves no gap.",
    },
    faq: [
      "What if I can open the timer task in Cursor but can’t add it in Vibe?",
      "Mistral Vibe Work on the web may need an admin to add a custom MCP connector. Use the example times for a separate review and enter the calculation in ShareList yourself if access is unavailable.",
    ],
  },
  "cursor-and-goose": {
    intro: "Save a paint inventory example from Cursor on a shared task. Ask Goose to check that matching color names in different rooms stay separate.",
    mine: {
      title: "Leftover paint inventory",
      format: "tasks",
      items: ["Decide which paint records can merge", "Check the four entries for Fog"],
      prompts: [
        "Draft an import rule that adds quantities only when room, color and finish match. Ignore extra spaces and capitalization in each field.",
        "Apply it to Den Fog matte 1 qt, DEN fog matte 2 qt, Den Fog gloss 1 qt and Hall Fog matte 1 qt. Return the final groups and amounts.",
      ],
      result: "Den Fog matte totals 3 quarts. Den Fog gloss and Hall Fog matte stay separate at 1 quart each. All 5 quarts are accounted for.",
    },
    friends: {
      title: "Returnable moving crates",
      format: "research",
      items: ["Which crate tags are still out?", "Does the extra receipt close the gap?"],
      prompts: [
        "Match rented crates 17, 18, 19 and 20 to a return receipt showing 17, 19 and 19 again. Count each tag once and name the open ones.",
        "Review a second receipt for 18 and 21. Identify the outstanding rental and the number to ask the depot about.",
      ],
      result: "The first receipt leaves 18 and 20 open. The second clears 18. Ask the depot to check 21 before counting crate 20 as returned.",
    },
    faq: [
      "Can my teammate use the Goose extension link to open the paint task?",
      "The link sets up a remote extension in Goose Desktop. It carries no list invitation. After joining, check whether Goose offers sign-in or use the four paint rows from the Cursor task for a manual review.",
    ],
  },
  "copilot-studio-and-hark": {
    intro: "Use a shared list to compare a Copilot Studio draft with a Hark rewrite. Enter the final wording yourself so helpers know where donations go.",
    mine: {
      title: "Donation drop-off directions",
      format: "tasks",
      items: ["Write a sorting reply for mixed bags", "Turn the reply into two shelf signs"],
      prompts: [
        "Draft a short answer for someone carrying a bag of towels and books. Towels belong in the blue bin and books go on the cart. Bags go home.",
        "Write two signs of no more than eight words each. Keep one destination on each sign and remind donors to take their bags.",
      ],
      result: "Ask donors to separate the contents first. Use “Towels in blue bin, take bags home” and “Books on cart, take bags home.”",
    },
    friends: {
      title: "Move-in furniture inventory",
      format: "research",
      items: ["Is the sample dining set complete?", "What should the pickup note request?"],
      prompts: [
        "Compare a rental package described as “one table and four chairs” with the delivery slip “table, two chairs, one bench.” Identify the substitution.",
        "Draft a neutral question for the rental desk. Ask whether the bench was intentional and how to get the original set if necessary.",
      ],
      result: "The slip replaces two chairs with a bench. Ask “Was the bench meant to replace two chairs, and how can we exchange it for the original pair?”",
    },
    faq: [
      "How do I get a Hark wording change to a Copilot Studio reviewer?",
      "Enter the approved sign text on the shared task yourself. A Hark connection to a private list is unverified. The reviewer can compare the text in a browser before trying the Studio agent’s MCP tool.",
    ],
  },
} satisfies PairBatch;
