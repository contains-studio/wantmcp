import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "github-copilot-and-kiro": {
    intro: "Save a sample weather report from GitHub Copilot in VS Code on a shared list. Use Kiro to check which readings survive the import.",
    mine: {
      title: "Rain gauge import",
      format: "tasks",
      items: ["Define the rain codes", "Predict the weekly summary"],
      prompts: [
        "Sketch a parser for a gauge that sends T for a trace of rain, 0 for dry weather and a dash for an unreadable gauge. Keep all three meanings distinct.",
        "Apply the parser to T, 0, 0, T, dash, 0, T. Count days with any rain and days with usable readings for the weekly chart.",
      ],
      result: "Keep trace, dry and missing as separate states. Three of the six days with readings had rain. The unreadable day stays out of the fraction.",
    },
    friends: {
      title: "Museum drawer numbers",
      format: "tasks",
      items: ["Find the catalog collision", "Check a drawer move"],
      prompts: [
        "Find the flaw in using specimen number alone for a catalog with shell 14 in drawer A and shell 14 in drawer B. Suggest a unique label for each.",
        "Choose a permanent identifier for each shell if the one from A moves into B. Explain what should change on the original two records.",
      ],
      result: "A-14 and B-14 distinguish the shells at intake. Keep those codes as permanent accession IDs and update only the first shell’s location to drawer B.",
    },
    faq: ["Should my friend copy my VS Code settings into Kiro?", "Use the same server URL in each editor’s own settings. Choose a personal configuration in VS Code and the user MCP config in Kiro. ShareList hasn’t tested either connection."],
  },
  "claude-and-claude-code": {
    intro: "Use Claude to define when an observing night starts. Save the rule on a shared list so Claude Code can check a log that crosses midnight.",
    mine: {
      title: "One night, two dates",
      format: "tasks",
      items: ["Define the observing night", "Check the noon boundary"],
      prompts: [
        "Describe how to label a night by its starting date when each observing period starts at local noon and ends just before the next noon.",
        "Give expected labels for May 3 at 23:50, May 4 at 00:10 and May 4 at exactly noon. Identify the pair that belongs together.",
      ],
      result: "For times before noon, use the previous date. The two sightings around midnight share the May 3 label. The noon entry opens May 4.",
    },
    friends: {
      title: "Bee watch leaderboard",
      format: "research",
      items: ["Which garden led on visits per minute?", "How should a tie appear on the board?"],
      prompts: [
        "Compare 18 bee visits in 30 minutes at Birch with 12 in 20 minutes at Alder. Pick a fair measure for walks of different lengths.",
        "Design a ranking rule that gives equal rates the same place and uses alphabetical order for display. Show the first two lines for these gardens.",
      ],
      result: "Both gardens saw 0.6 visits per minute. The board lists Alder above Birch and gives each garden rank 1.",
    },
    faq: ["Do I need a second connector to use the observing rule in Claude Code?", "Check /mcp in Claude Code while signed in to the same Claude account. If ShareList appears, ask for the observing task by title. Add the HTTP server only if it’s missing."],
  },
  "cursor-and-opencode": {
    intro: "Save two field recording times from Cursor on a shared list. Use OpenCode to check what happens to playback order when one recorder runs fast.",
    mine: {
      title: "Dawn chorus playback",
      format: "tasks",
      items: ["Correct the recorder clock", "Rebuild the morning queue"],
      prompts: [
        "The marsh recorder stamped Reed at 5:48 am but runs four minutes fast. The woods recorder correctly stamped Pine at 5:45 am. Order the clips by actual time.",
        "Add Brook, stamped 5:50 am by the same marsh recorder. Give the corrected queue and explain which two clips would swap if we sorted by the stamps alone.",
      ],
      result: "Reed was recorded at 5:44, one minute before Pine. Brook follows at 5:46. Sorting by the original times would put Pine ahead of Reed.",
    },
    friends: {
      title: "River camera highlights",
      format: "tasks",
      items: ["Merge overlapping highlights", "Cut out a quiet gap"],
      prompts: [
        "Combine two marked otter clips covering seconds 8 to 19 and 15 to 24. State the start and stop points that avoid replaying any footage.",
        "Add a clip from second 25 to 29. Keep every gap of at least one second out of the reel and give the total running time.",
      ],
      result: "The first cut runs from 8 to 24 seconds. The second runs from 25 to 29. Cutting the one quiet second leaves 20 seconds of footage.",
    },
    faq: ["Cursor can read my recording task. How do I check OpenCode separately?", "Run opencode mcp list and look for ShareList. If it needs sign-in, use opencode mcp auth sharelist and select the recording list. Verify the clock correction on the task before sorting."],
  },
  "claude-code-and-goose": {
    intro: "Use a shared list to pass a sensor display rule from Claude Code to Goose. Ask for the exact moment the display should switch to a stale reading warning.",
    mine: {
      title: "Pier temperature display",
      format: "tasks",
      items: ["Set the stale reading cutoff", "Handle a delayed upload"],
      prompts: [
        "Write a condition for a pier display that hides a reading once it is 15 minutes old. Give the last visible whole minute for a 10:42 sample.",
        "Decide what the screen should show at 11:00 if the 10:42 sample arrived at 10:59. Use the time the sensor took the reading.",
      ],
      result: "A 10:42 reading could appear only through 10:56. It expired at 10:57, before the upload arrived. At 11:00 the screen should say “Reading out of date”.",
    },
    friends: {
      title: "Undated prints in the gallery",
      format: "tasks",
      items: ["Group the print dates", "Choose the decade filter behavior"],
      prompts: [
        "Propose catalog fields for three prints dated 1923, sometime in the 1920s and unknown. Preserve the precision of each label.",
        "Use those fields to predict which prints appear under a 1920s filter and which under a 1923 filter. Require a confirmed match.",
      ],
      result: "Store the known decade and leave uncertain years blank. The decade view shows two prints, the year view shows only the first and the undated print stays in the full catalog.",
    },
    faq: ["What if Goose asks for OAuth client details while Claude Code already works?", "Check the remote extension requirements in Goose. If registration blocks sign-in, leave Claude Code connected and enter the display cutoff in ShareList yourself."],
  },
  "grok-bot-and-jetbrains": {
    intro: "Ask Grok Bot about a sample catalog row. Use JetBrains AI Assistant to check how a parser reads it, then enter your findings on the list by hand.",
    mine: {
      title: "Two-line specimen notes",
      format: "tasks",
      items: ["Preserve a handwritten line break", "Count the imported specimens"],
      prompts: [
        "Specimen 71 has a note with “Shell” on one line and “striped” on the next. Describe how to keep that line break inside one quoted CSV field.",
        "Add specimen 72 with the note “Pebble”. Count records and physical lines in the export without a header. Explain how a reader that splits on each line fails.",
      ],
      result: "Enclose the entire note for 71 in double quotes, including the line break. The two specimens occupy three lines. A line-by-line split mistakes “striped” for a new record.",
    },
    friends: {
      title: "Cold morning map",
      format: "tasks",
      items: ["Spot the broken temperature sort", "Place stations awaiting a report"],
      prompts: [
        "Diagnose a coldest-first display that puts −2°C ahead of −11°C. Suggest what to sort before adding units to each label.",
        "Write the expected map legend for Hill at −2°C, Lake at −11°C, West at 0°C and East awaiting a reading. Put unknowns last.",
      ],
      result: "Sort signed numbers before formatting the labels. The legend should read Lake, Hill, West, East. East gets “Awaiting report” so it stays distinct from West’s zero.",
    },
    faq: ["Can I send a CSV test from JetBrains AI Assistant straight to Grok Bot?", "Copy the sample notes and expected record count into the task yourself. ShareList hasn’t verified private sign-in for JetBrains AI Assistant or posting from Grok Bot’s desktop connector."],
  },
  "zed-and-zed": {
    intro: "Keep a chart rule on a shared list between Zed Agent sessions. A friend using the same editor can check a second case from their own account.",
    mine: {
      title: "Pond depth chart",
      format: "tasks",
      items: ["Specify the unit switch", "Guard against repeated conversion"],
      prompts: [
        "Give a chart’s bar labels and axis maximum in metres for depths of 25 and 80 cm on a 100 cm scale. Keep the bar proportions unchanged.",
        "Write a regression case for clicking metres twice and then centimetres once. Specify how to avoid converting an already converted label.",
      ],
      result: "The bars read 0.25 and 0.8 on a 1 m scale after either click. Redraw from the original centimetres each time so switching back restores 25, 80 and the 100 cm maximum.",
    },
    friends: {
      title: "Stars under the pointer",
      format: "tasks",
      items: ["Define the click radius", "Resolve two nearby targets"],
      prompts: [
        "Write a test for a star picker that accepts clicks up to 5 pixels from a star’s center. Try a click 3 pixels right and 4 pixels down.",
        "Choose the nearest eligible star if that click is also 2 pixels from star B. Describe what the hover label and selection should agree on.",
      ],
      result: "The first star sits exactly 5 pixels away, so it qualifies. Star B is closer and should appear in both the hover label and the selection.",
    },
    faq: ["My friend and I both use Zed Agent. What goes in the Authorization field?", "Each person can leave it empty when adding a remote server so Zed can request OAuth. Sign in separately if prompted and check the task title. The Zed connection is untested."],
  },
  "instinct-and-openclaw": {
    intro: "Text a public field question to Instinct and enter the reply on a list yourself. A friend can use OpenClaw to check a second observation.",
    mine: {
      title: "Firefly count by text",
      format: "tasks",
      items: ["Shorten the counting rule", "Try the rule on a repeat flash"],
      prompts: [
        "Write a field instruction under 65 characters for counting every flash during a minute, even from the same insect.",
        "Use the instruction on three flashes from one firefly and two from another. Give a short tally with the unit spelled out.",
      ],
      result: "“Count every flash for one minute, including repeats.” The example tally is 5 flashes in 1 minute from two insects.",
    },
    friends: {
      title: "When the pond thawed",
      format: "research",
      items: ["What can two shore checks tell us?", "Does a photo narrow the dates?"],
      prompts: [
        "Estimate the thaw window if ice remained at noon on March 8 and the pond was clear at noon on March 12. Assume no refreezing during those days.",
        "Tighten that window using a March 10 noon photo with ice still visible. Give a caption that avoids guessing an exact day.",
      ],
      result: "The first checks leave a four-day window. The photo narrows it to “The last ice disappeared after noon March 10 and by noon March 12.”",
    },
    faq: ["Can my friend use our shared OpenClaw installation to check an Instinct text?", "Enter the short reply yourself. Set up separate accounts on a shared OpenClaw installation before trying to connect the list. Your friend can also read the reply in a browser."],
  },
  "mistral-and-muse": {
    intro: "Use Mistral Vibe to draft a museum label and Muse to spot what a visitor might misunderstand. Copy the reviewed wording to the shared list yourself.",
    mine: {
      title: "The boat in the lobby",
      format: "tasks",
      items: ["Draft the model boat label", "Clarify which date visitors see"],
      prompts: [
        "Write a label under 25 words for a wooden boat model built in 1984 from plans drawn in 1902. Start with the plans and include both dates.",
        "Revise the label for someone who thinks the object on display is over a century old. Lead with the date of the model and keep it under 18 words.",
      ],
      result: "The first label opens with the 1902 plans. The clearer version reads “Built in 1984, this wooden model follows boat plans drawn in 1902.”",
    },
    friends: {
      title: "Gaps in the fern survey",
      format: "research",
      items: ["Which trail sections still need a visit?", "Where should the next volunteer start?"],
      prompts: [
        "Find gaps on a trail with sections A through F. The west crew surveyed A, B and C. The east crew covered C and F.",
        "Pick the first unsurveyed section to visit from entrance F. Walk toward A in reverse alphabetical order and stop after one new section.",
      ],
      result: "Both crews saw C, while D and E still need coverage. A volunteer starting at F reaches E first, leaving D for another walk.",
    },
    faq: ["Can I finish the label if I can’t add a connector in Vibe Work?", "An admin can check the custom MCP option in Vibe Work. In the meantime, give Muse the public label text and enter your edit by hand. We couldn’t verify a ShareList server field in Muse."],
  },
  "cline-and-cline": {
    intro: "Use one list to compare two Cline sessions on a photo export. A friend can check that the right credits follow each image after the gallery is sorted.",
    mine: {
      title: "Wildflower photo credits",
      format: "tasks",
      items: ["Match credits to photos", "Predict the reordered export"],
      prompts: [
        "Design a credit lookup for image F8 by Moss Club and image F3 by Park Team. The gallery changes order when users sort by flower name.",
        "Show the export order and credit lines for F8 labeled Violet and F3 labeled Aster after sorting names A to Z. Describe how a row-based lookup could fail.",
      ],
      result: "Look up credits by image ID. Aster carries Park Team and Violet carries Moss Club. Using the original row positions would swap both credits.",
    },
    friends: {
      title: "Wind counter reset",
      format: "tasks",
      items: ["Detect a reset in the log", "Decide which interval to chart"],
      prompts: [
        "Flag the interval where a cumulative wind gauge reset in the sequence 91, 97, 3, 8. A lower count means a reset at an unknown point.",
        "Give the differences to plot for all three intervals. Leave a gap wherever the exact number of turns is unknowable.",
      ],
      result: "The fall from 97 to 3 marks a reset. Plot 6 turns, a gap and 5 turns. The 3 counts only turns since the reset.",
    },
    faq: ["Can one of us use the Cline CLI while the other uses the extension?", "Start the CLI wizard with cline mcp. In the extension, look under MCP Servers and Remote Servers. Check each person’s access with the photo task first since both paths are untested."],
  },
  "opencode-and-opencode": {
    intro: "Record an import example on a ShareList task between OpenCode sessions. A friend can use the same input to catch a change in how catalog codes are read.",
    mine: {
      title: "Ranges on museum loan forms",
      format: "tasks",
      items: ["Expand the loan range", "Check the packing tray"],
      prompts: [
        "Read “M31–33, M33, M35” on a loan form. Expand the range to include both ends and carry the M prefix through it. List each distinct tag once.",
        "Compare the expected tags with a tray holding M31, M33, M34 and M35. Name the missing item and the extra one a check by count alone would miss.",
      ],
      result: "The form calls for M31, M32, M33 and M35. Both counts are four, but M32 is missing and M34 is on the tray by mistake.",
    },
    friends: {
      title: "Frog calls in stereo",
      format: "tasks",
      items: ["Match calls across microphones", "Check the tie case"],
      prompts: [
        "Pair a left microphone call at 800 ms with the nearest right call within 50 ms. The right channel has calls at 775 and 842 ms. Use each call once.",
        "Replace the later right call with one at 825 ms. Break equal distances in favor of the earlier call and give the unmatched timestamp.",
      ],
      result: "The call at 775 ms wins first by distance and then by the tie rule. The unmatched right call is 842 ms in the first case and 825 ms in the second.",
    },
    faq: ["How can we tell if two OpenCode sessions used the same test data?", "Include the exact timestamps with each result. For two people, each can run opencode mcp list to check their own connection and compare the task in a browser if the numbers differ."],
  },
  "cursor-and-grok": {
    intro: "Share the counts behind a Cursor chart on a list. Ask Grok to read the proposed headline as a visitor and check whether the numbers support it.",
    mine: {
      title: "Bird hide dashboard",
      format: "research",
      items: ["What does the green bar measure?", "Does the headline overstate the sightings?"],
      prompts: [
        "Explain a green bar computed as walks with a heron sighting divided by completed walks. The log has 6 sightings across 4 of 10 completed walks.",
        "Check the headline “Six in ten walks spotted a heron” against the bar definition. Rewrite it with the correct fraction and no percentage.",
      ],
      result: "The green bar measures walks with at least one sighting, so it reaches 40%. The headline becomes “Walkers saw a heron on four of ten walks.”",
    },
    friends: {
      title: "Names on a moon map",
      format: "tasks",
      items: ["Identify ambiguous search hits", "Write a result for each ridge"],
      prompts: [
        "Find the ambiguity in a map search for Silver Ridge when the catalog has two features with that name, one in grid C2 and one in G7.",
        "Write two compact search results using the grid codes and explain what to highlight if a visitor chooses G7. Keep each line under 24 characters.",
      ],
      result: "A name alone matches both ridges. Show “Silver Ridge (C2)” and “Silver Ridge (G7)” and highlight only the G7 feature after selection.",
    },
    faq: ["Can I check a Cursor chart in Grok if the web connector never offers sign-in?", "Yes. Copy the public counts and bar definition into Grok, then save the corrected headline yourself. Grok’s custom connector sign-in and posting are untested with ShareList."],
  },
  "codex-and-devin": {
    intro: "Ask Codex to trace a museum visitor’s steps. Save them on a shared list so a friend using Devin Desktop can check where the Back button lands.",
    mine: {
      title: "Back to the fossil case",
      format: "tasks",
      items: ["Capture the gallery view", "Write the Back button check"],
      prompts: [
        "List what to remember when a visitor on page 3 of the Fossils filter opens specimen 66 from a grid sorted by age, oldest first.",
        "Specify the expected filter, sort, page and keyboard focus when the visitor goes Back. Make it possible to continue browsing from the same card.",
      ],
      result: "Save the filter, order, page and specimen ID before opening the detail. Back should restore Fossils on page 3, oldest first, with focus on specimen 66.",
    },
    friends: {
      title: "Matching shoreline surveys",
      format: "tasks",
      items: ["Pick comparable months", "Explain the missing points"],
      prompts: [
        "Find months with a shell count at both beaches. North reported in April, May and July. South reported in May, June and July.",
        "Write a chart note for the two excluded months naming the beach with no report in each. Keep the note under 20 words.",
      ],
      result: "Only May and July can show a comparison. The chart note reads “South has no April count. North has no June count.”",
    },
    faq: ["Will my localhost preview from Codex open for a friend in Devin Desktop?", "A localhost address points to the computer that opens it. Include the gallery steps and expected focus on the task. Your friend can check a separate local copy in Devin Desktop if they have the project."],
  },
  "cursor-and-kiro": {
    intro: "Save a keyboard walkthrough from Cursor on a shared list. Use Kiro to check what happens when someone reaches the last point in an interactive chart.",
    mine: {
      title: "Arrow keys on the tide chart",
      format: "tasks",
      items: ["Map the time slots", "Check the right edge"],
      prompts: [
        "Describe the focus order on a tide chart with readings at 6 am, noon and 6 pm. Start at 6 am and move right one reading at a time.",
        "Predict the focused point after pressing Right three times and Left once from the start. Stop at the ends and keep the tooltip on the focused point.",
      ],
      result: "Focus moves from 6 am through noon to 6 pm. The extra Right press stays at 6 pm. Left brings focus and the tooltip back to noon.",
    },
    friends: {
      title: "Trail map scale bar",
      format: "tasks",
      items: ["Choose a scale label", "Catch a zoom error"],
      prompts: [
        "Design a 100-pixel scale bar for a survey map where 20 pixels represent 100 metres. Give the distance label in metres.",
        "Check the label when the same trail takes twice as many pixels after zooming in. Keep the scale bar 100 pixels wide and explain the change.",
      ],
      result: "The bar starts at 500 m. Zooming in doubles the pixels per metre, so the same bar should read 250 m. A fixed 500 m label would overstate distances.",
    },
    faq: ["Do the Cursor and Kiro install links include my tide chart task?", "Both links carry server setup information. After opening each editor, review the URL and select the list during sign-in if offered. Verify access in Kiro before relying on it for the walkthrough."],
  },
  "claude-code-and-cline": {
    intro: "Describe a calendar bug in Claude Code and save two example dates on a shared list. A friend using Cline can check the fix against a leap year.",
    mine: {
      title: "First bloom calendar",
      format: "tasks",
      items: ["Expose a shifted bloom marker", "Keep leap day visible"],
      prompts: [
        "Compare March 1 after a 31-day January and either 28 or 29 days in February. Explain why plotting by day number shifts the bloom marker.",
        "Choose a common axis for both years that lines up March 1 and still shows a February 29 bloom. Describe the empty slot in the shorter year.",
      ],
      result: "March 1 is day 60 in the shorter year and day 61 in the longer one. A shared month-and-day axis reserves February 29 and leaves it blank in the shorter year.",
    },
    friends: {
      title: "Handwritten shell notebook",
      format: "tasks",
      items: ["Separate the reading from the guess", "Check the search snippet"],
      prompts: [
        "Design two fields for a notebook line transcribed as “blue sh?ll”. The editor thinks the missing letter is e. Keep the original transcription intact.",
        "Allow a search for “shell” to find the editor’s suggestion. Write a snippet showing visitors both versions and indicating which one is uncertain.",
      ],
      result: "Store “blue sh?ll” as the transcription and “blue shell” as the proposed reading. A matching snippet can say “blue sh?ll (possibly blue shell)” without overwriting the original.",
    },
    faq: ["Where should we look if Claude Code sees the bloom task but Cline doesn’t?", "Check Configure for an Authenticate option on Cline’s remote server. If sign-in fails, copy the example dates into Cline and enter the expected axis labels yourself. The Claude Code connection can stay in place."],
  },
  "copilot-studio-and-grok-bot": {
    intro: "Put a sample museum question for Copilot Studio on a shared list. A friend can use Grok Bot to challenge the answer with a visitor’s follow-up.",
    mine: {
      title: "The planetarium queue",
      format: "tasks",
      items: ["Draft the walk-up answer", "Handle a full session"],
      prompts: [
        "Draft a two-sentence reply to “Can I walk in?” The planetarium takes same-day requests at the desk and admits visitors only if seats remain.",
        "Adapt that reply for a visitor asking about a full 2 pm show. The desk has a waiting list and the 4 pm show still has seats. Avoid promising admission.",
      ],
      result: "Walk-ups can ask at the desk for any open seats. For a full show, try “The 2 pm show is full. Ask at the desk to join the waiting list or request a seat at 4 pm.”",
    },
    friends: {
      title: "Volunteer creek walk notice",
      format: "research",
      items: ["Which meeting point is current?", "What still needs confirmation?"],
      prompts: [
        "Resolve a conflict between a Monday flyer naming Oak Bridge at 9 am and a Wednesday correction moving the creek walk to Pine Gate at the same time.",
        "Answer “Can I return to Pine Gate after the walk?” using only the correction and the flyer. Identify the missing detail for the organizer.",
      ],
      result: "Meet at Pine Gate at 9 am. Neither notice names the finish point, so the organizer needs to confirm whether the route loops back.",
    },
    faq: ["Can a volunteer use Grok Bot to review replies from our Copilot Studio agent?", "Yes, share the sample reply as text. Check who can run the Copilot Studio tool before connecting a private list. If Grok Bot can’t post, the volunteer can add the follow-up in a browser."],
  },
  "chatgpt-and-perplexity": {
    intro: "Save a source excerpt from Perplexity on a research list. Ask ChatGPT to check what a museum’s attendance figures count before you quote them.",
    mine: {
      title: "Visitors or visits",
      format: "research",
      items: ["What did the gate report count?", "Can the newsletter claim a thousand people?"],
      prompts: [
        "Interpret the report “1,040 admissions in May, including 90 return entries on the same ticket.” Identify the unit and find the count excluding reentries.",
        "Check “More than a thousand people visited in May” against the report. Write a defensible headline using the published total and its unit.",
      ],
      result: "The gate recorded 950 entries after removing returns. We don’t have a count of distinct visitors. A supported headline is “Museum logs 1,040 admissions in May.”",
    },
    friends: {
      title: "Clouds during the meteor watch",
      format: "research",
      items: ["Do the observers disagree about the sky?", "How much clear time did they share?"],
      prompts: [
        "Find any contradiction in two notes from the same hill. One says “Clear from 9 to 10 pm.” The other says “Clear from 9:40 to 10 pm, cloudy after 10.”",
        "Use only times both observers describe as clear. Give the length of the overlap and a caption for a comparison of their meteor counts.",
      ],
      result: "The later note adds cloud cover after the first watch ended. Both report 20 clear minutes together. Caption the comparison “Meteors seen from 9:40 to 10 pm.”",
    },
    faq: ["Which part of a Perplexity source should I give ChatGPT to check the visitor count?", "Save the admissions figure, date range and footnote about reentries together with the source. If Perplexity can’t write to ShareList, paste them yourself. Ask ChatGPT to check the headline against that excerpt."],
  },
  "grok-and-muse": {
    intro: "Pass a field note from Grok to Muse using a shared list. Copy back a caption by hand once you’ve checked which parts describe what was actually seen.",
    mine: {
      title: "Tracks along the bank",
      format: "tasks",
      items: ["Separate tracks from animals", "Write the photo caption"],
      prompts: [
        "Review the claim “Three foxes crossed here” against a photo showing three lines of paw prints. No animal appears in the frame. List what remains uncertain.",
        "Replace the claim with a caption under 15 words describing the visible marks on a muddy bank. Avoid identifying a species or counting animals.",
      ],
      result: "The photograph leaves both species and animal count open. A caption that fits the evidence is “Three lines of paw prints cross the muddy bank.”",
    },
    friends: {
      title: "A shorter season on paper",
      format: "research",
      items: ["Are the two butterfly totals comparable?", "What can we say about the same months?"],
      prompts: [
        "Assess a decline from 85 butterfly records last year to 52 this year. Last year covered April through June and this year covers April and May.",
        "Compare matching months if 40 of last year’s records came in June. State the change in records and avoid drawing a conclusion about population size.",
      ],
      result: "The original totals cover different periods. For April and May, records rose from 45 to 52, seven more reports. The counts alone can’t establish a population trend.",
    },
    faq: ["Can my friend open a Grok note directly in Muse?", "Give your friend the public observation on the list. They can copy it into Muse and enter the revised caption by hand. We haven’t verified a private ShareList connection for Muse."],
  },
  "claude-code-and-kiro": {
    intro: "Share a weather alert rule from Claude Code on a list. Try a late report in Kiro to see whether the chart and the alert still agree.",
    mine: {
      title: "The missing noon reading",
      format: "tasks",
      items: ["Define the overdue alert", "Reconcile the late reading"],
      prompts: [
        "Write the expected status for a noon report at 12:04 and 12:05. Mark the report overdue as soon as it is five minutes late.",
        "Specify what happens when the noon reading arrives at 12:08. Clear resolved alerts, preserve the delay in the log and plot by measurement time.",
      ],
      result: "The report is pending at 12:04 and overdue at 12:05. At 12:08 the alert clears, the log records an eight-minute delay and the chart fills the noon slot.",
    },
    friends: {
      title: "Night sky photo tags",
      format: "tasks",
      items: ["Parse the camera tags", "Check an exact tag search"],
      prompts: [
        "Split “moon, moonrise, thin cloud, Moon” into tags. Trim spaces, ignore case when merging duplicates and preserve spaces inside each tag.",
        "Predict which frames match the exact tag “moon”. Frame A has the parsed tags, frame B has only moonrise and frame C has only thin cloud.",
      ],
      result: "Frame A keeps moon, moonrise and thin cloud. Only A matches the search. A substring check would wrongly include B.",
    },
    faq: ["Can a friend check the overdue alert from Kiro without my Claude Code project?", "Yes. Put the three timestamps and expected states on the task so your friend can reason through them. If Kiro’s browser sign-in fails, they can still record a discrepancy on the list by hand."],
  },
} satisfies PairBatch;
