import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "codex-and-zed": {
    intro: "Put a seed catalog sorting rule from Codex on a shared list. Give a friend using Zed Agent the packet codes that could break it.",
    mine: {
      title: "Seed drawer index",
      format: "tasks",
      items: ["Sort the drawer codes", "Handle padded numbers"],
      prompts: [
        "Sort B3, A12 and A2 by drawer letter and then by the number on the packet. Explain the mistake a text sort would make.",
        "Insert A02 just before A2 in the original input. Keep equal numbers in their original order and preserve every printed code.",
      ],
      result: "The index reads A02, A2, A12, B3. A text sort would put A12 ahead of A2, and stripping the zeros would lose a printed label.",
    },
    friends: {
      title: "Compost cart bookings",
      format: "research",
      items: ["Can two shifts meet at noon?", "What changes with a rinse break?"],
      prompts: [
        "Check a cart booking from 11 to noon against the next one from noon to 1. The cart becomes available at the exact return time.",
        "Allow ten minutes to rinse the cart between bookings. Move the second shift as little as possible and keep its full duration.",
      ],
      result: "A noon handoff works under the original rule. With the rinse break, the second crew gets the cart from 12:10 to 1:10.",
    },
    faq: ["Codex can see the seed index. What goes in Zed’s Authorization field?", "Leave it blank when adding the remote server so Zed can request OAuth. Approve the index in your own browser if prompted. ShareList has tested Codex and still needs to verify Zed Agent."],
  },
  "github-copilot-and-hark": {
    intro: "Share a kiosk message from GitHub Copilot in VS Code on a task list. Ask Hark to read it as a visitor would and add its feedback by hand.",
    mine: {
      title: "Pot return kiosk",
      format: "tasks",
      items: ["Write the return choices", "Help someone with mixed pots"],
      prompts: [
        "Write two kiosk buttons for returning pots. Clay goes on the shelf and plastic goes in the crate. Use four words or fewer per button.",
        "Review those buttons for a visitor carrying both kinds of pot. Add one line above them explaining that visitors can make two trips.",
      ],
      result: "Label the buttons “Clay on shelf” and “Plastic in crate”. Above them, add “If you brought both kinds, make one trip for each.”",
    },
    friends: {
      title: "Orchard walk detour",
      format: "tasks",
      items: ["Reroute the printed walk", "Check the last turn"],
      prompts: [
        "Replace the closed arch on a walk from the gate to the apple trees. The open path runs from the gate past the pond to the shed, then left.",
        "Check the revised walk for people starting at the pond. Write a direction for the shed junction that names the destination.",
      ],
      result: "The map takes walkers from the gate past the pond to the shed. A sign there reads “Turn left for the apple trees” for anyone joining midway.",
    },
    faq: ["Does my friend need VS Code to review a kiosk message in Hark?", "No. Your friend can read the public labels on the task and ask Hark about the wording. Have them enter the revision in a browser because we couldn’t verify a custom server screen in Hark."],
  },
  "goose-and-kiro": {
    intro: "Turn a workshop rule from Goose into a Kiro test case with a shared list. Include the order people joined the queue so a friend can check who gets in.",
    mine: {
      title: "Terrarium class waitlist",
      format: "research",
      items: ["Who gets the last two seats?", "Who goes first after a cancellation?"],
      prompts: [
        "Allocate two seats to a queue of parties of three, two and one, in that order. Skip groups that won’t fit and keep each party together.",
        "Keep the skipped parties in their original order. Three more seats open after a group cancels. Work out which party gets them.",
      ],
      result: "The pair takes the first two seats. The party of three keeps its place and gets the next opening. The solo visitor is still waiting.",
    },
    friends: {
      title: "Seed library returns",
      format: "tasks",
      items: ["Spot a repeated receipt", "Count a second return"],
      prompts: [
        "Start with eight pea packets. Receipt R7 adds four packets and arrives twice after a retry. Define how to count this return once.",
        "Check that R8, another return of four pea packets, still counts. Explain why comparing the variety and amount alone fails.",
      ],
      result: "R7 brings the shelf to 12 packets and R8 brings it to 16. Matching the receipt number ignores the retry while keeping both real returns.",
    },
    faq: ["I used Add to Goose. Can my friend use the same link in Kiro?", "Your friend should use Add to Kiro on a computer with the IDE installed. Each link prepares a different app. Check sign-in and the list title separately before relying on either connection."],
  },
  "claude-and-devin": {
    intro: "Save a balcony layout from Claude on a shared list. A friend using Devin Desktop can check how the planter calculator handles a tight fit.",
    mine: {
      title: "Balcony box calculator",
      format: "tasks",
      items: ["Define the space between boxes", "Check the width cutoff"],
      prompts: [
        "Write a width rule for a row of 28 cm planter boxes with a 3 cm gap between neighbors and no gap at either outer edge.",
        "Compare shelves 89 cm and 90 cm wide using that rule. Give the maximum number of whole boxes on each and explain the cutoff.",
      ],
      result: "Three boxes use 84 cm plus two 3 cm gaps. A 90 cm shelf fits all three exactly. At 89 cm the calculator should offer only two.",
    },
    friends: {
      title: "Listening garden tour",
      format: "research",
      items: ["Which controls belong at each stop?", "What if a recording goes missing?"],
      prompts: [
        "Plan controls for two tour stops. Reeds has audio and a transcript. Chimes has text only. Offer a play button only where it can work.",
        "Suppose the Reeds recording disappears after the page opens. Describe what the visitor should see and how they can finish the stop.",
      ],
      result: "Reeds offers Play and Read. Chimes offers Read alone. If playback fails, Reeds shows “Recording unavailable” and opens its transcript.",
    },
    faq: ["Where should a former Windsurf user look for the tour tasks I drafted in Claude?", "Check ShareList in a browser first. For Devin Desktop, open the Agents window in Devin Local and look under Customize, MCPs and This computer. A Claude connector only covers your Claude account."],
  },
  "muse-and-zed": {
    intro: "Add seed search terms from Muse to a list yourself. A friend with Zed Agent can try tricky catalog entries against your proposed search rule.",
    mine: {
      title: "Rocket in the catalog",
      format: "tasks",
      items: ["Group the salad leaf names", "Keep a flower out of the results"],
      prompts: [
        "Treat Rocket and Arugula as names for the same salad leaf in a seed catalog. Suggest one search entry that preserves both labels.",
        "Check a search for Rocket against that entry and a flower called Skyrocket. Match a complete name or alias, ignoring capitalization.",
      ],
      result: "The catalog shows “Rocket (Arugula)” for either name. Searching for rocket finds the salad leaf and leaves Skyrocket out of the results.",
    },
    friends: {
      title: "Garden gate display",
      format: "tasks",
      items: ["Draft a closing notice", "Switch the notice at dusk"],
      prompts: [
        "Write a small gate sign for a garden that stops admitting visitors at 5:30 but lets people inside stay until 6. Include both times.",
        "Turn that notice into three display states. Choose the wording a visitor should see at 5:29, at 5:30 and exactly at 6.",
      ],
      result: "At 5:29 the sign reads “Enter before 5:30, leave by 6”. At 5:30 it changes to “Exit only until 6” and at 6 it reads “Closed”.",
    },
    faq: ["Can I put a Muse suggestion in front of Zed Agent without copying the whole conversation?", "Yes. Enter the two public seed names and the matching rule on the task yourself. Muse has no verified ShareList setup. If Zed Agent can’t read the task, copy those examples into the editor."],
  },
  "chatgpt-and-instinct": {
    intro: "Draft plant swap rules in ChatGPT and save them on a list. Text Instinct a visitor’s question, check the answer and add it to the list yourself.",
    mine: {
      title: "Cuttings on hold",
      format: "tasks",
      items: ["Explain the colored clips", "Answer a late arrival"],
      prompts: [
        "Write a swap table sign. Blue clips hold cuttings for their donors until noon. Unclipped cuttings are free to take from 10.",
        "Answer a visitor who sees a blue clip at 12:15. Apply the sign’s time limit in a single sentence.",
      ],
      result: "The sign reads “Take unclipped cuttings from 10. Blue clips mean donors only until noon.” At 12:15 the hold has ended even if the clip is still there.",
    },
    friends: {
      title: "Herb printing supplies",
      format: "shopping",
      items: ["Blank cotton cards", "Washable ink pads"],
      prompts: [
        "Choose enough cards for 14 guests to print two each. Packs of 10 cost $4 and packs of 16 cost $7. Minimize the bill.",
        "Spend the rest of a $20 budget on two ink colors. Single pads cost $5 each and a two-color set costs $8. Check the total.",
      ],
      result: "Three small card packs cost $12 and leave two spare cards. The two-color set uses the remaining $8, bringing the workshop to $20.",
    },
    faq: ["Can I send an Instinct reply back to my friend’s ChatGPT workshop list by text?", "We couldn’t verify a way to update ShareList by texting Instinct. Open the shared shopping list in your browser and add the pad price yourself so your friend can check the total in ChatGPT."],
  },
  "instinct-and-muse": {
    intro: "Keep a garden club list in your browser. Text Instinct a short public question, compare the wording with Muse and save your choice yourself.",
    mine: {
      title: "Mystery seedlings table",
      format: "tasks",
      items: ["Label the unmarked tray", "Decide where it belongs"],
      prompts: [
        "Write a tag in six words or fewer for seedlings with missing labels. Leave the variety open and ask for help identifying them.",
        "Place that tray at one of two tables. The exchange needs a confirmed variety. The display welcomes plants with open questions.",
      ],
      result: "“Can you identify these seedlings?” fits the tag. The tray goes on the display table until someone can confirm the variety.",
    },
    friends: {
      title: "Courtyard pot collection",
      format: "research",
      items: ["Which pickup slot works at the courtyard?", "Can the second load leave in time?"],
      prompts: [
        "Pick the earliest cart slot after the courtyard opens at 9:20. Departures are at 9:15, 9:30 and 9:45. The cart must start inside.",
        "Allow 12 minutes for a round trip from that slot. Check whether the same cart can make the last departure and give the spare time.",
      ],
      result: "Use the 9:30 departure. The cart returns at 9:42, leaving three minutes to load the pots for 9:45.",
    },
    faq: ["Which of us saves the pickup times if one uses Instinct and the other uses Muse?", "Each person enters their own checked answer in the browser. Neither app has a verified private ShareList connection. Text Instinct just the public time slots and give Muse the trip length."],
  },
  "goose-and-hermes": {
    intro: "Did Saturday’s harvest count twice? Put the figures from Goose on a shared research list for a friend to reconcile with Hermes Agent.",
    mine: {
      title: "Orchard harvest report",
      format: "research",
      items: ["How much fruit arrived before Saturday?", "Which total belongs in the newsletter?"],
      prompts: [
        "Read a delivery note showing 46 baskets for Monday through Saturday, including 11 on Saturday. Find the Monday to Friday subtotal.",
        "A Sunday note adds six baskets. Reconcile the daily figures with the delivery note and explain which figures to add for the full week.",
      ],
      result: "The first five days brought 35 baskets. Adding Saturday’s 11 and Sunday’s six gives 52 for the week. Adding Saturday to 46 again would overcount.",
    },
    friends: {
      title: "Tool shed hold board",
      format: "tasks",
      items: ["Mark the pickup deadline", "Handle a late collection"],
      prompts: [
        "A rake is held for 45 minutes from 2:20. Set the release time and show the status one minute before it expires.",
        "At expiry the next person in line gets a fresh 45 minutes. Decide who may collect at 3:07 and when the new hold ends.",
      ],
      result: "The first hold is active at 3:04 and expires at 3:05. At 3:07 the rake belongs to the second reservation, which lasts until 3:50.",
    },
    faq: ["Do I forward the Hermes Agent sign-in link to the person using Goose?", "Keep the Hermes Agent authorization link in your own browser. Your friend can try the remote extension in Goose Desktop. If either sign-in fails, enter the basket counts directly on the list."],
  },
  "cline-and-muse": {
    intro: "To review a garden map in Cline, copy the landmarks Muse suggested onto a shared list. Check which two should stay visible on a phone.",
    mine: {
      title: "Pocket garden map",
      format: "tasks",
      items: ["Pick two visible landmarks", "Describe the collapsed map"],
      prompts: [
        "Choose two of Fountain, East Exit, Toilets and Rose Walk for a narrow map. Prioritize finding a way out and the nearest facilities.",
        "Write a button label that gives the count of hidden landmarks. Name the places that should appear when the visitor expands the map.",
      ],
      result: "East Exit and Toilets stay visible. A “Show 2 more places” button reveals Fountain and Rose Walk.",
    },
    friends: {
      title: "Planter workshop signup",
      format: "research",
      items: ["What does one booking cover?", "How should a full session look?"],
      prompts: [
        "Replace the vague button “Join” with a short label. One booking holds a table for two people making a single planter together.",
        "When every table is booked, offer a waitlist for a whole table. Choose a new button label and explain what it promises.",
      ],
      result: "“Book a table for two” makes the booking size clear. “Join table waitlist” records interest in a whole table without promising a spot.",
    },
    faq: ["Cline lists the server but I only have the map wording in Muse. What should I check?", "Add the wording to the task by hand. In Cline, look for Authenticate under Configure and see whether you can open the list. We haven’t verified a ShareList server field in Muse."],
  },
  "instinct-and-perplexity": {
    intro: "Put a seed catalog comparison from Perplexity on a list. Text Instinct one pack-size question and enter the checked reply alongside the prices.",
    mine: {
      title: "Peas for the seed bar",
      format: "research",
      items: ["Which catalog offers a lower price per seed?", "Which order makes sense for 70 seeds?"],
      prompts: [
        "Compare a catalog selling 30 pea seeds for $3 with one selling 50 for $4.50. Give both unit prices in cents.",
        "Keep each order to one catalog and buy whole packs for 70 seeds. Compare totals and break a tie by choosing fewer leftovers.",
      ],
      result: "The 50-pack wins on unit price at 9 cents versus 10. Both orders cost $9, but three 30-packs leave 20 seeds over instead of 30.",
    },
    friends: {
      title: "Meadow entrance notices",
      format: "research",
      items: ["Which entrance is open this weekend?", "What should the tram stop sign say?"],
      prompts: [
        "Compare a general leaflet saying “North gate daily” with a dated notice saying “This weekend only, use Mill gate”. Give priority to the dated notice.",
        "Write a one-line weekend direction from the tram. The north gate is straight ahead and Mill gate is left past the mural.",
      ],
      result: "The weekend notice overrides the leaflet for those two days. The sign reads “This weekend, turn left past the mural for Mill gate.”",
    },
    faq: ["How do I keep the source of a Perplexity comparison when a friend checks it with Instinct?", "Save the catalog name, pack size and price with the source in ShareList. Your friend can text Instinct just the figures and add the reply by hand. Keep the source with the original quote."],
  },
  "claude-code-and-muse": {
    intro: "Keep a sample seed export on a shared list for Claude Code. Ask Muse how a gardener would read the label and enter that feedback yourself.",
    mine: {
      title: "Seed exchange spreadsheet",
      format: "tasks",
      items: ["Keep the variety name intact", "Check the printed packet"],
      prompts: [
        "Write a CSV row with two fields, variety and seed count. The packet holds 24 seeds of “Bean, Blue Ribbon”. Use commas between fields and quote as needed.",
        "Read the row back as a packet label. Preserve the comma in the name, remove CSV punctuation and spell out what the quantity counts.",
      ],
      result: "The export wraps “Bean, Blue Ribbon” in double quotes and puts 24 in the next column. The packet reads “Bean, Blue Ribbon (24 seeds)”.",
    },
    friends: {
      title: "Greenhouse bulletin preview",
      format: "tasks",
      items: ["Lead with the schedule change", "Check the inbox cutoff"],
      prompts: [
        "Rewrite “Garden club news for May” so readers learn first that the greenhouse tour moved to Friday. Keep the month at the end.",
        "Assume a phone shows only the first 30 characters, including spaces. Shorten the subject if needed to keep the event and day in view.",
      ],
      result: "“The greenhouse tour moved to Friday in May” hides the day on a phone. “Greenhouse tour now Fri. (May)” fits exactly 30 characters and keeps the month last.",
    },
    faq: ["I already use Claude. Do I need a new server in Claude Code to check a friend’s Muse label?", "Run /mcp in Claude Code first. An existing Claude connector may be available under the same account. Have your friend copy the approved label from Muse to the task so you can compare the exact punctuation."],
  },
  "hark-and-zed": {
    intro: "Copy a chart label from Hark onto a shared task list. Ask a friend using Zed Agent to check that a missed rain reading looks different from a dry day.",
    mine: {
      title: "Club rain gauge",
      format: "tasks",
      items: ["Name a missed reading", "Check the chart average"],
      prompts: [
        "Write distinct chart labels for a volunteer measuring no rain and for a day nobody checked the gauge. Keep them under four words each.",
        "Work out the average across measured days only for Monday 0 mm, Tuesday missed and Wednesday 6 mm. Explain which labels count.",
      ],
      result: "“0 mm” counts as a measurement and “No reading” leaves a gap. The chart should average the two measured days and show 3 mm.",
    },
    friends: {
      title: "Swap table space",
      format: "research",
      items: ["Can every tray go out at once?", "Which tray should the helper bring next?"],
      prompts: [
        "Fit a 55 cm fern tray, a 40 cm mint tray and a 35 cm moss tray along a 100 cm table. Choose the pair that uses the most space.",
        "Keep the wider tray in place when the smaller one empties. Pick the remaining tray for the gap and give the new free width.",
      ],
      result: "All three need 130 cm. Start with ferns and mint at 95 cm. When the mint is gone, bring out the moss and leave 10 cm free.",
    },
    faq: ["How can a Hark user flag a chart bug for someone in Zed Agent?", "Enter the sample readings, including the missed day, and the expected average on the task. Hark’s custom server setup is unverified. A friend can copy the case into Zed Agent and compare it with the chart."],
  },
  "opencode-and-zed": {
    intro: "For a second opinion on an OpenCode undo rule, put two garden edits on a shared list and ask a friend to trace the last move in Zed Agent.",
    mine: {
      title: "Undo a bed move",
      format: "tasks",
      items: ["Trace two moves", "Undo the last move"],
      prompts: [
        "Start with mint in bed A, sage in B and C empty. Move the mint to C, then the sage to A. Describe the layout after each action.",
        "Undo only the second action. Give the contents of all three beds and explain how to spot an accidental reset of the whole plan.",
      ],
      result: "After both moves, A holds sage and C holds mint. Undo returns the sage to B and leaves A empty. Mint back in A would reveal a full reset.",
    },
    friends: {
      title: "Open garden photo pages",
      format: "tasks",
      items: ["Find a page name collision", "Keep old bookmarks working"],
      prompts: [
        "Build page names from “Rose Walk” and “Rose-Walk” by lowercasing and replacing spaces with hyphens. Identify the conflict.",
        "Keep the first page’s original address. Add garden number 17 to the second name, then explain what happens if the second garden changes its title.",
      ],
      result: "Both titles produce rose-walk. Reserve that name for the first page and pin rose-walk-17 to the second garden so a title change preserves its bookmarks.",
    },
    faq: ["OpenCode shows a connection. How can I tell whether Zed Agent has the same undo example?", "Run opencode mcp list to check your side. Ask your friend to verify the task in their browser, then check which beds Zed Agent can describe. A server entry in one editor says nothing about the other."],
  },
  "mistral-and-zed": {
    intro: "To catch duplicate calendar events in Zed Agent, put a winter lights festival from Mistral Vibe on a shared list with dates in both years.",
    mine: {
      title: "Winter lights calendar",
      format: "research",
      items: ["Which dates get a calendar dot?", "How many events should search return?"],
      prompts: [
        "Mark every evening of the Winter Lights festival from December 30 through January 2, including both ends. Group the dates by month.",
        "Compare the date markers with a search spanning both months. Search should group all nights of a single run under one event title.",
      ],
      result: "December 30 and 31 and January 1 and 2 each get a dot. A search across the break returns one Winter Lights event covering four nights.",
    },
    friends: {
      title: "Rotating display beds",
      format: "tasks",
      items: ["Move the display themes clockwise", "Check the return to spring"],
      prompts: [
        "Beds 1, 2 and 3 start with Silver, Sunset and Snow. Move each theme to the next numbered bed and wrap the last one back to bed 1.",
        "Apply the same rotation twice more. Track Silver by bed number and decide when the original arrangement should reappear.",
      ],
      result: "The first rotation puts Snow, Silver and Sunset in beds 1 to 3. Silver visits beds 2 and 3 before returning to bed 1 on the third rotation.",
    },
    faq: ["I used Le Chat and can’t add the calendar connector. Can my friend still check it in Zed?", "Yes. Le Chat is now Mistral Vibe, and the web setup may need a Vibe Work admin. Add the four dates to ShareList by hand so your friend can check the calendar in Zed Agent while you wait."],
  },
  "kiro-and-muse": {
    intro: "Write a seed packing checklist in Kiro and share it on a list. Ask Muse to spot a step a new helper might miss and record the suggestion by hand.",
    mine: {
      title: "Volunteer packing bench",
      format: "tasks",
      items: ["Order the packing steps", "Catch an unlabeled envelope"],
      prompts: [
        "Arrange these actions for a seed packing bench. Seal after filling, write the variety before filling and count ten seeds before pouring them in.",
        "A helper has counted ten seeds but the envelope is blank. Give the next instruction and name the step that must wait.",
      ],
      result: "One workable order is label, count, fill, seal. A helper who counted first can still label the envelope before pouring in the seeds.",
    },
    friends: {
      title: "Garden trail markers",
      format: "shopping",
      items: ["Reusable name plates", "Clips for the rail"],
      prompts: [
        "Choose plates for nine trail stops. The narrow frame fits plates up to 8 cm wide. Compare a pack of twelve 9 cm plates and ten 7 cm plates.",
        "Each installed plate needs two clips. Choose between bags of six and bags of ten to leave the fewest extras, using one bag size.",
      ],
      result: "The ten 7 cm plates fit and leave one spare. Three bags of six supply exactly 18 clips for the nine installed markers.",
    },
    faq: ["Can a helper with Muse review my Kiro checklist while standing at the packing bench?", "Yes. They can read the checklist in ShareList on a phone, ask Muse a public question and type the correction themselves. The Kiro setup link is for the IDE on a computer."],
  },
  "github-copilot-and-github-copilot": {
    intro: "Use one list across two sessions of GitHub Copilot in VS Code. Design a team badge in one and check the spelling of names with accents in the other.",
    mine: {
      title: "Garden team badges",
      format: "tasks",
      items: ["Clean up the team name", "Preserve the printed spelling"],
      prompts: [
        "The badge entry has two spaces before and after “Café Garden”. Trim those spaces for printing. Keep the accent, capitalization and the space between words.",
        "Let volunteers find the team by typing cafe garden without accents. Describe how to match the search while keeping the badge text intact.",
      ],
      result: "Print “Café Garden”. Compare a lowercase copy without accents to the search term, leaving the original lettering on the badge.",
    },
    friends: {
      title: "Compost stamp rewards",
      format: "research",
      items: ["How many bags can a member claim?", "What happens on the very next visit?"],
      prompts: [
        "Model a card with 11 stamps. Five stamps earn one compost bag and leftover stamps carry forward. Redeem every available bag.",
        "Add four more stamps to the remaining balance. Check what the counter should offer when it reaches the reward threshold exactly.",
      ],
      result: "The member takes two bags and keeps one stamp. Four new stamps unlock a third bag, leaving zero stamps after redemption.",
    },
    faq: ["Do two people using GitHub Copilot need the same VS Code settings file?", "No. For two sessions of your own, check that each can see the same task. For two people, each should use a personal VS Code configuration and sign in to ShareList separately if the connection works."],
  },
  "gemini-and-muse": {
    intro: "Add a photo title from Muse to a shared list yourself. Give Gemini CLI the title and the existing filenames to plan a rename without losing a photo.",
    mine: {
      title: "Pond photo archive",
      format: "tasks",
      items: ["Name the lily photo", "Avoid replacing an older shot"],
      prompts: [
        "Give a picture of a red lily beside a pond a three-word title using the color, flower and location in that order.",
        "Turn the title into a lowercase JPG filename with hyphens. The only files are red-lily-pond.jpg and red-lily-pond-2.jpg. Pick the next free number.",
      ],
      result: "“Red Lily Pond” becomes red-lily-pond-3.jpg. The two older photos keep their filenames and the new one sorts with the same subject.",
    },
    friends: {
      title: "Seed fair program",
      format: "tasks",
      items: ["Compose a speaker credit", "Fit the pocket program"],
      prompts: [
        "Credit a seed saving demonstration to the Eastside Garden Collective. Use the activity first and the group’s full name on the next line.",
        "Fit the credit into two lines of 22 characters each. The group approves “Eastside Garden” as its short name. Keep the topic clear.",
      ],
      result: "The poster names Eastside Garden Collective in full. The pocket program uses “Seed saving demo” above “Eastside Garden”, both within the limit.",
    },
    faq: ["Can I use the Gemini chat app to pick up a photo title that a friend chose in Muse?", "The sign-in steps here cover Gemini CLI. Have your friend enter the Muse title on the task. If you use Gemini chat, copy the public title over and add the proposed filename yourself."],
  },
  "chatgpt-and-grok": {
    intro: "Save a garden tour plan from ChatGPT on a research list. Ask a friend with Grok to check whether a late start still leaves time for the glasshouse.",
    mine: {
      title: "Glasshouse last entry",
      format: "research",
      items: ["How much time can we spend at the pond?", "Where can we recover a late start?"],
      prompts: [
        "Start at 2:10 and allow 12 minutes to walk to the pond and eight more to reach the glasshouse. Last entry is at 2:50. Find the longest pond stop.",
        "Move the start to 2:20 and keep both walks unchanged. Give the revised stop length if the group wants to arrive five minutes early.",
      ],
      result: "The original walk allows 20 minutes at the pond. A 2:20 start with a five-minute cushion leaves a five-minute stop and a 2:45 arrival.",
    },
    friends: {
      title: "Courtyard clue hunt",
      format: "tasks",
      items: ["Point to one bench", "Remove a color clue"],
      prompts: [
        "Write a clue for the blue bench under the arch. The courtyard also has a blue bench by a pond and a green bench under the arch.",
        "Make the clue work without color. Only the target bench has a carved leaf, and visitors can spot the arch from the entrance.",
      ],
      result: "“Find the blue bench under the arch” singles out one seat. “Under the arch, find the bench with a carved leaf” works without a color cue.",
    },
    faq: ["My friend saved the tour in ChatGPT. Why can’t I find it in Grok Connectors?", "First check that the tour is in ShareList and opens in your browser. In Grok, choose New Connector and Custom to try the server. If sign-in is unavailable, enter the revised pond stop by hand."],
  },
} satisfies PairBatch;
