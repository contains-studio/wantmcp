import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "goose-and-openclaw": {
    lead: "friends",
    intro: "When should the thunder stop so we can hear the whisper? Save the times from Goose on a shared list. A friend can check the scene in OpenClaw.",
    mine: {
      title: "Saving videos from two cameras",
      format: "tasks",
      items: ["Give each video its own name", "Check for a second copy"],
      prompts: [
        "Help me name two videos called 001.mov so I can keep them in one folder. One’s from card A and one’s from B. Keep the card letter and number in each name.",
        "Tell me what warning to show if I try to copy the first video from card A again. I want to check both copies before I replace anything.",
      ],
      result: "Name the videos A-001.mov and B-001.mov. If you copy the first one again, pause and show “A-001.mov is already here. Want to compare the two copies?”",
    },
    friends: {
      title: "Thunder before the whisper",
      format: "research",
      items: ["When should we play the thunder?", "Will the thunder drown out the whisper?"],
      prompts: [
        "Tell us when to start the thunder in our film. The lightning flashes 34 seconds in, and we want two seconds of quiet before the thunder.",
        "Choose a three-second or six-second burst of thunder. We need a full second of quiet before the actor whispers at the 40-second mark.",
      ],
      result: "Play the short burst 36 seconds in. It ends at 39 seconds, just in time for a second of quiet. The longer one would cover the start of the whisper.",
    },
    faq: ["Can we check the video names on one computer if we both use OpenClaw?", "Set up a separate OpenClaw account for each person before you connect the list. If you’re unsure who’s signed in, copy the names from Goose to the list by hand and check them in your browser."],
  },
  "grok-and-grok": {
    lead: "friends",
    intro: "You and a friend can use Grok to name your short film. Save the title on a list so your friend can write a teaser without giving away the ending.",
    mine: {
      title: "The year of the school recital",
      format: "research",
      items: ["What year did we record side B?", "Do we know the day of the show?"],
      prompts: [
        "Help me date a tape marked “Spring 1998 or 1999.” The announcer calls it the tenth recital. The school held one each spring, starting in 1989.",
        "Decide how much of the date to put on the tape. I found a photo from May 9 of that year, but it shows the kids rehearsing for the recital.",
      ],
      result: "Write “Tenth recital, spring 1998” on side B. The first show was in 1989, so the tenth was in 1998. We know the kids rehearsed on May 9, but we don’t know the show date.",
    },
    friends: {
      title: "A film title without spoilers",
      format: "tasks",
      items: ["Write a line for the program", "Pick a title that keeps the secret"],
      prompts: [
        "Write a sentence under 18 words about a pianist who loses a suitcase on the last ferry. Make people curious about what’s inside without telling them.",
        "Choose “The Missing Violin” or “Last Crossing” to go with the line. Keep the violin inside the suitcase a secret until the last scene.",
      ],
      result: "Call it “Last Crossing” to save the violin for the final scene. The program could say “What could make a pianist turn the last ferry around for one lost suitcase?”",
    },
    faq: ["How do I tell which Grok chat a suggestion came from?", "If both chats are yours, label one note “first draft” and the other “second opinion.” If a friend helped, you can each sign your notes or check who connected Grok at the top of the list."],
  },
  "goose-and-wabi": {
    lead: "friends",
    intro: "Ask Goose which pouch fits your recorder. Add the price to your shared list so a friend can see in Wabi how much is left for a battery case.",
    mine: {
      title: "A square cover for our magazine",
      format: "tasks",
      items: ["Pick a photo with room for the title", "Trim the sides to make a square"],
      prompts: [
        "Choose a clear photo with space for a title at the top. Photo 8 is blurry. Photos 9 and 10 are sharp, but 9 has open sky and a hat fills the top of 10.",
        "Make a square from a photo 3,000 pixels wide and 2,000 tall. Keep the face in the center and all the sky above it. How much do I trim from each side?",
      ],
      result: "Pick photo 9. Cut 500 pixels off each side to get a 2,000-pixel square. The face stays in the middle and there’s room in the sky for the title.",
    },
    friends: {
      title: "Packing for our first interview",
      format: "shopping",
      items: ["A padded pouch for the recorder", "A case for six spare batteries"],
      prompts: [
        "Pick a pouch for a 14 cm recorder. We want at least 1 cm to spare inside. The $8 pouch has 14.5 cm of room and the $12 one has 16 cm.",
        "Choose one case for all six batteries. A case for four costs $5 and one for eight costs $7. Keep the pouch and case together under $20.",
      ],
      result: "The $12 pouch gives the recorder 2 cm of extra room. The $7 case holds all six batteries with two spots left. Together they cost $19.",
    },
    faq: ["I’ve set up Goose. Where does my friend find the shopping list in Wabi?", "Once your friend joins the list, they can open Profile in Wabi, then Connectors, Custom MCP and Connect. Have them paste the ShareList server address, leave the optional key blank and tap Continue to sign in."],
  },
  "claude-code-and-perplexity": {
    lead: "mine",
    intro: "Do the credits count toward the film festival’s time limit? Save the rule from Claude Code on your list. Ask Perplexity which versions fit.",
    mine: {
      title: "Five minutes at the film festival",
      format: "research",
      items: ["Does the time limit include the credits?", "How long can my credits run?"],
      prompts: [
        "Help me read the festival rules. The flyer says “five-minute shorts” and the entry form says “up to 300 seconds including credits.” Which rule should I use?",
        "Check three endings for my 289-second film. The credits take 10, 11 or 12 seconds. Tell me which versions I can send in as they are.",
      ],
      result: "Follow the entry form and count the credits. The first two versions run 299 and 300 seconds, so both fit. The last runs 301 seconds and needs to lose a second.",
    },
    friends: {
      title: "Finding the old lake film",
      format: "tasks",
      items: ["Find the film’s new number", "Make the old number work too"],
      prompts: [
        "Find the current number for the lake film. Its shelf card says R7, but the latest note says “We changed R7 to L02 and kept the same reel.”",
        "Help us find the film by either number. It’s the only film we’ve added so far. Tell us what a search for R7, L02 or R70 should show.",
      ],
      result: "File the lake film under L02 and keep R7 as another way to find it. Both numbers should bring up the same film. R70 should bring up nothing.",
    },
    faq: ["Can I check my film in Claude Code if Perplexity can’t save the festival rule?", "Yes. Copy the exact line from the entry form onto the list and say where you found it. Use /mcp in Claude Code to check for ShareList, then ask which versions fit the limit."],
  },
  "devin-and-devin": {
    lead: "friends",
    intro: "Why does the old photo still show up after an edit? Save your clues on a list. You and a friend can each use Devin Desktop to check the fix.",
    mine: {
      title: "Podcast chapters after the first hour",
      format: "tasks",
      items: ["Find the missing hour", "Show when the second hour starts"],
      prompts: [
        "Show why a chapter that starts 1 hour, 1 minute and 5 seconds in looks like it starts near the beginning. The player shows only the minutes and seconds.",
        "Write the chapter times one second before, right at and one second after the first hour. Use two digits each for hours, minutes and seconds.",
      ],
      result: "The player drops the hour and shows 01:05 instead of 01:01:05. With hours back in place, the times around the hour read 00:59:59, 01:00:00 and 01:00:01.",
    },
    friends: {
      title: "Why the old photo keeps showing",
      format: "research",
      items: ["Why does our square photo still look wide?", "Which photo needs a new preview?"],
      prompts: [
        "Explain why the album still shows a wide preview after we trim photo 17 to a square. It saves previews by photo number, and that number hasn’t changed.",
        "Try saving the edit number with the photo number. We’ve edited photos 17 and 18 three times each. If we edit only 17 again, which preview can we keep?",
      ],
      result: "The old preview still matches photo 17’s number. Once we check the edit number too, we’ll make a new preview for photo 17 and keep the one for photo 18.",
    },
    faq: ["Can a friend open the podcast preview I’m using in Devin Desktop?", "If the preview runs only on your computer, you can open it again in a second Devin Desktop session there. For a friend, put the chapter times on the list so they can try them in their own player."],
  },
  "grok-and-hark": {
    lead: "mine",
    intro: "Draft a radio ad in Grok. Ask Hark if the contest deadline sounds clear, then copy the final line to a shared list so the host knows what to read.",
    mine: {
      title: "Friday’s radio giveaway",
      format: "tasks",
      items: ["Tell listeners how to enter", "Make the deadline clear"],
      prompts: [
        "Write a radio announcement under 20 words. To win a record, listeners need to bring a blue ticket to the studio desk by six on Friday.",
        "Read that line as if you’re listening at breakfast. The desk closes at six in the evening. Make sure nobody thinks they’ve missed the deadline.",
      ],
      result: "“Bring your blue ticket to the studio desk by six Friday evening for a chance to win a record.” That clears up which six you mean.",
    },
    friends: {
      title: "A race to catch the train",
      format: "research",
      items: ["Which words will keep viewers guessing?", "What time should the clock show?"],
      prompts: [
        "Pick a line for a silent film just before a baker runs to the station. Which builds suspense, “Ten minutes to catch the train” or “The train is gone”?",
        "Choose a clock showing 11:50 am or 12:10 pm to go with that line. The train leaves at noon. Tell us when to show the clock.",
      ],
      result: "As the baker leaves the shop, show the clock at 11:50 and the words “Ten minutes to catch the train.” Viewers can wonder if the baker will make it.",
    },
    faq: ["Can I set up Hark the way I set up Grok?", "We couldn’t find a place to add ShareList in Hark. Give it just the public announcement and copy the new wording to your list. If Grok doesn’t offer a sign-in, copy its draft by hand too."],
  },
  "copilot-studio-and-zed": {
    lead: "friends",
    intro: "Can the club show a new cut of a film? Save the version that got the director’s OK in Copilot Studio. A friend can check it on your list with Zed Agent.",
    mine: {
      title: "A song for the night shift",
      format: "tasks",
      items: ["Find the song and who it’s for", "Ask the caller what’s missing"],
      prompts: [
        "Tell me what song to play and who it’s for. The caller said “Play Paper Boats for everyone on the night shift.”",
        "The next caller asks for “Something for the night shift, please.” We need a title to play a song. What should we ask and what do we already know?",
      ],
      result: "The first caller wants “Paper Boats” for the night shift. We know who the second song is for, too. Just ask “Which song would you like us to play?”",
    },
    friends: {
      title: "Movie night at the club",
      format: "research",
      items: ["Is the newest film ready to show?", "Does a late reply change the plan?"],
      prompts: [
        "Check if we can show our film. The club only wants the latest version, and the director has to approve it first. She approved version 4 but hasn’t seen 5 yet.",
        "Read a late email that says “Version 4 looks great.” Tell us what we still need from the director before we can show the film.",
      ],
      result: "Hold off on showing the film. The email is about version 4, and the club wants version 5. We need the director to give that one the go-ahead.",
    },
    faq: ["My friend uses Zed Agent. Do we sign in to ShareList the same way?", "In Copilot Studio, check whose account the tool uses before you share a list with it. In Zed, your friend can add a remote server and leave Authorization blank so Zed can ask them to sign in."],
  },
  "hermes-and-kiro": {
    lead: "friends",
    intro: "Save your radio show’s song times from Hermes Agent on a list. Your friend can use Kiro to check which songs played after midnight.",
    mine: {
      title: "Beach photos for the printer",
      format: "research",
      items: ["Do I have both copies of each photo?", "What’s missing now that I found the boat photo?"],
      prompts: [
        "Match each original to its edited copy. I have the original bay and pier photos but only the edited bay and boat photos. Which copies do I need?",
        "I found the original boat photo. Which pairs do I have now, and which edited copy do I still need to find before I print the photos?",
      ],
      result: "At first you were missing the original boat photo and the edited pier photo. Now you have both copies of the bay and boat photos. You still need the edited pier photo.",
    },
    friends: {
      title: "Friday radio after midnight",
      format: "tasks",
      items: ["Put the songs in the order they played", "Fix the date on the last song"],
      prompts: [
        "Put three songs in order for our Friday show. It runs from 11:30 pm to 12:30 am. The songs played at 12:06 am, 11:41 pm and 11:58 pm.",
        "Check the station’s song list. It says all three songs played on Friday. Tell us which date to change and when to switch days on future shows.",
      ],
      result: "The 11:41 pm and 11:58 pm songs played on Friday. Change the 12:06 am song to Saturday. Start a new day at midnight even if the show’s still on.",
    },
    faq: ["Should I send my friend the sign-in link from Hermes Agent to use in Kiro?", "Keep that link to yourself. Your friend can add ShareList in Kiro’s own settings and sign in with their account. Check that you can both see the song list before you fix the dates."],
  },
  "instinct-and-mistral": {
    lead: "friends",
    intro: "Ask Instinct what the host can say while a movie is delayed. Paste it into your list so a friend can use Mistral Vibe to tell the pianist when to play.",
    mine: {
      title: "Three pictures in the photo booth",
      format: "tasks",
      items: ["Tell people to stay for three photos", "Fit the sign on two lines"],
      prompts: [
        "Write a friendly sign for a photo booth. Ask people to look at the camera and stay in the booth until it takes all three pictures.",
        "Shorten the sign to two lines. Each line can hold 20 letters and spaces in all. Make sure people still know how many photos to wait for.",
      ],
      result: "Put “Look at the camera” on the first line and “Stay for 3 photos” on the next. Both fit, and guests know to stay after the first flash.",
    },
    friends: {
      title: "While we wait for the movie",
      format: "tasks",
      items: ["Help the host explain the delay", "Tell the piano player when to start"],
      prompts: [
        "Give our host one friendly sentence to say while we get a silent movie ready. We don’t know how long the delay will be.",
        "Add a note for the piano player to start when the host finishes and stop when the movie title appears. Keep the note out of the host’s speech.",
      ],
      result: "The host can say “Thanks for waiting while we get the movie ready.” Give the piano player a separate note that says “Play from the end of the welcome until the title comes up.”",
    },
    faq: ["Can we still work on the sign if my friend can’t find Add Connector in Mistral Vibe?", "Yes. Copy the wording from Instinct to the list yourself. Your friend can read it in a browser and try it in Vibe while an admin checks the connector settings in Vibe Work."],
  },
  "claude-code-and-opencode": {
    lead: "friends",
    intro: "One caption stays on screen too long. Save the scene times from Claude Code on a shared list so a friend can check when to cut it off in OpenCode.",
    mine: {
      title: "A quiet pause after the interview",
      format: "tasks",
      items: ["Leave a pause at each end", "Save the last word"],
      prompts: [
        "Tell me where to cut a 45-second interview. The guest speaks from 3 seconds in until the 41-second mark. Keep two seconds of quiet on each end.",
        "Try the same edit if the guest finishes at 44.5 seconds. Keep the whole last word. How much quiet can I save at the end, and how much am I short?",
      ],
      result: "The first cut runs from 1 to 43 seconds. For the longer answer, keep everything from 1 to 45 seconds. You’ll have half a second of quiet at the end, 1.5 seconds less than you wanted.",
    },
    friends: {
      title: "Captions for a new scene",
      format: "research",
      items: ["Which words stay on screen too long?", "Will two captions show at once?"],
      prompts: [
        "A new scene starts 8 seconds in. We see “Come in” from 5 to 6.5 seconds and “Who’s there?” from 7 to 8.3. Shorten any caption that runs into the next scene.",
        "Use the new times. “It’s me” starts at 8 seconds, and each caption disappears as soon as it ends. Tell us what the viewer sees right at 8 seconds.",
      ],
      result: "Take 0.3 seconds off “Who’s there?” so it disappears at the scene change. The viewer sees only “It’s me” when the new scene begins.",
    },
    faq: ["Which app needs me to sign in again to see our interview notes?", "Type /mcp in Claude Code and opencode mcp list in OpenCode to check both connections. If OpenCode asks you to sign in, run opencode mcp auth sharelist and choose the list with the interview times."],
  },
  "claude-code-and-copilot-studio": {
    lead: "mine",
    intro: "Two hosts want the same mic. Keep their requests on one list and ask Claude Code if the times fit before you draft a reply in Copilot Studio.",
    mine: {
      title: "Two shows need the same mic",
      format: "research",
      items: ["Can I book Mic A for 3 pm?", "Which mic can I offer instead?"],
      prompts: [
        "Work out when Mic A will be ready for a second show. The first host has it from 1 to 3 pm. We need 15 minutes to check it before we lend it out again.",
        "Write a reply to the host who asked for Mic A at 3 pm. Mic B is free then. Let them know when they can start with each mic.",
      ],
      result: "“We’ll need to check Mic A when it comes back at 3 pm. You can take Mic B at 3 or wait until 3:15 for Mic A. Which works better for you?”",
    },
    friends: {
      title: "Listening to an old tape",
      format: "tasks",
      items: ["Tell a visitor what’s online", "Check the recording before showing Play"],
      prompts: [
        "Answer a visitor who asks “Can I listen to this tape?” Our site has a short description and a picture of the cover. We haven’t copied the sound yet.",
        "Update the reply now that we’ve made a copy but it won’t play. Tell us when it’s safe to put a Play button next to the cover.",
      ],
      result: "“You can see the cover and read about the tape. We’ve made a copy, but we can’t play it yet.” Add the Play button once you’ve listened to a working copy.",
    },
    faq: ["I use Claude Code. Does that give everyone at the studio access to my list?", "No, your sign-in is yours. Before you connect Copilot Studio, check who can use its tools and whose account they use. If you’re unsure, keep the list private and share just the sample mic request."],
  },
  "cursor-and-zed": {
    lead: "friends",
    intro: "What happens if you move a song, hit Undo and move it again? Save the steps from Cursor on a list so a friend can try them in Zed Agent.",
    mine: {
      title: "Choosing photos with the keyboard",
      format: "tasks",
      items: ["Hide the middle photo", "Decide what to select at the end"],
      prompts: [
        "My photos show a cat, a dog and a bird in that order. If I hide the dog, the album should select the next photo. Tell me what I’ll see.",
        "Keep hiding the selected photo. Go back one if there’s no next photo. Which button should I reach with the keyboard when all the photos are hidden?",
      ],
      result: "Hide the dog and the bird is next. Hide the bird and the cat is the only photo left. Once you hide the cat, select “Show hidden photos” so you can get them back.",
    },
    friends: {
      title: "Moving the music in a video",
      format: "research",
      items: ["How far back should Undo take us?", "Can we still redo the old move?"],
      prompts: [
        "We dragged the start of a song from 4 seconds into a video to 9 seconds in. Tell us what one click on Undo should do if the whole drag counts as one move.",
        "After Undo, we moved the song to the 12-second mark. Our editor drops old Redo choices when we make a new edit. Can we still use Redo to get back to 9 seconds?",
      ],
      result: "Undo puts the start of the song back at 4 seconds. Once you move it to 12 seconds, Redo can’t bring back the old move to 9. You’d have to drag it there again.",
    },
    faq: ["Why does my friend see different setup steps in Zed than I see in Cursor?", "The Cursor link opens the server details for you to check. Your friend can open Settings in Zed, choose AI and MCP Servers, then add a remote server. Each of you signs in with your own account."],
  },
  "cline-and-openclaw": {
    lead: "friends",
    intro: "Plan the start of a radio show with Cline. Save the music and countdown on a list so a friend can use OpenClaw to check what listeners will hear.",
    mine: {
      title: "Saving videos after a power cut",
      format: "tasks",
      items: ["Find the videos that still need work", "Check the second video before moving on"],
      prompts: [
        "Help me pick up where I left off. I saved and checked the first video, saved half the second and haven’t started the third. What should I save next?",
        "Say the power goes out again just after I save the second video but before I check it. What should I do before I start the third?",
      ],
      result: "Leave the first video alone. Finish saving the second, then watch it to make sure it plays to the end. If it stops early, save it again before you start the third.",
    },
    friends: {
      title: "Keeping the countdown off the air",
      format: "research",
      items: ["Who should hear the countdown?", "How can our guest hear it too?"],
      prompts: [
        "Plan the sound for our radio show. The host needs to hear the music and the producer counting down. The audience should hear just the music.",
        "Our guest has headphones and needs to hear what the host hears. Explain how to include the guest without putting the countdown on the air.",
      ],
      result: "Play the music for everyone. Send the countdown only to the host’s and guest’s headphones. If you add it to the music itself, the audience will hear it too.",
    },
    faq: ["Where do we sign in to see the list of finished videos?", "In Cline, open Configure for the ShareList server and look for Authenticate. In OpenClaw, look under Settings and MCP for OAuth, the sign-in option. If you share OpenClaw, set up separate accounts first."],
  },
  "chatgpt-and-claude-code": {
    lead: "mine",
    intro: "Save a quote from ChatGPT on your shared list. Ask Claude Code how to keep it in one spreadsheet cell, even if there’s a comma in the middle.",
    mine: {
      title: "An interview in a spreadsheet",
      format: "tasks",
      items: ["Put Jo’s words beside her name", "Keep the comma in the quote"],
      prompts: [
        "Make a sample spreadsheet row with Jo’s name in the first box and her words in the next. She said “Wait, he said ‘go’ twice.” Keep the comma and quotes.",
        "A comma starts a new column when I open this file. Show how to use double quotes to keep Jo’s words together. What should the row look like?",
      ],
      result: "Save the row as Jo,\"Wait, he said ‘go’ twice.\" The double quotes keep the whole sentence in the second column, even with the comma.",
    },
    friends: {
      title: "Who worked on our garden film?",
      format: "research",
      items: ["Did anyone do two jobs?", "Can we fit all the credits on two lines?"],
      prompts: [
        "Check the notes from our film. Lee ran the camera, Kit took care of sound and Lee edited the film. Tell us which jobs to list for each person.",
        "Write two short lines for the end of the film. Give each person one line and check that you’ve included all three jobs.",
      ],
      result: "Give Lee the first line, “Lee, camera and editing.” Put “Kit, sound” on the second. That way everyone gets credit for all their work.",
    },
    faq: ["I’ve added ShareList to ChatGPT. How do I check if Claude Code can see Jo’s line?", "Try /mcp in Claude Code. If ShareList is missing, add it as an HTTP server and sign in. Ask Claude Code to read the sample line back to you before you try a full interview."],
  },
  "jetbrains-and-perplexity": {
    lead: "friends",
    intro: "Copy your sound check notes from JetBrains AI Assistant to a list. A friend can use Perplexity to check which side of the recording has the singer.",
    mine: {
      title: "Two cameras at the same concert",
      format: "research",
      items: ["How do I line up the first clap?", "Will the last clap line up too?"],
      prompts: [
        "A clap shows up 12 seconds into the video from camera A and 15 seconds into the one from camera B. Tell me how far to move B so the claps match.",
        "Try the same change on a clap near the end. It came 612 seconds into A and 616 seconds into B. Tell me if I need to adjust one video again.",
      ],
      result: "Move B three seconds earlier to line up the first clap. The last one now falls at 613 seconds in B and 612 in A. B still needs to come in one second earlier at the end.",
    },
    friends: {
      title: "The singer in the right ear",
      format: "tasks",
      items: ["Find the singer in the first recording", "Listen for the singer on the next song"],
      prompts: [
        "Help us label a concert recording. We usually hear the singer on the left. At this sound check, we heard guitar on the left and singing on the right.",
        "In a second recording we hear the singer testing the mic on the left and nothing on the right. Tell us which label we can use and what we still need to hear.",
      ],
      result: "On the first recording, label the right side “Voice” and the left “Guitar.” On the second, the voice is on the left. Listen for the guitar before you label the other side.",
    },
    faq: ["Can I share the clap times from Perplexity with JetBrains AI Assistant?", "Yes. Copy the times for each camera into JetBrains AI Assistant and add the answer to the list yourself. We couldn’t confirm that its settings let you sign in to a private ShareList."],
  },
  "codex-and-goose": {
    lead: "friends",
    intro: "Printing a booklet? Ask Codex which pages go together. Save the order on a list so a friend can use Goose to check where the big photo goes.",
    mine: {
      title: "Recordings in the wrong order",
      format: "tasks",
      items: ["Sort the files by recording number", "Keep both copies of take two"],
      prompts: [
        "Put take10.wav, take2.wav and take1.wav in the order we recorded them. Explain how to use the numbers so take 10 plays after take 2.",
        "Add take02.wav to the same folder. Keep both recordings of take 2 and play the file with the shorter name first. Show the whole order.",
      ],
      result: "Go by the number after “take.” Play take1.wav, take2.wav, take02.wav and then take10.wav. You’ll hear both recordings of take 2 before take 10.",
    },
    friends: {
      title: "A photo across two pages",
      format: "research",
      items: ["Which pages go on the cover sheet?", "Where should we print the wide photo?"],
      prompts: [
        "We’re folding two sheets in half to make an eight-page photo book. The covers are pages 1 and 8. Tell us which pages go on the back of that same sheet.",
        "Put the four pages left on the inside sheet. Which two face each other in the center so we can print one wide photo? Which two go on the other side?",
      ],
      result: "Print pages 8 and 1 on the outside and 2 and 7 on the back of that sheet. On the other sheet, the photo goes across pages 4 and 5, with pages 6 and 3 on the back.",
    },
    faq: ["If I pick my list in Codex, will Goose open the same one?", "The Add to Goose link opens the setup screen. You’ll still need to sign in and pick your list. If Goose can’t sign in, you can copy the recording order to ShareList in your browser."],
  },
  "codex-and-opencode": {
    lead: "friends",
    intro: "What if a radio host taps Play twice? Ask Codex when the jingle should start. Save the times on a list for a friend to check in OpenCode.",
    mine: {
      title: "A 30-second movie trailer",
      format: "research",
      items: ["How long is the trailer so far?", "Can we fit the title at the end?"],
      prompts: [
        "Add up three video clips that last 9, 12 and 8 seconds. Each clip starts to fade into the next one a second before it ends. Count each overlap just once.",
        "Add four seconds at the end for the movie title. It starts after the last clip ends. How little can I cut from the middle clip to fit everything in 30 seconds?",
      ],
      result: "The clips add up to 29 seconds, but the two fades bring that down to 27. The title puts you at 31. Take one second off the middle clip to hit 30.",
    },
    friends: {
      title: "Playing a radio jingle twice",
      format: "tasks",
      items: ["Check what extra taps do", "Try again as the music ends"],
      prompts: [
        "A button in our radio studio plays a two-second tune. It ignores taps while the tune plays. Tell us what we’ll hear if we press it at 0, 0.1 and 1.9 seconds.",
        "Add one more tap right at 2 seconds. The button works again as soon as the tune ends. How many times do we hear the tune, and when does it stop?",
      ],
      result: "The first press plays the tune for two seconds. Both taps during the tune do nothing. The tap at 2 seconds plays it a second time, so the music stops at 4 seconds.",
    },
    faq: ["How do we find the trailer list on two different computers?", "In Codex, run codex mcp login sharelist and pick the trailer list. Your friend can check OpenCode with opencode mcp list. If it needs a sign-in, they can run opencode mcp auth sharelist."],
  },
  "codex-and-github-copilot": {
    lead: "friends",
    intro: "Plan a slideshow without a timer in Codex. Share the steps on a list so a friend can check the photo order in GitHub Copilot in VS Code.",
    mine: {
      title: "Skipping ahead in a podcast",
      format: "tasks",
      items: ["Find the spot I tapped", "Explain why the podcast paused"],
      prompts: [
        "I tapped three quarters of the way along a 200-second podcast. Tell me the time I picked in minutes and seconds. Only the first 40 seconds have loaded.",
        "Write a short message for the wait while the podcast loads the part I picked. Tell me where it should start playing when it’s ready.",
      ],
      result: "You tapped 2 minutes and 30 seconds into the show, well past the first 40 seconds. Show “Loading 2:30” while you wait, then start the podcast at 2:30.",
    },
    friends: {
      title: "A slideshow at your own pace",
      format: "research",
      items: ["Can visitors stop the photos from moving?", "Can they still see every photo?"],
      prompts: [
        "Our gallery slides to a new photo every six seconds. Suggest a way for visitors to turn off the movement and choose when to see the next photo.",
        "Try it with a beach, a boat and a sunset in order. Start on the beach, wait 12 seconds, then tap Next twice and Back once. What shows at each step?",
      ],
      result: "Turn off the timer and let visitors switch photos without the sliding effect. The beach stays up for all 12 seconds. The buttons show the boat, the sunset and then the boat again.",
    },
    faq: ["Should my friend save their ShareList settings in the podcast project?", "When your friend adds ShareList for GitHub Copilot in VS Code, they can choose personal settings. Just share the podcast times on the list. You can sign in to Codex on your own computer to check them."],
  },
  "jetbrains-and-kiro": {
    lead: "friends",
    intro: "Ask JetBrains AI Assistant to write a sign for your meeting spot. Copy the words to a shared list so a friend can make them fit a smaller sign in Kiro.",
    mine: {
      title: "Finding photos from the café",
      format: "tasks",
      items: ["Search for cafe without the accent", "Keep the original titles on the prints"],
      prompts: [
        "Tell me which photos a search for “cafe” should find. Ignore accents and capital letters. Try “Café at Dawn”, “CAFE WINDOW” and “Cave Entrance” as titles.",
        "I want to print the photos you found. Give me the exact title for each print, with all the accents and capital letters I used when I named the photos.",
      ],
      result: "The search finds both café photos. Print “Café at Dawn” and “CAFE WINDOW” just as you wrote them. “Cave Entrance” stays out of the pile.",
    },
    friends: {
      title: "A meeting spot on a small sign",
      format: "research",
      items: ["Where should we start the second line?", "Can we fit the message on a smaller sign?"],
      prompts: [
        "Fit “Meet me by the old bridge” on two lines. We can use 14 letters and spaces per line. Keep “the old bridge” together.",
        "Try that message with just 12 letters and spaces per line. Shorten it if you need to, but make sure our friends know which bridge we mean.",
      ],
      result: "Put “Meet me by” above “the old bridge” on the big sign. The second line takes 14 characters. For the small sign, put “Meet at the” above “old bridge”.",
    },
    faq: ["Can my friend try the café search in Kiro without my photo album?", "Yes. Copy just the three sample titles into your list so your friend can try them in Kiro. Add your own result by hand since we couldn’t verify private list access in JetBrains AI Assistant."],
  },
} satisfies PairBatch;
