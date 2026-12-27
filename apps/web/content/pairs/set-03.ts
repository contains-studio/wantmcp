import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "goose-and-mistral": {
    intro: "Save a trail map problem from Goose on a shared list. Use Mistral Vibe to check whether the proposed fix still works on the ride home.",
    mine: {
      title: "Two ways past the mill",
      format: "tasks",
      items: ["Label the outbound turn", "Reverse the directions"],
      prompts: [
        "Write a map caption for a ride from Wharf to Orchard via Mill. The only turn is a left at Mill. Include both endpoints.",
        "Flip the caption for a rider retracing the same path. Identify which direction word a map generator must change.",
      ],
      result: "The outbound card reads “Wharf to Orchard, left at Mill.” The return card needs “Orchard to Wharf, right at Mill.” Swapping the endpoints alone gives the wrong turn.",
    },
    friends: {
      title: "Club cabin cost split",
      format: "research",
      items: ["What does each bunk cost per night?", "How should the two groups split the bill?"],
      prompts: [
        "Divide a $240 cabin bill equally by occupied bunk per night. Four hikers stay Friday and Saturday, and two more stay Saturday only.",
        "Use the nightly bunk rate to calculate each group’s share. Check that the two amounts cover the whole cabin bill.",
      ],
      result: "Ten occupied bunk nights cost $24 each. The four weekend guests owe $192 together and the Saturday pair owe $48, covering the full $240.",
    },
    faq: ["Will the Goose extension link work for my friend using Mistral Vibe?", "The link opens Goose Desktop. Your friend can ask a Vibe Work admin about Custom MCP Connector on the web or add the cabin split by hand."],
  },
  "devin-and-openclaw": {
    intro: "Use a list to pass a gear checkout rule from Devin Desktop to OpenClaw. A second look can catch what happens when two people want the last tent.",
    mine: {
      title: "Last tent in the shed",
      format: "tasks",
      items: ["Define a successful checkout", "Review two overlapping requests"],
      prompts: [
        "Describe one checkout step that grants a tent only if stock remains. The stock check and deduction must happen together.",
        "Trace two requests for the only tent. Request A reaches that step first, then B. Give each response and the final stock count.",
      ],
      result: "A claims the tent and stock falls to zero in the same step. B sees zero and gets “No tents left.” The shed owes only one tent.",
    },
    friends: {
      title: "Trail shuttle pickup board",
      format: "tasks",
      items: ["Sort the pickup signs", "Resolve a late platform change"],
      prompts: [
        "Make a departure board ordered by time for Quarry at 9:20 from bay 3, Meadow at 9:05 from bay 1 and Ridge at 9:15 from bay 2.",
        "Revise the board after the dispatcher moves Ridge to bay 4 at 9:25. Write the correction for anyone waiting at the old bay.",
      ],
      result: "The board now shows Meadow at 9:05 from bay 1, Quarry at 9:20 from bay 3 and Ridge at 9:25 from bay 4. The bay 2 sign should read “Ridge now leaves from bay 4 at 9:25.”",
    },
    faq: ["Can a club share one OpenClaw sign-in while I use Devin Desktop locally?", "Set up separate OpenClaw accounts before connecting a shared installation. In Devin Local, check the MCP configuration under This computer. Verify each account with the sample board first."],
  },
  "claude-and-grok-bot": {
    intro: "Keep the scenic train times on a shared list. Use Claude to pick a connection and Grok Bot to see whether a longer stop changes the plan.",
    mine: {
      title: "A stop for the panorama",
      format: "research",
      items: ["Which train leaves time for the lookout?", "Can I fit in the photo exhibit too?"],
      prompts: [
        "Choose the earliest train after an 11:10 arrival, a 35-minute lookout visit and 10 minutes back to the platform. Departures are 11:45, noon and 12:30.",
        "Add an 18-minute exhibit on the way back. Revisit the train choice and calculate how long I’ll wait at the platform.",
      ],
      result: "The lookout alone gets you back at 11:55 for noon. With the exhibit you reach the platform at 12:13 and wait 17 minutes for the 12:30 train.",
    },
    friends: {
      title: "Camp kitchen crates",
      format: "tasks",
      items: ["Divide supplies by meal", "Mark the shared utensil"],
      prompts: [
        "Pack two labeled crates in meal order. Breakfast needs oats, bowls and a ladle. Dinner needs stew, mugs and that same ladle.",
        "Write a short note for each crate lid so the breakfast crew knows where to leave the ladle and the dinner crew knows where to find it.",
      ],
      result: "Pack oats, bowls and the ladle in Breakfast, with stew and mugs in Dinner. Label Breakfast “Move ladle to Dinner after use” and Dinner “Ladle goes here after breakfast.”",
    },
    faq: ["Claude saved my train choice. Why can’t I find it in Grok Bot?", "Check the question in ShareList first. Grok Bot uses Connect apps on desktop and a Remote HTTPS connector. If sign-in fails, copy the public times into Grok Bot and enter the revised choice yourself."],
  },
  "claude-code-and-grok-bot": {
    intro: "Share an example of a confusing trip badge on a list. Draft the display rule with Claude Code and review the words a visitor sees with Grok Bot.",
    mine: {
      title: "Kayak desk hours",
      format: "tasks",
      items: ["Distinguish missing hours from closure", "Preview the weekend badges"],
      prompts: [
        "Give a rental page three short labels for a posted time range, an explicit closure and a blank schedule. A blank carries no information.",
        "Apply the labels to Friday 2–6 pm, Saturday blank and Sunday marked closed. Explain which day needs a call before planning a rental.",
      ],
      result: "Friday shows “2–6 pm,” Saturday “Hours unknown” and Sunday “Closed.” A visitor would call about Saturday. The blank schedule says nothing about availability.",
    },
    friends: {
      title: "Forest photo challenge",
      format: "research",
      items: ["Which photos count toward the badge?", "Does a second upload complete the set?"],
      prompts: [
        "Score one point per theme covered in a challenge about bark, moss and cones. The first upload contains bark, bark and cones.",
        "Review a friend’s second upload of cones and moss. Give the final score and write a one-line message about the repeated photos.",
      ],
      result: "The first upload earns two points and moss brings the total to three. “Badge complete! The extra bark and cone photos add no points.”",
    },
    faq: ["Should my friend run /mcp to check the badge in Grok Bot?", "Use /mcp in Claude Code to check your own connection. Your friend can open Connect apps in Grok Bot on desktop or read the sample uploads in ShareList and add a score manually."],
  },
  "copilot-studio-and-opencode": {
    intro: "Put a sample shuttle question on a shared list. Shape the reply in Copilot Studio and ask OpenCode to check which missing detail should stop a guess.",
    mine: {
      title: "Which lake shuttle?",
      format: "tasks",
      items: ["Ask for the missing stop", "Finish the fare reply"],
      prompts: [
        "Write one follow-up to “How much is the lake shuttle on Saturday?” The west shore costs $4 and the east shore costs $7. Avoid quoting a single fare yet.",
        "Continue the exchange after “The east shore, one way.” Both prices are one-way fares per rider. Answer for one rider in a single sentence.",
      ],
      result: "The first reply asks “Which shore are you heading to, east or west?” Once the rider specifies east, the agent can quote $7 one way for Saturday.",
    },
    friends: {
      title: "Festival pass checker",
      format: "research",
      items: ["What does a garden pass cover?", "Which tickets should two visitors buy?"],
      prompts: [
        "Summarize a $12 garden pass that includes the outdoor talks and costs an extra $5 for the seed workshop. A standalone workshop ticket is $9.",
        "Find the cheapest mix for two friends who both want the workshop but only one wants the talks. Compare it with two upgraded passes.",
      ],
      result: "The talks come with garden entry. One $17 upgraded pass and one $9 workshop ticket cover both friends for $26, saving $8 over two upgraded passes.",
    },
    faq: ["How can we check the fare reply if Copilot Studio offers no OAuth option?", "Use the sample fares in Copilot Studio and copy the exchange into the task. Your friend can check OpenCode separately with opencode mcp list and review the missing-stop question."],
  },
  "jetbrains-and-jetbrains": {
    intro: "Carry a JetBrains AI Assistant review between two sessions by copying sample rows and expected results to a list. A friend can check a fresh case.",
    mine: {
      title: "Sort the tent catalog",
      format: "tasks",
      items: ["Specify the capacity sort", "Place an unrated tent"],
      prompts: [
        "Sort tent labels 2P, 10P and 4P by increasing capacity. Describe how to read the digits so a two-digit size goes in the right place.",
        "Extend the sort to a tent labeled “Unknown” and a second 4P. Keep equal sizes in arrival order and place missing capacities last.",
      ],
      result: "Read the digits before P as a number. The expected order is 2P, original 4P, new 4P, 10P, Unknown. A text sort would put 10P first.",
    },
    friends: {
      title: "Bird walk sighting log",
      format: "tasks",
      items: ["Set a rule for duplicate sightings", "Review a second observer’s notes"],
      prompts: [
        "Define one log entry per species, pond and hour. Start with a heron at Elm Pond at 8:12 and a heron at Birch Pond at 8:35.",
        "Merge a second observer’s herons at Elm Pond at 8:42 and 9:01. Identify the duplicate and count the entries that should remain.",
      ],
      result: "The 8:42 Elm sighting shares the first entry’s hour and pond. Birch counts separately, as does Elm at 9:01. The merged log has three entries.",
    },
    faq: ["How do two JetBrains AI Assistant users keep independent reviews apart?", "For your own two sessions, label the first result and the revision. With a friend, each person should enter their own review by hand. ShareList sign-in for JetBrains AI Assistant is unverified."],
  },
  "gemini-and-opencode": {
    intro: "Save trail lengths from Gemini CLI on a shared list. Use OpenCode to check a map filter when the source mixes meters and kilometers.",
    mine: {
      title: "Mixed units on a trail map",
      format: "tasks",
      items: ["Standardize the trail lengths", "Check the short walk filter"],
      prompts: [
        "Prepare rows in whole meters for a map export. Marsh is 960 m, Bluff is 1.04 km and Elm is 1 km. Give each a display label in kilometers to one decimal place.",
        "Pick the trails for a filter marked “1 km or less”. Compare using the stored lengths with using the rounded display labels and flag any false match.",
      ],
      result: "Marsh, Bluff and Elm measure 960, 1,040 and 1,000 meters. All three labels round to 1.0 km. Filtering by meters keeps Marsh and Elm and excludes Bluff.",
    },
    friends: {
      title: "Scenic line station search",
      format: "tasks",
      items: ["Match unaccented station names", "Keep similar stops distinct"],
      prompts: [
        "Match only the start of station names. Ignore case and accents so “cafe” finds “Café Hill”, but keep the official spelling in results.",
        "Apply the search to Café Hill, Cafe Bay and Hill Café. Show the matches for “cafe” and the shorter set after a friend types “cafe h”.",
      ],
      result: "“cafe” returns Café Hill and Cafe Bay in their original spelling. “cafe h” keeps only Café Hill. Hill Café never starts with the search term.",
    },
    faq: ["How do we check both command lines before sharing a trail export?", "In Gemini CLI, check httpUrl and run /mcp auth sharelist. In OpenCode, use opencode mcp list to check status. Confirm that each can read the sample row before relying on either to save a correction."],
  },
  "github-copilot-and-wabi": {
    intro: "Use GitHub Copilot in VS Code to draft a compact ferry ticket. Put the wording on a shared list and review it on your phone with Wabi.",
    mine: {
      title: "Ferry ticket on a phone",
      format: "tasks",
      items: ["Shorten the boarding line", "Make the sailing time distinct"],
      prompts: [
        "Fit “Board at North Pier at 8:40” into 22 characters or fewer, including spaces. Keep the action, full pier name and time.",
        "Draft a second line for a 9:00 departure to Gull Island. Keep the boarding line above it and make the different meanings of the two times clear.",
      ],
      result: "“Board North Pier 8:40” uses 21 characters. “Sail to Gull Island 9:00” goes underneath so riders can see when to board and when the ferry leaves.",
    },
    friends: {
      title: "Picnic table signs",
      format: "shopping",
      items: ["Number cards for nine tables", "Clips for both ends of each card"],
      prompts: [
        "Choose the cheapest way to make nine numbered signs from five blank cards for $4 or twelve for $11. Count spare cards.",
        "Price clips at $3 per pack of eight. Each displayed sign takes two clips. Include only the cards in use and give the combined supply cost.",
      ],
      result: "Two small card packs cost $8 and leave one blank. Eighteen clips require three packs for $9, with six clips left. The signs cost $17 in all.",
    },
    faq: ["Does Add to VS Code also set up the list on my phone?", "That link starts setup for GitHub Copilot in VS Code. On your phone, open Wabi’s Profile, Connectors and Custom MCP. Leave the optional key blank to continue to sign-in."],
  },
  "github-copilot-and-opencode": {
    intro: "Share sample cabin dates on a list. Ask GitHub Copilot in VS Code for a booking rule and OpenCode for a case that could block a valid stay.",
    mine: {
      title: "Cabin changeover day",
      format: "tasks",
      items: ["Define which nights are occupied", "Check two arrival dates"],
      prompts: [
        "List the occupied nights for a cabin stay from June 8 to checkout on June 11. The next party can arrive on checkout day. Express the rule as a date comparison.",
        "Evaluate two separate requests against that stay, June 10 to 12 and June 11 to 13. Identify any overlapping night for each.",
      ],
      result: "A night counts from arrival up to, but excluding, checkout. June 8, 9 and 10 are taken. The first request overlaps on June 10 and the second can start June 11.",
    },
    friends: {
      title: "Out and back mileage",
      format: "research",
      items: ["Where does the route card double-count distance?", "What should the shorter walk display?"],
      prompts: [
        "Audit a route card that adds the mile markers at Brook 1.5, Knoll 3 and Tower 4.5, all measured from the start. Give the true one-way distance to Tower.",
        "Calculate the return walk to the start if a friend turns around at Knoll instead. Compare its total with a round trip to Tower.",
      ],
      result: "The markers are cumulative. Adding them gives 9 miles for a 4.5-mile outward walk. Turning at Knoll makes a 6-mile round trip, 3 miles shorter than going to Tower and back.",
    },
    faq: ["Should I share my VS Code configuration so a friend can check the date comparison in OpenCode?", "Keep the VS Code connection in your personal configuration. Share the dates and expected overlaps on the task. Your friend can set up OpenCode with its own MCP command and sign-in."],
  },
  "copilot-studio-and-devin": {
    intro: "Use a list to compare a Copilot Studio rental reply with the booking rules in Devin Desktop. Check the special case of an early return.",
    mine: {
      title: "Bikes back before lunch",
      format: "research",
      items: ["Does a half-day return earn a refund?", "What if the shop cancels instead?"],
      prompts: [
        "Draft a reply for a rider returning a $20 day rental at noon. The sample shop charges a flat day rate with no partial refunds for early returns.",
        "Apply a separate rule that refunds the full price if the shop cancels before pickup. Explain which event the booking system needs to record.",
      ],
      result: "A noon return leaves the $20 charge intact. A shop cancellation before pickup returns all $20. Record who canceled and whether pickup happened before choosing the reply.",
    },
    friends: {
      title: "Cabin key collection",
      format: "tasks",
      items: ["Draft the daytime instructions", "Check the desk closing time"],
      prompts: [
        "Write a check-in reply for a 4:45 pm arrival. The lodge desk handles arrivals from 3 pm until it closes at 5 pm. Later guests use the kiosk.",
        "Review the phrase “after 5 pm” for a friend arriving at exactly 5 pm, when the desk is already shut. Rewrite the kiosk instruction to cover that minute.",
      ],
      result: "The 4:45 guest collects the cabin key at the lodge desk. The revised instruction reads “For arrivals at 5 pm or later, collect your key at the kiosk.”",
    },
    faq: ["Where should I look if the check-in task appears in Devin Desktop but the studio agent can’t read it?", "Open the agent’s Tools in Copilot Studio and check its MCP tool, OAuth settings and account. Devin Local uses a separate configuration on your computer. You can enter the corrected kiosk wording by hand."],
  },
  "hark-and-muse": {
    intro: "Copy a public timetable answer from Hark to a shared list, then ask Muse about a second stop. Enter both findings yourself so a friend can compare.",
    mine: {
      title: "Island gallery afternoon",
      format: "research",
      items: ["Which boat fits the gallery tour?", "Will the print studio still be open?"],
      prompts: [
        "Pick the latest boat that reaches a 2 pm gallery tour on time. Boats dock at 1:20, 1:45 and 2:10. The gallery is a 12-minute walk from the dock.",
        "Add a 50-minute tour and an 8-minute walk to a print studio that admits visitors through 3 pm. Calculate the margin for entry.",
      ],
      result: "The 1:45 boat gets you to the gallery at 1:57. The tour ends at 2:50 and you reach the studio at 2:58, just two minutes before last entry.",
    },
    friends: {
      title: "Outdoor sketch kits",
      format: "shopping",
      items: ["Pocket sketchbooks", "Pouches for books and pencils"],
      prompts: [
        "Pick the larger sketchbook that fits a 15 by 21 cm jacket pocket. The choices are 12 by 18, 14 by 20 and 16 by 22 cm.",
        "Choose the smallest flat pouch for that book and a 21 cm pencil laid along the long edge. Compare inside sizes of 15 by 20 and 16 by 23 cm.",
      ],
      result: "The 14 by 20 cm sketchbook is the largest that fits the pocket. Choose the 16 by 23 cm pouch because the smaller one is a centimeter too short for the pencil.",
    },
    faq: ["Do Hark and Muse need the private list to compare sketch supplies?", "No. Give Hark the public book sizes and Muse the selected size and pouch options. We couldn’t verify a ShareList server field in either app, so add the two choices yourself."],
  },
  "chatgpt-and-mistral": {
    intro: "Use ChatGPT to draft a walk announcement and Mistral Vibe to review a change of venue. Keep the corrected version on the list for club members.",
    mine: {
      title: "Sunday walk venue change",
      format: "tasks",
      items: ["Write the club notice", "Correct the meeting point"],
      prompts: [
        "Draft a one-sentence notice for a Sunday bird walk meeting at Stone Gate at 8 am. Mention that the club has binoculars to lend.",
        "Move the meeting point to Oak Arch and keep the other details. Give a subject line that flags the change and a body that names only the current location.",
      ],
      result: "The subject is “Sunday bird walk meeting point changed.” The notice reads “Meet at Oak Arch on Sunday at 8 am for the bird walk and borrow binoculars from the club if you need a pair.”",
    },
    friends: {
      title: "Weekend rail tickets",
      format: "research",
      items: ["Does the weekend pass cover our rides?", "Which ticket mix costs less?"],
      prompts: [
        "Check a pass valid on local trains Saturday and Sunday only. Two friends each plan a Friday express, two Saturday locals and a Sunday local.",
        "Compare a $15 pass per person with $6 local singles for the covered rides. Add the $11 Friday express fare per person to both totals.",
      ],
      result: "Each pass covers three local rides. Two passes plus Friday tickets cost $52 together. Buying every ride separately costs $58, so the pair saves $6 with passes.",
    },
    faq: ["Can someone still using the name Le Chat check a notice I drafted in ChatGPT?", "Look for Mistral Vibe, the current name for Le Chat. If a Vibe Work admin hasn’t added the connector, your friend can review the public notice and type the corrected meeting point into ShareList."],
  },
  "copilot-studio-and-mistral": {
    intro: "Put two versions of a campground question on a list. Use Copilot Studio to draft a reply and Mistral Vibe to check which campsite limit applies.",
    mine: {
      title: "One campsite or two?",
      format: "research",
      items: ["Can two tents share a pitch?", "How many pitches do five campers need?"],
      prompts: [
        "Find the fewest pitches for three people bringing two three-person tents. Each pitch allows up to two tents and up to four people.",
        "Recheck the answer for five people using the same two tents. Explain which limit matters and show one valid split with a tent on each pitch.",
      ],
      result: "Three people and two tents fit on one pitch. Five people exceed the four-person limit. With two pitches, one tent can take three campers and the other two.",
    },
    friends: {
      title: "Paddle club guest passes",
      format: "tasks",
      items: ["Explain the guest allowance", "Resolve a shared guest request"],
      prompts: [
        "Write a short welcome desk reply for a member bringing two guests. Each member gets one free guest per outing and any additional guest pays $8.",
        "Revise for a friend joining as a second member. Each member can sponsor one of the two visitors. State the final guest charge and why.",
      ],
      result: "With one member the second guest pays $8. With both members present, each sponsors a different visitor and the guest charge drops to zero.",
    },
    faq: ["Can my club’s Copilot Studio agent use the connector our admin added in Mistral Vibe?", "Configure the tool in Copilot Studio separately from the Vibe Work connector. Before connecting a private club list, check who can run each tool and which account it uses."],
  },
  "claude-and-opencode": {
    intro: "Record a walking tour puzzle from Claude on a list. Give OpenCode the clue order so it can flag a stop that reveals the ending too early.",
    mine: {
      title: "Harbor walk clues",
      format: "tasks",
      items: ["Order the three clues", "Find the spoiler in the preview"],
      prompts: [
        "Arrange a harbor puzzle where the bell clue unlocks the anchor clue and the anchor unlocks the lighthouse finale. Show only the next unsolved clue.",
        "Review a preview that shows both Anchor and Lighthouse after Bell is solved. Identify the extra card and say when it should appear.",
      ],
      result: "The order is Bell, Anchor, Lighthouse. After Bell, only Anchor should appear. Hide Lighthouse until Anchor is solved so the route keeps its surprise.",
    },
    friends: {
      title: "Walk leader rota",
      format: "research",
      items: ["Who can lead each day’s walk?", "Can the Saturday leader switch to Sunday?"],
      prompts: [
        "Assign one different leader per day from Friday to Sunday. Fern can do Friday or Saturday, Moss can do Saturday or Sunday and Reed can only do Friday.",
        "Check a request from the Saturday leader to swap days with the Sunday leader. Explain the conflict and identify the one availability change that would allow it.",
      ],
      result: "Reed takes Friday, Fern Saturday and Moss Sunday. Moss can cover Saturday, but Fern would need to become available on Sunday for the swap to work.",
    },
    faq: ["What should I save from Claude so my friend can review the puzzle in OpenCode?", "Include the unlock order, the solved clue and the cards shown in the preview. If OpenCode can’t read the list, your friend can use that small example directly and record the expected card by hand."],
  },
  "cline-and-gemini": {
    intro: "Describe a stale bus timetable on a shared list. Use Cline to isolate the cause and Gemini CLI to work out what should appear after a date change.",
    mine: {
      title: "Saturday bus on a Sunday",
      format: "tasks",
      items: ["Explain the stale departure", "Check a round trip through the dates"],
      prompts: [
        "Find the flaw in a timetable cache indexed only by route. Route 6 starts at 8 am Saturday and 10 am Sunday. Specify what else to include in the cache lookup.",
        "Predict the first bus shown when a rider selects Saturday, Sunday and then Saturday again on route 6. Contrast the proposed fix with reusing the first result.",
      ],
      result: "Use route and service date together. The rider should see 8 am, 10 am, then 8 am. Reusing Saturday’s entry for the whole route would show 8 am all three times.",
    },
    friends: {
      title: "Trail cleanup waitlist",
      format: "tasks",
      items: ["Fill a vacant volunteer spot", "Handle a repeated cancellation"],
      prompts: [
        "Trace a full two-person crew with Oak and Ash confirmed, followed by Pine and Elm waiting in that order. Ash cancels. Promote the earliest person waiting.",
        "Check what happens if a friend taps the Ash cancellation again. Preserve the two-person limit and explain how to avoid promoting an extra volunteer.",
      ],
      result: "Oak and Pine are confirmed, with Elm still waiting. The second tap finds Ash already off the crew, so it opens no spot and triggers no promotion.",
    },
    faq: ["Where do I look for sign-in after adding ShareList in Cline and Gemini CLI?", "In Cline, look for Authenticate under Configure for the remote server. Gemini CLI uses /mcp auth sharelist. If either fails, carry the sample route and dates over by hand."],
  },
  "instinct-and-opencode": {
    intro: "Text Instinct a short shuttle alert, then copy the wording to a list. Use OpenCode to check whether the whole message fits the station display.",
    mine: {
      title: "One-line shuttle alert",
      format: "tasks",
      items: ["Compress the detour notice", "Count the display characters"],
      prompts: [
        "Shorten “The lake bus now departs from bay 6 at noon” to one line. Keep Lake, bus, noon and bay 6. Use plain text.",
        "Count every character in the proposed line, including spaces. Check it against a 22-character display and trim it if needed.",
      ],
      result: "“Lake bus noon bay 6” uses 19 characters including spaces. The display has three characters to spare and shows the route, time and new bay together.",
    },
    friends: {
      title: "Lookout stamp cards",
      format: "research",
      items: ["Which two stops share a stamp code?", "Will longer codes fix the clash?"],
      prompts: [
        "Take the first two letters of Pine, Pier and Peak as uppercase stamp codes. Flag any match.",
        "Try the first three letters for the same stops. Give each stop a distinct code to print on the cards.",
      ],
      result: "Pine and Pier both produce PI. Three letters separate all the stops, with PIN for Pine, PIE for Pier and PEA for Peak.",
    },
    faq: ["Can I send the proposed stamp codes by text while a friend uses OpenCode?", "Text Instinct just the sample stop names and codes. Enter its answer yourself so your friend can check the longer codes in OpenCode. We couldn’t verify private list access for Instinct."],
  },
  "claude-and-jetbrains": {
    intro: "Capture a club calendar rule in Claude. Copy a public date example into JetBrains AI Assistant and add the checked dates to the list yourself.",
    mine: {
      title: "Second Saturday hike",
      format: "research",
      items: ["Which date is the second Saturday?", "Does adding four weeks work next month?"],
      prompts: [
        "Find the second Saturday in a fictional 31-day month that starts on Saturday. List all the Saturdays so the calendar rule is clear.",
        "Find the second Saturday of the following month. Compare it with adding 28 days to the first hike and explain any discrepancy.",
      ],
      result: "Saturdays fall on the 1st, 8th, 15th, 22nd and 29th. The next month’s second Saturday is the 12th. Adding 28 days to the 8th lands on the 5th, a week early.",
    },
    friends: {
      title: "Printable trail legend",
      format: "tasks",
      items: ["Give each path a distinct pattern", "Audit the grayscale printout"],
      prompts: [
        "Give Lake, Wood and Moor distinct line styles for a monochrome map. Keep Lake solid. Assign dashes then dots to the other paths in order by name.",
        "Review a friend’s print proof showing Lake solid, Wood dashed and Moor dashed. Compare it with the legend and specify the single correction.",
      ],
      result: "Lake stays solid, Moor takes dashes and Wood takes dots. The proof duplicates the dashed line. Changing Wood to dotted restores all three routes in grayscale.",
    },
    faq: ["Can my friend check a Claude calendar rule in JetBrains AI Assistant without a private connector?", "Yes. Copy the month length and starting weekday into JetBrains AI Assistant. Your friend can enter the two dates manually, since the documented HTTP settings don’t confirm ShareList OAuth sign-in."],
  },
  "jetbrains-and-openclaw": {
    intro: "Add a sample gear return from JetBrains AI Assistant to the list by hand. Compare it with an OpenClaw review before marking the whole kit returned.",
    mine: {
      title: "Missing tripod plate",
      format: "tasks",
      items: ["Define a complete camera kit", "Check the second drop-off"],
      prompts: [
        "Write a return rule for a kit containing a camera, tripod and quick-release plate. Classify a drop-off containing the camera and tripod only.",
        "Apply that rule when the plate arrives later alongside another tripod. Report kit status and identify any surplus piece for a separate check.",
      ],
      result: "The first return is incomplete because the plate is missing. The second completes the kit and leaves one extra tripod to identify separately.",
    },
    friends: {
      title: "Campsite meal board",
      format: "tasks",
      items: ["Convert meal votes into portions", "Apply a friend’s corrected vote"],
      prompts: [
        "Tally dinner votes for a fictional camp. Red and Blue choose noodles, Green chooses rice and Gold is undecided. Keep undecided votes separate.",
        "Update the board when Blue changes to rice and Gold picks noodles. Replace Blue’s first vote and check that there is one meal per camper.",
      ],
      result: "The board starts at two noodles, one rice and one undecided. After both changes, Red and Gold get noodles, Blue and Green get rice, and all four campers have one meal.",
    },
    faq: ["Can my friend use a shared OpenClaw computer to verify my JetBrains AI Assistant tally?", "Enter the sample tally manually from JetBrains AI Assistant. On a shared OpenClaw installation, set up separate accounts before connecting, then check whose account is active before reviewing the votes."],
  },
} satisfies PairBatch;
