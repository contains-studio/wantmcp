import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "goose-and-openclaw": {
    intro: "Sketch a clip naming rule in Goose. Put two sample filenames on a shared list so an editor using OpenClaw can spot an overwrite before import.",
    mine: {
      title: "Two cameras, one folder",
      format: "tasks",
      items: ["Keep both opening shots", "Plan a second import"],
      prompts: [
        "Cards A and B both start with 001.mov. Suggest flat filenames that preserve the card label and original number for each clip.",
        "Apply the rule to card A again. If its destination already exists, describe how to flag the conflict without changing either file.",
      ],
      result: "A-001.mov and B-001.mov can sit side by side. A second import from A would pause on A-001.mov for review and leave the original intact.",
    },
    friends: {
      title: "Thunder on cue",
      format: "research",
      items: ["When should the thunder start?", "Can we hear the next line?"],
      prompts: [
        "The flash is at second 34. The director wants a two-second pause before the thunder. Give the sound operator a start cue.",
        "Check the cue against a whisper at second 40. Choose between a six-second roll and a three-second crack, leaving a full second of quiet.",
      ],
      result: "Start the three-second crack at 36. It ends at 39, leaving a second before the whisper. The longer roll would cover the start of the line.",
    },
    faq: ["Can we review the clip names on a shared OpenClaw installation?", "Set up separate OpenClaw accounts before connecting. If you can’t tell whose sign-in is active, enter the sample names from Goose in ShareList by hand and review them in your browsers."],
  },
  "grok-and-grok": {
    intro: "Use one Grok chat to date a family recording and a second to question the evidence. A shared list keeps the clues beside the proposed date.",
    mine: {
      title: "The mystery recital tape",
      format: "research",
      items: ["Which recital is on side B?", "How precise can the label be?"],
      prompts: [
        "The sleeve says “spring 1998 or 1999” and the announcer says “our tenth recital.” Pick the likely year given one recital every spring since 1989.",
        "Review the proposed year. A photo dated May 9 shows a rehearsal for that recital. Decide whether the recording should carry that exact date.",
      ],
      result: "Label side B “Tenth recital, spring 1998.” Counting 1989 as the first gives 1998. May 9 belongs to the rehearsal, so the performance day stays open.",
    },
    friends: {
      title: "A spoiler check for the program",
      format: "tasks",
      items: ["Pitch the lost suitcase", "Check the headline for spoilers"],
      prompts: [
        "Write a one-sentence teaser under 18 words about a pianist who loses a suitcase on the last ferry. Leave its contents a mystery.",
        "Pair the teaser with “The Missing Violin” or “Last Crossing.” Our final shot reveals the violin inside the case. Pick the safer title and explain.",
      ],
      result: "“Last Crossing” keeps the surprise. The program can read “A pianist’s suitcase goes missing on the last ferry of the night.”",
    },
    faq: ["How can we tell two Grok reviewers apart?", "For two chats of your own, label the notes “draft” and “review.” With a friend, each of you can sign your browser updates or check who connected each Grok under the list’s people and agents."],
  },
  "goose-and-wabi": {
    intro: "Use Goose to narrow a photo shoot to a few frames. Save the frame numbers on a shared list so a friend using Wabi can check the final crop.",
    mine: {
      title: "Cover photo for the zine",
      format: "tasks",
      items: ["Choose a cover candidate", "Mark the square crop"],
      prompts: [
        "Pick a sharp frame with space for a title at the top. Frame 8 has a blurred face, 9 has empty sky, and 10 has a hat touching the top. Both 9 and 10 are sharp.",
        "Sketch a square crop for the chosen 3000 by 2000 photo. Keep the full height of the sky above the centered face and trim equally from both sides.",
      ],
      result: "Use frame 9. Keep the full 2000-pixel height and trim 500 pixels off each side. The sky stays available for the cover title.",
    },
    friends: {
      title: "Pack the interview kit",
      format: "shopping",
      items: ["Padded recorder pouch", "Spare battery case"],
      prompts: [
        "Allow at least 1 cm of extra interior length for a 14 cm recorder. Compare a 14.5 cm pouch at $8 with a 16 cm pouch at $12.",
        "Stay within $20 including the pouch. Choose a case for six loose batteries from a four-slot case at $5 and an eight-slot case at $7.",
      ],
      result: "Buy the 16 cm pouch and the eight-slot case for $19. The recorder gets 2 cm of spare length, and the case has two empty slots.",
    },
    faq: ["After I add Goose, how does my friend open the interview checklist in Wabi?", "Invite them to the list. In Wabi they can go to Profile, Connectors, Custom MCP and Connect. Enter the server URL and leave the optional key blank to sign in. The Goose extension link only opens Goose."],
  },
  "claude-code-and-perplexity": {
    intro: "Put a festival rule and its source on a list after checking them in Perplexity. Use Claude Code to turn the cutoff into a test for your export.",
    mine: {
      title: "Short film submission limit",
      format: "research",
      items: ["Do the credits count?", "Which exports should pass?"],
      prompts: [
        "Compare the flyer’s “five-minute shorts” with the entry form’s “up to 300 seconds including credits.” Quote the more precise rule for an export check.",
        "Use that rule to classify a 289-second film with either 10, 11 or 12 seconds of credits. Give the condition a duration checker should use.",
      ],
      result: "The form includes credits. Accept totals up to and including 300 seconds. The 299- and 300-second cuts qualify, while the 301-second cut needs a trim.",
    },
    friends: {
      title: "Reel numbers in the archive",
      format: "tasks",
      items: ["Reconcile two catalog entries", "Design a lookup for the old code"],
      prompts: [
        "A shelf card calls the lake film R7. The transfer log says “R7 moved to L02, original reel intact.” Identify the current code and the evidence for it.",
        "Design a lookup using that finding. Describe what searches for R7, L02 and the unrelated R70 should return if the lake film is our only entry.",
      ],
      result: "Keep L02 as the main record and R7 as an alias from the transfer log. Both exact codes lead to the lake film. R70 returns no match.",
    },
    faq: ["Can Claude Code use a rule if Perplexity can’t save it?", "Yes. Copy the exact cutoff and its source into the research item yourself. Check /mcp in Claude Code for ShareList and ask it to work through the cases at and just beyond the limit."],
  },
  "devin-and-devin": {
    intro: "Save a chapter export bug on a list for a second Devin Desktop session. A friend can use the same timestamps to check the fix on their own computer.",
    mine: {
      title: "Chapters past the hour",
      format: "tasks",
      items: ["Reproduce the hour rollover on paper", "Write the boundary cases"],
      prompts: [
        "A chapter formatter prints minutes modulo 60 and seconds but omits hours. Predict its output for 3665 seconds and show what an hours field would fix.",
        "Write expected chapter labels for 3599, 3600 and 3601 seconds using two digits each for hours, minutes and seconds. Include leading zeros.",
      ],
      result: "The old label for 3665 seconds reads 01:05 instead of 01:01:05. The new labels should advance from 00:59:59 to 01:00:00 to 01:00:01.",
    },
    friends: {
      title: "A stale portrait thumbnail",
      format: "research",
      items: ["Why does the old crop return?", "Which thumbnail needs rebuilding?"],
      prompts: [
        "An album caches thumbnails by photo ID. Photo 17 changes from wide to square but keeps its ID. Explain the stale preview and suggest a better cache key.",
        "Check the proposed key with photos 17 and 18, both at crop revision 3. Only 17 advances to revision 4. Identify which preview can still be reused.",
      ],
      result: "Use the photo ID and crop revision together. Rebuild 17 at revision 4 and reuse 18 at revision 3. With the ID alone, the old wide crop still matches.",
    },
    faq: ["Will a second Devin Desktop user see my local preview?", "A local preview stays on the computer serving it. For another session on your machine, keep the preview open. For a friend, share the sample inputs and expected labels so they can check their own copy."],
  },
  "grok-and-hark": {
    intro: "Draft a radio cue in Grok, then give Hark the public wording for a listener check. Copy the clearer line onto a shared list for the presenter.",
    mine: {
      title: "Radio giveaway instructions",
      format: "tasks",
      items: ["Write the call for entries", "Catch an ambiguous closing time"],
      prompts: [
        "Draft a line under 20 words asking listeners to bring a blue ticket to the studio desk by six on Friday to enter a record draw.",
        "Review the line for someone tuning in early on Friday. The desk closes at six in the evening. Say the deadline aloud in unambiguous terms.",
      ],
      result: "“Bring your blue ticket to the studio desk by six Friday evening to enter the record draw.” Morning listeners get the same deadline as everyone else.",
    },
    friends: {
      title: "Silent film title cards",
      format: "research",
      items: ["Which card belongs before the chase?", "Where should the clock appear?"],
      prompts: [
        "A courier leaves a bakery and runs to the station. Pick “Ten minutes to catch the train” or “The train is gone” to build suspense before the run.",
        "The train leaves at noon. Use the chosen card to decide between a clock showing 11:50 and one showing 12:10. Place the clock in the sequence.",
      ],
      result: "Show the bakery exit, the 11:50 clock and “Ten minutes to catch the train” before the run. The audience knows the deadline while the outcome stays open.",
    },
    faq: ["Grok offers a custom connector. Where do I put it in Hark?", "We couldn’t verify a custom server screen in Hark. Give it just the public line to review, then add the revision by hand. If Grok offers no sign-in, use the same approach for the draft."],
  },
  "copilot-studio-and-zed": {
    intro: "Write a radio request rule for Copilot Studio and save it on a list. Someone using Zed Agent can turn the caller’s exact words into a test.",
    mine: {
      title: "Requests for the midnight show",
      format: "tasks",
      items: ["Separate requests from dedications", "Handle a missing song title"],
      prompts: [
        "A request needs a song title. A dedication is optional. Extract both from “Play Paper Boats for everyone on the night shift.”",
        "Apply the same rule to “Something for the night shift, please.” Draft one follow-up question and name the detail to keep for later.",
      ],
      result: "The first request has a title, “Paper Boats,” and a dedication to the night shift. Keep the second dedication and ask “Which song would you like?”",
    },
    friends: {
      title: "Review copies for the film club",
      format: "research",
      items: ["Which cut is ready for the club?", "What if an approval arrives late?"],
      prompts: [
        "Only the newest cut can go to the club, and it needs its own approval. Cut 4 is approved and cut 5 is waiting. Decide what the review helper should report.",
        "A delayed approval for cut 4 arrives after cut 5 was uploaded. Describe a check that keeps the report accurate and the event that would release cut 5.",
      ],
      result: "Hold cut 5 until its own approval arrives. Match each approval to the latest cut number so a second approval for cut 4 can’t release cut 5.",
    },
    faq: ["Do we need the same authorization settings in Copilot Studio and Zed?", "In Copilot Studio, look for OAuth 2.0 with dynamic discovery and check whose account the agent uses. Zed’s remote setup calls for an empty Authorization field so it can request sign-in."],
  },
  "hermes-and-kiro": {
    intro: "Use a shared list to pass a photo inventory from Hermes Agent to Kiro. A short example can reveal which edits an import script would leave behind.",
    mine: {
      title: "Loose edits after a scan",
      format: "research",
      items: ["Which scans have matching edits?", "Would a new scan fix the gap?"],
      prompts: [
        "Each .tif scan pairs with a .xmp edit file of the same base name. Inventory bay.tif, bay.xmp, pier.tif and boat.xmp. Flag both kinds of missing partner.",
        "Add boat.tif to the inventory and work out the new pairs. Suggest a warning for any scan that still lacks an edit file.",
      ],
      result: "Only bay.tif has a matching edit at first. Adding boat.tif gives the orphaned boat.xmp a scan. The only warning left is “No edit file for pier.tif.”",
    },
    friends: {
      title: "The overnight radio log",
      format: "tasks",
      items: ["Put the Friday set in order", "Fix the date on the last track"],
      prompts: [
        "A Friday show runs from 23:30 to 00:30. Put tracks stamped 00:06, 23:41 and 23:58 in playback order and give each its weekday.",
        "A log exporter stamps every track with the show’s start date. Use the ordered set to explain which entry needs a different date and when to advance the day.",
      ],
      result: "Friday has 23:41 and 23:58. The 00:06 track belongs to Saturday. Advance the date at midnight before sorting the exported timestamps.",
    },
    faq: ["Should my friend use my Hermes Agent authorization link in Kiro?", "Keep the Hermes Agent link in your own browser. Your friend can add the server in Kiro’s user MCP configuration and sign in separately. Check that you can both see the inventory first."],
  },
  "instinct-and-mistral": {
    intro: "Text a short photo booth question to Instinct. Put the answer on a shared list by hand so a friend using Mistral Vibe can check the sign.",
    mine: {
      title: "A photo booth countdown",
      format: "tasks",
      items: ["Write a cue for the first flash", "Fit the cue above the lens"],
      prompts: [
        "Write a friendly cue for a photo booth that takes three pictures. Tell people to look at the lens and stay for all three.",
        "Fit that cue on two lines of at most 20 characters each, including spaces. Keep the number of pictures clear.",
      ],
      result: "The top line reads “Look at the lens” and the bottom reads “Stay for 3 photos.” Both fit, and guests know to wait after the first flash.",
    },
    friends: {
      title: "When the reel won’t start",
      format: "tasks",
      items: ["Give the host a backup line", "Add a cue for the pianist"],
      prompts: [
        "Draft a calm sentence for a host while a silent film is delayed. Avoid guessing when it will start.",
        "Follow the host’s line with a cue for the pianist to play until the title card appears. Keep the stage direction separate from the spoken words.",
      ],
      result: "The host says “Thank you for waiting while we get the film ready.” The pianist’s cue reads “Begin after the host speaks and stop on the title card.”",
    },
    faq: ["Can I still pass the booth sign along if Vibe has no Add Connector option?", "Yes. Enter the wording from your Instinct text on the task yourself. A friend can review it in a browser while their admin checks Custom MCP Connector in Vibe Work on the web."],
  },
  "claude-code-and-opencode": {
    intro: "Give Claude Code a sample recording timeline. Save the trim points on a shared list so an OpenCode user can check that a quiet ending survives.",
    mine: {
      title: "Room tone around an interview",
      format: "tasks",
      items: ["Keep a little room tone", "Protect the end of the take"],
      prompts: [
        "Speech starts at 3.0 seconds and ends at 41.0 seconds in a 45-second take. Calculate trim points that keep two seconds of room tone on either side.",
        "Keep the same padding rule but move the last word to second 44.5. Show how to cap the end point and report any shortage of room tone.",
      ],
      result: "The first cut runs from 1 to 43 seconds. The later ending needs a cut from 1 to 45, leaving half a second of room tone after the last word, 1.5 seconds short.",
    },
    friends: {
      title: "Captions at the scene change",
      format: "research",
      items: ["Which caption crosses the cut?", "Can the next caption start on time?"],
      prompts: [
        "A scene changes at 8.0 seconds. Caption A runs from 5.0 to 6.5 and B from 7.0 to 8.3. Identify the crossing and shorten it to the cut.",
        "Caption C starts at 8.0 seconds. Using the revised timings, describe which text is visible exactly at 8.0 if each end time is exclusive.",
      ],
      result: "B loses its final 0.3 seconds. At 8.0, B has ended and C has started. A player should show C alone on the first frame of the new scene.",
    },
    faq: ["How do I tell which terminal needs a fresh sign-in?", "Check /mcp in Claude Code and run opencode mcp list in the other terminal. If OpenCode needs authentication, run opencode mcp auth sharelist and confirm you picked the editing list."],
  },
  "claude-code-and-copilot-studio": {
    intro: "Save a sample equipment request from Copilot Studio on a list. Claude Code can use it to check whether a booking tool promises the same mic twice.",
    mine: {
      title: "One mic for two producers",
      format: "research",
      items: ["Can the afternoon session take Mic A?", "What should the booking tool offer?"],
      prompts: [
        "Mic A is out from 1 to 3 p.m. and needs 15 minutes for inspection. Compare a second request for 3 p.m. with the earliest possible handover.",
        "Mic B is ready at 3 p.m. Write the booking response for someone who can either switch mics or wait for A. Include both start times.",
      ],
      result: "A 3 p.m. booking for Mic A would skip inspection. Offer Mic B at 3 p.m. or Mic A at 3:15 p.m. and let the producer choose.",
    },
    friends: {
      title: "Can we hear the tape yet?",
      format: "tasks",
      items: ["Explain the archive status", "Check a failed transfer"],
      prompts: [
        "A tape has a catalog record and a scan of its sleeve. No audio file exists. Write a reply to “Can I listen?” that mentions what the visitor can see.",
        "An audio file now exists but the transfer report says “unplayable.” Revise the reply and state what the archive should verify before showing Play.",
      ],
      result: "“You can read the record and see the sleeve, but audio is unavailable.” After the failed transfer, explain that the copy won’t play and keep Play hidden until a new copy passes a playback check.",
    },
    faq: ["Can a whole studio use the list I connected in Claude Code?", "A Claude Code sign-in doesn’t establish access for a Copilot Studio agent. Check who can run its tools and whose sign-in they use. If that’s unclear, share a sample booking by hand."],
  },
  "cursor-and-zed": {
    intro: "Describe a keyboard problem in Cursor and save the exact steps on a shared list. A Zed Agent user can check where focus should land after an edit.",
    mine: {
      title: "Keyboard edits on a contact sheet",
      format: "tasks",
      items: ["Move focus after a rejection", "Handle the last photo"],
      prompts: [
        "A strip shows shots A, B and C. Rejecting the focused shot removes it from view. Start on B and describe the new strip and focus if the next shot takes focus.",
        "Continue by rejecting the focused shot again. Fall back to the previous shot if needed. Specify a sensible focus target when the strip becomes empty.",
      ],
      result: "After B goes, the strip shows A and C with focus on C. Reject C and focus moves to A. Reject A and focus can move to the “Show rejected” button.",
    },
    friends: {
      title: "Undo a music edit",
      format: "research",
      items: ["What belongs in one undo step?", "What happens after a different edit?"],
      prompts: [
        "Dragging a music clip from second 4 to second 9 passes through 5, 6, 7 and 8. Describe one undo step that treats the entire drag as a single edit.",
        "After undoing that drag, the editor moves the clip to second 12. In a linear history, say whether Redo should still offer the drag to second 9.",
      ],
      result: "One Undo should take the clip straight from 9 to 4. Moving it to 12 creates a new edit, so Redo should no longer offer the old move to 9.",
    },
    faq: ["Why does my Cursor setup link open a different screen from my friend’s Zed setup?", "The Cursor link opens a proposed server configuration in the installed app. Your friend adds a remote server under AI and MCP Servers in Zed. Each of you reviews your own sign-in."],
  },
  "cline-and-openclaw": {
    intro: "Use Cline to map the steps in a video export. Give a friend using OpenClaw the list so they can work out what to retry after an interruption.",
    mine: {
      title: "An interrupted batch export",
      format: "tasks",
      items: ["Sort the export queue", "Plan for a second interruption"],
      prompts: [
        "Clip A has a verified export. B has a partial file and C has no output. Plan a restart that preserves A and never treats an unfinished clip as complete.",
        "Suppose B finishes writing but the power cuts out before verification. Decide what to check on restart before moving on to C.",
      ],
      result: "Skip A, finish B and then export C. If B’s verification was interrupted, check the existing file first. Add it to the completed set only if it passes.",
    },
    friends: {
      title: "A producer in the headphones",
      format: "research",
      items: ["Who can hear the count-in?", "What changes when the guest joins?"],
      prompts: [
        "The host hears the studio mix and the producer’s count-in. The audience should hear only the mix. Draft a routing table for both outputs.",
        "A guest needs the same mix and count-in as the host. Explain why adding the count-in to the studio mix is a problem and suggest a narrower route.",
      ],
      result: "Send the studio mix to all three outputs. Route the count-in directly to the host and guest headphones. Adding it to the mix would put the producer on air.",
    },
    faq: ["Where can we check sign-in before sharing the export queue?", "In Cline, look for Authenticate in the remote server’s Configure panel. In OpenClaw, check OAuth in the Control UI’s MCP settings. On a shared installation, set up separate accounts first."],
  },
  "chatgpt-and-claude-code": {
    intro: "Turn a transcript example from ChatGPT into a shared list item. Claude Code can check that commas and quotation marks survive the trip to a spreadsheet.",
    mine: {
      title: "A transcript with tricky punctuation",
      format: "tasks",
      items: ["Pick a line to stress the export", "Check the fields after import"],
      prompts: [
        "Make a two-column example with speaker Jo and the line “Wait, he said ‘go’ twice.” Replace the single quotes around go with straight double quotes.",
        "Design a comma-separated export for that row. Wrap fields in double quotes and double any quotes inside them. Say what reading it back should recover.",
      ],
      result: "The whole line stays in the second field, with the quotes around “go” doubled in the file. Reading it back should give Jo and one intact sentence, including the comma.",
    },
    friends: {
      title: "Credits for the garden film",
      format: "research",
      items: ["Who needs more than one credit?", "Can we shorten the end card?"],
      prompts: [
        "The shot log names Lee on camera, Kit on sound and Lee again for editing. Identify repeat names and list all the roles each person should keep.",
        "The end card has room for two lines. Use one line per person and check that the three original roles all appear exactly once.",
      ],
      result: "The first line reads “Lee, camera and editing.” The second reads “Kit, sound.” Both people fit, and Lee keeps credit for both jobs.",
    },
    faq: ["Does a working ChatGPT plugin mean Claude Code is ready for the transcript?", "Check /mcp in Claude Code separately. If ShareList is missing, add its HTTP server and sign in. Use the sample line to check the selected list before working with a longer transcript."],
  },
  "jetbrains-and-perplexity": {
    intro: "Compare two camera logs in Perplexity. Save the timing clues on a list and add a checked sync rule from JetBrains AI Assistant by hand.",
    mine: {
      title: "Two views of the first clap",
      format: "research",
      items: ["Which camera clock runs ahead?", "Is one offset enough for the whole take?"],
      prompts: [
        "The same clap appears at second 12 on camera A and second 15 on camera B. Use A as the reference and give a rule for aligning B.",
        "A second clap appears at 612 on A and 616 on B. Apply the first correction to B and explain the remaining gap to the editor.",
      ],
      result: "Subtracting three seconds from B aligns the opening clap. The later clap still lands at 613, one second late. Check the drift before applying a single offset.",
    },
    friends: {
      title: "The mislabeled concert channels",
      format: "tasks",
      items: ["Resolve the channel notes", "Guard against a swapped recording"],
      prompts: [
        "A generic template says vocals are left. The show’s sound check says “left guitar only, right voice only.” Pick a source for this show and explain why.",
        "The next recording opens with a voice test on the left and silence on the right. Decide how an importer should handle the previous show’s channel map.",
      ],
      result: "Use right for vocals on the first show because its sound check covers that recording. Flag the new take for a fresh mapping when the voice test contradicts the saved one.",
    },
    faq: ["Can I send a Perplexity finding straight into JetBrains AI Assistant through ShareList?", "We haven’t verified JetBrains sign-in for private lists. Copy the sample timestamps into your editor and add your reviewed answer by hand. Include the log labels so your friend can check the comparison."],
  },
  "codex-and-goose": {
    intro: "Use Codex to propose a sort order for a folder of takes. Share a few filenames on a list so a Goose user can look for a tie before the edit.",
    mine: {
      title: "Take ten jumps the queue",
      format: "tasks",
      items: ["Sort by the take number", "Keep alternate spellings visible"],
      prompts: [
        "The edit bin puts take10.wav before take2.wav. Give a numeric sort rule and the expected order for take10.wav, take2.wav and take1.wav.",
        "Add take02.wav to that set. Keep both files with the same numeric take and put the shorter filename first in a tie. Show the revised order.",
      ],
      result: "Take 10 belongs last. The full order is take1.wav, take2.wav, take02.wav and take10.wav. The extra zero gives the editor a tie to review.",
    },
    friends: {
      title: "A folded booklet of stills",
      format: "research",
      items: ["Which pages share the outside sheet?", "Where do the center photos meet?"],
      prompts: [
        "An eight-page booklet uses two folded sheets. Each side pairs page numbers that sum to nine. Find both pairs on the sheet with the front and back covers.",
        "Use the four remaining pages for the inner sheet. Identify the middle spread for a panorama and show which pair sits on its reverse.",
      ],
      result: "The outer sheet pairs 8 with 1 and 2 with 7. Put the panorama on pages 4 and 5, with 6 and 3 on the reverse of that inner sheet.",
    },
    faq: ["Does Add to Goose carry over my Codex list choice?", "The Goose link supplies the server and extension details. It leaves sign-in and list selection to you. If Goose can’t authenticate, paste the sample order into ShareList from your browser."],
  },
  "codex-and-opencode": {
    intro: "Save a cut list and its expected running time after a Codex session. An editor using OpenCode can check how overlapping transitions affect the total.",
    mine: {
      title: "A trailer with two dissolves",
      format: "research",
      items: ["How long is the assembled trailer?", "Can the end title fit?"],
      prompts: [
        "Three shots last 9, 12 and 8 seconds. Each of the two joins overlaps by one second. Work out the running time and describe how to count each overlap once.",
        "Append a four-second end title with a straight cut. The trailer must fit 30 seconds. Find the smallest trim that preserves the whole title and both dissolves.",
      ],
      result: "The shots total 29 seconds before overlaps and 27 after them. The title brings the trailer to 31. Trim one second from the middle shot to land at 30.",
    },
    friends: {
      title: "One jingle per button press",
      format: "tasks",
      items: ["Trace a double tap", "Allow the next live cue"],
      prompts: [
        "A radio pad should ignore taps while its two-second jingle is playing. Predict the starts and stops for taps at 0, 0.1 and 1.9 seconds.",
        "Extend the trace with a tap exactly at second 2. The pad becomes available as soon as playback ends. Give the expected play count and final stop time.",
      ],
      result: "The first jingle runs from 0 to 2 and the two early repeats are ignored. The tap at 2 starts a second play that ends at 4.",
    },
    faq: ["Which commands should we use to check the trailer list on two machines?", "Use codex mcp login sharelist on the Codex machine and choose the trailer list. On the OpenCode machine, inspect opencode mcp list and use opencode mcp auth sharelist if sign-in is needed."],
  },
  "codex-and-github-copilot": {
    intro: "Save an audio player bug from Codex on a shared list. A friend using GitHub Copilot in VS Code can check the playhead against the same sample track.",
    mine: {
      title: "Scrubbing beyond the buffer",
      format: "tasks",
      items: ["Calculate the requested position", "Keep the pending seek visible"],
      prompts: [
        "A 200-second track has loaded its first 40 seconds. A listener clicks 75% of the way across the timeline. Compare the target with the buffer.",
        "Playback must wait for the target to load. Give the player a short status message and explain where to put the playhead once that position becomes available.",
      ],
      result: "The listener wants second 150, well past the first 40. Show “Loading 2:30” while waiting, then put the playhead at 2:30 and resume there.",
    },
    friends: {
      title: "A gallery without surprise slides",
      format: "research",
      items: ["What should a reduced motion setting do?", "Can visitors still reach every picture?"],
      prompts: [
        "A gallery advances every six seconds with a sliding transition. Propose a reduced motion mode that leaves each photo still until the visitor chooses another.",
        "With photos A, B and C, start at A in that mode. Predict the visible photo after 12 idle seconds, two Next presses and one Previous press, in order.",
      ],
      result: "Turn off automatic advance and switch instantly on request. A stays put for 12 seconds. The buttons then show B, C and B, so every photo is still reachable.",
    },
    faq: ["Should my friend commit the VS Code server settings with the player fix?", "Use personal configuration when adding ShareList for GitHub Copilot in VS Code. Keep the sample track timings on the task. The Codex user can check those timings with a separate sign-in."],
  },
  "jetbrains-and-kiro": {
    intro: "Write down a photo search example from JetBrains AI Assistant by hand. A friend using Kiro can use the shared list to check how accented titles appear.",
    mine: {
      title: "Finding the café prints",
      format: "tasks",
      items: ["Match titles without accents", "Preserve the printed caption"],
      prompts: [
        "An album search should ignore accents and case. For the query “cafe”, pick the matches among “Café at Dawn”, “CAFE WINDOW” and “Cave Entrance”.",
        "Use the matches to design a check for an export bug that replaces each title with its lowercase search text. Give the exact captions that should print.",
      ],
      result: "Both café shots match. Print “Café at Dawn” and “CAFE WINDOW” exactly as entered. Keep the simplified text for searching and leave “Cave Entrance” out.",
    },
    friends: {
      title: "A caption too long for the screen",
      format: "research",
      items: ["Where can we break the line?", "What if the display gets narrower?"],
      prompts: [
        "Split “Meet me by the old bridge” across two lines of at most 14 characters each. Count spaces and keep “the old bridge” together.",
        "Check the proposed split against a 12-character limit per line. If it fails, shorten the wording to fit two lines while keeping the meeting place clear.",
      ],
      result: "“Meet me by” fits above “the old bridge” at 14 characters. At 12, use “Meet at the” above “old bridge” to keep the same landmark.",
    },
    faq: ["Can a Kiro user check the accents without opening my JetBrains project?", "Yes. Enter the sample titles and expected matches in ShareList yourself because JetBrains AI Assistant sign-in is unverified. Your friend can compare those strings in Kiro or in the browser."],
  },
} satisfies PairBatch;
