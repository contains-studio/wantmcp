import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "cline-and-grok": {
    lead: "friends",
    intro: "Planning a film night? Put the schedule you made with Cline on a shared list. A friend can ask Grok how to fit in questions for the director.",
    mine: {
      title: "Pick up where you left off",
      format: "tasks",
      items: ["Plan what the Resume button opens", "Check what happens if I skip the video"],
      prompts: [
        "My lesson has a reading, a short video and a quiz, in that order. Only the video is optional. What should Resume open if I want to do just the parts I need?",
        "I finished the reading and skipped the video. Use that plan to tell me what I’ll see when I tap Resume and how many required parts I’ve done.",
      ],
      result: "Resume takes you to the next part you need to finish. In this case it opens the quiz. You’ve done one of the two required parts.",
    },
    friends: {
      title: "Film night with the director",
      format: "research",
      items: ["How much time do we have for questions?", "Can we give the director 15 minutes?"],
      prompts: [
        "We have the room from 7 to 8:40 pm. Our two films run for 42 and 35 minutes. How much time is left for questions if we take a 12-minute break?",
        "The director wants 15 minutes for questions. How long can our break be if we show both films and still finish by 8:40?",
      ],
      result: "With a 12-minute break we’d have 11 minutes for questions. Cut the break to 8 minutes and the director gets the full 15.",
    },
    faq: [
      "Grok has our film times. Why can’t my friend see them in Cline?",
      "Check that the times are on the shared list. A Grok chat stays separate. If Cline can’t sign in, your friend can copy the times from the list into Cline and add the new break length by hand.",
    ],
  },
  "chatgpt-and-claude": {
    lead: "mine",
    intro: "Put drawing instructions from ChatGPT on your shared list. Ask Claude where a beginner might get stuck and keep the clearer version on the same list.",
    mine: {
      title: "Draw what you hear",
      format: "tasks",
      items: ["Find the confusing word", "Make it clear where the triangle goes"],
      prompts: [
        "“Draw a circle above a square. Put a triangle to its right.” If I read this aloud, why might two people put the triangle in different places?",
        "Fix the confusing part in two short sentences. The circle goes above the square. The triangle goes to the right of the square with their bottoms lined up.",
      ],
      result: "“Its” could mean the circle or the square. Try “Draw a circle above a square. Put a triangle to the right of the square and line up their bottom edges.”",
    },
    friends: {
      title: "New partners at conversation club",
      format: "tasks",
      items: ["Pair people up for two rounds", "Find one last partner for each person"],
      prompts: [
        "Mei starts with Rob, and Lin starts with Ana. For the second round, Rob and Ana switch places. Write down who talks to whom in each round.",
        "Look at both rounds. Who should talk to whom in round three so that everyone gets to practice with each of the other three people?",
      ],
      result: "Mei and Rob start together, as do Lin and Ana. Next it’s Mei with Ana and Lin with Rob. Finish with Mei and Lin, and Rob and Ana, so everyone meets once.",
    },
    faq: [
      "ChatGPT can read my drawing task. Why can’t it save the new wording?",
      "Your workspace may let ChatGPT read a list but block changes. Paste the new wording into the task yourself. Then ask Claude which shape the triangle should go next to.",
    ],
  },
  "claude-and-instinct": {
    lead: "mine",
    intro: "Practice ordering tea in English. Put a line from Claude on your list, ask Instinct to play the cashier and paste the reply beside your order.",
    mine: {
      title: "Ordering tea in English",
      format: "tasks",
      items: ["Order iced tea without sugar", "Reply as the cashier"],
      prompts: [
        "Help me order iced tea without sugar. Give me one polite way to ask in English in eight words or fewer.",
        "Play the cashier and answer that order. Say yes and ask what size cup I’d like in fewer than seven words.",
      ],
      result: "You ask, “Can I get iced tea without sugar?” The cashier says, “Yes, small or large?”",
    },
    friends: {
      title: "Pottery class moved tonight",
      format: "tasks",
      items: ["Write a sign for Room C", "Help late arrivals find the studio"],
      prompts: [
        "Tonight’s pottery class moved from Room C to Studio 4. Write a sign for the door of Room C in fewer than ten words.",
        "Add a tip to the sign so people know to walk past the blue benches. Keep the class name and studio number. Use at most twelve words in all.",
      ],
      result: "Start with “Pottery class meets in Studio 4 tonight.” With the tip, it reads “Tonight’s pottery class meets in Studio 4, past the blue benches.”",
    },
    faq: [
      "Does my friend need my Claude chat to practice with Instinct?",
      "No. Your friend can copy just the sample order into Instinct and paste the reply into ShareList. We couldn’t confirm that Instinct can open a private list.",
    ],
  },
  "claude-and-claude": {
    lead: "mine",
    intro: "Ask Claude if your spelling quiz gives away the answer. Save the problem on a list and use a second chat to write a better question.",
    mine: {
      title: "Fix a spelling quiz",
      format: "tasks",
      items: ["Spot the answer in the title", "Give the quiz a new title and question"],
      prompts: [
        "My quiz is called “Buying stationery.” I ask the class to spell the word for writing supplies. What makes that question too easy?",
        "Pick a title that hides the answer. Ask the class to choose between “stationery” and “stationary” for a box of blank cards. Explain the difference.",
      ],
      result: "The title gives it away. Try “At the card shop” and ask “Which word means blank cards and other writing supplies, stationery or stationary?” Stationery is correct, and stationary means still.",
    },
    friends: {
      title: "Reading night at the library",
      format: "research",
      items: ["Who reads first, second, third and last?", "Can Jo read early and still catch the bus?"],
      prompts: [
        "Help us plan four readings. Maya wants to open, Jo will go last and Ben wants to read right after Kim. What order works?",
        "Jo needs to leave after the second reading to catch a bus. Change the plan so Jo goes second, Maya still opens and Ben still follows Kim.",
      ],
      result: "We had Maya, Kim, Ben and Jo. Switch to Maya, Jo, Kim and Ben so Jo can leave early and Kim and Ben still read back to back.",
    },
    faq: [
      "Can my friend and I each use Claude to check the quiz without seeing each other’s answers?",
      "For separate reviews, paste just the quiz into your own Claude chats. The prompts on this page ask Claude to save its answer on the shared list. Add your notes when both of you are done.",
    ],
  },
  "grok-bot-and-instinct": {
    lead: "mine",
    intro: "Save a seven-word story from Grok Bot on your list. Copy it into Instinct to change yesterday to tomorrow, then paste the new line beside the old one.",
    mine: {
      title: "Yesterday and tomorrow in English",
      format: "tasks",
      items: ["Write about buying a train ticket", "Tell the story as if it hasn’t happened yet"],
      prompts: [
        "Write a seven-word sentence that starts with “I” about buying a train ticket yesterday.",
        "Keep the train ticket in the story, but use “will” and “tomorrow” to say what’s going to happen. How many words are in the new sentence?",
      ],
      result: "“I bought my train ticket online yesterday” has seven words. “I will buy my train ticket online tomorrow” has eight.",
    },
    friends: {
      title: "Where do the aprons go?",
      format: "tasks",
      items: ["Label the two apron bins", "Make the labels easy to use in dim light"],
      prompts: [
        "Our art class keeps clean aprons in a green bin and used ones in a gray bin. Write a short label for each bin with its color and what goes in it.",
        "It’s hard to tell green from gray in the studio. Rewrite the two labels so they work without color words. Use four words or fewer for each.",
      ],
      result: "Start with “Green bin for clean aprons” and “Gray bin for used aprons.” In dim light, “Clean aprons here” and “Used aprons here” tell people where to go.",
    },
    faq: [
      "I connected Grok Bot. Can Instinct pick up the story from there?",
      "Grok Bot has its own setup. We couldn’t verify one for Instinct. Copy the made-up sentence into Instinct and paste the new version into the story task yourself.",
    ],
  },
  "hermes-and-perplexity": {
    lead: "mine",
    intro: "Will the teacher read your whole story? Ask Hermes Agent which writing classes promise feedback. Save the details on a list to check with Perplexity.",
    mine: {
      title: "Choosing a writing class",
      format: "research",
      items: ["Will every writer get feedback?", "Will the teacher read my whole story?"],
      prompts: [
        "North says “The group will discuss a few stories.” South says “The teacher will write a note on each writer’s first page.” Which class promises me feedback?",
        "My story is six pages long. Based on that promise, what can I count on? Write one question I should ask before I sign up.",
      ],
      result: "South promises a note on your first page. North might not pick your story. Ask South, “Will the teacher also read pages two through six?”",
    },
    friends: {
      title: "An old recital photo",
      format: "research",
      items: ["Does the date tell us when the recital was?", "What can we put under the photo?"],
      prompts: [
        "A photo says “Developed May 1988” on the back. Its envelope says “Spring recital.” Explain what happened in May and which date we still don’t know.",
        "Write a caption for the club display in fewer than 18 words. Use both clues and make sure people won’t mistake the date on the photo for the day of the show.",
      ],
      result: "May tells us when the lab developed the photo. We can write “Spring recital, according to the envelope. Photo developed in May 1988.”",
    },
    faq: [
      "How can I check a class description in Hermes Agent if Perplexity can’t save it?",
      "Copy the teacher’s exact words and the name of the class into the list. If Hermes Agent can’t open it, paste those public details into the chat and add the answer yourself.",
    ],
  },
  "github-copilot-and-hermes": {
    lead: "mine",
    intro: "Put lesson file names from GitHub Copilot in VS Code on a shared list. Ask Hermes Agent if saving a new lesson could erase an old one.",
    mine: {
      title: "Save two lessons called Sketch",
      format: "tasks",
      items: ["Find lessons that get the same file name", "Make room for both lessons"],
      prompts: [
        "I name each lesson file by removing punctuation, using lowercase letters and adding .md at the end. What names would “Sketch!”, “Sketch” and “Glaze” get?",
        "The folder already has sketch-2.md. If a name is taken, add -2, then try -3 before .md. Which file names should I use for the three lessons in order?",
      ],
      result: "Both sketch lessons would get the name sketch.md. Use sketch.md for the first and sketch-3.md for the second so the old sketch-2.md stays safe. The last file is glaze.md.",
    },
    friends: {
      title: "Find a reader for each story",
      format: "tasks",
      items: ["Pair up the writers", "Switch partners for a second read"],
      prompts: [
        "Nia, Ali, Wes and Bea each wrote a story. Pair them up to trade stories. Wes has already read Nia’s story, so pair Nia with Ali for now.",
        "Give everyone a different partner for round two. Keep Nia and Wes apart so nobody has to read a story they’ve already seen.",
      ],
      result: "Nia and Ali trade stories, and Wes and Bea do the same. Then Nia swaps with Bea and Wes swaps with Ali. Each writer gets notes from two readers.",
    },
    faq: [
      "Does my friend need my VS Code settings to check the lesson names?",
      "No. Keep GitHub Copilot settings on your own computer. Your friend can copy the sample names into Hermes Agent and use their own sign-in if they want to connect it to the list.",
    ],
  },
  "copilot-studio-and-cursor": {
    lead: "mine",
    intro: "Put a student’s pizza question and a hint from Copilot Studio on one list. Ask Cursor how to explain the answer if the student is still stuck.",
    mine: {
      title: "Split three slices of pizza",
      format: "tasks",
      items: ["Give a hint without doing the math", "Explain how much pizza I get"],
      prompts: [
        "A pizza has four equal slices and three are left. I get half of what’s left. Give me a hint about how to cut the slices without saying what share I get.",
        "I think I get three sixths of the whole pizza. Use the hint to explain my mistake and tell me what fraction of the whole pizza I get.",
      ],
      result: "Picture cutting each of the four slices in half. That makes eight pieces in a whole pizza and six left on the plate. You get three of those pieces, or three-eighths of the whole pizza.",
    },
    friends: {
      title: "Questions before drawing class",
      format: "tasks",
      items: ["Find out who knows the new room", "Split a question between two people"],
      prompts: [
        "The school office handles room changes and the teacher handles supplies. Who can help a student who asks “Where did drawing class move?”",
        "Help a student who asks “Where did drawing move and which pencil do we need?” Write one short question for each person who can help.",
      ],
      result: "Ask the office, “What room is drawing class in now?” The second student also needs to ask the teacher, “Which pencil should I bring?”",
    },
    faq: [
      "If I connect Cursor, can the tutor I made in Copilot Studio see my list too?",
      "No. Cursor and Copilot Studio each need their own setup. Before you connect the tutor, check who can use it and whose account it uses to open the list.",
    ],
  },
  "goose-and-grok": {
    lead: "friends",
    intro: "Note where your book club stopped reading on a shared list. Ask Goose which clues are safe to discuss so a friend can use Grok to write a question.",
    mine: {
      title: "Practice a tricky bit on guitar",
      format: "research",
      items: ["Which beats should I play twice?", "Where do I pick up the rest of the song?"],
      prompts: [
        "I want to practice a bit of a song twice. Each time I start at beat 5 and stop just before beat 9. Count out both rounds for me.",
        "After the second round, I want to keep playing the song. Count out the next three beats so I don’t skip a beat or play one twice by mistake.",
      ],
      result: "Count 5, 6, 7, 8 and then 5, 6, 7, 8 again. Go straight into 9, 10, 11 to carry on with the song.",
    },
    friends: {
      title: "Book club without spoilers",
      format: "tasks",
      items: ["Decide what we can talk about", "Write a question about the missing bell"],
      prompts: [
        "A silver bell vanishes in chapter two, and we learn the gardener took it in chapter six. What can we talk about if the club has read through chapter four?",
        "Use only what the club knows so far. Ask a question about the bell that could get people talking without naming anyone who might have taken it.",
      ],
      result: "We can talk about the missing bell but should keep the gardener out of it. Try asking, “Why do you think someone wanted the silver bell?”",
    },
    faq: [
      "My friend put a question from Grok on the list. Can I check it in Goose?",
      "Keep the list between hosts because it names the thief. Give Goose the draft question, what happens in chapters two and six, and where the club stopped. Share only the finished question with readers.",
    ],
  },
  "codex-and-mistral": {
    lead: "friends",
    intro: "Two classes want the same room. Keep both times on a shared list, check them with Codex and ask Mistral Vibe how to fit in a cleanup break.",
    mine: {
      title: "Spelling café on a quiz",
      format: "tasks",
      items: ["Check three ways to spell café", "Give a tip for each mistake"],
      prompts: [
        "Which answers match “café” out of “ CAFÉ ”, “cafe” and “ca fé”? Ignore capitals and spaces at the ends, but check the accent and spaces inside the word.",
        "For each answer you marked wrong, give one short tip. Tell me what to change without spelling out the whole word.",
      ],
      result: "“ CAFÉ ” is fine because capitals and spaces at the ends don’t count. For “cafe”, change the last e to é. For “ca fé”, take out the space in the middle.",
    },
    friends: {
      title: "Book the video editing room",
      format: "research",
      items: ["Can both groups use the room as planned?", "When can we start if the room needs cleaning?"],
      prompts: [
        "One class booked the editing room from 2 to 3 pm and ours wants it from 3 to 4 pm. Can we both get an hour if one group can walk in as the other leaves?",
        "The first class needs ten minutes to clean up after its hour. Keep its start time the same. When can our hour start and end?",
      ],
      result: "We can start at 3 pm if the room is ready as soon as the first class leaves. With ten minutes for cleanup, we’ll need the room from 3:10 to 4:10 pm.",
    },
    faq: [
      "I set up Codex myself. Why can’t my friend add ShareList in Mistral Vibe?",
      "Their workplace may only let an admin add a connection in Vibe Work. Your friend can still copy the two booking times into Mistral Vibe and write the new times on your shared list.",
    ],
  },
  "mistral-and-mistral": {
    lead: "mine",
    intro: "Plan a bookbinding class in one Mistral Vibe chat and save the times on a list. In a new chat, ask how to finish on time if class starts late.",
    mine: {
      title: "An evening making books",
      format: "tasks",
      items: ["Plan the class from start to finish", "Save time if we start late"],
      prompts: [
        "Class starts at 6 pm. Allow 15 minutes for a demo, 50 to sew a book, 15 to share our books and 10 to clean up. When does each part start?",
        "We’re starting ten minutes late. Keep all the sewing and cleanup time and the same end time. Cut the demo and the time to share our books by the same amount.",
      ],
      result: "Start the demo at 6, sew at 6:15, show books at 7:05 and clean up at 7:20. If we start at 6:10, sew at 6:20 and show books at 7:10. Cleanup still runs from 7:20 to 7:30.",
    },
    friends: {
      title: "Make 36 little magazines",
      format: "shopping",
      items: ["Colored paper for 36 covers", "Paper folding tools for six tables"],
      prompts: [
        "We need one sheet for each of 36 magazine covers. Packs of 20 cost $7 and packs of 12 cost $5. What’s the cheapest way to buy enough sheets?",
        "Use what’s left of our $30 after buying the paper. We need a folding tool at each of six tables. Can we afford them at $3 each or $8 for three?",
      ],
      result: "Two packs of 20 sheets cost $14 and leave four spares. Six tools cost $18 on their own, but two packs of three cost $16. The packs keep us right at $30.",
    },
    faq: [
      "Does sharing the supply list let my friend join my Mistral Vibe chat?",
      "No. Your friend opens the list with their own account. They can check the cost in their own Mistral Vibe chat and add the total by hand if their workplace limits which apps can connect.",
    ],
  },
  "grok-bot-and-hermes": {
    lead: "friends",
    intro: "Eight people, three pottery wheels. Share the plan from Grok Bot on a list so a friend can ask Hermes Agent if everyone gets a turn before closing.",
    mine: {
      title: "Play the museum audio guide",
      format: "tasks",
      items: ["Write down which screens I opened", "Get back to the sculpture guide"],
      prompts: [
        "I started on the museum’s Home screen, opened Lessons and chose Sculpture. I tapped Glossary by mistake. List the screens I’ve seen in order.",
        "Back takes me to the last screen and Home starts over. The Play button is on the Sculpture screen. What’s the quickest way to start the guide from Glossary?",
      ],
      result: "You went from Home to Lessons, then Sculpture, then Glossary. Tap Back once to get to Sculpture and tap Play to hear the guide.",
    },
    friends: {
      title: "Pottery night with three wheels",
      format: "research",
      items: ["How many turns can we fit in each round?", "Is 7 pm too late to start?"],
      prompts: [
        "Eight people need a 15-minute turn at a pottery wheel. We have three wheels and can use all of them at once. How many people should go in each round?",
        "Allow four minutes to clean up between rounds. If we start at 7 pm, will we finish by 7:50 when the room closes? Find the latest time we can start.",
      ],
      result: "Give three people a turn, then three more, then the last two. With two cleanup breaks it takes 53 minutes. A 7 pm start runs three minutes late, so start by 6:57.",
    },
    faq: [
      "My friend uses Hermes Agent. Do I give them the link I used to sign in to Grok Bot?",
      "Keep that sign-in link to yourself. Share the list with your friend instead. They can open their own sign-in link from Hermes Agent or use ShareList in a browser to add the start time.",
    ],
  },
  "chatgpt-and-kiro": {
    lead: "mine",
    intro: "Put your flashcards in order with ChatGPT and save that order on a list. Ask Kiro which card you’ll see next if you get a word wrong.",
    mine: {
      title: "Practice three words with flashcards",
      format: "tasks",
      items: ["Put a missed card at the back", "Check when practice is over"],
      prompts: [
        "My cards say pear, plum and lime in order. Missed cards go to the back and correct ones come out. What’s left if I miss pear and get plum right?",
        "Start with the cards I have left. I get lime right and miss pear again. Which card comes up next, and what do I need to do to finish?",
      ],
      result: "You have lime and pear left after the first two tries. Once you get lime right, pear is the only card left. It keeps coming up until you get it right.",
    },
    friends: {
      title: "A class name with a comma",
      format: "tasks",
      items: ["Keep the whole class name together", "Check how many columns we get"],
      prompts: [
        "Split “17, Ink, Paper and Thread, Beginner” into three parts. We need the class number, title and level. Which comma belongs in the title?",
        "Our spreadsheet starts a new column at every comma unless the words are in quotes. Where do we need quotes? How many columns would we get without them?",
      ],
      result: "The comma after Ink belongs in the name. Put quotes around “Ink, Paper and Thread” to keep all of it in the second column. Without quotes, the row would have four columns instead of three.",
    },
    faq: [
      "My friend uses Kiro on a laptop. Can I check our flashcards on my phone?",
      "Yes. Open the list in your phone’s browser and add the order you got from ChatGPT. Your friend can use Kiro on their laptop to check which card should come up next.",
    ],
  },
  "claude-code-and-hark": {
    lead: "mine",
    intro: "Ask Claude Code how much time is left on a paused timer. Save it on your list, ask Hark how to keep going from there and paste in the reply.",
    mine: {
      title: "Pause the clock during a talk",
      format: "tasks",
      items: ["Find out how much time is left", "Pick a button to keep the clock going"],
      prompts: [
        "I pause my five-minute timer after 90 seconds and take a 30-second break. What should I see on the clock during the break and when I start talking again?",
        "I want to finish my talk in the time I have left. Should I tap “Start over” or “Resume”? Explain what each button would do to the time on the clock.",
      ],
      result: "The clock stays at 3:30 for the whole break. Tap Resume to keep counting down from 3:30. Start over would give you all five minutes again.",
    },
    friends: {
      title: "Captions for a podcast clip",
      format: "tasks",
      items: ["Put each voice on its own line", "Show who’s speaking in each caption"],
      prompts: [
        "The host asks “Ready for take two?” and the guest says “Give me a minute.” Put their words on separate lines and keep the wording exactly the same.",
        "Add (Host) or (Guest) to the start of each line. Count spaces and punctuation to check that each caption is under 30 characters.",
      ],
      result: "“(Host) Ready for take two?” takes 26 characters. “(Guest) Give me a minute.” takes 25. Both fit, and you can tell who’s talking with the sound off.",
    },
    faq: [
      "Can I ask Hark about the timer without sharing my Claude Code chat?",
      "Yes. Paste just the made-up times and button names into Hark. We couldn’t confirm that Hark can open a private list, so copy the answer back to the timer task yourself.",
    ],
  },
  "goose-and-perplexity": {
    lead: "friends",
    intro: "Keep rental prices for your recording class on one list. Use Goose to add up the gear costs and Perplexity to see if a kit would cost less.",
    mine: {
      title: "Save a photo for a gallery",
      format: "research",
      items: ["What step did the photo guide leave out?", "How can I keep the original photo too?"],
      prompts: [
        "The guide says “Choose Export, then Save.” When I choose Export, the app asks me to pick a size. Which step should I add to the guide?",
        "I can pick Original or Web. The gallery takes only Web copies. Write the steps for a beginner who also wants to keep the full photo to edit later.",
      ],
      result: "Add a step to pick a size. Choose Export, pick Web and save a copy for the gallery. Keep the original so you can make more edits later.",
    },
    friends: {
      title: "Rent gear for recording class",
      format: "shopping",
      items: ["Recorders for three pairs of students", "Headphones for all six students"],
      prompts: [
        "A recorder costs $36 to rent. A $45 kit has a recorder and two sets of headphones. For three pairs of students, what would three recorders or three kits cost?",
        "We also need six sets of headphones at $5 each if we rent just the recorders. Add that cost to the first price. Which deal is cheaper for the whole class?",
      ],
      result: "Three recorders cost $108, plus $30 for headphones, or $138 in all. Three kits come to $135, so the class saves $3 with the kits.",
    },
    faq: [
      "How can I share the photo instructions from Perplexity if Goose won’t sign in?",
      "Paste the steps into your list in a browser. Give Goose just the public instructions to check, then copy the missing step back to the list so the next person sees it.",
    ],
  },
  "grok-and-jetbrains": {
    lead: "mine",
    intro: "One student missed the quiz. Put sample scores from Grok on your list. Ask JetBrains AI Assistant to check the average and paste the math back.",
    mine: {
      title: "A missing quiz score",
      format: "research",
      items: ["Do I count a blank score in the average?", "What if the app fills in a zero?"],
      prompts: [
        "Four students have scores of 8, a blank, 0 and 4. Count the zero but skip the blank because that person missed the quiz. Show how to find the average.",
        "Now the app puts a zero in the blank spot. What average will it show? Explain why the average changed even though nobody took another quiz.",
      ],
      result: "The three scores add up to 12, so the average is 4. The app divides 12 by four and shows 3 because it treats the missed quiz as a score of zero.",
    },
    friends: {
      title: "Lessons in the wrong order",
      format: "tasks",
      items: ["Find out why Lesson 10 comes so early", "Put the lessons in order by number"],
      prompts: [
        "Our app shows Lesson 1, Lesson 10, then Lesson 2. It reads one digit at a time, starting from the left. Explain why it puts Lesson 10 before Lesson 2.",
        "Keep the names but sort by the whole number. Where should each lesson go? Add Lesson 12 and explain where it would land the old way.",
      ],
      result: "The app puts 10 before 2 because 10 starts with a 1. The right order is 1, 2, 10, 12. The old way would put 12 before 2 as well.",
    },
    faq: [
      "Can I open my quiz list in JetBrains AI Assistant?",
      "We couldn’t confirm private list access in the AI Assistant settings. Copy just the made-up scores from your list into JetBrains AI Assistant and paste the math back into the list after you check it.",
    ],
  },
  "claude-and-codex": {
    lead: "mine",
    intro: "Save a sentence and its word count from Claude on your list. Ask Codex if your writing app should count extra spaces or a dash as words.",
    mine: {
      title: "How many words did I write?",
      format: "tasks",
      items: ["Count a sentence with a hyphen", "Try extra spaces and a dash"],
      prompts: [
        "Count the words in “It’s a well-lit room.” Count “It’s” as one word and keep words joined by a hyphen together. Which words did you count?",
        "Use the same sentence, but put three spaces between each word and add a dash on its own at the end. Should the word count change? Explain why.",
      ],
      result: "“It’s” and “well-lit” each count as one word. Add “a” and “room” to get four. Extra spaces and a dash on its own don’t add any words, so the total stays at four.",
    },
    friends: {
      title: "Last slide of a class talk",
      format: "tasks",
      items: ["Plan what the arrow keys do", "Try to go past the last slide"],
      prompts: [
        "I have four slides. The right arrow goes forward and the left arrow goes back. Give me a message to show if I try to go forward past the last slide.",
        "From slide three, I press right twice, then left once. What do I see after each press if I stay on the last slide until I go back and clear the message?",
      ],
      result: "The first press shows slide four. The next keeps slide four up and shows “That’s the last slide.” Pressing the left arrow takes you back to slide three and clears the message.",
    },
    faq: [
      "I already use Claude with ShareList. How do I use the same list in Codex?",
      "Sign in to ShareList from Codex and choose the list with your sample sentence. Check that Codex can find that sentence before you ask it to count the words.",
    ],
  },
  "muse-and-openclaw": {
    lead: "friends",
    intro: "Ask Muse which holders fit the name cards at your art show. Paste the sizes into a list so a friend can use OpenClaw to count how many packs you’ll need.",
    mine: {
      title: "Draw a mug, book and orange",
      format: "tasks",
      items: ["Arrange three things for a sketch", "Make each one look different in pencil"],
      prompts: [
        "I’m learning to draw. How should I set up a mug, a book and an orange on my desk? Give me a simple shape to start with for each one.",
        "Keep the three things where they are. I have just one pencil. How can I use different marks on each object so I can tell them apart without color?",
      ],
      result: "Set the mug on the book and the orange beside it. Use an oval for the mug’s rim, a box for the book and a circle for the orange. Shade the mug, draw lines on the book and dot the orange.",
    },
    friends: {
      title: "Name cards for an art show",
      format: "shopping",
      items: ["Card holders for 18 drawings", "Cards for the drawings and two spares"],
      prompts: [
        "We need 18 card holders. Short ones come in packs of six and fit 3 by 5 inch cards. If the tall kind won’t fit on our shelf, how many packs should we buy?",
        "We need two spare cards and can’t cut any down. For those holders, should we buy 20 cards that measure 3 by 5 inches or 25 that measure 4 by 6 inches?",
      ],
      result: "Buy three packs of six short holders and one pack of 20 small cards. The cards that measure 3 by 5 inches fit, and we’ll have two left in case we make a mistake.",
    },
    faq: [
      "What if my friend and I share a computer with OpenClaw?",
      "Set up separate OpenClaw accounts and check who’s signed in before you connect a private list. We couldn’t verify a Muse connection, so copy the drawing idea into ShareList yourself.",
    ],
  },
} satisfies PairBatch;
