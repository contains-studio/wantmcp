import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "grok-bot-and-hark": {
    intro: "Copy a shelter’s donation rules from Hark onto a shared list. Use Grok Bot to turn the tricky exceptions into a sign for the collection bin.",
    mine: {
      title: "Bedding for the kennels",
      format: "tasks",
      items: ["Sort the sample donations", "Write the lid sign"],
      prompts: [
        "Sort a clean towel, a clean fitted sheet and a clean duvet for a shelter that takes clean towels and flat sheets only.",
        "Use the sorting decision to write a bin sign under 16 words. Name the accepted items and ask donors to take everything else home.",
      ],
      result: "Only the towel goes in. The sign reads “Clean towels and flat sheets only. Please take other bedding home.”",
    },
    friends: {
      title: "Creek cleanup crew",
      format: "research",
      items: ["Which bank has more work left?", "Can the late crews finish that bank?"],
      prompts: [
        "Compare the work left on two banks. West has four sections left. East has eight sections and three are already clean.",
        "Check whether two late crews can finish the busier bank in 45 minutes. Each section takes one crew 20 minutes. Crews work on separate sections.",
      ],
      result: "East has five sections left to West’s four. The two crews can finish four sections by the deadline. Give one crew 15 extra minutes to finish the fifth.",
    },
    faq: ["Can I send the bin sign straight from Hark to Grok Bot?", "Copy the public donation rules into the list yourself. Hark has no verified ShareList setup, and Grok Bot’s desktop connector still needs a sign-in and posting check."],
  },
  "grok-bot-and-grok-bot": {
    intro: "Keep a volunteer rota on one list. Revisit it in a second Grok Bot session or have a friend look for a gap during the shift change.",
    mine: {
      title: "Welcome desk relief",
      format: "tasks",
      items: ["Mark gaps in desk coverage", "Move the relief shift"],
      prompts: [
        "Find any uncovered minutes at a desk open from 9 to noon. The shifts run 9 to 10:15, 10:30 to noon and 11 to 11:30.",
        "Move only the 30-minute relief shift. Start it ten minutes before the gap so the outgoing volunteer can give a briefing.",
      ],
      result: "The desk would be empty from 10:15 to 10:30. Moving relief to 10:05–10:35 gives both handovers at least five minutes.",
    },
    friends: {
      title: "Pet portrait tickets",
      format: "research",
      items: ["How many pets can the artist draw?", "What can we promise a two-pet household?"],
      prompts: [
        "Work out how many full 12-minute portraits fit between 2 and 4 pm with a fixed break from 2:50 to 3:05. A sitting cannot span the break.",
        "Check if a household can book consecutive sittings for two pets after seven solo bookings. Assume each block starts promptly with no gaps.",
      ],
      result: "Four portraits fit before the break and four after. Only the 3:41 sitting remains, so offer one portrait or a waitlist place for the pair.",
    },
    faq: ["How can we tell two Grok Bot users apart on the rota?", "For a solo recheck, use your own list in both sessions. With a friend, each person should try desktop sign-in separately and check the list’s people and agents. Enter shifts by hand if posting fails."],
  },
  "hark-and-kiro": {
    intro: "Save a public search example from Hark on a list by hand. Use Kiro to check whether a shelter’s pet finder would return the right animals.",
    mine: {
      title: "Shelter search nicknames",
      format: "tasks",
      items: ["Define the bunny search", "Check the text match"],
      prompts: [
        "Write a search rule for “bunny” that finds rabbits by species and takes precedence over an animal’s name.",
        "Apply the rule to a cat called Bun, a dog called Bunny and a rabbit called Pip. Predict the results for “ BUNNY ” after trimming and lowercasing.",
      ],
      result: "Treat bunny as an alias for the rabbit species. The search returns Pip alone, even though the dog’s name matches the whole query.",
    },
    friends: {
      title: "Thank-you card print run",
      format: "tasks",
      items: ["Choose the card recipients", "Check the reprint file"],
      prompts: [
        "Select rows for paper cards. Row A requests mail, B requests email and C has no preference recorded. Print only on an explicit mail request.",
        "Use the same rule for a reprint containing A twice and a new mail request D. Skip any row already printed in the first run and print each new row once.",
      ],
      result: "The first run prints A. Both copies of A drop out of the reprint, which needs just one card for D.",
    },
    faq: ["What should I give a Hark user if Kiro has the shelter project?", "Write out the three fictional pet records and the search rule. Your friend can check those in Hark and enter the expected match manually, even if Kiro can’t sign in."],
  },
  "goose-and-opencode": {
    intro: "Put a sample donation scan and its expected count on a shared list. Use Goose and OpenCode to review what happens when a scanner retries.",
    mine: {
      title: "Duplicate coat scans",
      format: "tasks",
      items: ["Define a duplicate scan", "Trace a scanner retry"],
      prompts: [
        "Choose a field to count each coat once when a retry gets a fresh timestamp. Each coat has a unique tag, but several coats share a size.",
        "Trace this sequence using that field. Tag 12 size M arrives at 9:01 and 9:02, tag 13 size M at 9:03 and tag 14 size L at 9:04. Give totals by size.",
      ],
      result: "Count distinct tags. The second scan of 12 adds nothing, while 13 adds another medium. The bin holds two medium coats and one large.",
    },
    friends: {
      title: "Tool library loan renewal",
      format: "tasks",
      items: ["Find the current drill loan", "Check the renewal limit"],
      prompts: [
        "Drill 41 has two loan rows. Loan A was returned May 4 and loan B is still out, due May 12. Identify which row a renewal should update.",
        "Predict the due date after two requests to extend that loan by a week each. The library allows one extension per loan. Include the status of loan A.",
      ],
      result: "Only loan B is open. Its first renewal moves the due date to May 19. A second request leaves that date unchanged, and loan A still shows a May 4 return.",
    },
    faq: ["OpenCode lists ShareList. Why does Goose still ask me to sign in?", "OpenCode’s status applies to its own connection. Check the Streamable HTTP extension in Goose Desktop separately. If it needs unavailable credentials, enter the sample row and review by hand."],
  },
  "instinct-and-wabi": {
    intro: "Text Instinct a public detail about a shelter open day. Add the answer to the list yourself so a friend using Wabi can check the visitor route.",
    mine: {
      title: "Open day wayfinding",
      format: "tasks",
      items: ["Draft the gate notice", "Label the turn indoors"],
      prompts: [
        "Write a gate notice in ten words or fewer. Shelter tours start at the side door by the mural. The main door is for staff.",
        "Give visitors one sentence for the sign just inside that entrance. Tours check in on the left, pet supply donations on the right.",
      ],
      result: "Outside, use “Tours use side door by mural. Main door for staff.” Inside, use “Turn left for tours or right to donate supplies.”",
    },
    friends: {
      title: "Volunteer badge table",
      format: "shopping",
      items: ["Clip badges for 22 helpers", "Pens for the badge inserts"],
      prompts: [
        "Find the cheapest way to buy 22 badges. Packs of ten cost $6 and single badges cost $1 each.",
        "Choose pens for both ends of the table with $19 total for badges and pens. A single pen costs $3 and a twin pack costs $5.",
      ],
      result: "Two badge packs and two singles cost $14. A twin pack uses the remaining $5 and puts one pen at each end.",
    },
    faq: ["Does Instinct need the optional key I see in Wabi?", "Leave the optional key blank in Wabi and continue to sign in. Instinct has no verified MCP setup here. Text only the public directions and copy the wording you choose onto the task."],
  },
  "cursor-and-instinct": {
    intro: "Use Cursor to spot a cramped label on a coat drive form. Text the wording to Instinct, then put the shorter version on the list by hand.",
    mine: {
      title: "Coat rack labels",
      format: "tasks",
      items: ["Find the overflowing rack label", "Shorten the label"],
      prompts: [
        "Check “Adult coats”, “Kids’ coats” and “Size not marked” against a 12-character display limit. Include spaces in the count.",
        "Replace the long label with at most 12 characters. Tell volunteers the size tag is missing without using an abbreviation.",
      ],
      result: "“Size not marked” needs 15 characters. “No size tag” fits in 11 and tells volunteers which coats belong there.",
    },
    friends: {
      title: "Garden shift texts",
      format: "tasks",
      items: ["Draft a one-line reminder", "Check the reply choices"],
      prompts: [
        "Draft a reminder under 70 characters for the garden shift at 8 am Saturday. Ask for YES to join or PASS to skip.",
        "Use the reminder’s two reply words to predict the outcome for “ yes ”, “Pass” and “maybe”. Ignore case and outer spaces. Flag other replies for review.",
      ],
      result: "“Garden shift Saturday at 8 am. Reply YES to join or PASS to skip.” The first reply joins, the second skips and “maybe” needs a person to follow up.",
    },
    faq: ["Can a friend without Cursor review the label on a phone?", "Yes. Give them the public wording and the character limit. They can text those to Instinct and type the suggestion into the list. You can check the fit in Cursor."],
  },
  "claude-code-and-mistral": {
    intro: "Carry a repair café booking rule from Claude Code to Mistral Vibe on a shared list. A second review can catch a slot that leaves no cleanup time.",
    mine: {
      title: "Last repair café slot",
      format: "research",
      items: ["When must the last repair begin?", "Which start times should the form hide?"],
      prompts: [
        "Find the latest start for a 35-minute repair followed by 10 minutes of cleanup. The workshop must be empty by 5 pm.",
        "Use that cutoff to review the form’s 4:00, 4:15 and 4:30 pm options. Keep a slot if cleanup finishes exactly at closing.",
      ],
      result: "A 4:15 start leaves exactly ten minutes after the repair. Keep 4:00 and 4:15 available and hide 4:30.",
    },
    friends: {
      title: "Tote drive progress bar",
      format: "tasks",
      items: ["Separate pledges from deliveries", "Check the counter at the goal"],
      prompts: [
        "Design two labels for a drive with a goal of 50 totes. We have 38 on hand and 15 more promised. Only delivered totes fill the progress bar.",
        "Move all promised totes into the delivered count. Keep the bar at or below 100 percent and tell volunteers how many extras are on hand.",
      ],
      result: "Start with “38 of 50 received” and “15 promised” at 76%. After delivery the bar reads 100%, with 53 received, three extra and none outstanding.",
    },
    faq: ["Why can I see ShareList in Claude Code but not in Mistral Vibe?", "Vibe Work has separate web connector settings that may require an admin. If you can’t add ShareList, copy the sample booking rule into Mistral Vibe and enter the cutoff on the task yourself."],
  },
  "openclaw-and-wabi": {
    intro: "Share a pickup list between OpenClaw and Wabi. A driver can compare the order of donation stops with a friend’s notes on loading times.",
    mine: {
      title: "Donation van detour",
      format: "research",
      items: ["Which pickup should come first?", "Can the driver also collect posters?"],
      prompts: [
        "Choose a route departing at 9. Allow 10 minutes to either first stop, 10 to load at each and 15 between stops. Books close at 9:30, rugs at 10.",
        "Check a poster pickup after both loads. It takes 12 minutes to get there and five to load. The poster desk closes at 10 and loading must finish by then.",
      ],
      result: "Collect books first and finish rugs at 9:45. The poster stop would finish at 10:02, so arrange a separate pickup.",
    },
    friends: {
      title: "Shade for the swap meet",
      format: "shopping",
      items: ["Canopy for the welcome stall", "Folding tables for the canopy"],
      prompts: [
        "Pick a canopy for a stall that measures 3 by 4 metres. The 3 by 3 canopy costs $28 and the 4 by 4 costs $34. Keep it inside the stall.",
        "Fit two tables along one canopy edge. A 1.2 metre table costs $8 and a 1.8 metre table costs $9. Maximize table length on a $45 total budget.",
      ],
      result: "The smaller canopy fits. One table of each size uses the full three metres and brings the total to $45.",
    },
    faq: ["Do two volunteers using one OpenClaw installation need a shared Wabi login?", "Keep sign-ins separate. Set up an account for each volunteer on the shared OpenClaw installation before trying ShareList. The driver using Wabi can sign in from their own Profile."],
  },
  "codex-and-hark": {
    intro: "Put sample alt text for a shelter photo on a list in Codex. Check its wording in Hark and add the revision by hand before updating the gallery.",
    mine: {
      title: "Adoption gallery descriptions",
      format: "tasks",
      items: ["Describe the lead photo", "Handle the repeated thumbnail"],
      prompts: [
        "Write alt text under 65 characters for a photo of a tabby curled in a yellow basket. The heading already gives the cat’s name. Avoid guessing its mood.",
        "Plan the alt text for a decorative, unlinked copy beside the lead photo. Apply the gallery rule that decorative images have an empty alt attribute.",
      ],
      result: "Use “A tabby cat curled in a yellow basket” on the lead photo. Give the duplicate an empty alt attribute so the description plays once.",
    },
    friends: {
      title: "Bookmobile stop names",
      format: "research",
      items: ["Which stops should “mill” find?", "Which result belongs at the top?"],
      prompts: [
        "Find every stop containing “mill” anywhere in its name, ignoring case. The public stops are Old Mill, Miller Park, Windmill Hill and Elm Lane.",
        "Rank those matches with names starting with the query first. Alphabetize the remaining names and explain where the stop with a match inside a word goes.",
      ],
      result: "Miller Park leads because its name starts with Mill. Old Mill comes next, then Windmill Hill. Elm Lane drops out.",
    },
    faq: ["How can I check a Codex gallery change in Hark without sending a photo?", "Copy a public description and the character limit into Hark. Enter the reviewed line on the task yourself. Codex can use that line once you authorize the gallery list."],
  },
  "grok-and-kiro": {
    intro: "Use a list to turn a trail notice drafted in Grok into a display rule for Kiro. Include the time the notice should disappear from the map.",
    mine: {
      title: "Riverside path notices",
      format: "tasks",
      items: ["Set the notice expiry", "Check the map at noon"],
      prompts: [
        "Write a short notice for the east footbridge, closed for painting from 9 am until noon on Sunday. Define whether the warning still appears exactly at noon.",
        "Apply the same timing rule to a second Sunday notice for the west gate from 11:30 am until 1 pm. Give the visible map warnings at 11:59 and noon.",
      ],
      result: "“East footbridge closed for painting until noon Sunday.” Both warnings appear at 11:59. At noon only the west gate warning remains.",
    },
    friends: {
      title: "Garden workday exceptions",
      format: "tasks",
      items: ["List the regular workdays", "Apply the festival change"],
      prompts: [
        "Generate dates for a workday every other Saturday, starting June 1 and ending June 30. Treat June 1 as a Saturday in this sample calendar.",
        "Move the middle workday to the following Sunday for a festival. Preserve the rest of the original schedule and identify the date to remove.",
      ],
      result: "The regular dates are June 1, 15 and 29. Replace June 15 with June 16 for the festival and leave the final Saturday on June 29.",
    },
    faq: ["Where do I put the trail list if Grok shows no sign-in option?", "Enter the notice and expiry in ShareList through your browser. Grok’s web connector and Kiro’s IDE setup are separate. Check Kiro’s browser sign-in before relying on it to read the notice."],
  },
  "chatgpt-and-github-copilot": {
    intro: "Agree on how to count volunteer hours in ChatGPT. Share the rule and a short shift log on a list for GitHub Copilot in VS Code to review.",
    mine: {
      title: "Volunteer time export",
      format: "tasks",
      items: ["Calculate net shift minutes", "Choose when to round hours"],
      prompts: [
        "Find the minutes to credit for two shifts, 9:00 to 10:25 and 1:00 to 2:25. Each includes a 15-minute break that earns no credit.",
        "Compare rounding each shift to two decimal hours before adding with rounding the combined minutes once. Choose the closer total for the export.",
      ],
      result: "Each shift earns 70 minutes. Adding two rounded entries gives 2.34 hours. Converting all 140 minutes once gives 2.33 hours, closer to the exact total.",
    },
    friends: {
      title: "Lost property filters",
      format: "tasks",
      items: ["Specify the unclaimed view", "Check a claim during a search"],
      prompts: [
        "Define the visible rows when the search is “blue” and Unclaimed is on. A blue scarf and red hat are unclaimed. A blue bag has been collected.",
        "Mark the scarf collected while keeping both filters active. Write a useful empty message and predict the rows after turning off Unclaimed alone.",
      ],
      result: "Only the scarf shows at first. After collection, show “No unclaimed items match blue.” Turning off Unclaimed brings back the scarf and bag.",
    },
    faq: ["Does my friend need our ChatGPT workspace to inspect the hours in VS Code?", "No. Put the sample shifts on the shared task. Your friend can use a personal GitHub Copilot configuration in VS Code or read the figures in a browser if MCP sign-in fails."],
  },
  "devin-and-grok-bot": {
    intro: "Share a community cinema seating rule on a list. Use Devin Desktop to trace the seat count and Grok Bot to explain it to the door crew.",
    mine: {
      title: "Cinema standby line",
      format: "tasks",
      items: ["Count seats available to standby", "Brief the door crew"],
      prompts: [
        "Count walk-in seats at 6:50 for a 40-seat screening. There are 31 guests inside and six unclaimed reservations held until 6:55.",
        "Write a door instruction for eight people waiting at 6:50. Two reservation holders arrive at 6:53 and the others never come. Admit people in line order.",
      ],
      result: "Seat the first three walk-ins immediately. At 6:55 release four more seats to people four through seven. The eighth person has to wait.",
    },
    friends: {
      title: "Bicycle drive intake",
      format: "tasks",
      items: ["Define the intake checkboxes", "Trace a corrected donation"],
      prompts: [
        "Design a form that counts bicycles and baskets separately. A donor can bring a bike, a basket or both. Show the initial choices for a bike with a basket.",
        "Correct that entry after the donor keeps the basket. A second donor brings just a basket. Give each row’s choices and the final totals.",
      ],
      result: "Both boxes start checked. Clear only Basket on the first row and check only Basket on the second. The drive has one bicycle and one basket.",
    },
    faq: ["Can the door crew use Grok Bot to open a Devin Desktop preview on my computer?", "A local preview stays on the computer serving it. Put the capacity and reservation times on the list. The crew can review those in Grok Bot and enter the decision manually if needed."],
  },
  "codex-and-copilot-studio": {
    intro: "Share a repair desk question on a list. Use Codex to check the pickup rule and Copilot Studio to review what the desk agent should say.",
    mine: {
      title: "Repair pickup replies",
      format: "tasks",
      items: ["Choose the next collection window", "Draft a reply for an early visitor"],
      prompts: [
        "Find the next collection window for a radio marked ready Friday at 4:15 pm. The desk opens Fridays 2 to 4 pm and Saturdays 10 am to noon.",
        "Answer “Can I come at 9:30 on Saturday?” in one sentence using the window you found. Mention both opening and closing times.",
      ],
      result: "The radio missed Friday’s window. The reply is “Please come on Saturday between 10 am and noon, as the desk is closed at 9:30.”",
    },
    friends: {
      title: "Volunteer desk triage",
      format: "tasks",
      items: ["Clarify the volunteer’s request", "Route the corrected request"],
      prompts: [
        "Write one question in response to “I can’t do Tuesday.” The desk can move a shift or cancel it. Avoid assuming which action the volunteer wants.",
        "Handle “Thursday instead, if there’s room.” Moves go to Scheduling, cancellations to the shift lead. Keep existing shifts until a move is confirmed.",
      ],
      result: "Ask “Would you like to move your shift or cancel it?” Route the Thursday request to Scheduling to check space. Leave Tuesday in place pending confirmation.",
    },
    faq: ["Can I reuse my Codex sign-in for a volunteer desk agent in Copilot Studio?", "Configure the agent’s tool separately in Copilot Studio. Check whose account it uses and who can run it. If that’s unclear, keep the list disconnected and review the sample replies by hand."],
  },
  "chatgpt-and-jetbrains": {
    intro: "Write a shelter’s adoption rule in ChatGPT and save it on a list. Check a sample count in JetBrains AI Assistant and add the result by hand.",
    mine: {
      title: "Bonded cat listings",
      format: "research",
      items: ["How many cards should the gallery show?", "What changes when the pair finds a home?"],
      prompts: [
        "Count gallery cards and individual cats for a bonded pair that shares one card plus three cats listed separately. Include both totals in a heading.",
        "Remove the shared card when both cats are adopted. Recalculate the heading and explain why subtracting one from both totals would be wrong.",
      ],
      result: "The heading changes from “4 listings · 5 cats” to “3 listings · 3 cats.” One card represented two cats, so the animal count falls by two.",
    },
    friends: {
      title: "Block cleanup map",
      format: "tasks",
      items: ["Name the cleanup states", "Check the printed map key"],
      prompts: [
        "Give short text labels to three cleanup zones. A has no crew, B has a crew still working and C has finished. The map currently uses color alone.",
        "Write a black-and-white map key using distinct letters from those labels. Show what to print beside each zone after B finishes too.",
      ],
      result: "Use U for Unassigned, W for Working and D for Done. Print A (U), B (D) and C (D) so the updated map works in black and white.",
    },
    faq: ["Will adding an HTTP server in JetBrains AI Assistant bring in my ChatGPT task?", "ShareList hasn’t verified private sign-in in JetBrains AI Assistant. Copy the fictional cat counts into the editor and enter the revised heading on the task for the ChatGPT user."],
  },
  "claude-code-and-wabi": {
    intro: "Share a shelter’s stock count on a list in Wabi. Use Claude Code to check how missing counts affect the order of supplies donors see.",
    mine: {
      title: "Shelter wishlist priorities",
      format: "tasks",
      items: ["Rank the supply shortages", "Handle an uncounted shelf"],
      prompts: [
        "Rank supplies by units needed to reach target. Towels have 8 of 20, bowls 0 of 6 and blankets 14 of 10. Hide items already at target or above.",
        "Add dog leashes with a target of 15 and no count yet. Show how to flag the missing count separately while keeping a recorded zero in the ranking.",
      ],
      result: "Towels lead with 12 needed, followed by six bowls. Hide blankets. Put leashes under “Count pending” until someone checks the shelf.",
    },
    friends: {
      title: "Pantry pickup map",
      format: "tasks",
      items: ["Shorten the pickup names", "Read the names without the map"],
      prompts: [
        "Fit “North Hall front desk” and “North Hall rear door” into 16 characters each. Keep the hall name intact and distinguish the two entrances.",
        "Turn the two short labels into one spoken direction for a visitor. Collections use the rear door and new volunteer signups use the front desk.",
      ],
      result: "“North Hall front” and “North Hall rear” fit the map. Tell visitors “At North Hall, collect at the rear door or sign up at the front desk.”",
    },
    faq: ["How do I check that Wabi and Claude Code are looking at the same wishlist?", "Sign in through Custom MCP in Wabi and check /mcp in Claude Code. Compare the list title and one distinctive row, such as the uncounted leashes, before changing a quantity."],
  },
  "kiro-and-wabi": {
    intro: "Share a toy library return checklist in Wabi. Use the parts tally on the list to check a return form in Kiro when an optional piece is missing.",
    mine: {
      title: "Puppet theatre returns",
      format: "tasks",
      items: ["Define a complete theatre kit", "Check the spare curtain case"],
      prompts: [
        "Write a return rule for a kit requiring one stage and three puppets. The curtain is optional. Classify a return with the stage, all puppets and no curtain.",
        "Apply that rule when the next box contains a stage, two puppets and two curtains. Explain why a simple total of pieces might mislead the librarian.",
      ],
      result: "The first kit is complete. The second has five pieces but still lacks a puppet. Extra curtains cannot fill the missing role.",
    },
    friends: {
      title: "Mural painting waitlist",
      format: "research",
      items: ["Who fits the two open places?", "What if three more seats open up?"],
      prompts: [
        "Fill two mural workshop seats from a queue of groups of three, one and two, in order. Skip groups that won’t fit, keep their place and never split a group.",
        "After the first offer is accepted, three more seats open up. Apply the same queue rule, counting any unused seat from the first round. Show who still waits.",
      ],
      result: "The solo painter takes one seat. With four seats then free, the group of three gets in. The pair stays on the waitlist and one seat remains open.",
    },
    faq: ["Can a helper count puppets in Wabi while I work in the Kiro IDE?", "Yes. Have the helper record counts by part on the shared task. Check Kiro’s browser authorization separately. If it fails, copy those counts into the example you review in the IDE."],
  },
  "grok-bot-and-mistral": {
    intro: "Share a benefit concert schedule on a list. Use Grok Bot to draft the running order and Mistral Vibe to check the time between acts.",
    mine: {
      title: "Courtyard benefit concert",
      format: "tasks",
      items: ["Build the running order", "Make room for the thank-you"],
      prompts: [
        "Schedule a 20-minute choir set, a 15-minute duo and a 25-minute band in that order starting at 6 pm. Leave five minutes between acts for equipment changes.",
        "Fit a four-minute thank-you before the band without extending the show past 7:10. The host can speak during equipment changes. Give the host a precise cue.",
      ],
      result: "The choir starts at 6, the duo at 6:25 and the band at 6:45. Cue the host at 6:40 as the duo leaves. The show ends at 7:10.",
    },
    friends: {
      title: "Volunteer fair print order",
      format: "shopping",
      items: ["Window posters for 18 shops", "Pocket maps for visitors"],
      prompts: [
        "Choose the cheaper way to supply one poster to each of 18 shops. The print desk charges $2 per copy or $32 for a bundle of 20.",
        "Spend up to $50 across posters and maps. Maps cost $6 per pack of 25. Find the most copies we can hand out and the shortfall for 80 visitors.",
      ],
      result: "Order the $32 bundle and keep two spare posters. The remaining $18 buys 75 maps, leaving five visitors who need to share a copy with someone else.",
    },
    faq: ["Why does our concert planner see Connect apps while I see Connectors?", "Grok Bot uses Connect apps on desktop. Mistral Vibe uses Connectors in Vibe Work on the web, where an admin may need to add the server. Verify each sign-in before depending on list updates."],
  },
  "jetbrains-and-zed": {
    intro: "Copy a sample playlist from JetBrains AI Assistant to a list by hand. Use Zed Agent to check for a playback loop in a community archive.",
    mine: {
      title: "Oral history track order",
      format: "tasks",
      items: ["Trace the interview playlist", "Stop a circular playlist"],
      prompts: [
        "Follow the archive’s next-track links from Intro. Ferry leads to Credits, Intro leads to Harbor and Harbor leads to Ferry. List the tracks up to Credits.",
        "Credits now points back to Harbor. Write a rule to stop playback before any track repeats and identify the link the editor should remove.",
      ],
      result: "Play Intro, Harbor, Ferry and Credits in order. Stop when the next track has already played. Remove the link from Credits back to Harbor.",
    },
    friends: {
      title: "Community quilt credits",
      format: "tasks",
      items: ["Group the square designs", "Preserve the artist credits"],
      prompts: [
        "Group quilt squares by design after ignoring case and outer spaces. Use “Star” by A, “ star ” by B and “Wave” by A. Keep each contributor in the index.",
        "Add a second Star square by A. Predict counts and credits for each design when a contributor appears only once in each design’s credits.",
      ],
      result: "Star starts with two squares and Wave with one. After the extra square, Star shows three squares credited to A and B. Wave still shows one credited to A.",
    },
    faq: ["Should I copy the JetBrains AI Assistant HTTP settings into Zed Agent?", "Use Zed’s own Add Remote Server screen and leave Authorization empty for its OAuth prompt. ShareList hasn’t verified either sign-in. Transfer the sample track names and expected order by hand if needed."],
  },
} satisfies PairBatch;
