import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "devin-and-grok": {
    intro: "Save a bug report from Devin Desktop on a shared list. Ask Grok what a second tester would still need to know to reproduce it.",
    mine: {
      title: "Back loses my sort",
      format: "tasks",
      items: ["Narrow down the steps", "Find the missing comparison"],
      prompts: [
        "Turn this note into steps and a symptom. I picked Newest in the gallery, opened a photo, pressed Back and saw Popular again.",
        "Plan one comparison to tell whether the sort resets on any trip back or only after opening a photo. A Help page is also available.",
      ],
      result: "Back from a photo changes Newest to Popular. Try the same trip through Help. If Newest survives that trip, focus the report on the photo page.",
    },
    friends: {
      title: "Who gets the last seat?",
      format: "research",
      items: ["What does the RSVP screen promise?", "Which label would prevent a wasted trip?"],
      prompts: [
        "Read the heading “You’re in!” with the small print “Waitlist spot 1 of 3”. Explain the conflict for a guest about to leave home.",
        "Replace the heading with six words or fewer. Add one sentence explaining that guests should wait for a seat confirmation.",
      ],
      result: "The heading implies a reserved seat. Use “You’re first on the waitlist” followed by “Please wait for a seat confirmation before traveling.”",
    },
    faq: ["What if Grok lists the connector but my bug report is missing?", "Check whether Grok offers sign-in under New Connector and Custom. ShareList hasn’t verified sign-in or posting there. You can copy the fictional steps into Grok and add the comparison by hand."],
  },
  "cline-and-goose": {
    intro: "Use a shared list to give Cline and Goose the same sample filenames. Plan a batch rename in one app and look for collisions in the other.",
    mine: {
      title: "Swap two cover photos",
      format: "tasks",
      items: ["Trace the filename clash", "Plan a safe swap"],
      prompts: [
        "Trace a proposed swap of front.jpg and back.jpg if the first move renames front.jpg to back.jpg. The tool refuses to overwrite a file.",
        "Sketch the swap again with one unused name, spare.jpg. Show the three moves in order and say where the original front photo ends up.",
      ],
      result: "The first move would hit an occupied name. Move front.jpg to spare.jpg, back.jpg to front.jpg and spare.jpg to back.jpg.",
    },
    friends: {
      title: "Pinned clipboard snippets",
      format: "tasks",
      items: ["Predict which clip drops out", "Check the unpin rule"],
      prompts: [
        "A clipboard holds three clips, oldest first. A is pinned, B and C are loose. Add D on paper, dropping the oldest loose clip, and give the new order.",
        "From that order, unpin A without changing its age and predict which clips remain after copying E. Give a sign that unpinning reset the age.",
      ],
      result: "D displaces B, leaving A, C, D. Copying E should leave C, D, E. Losing C instead would suggest that unpinning made A look new.",
    },
    faq: ["Does the Goose extension link also configure Cline?", "The link opens a proposed extension in Goose Desktop. In Cline, use Remote Servers and look for Authenticate in Configure. Check each connection separately before sharing any real filenames."],
  },
  "devin-and-goose": {
    intro: "Put a desktop app’s expected behavior on a shared list. Use Devin Desktop to trace one window and Goose to check what happens in a second.",
    mine: {
      title: "Two maps, two zoom levels",
      format: "research",
      items: ["What should each map remember?", "How can I spot a reset across windows?"],
      prompts: [
        "Each map keeps its own zoom. Start Cove at 150% and Ridge at 80%, then change Cove to 200%. Give the expected readings after switching twice.",
        "With Ridge active, predict both readings after Reset Zoom sets the active map to 100%. Describe how to spot a reset that affects every window.",
      ],
      result: "Cove should hold at 200% while Ridge stays at 80%. Reset Zoom in Ridge should bring only Ridge to 100%. If Cove also drops to 100%, the reset affected both windows.",
    },
    friends: {
      title: "Rehearsal cue sheet export",
      format: "tasks",
      items: ["Mark the cue boundaries", "Check the printed running order"],
      prompts: [
        "Split a six-minute rehearsal into cues. Lights start at 0:00, sound takes over at 1:30 and bows begin at 5:15. Give each cue’s duration.",
        "Compare those durations with the printed sheet showing Lights 1:30, Sound 5:15 and Bows 0:45. Identify the mistaken value and its likely source.",
      ],
      result: "Allow 1:30 for lights, 3:45 for sound and 0:45 for bows. The sheet uses the start time of the bows as the length of the sound cue, adding 1:30 to the total.",
    },
    faq: ["Does my friend need to see both map windows to check the reset in Goose?", "Record the active map and both zoom readings from your Devin Desktop review on the research question. Your friend can trace the expected result in Goose without seeing your desktop."],
  },
  "cline-and-perplexity": {
    intro: "Save a preview comparison from Perplexity on a shared list. Give Cline the page’s width and file size limits to check which images qualify.",
    mine: {
      title: "Poster preview on a slow link",
      format: "research",
      items: ["Which preview fits both limits?", "What happens right at the size limit?"],
      prompts: [
        "Compare previews for a page requiring a width of at least 900 pixels and a size of at most 200 KB. Ink is 180 KB at 960 pixels and Wash is 140 KB at 800.",
        "Use the same page rules to classify three new versions of the chosen preview. Each is 960 pixels wide and the sizes are 199, 200 and 201 KB.",
      ],
      result: "Ink meets both limits. Wash is too narrow. At 960 pixels, the page should accept the 199 and 200 KB versions and flag only the 201 KB one.",
    },
    friends: {
      title: "Trail map in grayscale",
      format: "tasks",
      items: ["Compare the two legends", "Describe the fork without color"],
      prompts: [
        "Choose a map legend for a black and white printout. One uses red and green solid lines of equal darkness. The other uses dots for Lake and dashes for Hill.",
        "Write a one-sentence direction to Lake using the chosen legend. At the fork the dashed trail veers left and the dotted trail crosses a bridge.",
      ],
      result: "Dots and dashes remain distinct when the colors disappear. The direction reads “Follow the dotted trail across the bridge to Lake.”",
    },
    faq: ["Which settings should I compare if Cline connects but Perplexity stalls?", "In Perplexity on the web, check for Remote and open Advanced to review OAuth and Streamable HTTP. Cline puts Authenticate under Configure. Neither connection has been tested with ShareList."],
  },
  "mistral-and-wabi": {
    intro: "Draft a mobile notice in Mistral Vibe and save it on a shared list. Open the list in Wabi to review the line a reader sees first.",
    mine: {
      title: "The entrance moved",
      format: "tasks",
      items: ["Write the venue banner", "Fit the first line"],
      prompts: [
        "Draft a short event banner. The front steps are closed today, guests should use the garden gate and doors still open at noon.",
        "Make the first line of the banner a direction of at most 20 characters including spaces. Keep the closure and opening time on line two.",
      ],
      result: "“Use the garden gate” fits in 19 characters. The second line reads “Front steps closed today. Doors open at noon.”",
    },
    friends: {
      title: "Photo booth pickup slips",
      format: "research",
      items: ["Which code is easier to read aloud?", "How can two booths avoid duplicate calls?"],
      prompts: [
        "Compare “B8B” and “Moon 8” for a pickup slip. The booth calls codes aloud and visitors need to repeat the code back in a noisy hall.",
        "Both booths start at 8 and use the same set of words. Adapt the preferred call for the blue and gold booths so each visitor knows where to go.",
      ],
      result: "“Moon 8” gives visitors a word and a number to repeat. “Blue booth, Moon 8” and “Gold booth, Moon 8” distinguish matching slips.",
    },
    faq: ["Do I need the Vibe Work admin to configure Wabi too?", "An admin can add a custom connector in Vibe Work on the web. Set up Wabi separately under Profile and Connectors. If Vibe access is unavailable, enter the banner yourself and review it in Wabi."],
  },
  "kiro-and-kiro": {
    intro: "Keep a keyboard test on a shared list for your next Kiro session, or let a friend in the same IDE check the return trip through the controls.",
    mine: {
      title: "Find bar focus",
      format: "tasks",
      items: ["Set the forward tab order", "Trace the trip back"],
      prompts: [
        "A find bar opens with focus in Search. Put Previous, Next and Close after it in that order. Name the control reached after two Tab presses.",
        "From that control, trace two presses of Shift plus Tab. Escape should close the bar and return focus to the editor. Give the full sequence.",
      ],
      result: "Two Tabs reach Next by way of Previous. Going backward should visit Previous and Search, then Escape should put focus back in the editor.",
    },
    friends: {
      title: "Team names in the bracket",
      format: "research",
      items: ["Which team names collide on screen?", "How can we fit each mascot?"],
      prompts: [
        "A bracket shows only the first nine characters of each name. Compare Northside Foxes, Northside Owls and East Bees. Show what the spectators see.",
        "Give each team a unique label of at most nine characters that keeps the full mascot and at least one letter of the neighborhood.",
      ],
      result: "The first two teams both appear as “Northside”, while “East Bees” fits. Use “N Foxes”, “N Owls” and “East Bees” to keep the mascots visible.",
    },
    faq: ["Should my friend copy my Kiro user configuration for the second review?", "For a second session of your own, check that Kiro can still read the test title. A friend should use their own IDE configuration and sign in as the person who joined the list."],
  },
  "devin-and-github-copilot": {
    intro: "Put a podcast chapter boundary on a shared list. Use Devin Desktop and GitHub Copilot in VS Code to check exactly when the highlight should change.",
    mine: {
      title: "Podcast chapter jumps",
      format: "tasks",
      items: ["Locate the chapter boundary", "Catch the late highlight"],
      prompts: [
        "A player highlights a chapter from its start until the next starts. Intro begins at 0 seconds and Demo at 45. Name the chapter at 44, 45 and 46 seconds.",
        "Compare the expected highlights with a proposed rule that switches to Demo only when time is greater than 45. Give the smallest correction.",
      ],
      result: "The highlights should be Intro, Demo, Demo. A strict comparison misses the jump at 45 seconds. Include equality in the switch to Demo.",
    },
    friends: {
      title: "Playlist drag preview",
      format: "tasks",
      items: ["Predict the drop order", "Explain the misplaced song"],
      prompts: [
        "Start with Fog, Run, Kite, Bell. Sketch the order after dragging Run down to the gap just before Bell. Keep the other songs in order.",
        "The preview puts Run last. Count the rows above Bell before and after removing Run, then explain how reusing the old count could cause that preview.",
      ],
      result: "The target order is Fog, Kite, Run, Bell. Removing Run leaves two rows before Bell. Inserting after the original three rows would put Run last.",
    },
    faq: ["Should our test project include both editors’ ShareList settings?", "Keep the setup personal. Choose a personal configuration for GitHub Copilot in VS Code and use This computer under MCPs in Devin Local. The playlist order is enough for the shared task."],
  },
  "jetbrains-and-opencode": {
    intro: "Add a reviewed JetBrains AI Assistant example to a shared list by hand. Use OpenCode to check how a small command should handle that input.",
    mine: {
      title: "A title with spaces",
      format: "tasks",
      items: ["Separate the command inputs", "Draft a helpful usage error"],
      prompts: [
        "A poster command takes a title followed by a size. Quotes group words together. Show how to request a large poster titled Blue Moon.",
        "A user types Blue Moon large and the tool receives three separate inputs. Write an error that states the expected count and gives a corrected example.",
      ],
      result: "The title needs quotes to keep both words together. A helpful error is “Expected two inputs. Try ‘Blue Moon’ large.”",
    },
    friends: {
      title: "Sticker tag cleanup",
      format: "research",
      items: ["Which tags would merge?", "Which spelling should the picker show?"],
      prompts: [
        "Group the tags “ Ocean ”, “ocean”, “Blue sky” and “blue-sky” by ignoring capitalization and trimming outer spaces only. Count the groups.",
        "Now treat a hyphen inside a tag as a space too. Keep the first spelling in each group after cleanup and show the final picker labels.",
      ],
      result: "The first pass leaves three groups because only one sky tag has a hyphen. Treating the hyphen as a space leaves “Ocean” and “Blue sky”.",
    },
    faq: ["Can I use a successful OpenCode sign-in as proof that JetBrains can read the tags?", "No. The OpenCode status command checks its own connection. ShareList hasn’t verified private sign-in for JetBrains AI Assistant, so use sample tags there and enter the reviewed labels manually."],
  },
  "devin-and-mistral": {
    intro: "Trace an autosave problem in Devin Desktop. Save the order of events on a shared list so someone using Mistral Vibe can check the status text.",
    mine: {
      title: "Saved a moment too soon",
      format: "research",
      items: ["When is the draft still at risk?", "What should the badge say next?"],
      prompts: [
        "A writer saves draft A, types draft B and receives confirmation for A before B starts uploading. Explain which draft is on screen and which is confirmed.",
        "Choose between “Saved”, “Saving” and “Unsaved changes” for that moment, when B starts uploading and when B receives its own confirmation.",
      ],
      result: "Only A is confirmed while B is on screen. The badge should move from “Unsaved changes” to “Saving” and finally to “Saved” when B is confirmed.",
    },
    friends: {
      title: "Messages after a group export",
      format: "tasks",
      items: ["Fix the singular message", "Cover a partial export"],
      prompts: [
        "An export dialog always says “1 drawings exported”. Rewrite it for one and four successful drawings. Use the same sentence structure for both.",
        "Adapt the one-drawing message for a batch of four where three drawings failed. Offer a button that retries only the failures.",
      ],
      result: "Use “1 drawing exported” or “4 drawings exported”. For a partial batch, show “1 drawing exported. 3 failed.” with a “Retry 3 failed drawings” button.",
    },
    faq: ["I used Le Chat. Where can I connect the list for the autosave review?", "Le Chat is now Mistral Vibe. In Vibe Work on the web, an admin can open Connectors and add a Custom MCP Connector. While you check sign-in, enter the timeline from Devin Desktop by hand."],
  },
  "hermes-and-wabi": {
    intro: "Use Hermes Agent to sort a few release notes into a checklist. Open the same list in Wabi to keep the most useful phone checks handy.",
    mine: {
      title: "Pocket reader update",
      format: "tasks",
      items: ["Pick the checks for my commute", "Write a quick offline trial"],
      prompts: [
        "Choose two changes to check on a train with no signal. The update adds saved articles, a live popularity chart and a bookmark for the last paragraph read.",
        "Combine those two checks into a short trial. Assume the story was saved before the trip and the reader closes it at paragraph seven.",
      ],
      result: "Skip the live chart. With no signal, the saved story should open, and closing it at paragraph seven should bring the reader back there on reopening.",
    },
    friends: {
      title: "Zine submissions on a phone",
      format: "research",
      items: ["Which file needs a clearer name?", "What if two artists use the same title?"],
      prompts: [
        "The review screen shows only filenames. Compare “final.pdf” and “River-poem.pdf” against a rule requiring a title and form. The first is a comic called Moss.",
        "A second comic called Moss arrives. Adapt the naming rule using the assigned artist numbers 12 and 34 so both entries remain distinct and easy to find by title.",
      ],
      result: "Rename final.pdf to Moss-comic.pdf. With both comics present, use Moss-comic-12.pdf and Moss-comic-34.pdf so they sort together.",
    },
    faq: ["Should I paste the Hermes Agent authorization link into Wabi?", "Open the Hermes Agent link in your own browser and check the selected list. Wabi takes the server URL in Custom MCP. Leave the optional key blank to continue to sign-in."],
  },
  "claude-and-zed": {
    intro: "Collect a documentation edit from Claude on a shared list, then use Zed Agent to check whether the examples still match the new wording.",
    mine: {
      title: "Renamed menu in the guide",
      format: "tasks",
      items: ["Revise the setup paragraph", "Audit the troubleshooting line"],
      prompts: [
        "The top menu changed from Library to Collection. Revise “Open Library and select Import to add a book.” Keep the command name intact.",
        "Apply that change to “If Library is empty, open Library and choose Import.” The first Library names the bookshelf itself, which kept its name.",
      ],
      result: "The setup now says “Open Collection and select Import to add a book.” The help line reads “If Library is empty, open Collection and choose Import.”",
    },
    friends: {
      title: "Plain text concert program",
      format: "research",
      items: ["Who plays the encore?", "Which line needs the performer’s name?"],
      prompts: [
        "Group the pieces by performer in this program. The heading Trio Elm precedes Drift and Encore. The next heading Duo Fern precedes Rise.",
        "The text preview shows only the line “Encore” because a friend shared that selection alone. Rewrite the line to stand on its own in under 30 characters.",
      ],
      result: "Trio Elm plays Drift and the encore. Duo Fern plays Rise. The standalone line “Encore by Trio Elm” preserves the credit in a short selection.",
    },
    faq: ["Why does Zed show an Authorization box when Claude offered OAuth?", "For Zed Agent, leave Authorization empty when adding the remote server so Zed can request OAuth. Claude has its own connector sign-in. Check for the guide title in Zed before relying on the new connection."],
  },
  "kiro-and-perplexity": {
    intro: "Compare export options in Perplexity and keep the tradeoffs on a shared list. Use Kiro to define a check for anything the export might lose.",
    mine: {
      title: "Moving a recipe collection",
      format: "research",
      items: ["Which export preserves my notes?", "What could still go missing?"],
      prompts: [
        "Compare recipe exports for a cook who values notes over photos. Pocket saves names, photos and ratings. Binder saves names, ratings and notes.",
        "For the preferred export, design a check using a five-star tart with a photo and the note “Use pears”. Separate an expected omission from a defect.",
      ],
      result: "Binder keeps the substitutions. A missing tart photo is expected, but a missing “Use pears” note or a changed five-star rating would be a defect.",
    },
    friends: {
      title: "Caption timing for a short film",
      format: "tasks",
      items: ["Compare the two caption cuts", "Check the transition frame"],
      prompts: [
        "Pick a caption cut with no overlap or gap. Cut A shows Rain from seconds 1 to 4 and Wind from 3 to 6. Cut B ends Rain at 3 and keeps Wind unchanged.",
        "For the chosen cut, include a caption’s start and exclude its end. Give the words visible at 2.9, 3.0 and 3.1 seconds to check for double captions.",
      ],
      result: "Cut A overlaps by one second, so use Cut B. Rain should appear at 2.9 seconds and only Wind should appear at both 3.0 and 3.1 seconds.",
    },
    faq: ["Will opening the Kiro setup link bring in my Perplexity comparison?", "The link opens Kiro’s server setup. Save the comparison and the fields you care about on the list first. If the Perplexity plugin can’t write, copy the two export options over yourself."],
  },
  "jetbrains-and-mistral": {
    intro: "Put a sample form error from JetBrains AI Assistant on a shared list by hand. Use Mistral Vibe to give the person filling it out a clear fix.",
    mine: {
      title: "Unhelpful screen name error",
      format: "tasks",
      items: ["Find the failing rule", "Give the writer a correction"],
      prompts: [
        "A screen name must have 4 to 12 letters or digits with no spaces. Check “Fog Cat” against length and character rules and identify what fails.",
        "Replace “Invalid input” with one short message that names the problem and suggests a version keeping all six letters in the same order.",
      ],
      result: "The length is fine, but the space breaks the character rule. A useful message is “Remove spaces from your screen name. Try FogCat.”",
    },
    friends: {
      title: "Puzzle hints without spoilers",
      format: "research",
      items: ["Which hint gives away the answer?", "How should the buttons change?"],
      prompts: [
        "A puzzle has two reveals. Compare “Look at the first letter of each line” and “The letters spell FROST”. Order them from gentle nudge to full answer.",
        "Both reveal buttons currently say “Show more”. Write distinct labels of at most three words each so a player can stop after the hint.",
      ],
      result: "The first-letter clue comes first. FROST gives away the answer. Label the two actions “Show hint” and “Reveal answer” to make the stopping point clear.",
    },
    faq: ["Can we review sample form errors without access to either connector?", "Yes. Give JetBrains AI Assistant the fictional rule and example, then enter the finding yourself. A friend can review the wording in Mistral Vibe and add their edit in a browser."],
  },
  "chatgpt-and-devin": {
    intro: "Describe an Undo action in ChatGPT and put its expected result on a shared list. Take the tricky case into Devin Desktop for a second pass.",
    mine: {
      title: "Undo in a reading queue",
      format: "tasks",
      items: ["Define where a book returns", "Account for a new arrival"],
      prompts: [
        "The queue starts Oak, Pond, Iris. Archive Pond on paper and describe how Undo should restore its position relative to the other books.",
        "Before Undo, someone adds Fern to the front. Give the final order if Undo respects the original neighbors and explain why restoring by row number could fail.",
      ],
      result: "Undo should restore Pond between Oak and Iris. The new order is Fern, Oak, Pond, Iris. Returning Pond to row two would put it ahead of Oak.",
    },
    friends: {
      title: "Quiet kitchen timers",
      format: "research",
      items: ["Which timer is still running?", "What should the quiet mode banner say?"],
      prompts: [
        "A cook starts an eight-minute pasta timer and a three-minute tea timer together. At minute four the tea alert is still visible. Give each timer’s state.",
        "Write a silent banner for that moment in ten words or fewer. Name the finished timer and include the remaining time for the other.",
      ],
      result: "The tea timer ended a minute ago. A silent banner could read “Tea is ready. Pasta has 4 minutes left.”",
    },
    faq: ["Can I still share the Undo example from ChatGPT if Devin Desktop can’t sign in?", "Yes. Save the expected order on the task through your ChatGPT plugin or in a browser. In Devin Local, refresh the MCP configuration under This computer and check for a sign-in prompt."],
  },
  "hark-and-jetbrains": {
    intro: "Ask Hark about a confusing button and add the answer to a shared list yourself. Review the same example in JetBrains AI Assistant.",
    mine: {
      title: "Stop the sound check",
      format: "research",
      items: ["What does the button do now?", "Which label should appear after a tap?"],
      prompts: [
        "A sound check has one button labeled “Playing” while a sample loops. Tapping it ends the loop. Explain what the label tells a listener and what it leaves out.",
        "Give the control a two-word action label in each state, first while the sample loops and then after a tap stops it. The sample can be replayed.",
      ],
      result: "“Playing” describes the state but leaves the action unclear. Show “Stop sample” during the loop and “Play sample” once it stops.",
    },
    friends: {
      title: "A drawing pad for lefties",
      format: "tasks",
      items: ["Describe the blocked tools", "Sketch a reversible layout"],
      prompts: [
        "A left-handed artist rests a palm on the left edge of a tablet while drawing. The brush and eraser sit on that edge. Write a one-sentence usability report.",
        "Propose one layout preference that helps this artist while preserving the original arrangement for others. Specify what happens to the drawing when switched.",
      ],
      result: "The artist’s palm covers the tools. Offer a toolbar side setting with left and right choices and keep the drawing in place when the toolbar moves.",
    },
    faq: ["What should I copy from Hark for a friend reviewing the button in JetBrains AI Assistant?", "Copy the fictional label, the effect of tapping and the suggested replacement. Enter both reviews manually in ShareList. Private list access is unverified for both apps."],
  },
  "opencode-and-perplexity": {
    intro: "Keep competing help excerpts on a shared list. Ask Perplexity to flag a conflict, then use OpenCode to spell out a check that could settle it.",
    mine: {
      title: "Which theme wins?",
      format: "research",
      items: ["Where do the theme guides disagree?", "Which settings would expose the difference?"],
      prompts: [
        "Compare two help notes for a toy editor. The quick guide says project colors override personal colors. The handbook says personal colors always win.",
        "Use a dark personal theme and a light project theme. Predict the result under each guide and explain why matching themes would tell us little.",
      ],
      result: "The guides disagree on priority. The quick guide predicts light and the handbook predicts dark. Two dark settings would hide the difference.",
    },
    friends: {
      title: "Search in a craft catalog",
      format: "tasks",
      items: ["Compare matching rules", "Choose a search default"],
      prompts: [
        "For the query “pen” compare whole-word and substring search across “pen case”, “pencil tin” and “open box”. List the matches for each rule.",
        "The catalog owner wants pencil results but finds open boxes distracting. Suggest a third rule and give the matches it would keep from the same three titles.",
      ],
      result: "Whole words find only the pen case, while substrings find all three. Matching the start of any word keeps the pen case and pencil tin and drops the open box.",
    },
    faq: ["How can I tell if OpenCode is ready for the comparison I made in Perplexity?", "Run opencode mcp list and check the ShareList entry. If needed, run opencode mcp auth sharelist. Confirm the two guide excerpts are on the research list before starting the comparison."],
  },
  "jetbrains-and-muse": {
    intro: "Use Muse and JetBrains AI Assistant to review a public gallery description. Add each suggestion to the shared list by hand for an editor to compare.",
    mine: {
      title: "Gallery cover description",
      format: "tasks",
      items: ["Describe the cover image", "Remove the repeated caption"],
      prompts: [
        "Draft a description under 90 characters for a gallery cover showing a yellow kite caught in a bare tree above a row of rooftops. Avoid guessing the season.",
        "The adjacent caption already says “A yellow kite above the rooftops”. Reduce the description to the important visual detail that the caption misses.",
      ],
      result: "The full description is “A yellow kite hangs in a bare tree above the rooftops.” Beside the caption, use “The kite is caught in the branches of a bare tree.”",
    },
    friends: {
      title: "Calendar tiles that sound alike",
      format: "research",
      items: ["Which sessions share a title?", "How can a listener pick the right one?"],
      prompts: [
        "A workshop calendar has Clay at 10 am, Drawing at noon and Clay at 3 pm, all on Saturday. Identify the ambiguity if a listener hears only the titles.",
        "Give each tile a spoken label with the title first and the day and time after it. Keep each label short enough to say in one breath.",
      ],
      result: "The two Clay sessions sound identical by title. Use “Clay, Saturday 10 am”, “Drawing, Saturday noon” and “Clay, Saturday 3 pm”.",
    },
    faq: ["Can my friend use Muse to read the gallery notes straight from JetBrains AI Assistant?", "We couldn’t verify a ShareList server field in Muse or confirm that JetBrains AI Assistant can sign in to a private list. Copy the public caption into Muse, then type the revised description on the task yourself."],
  },
  "copilot-studio-and-grok": {
    intro: "Write a sample request for a Copilot Studio agent on a shared list. Ask Grok to find a second reading that calls for a follow-up question.",
    mine: {
      title: "A bot for the print room",
      format: "tasks",
      items: ["Spot the two possible requests", "Write the bot’s first reply"],
      prompts: [
        "A print room bot can explain how to make copies or display the current copy count. Inspect the request “Show me copies” and describe both plausible intents.",
        "Write one neutral question under 80 characters to separate those intents. Avoid implying the bot has already started a print job.",
      ],
      result: "The visitor might want instructions or a count. The bot can ask “Do you want copying instructions or the current copy count?”",
    },
    friends: {
      title: "Museum desk practice questions",
      format: "research",
      items: ["Which hours can the guide confirm?", "What should it say about the café?"],
      prompts: [
        "A museum guide has one source stating “Gallery open Saturday 10 am to 4 pm. Café hours vary.” Identify what it can say about each space at noon on Saturday.",
        "A visitor asks “Can we have lunch there after the gallery?” Draft a brief answer using only that source and explain what still needs checking.",
      ],
      result: "The gallery is open at noon and closes at 4 pm. The guide should say “Please check Saturday’s café hours before planning lunch. They can differ from gallery hours.”",
    },
    faq: ["Could a shared Copilot Studio agent use my Grok sign-in for these questions?", "Treat the accounts separately. Check whose credentials the tool uses in Copilot Studio before granting access. Grok sign-in and posting are untested, so you can enter these practice answers by hand."],
  },
} satisfies PairBatch;
