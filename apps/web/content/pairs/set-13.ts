import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "instinct-and-jetbrains": {
    lead: "friends",
    intro: "Two guests named Sam? Copy name tag ideas from Instinct to your list. A friend can paste them into JetBrains AI Assistant to check if both tags will print.",
    mine: {
      title: "A button to bring a guest",
      format: "tasks",
      items: ["Shorten the button on the invitation", "Check if the words fit on a phone"],
      prompts: [
        "Turn “I’d like to bring one more person” into a short button label. Start with a verb and keep it to two words.",
        "Count the letters and spaces in that label. The phone button has room for 10. If the label is too long, give me a shorter one.",
      ],
      result: "“Add guest” fits on the phone. It has eight letters and one space, so it uses nine of the ten spots.",
    },
    friends: {
      title: "Two Sams at one reunion",
      format: "research",
      items: ["What should we put on each Sam’s name tag?", "How can we make sure both tags print?"],
      prompts: [
        "Suggest a name tag for each of two guests called Sam. One plays drums and the other draws comics. Put the name first.",
        "Our printer makes one tag per first name. Explain what would happen to those two tags. Would it help to print one per ticket if the guests have tickets 8 and 9?",
      ],
      result: "Use “Sam on drums” and “Sam the cartoonist”. Printing by first name gives us just one Sam. Printing a tag for each ticket gives us both.",
    },
    faq: ["Can my friend check the name tags without seeing the guest list?", "Yes. Copy the made-up names from Instinct to the list. Your friend can paste them into JetBrains AI Assistant and type the answer back in ShareList. We haven’t verified private list access in either app."],
  },
  "claude-and-grok": {
    lead: "friends",
    intro: "Save a wedding invite from Claude on your shared list. A friend can ask Grok if guests will know where to go if it rains.",
    mine: {
      title: "A guest who wakes up early",
      format: "research",
      items: ["Where should everyone sleep?", "What can we set out for the first guest up?"],
      prompts: [
        "Pick rooms for a couple and a friend who gets up at dawn. The garden room sleeps two. The small room by the kitchen sleeps one.",
        "Plan a quiet morning for the guest by the kitchen. They like tea and coffee. The coffee grinder wakes the couple, but the kettle is quiet.",
      ],
      result: "Give the couple the garden room and your friend the room by the kitchen. Set out tea and a mug by the kettle so the others can sleep in.",
    },
    friends: {
      title: "A rainy wedding day",
      format: "tasks",
      items: ["Tell guests about the rain plan", "Explain where to check on the day"],
      prompts: [
        "Write two lines for a wedding invite. The ceremony starts at 3 pm in the orchard. We’ll decide at noon whether to move it to the barn if it rains.",
        "Edit the invite so guests can find us even if their phones die. We’ll put the final choice on a chalkboard at the east gate.",
      ],
      result: "“Join us at 3 pm in the orchard or, if it rains, in the barn. We’ll decide at noon and write the location on the chalkboard at the east gate.”",
    },
    faq: ["What if Grok can’t see the invite I wrote in Claude?", "In Grok Connectors, choose New Connector, then Custom. If you can’t sign in to ShareList, paste just the sample rain plan into Grok. Add the new wording to the list yourself."],
  },
  "github-copilot-and-grok": {
    lead: "friends",
    intro: "Save a guestbook example from GitHub Copilot in VS Code on a shared list. A friend can ask Grok how to stop two taps from adding the same wish twice.",
    mine: {
      title: "Two pies for the potluck",
      format: "tasks",
      items: ["Count the dishes people offered", "Update the count when a baker cancels"],
      prompts: [
        "Make a short buffet menu from three replies, “Pie”, “pie” and “Soup”. Count “Pie” and “pie” together and say how many of each we’ll have.",
        "The first person who offered pie can’t come. Update the menu and explain why we should keep pie on it.",
      ],
      result: "The first menu shows two pies and one soup. When one baker cancels, the other is still bringing a pie. We’ll have one of each.",
    },
    friends: {
      title: "A guestbook with repeat messages",
      format: "research",
      items: ["How can we stop a second tap from adding a copy?", "Can two guests still write the same wish?"],
      prompts: [
        "A guest saves a wish, but the screen freezes. Explain how giving each new wish a number can stop a second tap on Save from adding a copy.",
        "Pat taps Save twice on “Cheers!” and Jo writes “Cheers!” too. Use the numbering idea to explain how many wishes belong in the book.",
      ],
      result: "Both taps from Pat use the same number, so Pat’s wish appears once. Jo’s wish gets a new number. We see “Cheers!” twice, once from each guest.",
    },
    faq: ["Does my friend need VS Code to check the guestbook idea in Grok?", "No. Put the two sample wishes and the number of taps on your list. Your friend can ask Grok how many times each wish should show up without opening your project."],
  },
  "muse-and-perplexity": {
    lead: "friends",
    intro: "Copy the photo booth rental times from Muse to your shared list. A friend can use Perplexity to check if all 80 guests will get a turn.",
    mine: {
      title: "A box for old postcards",
      format: "shopping",
      items: ["Clear sleeves for 22 postcards", "A box that closes with the cards inside"],
      prompts: [
        "Each postcard is 10 cm wide and 15 cm tall. Pick sleeves that leave a little extra room both ways. We can buy packs of 25 in sizes 10 by 16 cm or 11 by 16 cm.",
        "The cards in their new sleeves make a stack 4 cm high. Both boxes are wide enough. Should we get the box that’s 3 cm deep or the one that’s 5 cm deep?",
      ],
      result: "The 11 by 16 cm sleeves give the cards room on all sides. One pack leaves three spares. The deeper box leaves 1 cm of space under the lid.",
    },
    friends: {
      title: "Photo booth time for 80 guests",
      format: "research",
      items: ["How long can guests use the booth?", "Do we have enough time and prints for everyone?"],
      prompts: [
        "The booth rental lasts three hours. The crew spends the first 40 minutes setting up and the last 20 packing up. How much time does that leave for photos?",
        "Use that time to check if 80 guests can go in groups of four. Each group takes five minutes. We get 90 prints and each person wants one.",
      ],
      result: "We get two hours for photos. Our 20 groups need 100 minutes and 80 prints, so we have 20 minutes and 10 prints to spare.",
    },
    faq: ["What should I copy from Muse so my friend can check the rental in Perplexity?", "Put the rental hours, setup time, packing time and number of prints on the list yourself. We haven’t verified that Muse can open a private list. Your friend can use those numbers without seeing your chat."],
  },
  "claude-code-and-codex": {
    lead: "mine",
    intro: "Save the seating chart from Claude Code on a list. Ask Codex to help you fix a printout that puts Table 10 before Table 2.",
    mine: {
      title: "Wedding tables in number order",
      format: "tasks",
      items: ["Put the table numbers in order", "Add the head table and terrace"],
      prompts: [
        "Our seating chart prints Table 1, Table 10, Table 2. Explain why looking at the first digit can put 10 before 2. Show the order if we use the whole number.",
        "Keep the numbered tables in that order. We want the head table at the top of the page and the terrace at the bottom. Show all five lines.",
      ],
      result: "Table 10 comes before Table 2 if we look only at the first digit. With the full numbers, we get Head table, Table 1, Table 2, Table 10, Terrace.",
    },
    friends: {
      title: "One invite per home",
      format: "research",
      items: ["Who should share an envelope?", "Which address should we check before we mail the invites?"],
      prompts: [
        "Jo and Lu live in apartment 4. Kit lives in apartment 5 in the same building. We want one invite per apartment. Who goes on each envelope?",
        "Jo wrote “Pine Road” and Lu wrote “Pine Lane” for apartment 4. We’ve confirmed Kit’s address. Which invite can go out now, and who should we check with?",
      ],
      result: "Jo and Lu share one envelope. Ask them to check the street name before mailing it. Kit gets a separate invite that can go out now.",
    },
    faq: ["How do I know Claude Code and Codex have the same seating chart?", "Check for ShareList with /mcp in Claude Code. In Codex, run codex mcp login sharelist and pick the seating list. Ask both apps to read back the table names before you print."],
  },
  "chatgpt-and-hark": {
    lead: "friends",
    intro: "Use ChatGPT to pick a memory for a toast and put it on a shared list. A friend can ask Hark for a closing line and paste it back.",
    mine: {
      title: "Lunch between trains",
      format: "research",
      items: ["How much time do we have for lunch?", "Can we stop to see the mural on the way back?"],
      prompts: [
        "We arrive at 11:40 am and leave at 1:10 pm. Lunch is a 10-minute walk each way. Leave 15 minutes at the station before our train. When can we eat?",
        "Start lunch at the earliest time and eat for 40 minutes. The mural adds eight minutes of walking and five minutes to look around. When will we get back to the station?",
      ],
      result: "We can eat from 11:50 to 12:45. If we finish at 12:30, we can see the mural and get back at 12:53, two minutes before we need to be there.",
    },
    friends: {
      title: "A toast to our hosts",
      format: "tasks",
      items: ["Pick a detail that shows how welcome we feel", "Turn the memory into a toast"],
      prompts: [
        "Our hosts polish every glass and always pull up a spare chair for a late guest. Pick the detail that best shows how they make people feel welcome. Tell me why.",
        "Write a two-line toast about that detail. Keep it under 30 words and start the last line with “To”.",
      ],
      result: "The spare chair shows that everyone belongs. “There’s always room for one more at your table. To the two of you for making us feel at home.”",
    },
    faq: ["Can Hark read the whole toast from my ChatGPT chat?", "Sharing a list doesn’t share your ChatGPT chat. We haven’t verified private list access in Hark. Give Hark just the made-up story about the chair and paste the line you like into the list."],
  },
  "cline-and-grok-bot": {
    lead: "mine",
    intro: "A wedding guest ordered pasta, then said they can’t come. Put the example from Cline on a list and ask Grok Bot what to tell the kitchen.",
    mine: {
      title: "Dinner plans after a guest cancels",
      format: "tasks",
      items: ["Take a meal off the kitchen order", "Ask for a new meal if the guest comes back"],
      prompts: [
        "A guest picks Attending and Pasta, then changes to Declining. Our form still counts one pasta dinner. Explain what we should save and what the kitchen needs to know.",
        "We clear meal choices when guests cancel. Everyone coming needs to pick a meal. If this guest switches back to Attending, what should the menu show, and when can they tap Save?",
      ],
      result: "Mark the guest as unable to come and take one pasta dinner off the order. If the guest changes back, start with no meal picked. Let them save once they choose dinner.",
    },
    friends: {
      title: "A birthday treasure hunt",
      format: "research",
      items: ["Why do kids keep going back to the pond?", "How can we keep kids from skipping a clue?"],
      prompts: [
        "The gate clue sends kids to the pond. The pond sends them to the oak, and the oak sends them back to the pond. Fix the last clue so they find the prize at the bench.",
        "At each stop, kids enter a word on a phone. Use the new route to explain which word the game should accept after the gate if a player tries the bench too soon.",
      ],
      result: "The clue at the oak should point to the bench. After the gate, the game should accept only the word from the pond, even if a player knows the last word.",
    },
    faq: ["Why do I see different setup buttons in Grok Bot and Cline?", "In Grok Bot on a computer, open Connect apps and choose Add a custom connector, then Remote HTTPS. In Cline, look for Remote Servers. If either app can’t sign in, copy the dinner example by hand."],
  },
  "claude-and-wabi": {
    lead: "friends",
    intro: "Write a welcome note in Claude and save it on your shared list. A friend using Wabi can check if guests arriving at night will find the light switch.",
    mine: {
      title: "Blue and gold party tables",
      format: "shopping",
      items: ["Blue table runners for two tables", "Small gold vases for the flowers"],
      prompts: [
        "Each table is 180 cm long. The blue cloth down the middle needs to hang at least 15 cm over each end. Should we buy two 200 cm runners at $8 each or two 220 cm ones at $10 each?",
        "We have $35 for the runners and six vases. Vases cost $5 for two or $9 for four. Pick the cheapest mix that gives us six and check the full cost.",
      ],
      result: "Buy two 220 cm runners for $20. They’ll hang 20 cm over each end. A pack of four vases and a pair cost $14, so we’ll spend $34 in all.",
    },
    friends: {
      title: "A welcome note for overnight guests",
      format: "tasks",
      items: ["Tell guests where to find towels and breakfast", "Add a tip for guests arriving in the dark"],
      prompts: [
        "Write a welcome note for the front door in under 35 words. Fresh towels are in the closet. Breakfast is in the kitchen from 8 to 10 am.",
        "A guest arrives after dark. Put the hall light switch first in the note. It’s behind the front door. Keep the note under 35 words.",
      ],
      result: "“The hall light switch is behind the front door. Fresh towels are in the closet. Join us for breakfast in the kitchen from 8 to 10 am.”",
    },
    faq: ["Do I need a key from Claude to open the welcome note in Wabi?", "No. In Wabi, leave the optional API key box empty and tap Continue to sign in. Pick the list with the welcome note and check the wording together before you print it."],
  },
  "cline-and-codex": {
    lead: "mine",
    intro: "How many bowls do you still need? Save the count from Cline on your gift list and ask Codex to check it again if a guest cancels.",
    mine: {
      title: "Six soup bowls on the gift list",
      format: "tasks",
      items: ["Count the bowls still on the list", "Put back only the bowls Lee claimed"],
      prompts: [
        "We asked for six soup bowls. Lee offers to buy two, then Max offers to buy two more. How many are left for others to buy after each offer?",
        "Lee can’t buy the bowls after all. Work out how many to put back on the list. Explain why it would be a mistake to ask for all six again.",
      ],
      result: "Four bowls are left after Lee’s offer and two after Max’s. Put Lee’s two back and we need four. Max is still bringing the other two.",
    },
    friends: {
      title: "Captions for the reunion photos",
      format: "research",
      items: ["Why does the boat photo say “Picnic”?", "Will the wrong caption come back when the photos repeat?"],
      prompts: [
        "Our slideshow changes the words under a photo only when the next photo has a caption. A boat with no caption comes right after “Picnic”. What goes wrong and how can we fix it?",
        "Try the fix on a slideshow that starts with the boat, then shows “Picnic” and “Dance” before going back to the boat. What should we see under each photo?",
      ],
      result: "Clear the old caption at each change so “Picnic” won’t stick to the boat. Show no words at first, then “Picnic”, then “Dance”, then no words when the boat comes back.",
    },
    faq: ["Can I still check the bowl count if Cline won’t sign in?", "Yes. Look for Authenticate under Configure in Cline. If it’s missing, put both offers on your list yourself and ask Codex to count what’s left after Lee cancels."],
  },
  "gemini-and-hermes": {
    lead: "mine",
    intro: "Put your reunion plans from Gemini CLI on one list. Ask Hermes Agent if there’s time to clear the tables before the dance lesson starts.",
    mine: {
      title: "From lunch to dancing",
      format: "research",
      items: ["Will the floor be clear for a 4 pm dance lesson?", "Which start time should we put on the invite?"],
      prompts: [
        "Lunch ends at 3:45 pm. We need 20 minutes to clear the tables for dancing. What’s the earliest we can start, and would 4 pm work?",
        "The teacher can start at 4, 4:05 or 4:10 pm. Use the time the room will be ready and give guests five minutes to find a partner. Which time should we pick?",
      ],
      result: "The tables won’t be out of the way until 4:05, so 4 pm is too soon. Put 4:10 on the invite so everyone has five minutes to pair up.",
    },
    friends: {
      title: "Initials on party hats",
      format: "tasks",
      items: ["Pick two letters for each hat", "Check the names that might be tricky"],
      prompts: [
        "We can put up to two letters on each hat. Use the first letter of the first and last names. Show what to print for Lou Ann Park and for Sky, who uses one name.",
        "Use the same rule for May-Lin Fox. May-Lin is one first name. If a guest leaves the name space empty, set their hat aside so we can ask them later.",
      ],
      result: "Lou Ann Park gets LP, Sky gets S and May-Lin Fox gets MF. Keep a blank hat handy for the guest whose name we still need.",
    },
    faq: ["Do I have to sign in twice if Gemini CLI and Hermes Agent are on one laptop?", "Yes. Run /mcp auth sharelist in Gemini CLI. Open the sign-in link from Hermes Agent separately. If both let you sign in, check that you picked the reunion list in each."],
  },
  "hermes-and-hermes": {
    lead: "mine",
    intro: "Save a family recipe on one list. In one Hermes Agent chat, check who wrote it down. In the next, draft a thank-you for the cookbook.",
    mine: {
      title: "Who wrote down the cake recipe?",
      format: "research",
      items: ["What do we know from the recipe card?", "How should we thank Dee and Pat in the cookbook?"],
      prompts: [
        "A cake recipe says “Copied by Dee, 1982, from Pat’s notebook.” Tell me who wrote the card and whether we know who came up with the recipe.",
        "Check the line “Pat made up this recipe in 1982” against the card. Rewrite it in 12 words or fewer. Keep both names and the year.",
      ],
      result: "The card doesn’t tell us who came up with the recipe. Try “Thanks to Dee for copying this from Pat’s notebook in 1982.”",
    },
    friends: {
      title: "Family bingo for first-time guests",
      format: "tasks",
      items: ["Give new guests two easy squares", "Help people meet more than one person"],
      prompts: [
        "Replace “Name the oldest cousin” and “Remember the 1999 picnic” on a bingo card. Write two squares that let new guests ask about a craft and a sport.",
        "One person does both hobbies on the new card. Write a short rule for signing squares so a player needs to talk to two people to get both.",
      ],
      result: "Use “Find someone who knits” and “Find someone who swims”. Add “A different person signs each square.” A swimmer who knits can sign only one.",
    },
    faq: ["Does my cousin need to use my Hermes Agent account to help with the cookbook?", "No. You can check the recipe in two chats of your own. Your cousin should use their own sign-in link and pick the shared list. If that doesn’t work, they can add a note in ShareList from a browser."],
  },
  "copilot-studio-and-muse": {
    lead: "mine",
    intro: "Which door should party guests use? Save the question from Copilot Studio on your list. Paste it into Muse for a reply and copy it back.",
    mine: {
      title: "Finding the party entrance",
      format: "tasks",
      items: ["Ask which door to use", "Tell guests what to show at the door"],
      prompts: [
        "Write one question a guest might ask outside a hall with doors marked Deliveries and Tickets. The guest has an invite but no ticket.",
        "Answer that question in under 25 words. Guests should use the door marked Tickets, show their invite and walk in for free.",
      ],
      result: "A guest asks, “Which door do I use if I have an invite but no ticket?” The host replies, “Show your invite at the Tickets door to get in free.”",
    },
    friends: {
      title: "Keep the birthday bike a surprise",
      format: "research",
      items: ["What gives away the birthday gift?", "What should we say if someone asks about it?"],
      prompts: [
        "Check this note for a surprise party. “Leave gifts under the table by the new red bike.” The bike is the surprise. The table has a blue cloth. What could we say instead?",
        "Use the new directions to answer a guest who asks what’s under the wrapping. Keep the gift a secret and tell them where to leave their own present.",
      ],
      result: "Use the blue tablecloth to point out the table. “It’s a surprise! Please leave your gift under the table with the blue cloth.”",
    },
    faq: ["Can a friend help with the party questions without using Copilot Studio?", "Yes. They can copy a sample question into Muse and paste their favorite reply back on the list. We haven’t verified that Muse can open a private ShareList on its own."],
  },
  "cline-and-instinct": {
    lead: "mine",
    intro: "Moving the party inside? Save a sign from Cline on your list. Paste it into Instinct to check the room and time, then copy the answer back.",
    mine: {
      title: "A garden party moves indoors",
      format: "tasks",
      items: ["Write a sign for the new room", "Check when to put up the sign"],
      prompts: [
        "Write a sign in eight words or fewer to tell guests the garden party has moved to the sunroom. It still starts at 2 pm.",
        "Check that the sign gives the room and start time. The host is still watching the weather. When should we put it up, and when should we leave it down?",
      ],
      result: "“Party moves to the sunroom at 2 pm” gives both details. Put it up once the host confirms the move. Leave it down if we’re still waiting or staying outside.",
    },
    friends: {
      title: "Place cards with a missing name",
      format: "research",
      items: ["What can we print if a guest skips their name?", "Which cards should get the greeting?"],
      prompts: [
        "Pick a friendly two-word greeting for a dinner guest who hasn’t given us a name for their place card. Skip numbers and titles.",
        "Use that greeting only if a name is missing. One guest left the name blank, one typed only spaces and one typed Kit with spaces around it. Show what to print on each card.",
      ],
      result: "The first two guests get “Welcome, friend!” on their cards. The third card just says “Kit” without any extra spaces.",
    },
    faq: ["Should my friend paste all the guests’ names into Instinct?", "No. Use a made-up name and a blank card to check the greeting. Copy the answer from Instinct to your list by hand so you can check the wording in Cline."],
  },
  "gemini-and-github-copilot": {
    lead: "mine",
    intro: "Save a party countdown from Gemini CLI on your list. Ask GitHub Copilot in VS Code if guests will see the address when the clock hits six.",
    mine: {
      title: "A surprise address at six",
      format: "tasks",
      items: ["Show the party address at 6 pm", "Check a page that’s been open all afternoon"],
      prompts: [
        "Our party page counts down to 6 pm, then shows the address. Say what a guest should see one second before six, right at six and one second later.",
        "A guest leaves the page open at 5:58 and comes back at 6:03. The countdown paused while they were away. How can we make sure the address shows up right away?",
      ],
      result: "Show one second left, then the address from 6 pm on. When the guest returns, check the clock. It’s already 6:03, so show the address right away.",
    },
    friends: {
      title: "A brunch menu that prints neatly",
      format: "research",
      items: ["Why is the word “Waffles” alone at the bottom?", "When should the dish move to the next page?"],
      prompts: [
        "Our menu fits 12 lines per page and we’ve filled 11. Waffles needs one line for the name and two for the toppings. Which part will print on each page?",
        "Keep the name and toppings together. Where should all three lines go with just one line left? What if the first page has three lines left?",
      ],
      result: "Only “Waffles” fits on the first page, leaving the toppings on page two. Move the whole dish to page two unless there’s room for all three lines on page one.",
    },
    faq: ["Can I use the VS Code button to set up Gemini CLI too?", "No. That button is for GitHub Copilot in VS Code. In Gemini CLI, add the ShareList server and run /mcp auth sharelist. If you can’t sign in, copy the sample times from the list yourself."],
  },
  "hermes-and-mistral": {
    lead: "friends",
    intro: "Who can pick up the cake? Save the train and bakery times from Hermes Agent on a shared list so a friend can plan both stops in Mistral Vibe.",
    mine: {
      title: "Funny memories for the guestbook",
      format: "tasks",
      items: ["Ask guests about cooking together", "Try the question with a pancake story"],
      prompts: [
        "Replace “Please leave your thoughts” with a guestbook question about a time we cooked together. Keep it under 14 words.",
        "Answer the question as a guest who dropped a pancake and got a round of applause. Make it one funny sentence about the guest.",
      ],
      result: "“What do you remember making in our kitchen?” A guest might write, “I made a pancake land on the floor and got a round of applause.”",
    },
    friends: {
      title: "A train to meet and a cake to collect",
      format: "research",
      items: ["Can I get the cake on my way to the station?", "Can my friend reach the bakery before it closes?"],
      prompts: [
        "I leave at 2:20 pm to meet a train at 3 pm. It takes 25 minutes to get to the station or 45 minutes if I pick up the cake first. When would I arrive each way?",
        "The cake is ready at 2:45 and the bakery closes at 3:10. My friend can leave at 2:40 and walk there in 12 minutes. Use the train times to decide who should go where.",
      ],
      result: "I’d reach the station at 2:45 if I go straight there or 3:05 if I stop. I’ll meet the train. My friend can get to the bakery at 2:52 and pick up the cake.",
    },
    faq: ["What if my friend can’t add ShareList in Mistral Vibe?", "A workspace admin may need to add it in Vibe Work on the web. Your friend can still put the bakery times on the list by hand. Use those times in Hermes Agent to plan both trips."],
  },
  "hark-and-hermes": {
    lead: "friends",
    intro: "Copy a party craft idea from Hark onto your shared list. A friend can use Hermes Agent to check how many packs of flags and clips to buy.",
    mine: {
      title: "The last bus from the wedding",
      format: "tasks",
      items: ["Give guests both bus times", "Add the meeting spot for the ride home"],
      prompts: [
        "Rewrite “Buses at 4 and 9” for a wedding invite. The bus leaves the hotel for the mill at 4 pm and leaves the mill for the hotel at 9 pm.",
        "Keep both times and tell guests to meet at the mill’s side gate 10 minutes before the bus leaves for the hotel. Give the exact meeting time. It’s the only ride back.",
      ],
      result: "“The bus leaves the hotel for the mill at 4 pm. For the only ride back, meet at the mill’s side gate at 8:50 pm. The bus leaves at 9 pm.”",
    },
    friends: {
      title: "Paper flags for a birthday party",
      format: "shopping",
      items: ["Paper flags for guests to decorate", "Clips to hang the flags"],
      prompts: [
        "We need a paper flag for each of 14 guests and three extra in case of mistakes. We can buy packs of six or ten. Which packs give us enough with the fewest left over?",
        "We’ll need two clips for every flag we buy, even the extras. Clips come in bags of 15. How many bags should we bring and how many clips will be left?",
      ],
      result: "We need 17 flags, so buy three packs of six to get 18. Three bags give us 45 clips. We’ll use 36 if we hang every flag, leaving nine.",
    },
    faq: ["Can my friend use the Hark idea in Hermes Agent if our apps can’t open the list?", "Yes. Copy the guest count and pack sizes from Hark to the list yourself. Your friend can paste those numbers into Hermes Agent and add the shopping totals in ShareList."],
  },
  "hark-and-opencode": {
    lead: "mine",
    intro: "Ask Hark for a thank-you note and copy it to your list. Use OpenCode to check if the words fit on a tiny gift tag before you print it.",
    mine: {
      title: "A thank-you tag for a box of tea",
      format: "tasks",
      items: ["Write a quick thank-you for the hosts", "Fit the note on a small tag"],
      prompts: [
        "Write a thank-you note for a weekend stay. It’s going on a box of tea, so mention tea. Use fewer than 30 characters, counting spaces and punctuation.",
        "Fit that note on three lines. Each line has room for 12 characters, including spaces and punctuation. Keep whole words together.",
      ],
      result: "Put “Tea for you” on the first line, “with our” on the second and “thanks!” on the third. The longest line takes 11 of the 12 spaces.",
    },
    friends: {
      title: "A tie at family quiz night",
      format: "research",
      items: ["Who wins when two teams have the same top score?", "What order should we show the teams in?"],
      prompts: [
        "Four teams played our quiz. The top two tied, and the others got different scores. Give each team a place by counting how many teams beat them and adding one.",
        "Use those places for Pines with 7 points, Oaks with 9, Elms with 9 and Ash with 5. List the highest scores first. Put teams with matching scores in A to Z order.",
      ],
      result: "Elms and Oaks share first place with nine points each. They both beat Pines, so Pines takes third with seven. Ash comes fourth with five.",
    },
    faq: ["How do I check that OpenCode has the right words from Hark?", "Paste your favorite line from Hark onto the gift tag task. Run opencode mcp list to check the connection. If OpenCode can read the task, ask it to repeat the note before it works out the line breaks."],
  },
  "gemini-and-mistral": {
    lead: "friends",
    intro: "Make a potluck list with ideas from Gemini CLI. A friend can ask Mistral Vibe what to tell two cooks who both want the last dessert spot.",
    mine: {
      title: "A typo on the party invites",
      format: "tasks",
      items: ["Find the invites with the wrong spelling", "Fix the drafts without sending anything"],
      prompts: [
        "I sent 12 invites and still have eight drafts. They all say “Firday”. Show the right spelling and count how many invites I can still fix before they go out.",
        "Write a short note to show me before I fix the drafts. Say how many guests already got the typo and make clear that fixing drafts won’t send anyone a message.",
      ],
      result: "“Change Firday to Friday on eight drafts. They’ll stay unsent. Twelve guests already got the typo, and no one will get a new message from this change.”",
    },
    friends: {
      title: "One dessert spot for two cooks",
      format: "research",
      items: ["Who gets the last spot on the dessert list?", "What should we tell the cook who missed out?"],
      prompts: [
        "We have room for three desserts and two are taken. Two more cooks see the last spot at once. Suggest a fair way to give it to one cook and keep the limit at three.",
        "The tart got the last spot just before the cake. The second cook wrote a long note. Draft a reply that saves them from typing it again and offers an open spot for fruit.",
      ],
      result: "Give the spot to the first cook to sign up. “The tart took the last dessert spot. We’ve kept your note. Would you like to bring fruit instead?”",
    },
    faq: ["My friend uses Gemini CLI. Can I still help if I know Mistral as Le Chat?", "Yes. Le Chat is now Mistral Vibe. An admin may need to add ShareList in Vibe Work on the web. You can also type your suggestion for the second cook right on the shared list."],
  },
} satisfies PairBatch;
