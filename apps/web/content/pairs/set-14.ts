import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "cursor-and-muse": {
    intro: "Draft bike dock labels in Muse, then copy them to a shared list so Cursor can check what riders see when a station stops sending counts.",
    mine: {
      title: "Bike dock status labels",
      format: "tasks",
      items: ["Name the empty and offline states", "Handle a lost signal"],
      prompts: [
        "Write two labels under 24 characters each for a bike map. One dock reports zero bikes and the other has no data.",
        "Apply those labels to a dock that reported zero bikes before its feed went offline. Give the expected text before and after the outage.",
      ],
      result: "The marker changes from “No bikes available” to “Count unavailable” when the feed drops. Riders can tell an empty dock from a missing report.",
    },
    friends: {
      title: "Two exits at Rose Square",
      format: "tasks",
      items: ["Write the theatre directions", "Check the first line on a phone"],
      prompts: [
        "Direct visitors from Rose Square station to the theatre. Both exits lead to Rose Street, but only exit B faces the theatre. Lead with the exit.",
        "Check whether the first 12 characters of the directions identify the right exit. Suggest a shorter opening if they don’t.",
      ],
      result: "“Take exit B for the theatre on Rose Street” puts the letter B in the first 11 characters. The exit stays visible on a narrow card.",
    },
    faq: ["Does my friend need Cursor to review the dock labels in Muse?", "No. Your friend can give Muse the two sample states and enter the chosen labels on the list by hand, since we couldn’t verify a server field in Muse. Only the person checking the map in Cursor needs its install link."],
  },
  "goose-and-instinct": {
    intro: "Text Instinct a short bus sign idea and put the wording on a shared list by hand. Use Goose to check what fits on the display.",
    mine: {
      title: "Express bus display",
      format: "tasks",
      items: ["Shorten the destination", "Fit the route number"],
      prompts: [
        "Shorten “Express to Harbor Market” to 16 characters or fewer. Keep Harbor Market intact and use X for express.",
        "Prefix the sign with route 24 and a space. Keep it within 16 characters by shortening Market to Mkt if needed.",
      ],
      result: "“X Harbor Market” fits on its own. With the route number, “24 X Harbor Mkt” takes 15 characters and leaves one space free.",
    },
    friends: {
      title: "Bridge ride regroup",
      format: "research",
      items: ["Which bell should the group meet at?", "What if the footbridge is closed?"],
      prompts: [
        "Pick a meeting point on the east bank after the ride. The bronze bell is west of the river and the glass bell is east.",
        "Give west bank riders a one-line detour to that bell. The footbridge is closed and Mill Bridge is the only other crossing.",
      ],
      result: "Meet at the glass bell on the east bank. Riders coming from the west should take Mill Bridge across the river.",
    },
    faq: ["Why can’t I text the Goose extension link to Instinct to connect it?", "That link configures a desktop extension in Goose. ShareList hasn’t verified an Instinct connector. Text just the route and sign limits to Instinct, then enter the checked wording yourself."],
  },
  "gemini-and-kiro": {
    intro: "Share a late train schedule on a task list. Gemini CLI can outline the sorting rule and Kiro can check which departure belongs at the top.",
    mine: {
      title: "Last trains after midnight",
      format: "tasks",
      items: ["Define the night timetable order", "Pick the next departure"],
      prompts: [
        "Sort 00:15, 23:50 and 01:05 within a service day that starts at 04:00. Explain how to compare times on either side of midnight.",
        "Find the next train at 23:55 and again at 00:16 on that service night. Give the wait each time.",
      ],
      result: "Times before 04:00 sort last, giving 23:50, 00:15, 01:05. At 23:55 the wait is 20 minutes for the 00:15 train. At 00:16 it’s 49 minutes for the 01:05.",
    },
    friends: {
      title: "Open studios weekend map",
      format: "tasks",
      items: ["Separate repeat visits", "Spot a duplicate import"],
      prompts: [
        "Choose a way to identify each open studio session. Studio 8 opens once on Saturday and once on Sunday at the same address.",
        "Apply that rule to two identical Saturday entries for studio 8, its Sunday entry and studio 9 next door on Sunday. Count the cards by day.",
      ],
      result: "Use the studio number and day together. The map needs one Saturday card for studio 8 and two Sunday cards for studios 8 and 9.",
    },
    faq: ["Kiro shows the timetable task. How do I find it in Gemini CLI?", "Check that Gemini CLI has the HTTP server configured, then try /mcp auth sharelist and choose the timetable list. Kiro’s IDE setup is separate. If sign-in fails, copy the sample times by hand."],
  },
  "grok-and-grok-bot": {
    intro: "Use one shared list to compare a parade notice in Grok with a detour plan in Grok Bot. Save the exact street names so a friend can check the route.",
    mine: {
      title: "Parade day bus stop",
      format: "research",
      items: ["Where does the eastbound 6 stop during the parade?", "When can I use the usual stop again?"],
      prompts: [
        "Read this notice for an eastbound rider at noon. From 11 am until 2 pm, route 6 boards at Pine instead of Oak eastbound and Elm instead of Ash westbound.",
        "Choose a stop for eastbound buses at 1:55 pm and 2:05 pm using the notice. Assume the parade ends on time.",
      ],
      result: "At noon and 1:55 pm the eastbound stop is Pine. At 2:05 pm it’s back at Oak. Elm is only for westbound riders.",
    },
    friends: {
      title: "Ferry to the print fair",
      format: "research",
      items: ["Which sailing gets us to the first demo?", "Can we pick up the fair program first?"],
      prompts: [
        "Choose the latest ferry for a 10:00 demo. Sailings leave at 9:10 and 9:30, the crossing takes 18 minutes and the pier is an 8-minute walk from the fair.",
        "Allow six extra minutes to collect a program on the way. Compare both arrival times with the demo start and recommend a sailing.",
      ],
      result: "The 9:30 ferry gets us there at 9:56 without a pickup. With the stop we’d arrive at 10:02, so take the 9:10 for a 9:42 arrival.",
    },
    faq: ["I added Grok on the web. Where do I set up Grok Bot for the detour check?", "In Grok Bot on desktop, open Connect apps and choose a custom connector with Remote HTTPS. Sign-in and posting are unverified for both apps, so check that the street names appear on the list."],
  },
  "claude-and-copilot-studio": {
    intro: "Draft visitor replies in Claude and keep the tricky questions on a shared list. A friend can use them to review a Copilot Studio agent’s answers.",
    mine: {
      title: "Clock tower visitor desk",
      format: "tasks",
      items: ["Explain the tower ticket", "Address a missed tower climb"],
      prompts: [
        "Write a two-sentence ticket reply. A tower ticket includes the gallery all day and one climb at the printed time. The rooftop concert costs extra.",
        "Use those terms to answer a visitor who missed the 2 pm climb and wants to try again at 3 pm. State what they can still visit and what needs confirmation.",
      ],
      result: "“Your ticket covers the gallery all day and one climb at the printed time. The rooftop concert costs extra.” For a missed climb, ask the desk about 3 pm before promising a replacement.",
    },
    friends: {
      title: "Bike valet help desk",
      format: "tasks",
      items: ["Separate drop-off from collection", "Review the closing announcement"],
      prompts: [
        "Answer “Is bike parking open at 6 pm?” for a fair where valet drop-off ends at 5 pm and collection runs until 7 pm. Cover both reasons to visit.",
        "Review “Bike valet open until 7 pm” against that answer. Replace it with one line that won’t send new arrivals to a closed desk.",
      ],
      result: "“Drop off bikes by 5 pm and collect them by 7 pm” gives each deadline. At 6 pm the valet can return a bike but can’t take one in.",
    },
    faq: ["Can I let everyone using a Copilot Studio agent read my Claude draft?", "Check who can run the agent’s tool and whose account it uses first. If access is unclear, keep the private list disconnected from Copilot Studio and give the reviewer only the sample visitor reply."],
  },
  "grok-bot-and-perplexity": {
    intro: "Put a mural’s two dates on a shared research list. Use Perplexity to compare the source notes and Grok Bot to check a caption before the walk.",
    mine: {
      title: "The traveling mural",
      format: "research",
      items: ["Which date belongs to the original painting?", "How should the walking map credit the move?"],
      prompts: [
        "Reconcile two notes about Blue Swifts, now at Ferry Hall. A studio log says “painted at Canal Yard, 1986” and a plaque says “installed at Ferry Hall, 2004.”",
        "Write a caption of at most 16 words giving the title, original location and current site. Use a separate verb for each date.",
      ],
      result: "“Blue Swifts was painted at Canal Yard in 1986 and installed at Ferry Hall in 2004.” Both dates belong on the map.",
    },
    friends: {
      title: "Underpass or hill path",
      format: "research",
      items: ["Which path is open for the Sunday walk?", "What changes if we walk on Tuesday?"],
      prompts: [
        "Compare the trail leaflet with a work notice for this week. The leaflet lists the underpass and hill path daily. Repairs close the underpass all weekend.",
        "Use those notices to choose the shorter open path this Tuesday. The underpass takes 7 minutes and the hill path takes 13.",
      ],
      result: "The Sunday walk takes the hill path because the repair notice covers the weekend. On Tuesday the underpass saves six minutes.",
    },
    faq: ["How can I keep the two mural sources straight if Grok Bot can’t post?", "Save each excerpt beside its source in ShareList, then add the checked caption by hand. A friend using Perplexity can compare the verbs with the original notes even if its remote connector is unavailable."],
  },
  "hark-and-wabi": {
    intro: "Ask Hark for a clue about a public landmark and add it to the list yourself. A friend using Wabi can check whether it points to just one place.",
    mine: {
      title: "Hidden animals walk",
      format: "tasks",
      items: ["Write a clue for the stone fox", "Rule out the second fox"],
      prompts: [
        "Write a clue under 12 words for a stone fox above a bakery clock. Mention the clock but keep the animal a surprise.",
        "Check the clue against a second stone fox above a station clock. Revise it to point only to the bakery without naming the shop or the animal.",
      ],
      result: "“Look above the clock where fresh loaves cool.” The bread hint rules out the station and leaves the animal for walkers to discover.",
    },
    friends: {
      title: "Market ride packing kit",
      format: "shopping",
      items: ["Bread bag", "Berry box"],
      prompts: [
        "Choose a bag for a 38 cm loaf that must stay whole. The short bag holds 35 cm and costs $4. The long bag holds 42 cm and costs $6.",
        "Pick a rigid berry box with the rest of our $11 kit budget. A $4 box is 14 cm wide and a $5 box is 17 cm wide. The rack pocket is 15 cm wide.",
      ],
      result: "Take the 42 cm bag and the 14 cm box. Together they cost $10, leave $1 and keep the loaf and berries in separate containers.",
    },
    faq: ["Do I put anything from Hark into Wabi’s optional API key field?", "Leave the field blank and continue to sign in to ShareList in Wabi. Hark has no verified ShareList setup. Copy the clue itself into the list in your browser."],
  },
  "codex-and-wabi": {
    intro: "Save the expected bus search results from Codex on a shared checklist. A friend using Wabi can compare them with the screen on their phone.",
    mine: {
      title: "Back to the bus search",
      format: "tasks",
      items: ["Specify what Back restores", "Check the clear button"],
      prompts: [
        "Describe the screen after opening route 4 and going back. The rider searched for Park and selected Sundays. Both choices should survive a trip to route details.",
        "Predict the visible routes after clearing just the search text. Route 4 serves Park on Sundays, 5 serves Park on weekdays only and 6 serves Lake daily.",
      ],
      result: "Back restores Park and Sundays, showing route 4. Clearing Park keeps Sundays selected, so routes 4 and 6 appear and route 5 stays hidden.",
    },
    friends: {
      title: "Offline cycle map preview",
      format: "tasks",
      items: ["Describe the saved map", "Flag a misleading badge"],
      prompts: [
        "Write a phone preview checklist for a saved cycle map. Paths and rack locations work offline, but current bike availability needs a connection.",
        "Compare that checklist with an offline preview showing paths, racks and a green “3 bikes now” badge from yesterday. Suggest a replacement for the badge.",
      ],
      result: "Keep the paths and rack pins. Replace “3 bikes now” with “Connect to see current counts” so yesterday’s number can’t be mistaken for a current count.",
    },
    faq: ["Does connecting Wabi give my friend the preview running on my Codex machine?", "No. Wabi connects to the selected ShareList. Give your friend a preview they can open separately, or put the sample screen text and expected badge together on the review task."],
  },
  "copilot-studio-and-github-copilot": {
    intro: "Share a station help request on a task list. Compare the reply in Copilot Studio with the lookup rule in GitHub Copilot in VS Code.",
    mine: {
      title: "Two stations named Union",
      format: "tasks",
      items: ["Handle an ambiguous station", "Resolve the follow-up"],
      prompts: [
        "Write a clarification for someone asking for Union departures. The index has Union Pier on the ferry line and Union Park on the tram line. Avoid guessing.",
        "Use the reply “the tram” to narrow the lookup. Give the exact station name to search and one wrong match to exclude.",
      ],
      result: "Ask “Are you taking the ferry or the tram?” The tram answer selects Union Park and excludes Union Pier from departure results.",
    },
    friends: {
      title: "Street fair stall finder",
      format: "tasks",
      items: ["Define an exact stall lookup", "Review a missing stall reply"],
      prompts: [
        "Specify how to match stall codes B2 and B20. Ignore outer spaces and letter case, but keep every digit. Give the match for “ b2 ”.",
        "Check the reply “Try B20” for someone looking for B2 after B2 leaves the fair. Use the matching rule to write a more accurate answer.",
      ],
      result: "“ b2 ” matches B2 only. After the stall leaves, the reply should say “B2 is no longer at the fair” and leave B20 out of the answer.",
    },
    faq: ["Which Copilot should open the VS Code install link for the lookup review?", "Use it for GitHub Copilot in VS Code and review the proposed HTTP server. Copilot Studio adds a tool to an agent through Tools. Check each connection separately before relying on either to update the task."],
  },
  "codex-and-muse": {
    intro: "Put a sample tour script from Muse on a shared list by hand. Codex can use it to check whether a walking guide plays the right cue at each stop.",
    mine: {
      title: "Canal walk audio cues",
      format: "tasks",
      items: ["Write two landmark cues", "Reverse the walking direction"],
      prompts: [
        "Write one short audio cue for each stop in order. The lock has a red wheel and the mill has a blue door. Name the landmark in each cue.",
        "Use the cues to describe playback on a return walk that visits the mill first. Explain what should stay attached to each stop if the order changes.",
      ],
      result: "On the return walk, play “Find the mill’s blue door” first and “Look for the lock’s red wheel” second. Match audio to the landmark, even when its position changes.",
    },
    friends: {
      title: "Tram disruption banner",
      format: "tasks",
      items: ["Condense the service alert", "Check the plain text version"],
      prompts: [
        "Draft a banner under 50 characters. Trams skip Lime Street today and riders should use Birch Street. Keep both street names.",
        "Review the wording without color or icons. Make it clear which stop is skipped and which to use, keeping the same length limit.",
      ],
      result: "“Trams skip Lime Street today. Use Birch Street.” The 47-character banner names the affected service and the alternate stop without relying on color.",
    },
    faq: ["How do I get a Muse script into the right Codex task list?", "Paste the reviewed public cues into the walking guide list yourself. In the terminal, run codex mcp login sharelist after adding the server and select that list in your browser. Muse access is unverified."],
  },
  "grok-and-instinct": {
    intro: "Save a street fair plan from Grok on a shared list. Text Instinct just the public meeting details, then add the shorter reminder yourself.",
    mine: {
      title: "Before the lantern parade",
      format: "tasks",
      items: ["Choose a meeting time", "Trim the meetup text"],
      prompts: [
        "Set the latest meetup at the red arch for a 7 pm parade. Allow 10 minutes to walk to the start and 15 minutes to find a spot.",
        "Turn the plan into a text under 55 characters. Include the meeting time, the red arch and the word lanterns.",
      ],
      result: "“Lanterns tonight! Red arch at 6:35 pm.” That leaves 25 minutes to reach the parade and find a spot.",
    },
    friends: {
      title: "One block photo challenge",
      format: "tasks",
      items: ["Choose a matching pair", "Write the photo challenge"],
      prompts: [
        "Pick two details with the same shape on one block. There’s a round air intake vent, a square tile and a round doorbell.",
        "Make a one-line photo challenge from the pair. Hint at the shape and both functions without naming either object.",
      ],
      result: "Pair the vent with the doorbell. “Find two circles, one that lets air in and one that rings.”",
    },
    faq: ["Can I text Instinct a whole Grok meetup plan?", "Send only the public landmark, time and wording limit. Leave personal arrangements in the private list. Instinct has no verified ShareList connection, so add the final reminder by hand."],
  },
  "copilot-studio-and-perplexity": {
    intro: "Save the terms of a tram pass from Perplexity on a shared research list. Use them to check whether a Copilot Studio reply promises too much.",
    mine: {
      title: "Weekend tram pass wording",
      format: "research",
      items: ["Does the weekend pass cover the airport?", "What should the visitor desk say about line 8?"],
      prompts: [
        "Compare the headline “Every tram all weekend” with the terms “City zone only, airport extension excluded.” Explain the limit in one sentence.",
        "Answer a rider taking line 8 from the city to the airport. The last stop in the city zone is Glassworks. Identify where pass coverage ends.",
      ],
      result: "The headline overstates the offer. The weekend pass covers line 8 through Glassworks, and the terms explicitly exclude the airport extension.",
    },
    friends: {
      title: "Gallery night door times",
      format: "research",
      items: ["When does the print room open?", "Can a visitor see the prints before dinner?"],
      prompts: [
        "Read the poster and room schedule together. The poster says “Gallery night from 5 pm” while the print room schedule says “Demonstrations and entry from 6 pm.”",
        "Check the proposed reply “Come at 5 for the prints” for a visitor who leaves at 5:45 pm. Suggest what the desk can promise from those sources.",
      ],
      result: "The event begins at 5 pm, but print room entry starts at 6 pm. A visitor leaving at 5:45 can attend the opening and will miss the prints.",
    },
    faq: ["Where should I keep the pass terms if Copilot Studio and Perplexity use different accounts?", "Save the excerpt and its source on the list for both reviewers. In Perplexity, check the remote plugin’s OAuth settings. Verify whose account the Copilot Studio tool uses before giving it access."],
  },
  "claude-code-and-grok": {
    intro: "Use a shared list to check a platform change from two angles. Claude Code can trace the display rule and Grok can review the wording a rider sees.",
    mine: {
      title: "Platform change at Flint",
      format: "tasks",
      items: ["Pick the latest platform notice", "Rewrite the departure card"],
      prompts: [
        "Pick the platform for the 8:40 to Flint. Notices give platform 5 at 8:21 and platform 2 at 8:18. Use issue time even if the older message arrives last.",
        "Write a one-line departure card using the chosen platform. Include Flint, departure time and the old platform so waiting riders know to move.",
      ],
      result: "“8:40 to Flint now leaves from platform 5 instead of 2.” The 8:21 notice wins even if the older update arrives last.",
    },
    friends: {
      title: "Courtyard tour progress",
      format: "tasks",
      items: ["Define a completed stop", "Review the finish message"],
      prompts: [
        "Design a progress counter for a walk with three courtyards named Fern, Tile and Sun. A visitor can scan the same courtyard twice. Count unique visits.",
        "Predict the message after scans at Fern, Tile and Fern, then after Sun. Name any stop still needed instead of showing only a fraction.",
      ],
      result: "After the second Fern scan, show “2 of 3 visited. Find Sun next.” The Sun scan changes the message to “All three courtyards visited.”",
    },
    faq: ["Can a friend review the departure card in Grok if I already use Claude Code?", "Yes. Check /mcp in Claude Code and save the sample notices with the card text. If Grok’s custom connector doesn’t offer sign-in, your friend can enter the public sample in Grok and add feedback manually."],
  },
  "grok-and-perplexity": {
    intro: "Keep fare quotes and exclusions together on a shared list. Perplexity can compare bike rental terms and Grok can check what a second ride costs.",
    mine: {
      title: "Two rides across town",
      format: "research",
      items: ["Which bike deal wins for a single ride?", "Does the lunch break change the price?"],
      prompts: [
        "Price a 25-minute ride at both shops. Birch charges $2 to unlock plus 10 cents per minute. Clay charges $7 for unlimited rides up to 30 minutes each today.",
        "Add a second 20-minute ride after lunch. Assume the first bike was returned and each new Birch rental needs another unlock. Compare daily totals.",
      ],
      result: "One ride costs $4.50 with Birch versus $7 with Clay. Two rides cost $8.50 with Birch, so the Clay deal saves $1.50 for the day.",
    },
    friends: {
      title: "Garden audio walk languages",
      format: "research",
      items: ["Which stops have Spanish audio?", "Can we follow the whole walk in Spanish?"],
      prompts: [
        "Compare the brochure’s “Spanish guide available” with the track index. Pond and Arbor have English and Spanish tracks. Meadow has English audio only.",
        "Plan a visit in Spanish to all three stops using that index. The garden also supplies a Spanish transcript for Meadow. Distinguish reading from listening.",
      ],
      result: "Listen at Pond and Arbor, then read the Spanish transcript at Meadow. All three stops have Spanish material, but only two offer Spanish audio.",
    },
    faq: ["My friend found the prices in Perplexity. What should I give Grok for a fair comparison?", "Copy the unlock fee, minute rate and day deal limits beside the two ride lengths. If Grok can’t read the list through its web connector, use that short excerpt and enter the totals by hand."],
  },
  "cline-and-zed": {
    intro: "Write a bike map filter rule with Cline and save it on a shared task list. A friend using Zed Agent can check the case where no pins match.",
    mine: {
      title: "Covered bike rack filter",
      format: "tasks",
      items: ["Combine the two rack filters", "Recover from an empty map"],
      prompts: [
        "Predict the pins when both Covered and Near tram must match. Arch is covered, Pier is near the tram and neither has the other feature.",
        "Design an empty map message and a single action to show Pier while preserving the tram filter. Name the filter that changes.",
      ],
      result: "No pins match both choices. Show “No covered racks near the tram” with a “Clear Covered” action that brings back Pier and keeps Near tram selected.",
    },
    friends: {
      title: "Street music schedule export",
      format: "tasks",
      items: ["Specify the event rows", "Check a comma in the title"],
      prompts: [
        "Design a CSV export with columns Stage, Act and Start in that order. Format a row for Duo at the Oak stage at 14:00.",
        "Explain how to format a second CSV row for Oak at 15:00 with the act name Brass, Please. Keep the name intact and give the expected field count.",
      ],
      result: "The first row is “Oak,Duo,14:00”. For the next row, put straight double quotes around Brass, Please so the comma stays inside the act name and the row keeps three fields.",
    },
    faq: ["How do I match Cline’s remote server setup in Zed Agent?", "Use the same URL you entered under Remote Servers in Cline. In Zed, add a remote server and leave Authorization empty for OAuth. Check that each editor can read the filter task before relying on it."],
  },
  "devin-and-hark": {
    intro: "Copy a trail description from Hark to a shared checklist yourself. Use Devin Desktop to compare the wording with the numbers behind a route card.",
    mine: {
      title: "Hill ride elevation card",
      format: "tasks",
      items: ["Calculate the climbing total", "Fix the route summary"],
      prompts: [
        "Work out total uphill climbing and net elevation change for a ride starting at 20 m, climbing to 65 m, dipping to 40 m and ending at 50 m.",
        "Check a route card that calls the net change “Total climb.” Write two short labels with values so a rider can see both measures.",
      ],
      result: "The climbs add up to 45 m plus 10 m. Show “Total climb 55 m” and “Finish 30 m above start” to distinguish effort from the change in height.",
    },
    friends: {
      title: "Sculpture map audio buttons",
      format: "tasks",
      items: ["Name the two play buttons", "Describe a clip in progress"],
      prompts: [
        "Write distinct spoken labels for two buttons both marked Play. One starts the Heron sculpture guide and the other starts the Shell guide.",
        "Update the labels while Heron is playing and its button pauses the clip. Shell hasn’t started. Keep the action first in each label.",
      ],
      result: "Start with “Play Heron guide” and “Play Shell guide.” During the first clip, only the Heron button changes to “Pause Heron guide.”",
    },
    faq: ["Can my friend check labels from Devin Desktop in Hark without a local preview?", "Yes, the public button names and playback state are enough for a wording check. Your friend can ask Hark about those words and type the revision into ShareList. We couldn’t verify a custom server screen in Hark."],
  },
  "chatgpt-and-cline": {
    intro: "Sketch a street fair map in ChatGPT and put the print requirements on a shared list. Cline can check which landmarks survive a black-and-white copy.",
    mine: {
      title: "Street fair pocket map",
      format: "tasks",
      items: ["Make the legend work without color", "Check the folded copy"],
      prompts: [
        "Replace a color-only legend for food, music and toilets. Assign one distinct shape to each using a circle, square and triangle, and label the key.",
        "Plan a two-panel printout using that key. Every category appears on both panels and visitors may fold either side out of sight. Decide where the key goes.",
      ],
      result: "Use a circle for food, a square for music and a triangle for toilets. Print the same labeled key on both panels so either half works on its own.",
    },
    friends: {
      title: "Alley art quiz",
      format: "tasks",
      items: ["Accept a mural nickname", "Reject a near miss"],
      prompts: [
        "Write a quiz rule for a mural showing one kite. Accept “The Silver Kite” or “Silver Kite” regardless of case or outer spaces. Give a passing example.",
        "Apply that rule to “ silver kite ” and “Silver Kites”. Explain which answer earns the stamp and give the other visitor a hint without revealing the title.",
      ],
      result: "“ silver kite ” earns the stamp because case and outer spaces don’t matter. For “Silver Kites” show “Count the kites again” and let the visitor retry.",
    },
    faq: ["ChatGPT added the quiz rule. Why can’t Cline see it in my editor?", "Check Cline’s Remote Servers panel and look for Authenticate under Configure. The ChatGPT plugin has its own sign-in. If Cline can’t connect, copy the quiz rule and sample answers into the editor yourself."],
  },
  "cline-and-mistral": {
    intro: "Save a bus stop notice on a shared list for Cline and Mistral Vibe. Check a French translation against the exact stop names the display needs.",
    mine: {
      title: "Bilingual shuttle display",
      format: "tasks",
      items: ["Translate the shuttle notice", "Fit the French line"],
      prompts: [
        "Translate “Next stop is Bridge Park” into French for a bus display. Keep Bridge Park unchanged because it is the name printed on the stop.",
        "Fit the translated notice into 28 characters including spaces. Keep the place name intact and use the standard French word for a transit stop.",
      ],
      result: "“Prochain arrêt Bridge Park” uses 26 characters including spaces. The full stop name fits and matches the printed sign.",
    },
    friends: {
      title: "Old town street index",
      format: "tasks",
      items: ["Match a name without accents", "Keep two streets distinct"],
      prompts: [
        "Design a street search that lets “allee des pins” find “Allée des Pins” and shows the original spelling. Ignore case and accents only for matching.",
        "Add “Rue des Pins” to the index. Predict matches for the full query “allee des pins” and the shorter query “pins” using substring search.",
      ],
      result: "The full query returns only Allée des Pins. Searching for “pins” returns both Allée des Pins and Rue des Pins with the original spelling preserved.",
    },
    faq: ["Can I use Cline’s Add Server button to set up my friend’s Mistral Vibe workspace?", "Cline’s button configures Cline. A Vibe Work admin can add a custom MCP connector on the web. If that option is unavailable, your friend can review the public text in Vibe and enter the translation manually."],
  },
} satisfies PairBatch;
