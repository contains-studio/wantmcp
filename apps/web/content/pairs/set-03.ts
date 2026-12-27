import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "goose-and-mistral": {
    lead: "friends",
    intro: "Splitting a cabin bill? Ask Goose what one night costs per person. Put that on your list so a friend can work out each group’s share in Mistral Vibe.",
    mine: {
      title: "Bike ride to the orchard",
      format: "tasks",
      items: ["Write directions to the orchard", "Add the ride back to the dock"],
      prompts: [
        "Give me one line of bike directions. I start at the dock, turn left at the old mill and ride straight to the orchard.",
        "Write directions for riding home along the same path. Make it clear which way to turn when I get back to the mill.",
      ],
      result: "From the dock, turn left at the mill and head to the orchard. On the way back from the orchard, turn right at the mill to reach the dock.",
    },
    friends: {
      title: "Our share of the cabin bill",
      format: "research",
      items: ["What does one night cost per person?", "How much does each group owe?"],
      prompts: [
        "Find the cost per person per night for our $240 cabin. Four of us stayed Friday and Saturday. Two friends joined us just for Saturday.",
        "Use that rate for four people staying two nights and two people staying one night. What does each group owe, and does it add up to $240?",
      ],
      result: "We had four people on Friday and six on Saturday, so it’s $24 per person per night. Our group owes $192 and the other two owe $48 together. That covers all $240.",
    },
    faq: ["I added the cabin bill in Goose. Should my friend use the same setup link?", "That link opens Goose Desktop. Your friend can take the nightly rate from the list, work out the split in Mistral Vibe and type in the two totals."],
  },
  "devin-and-openclaw": {
    lead: "friends",
    intro: "Share a list of morning bus times from Devin Desktop. If the Ridge bus moves to a new stop, a friend can use OpenClaw to update the directions.",
    mine: {
      title: "One tent left to borrow",
      format: "tasks",
      items: ["Decide who gets the last tent", "Write a reply to each camper"],
      prompts: [
        "Our club lends tents in the order people ask for them. Write a rule for the signup page so two campers can’t both reserve the last tent.",
        "Use the rule for two requests that come in a second apart. Jo asks first, then Pat. Write a short reply to each and say how many tents are left.",
      ],
      result: "Mark the tent as taken as soon as Jo gets it. Jo sees “We’ve saved a tent for you.” Pat sees “Sorry, all the tents are taken.”",
    },
    friends: {
      title: "Buses to the hiking trails",
      format: "tasks",
      items: ["Put the buses in time order", "Fix the sign for the Ridge bus"],
      prompts: [
        "List these morning buses from first to last. Quarry leaves stop 3 at 9:20, Meadow leaves stop 1 at 9:05 and Ridge leaves stop 2 at 9:15.",
        "The Ridge bus will now leave stop 4 at 9:25. Update the order and write a sign for people still waiting at stop 2.",
      ],
      result: "Ridge now leaves last. Meadow leaves stop 1 at 9:05, Quarry leaves stop 3 at 9:20 and Ridge leaves stop 4 at 9:25. The sign at stop 2 reads “Take the 9:25 Ridge bus at stop 4.”",
    },
    faq: ["My friend and I share a computer. Can we use one OpenClaw sign-in for the bus list?", "Set up a separate OpenClaw account for each person first. Once you’ve saved the times from Devin Desktop, have your friend check that they can see the list under their own name."],
  },
  "claude-and-grok-bot": {
    lead: "mine",
    intro: "Save the train you picked with Claude on your day trip list. Ask Grok Bot if you can still catch it after a stop at the photo show.",
    mine: {
      title: "A walk between trains",
      format: "research",
      items: ["Which train can I catch after the lookout?", "Do I have time for the photo show too?"],
      prompts: [
        "I arrive at 11:10. Allow 35 minutes to walk to the lookout and enjoy the view, then 10 to get back. When will I be back, and can I catch the 11:45 or noon train?",
        "Add an 18-minute stop at a photo show on the way back. Trains leave at 11:45, noon and 12:30. Which can I catch now and how long will I wait?",
      ],
      result: "You’ll get back at 11:55, just in time for the noon train. If you stop at the show, you’ll get back at 12:13 and wait 17 minutes for the 12:30 train.",
    },
    friends: {
      title: "Packing meals for camp",
      format: "tasks",
      items: ["Pack the two meal boxes", "Tell both cooks where the ladle goes"],
      prompts: [
        "Pack oats and bowls for breakfast, then stew and mugs for dinner. Both cooks need the only ladle. List what goes in each box so we can use it for both meals.",
        "Write a note for each box so the breakfast cook knows where to put the ladle after washing it and the dinner cook knows where to look.",
      ],
      result: "Pack oats, bowls and the ladle for breakfast, with stew and mugs for dinner. Label the first box “Wash the ladle and put it in the dinner box.” Mark the second “Clean ladle goes here.”",
    },
    faq: ["Why can’t I see the train I picked with Claude in Grok Bot?", "Check that you saved the time on the list. Grok Bot won’t see your Claude chat. If Grok Bot can’t sign in, copy the train times into it and add the new plan to the list yourself."],
  },
  "claude-code-and-grok-bot": {
    lead: "mine",
    intro: "Is the kayak shop closed or are the hours missing? Put the weekend hours from Claude Code on a list and check the blank days with Grok Bot.",
    mine: {
      title: "When can I rent a kayak?",
      format: "tasks",
      items: ["Explain a blank day on the calendar", "Write the hours for each day"],
      prompts: [
        "Help me label the kayak shop calendar. Some days have hours, some say the shop is closed and others are blank. A blank means we haven’t heard from the shop yet.",
        "Show what visitors should see for Friday from 2 to 6 pm, a blank Saturday and a closed Sunday. Say which day is worth a call to the shop.",
      ],
      result: "Friday says “2 to 6 pm,” Saturday says “Call for hours” and Sunday says “Closed.” Call about Saturday since the shop hasn’t said whether it’ll be open.",
    },
    friends: {
      title: "Forest photo hunt",
      format: "research",
      items: ["Which photo are we missing?", "Did we get all three kinds of photos?"],
      prompts: [
        "Check our photos against a hunt for tree bark, moss and pine cones. We took two pictures of bark and one of a pine cone. Count each kind just once.",
        "My friend took one photo of pine cones and one of moss. Add those to the first batch and tell us which picture finished the hunt.",
      ],
      result: "You already had bark and pine cones. Your friend’s moss photo completes the set. The second pine cone picture counts as a repeat.",
    },
    faq: ["Does my friend need Claude Code to help with the photo hunt?", "No. Your friend can read your list in ShareList and check their own finds with Grok Bot. If Grok Bot can’t save the answer, your friend can add a note about the moss photo."],
  },
  "copilot-studio-and-opencode": {
    lead: "friends",
    intro: "Save the garden festival prices from Copilot Studio on a shared list. Your friend can use OpenCode to see if you both need a full pass.",
    mine: {
      title: "Bus fares to the lake",
      format: "tasks",
      items: ["Ask which shore the rider wants", "Give the fare for one rider"],
      prompts: [
        "A rider asks “How much is the lake bus on Saturday?” A one-way ride costs $4 to the west shore or $7 to the east shore. Ask one question before giving a price.",
        "The rider answers “Just me, one way to the east shore.” Pick the right Saturday fare ($4 west, $7 east) and write a reply with the day, stop and price.",
      ],
      result: "Ask “Are you going to the east or west shore?” Once the rider answers, say “It’s $7 for a one-way ride to the east shore on Saturday.”",
    },
    friends: {
      title: "Tickets for the garden festival",
      format: "research",
      items: ["How much is a pass with the workshop?", "Can we save money by buying different tickets?"],
      prompts: [
        "A $12 garden pass covers all the talks, and adding the seed workshop costs $5. How much is that in all? Include the $9 workshop-only ticket as a second option.",
        "We both want the workshop, but only I want the talks. Find the cheapest tickets for the two of us and compare that with buying two passes with the workshop.",
      ],
      result: "Your pass with the workshop costs $17. Your friend can get the $9 workshop ticket, so you’ll spend $26 together. That saves $8 over two $17 passes.",
    },
    faq: ["Can I check the bus fare even if Copilot Studio won’t let me sign in to ShareList?", "Yes. Copy the rider’s question and both fares to the list yourself. You can give OpenCode the same prices and the rider’s answer to check the final fare."],
  },
  "jetbrains-and-jetbrains": {
    lead: "friends",
    intro: "You and a friend can paste bird sightings from separate JetBrains AI Assistant chats into one list. Check for repeats before you count them.",
    mine: {
      title: "Tents from smallest to largest",
      format: "tasks",
      items: ["Sort tents by how many people fit", "Add two more tents to the list"],
      prompts: [
        "Put these tents in order from smallest to largest. The tags say 2P, 10P and 4P. The number before P tells you how many people can sleep inside.",
        "Add another 4P tent and a tent with no size tag. Put the older 4P first and save the tent with no tag for last. Show the full order.",
      ],
      result: "Start with 2P, 4P and 10P. Once you add the new tents, the order is 2P, the first 4P, the new 4P, 10P and the tent with no tag.",
    },
    friends: {
      title: "Herons at the two ponds",
      format: "tasks",
      items: ["Count the first two sightings", "Check my friend’s notes for repeats"],
      prompts: [
        "Start a fresh count at each pond when the clock strikes the hour. List one heron per pond per hour. I saw one at Elm Pond at 8:12 and one at Birch Pond at 8:35.",
        "Add my friend’s notes from the same morning. They saw a heron at Elm Pond at 8:42 and again at 9:01. Say which sighting to skip and give the new total.",
      ],
      result: "Both of your sightings count because they’re at different ponds. Skip 8:42 since you already saw a heron at Elm that hour. The 9:01 sighting brings the total to three.",
    },
    faq: ["Can we send both JetBrains AI Assistant answers straight to the bird list?", "We haven’t verified a way to connect JetBrains AI Assistant to a private list. Each of you can paste your own notes into ShareList. If you’re using two chats yourself, label the notes by pond and time."],
  },
  "gemini-and-opencode": {
    lead: "mine",
    intro: "Looking for a short walk? Put the trail lengths from Gemini CLI on your list. Use OpenCode to find which paths are a kilometer or less.",
    mine: {
      title: "Walks of a kilometer or less",
      format: "tasks",
      items: ["Write each trail length in meters", "Check which paths fit my limit"],
      prompts: [
        "Marsh is 960 meters, Bluff is 1.04 km and Elm is 1 km. Give each length in meters, then show what the map says if it rounds to one decimal place in kilometers.",
        "I can walk up to 1 km. Pick the paths that fit using the exact lengths. Which one would slip in by mistake if I went by the map alone?",
      ],
      result: "Marsh is 960 meters, Bluff is 1,040 and Elm is 1,000. The map says 1.0 km for all three. Marsh and Elm fit your limit, but Bluff goes 40 meters over.",
    },
    friends: {
      title: "Finding the right train stop",
      format: "tasks",
      items: ["Find stops that start with Cafe", "Narrow the search to Café Hill"],
      prompts: [
        "I typed “cafe” to find a station. Which names start with those letters out of Café Hill, Cafe Bay and Hill Café? Ignore accents and capital letters.",
        "My friend adds a space and an h to make “cafe h”. Which of the first results still fits? Keep the station’s full name and accent in the answer.",
      ],
      result: "“cafe” finds Café Hill and Cafe Bay. Hill Café starts with Hill, so it stays off the list. Once your friend types “cafe h”, only Café Hill is left.",
    },
    faq: ["How can I tell whether OpenCode can see the trail lengths I saved from Gemini CLI?", "Open the list in your browser and check the numbers first. Ask OpenCode for the length of the Bluff trail. If it can’t read the list, copy the three distances into your question."],
  },
  "github-copilot-and-wabi": {
    lead: "mine",
    intro: "Use GitHub Copilot in VS Code to shorten a ferry ticket. Save the text on a list and open it in Wabi on your phone to see if the two times are clear.",
    mine: {
      title: "When to board the ferry",
      format: "tasks",
      items: ["Fit the pier and time on one line", "Add the time the ferry leaves"],
      prompts: [
        "Shorten “Board at North Pier at 8:40” to fit a line of 22 characters, counting spaces. Keep the word “Board”, the full pier name and the time.",
        "Keep that line. Add a second line of up to 22 characters for the 9:00 sailing to Gull Bay. Make it clear which time to get on and which time we sail.",
      ],
      result: "“Board North Pier 8:40” takes 21 characters. Put “Sail to Gull Bay 9:00” below it. That makes it clear you need to board 20 minutes before the ferry leaves.",
    },
    friends: {
      title: "Table numbers for our picnic",
      format: "shopping",
      items: ["Cards for nine table numbers", "Clips to hold the cards down"],
      prompts: [
        "We need nine table cards. A pack of five costs $4 and a pack of twelve costs $11. Pick the cheapest way to get enough and count the spares.",
        "We’ll use two clips on each card we put out. Clips cost $3 for eight. Work out how many packs to buy and add the cost to the price of the cards.",
      ],
      result: "Two packs of five cards cost $8 and leave one spare. Buy three packs of clips for $9 to get the 18 you need, with six left over. That’s $17 in all.",
    },
    faq: ["I clicked Add to VS Code. How do I see the ferry ticket in Wabi?", "That button starts setup for GitHub Copilot in VS Code. In Wabi, go to Profile, then Connectors and Custom MCP. Leave the optional key blank, sign in and choose the list with the ticket."],
  },
  "github-copilot-and-opencode": {
    lead: "mine",
    intro: "Use GitHub Copilot in VS Code to list the nights you booked a cabin. Save them on ShareList and ask OpenCode when the next guests can arrive.",
    mine: {
      title: "When the cabin is free again",
      format: "tasks",
      items: ["List the nights we’ve booked", "Check two dates for the next guests"],
      prompts: [
        "We arrive at a cabin on June 8 and check out on June 11. List the nights we’ll sleep there. The next guests can come on the day we leave.",
        "Check two possible stays against our booking. One runs from June 10 to 12 and the other from June 11 to 13. Tell me which works and where the dates clash.",
      ],
      result: "You’ve booked the nights of June 8, 9 and 10. Guests arriving June 10 would need the cabin for your last night. They can come June 11 after you check out.",
    },
    friends: {
      title: "A shorter walk to the hill",
      format: "research",
      items: ["Is the tower really nine miles away?", "How much shorter is the walk to the hill?"],
      prompts: [
        "Our trail guide adds up miles from the start to the brook (1.5), hill (3) and tower (4.5). Check its claim that the tower is 9 miles away.",
        "My friend wants to turn back at the hill, 3 miles from the start. Work out the round trip and how many miles we’d save over walking to the tower and back.",
      ],
      result: "The tower is 4.5 miles away because each distance starts at the same spot. It’s 9 miles there and back. Turn at the hill for a 6-mile walk and save 3 miles.",
    },
    faq: ["Does a friend using OpenCode need my VS Code settings to check the cabin dates?", "Just put the arrival and checkout dates on the list. Your friend can check those dates in OpenCode under their own account. Keep your GitHub Copilot settings on your computer."],
  },
  "copilot-studio-and-devin": {
    lead: "friends",
    intro: "Add your check-in note from Copilot Studio to the cabin list. A friend can use Devin Desktop to check where to get a key when the desk closes.",
    mine: {
      title: "Returning a bike at noon",
      format: "research",
      items: ["Do I pay for a full day if I return early?", "What if the bike shop cancels my rental?"],
      prompts: [
        "Write a reply to a rider who paid $20 for a day and brought the bike back at noon. The shop charges the same price even when riders return early.",
        "Now suppose the shop cancels before the rider picks up that bike. The shop gives a full refund in that case. How much does the rider get back in each case?",
      ],
      result: "If you bring the bike back at noon, you still pay the full $20. If the shop cancels before you pick it up, you get all $20 back.",
    },
    friends: {
      title: "Picking up the cabin key",
      format: "tasks",
      items: ["Tell us where to go at 4:45", "Clear up what happens right at 5"],
      prompts: [
        "Tell us where to pick up our cabin key at 4:45 pm. The lodge desk opens at 3 pm and closes at 5 pm. Once it closes, guests use the self-service kiosk.",
        "My friend gets in at 5 pm, when the desk is already closed. The note says “Use the kiosk after 5 pm.” Rewrite it to cover that exact minute too.",
      ],
      result: "You can get your key at the lodge desk at 4:45. For your friend, the note should say “If you arrive at 5 pm or later, pick up your key at the kiosk.”",
    },
    faq: ["My friend saved the key pickup note in Devin Desktop. Why can’t I see it in Copilot Studio?", "Check that the note made it onto your shared list. In Copilot Studio, check the agent’s Tools to see which account it uses. If you can’t connect it, copy the hours into your question."],
  },
  "hark-and-muse": {
    lead: "mine",
    intro: "Copy the boat time you picked in Hark to your list. Ask Muse if you can fit in a studio visit after the gallery tour, then add its answer by hand.",
    mine: {
      title: "An afternoon of island art",
      format: "research",
      items: ["Which boat gets me to the gallery by 2?", "Can I visit the print studio after the tour?"],
      prompts: [
        "Pick the latest boat I can take for a 2 pm gallery tour. Boats reach the dock at 1:20, 1:45 and 2:10. It takes 12 minutes to walk to the gallery.",
        "After that boat ride, allow 50 minutes for the 2 pm tour and 8 minutes to walk to the print studio. How close will I get to its 3 pm cutoff?",
      ],
      result: "Take the boat that docks at 1:45. You’ll get to the gallery at 1:57 and finish the tour at 2:50. You can reach the studio by 2:58, with two minutes to spare.",
    },
    friends: {
      title: "A sketchbook for the trail",
      format: "shopping",
      items: ["A sketchbook for my jacket pocket", "A pouch for the book and a pencil"],
      prompts: [
        "My jacket pocket is 15 by 21 cm. Pick the biggest sketchbook that fits from three sizes, 12 by 18, 14 by 20 and 16 by 22 cm.",
        "Find a pouch for that book and a 21 cm pencil laid flat along the long side. Compare two inside sizes, 15 by 20 and 16 by 23 cm.",
      ],
      result: "The biggest book that fits your pocket is 14 by 20 cm. Choose the 16 by 23 cm pouch. The other one is a centimeter too short for the pencil.",
    },
    faq: ["Do my friend and I need to connect Hark and Muse to share the sketchbook sizes?", "You can paste the size you chose in Hark into ShareList. Your friend can give Muse that size and the pouch options, then type in the answer. We haven’t verified a private list connection for either app."],
  },
  "chatgpt-and-mistral": {
    lead: "mine",
    intro: "Save a bird walk invite from ChatGPT on your club list. If the meeting spot changes, use Mistral Vibe to check that the old spot is gone.",
    mine: {
      title: "A new spot for Sunday’s walk",
      format: "tasks",
      items: ["Write a note about the bird walk", "Change where we meet"],
      prompts: [
        "Write a short note for our club. We’re meeting at Stone Gate on Sunday at 8 am for a bird walk. We have binoculars people can borrow.",
        "We’ll meet at Oak Arch instead. Give the note a subject line that calls out the change, remove the old spot and keep the other details.",
      ],
      result: "Change Stone Gate to Oak Arch and use “New meeting spot for Sunday’s bird walk” as the subject. The note can say “Meet at Oak Arch at 8 am Sunday. We’ll have binoculars to lend.”",
    },
    friends: {
      title: "Train passes for the weekend",
      format: "research",
      items: ["Which trains does the pass cover?", "How much would we save with two passes?"],
      prompts: [
        "Each of us takes a Friday express, two local trains on Saturday and one on Sunday. Which rides does a pass for local trains on Saturday and Sunday cover?",
        "A pass costs $15, each local ride costs $6 and the express costs $11. Add up the whole trip for both of us with passes and with single tickets.",
      ],
      result: "Each pass covers three local rides. With passes and two Friday tickets, you’ll pay $52 for both of you. Single tickets cost $58, so the passes save you $6.",
    },
    faq: ["My friend calls their app Le Chat. Can they still help with a note I wrote in ChatGPT?", "Le Chat is now called Mistral Vibe. Put the draft on the list. If your friend can’t connect their app, they can check the public notice in Mistral Vibe and paste the new wording into ShareList."],
  },
  "copilot-studio-and-mistral": {
    lead: "mine",
    intro: "Two more friends want to camp with you. Save the campsite rules from Copilot Studio on your list and ask Mistral Vibe if one site is still enough.",
    mine: {
      title: "Room for two more campers",
      format: "research",
      items: ["Can three of us share one campsite?", "How many sites do we need for five people?"],
      prompts: [
        "Three of us are bringing two tents that sleep three people each. Each campsite allows up to four people and two tents. Find the fewest sites we need.",
        "Two more people are joining us with no extra tents. Use the same rules and tell us how to split the group between tents and sites.",
      ],
      result: "Three campers and both tents fit on one site. With five people you’ll need two sites. Put one tent on each site, with three people in one tent and two in the other.",
    },
    friends: {
      title: "Guests at the paddling club",
      format: "tasks",
      items: ["Check the fee for my two guests", "Add a second club member"],
      prompts: [
        "I’m bringing two guests on a club paddle. Each member can bring one guest free and pays $8 for each extra guest. Tell me what I’ll owe.",
        "A friend who’s also a member is coming along. We can each bring one of the two guests. Work out the new cost and explain it in one line.",
      ],
      result: "On your own, you’d pay $8 for the second guest. With your friend along, each of you can bring one guest free, so neither of you owes a guest fee.",
    },
    faq: ["Our club has Mistral Vibe set up. Will Copilot Studio see our guest list too?", "Copilot Studio needs its own connection. Check who can use the club’s agent and whose account it uses first. To check the fee, you can just give it the guest count and leave the names off."],
  },
  "claude-and-opencode": {
    lead: "friends",
    intro: "Put the weekend walk schedule you made in Claude on a shared list. A friend can use OpenCode to see if two walk leaders can trade days.",
    mine: {
      title: "A treasure hunt by the harbor",
      format: "tasks",
      items: ["Put the clues in order", "Hide the last clue until it’s time"],
      prompts: [
        "Players start with the bell clue, then solve the anchor clue to reach the lighthouse. List the clues in order and show just one at a time.",
        "Our game shows both the anchor and the lighthouse when I solve the bell clue. Which clue should I see now and when should the other one appear?",
      ],
      result: "The clues go from bell to anchor to lighthouse. Once you solve the bell clue, you should see just the anchor. Save the lighthouse for after you solve the anchor clue.",
    },
    friends: {
      title: "Who’s leading each walk?",
      format: "research",
      items: ["Who can lead on Friday, Saturday and Sunday?", "Can the weekend leaders trade days?"],
      prompts: [
        "Give each person one walk to lead and note their free days. Sam can do Friday or Saturday, Jo can do Saturday or Sunday and Luis can only do Friday.",
        "The Saturday and Sunday leaders want to trade places. Check both people’s free days and tell us who would need to change their plans.",
      ],
      result: "Luis takes Friday, Sam takes Saturday and Jo takes Sunday. Jo can lead on Saturday, but Sam would have to free up Sunday for the swap to work.",
    },
    faq: ["How much of my Claude chat does a friend need to check the walk schedule in OpenCode?", "Just share the days each person can lead and the plan you picked. Your friend can use those details in OpenCode and add the answer to the list without seeing your chat."],
  },
  "cline-and-gemini": {
    lead: "mine",
    intro: "The bus app keeps showing Saturday’s times on Sunday. Save the times you checked in Cline on one list and use Gemini CLI to see where the mix-up starts.",
    mine: {
      title: "The first bus on Sunday",
      format: "tasks",
      items: ["Find the wrong bus time", "Try switching days twice"],
      prompts: [
        "Route 6 starts at 8 am Saturday and 10 am Sunday. My app saves one time per route. What goes wrong if I check Saturday first and then Sunday?",
        "Suppose the app now remembers the time for each day of the week. List the times I should see as I pick Saturday, Sunday and Saturday again on Route 6.",
      ],
      result: "The app remembers Saturday’s 8 am bus and shows it again on Sunday. Once it keeps the days separate, you’ll see 8 am, then 10 am, then 8 am.",
    },
    friends: {
      title: "A spot on the trail cleanup crew",
      format: "tasks",
      items: ["Fill the spot when Lee drops out", "Check what a second tap would do"],
      prompts: [
        "Ari and Lee have the only two spots for trail cleanup. Nina joined the waitlist first, then Ben. Lee drops out, so tell us who’s helping and who’s still waiting.",
        "My friend tapped the button to cancel Lee’s spot twice. Explain why that should only free up one spot, then list who’s helping and who’s still waiting.",
      ],
      result: "Nina gets Lee’s spot. The second tap can’t free up a spot because Lee’s already off the team. Ari and Nina are helping, and Ben is still waiting.",
    },
    faq: ["Where do I sign in if Cline and Gemini CLI can’t find the bus list?", "In Cline, open Configure for the ShareList server and look for Authenticate. In Gemini CLI, type /mcp auth sharelist. If either app can’t sign in, copy the times from the list into your question."],
  },
  "instinct-and-opencode": {
    lead: "mine",
    intro: "Ask Instinct by text for a shorter bus notice. Paste the reply into your list and have OpenCode count the spaces and letters before you put up the sign.",
    mine: {
      title: "A short sign for the lake bus",
      format: "tasks",
      items: ["Shorten the bus notice", "See if the line fits the sign"],
      prompts: [
        "Shorten “The lake bus now leaves from bay 6 at noon” for a small sign. Keep the words Lake, bus, noon and bay 6.",
        "Count every letter, number and space in that line. The sign fits 22 characters. Shorten the line if needed and say how much room is left.",
      ],
      result: "“Lake bus noon bay 6” takes 19 characters with spaces. It fits with three spaces left and tells riders where to go and when.",
    },
    friends: {
      title: "Stamps for a trail passport",
      format: "research",
      items: ["Can we tell the three stamps apart?", "Would three letters work better?"],
      prompts: [
        "Hikers get a stamp at Pine, Pier and Peak. Make a stamp for each stop using its first two letters in capitals. Tell us which ones look the same.",
        "Try the first three letters of each stop instead. Show what we’d print on the stamps and check that each stop has its own mark.",
      ],
      result: "Pine and Pier would both say PI, while Peak would say PE. Three letters fix that. Use PIN for Pine, PIE for Pier and PEA for Peak.",
    },
    faq: ["Can I give Instinct just the stop names if a friend is using OpenCode?", "Text Instinct the three names and the stamp idea. Paste its reply into the list for your friend to check in OpenCode. We haven’t verified a way for Instinct to open a private list."],
  },
  "claude-and-jetbrains": {
    lead: "mine",
    intro: "Ask Claude for the next club hike date and put it on your list. Check the next month in JetBrains AI Assistant and paste that date in yourself.",
    mine: {
      title: "Hikes on the second Saturday",
      format: "research",
      items: ["Which Saturday should we meet this month?", "Can we just add four weeks for the next hike?"],
      prompts: [
        "Our club hikes on the second Saturday of each month. Suppose a 31-day month starts on a Saturday. List the Saturdays and pick our hike date.",
        "Use those dates and the 31-day month to find the second Saturday of the next month. Is it four weeks after the first hike or would we show up early?",
      ],
      result: "This month’s Saturdays are the 1st, 8th, 15th, 22nd and 29th. Hike on the 8th, then on the 12th next month. Four weeks would put you on the 5th, a week early.",
    },
    friends: {
      title: "A trail map in black and white",
      format: "tasks",
      items: ["Pick a line style for each path", "Find the mix-up on the printed map"],
      prompts: [
        "Our map has three paths, Lake, Wood and Moor. Draw Lake as a solid line. Put the other two in alphabetical order and give the first dashes and the second dots.",
        "My friend’s printout has a solid line for Lake and dashed lines for both Wood and Moor. Check the map key and tell us which line to fix.",
      ],
      result: "Lake should be solid, Moor should have dashes and Wood should have dots. Change the Wood line to dots on the printout so nobody mistakes it for Moor.",
    },
    faq: ["Can my friend check the trail map from Claude in JetBrains AI Assistant without opening the whole list?", "Give your friend just the path names and line styles. They can check them in JetBrains AI Assistant and tell you which line to fix. You can add the change to the list yourself."],
  },
  "jetbrains-and-openclaw": {
    lead: "friends",
    intro: "Paste the dinner count from JetBrains AI Assistant into your camp list. A friend can use OpenClaw to update it when someone changes their order.",
    mine: {
      title: "Checking the camera bag",
      format: "tasks",
      items: ["Check the first bag of gear", "Count what came back later"],
      prompts: [
        "We lent out a camera, a tripod and a small plate that clips the camera onto the tripod. Only the camera and tripod came back. Write a note about what’s missing.",
        "The borrower brings the plate and another tripod. Check those against the first return. Is the kit complete, and what should I set aside?",
      ],
      result: "The first bag was missing the clip-on plate. Now that it’s back, the kit is complete. Set the extra tripod aside to find out who it belongs to.",
    },
    friends: {
      title: "Dinner orders for camp",
      format: "tasks",
      items: ["Count the noodle and rice orders", "Update dinner for two campers"],
      prompts: [
        "Count the servings for tonight and list who gets each dish. Kim and Ben want noodles, Ana wants rice and Max hasn’t picked yet.",
        "Ben switches to rice and Max picks noodles. Update the first count and show who gets each meal so we don’t cook an extra serving.",
      ],
      result: "You started with two orders of noodles, one of rice and one person still deciding. Now Kim and Max get noodles, and Ben and Ana get rice. Make two servings of each.",
    },
    faq: ["Can my friend check the dinner count on a computer other people use for OpenClaw?", "Set up separate OpenClaw accounts first. Paste the first count from JetBrains AI Assistant into ShareList, then have your friend check that they’re signed in to their own account before reading it."],
  },
} satisfies PairBatch;
