import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "github-copilot-and-grok-bot": {
    lead: "mine",
    intro: "Save the song order from GitHub Copilot in VS Code on a shared list. Ask Grok Bot how to cut the first song and still play it at the end.",
    mine: {
      title: "Keep the last song",
      format: "tasks",
      items: ["Number the songs in order", "Cut just the first song"],
      prompts: [
        "Our band plays Ash, then Kite, then Ash again. Number the songs so we can tell the two copies of Ash apart.",
        "We’re short on time. Use those numbers to cut the first song. Show what’s left and explain what would go wrong if we cut every song called Ash.",
      ],
      result: "Ash is first and third, with Kite in the middle. Cut number 1 and we’ll play Kite, then Ash. Cutting by name would take out the last song too.",
    },
    friends: {
      title: "Between acts at the open mic",
      format: "tasks",
      items: ["Write a note for the stage crew", "Fit the note on a small card"],
      prompts: [
        "Tell the crew what to do when Fern finishes playing piano. They need to move the bench offstage and put out two stools for Cedar.",
        "Shorten the crew note to two lines of up to 24 characters each, including spaces. Keep both names and the number of stools.",
      ],
      result: "Use “After Fern, remove bench” on the first line. Put “Two stools for Cedar” on the second so the crew knows what to bring out.",
    },
    faq: ["Can my friend use the VS Code link to get the stage notes in Grok Bot?", "That link is for GitHub Copilot in VS Code. Your friend can open the list in a browser or try Connect apps in Grok Bot on their computer. If sign-in fails, they can paste the short note into ShareList themselves."],
  },
  "gemini-and-instinct": {
    lead: "mine",
    intro: "A Friday show starts after midnight. Save the date from Gemini CLI on your list, then ask Instinct for a short reminder and paste it back.",
    mine: {
      title: "A show after midnight",
      format: "tasks",
      items: ["Pick the right day on the calendar", "Write a reminder for my phone"],
      prompts: [
        "The club calls this a Friday night show, but the band starts 45 minutes after Friday ends. Tell me which day and time to put on my calendar.",
        "Use that day and time in a reminder under 50 characters. Mention Friday night too, so I can match it to my ticket.",
      ],
      result: "Put the show on Saturday at 12:45 am. The reminder can say “Saturday 12:45 am, Friday night show.”",
    },
    friends: {
      title: "Find the right practice room",
      format: "tasks",
      items: ["Choose a room for each group", "Make a sign for the hallway"],
      prompts: [
        "Find rooms for two singers with no microphones and a band with electric guitars. Pine is for music without speakers. Elm has guitar amps.",
        "Write one line for the hall sign using the rooms you picked. Pine is on the left and Elm is on the right. Tell each group which way to go.",
      ],
      result: "The singers can use Pine and the band can use Elm. Put up a sign that says “Singers, turn left for Pine. Band, turn right for Elm.”",
    },
    faq: ["Can Instinct add the reminder straight to my list?", "We couldn’t verify that Instinct can open a private ShareList. Paste just the public show time into Instinct, check the day against the Gemini CLI answer and copy the reminder back to the list."],
  },
  "codex-and-gemini": {
    lead: "mine",
    intro: "Use Codex to put songs from two CDs in order. Save that order on one list so you can ask Gemini CLI where to put a song with no track number.",
    mine: {
      title: "Two CDs in one playlist",
      format: "tasks",
      items: ["Put the numbered songs in order", "Find a spot for the bonus song"],
      prompts: [
        "I saved tracks 10 and 2 from the first CD and track 1 from the second. Put the songs in the order I’d hear them if I played the CDs back to back.",
        "Add a bonus song from the first CD to that playlist. It has no track number and belongs after the other songs from the same CD. Give me the full order.",
      ],
      result: "Play track 2 and then track 10 from the first CD. The bonus song goes next, just before track 1 from the second CD.",
    },
    friends: {
      title: "Share a keyboard sound",
      format: "research",
      items: ["Which settings should I send my friend?", "How loud will it be on their keyboard?"],
      prompts: [
        "My keyboard has three knobs. Tone is at 7, echo at 3 and volume at 9. Tell me which numbers to share so a friend can copy the sound and pick their own volume.",
        "My friend’s three knobs all start at 2. Show where each knob will be after they copy just the settings I sent. Give the final volume as a number.",
      ],
      result: "Send tone 7 and echo 3. Your friend can set those two knobs to match yours and leave the volume at 2.",
    },
    faq: ["Why can I open the playlist in Codex but not in Gemini CLI?", "The two apps need separate sign-ins. In Gemini CLI, run /mcp auth sharelist and choose the same list you used in Codex. If sign-in doesn’t open, paste the song order into Gemini CLI yourself."],
  },
  "mistral-and-openclaw": {
    lead: "mine",
    intro: "Put a band practice plan from Mistral Vibe on your list. Use OpenClaw to find time for a duet after the drummer has to leave.",
    mine: {
      title: "When the drummer leaves early",
      format: "research",
      items: ["When can all three of us play?", "Can two of us stay for a duet?"],
      prompts: [
        "Find a time when the whole band is free tonight. The guitarist can play from 6 to 8, the drummer from 6:30 to 7:15 and the bass player from 6:45 to 8.",
        "Use that time for a 10-minute warmup and a 20-minute song. Find the first 15 minutes after that when the guitarist and bass player can play together.",
      ],
      result: "All three can play from 6:45 to 7:15 pm. That’s enough for the warmup and song. The guitarist and bass player can stay for a duet from 7:15 to 7:30.",
    },
    friends: {
      title: "A used record for sale",
      format: "tasks",
      items: ["Check the record and its cover", "Fix the note for shoppers"],
      prompts: [
        "Write down what we know about a used record. The paper cover has a tear along one edge. We can’t see any scratches on the record, but we haven’t played it.",
        "Check the seller’s note “Plays perfectly, cover in great shape” against those details. Write a short, honest note for someone who might buy it.",
      ],
      result: "We can’t say how it sounds, and the cover is torn. Try “Tear along one edge of the cover. No scratches in sight, but we haven’t played the record yet.”",
    },
    faq: ["We share a computer. Whose OpenClaw account should we use?", "Set up a separate OpenClaw account for each of you before you connect a private list. Check your name when you sign in. If you can’t connect Mistral Vibe at work, paste the practice times into ShareList yourself."],
  },
  "chatgpt-and-cursor": {
    lead: "mine",
    intro: "Save the T-shirt sizes you have left on a shared list. Use ChatGPT to plan what fans see and Cursor to check what happens when a size sells out.",
    mine: {
      title: "The last two large shirts",
      format: "tasks",
      items: ["Show which sizes fans can buy", "Update the page when large sells out"],
      prompts: [
        "Our band has three small shirts, no mediums and two large shirts. Tell me which sizes fans can pick on the shop page. Show all three sizes, even if sold out.",
        "A fan picks large, but someone else buys the last two before the fan pays. Explain what to show by each size and when the fan can use the Buy button again.",
      ],
      result: "Fans can pick small or large at first. When the last large sells, mark medium and large as sold out. Clear the fan’s choice so they have to pick small before they can buy.",
    },
    friends: {
      title: "A break to thank the helpers",
      format: "research",
      items: ["Can we switch guitars just once?", "When should the host take the mic?"],
      prompts: [
        "We play Rush and Gold on electric guitar and Nest and Mist on acoustic. Start with Rush and end with Mist. Put the songs in order with one guitar change.",
        "Fit a 40-second thank-you to volunteers into the minute it takes to switch guitars. Tell the host which songs come just before and after the break.",
      ],
      result: "Play Rush, Gold, Nest and Mist. The host can thank everyone between Gold and Nest while the guitarist swaps guitars. That leaves 20 seconds to spare.",
    },
    faq: ["Can a friend check my Cursor shop page from ChatGPT?", "Put the shirt counts and the words on each button in ShareList. Your friend can ask ChatGPT which sizes should still be for sale. To check the actual page, they’ll also need a link they can open."],
  },
  "goose-and-grok-bot": {
    lead: "mine",
    intro: "Ask Goose how to name your old tape recordings and save the names on a list. Use Grok Bot to name a second copy so you don’t lose the first.",
    mine: {
      title: "Save both sides of a tape",
      format: "tasks",
      items: ["Name the files for sides A and B", "Keep a second copy of side A"],
      prompts: [
        "I copied both sides of tape 7 to my computer. Name each file with the word Tape, a two-digit number, a dash and the side letter. End each name with .wav.",
        "I recorded side A again. Keep the two names you chose. Add a name for the new recording with “take2” just before .wav so I can tell the copies apart.",
      ],
      result: "Call the first two files Tape07-A.wav and Tape07-B.wav. Save the new one as Tape07-A-take2.wav so the old copy of side A stays put.",
    },
    friends: {
      title: "A cart for the street concert",
      format: "shopping",
      items: ["Folding cart for the guitar amp", "Rain cover that fits the cart"],
      prompts: [
        "Our guitar amp is 44 cm wide. Both carts are deep enough. Pick one that’s wide enough too. The 40 cm cart costs $25 and the 48 cm cart costs $31.",
        "Pick a cover at least 4 cm wider than the cart you chose. A 50 cm cover costs $9 and a 55 cm one costs $12. Tell us what we’ll spend in all.",
      ],
      result: "Get the 48 cm cart for $31. The cover needs to be at least 52 cm wide, so choose the 55 cm one for $12. That’s $43 in all.",
    },
    faq: ["Can I use the Goose setup link for Grok Bot too?", "The Goose link opens a setup screen in Goose Desktop. In Grok Bot, try Connect apps and Add a custom connector. If you can’t save the file names from either app, paste them into the list yourself."],
  },
  "grok-and-hermes": {
    lead: "mine",
    intro: "Save two studio prices from Grok on a shared list. Ask Hermes Agent which room costs less once you count the time it takes to pack up.",
    mine: {
      title: "Book a room for band practice",
      format: "research",
      items: ["Which room costs less for 90 minutes?", "Will we pay more if we pack up inside?"],
      prompts: [
        "Price a 90-minute practice starting at 8 pm. Oak costs $14 for each half hour, even if we use only part of it. Bell costs $48 if we leave by 10 pm.",
        "Add 20 minutes in the same room to pack up our gear after practice. Work out when we’ll leave and how much we’ll save by picking the cheaper room.",
      ],
      result: "Oak costs $42 for practice alone and Bell costs $48. Packing up keeps us there until 9:50 pm, so Oak goes up to $56. Bell saves us $8.",
    },
    friends: {
      title: "Trading records with friends",
      format: "tasks",
      items: ["Match each record to a friend", "Check the trade when a record is missing"],
      prompts: [
        "Bea has the album Moss and wants Sun. Lee has Sun and wants Rain. Jo has Rain and wants Moss. Tell each friend who gets their record.",
        "Jo opens the cover of Rain and finds it empty. Check whether any two friends can still trade and both get the album they wanted.",
      ],
      result: "Bea gives Moss to Jo, Lee gives Sun to Bea and Jo gives Rain to Lee. Without Rain, Lee gets nothing. Bea and Jo can’t trade either, since Jo doesn’t have Sun.",
    },
    faq: ["Can I send my friend my sign-in link to check the studio prices?", "Keep your sign-in link private. Invite your friend to the list so they can sign in from their own Hermes Agent account. If Grok doesn’t let you sign in, copy the prices into the list yourself."],
  },
  "chatgpt-and-chatgpt": {
    lead: "friends",
    intro: "You and a friend can use separate ChatGPT chats to plan a duet. Save the notes on one list so you both know when to come back in after a pause.",
    mine: {
      title: "Piano practice before work",
      format: "tasks",
      items: ["Plan half an hour at the piano", "Shorten practice for a busy morning"],
      prompts: [
        "I have 30 minutes to play piano. Give me 5 minutes to warm up and 10 to practice with just my left hand. How long can I play with both hands?",
        "Cut that plan to 18 minutes. Keep all 10 minutes for my left hand and warm up for only 3. Show me how to spend the full 18 minutes.",
      ],
      result: "On a normal morning you get 15 minutes with both hands. On a busy day, warm up for 3 minutes, play with your left hand for 10 and use both hands for the last 5.",
    },
    friends: {
      title: "A pause in our duet",
      format: "tasks",
      items: ["Mark where the singer takes a breath", "Tell the pianist when to play again"],
      prompts: [
        "Write a note for the singer. Count from one to four, hold “home” through beat three, breathe on four and sing “again” on the next beat one.",
        "Turn the singer’s note into a short tip for the pianist. Stay quiet while the singer breathes. Name the word and beat where the piano comes back in.",
      ],
      result: "Hold “home” through beat three. Both of you rest on four so the singer can breathe. The piano comes back in on beat one, right as the singer starts “again.”",
    },
    faq: ["Do I need a second ChatGPT account to try a shorter plan?", "No. In a new ChatGPT chat, ask for the practice plan you saved on the list. For a duet, each player can connect their own ChatGPT account to the same list and add notes there."],
  },
  "openclaw-and-zed": {
    lead: "mine",
    intro: "After you trim a concert video, put the new song times from OpenClaw on your list. Ask Zed Agent to spot links to parts you cut.",
    mine: {
      title: "Song times in a concert video",
      format: "tasks",
      items: ["Update the two song times", "Check the opening welcome"],
      prompts: [
        "Two songs start 35 seconds and 80 seconds into a concert video. I cut the first 12 seconds. Give me the new start time for each song in seconds.",
        "The old video had a link to a welcome at 8 seconds. Should I keep that link after the cut? List just the times people can still jump to in the shorter video.",
      ],
      result: "The songs now start at 23 and 68 seconds. Keep those two links and drop the welcome, since it was in the first 12 seconds.",
    },
    friends: {
      title: "One keyboard stand for two rooms",
      format: "research",
      items: ["Do the two groups need the stand at once?", "How much time will the second group have?"],
      prompts: [
        "The first group has the keyboard stand in Room A from 3 to 4 pm. The group in Room B wants it from 4 to 5 pm. Check if the times overlap.",
        "It takes 10 minutes to carry the stand over once the first group is done. Can the second group fit in 40 minutes of practice by 5 pm? Give start and end times.",
      ],
      result: "The first group finishes at 4 pm, just as the next booking starts. After the move, the second group can practice from 4:10 to 4:50 and still have 10 minutes left.",
    },
    faq: ["Does Zed Agent need my OpenClaw password to check the song times?", "Keep your password private. Leave the Authorization box blank when you add ShareList in Zed so it can ask you to sign in. If that doesn’t work, paste the times into Zed Agent and add the answer yourself."],
  },
  "claude-code-and-gemini": {
    lead: "friends",
    intro: "Put a concert poster draft from Claude Code on a list. Your friend can use Gemini CLI to check who plays first, even if the poster lists them last.",
    mine: {
      title: "Repeat a tricky part of a song",
      format: "tasks",
      items: ["Pick the beats to repeat", "Check where the music starts again"],
      prompts: [
        "I want my music app to repeat a short part of a song while I practice. Start at beat 5 and stop just before beat 9. List the beats I’ll hear once through.",
        "Use that part of the song to show what happens when it repeats. Give the last beat I hear and the next two beats. Tell me if I’ll hear beat 9.",
      ],
      result: "You’ll hear beats 5, 6, 7 and 8. The music jumps from 8 back to 5, then plays 6. You won’t hear beat 9 while that part repeats.",
    },
    friends: {
      title: "Who plays first tonight?",
      format: "tasks",
      items: ["Choose the order for the poster", "Make a schedule for the stage crew"],
      prompts: [
        "North is the main act at 9 pm and South opens at 8 pm. Write two lines for a poster with the main act at the top. Include both times.",
        "Use the poster to make a schedule in the order the bands play. Tell the crew why they should set up for the second name on the poster first.",
      ],
      result: "Put North at 9 pm above South at 8 pm on the poster. The crew should set up for South first because they play at 8, an hour before North.",
    },
    faq: ["Can I sign in to Gemini CLI from Claude Code?", "Each app has its own sign-in. Use /mcp in Claude Code to check for ShareList. In Gemini CLI, run /mcp auth sharelist and look for the same list before you check the poster."],
  },
  "instinct-and-zed": {
    lead: "mine",
    intro: "Ask Instinct to shorten a festival sign. Paste the words into your list, then use Zed Agent to see if they fit on a phone map.",
    mine: {
      title: "Find the stage on a phone map",
      format: "tasks",
      items: ["Write short directions to Reed Stage", "Fit the directions on two lines"],
      prompts: [
        "Reed Stage is just past the fountain. Write directions in six words or fewer for the festival map. Include the full stage name.",
        "Fit those directions on two lines of up to 18 characters each, counting spaces. Keep the stage name on one line and mention the fountain.",
      ],
      result: "Put “Reed Stage” on the first line and “Past the fountain” on the second. Even the longer line fits with one space to spare.",
    },
    friends: {
      title: "Who sings next at karaoke?",
      format: "tasks",
      items: ["Show who’s singing and who’s next", "Invite someone to take the next turn"],
      prompts: [
        "Write two short lines for a karaoke screen. Sky is singing now and Ray is next. Give each singer a line.",
        "Update the screen when Ray starts singing and no one else is waiting. Use the second line to invite people to sign up.",
      ],
      result: "Start with “Sky is singing” above “Ray is next.” When Ray starts, change the lines to “Ray is singing” and “Sign up for the next song.”",
    },
    faq: ["How can my friend check the map in Instinct if I’m using Zed Agent?", "Copy the public directions and line limit from the task for your friend. They can paste both into Instinct and add the short version back to the list by hand. We haven’t verified private list access in Instinct."],
  },
  "claude-and-gemini": {
    lead: "mine",
    intro: "Ask Claude how to list both singers on a song. Save the wording on your list and use Gemini CLI to check if fans can find it by either name.",
    mine: {
      title: "Find a song by either singer",
      format: "tasks",
      items: ["Give both singers credit", "Check a search for each name"],
      prompts: [
        "Meadow sings the lead on a song called Drift. Ink is the guest singer. Write the artist line with Meadow first and use the word “featuring” before the guest.",
        "Keep that line on the song page. Tell me which two names to save as artists so a search for either singer will find the song. Give the result for each search.",
      ],
      result: "Show “Meadow featuring Ink” on the song page. Save Meadow and Ink as two artists. Fans who search for Meadow or for Ink should both find Drift.",
    },
    friends: {
      title: "Music folders for the choir",
      format: "shopping",
      items: ["Folders for 18 singers and two extras", "Tabs to mark each song"],
      prompts: [
        "We need one music folder for each of 18 singers, plus two spares. Folders come in packs of eight. Tell me how many packs we need and how many folders are left.",
        "Put three tabs in every singer’s folder and in the two spares. Leave the other folders empty. How many strips of 12 tabs should my friend pick up?",
      ],
      result: "Buy three packs for 24 folders. Five strips give you 60 tabs for the 20 folders you need. Put the other four folders away for later.",
    },
    faq: ["My friend uses Gemini in a browser. Can they check the artist names?", "Yes. They can paste the sample artist line from Claude into their chat and add their answer to the list by hand. The sign-in steps here are for Gemini CLI, which runs in a terminal."],
  },
  "cursor-and-perplexity": {
    lead: "mine",
    intro: "Save the club’s last entry time from Cursor on a list. Ask Perplexity what the event page should say after the doors close but before the band plays.",
    mine: {
      title: "Too late to get into the show?",
      format: "research",
      items: ["When does the club stop letting people in?", "What should the page say at 8:40 pm?"],
      prompts: [
        "The flyer says “Doors at 7 pm, band at 9 pm.” The ticket desk says “No entry after 8:30 pm.” Find the last time I can get in and tell me which notice says so.",
        "Use that rule to write a short message for someone looking at the event page at 8:40 pm. Say if they can still get in and when the band starts.",
      ],
      result: "The ticket desk says you can get in until 8:30 pm. At 8:40, show “Doors are closed for the night. The band starts at 9 pm.”",
    },
    friends: {
      title: "Which album comes with the booklet?",
      format: "tasks",
      items: ["Check what each album includes", "Fix the two download buttons"],
      prompts: [
        "The shop says both versions include a booklet. The regular album has just the songs. The deluxe album has the songs and a digital booklet. Find the mistake.",
        "Write a short label for each download button. Use the album details you checked so fans can tell which one includes the booklet before they buy.",
      ],
      result: "The shop promises a booklet with the regular album by mistake. Label the buttons “Regular album only” and “Deluxe album with booklet.”",
    },
    faq: ["How can someone using Cursor check the time I found in Perplexity?", "Put the ticket desk’s exact words and a link to the notice next to the time on your list. If Perplexity can’t save them, paste them in yourself. Your friend can check the page against that note in Cursor."],
  },
  "perplexity-and-perplexity": {
    lead: "mine",
    intro: "Save a workshop date from one Perplexity chat on a list. In a new chat, check the latest notice so you know which day to go and where to meet.",
    mine: {
      title: "A new date for songwriting class",
      format: "research",
      items: ["Which date should I put on my calendar?", "Are we still in the same room?"],
      prompts: [
        "The first notice says songwriting class is June 8 in Studio W. The teacher just wrote “Moved from June 8 to June 15.” Which day should I plan for?",
        "The teacher added “Same building, Studio E this time.” Use the new date and room to write a calendar entry. Tell me what to cross out on the old notice.",
      ],
      result: "Put “Songwriting class, June 15, Studio E” on your calendar. Cross out June 8 and Studio W on the first notice.",
    },
    friends: {
      title: "Record two singers together",
      format: "research",
      items: ["How much is a second microphone?", "What will we pay for a stand too?"],
      prompts: [
        "Two singers each need a microphone. The studio says “One mic comes with the room. A second mic is $6 per visit.” How much extra will we pay for one visit?",
        "The room comes with just one stand. Each singer needs one and extra stands cost $3 each. Add the cost of the stand we need to the microphone charge.",
      ],
      result: "The second microphone costs $6. One extra stand adds $3, so plan on paying $9 on top of the room price for the two of you.",
    },
    faq: ["How do we tell which Perplexity answer came from which notice?", "For two chats of your own, label the notes “First flyer” and “Teacher’s update.” When you work with a friend, each of you can paste the line you found into the list under your own name."],
  },
  "copilot-studio-and-gemini": {
    lead: "mine",
    intro: "Put a draft reply from Copilot Studio on a shared list. Ask Gemini CLI to check if it tells a musician exactly what they still need to return.",
    mine: {
      title: "Returning a borrowed ukulele",
      format: "tasks",
      items: ["Explain what to bring back", "Check two returns at the desk"],
      prompts: [
        "Write a short reminder for someone who borrowed a ukulele. Everyone gets a bag with it. Some people borrow a tuner too. Ask for just the things they took home.",
        "Each player returned only a ukulele and a bag. Jo borrowed a tuner too and Kit didn’t. Use the rule to tell each one if they need to bring anything else.",
      ],
      result: "Jo still owes the tuner, so say “Thanks for the ukulele and bag. Please bring the tuner back too.” Tell Kit “Thanks, you’ve returned everything.”",
    },
    friends: {
      title: "A song request on the radio",
      format: "research",
      items: ["Which listener’s message can we read aloud?", "How should we introduce the other song?"],
      prompts: [
        "The host needs a yes to read a listener’s message on air. The request for Spark says yes and the one for Harbor leaves it blank. Which message can we read?",
        "We can play both songs. Write a short line to introduce the song that came without a yes. Use only the title and leave the listener’s message out.",
      ],
      result: "Read the message that came with Spark. For the other song, just say “Up next is Harbor.”",
    },
    faq: ["Should I share my Gemini CLI sign-in with the team using Copilot Studio?", "Keep your Gemini CLI sign-in private. Before you connect a Copilot Studio agent, check who can use it and whose account it uses. If you’re unsure, stick to the sample returns and copy the replies yourself."],
  },
  "cursor-and-github-copilot": {
    lead: "mine",
    intro: "Save a music app shortcut from Cursor on your list. Ask GitHub Copilot in VS Code how to type a song title without pausing the music.",
    mine: {
      title: "Type while the music plays",
      format: "tasks",
      items: ["Use the space bar to play and pause", "Type a space in a song title"],
      prompts: [
        "Our music app uses the space bar to play and pause songs. Explain what one press should do if the song is playing and what it should do if the song is paused.",
        "Now I’m typing “Paper Moon” in the song title box while music plays. Tell me what the space bar should do between the words and whether the music should stop.",
      ],
      result: "Pressing the space bar normally pauses a song or starts it again. While you type, it puts a space between Paper and Moon and the music keeps playing.",
    },
    friends: {
      title: "Undo a change to a recording",
      format: "tasks",
      items: ["Adjust the echo on two songs", "Undo the last change only"],
      prompts: [
        "The echo on Glass started at 2 and the echo on Rust started at 5. I turned Glass up to 4, then opened Rust and turned it up to 8. List both changes.",
        "I hit Undo once, which takes back just the last change to the echo. Tell me the echo level for each song now and which song I’m still working on.",
      ],
      result: "Glass went from 2 to 4 and Rust went from 5 to 8. One tap on Undo puts Rust back at 5. Glass stays at 4 and Rust is still open.",
    },
    faq: ["Which setup link should I open if I use both editors?", "Choose Add to Cursor for Cursor and Add to VS Code for GitHub Copilot. Check the ShareList address in each app. If both ask you to sign in, pick the same list each time."],
  },
  "claude-and-muse": {
    lead: "mine",
    intro: "Save an album cover idea from Claude on a shared list. Ask Muse how to keep the title in a square preview and paste the tip back yourself.",
    mine: {
      title: "An album cover that fits",
      format: "tasks",
      items: ["Describe the wide album cover", "Keep the title in the square preview"],
      prompts: [
        "Describe a wide album cover in one sentence. It’s three times as wide as it is tall. Put a small moon in the center and the title Tide near the far right edge.",
        "A phone shows only the middle third of that cover as a square. Explain what gets cut off and where to put the title so we can still see it and the moon.",
      ],
      result: "The wide cover has a moon in the middle and Tide on the right. The square cuts off the title. Move Tide just below the moon so both fit on the phone.",
    },
    friends: {
      title: "Introduce a band on the radio",
      format: "tasks",
      items: ["Introduce Vela’s first song", "Show how to say the band’s name"],
      prompts: [
        "Introduce a band called Vela and their first song, Blue Room, in fewer than 14 words. End the line with the song title.",
        "Keep that line as it is. Give the host a separate note on how to say Vela. It sounds like “Vay-lah” with the first part said a little louder.",
      ],
      result: "The host can read “Here’s Vela with their first song, Blue Room.” Put “VAY-lah” on a separate line so the host knows how to say the name.",
    },
    faq: ["Do I have to give Muse the artwork from my Claude chat?", "No. Paste the made-up description of the moon and title into Muse and keep your files private. We couldn’t verify a ShareList connection for Muse, so copy the suggestion you like back to the task."],
  },
  "claude-code-and-zed": {
    lead: "mine",
    intro: "Use Claude Code to plan a concert seating chart. Put the row numbers on a shared list and ask Zed Agent where the cheaper seats start.",
    mine: {
      title: "Two ticket prices at one show",
      format: "tasks",
      items: ["Mark the front and back rows", "Check the seats near the price change"],
      prompts: [
        "The hall has 20 rows. Seats in the first eight rows cost $25. All other seats cost $15. List the first and last row for each price on the seating chart.",
        "Use those rows to check a ticket page. Show what a fan should pay for a seat in row 7, row 8 or row 9. Tell me where the price drops.",
      ],
      result: "Rows 1 through 8 cost $25 a seat and rows 9 through 20 cost $15. Fans in rows 7 and 8 pay $25. The price drops to $15 in row 9.",
    },
    friends: {
      title: "A pause during dance practice",
      format: "research",
      items: ["Which count do we hear after a pause?", "What if we start the dance over?"],
      prompts: [
        "Our teacher counts one, two, three, four over and over and claps on one. We pause after two. If we pick up where we left off, what three counts come next?",
        "This time, start the dance from the top after the same pause. Tell us when we’ll hear the first clap and how that differs from picking up where we stopped.",
      ],
      result: "If you pick up where you stopped, you’ll hear three, four, one. The clap comes on the third count you hear. Start over and you’ll hear it right away on one.",
    },
    faq: ["Can a friend check seat prices in Zed Agent without my Claude Code project?", "Yes. Put the two prices and the row numbers on the list. Your friend can copy those details into Zed Agent and add the answer by hand if they can’t sign in to ShareList from Zed."],
  },
} satisfies PairBatch;
