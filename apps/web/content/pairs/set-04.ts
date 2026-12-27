import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "github-copilot-and-grok-bot": {
    intro: "Describe a set list bug from GitHub Copilot in VS Code on a shared task. Ask Grok Bot which songs should remain after cutting the opener.",
    mine: {
      title: "The missing encore",
      format: "tasks",
      items: ["Give each performance an ID", "Remove the opening song"],
      prompts: [
        "Give the set of Ash, Kite and Ash three numbered slots. Show how to tell the two performances of Ash apart.",
        "Remove only the opening performance by its slot ID. Predict the remaining titles in order and explain why deleting by title fails.",
      ],
      result: "Removing slot 1 leaves Kite and the encore in slot 3. Deleting every entry called Ash would lose the encore too.",
    },
    friends: {
      title: "Open mic cue cards",
      format: "tasks",
      items: ["Draft the changeover cue", "Make the cue readable backstage"],
      prompts: [
        "Write a cue for the stagehand to clear the piano bench after Fern and set out two stools for Cedar.",
        "Fit the cue on two lines of at most 24 characters each. Start each line with the act or the timing and keep the stool count.",
      ],
      result: "The stagehand gets two short lines. “After Fern, clear bench” goes above “Cedar needs two stools”.",
    },
    faq: ["My friend handles the open mic cues in Grok Bot. Which link gets them started?", "Send the guide and invite them to the list. On desktop, they can try Remote HTTPS under Connect apps in Grok Bot. If sign-in fails, they can post the cue in a browser. The VS Code link is for GitHub Copilot."],
  },
  "gemini-and-instinct": {
    intro: "Save a show time from Gemini CLI on your list. Text Instinct the public details for a shorter version, then add the wording yourself.",
    mine: {
      title: "After midnight listings",
      format: "tasks",
      items: ["Check the late set date", "Write the calendar reminder"],
      prompts: [
        "Find the calendar day for a set 45 minutes after Friday ends. The club bills the whole event as Friday night.",
        "Turn that start time into a reminder under 50 characters. Include the calendar day and the club’s billing as Friday night.",
      ],
      result: "The set lands on Saturday. A reminder that fits is “Saturday 12:45 am, Friday night show”.",
    },
    friends: {
      title: "Quiet jam room",
      format: "tasks",
      items: ["Sort the jam requests by room", "Label the hallway fork"],
      prompts: [
        "Route an unplugged duo and an electric band to rooms. Pine allows acoustic acts only. Elm has the amps.",
        "Write a one-line sign for the fork with Pine left and Elm right. Include the room names and the kind of act each takes.",
      ],
      result: "The duo goes to Pine and the band to Elm. The sign reads “Acoustic left to Pine, electric right to Elm”.",
    },
    faq: ["Can Instinct text an edit back to my Gemini CLI list?", "We couldn’t verify direct access for Instinct. Text just the public show time, check the reply and type it on the reminder task. Keep the private list link out of the text."],
  },
  "codex-and-gemini": {
    intro: "Share an album import rule from Codex on a task list. Use the same track numbers in Gemini CLI to spot a sorting mistake before a release.",
    mine: {
      title: "Double album import",
      format: "tasks",
      items: ["Sort the album by disc and track", "Handle a missing track number"],
      prompts: [
        "Order D2-T1, D1-T10 and D1-T2 by numeric disc, then numeric track. Point out the trap in sorting as plain text.",
        "Add an unnumbered cut on disc 1. Keep it after that disc’s numbered songs without moving it to the end of the entire album.",
      ],
      result: "The order is D1-T2, D1-T10, the unnumbered cut, then D2-T1. A text sort would put track 10 before track 2.",
    },
    friends: {
      title: "Synth patch exchange",
      format: "research",
      items: ["Which knobs belong in the saved patch?", "Where should the knobs be after recall?"],
      prompts: [
        "Separate the patch settings from the player settings. Save tone and echo, but leave the master level under the player’s control.",
        "Save a patch while tone is at 7, echo at 3 and master at 9. Predict the values after another player loads it with all three knobs initially at 2.",
      ],
      result: "The patch recalls tone 7 and echo 3. Master stays at the second player’s setting of 2.",
    },
    faq: ["Why can Codex see the album task while Gemini CLI can’t?", "Codex sign-in covers its own connection. Check the HTTP server in Gemini CLI and run /mcp auth sharelist. If authorization opens, select the album list there too."],
  },
  "mistral-and-openclaw": {
    intro: "Use a shared list to compare a rehearsal plan from Mistral Vibe with a musician’s availability in OpenClaw. Copy the times by hand if needed.",
    mine: {
      title: "Borrowed drummer rehearsal",
      format: "research",
      items: ["When can the whole trio play?", "Which song needs a separate run?"],
      prompts: [
        "Find the overlap if guitar is free from 6 to 8 pm, drums from 6:30 to 7:15 pm and bass from 6:45 to 8 pm.",
        "Reserve the overlap for a 20-minute full band piece and a 10-minute count-in drill. Find the earliest later slot for a 15-minute guitar and bass duet.",
      ],
      result: "The trio gets 6:45 to 7:15 pm for the piece and drill. Guitar and bass can rehearse their duet from 7:15 to 7:30.",
    },
    friends: {
      title: "Record fair condition cards",
      format: "tasks",
      items: ["Separate the sleeve from the vinyl", "Flag the unsupported claim"],
      prompts: [
        "Make separate sleeve and disc notes for a record with a split sleeve seam and no visible scratches. It hasn’t been played.",
        "Review the seller’s line “Plays perfectly, jacket intact” against those notes. Write a replacement a buyer can rely on.",
      ],
      result: "The card can say “Split sleeve seam, no visible scratches on the disc. Playback untested.”",
    },
    faq: ["Which sign-in should we use on a shared OpenClaw installation?", "Set up separate OpenClaw accounts first. Each person should check the identity shown during sign-in. If your Mistral Vibe workspace limits connectors, enter the rehearsal times yourself."],
  },
  "chatgpt-and-cursor": {
    intro: "Turn a merch table request from ChatGPT into a list of checks for Cursor. A friend can review what fans see when one shirt size sells out.",
    mine: {
      title: "Tour shirt size picker",
      format: "tasks",
      items: ["Define when to disable a size", "Check a sold-out selection"],
      prompts: [
        "Describe a size picker for a tee with three smalls, zero mediums and two larges. Keep every size visible.",
        "Suppose a fan selects large just before the last two sell. Revise the picker state so the fan has to choose again before buying.",
      ],
      result: "Medium starts disabled. Once large sells out, clear the selection and disable buying until the fan picks small.",
    },
    friends: {
      title: "Acoustic finale",
      format: "research",
      items: ["Which running order avoids a second guitar swap?", "Where can the host thank the volunteers?"],
      prompts: [
        "Open with Rush on electric guitar and close with Mist on acoustic. Fit the electric song Gold and acoustic song Nest between them with one swap.",
        "Place a 40-second thank-you in the guitar change. Name the songs on either side so the host knows when to step in.",
      ],
      result: "Play Rush, Gold, Nest and Mist. The host takes the mic between Gold and Nest while the guitarist switches to acoustic.",
    },
    faq: ["Can ChatGPT review a size picker that I’m building in Cursor?", "Yes. Put the stock counts and expected button states on the task and ask ChatGPT to walk through them. For a visual check, give your reviewer a preview they can open."],
  },
  "goose-and-grok-bot": {
    intro: "Keep tape labels and proposed filenames on a shared list. Ask Goose for a naming rule and Grok Bot for a case where two recordings collide.",
    mine: {
      title: "Cassette transfer names",
      format: "tasks",
      items: ["Name both sides of a tape", "Protect the second transfer"],
      prompts: [
        "Name the audio files for tape 7, sides A and B. Use a two-digit tape number and finish each name with the side and .wav.",
        "Keep the original names and add a second transfer of side A. Insert a take number before the extension so both copies survive.",
      ],
      result: "Tape07-A.wav and Tape07-B.wav keep their places. A second pass becomes Tape07-A-take2.wav, leaving the first intact.",
    },
    friends: {
      title: "Street set loadout",
      format: "shopping",
      items: ["Folding cart for the amp", "Rain cover for the cart"],
      prompts: [
        "Pick a cart for a 44 cm wide amp. The deck must fit it flat. Choose between a 40 cm deck for $25 and a 48 cm deck for $31.",
        "Choose the smallest cover at least 4 cm wider than the selected deck. A 50 cm cover costs $9 and a 55 cm one costs $12. Total the kit.",
      ],
      result: "The amp fits the 48 cm cart. The cover needs at least 52 cm, so the 55 cm option brings the kit to $43.",
    },
    faq: ["Do Goose and Grok Bot use the same extension link?", "The Goose link proposes a Streamable HTTP extension in Goose Desktop. In Grok Bot, add a custom connector through Connect apps. If neither app can post, copy the file names to the task yourself."],
  },
  "grok-and-hermes": {
    intro: "On one list, save the rehearsal room terms you compared in Grok. Ask Hermes Agent to check the booking against your packing time.",
    mine: {
      title: "Last slot at the studio",
      format: "research",
      items: ["Which room looks cheaper for the session?", "What if we need time to pack up?"],
      prompts: [
        "Compare a 90-minute rehearsal starting at 8 pm. Oak costs $14 per started half hour. Bell costs $48 for any session ending by 10 pm.",
        "Include 20 minutes to pack away gear with the room still booked. Recheck the end time and choose the cheaper room.",
      ],
      result: "Oak starts at $42 against Bell’s $48. Packing up until 9:50 pm raises Oak to $56. Bell saves $8.",
    },
    friends: {
      title: "Three crate swap",
      format: "tasks",
      items: ["Match each record to a new owner", "Check the swap if a record goes missing"],
      prompts: [
        "Arrange a swap where everyone gets the record they want. Bea offers Moss for Sun, Lee offers Sun for Rain and Jo offers Rain for Moss.",
        "Assume Rain is missing from its sleeve. Check whether any two people can still exchange records and both get what they asked for.",
      ],
      result: "Moss goes to Jo, Sun to Bea and Rain to Lee. Without Rain the three-way swap breaks down and no pair has a mutual trade.",
    },
    faq: ["Which sign-in should my friend use to compare studio prices with Hermes Agent and Grok?", "Each person starts sign-in from their own app. Your friend should open the authorization link from their own Hermes Agent session. Keep sign-in links private. If Grok never offers sign-in, you can enter the room quote yourself."],
  },
  "chatgpt-and-chatgpt": {
    intro: "Keep one practice plan on a list across ChatGPT chats. For a duet, each player can use their own account to suggest changes to the same plan.",
    mine: {
      title: "Piano practice before work",
      format: "tasks",
      items: ["Block out the morning practice", "Make a version for a late start"],
      prompts: [
        "Divide 30 minutes into 5 minutes of scales, 10 minutes on the left hand and the remaining time playing both hands together.",
        "Cut the plan to 18 minutes. Keep the full left hand drill, allow 3 minutes for scales and give the rest to both hands.",
      ],
      result: "The full plan gives both hands 15 minutes together. On a short morning the blocks become 3, 10 and 5 minutes.",
    },
    friends: {
      title: "Duet rehearsal notes",
      format: "tasks",
      items: ["Mark the singer’s breath", "Give the pianist a cue"],
      prompts: [
        "Write a singer’s note for the last verse. Hold “home” through beat three, breathe on beat four and start “again” on the next downbeat.",
        "Turn that note into a cue for the pianist. Leave the breath silent and bring back the chord with the singer. Name the word and beat.",
      ],
      result: "The singer releases “home” after beat three. Both rest on four, then the pianist plays the chord with “again” on beat one.",
    },
    faq: ["Do I need two ChatGPT accounts to revisit the same practice plan?", "One account can use the same connected list in a later chat. For two players, each person connects ChatGPT separately. Open the list’s people and agents to check who connected each one."],
  },
  "openclaw-and-zed": {
    intro: "Share a cue sheet through a list. Put the edit timing from OpenClaw next to the old marks so Zed Agent has concrete examples for a cue editor.",
    mine: {
      title: "Live video cue repair",
      format: "tasks",
      items: ["Move the lighting cues", "Catch the cue inside the cut"],
      prompts: [
        "Trim the first 12 seconds from a concert video. Recalculate the cue marks originally at 35 and 80 seconds.",
        "Apply the same trim to an opening flash at 8 seconds. Drop any cue inside the deleted footage and give the final cue sequence.",
      ],
      result: "The surviving cues land at 23 and 68 seconds. Drop the opening flash because its frame was removed.",
    },
    friends: {
      title: "One keyboard stand",
      format: "research",
      items: ["Can both rooms book the stand?", "When can the second act set up?"],
      prompts: [
        "Compare two stand reservations. Room A has it from 3 to 4 pm and room B wants it from 4 to 5 pm. Ignore travel for now.",
        "Allow 10 minutes to carry the stand between rooms. Room B needs 40 minutes to rehearse before 5 pm. Find its earliest start and spare time.",
      ],
      result: "The reservations touch at 4 pm. With the move, room B can start at 4:10, finish at 4:50 and still have 10 minutes left.",
    },
    faq: ["Should I paste an OpenClaw credential into Zed’s Authorization field?", "Leave the field empty so Zed Agent can request OAuth for the remote server. Keep OpenClaw credentials private. If Zed can’t sign in, use the cue times on the list for a manual review."],
  },
  "claude-code-and-gemini": {
    intro: "Give Claude Code and Gemini CLI the same loop points on a shared list. Compare their predictions for the first beat when the loop repeats.",
    mine: {
      title: "Loop pedal boundaries",
      format: "tasks",
      items: ["Specify the loop endpoints", "Trace two beats across the seam"],
      prompts: [
        "Define a loop starting at beat 5 and ending just before beat 9. List the beats heard in a single pass.",
        "Start at the last beat of that pass and write the next two beat numbers after it. Explain whether beat 9 should sound.",
      ],
      result: "A pass plays 5, 6, 7 and 8. At the seam the sequence is 8, 5, 6. Beat 9 stays outside the loop.",
    },
    friends: {
      title: "Double bill poster import",
      format: "tasks",
      items: ["Set the billing order", "Check the stage schedule"],
      prompts: [
        "Import the Red Loft lineup. North plays at 9 pm with first billing and South at 8 pm with second billing. List the acts from top to bottom on the poster.",
        "Make the stage schedule from the same records. Show why using the poster order for both views would send the wrong act on first.",
      ],
      result: "North gets the top line on the poster, above South. The stage crew needs the opposite order by start time, with South at 8 pm and North at 9 pm.",
    },
    faq: ["Do I authorize Gemini CLI through Claude Code’s /mcp menu?", "Each terminal has its own command. Use /mcp in Claude Code to check the server. Run /mcp auth sharelist in Gemini CLI and check that the loop task is visible before comparing answers."],
  },
  "instinct-and-zed": {
    intro: "Text Instinct a public direction for a gig, then add the reply to your list by hand. Give Zed Agent the same line to check a compact map label.",
    mine: {
      title: "Festival map labels",
      format: "tasks",
      items: ["Shorten the stage directions", "Set the line break for mobile"],
      prompts: [
        "Write a sign in six words or fewer directing people to the Reed Stage beyond the fountain. Keep the full stage name.",
        "Fit the wording on two lines of at most 18 characters each. Keep the stage name together and preserve the landmark.",
      ],
      result: "“Reed Stage” fits on the first line. “Past the fountain” fits on the second and tells walkers where to look.",
    },
    friends: {
      title: "Karaoke queue screen",
      format: "tasks",
      items: ["Announce the next singer", "Handle the final turn"],
      prompts: [
        "Draft a short screen message naming Sky as the current singer and Ray as the next singer. Use one sentence per person.",
        "Update the message when Ray starts and nobody is waiting. Replace the empty name with a short invitation to sign up.",
      ],
      result: "“Sky is singing. Ray is next.” becomes “Ray is singing. Sign up for the next song.”",
    },
    faq: ["How can a friend using Instinct review a Zed Agent screen draft?", "Give your friend the public wording and the space limit. They can text both to Instinct, check the response and add the revised line by hand. Instinct has no verified private ShareList setup."],
  },
  "claude-and-gemini": {
    intro: "Use a shared list to preserve artist credits from Claude while Gemini CLI checks how a catalog search would find a guest performer.",
    mine: {
      title: "Guest artist credits",
      format: "tasks",
      items: ["Write the display credit", "Check both artist searches"],
      prompts: [
        "Credit Meadow as lead and Ink as guest on Drift. Put the lead first and introduce the guest with the word “featuring”.",
        "Show the artist names a search index needs so a search for either performer finds Drift. Keep the full credit intact on screen.",
      ],
      result: "Display “Meadow featuring Ink” on Drift. Index Meadow and Ink separately so either artist search can return the song.",
    },
    friends: {
      title: "Choir folder assembly",
      format: "shopping",
      items: ["Folders for singers and spares", "Divider tabs for the set"],
      prompts: [
        "Choose enough folders for 18 singers plus two spares. The supplier sells packs of eight. Find the fewest packs and the number left over.",
        "Fit out only the folders needed for singers and spares with three divider tabs each. Tabs come in strips of 12. Count whole strips.",
      ],
      result: "Three packs provide 24 folders. Set up 20 of them with 60 tabs from five strips and store four unused folders.",
    },
    faq: ["Does the Claude connector also set up the Gemini chat app?", "Claude’s connector applies to Claude. The second setup here covers Gemini CLI. If your friend uses Gemini in a browser, they can work from public credits and enter their findings by hand."],
  },
  "cursor-and-perplexity": {
    intro: "Put a venue’s published entry rules on a shared list. Use Perplexity to compare the notices and Cursor to check what the event page should say.",
    mine: {
      title: "Club night entry banner",
      format: "research",
      items: ["Which time belongs under last entry?", "What should late visitors see?"],
      prompts: [
        "Read the flyer “Doors at 7 pm, band at 9 pm” alongside the box office note “No admission after 8:30 pm”. Identify the cutoff and its source.",
        "Check the event page at 8:40 pm on show night. Use that cutoff to write an accurate banner even though the band has yet to play.",
      ],
      result: "The box office sets last entry at 8:30 pm. At 8:40 the banner should read “Entry closed. Band starts at 9 pm.”",
    },
    friends: {
      title: "Album download promise",
      format: "tasks",
      items: ["Match the bundle to the product page", "Correct the download buttons"],
      prompts: [
        "Compare “Album and booklet in both editions” with the file manifest. Standard has MP3s only. Deluxe has MP3s, WAV files and a PDF booklet.",
        "Write a label for each edition’s download button using only the included file types. Make it clear where to get the booklet.",
      ],
      result: "Only Deluxe includes the booklet. Label the buttons “Standard MP3s” and “Deluxe MP3s, WAVs and PDF booklet”.",
    },
    faq: ["How do I give a Cursor reviewer the source of a Perplexity answer?", "Include the box office wording and a source link next to the cutoff. If Perplexity can’t post the answer, paste both yourself. A reviewer can then compare the banner against the exact rule."],
  },
  "perplexity-and-perplexity": {
    intro: "Compare sources from two Perplexity searches on one list. Keep the original claim beside a later correction so a friend can check what changed.",
    mine: {
      title: "Songwriting workshop correction",
      format: "research",
      items: ["Which workshop date is current?", "Did the room change too?"],
      prompts: [
        "Compare an original notice for June 8 at Studio W with an organizer update saying “Moved from June 8 to June 15”. Pick the date to pencil in.",
        "Read the follow-up “Same building, Studio E this time” alongside the date change. Write the corrected calendar entry and flag the old room.",
      ],
      result: "The revised entry is June 15 in Studio E. The original June 8 listing points to Studio W and is out of date on both counts.",
    },
    friends: {
      title: "Second vocal setup",
      format: "research",
      items: ["Does the studio rate cover a second mic?", "Can we put both mics on stands?"],
      prompts: [
        "Read the rate card “One vocal mic included, second mic $6 per session”. Find the extra charge to record two singers on separate mics.",
        "Check the gear note “One stand per room, extra stands $3 each”. Both singers need a stand. Combine the gear extras for one session.",
      ],
      result: "The second mic adds $6 and the second stand adds $3. The duo should allow $9 on top of the room rate.",
    },
    faq: ["How can we compare two Perplexity searches without mixing up sources?", "In a second search of your own, label the original notice and the correction with their dates. For two people, each can add a source under their own name in ShareList if the Perplexity connector is unavailable."],
  },
  "copilot-studio-and-gemini": {
    intro: "Compare a Copilot Studio agent’s reply with a Gemini CLI review on a shared list. Use a fictional instrument loan to check for missing gear.",
    mine: {
      title: "Instrument return desk",
      format: "tasks",
      items: ["Draft the return desk reply", "Check a missing accessory"],
      prompts: [
        "Explain a ukulele loan rule. The instrument and bag must come back together. A tuner is only due if the player borrowed one.",
        "Draft replies to two players returning a ukulele and bag. Slip 18 includes a tuner and slip 19 lists just the instrument and bag. Which loan can close?",
      ],
      result: "For slip 18, say “Please bring back the tuner to finish your return.” For slip 19, say “Thanks, your loan is complete.” Only slip 19 can close.",
    },
    friends: {
      title: "Community radio dedications",
      format: "research",
      items: ["Which request can the host read on air?", "What can the host say about the other track?"],
      prompts: [
        "Apply the station rule that dedications need an explicit yes. The request for Spark says yes. The request for Harbor leaves the field blank.",
        "Write a short introduction to the second track. The station can play any request, but the host can only announce the title if permission is missing.",
      ],
      result: "Only the Spark dedication is cleared. The host can still play Harbor and say “Up next is Harbor.”",
    },
    faq: ["Should I use a personal Gemini CLI sign-in for a Copilot Studio agent?", "Keep your Gemini CLI sign-in private. Check who can run the Copilot Studio tool and whose account it uses before granting access. If you can’t separate users, compare the fictional kit replies by hand."],
  },
  "cursor-and-github-copilot": {
    intro: "Give Cursor and GitHub Copilot in VS Code the same shortcut rules on a shared list. Check what happens when a musician types a song title.",
    mine: {
      title: "Space bar rehearsal player",
      format: "tasks",
      items: ["Define the playback shortcut", "Protect the song title field"],
      prompts: [
        "Describe what Space should do on the player background when a song is paused, then when it is playing.",
        "Type the title “Paper Moon” into an active text field while music plays. Explain how Space should behave there and what should happen to playback.",
      ],
      result: "Space toggles playback on the player background. In the title field it inserts a space between Paper and Moon and the music continues.",
    },
    friends: {
      title: "Pedalboard preset undo",
      format: "tasks",
      items: ["Trace the preset changes", "Undo one edit after a switch"],
      prompts: [
        "Track two presets. Glass starts with echo 2 and Rust with echo 5. Change Glass to 4, switch to Rust and change its echo to 8.",
        "Undo only the most recent knob edit. Give the echo value for each preset and say which preset should still be selected.",
      ],
      result: "Glass keeps its edit at 4. Rust drops from 8 to 5 and remains the selected preset.",
    },
    faq: ["Which install link should I use if I have both Cursor and VS Code?", "Use Add to Cursor for the Cursor session and Add to VS Code for GitHub Copilot. Review the server in each editor and select the same checklist if sign-in opens. One install link won’t configure both."],
  },
  "claude-and-muse": {
    intro: "Keep a cover brief from Claude on a shared list. Ask Muse about a fictional design and add the reply yourself so a friend can review the crop.",
    mine: {
      title: "Square cover crop",
      format: "tasks",
      items: ["Plan the wide cover art", "Protect the title in the square"],
      prompts: [
        "Place a moon in the center of a wide cover and the title Tide in the far right third. Describe the layout in one sentence.",
        "Imagine a square preview that shows only the middle third of the wide art. Move the title inside that area without covering the moon.",
      ],
      result: "The original crop loses Tide at the right edge. Center the title below the moon so both elements remain in the square preview.",
    },
    friends: {
      title: "Local radio introduction",
      format: "tasks",
      items: ["Write the host’s opening line", "Fix the pronunciation note"],
      prompts: [
        "Introduce a band called Vela and its debut single Blue Room in fewer than 14 words. Save the song title for the end.",
        "Give the host a separate pronunciation note. The band says its name like “Vay-lah” with stress on the first syllable. Keep the spoken line intact.",
      ],
      result: "The host reads “Here’s Vela with their debut single Blue Room.” A separate cue says “VAY-lah” so it stays out of the introduction.",
    },
    faq: ["Can I give Muse just the artwork idea from a Claude conversation?", "Yes. Describe the fictional layout yourself and leave out any private files. We couldn’t verify a ShareList server field in Muse, so add the chosen crop suggestion to the task by hand."],
  },
  "claude-code-and-zed": {
    intro: "Put a sampler’s note ranges on a shared task. Ask Claude Code to describe the split and Zed Agent to check the notes on either side of it.",
    mine: {
      title: "Split keyboard sampler",
      format: "tasks",
      items: ["Divide the keyboard into two zones", "Check the neighboring notes"],
      prompts: [
        "Assign notes 36 through 83 to bass or piano. Start piano at note 60 and give lower notes to bass. Write the inclusive ranges.",
        "Predict which instrument plays at 59, 60 and 61. Check for any note that would trigger both instruments or neither.",
      ],
      result: "Bass spans 36 through 59 and piano spans 60 through 83. Notes 59, 60 and 61 play bass, piano and piano with no overlap or gap.",
    },
    friends: {
      title: "Metronome pause behavior",
      format: "research",
      items: ["Which beat comes after a pause?", "How should a full stop differ?"],
      prompts: [
        "Trace a four-beat click with an accent on beat one. Pause just after beat two and resume where the player left off. Give the next three clicks.",
        "Compare that with pressing Stop after beat two and starting a fresh bar. Identify the first accent after restarting in each case.",
      ],
      result: "Resume gives 3, 4, 1 with the accent on the third click. A full stop resets the bar and the very first click is accented.",
    },
    faq: ["How do we check the sampler rule if Zed Agent can’t open the list?", "Use /mcp in Claude Code to check the connection on your side. Your friend can read the ranges in ShareList and give Zed Agent just the sample notes, then enter the predictions in a browser."],
  },
} satisfies PairBatch;
