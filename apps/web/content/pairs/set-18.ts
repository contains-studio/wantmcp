import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "github-copilot-and-kiro": {
    lead: "mine",
    intro: "How often did it rain in the school garden? Ask GitHub Copilot in VS Code to put the week’s notes on one list. Use Kiro to count the rainy days.",
    mine: {
      title: "A week of rain in the school garden",
      format: "tasks",
      items: ["Write out the garden club’s rain notes", "Count the days we saw rain"],
      prompts: [
        "Our garden club wrote down T, 0, 0, T, ?, 0, T from Monday to Sunday. T means a few drops, 0 means dry and ? means nobody checked. Write out the week in plain words.",
        "Use those notes to count the rainy days. A few drops count as rain. How many days did we check, and which day should we leave out?",
      ],
      result: "We saw a few drops on Monday, Thursday and Sunday. Tuesday, Wednesday and Saturday were dry. That’s rain on 3 of the 6 days we checked. We missed Friday.",
    },
    friends: {
      title: "Peas and beans at the seed swap",
      format: "tasks",
      items: ["Tell two bags of seeds apart", "Update the list after we move a bag"],
      prompts: [
        "My friend and I each brought a bag marked “14” to a seed swap. One holds peas on the red table and one holds beans on the blue table. Suggest short labels that will still work if we move the bags.",
        "We moved the peas to the blue table, where the beans already are. Use the labels we picked to write a line for each bag so volunteers can find them.",
      ],
      result: "Write “Peas 14” and “Beans 14” on the bags. Now the list says “Peas 14 at the blue table” and “Beans 14 at the blue table.” Only the spot for the peas changed.",
    },
    faq: ["Should my friend copy my VS Code settings to use the seed list in Kiro?", "No. Each of you can add the same ShareList server address in your own app. Use personal settings in VS Code and user settings in Kiro. We haven’t tested either connection yet."],
  },
  "claude-and-claude-code": {
    lead: "mine",
    intro: "Keep one night’s photos together, even after midnight. Save a tip from Claude on your list, then ask Claude Code which photos go in the same album.",
    mine: {
      title: "Late photos from the star party",
      format: "tasks",
      items: ["Pick a date for photos taken after midnight", "Sort three photos into the right albums"],
      prompts: [
        "I keep one album for each night we watch the stars. A new album starts at noon and runs until just before noon the next day. Explain which date to use for a photo taken after midnight.",
        "Use that rule for photos taken May 3 at 11:50 pm, May 4 at 12:10 am and May 4 at noon. Which two go together? Give the date for each album.",
      ],
      result: "Before noon, use the day before. Put the 11:50 pm and 12:10 am photos in the May 3 album. The photo taken at noon starts the May 4 album.",
    },
    friends: {
      title: "Bee counts from two gardens",
      format: "research",
      items: ["Which garden got more bee visits per ten minutes?", "What should we put on the club board?"],
      prompts: [
        "I saw 18 bee visits in 30 minutes at Birch Garden. My friend saw 12 in 20 minutes at Alder Garden. How many visits did each garden average in ten minutes?",
        "Write a line for each garden on the club board. Give both gardens the same place if their averages match. Put names in A to Z order when there’s a tie.",
      ],
      result: "Both gardens averaged 6 bee visits every ten minutes. Put “1st place, Alder Garden” on the first line and “1st place, Birch Garden” on the next.",
    },
    faq: ["I already use ShareList in Claude. Do I need to add it again in Claude Code?", "Sign in to the same Claude account and type /mcp in Claude Code. If ShareList is there, ask for the star party list by name. Only add the server if it’s missing."],
  },
  "cursor-and-opencode": {
    lead: "friends",
    intro: "You and a friend liked different parts of an otter video. Save your picks on one list with Cursor. Your friend can use OpenCode to plan the cuts.",
    mine: {
      title: "Sunrise photos in order",
      format: "tasks",
      items: ["Fix the time on the reeds photo", "Find a spot for the brook photo"],
      prompts: [
        "My camera was four minutes fast. It says I took a photo of the reeds at 5:48 am. My phone had the right time and shows a pine tree at 5:45 am. Which photo came first? Give both real times.",
        "My camera was four minutes fast for both the reeds and a brook it shows at 5:50 am. Put all three photos in order by the time I took them. Which two would swap places if I used the times on the photos?",
      ],
      result: "The reeds came first at 5:44 am, then the pine at 5:45 am and the brook at 5:46 am. If you skip the clock fix, the pine shows up before the reeds.",
    },
    friends: {
      title: "A short video of the otters",
      format: "tasks",
      items: ["Keep the best part of the swim just once", "Cut the pause before the dive"],
      prompts: [
        "My friend likes the part of our otter video from 8 to 19 seconds. I like the part from 15 to 24 seconds. Where should we start and stop the clip to keep both picks without showing any part twice?",
        "The otter dives from 25 to 29 seconds. Add the dive to our plan but skip the pause before it. Give the start and end of each clip and the total time we’ll show.",
      ],
      result: "Keep seconds 8 to 24 for the swim. Skip one second, then show the dive from 25 to 29. That gives you 16 seconds of swimming and 4 of diving, or 20 seconds in all.",
    },
    faq: ["How can I check that OpenCode sees the photo times I saved in Cursor?", "Run opencode mcp list in your terminal. If ShareList needs you to sign in, run opencode mcp auth sharelist and choose the photo list. Ask for the time on the reeds photo and check it against your list."],
  },
  "claude-code-and-goose": {
    lead: "mine",
    intro: "When is the temperature on the pier sign too old to trust? Save a time limit from Claude Code on your list. Try a late reading in Goose.",
    mine: {
      title: "The temperature sign at the pier",
      format: "tasks",
      items: ["Decide when to hide the temperature", "Check what the sign says at 11 am"],
      prompts: [
        "The pier sign should hide a temperature once it’s 15 minutes old. We took a reading at 10:42 am. What’s the last minute we can show it? When should the sign switch to “Waiting for an update”?",
        "The 10:42 am temperature didn’t reach the sign until 10:59 am. Use the time we took it to decide if the sign should show it. What should people see at 11 am if there’s no newer reading?",
      ],
      result: "The sign could show that temperature through 10:56 am. It was too old by 10:57 am, so it came in too late to show at all. At 11 am the sign should say “Waiting for an update.”",
    },
    friends: {
      title: "Family photos with missing dates",
      format: "tasks",
      items: ["Label the photos with the dates we know", "Pick photos for two album searches"],
      prompts: [
        "We have a picnic photo from 1923, a beach photo from sometime in the 1920s and a porch photo with no date. Write a label for each so my friend won’t have to guess a year.",
        "Use those labels to choose photos for someone looking for the 1920s. Which ones should show up if they ask for 1923 alone? Leave out anything we can’t be sure about.",
      ],
      result: "Use “Picnic, 1923”, “Beach, 1920s” and “Porch, date unknown”. The 1920s search finds the picnic and beach photos. Only the picnic has a firm date of 1923.",
    },
    faq: ["What if Goose asks for extra sign-in details I don’t have?", "Leave Claude Code connected. Copy the pier sign rule from your list into Goose, then paste the answer back on the second task. We haven’t tested ShareList sign-in with Goose yet."],
  },
  "grok-bot-and-jetbrains": {
    lead: "mine",
    intro: "Save a sample postcard address from Grok Bot on your list. Paste it into JetBrains AI Assistant to check if the city and state will stay in one column.",
    mine: {
      title: "City names on the postcard list",
      format: "tasks",
      items: ["Keep the city and state in one box", "Check the two postcard rows"],
      prompts: [
        "My postcard list has two columns, Name and Place. My spreadsheet starts a new column at each comma unless I put quotes around the whole entry. Write a row for Jo from Portland, Maine.",
        "Use the same trick for Sam from Bend, Oregon. Show both rows. How many columns would the spreadsheet make if we left out the quotes?",
      ],
      result: "Use Jo,\"Portland, Maine\" on one line and Sam,\"Bend, Oregon\" on the next. The quotes keep each place together. Without them you’d get three columns instead of two.",
    },
    friends: {
      title: "Coldest spots in town",
      format: "tasks",
      items: ["Put two chilly spots in order", "Add a park at zero and a missing report"],
      prompts: [
        "Our weather page puts Hill at −2°C ahead of Lake at −11°C. My friend wants the coldest place first. Which should come first, and why?",
        "Keep those two spots and add West Park at 0°C. East Park hasn’t called in yet. Write the full list from coldest to warmest, with a note at the end for any missing report.",
      ],
      result: "Lake is colder because −11 is below −2. List Lake at −11°C, Hill at −2°C and West Park at 0°C. Finish with “East Park, waiting for a report.” Zero is a real reading.",
    },
    faq: ["How do we get the postcard rows from JetBrains AI Assistant onto our list?", "Copy the sample rows from the chat and paste them into the task yourself. We haven’t verified that JetBrains AI Assistant can open a private list or that Grok Bot can save a reply there."],
  },
  "zed-and-zed": {
    lead: "mine",
    intro: "Use one Zed Agent chat to put the heights of two tomato plants on a list. In a new chat, check the chart when you switch from centimeters to meters.",
    mine: {
      title: "A chart for my tomato plants",
      format: "tasks",
      items: ["Show both plant heights in meters", "Try the Meters button twice"],
      prompts: [
        "My tomato plants are 25 cm and 80 cm tall. My chart goes up to 100 cm. If I click Meters, what numbers should appear above the plants and at the top of the chart?",
        "I click Meters again, then Centimeters. What should I see after each click? Give me one way to keep the plants from looking shorter each time I click Meters.",
      ],
      result: "Each click on Meters should show 0.25 m and 0.8 m on a chart that goes up to 1 m. Start from the saved heights each time. Switch back and you’ll see 25 cm and 80 cm on a chart that goes up to 100 cm.",
    },
    friends: {
      title: "Two stars close together on a sky map",
      format: "tasks",
      items: ["Check how close a click needs to be", "Choose the star closest to the mouse"],
      prompts: [
        "My friend and I are making a sky map. You can click up to 5 pixels from a star to see its name. A pixel is one tiny dot on the screen. Do clicks 5 and 6 dots away count?",
        "On our sample map, the mouse is 5 dots from a star we call Ruby and 2 from one we call Hazel. If both are close enough, pick the closer one. Which name should I see under the mouse and which star should open?",
      ],
      result: "A click 5 dots away counts. A click 6 dots away misses. Both stars are close enough in the second example, but Hazel is closer. Show “Hazel” under the mouse and open Hazel when you click.",
    },
    faq: ["Do my friend and I need to fill in the Authorization box in Zed Agent?", "You can each leave it blank when adding the server. That lets Zed ask you to sign in. Use your own accounts and check that you both see the star map task. We haven’t tested this connection yet."],
  },
  "instinct-and-openclaw": {
    lead: "mine",
    intro: "Does a second flash from the same firefly count? Copy the rule from Instinct to your list, then ask OpenClaw to work out your total.",
    mine: {
      title: "One minute of firefly flashes",
      format: "tasks",
      items: ["Write a short rule for the firefly count", "Try the rule on two fireflies"],
      prompts: [
        "I need a short text for our firefly count. Tell everyone to count every flash for one minute, even if the same bug lights up again. Keep it under 65 characters.",
        "In one minute, one firefly lit up three times and another lit up twice. Use the rule we wrote. What should I put on the count sheet so it’s clear what the number means?",
      ],
      result: "Text “Count every flash for one minute, even repeats.” Write “5 flashes in 1 minute” on the sheet. The two fireflies lit up five times between them.",
    },
    friends: {
      title: "When did the last ice melt?",
      format: "research",
      items: ["How close can we get to the day the pond thawed?", "What does my friend’s photo tell us?"],
      prompts: [
        "I saw ice on the pond at noon on March 8. At noon on March 12 it was gone. The pond didn’t freeze again. Between which two times did the last ice melt?",
        "My friend has a photo from noon on March 10 that still shows ice. Use that with the earlier notes to write a caption. Give the shortest time span we can be sure of.",
      ],
      result: "The first two checks were four days apart. The photo narrows that to two days. Try “The last ice melted after noon on March 10 and by noon on March 12.”",
    },
    faq: ["My friend and I share a copy of OpenClaw. Can we both check the pond notes?", "Set up separate OpenClaw accounts before you connect the list. Paste only the public pond notes into Instinct and copy its reply back to the list yourself. Your friend can read it in a browser too."],
  },
  "mistral-and-muse": {
    lead: "friends",
    intro: "Use Mistral Vibe to mark the trail stops you missed on one list. A friend can paste those stops into Muse to plan the next fern hunt.",
    mine: {
      title: "How old is the boat in the lobby?",
      format: "tasks",
      items: ["Write a sign with both dates", "Make the age of the model clear"],
      prompts: [
        "The museum has a wooden model boat built in 1984 from plans drawn in 1902. Write a sign of fewer than 25 words. Start with the plans and give both dates.",
        "A visitor read the sign and thought the model was built in 1902. Rewrite it in fewer than 18 words. Put the year the model was built first and keep the date of the plans.",
      ],
      result: "Start with “Boat plans from 1902 inspired this wooden model, built in 1984.” The clearer sign reads “Built in 1984, this wooden model follows boat plans drawn in 1902.”",
    },
    friends: {
      title: "A fern hunt on the park trail",
      format: "research",
      items: ["Which parts of the trail still need a walk?", "Where should the next fern hunt start?"],
      prompts: [
        "Our trail has six stops in order from A to F. I checked A, B and C for ferns. My friend checked C and F. Which stop did we both visit, and which ones did we miss?",
        "Our next volunteer starts at F and walks toward A. They only have time to check the first stop we missed. Which one is that? What will be left for us?",
      ],
      result: "We both checked C. We missed D and E. The volunteer will get to E first from F, so we’ll still need someone to check D.",
    },
    faq: ["Can I still work on the sign if I can’t add ShareList in Mistral Vibe?", "Yes. An admin can check the connector settings in Vibe Work. For now, copy the public draft into Muse and paste the new sign back on your list. We haven’t verified a direct way to connect Muse."],
  },
  "cline-and-cline": {
    lead: "friends",
    intro: "Your friend’s step counter reset during a walk. Keep the numbers on one list and use your own Cline chats to see where the chart needs a gap.",
    mine: {
      title: "Photo credits for the wildflower album",
      format: "tasks",
      items: ["Keep each club’s name with its photo", "Check the credits after sorting by flower"],
      prompts: [
        "My album shows photo 8 by Moss Club first and photo 3 by Park Team second. Should I save each club’s name with the photo number or with its spot in the album? Why?",
        "Photo 8 shows a violet and photo 3 shows an aster. Write the photo credits in A to Z order by flower. What would go wrong if the club names stayed in their old spots?",
      ],
      result: "Save each club’s name with the photo number. The new order is “Aster by Park Team” then “Violet by Moss Club.” If the names stayed put, both clubs would get credit for the wrong photo.",
    },
    friends: {
      title: "A step counter that started over",
      format: "tasks",
      items: ["Find when the step count went back to zero", "Fill in the walking chart"],
      prompts: [
        "My friend wrote down the number on a step counter at four stops. It showed 91, 97, 3 and 8. List the counts in order and mark where the counter went back to zero.",
        "Use the notes to work out how many steps we took between each pair of stops. Leave a gap where we can’t tell. Why can’t we just put 3 there?",
      ],
      result: "The counts went from 91 to 97, dropped to 3, then rose to 8. Mark 6 steps, leave a gap, then mark 5 steps. The 3 only counts steps after the restart between stops 2 and 3.",
    },
    faq: ["Can I run Cline in a terminal while my friend uses the Cline extension?", "Try cline mcp in your terminal. Your friend can open MCP Servers and choose Remote Servers in the extension. We haven’t tested either setup, so check that you can both see the step count first."],
  },
  "opencode-and-opencode": {
    lead: "friends",
    intro: "Save the free seats for the school play on one list in OpenCode. A friend can use their own OpenCode chat to see if three of you can sit together.",
    mine: {
      title: "Packing a museum loan",
      format: "tasks",
      items: ["Write down each tag we need once", "Check the tags on the tray"],
      prompts: [
        "The museum asked for items 31 through 33, plus 33 and 35. They only need one of each. Write out every tag number I should look for while packing.",
        "My tray has tags 31, 33, 34 and 35. Check them against the packing list. Which item should I take off and which one should I add?",
      ],
      result: "You need 31, 32, 33 and 35. There are four things on the tray, but one is wrong. Take off 34 and put 32 in its place.",
    },
    friends: {
      title: "Seats for the school play",
      format: "tasks",
      items: ["Find seats where we can sit together", "Make room for one more friend"],
      prompts: [
        "My friend and I want two seats next to each other in the same row. Seats 3, 4, 6 and 8 are free. Which pair should we pick? Keep the other free seat numbers in the note too.",
        "One more friend wants to sit with us. Seat 5 just opened up. Keep the two seats we picked and find a third right beside them. Which seats will still be free?",
      ],
      result: "Start with seats 3 and 4. That leaves 6 and 8. When 5 opens up, the three of you can sit in 3, 4 and 5, with 6 and 8 still free.",
    },
    faq: ["How do I make sure my friend uses the same seat numbers in OpenCode?", "Save all the free seats and your first pick on the list. Your friend can check the numbers there from their own account. If either chat can’t find ShareList, run opencode mcp list to check the connection."],
  },
  "cursor-and-grok": {
    lead: "mine",
    intro: "Use Cursor to count how many walks included a heron sighting. Put that number on your list so Grok can check the bird club’s headline.",
    mine: {
      title: "How often we saw a heron",
      format: "research",
      items: ["What share of our walks had a heron sighting?", "Does our headline count the right thing?"],
      prompts: [
        "Our bird club saw a heron six times over ten walks. Those sightings all came on four walks. What percent of walks had at least one sighting? Explain which number to use.",
        "The headline says “We saw a heron on six out of ten walks.” Check that against the club’s numbers. Fix the headline using walks out of ten so readers won’t need a percent.",
      ],
      result: "Count the four walks with a sighting. That’s 40% of the walks, even though people saw a heron six times. Try “We saw a heron on four out of ten walks.”",
    },
    friends: {
      title: "Two picnic spots with the same name",
      format: "tasks",
      items: ["Tell the two Oak Groves apart on the map", "Point the group to the right picnic spot"],
      prompts: [
        "My friend searched the park map for Oak Grove. There’s one by the lake and one by the playground. Write two short names so we can tell which is which when we search.",
        "We picked the spot by the playground. Use the map names we wrote to tell our friends which one to tap and what the map should highlight.",
      ],
      result: "Show “Oak Grove by the lake” and “Oak Grove by the playground.” Tell everyone to tap “Oak Grove by the playground.” The map should mark just that spot.",
    },
    faq: ["What if Grok doesn’t offer a way to sign in to check my headline?", "Paste the public walk totals and your headline into Grok. Copy the corrected line onto your list. We haven’t verified that Grok can sign in and save the line for you."],
  },
  "codex-and-devin": {
    lead: "friends",
    intro: "You and a friend counted shells at two beaches. Use Codex to list the months you each visited. Your friend can use the list in Devin Desktop to spot gaps.",
    mine: {
      title: "Back to my spot in the fossil gallery",
      format: "tasks",
      items: ["Note where I was before I opened a fossil", "Check where Back should take me"],
      prompts: [
        "On the museum site, I chose Fossils, sorted oldest first and went to page 3. I used my keyboard to open fossil 66. What should the site remember so I can come back to the same spot?",
        "Use those notes to describe what I should see after I press Back. Which fossil should my keyboard select so I can move on to the next one?",
      ],
      result: "Save the Fossils choice, oldest first, page 3 and fossil 66. Back should show page 3 of Fossils in that order, with 66 still selected so you can keep going.",
    },
    friends: {
      title: "Shell counts at two beaches",
      format: "tasks",
      items: ["Pick months when we both counted shells", "Explain two gaps in the beach chart"],
      prompts: [
        "I counted shells at North Beach in April, May and July. My friend counted at South Beach in May, June and July. Which months can we show side by side? Note which counts are missing too.",
        "Use the missing counts to write a note under the chart. Name the two months we left out and the beach we missed in each. Keep it under 20 words.",
      ],
      result: "We can show May and July side by side. Add “We missed South Beach in April and North Beach in June.”",
    },
    faq: ["Can a friend open my museum preview in Devin Desktop if the address starts with localhost?", "A localhost link opens a site on the computer you’re using. Your friend would need their own copy of the site to try it. You can still put the steps on your list and ask them where Back should go."],
  },
  "cursor-and-kiro": {
    lead: "mine",
    intro: "Save the times from your tide chart on a list with Cursor. Ask Kiro what the chart should show when you press the right arrow key at the last time.",
    mine: {
      title: "Using the arrow keys on a tide chart",
      format: "tasks",
      items: ["Follow the tide chart with the Right key", "Try an extra key press at the end"],
      prompts: [
        "My tide chart shows the water level at 6 am, noon and 6 pm. I start at 6 am. Each press of the Right key takes me to the next time. What time should light up after each of two presses?",
        "Now I press Right once more, then Left. The arrow keys should stop at the ends of the chart. Which time should light up after each press, and what time should the little box above it show?",
      ],
      result: "From 6 am, you’ll reach noon and then 6 pm. Press Right again and 6 pm stays lit, with 6 pm in the box. Press Left and both go back to noon.",
    },
    friends: {
      title: "A mile on the trail map",
      format: "tasks",
      items: ["Work out what the map’s short line means", "Check the distance after we zoom in"],
      prompts: [
        "My friend is adding a line in the corner of our trail map to show distance. A one-mile trail looks two inches long on my screen. The line is one inch long. What distance should we print beside it?",
        "Now we zoom in until that same mile looks four inches long. Our line is still one inch long. What should its label say now? Explain why the old label would be wrong.",
      ],
      result: "The line starts at half a mile. After you zoom in, it covers a quarter mile. Keeping the old label would make the trail seem twice as long as it really is.",
    },
    faq: ["Does clicking Add to Cursor or Add to Kiro share my whole tide chart?", "The links only carry the details needed to add the ShareList server. Check the address and choose your list when you sign in. We haven’t tested Kiro yet, so check that it can find the times you saved."],
  },
  "claude-code-and-cline": {
    lead: "mine",
    intro: "Use Claude Code to save two years of bloom dates on your list. Ask Cline how to line up March 1 on your flower chart, even in a leap year.",
    mine: {
      title: "First flowers in a leap year",
      format: "tasks",
      items: ["Find out why March 1 moved on my chart", "Make a space for leap day"],
      prompts: [
        "My first flower opened on March 1 two years in a row. January has 31 days. February had 28 days one year and 29 the next. If January 1 is day 1, what day number was March 1 each year?",
        "I want the two March 1 flowers to line up on my chart. How should I label the days? I also have a flower that opened on February 29. Where should it go, and what goes there in the shorter year?",
      ],
      result: "March 1 was day 60 and then day 61. Label the chart by month and date so both land on March 1. Give February 29 its own spot and leave it blank in the shorter year.",
    },
    friends: {
      title: "One hard word in a beach notebook",
      format: "tasks",
      items: ["Keep the blurry word and our best guess", "Show both versions in a search"],
      prompts: [
        "I copied a faded note as “blue sh?ll” because I couldn’t read one letter. My friend thinks it’s an e. Write two short lines for our records so we keep what I saw and what we think it says.",
        "Someone searches for “shell” and finds our guess. Use both lines to write one search result that makes clear which letter we’re unsure about.",
      ],
      result: "Save “What I saw was blue sh?ll” and “Our guess is blue shell.” Show “blue sh?ll (possibly blue shell, the e is hard to read)” in the search.",
    },
    faq: ["Why can Claude Code see my flower list when Cline can’t?", "Cline may still need you to sign in. Open Configure for the ShareList server and look for Authenticate. If that fails, paste the dates into Cline and copy the chart advice back to the list yourself."],
  },
  "copilot-studio-and-grok-bot": {
    lead: "mine",
    intro: "Save a reply about planetarium tickets from Copilot Studio on your list. Use Grok Bot to help a visitor who asks what to do when a show sells out.",
    mine: {
      title: "Planetarium tickets at the door",
      format: "tasks",
      items: ["Answer a visitor who didn’t book ahead", "Offer a choice when the 2 pm show is full"],
      prompts: [
        "A visitor asks if they can walk into the planetarium without booking. People can ask at the desk on the day of the show. We can let them in only if seats are free. Write a friendly reply in two sentences.",
        "The visitor wants to see the 2 pm show, but it’s full. Update the reply to offer two choices. There’s a waiting list at the desk and the 4 pm show still has seats. Don’t promise a spot.",
      ],
      result: "“Ask at the desk today. You can get in if seats are free.” For the next question, try “The 2 pm show is full. You can join the waiting list at the desk or ask for a seat at 4 pm.”",
    },
    friends: {
      title: "Where to meet for the creek walk",
      format: "research",
      items: ["Which meeting spot should we use?", "Will we end up back where we started?"],
      prompts: [
        "My friend has a Monday flyer that says to meet at Oak Bridge at 9 am for the creek walk. On Wednesday the host moved the start to Pine Gate and kept the same time. Sum up both notes and say where and when to meet.",
        "Use the two notices to check whether the walk ends at the new meeting spot. If we can’t tell, write one short question we can ask the host before we plan our ride home.",
      ],
      result: "The start moved from Oak Bridge to Pine Gate. Meet there at 9 am. Neither note says where we’ll finish. Ask the host “Will we end up back at Pine Gate?”",
    },
    faq: ["How can a volunteer check a Copilot Studio reply in Grok Bot?", "Put the public sample reply on the list. Your volunteer can paste it into Grok Bot and add the new answer by hand. Before you connect a private list, check who can use the ShareList tool in Copilot Studio."],
  },
  "chatgpt-and-perplexity": {
    lead: "mine",
    intro: "Did a thousand people visit the museum? Save a count of return visits from ChatGPT on your list. Ask Perplexity to check your newsletter headline.",
    mine: {
      title: "How many people came to the museum?",
      format: "research",
      items: ["How many entries are left if we take out return visits?", "Can we say a thousand people visited in May?"],
      prompts: [
        "Our sample museum report says people came through the gate 1,040 times in May. That includes 90 times someone came back in with the same ticket. What does the total count, and what’s left if we take out those returns?",
        "The newsletter says “More than a thousand people visited in May.” Does the count prove that? Use the original total to write a headline that says what the gate counted.",
      ],
      result: "The gate counted 1,040 entries, including 90 returns. That leaves 950 other entries. We can’t tell how many different people came. Try “Museum records 1,040 entries in May.”",
    },
    friends: {
      title: "A clear sky for shooting stars",
      format: "research",
      items: ["Do our notes about the clouds agree?", "When did we both have a clear view?"],
      prompts: [
        "I saw a clear sky from 9 to 10 pm. My friend came to the same hill at 9:40 pm and saw a clear sky until clouds rolled in just after 10. Do our notes disagree? Give the times we both saw clear skies.",
        "Use only the time we both had a clear view to check our shooting star counts. How many minutes is that? Write a caption with the start and end times for our chart.",
      ],
      result: "The notes agree. The clouds came after the first watch ended. You both had 20 clear minutes. Label the chart “Shooting stars we saw from 9:40 to 10 pm.”",
    },
    faq: ["How can I get Perplexity to check a museum headline I drafted in ChatGPT?", "Put the headline, the month, the gate total and the note about return visits on one list. Include the source if you have one. If Perplexity can’t open it, paste those details into the chat and save the reply yourself."],
  },
  "grok-and-muse": {
    lead: "mine",
    intro: "Do three rows of paw prints mean three foxes passed by? Save the answer from Grok on your list. Paste it into Muse to write a photo caption.",
    mine: {
      title: "Paw prints by the river",
      format: "tasks",
      items: ["Check what the tracks tell us", "Write a caption for the river photo"],
      prompts: [
        "My photo shows three lines of paw prints in the mud by the river. There are no animals in the picture. Can I say three foxes crossed here? List what I saw and what I’d be guessing.",
        "Use what we know for sure to write a caption in fewer than 15 words. Describe the marks and the muddy bank. Leave out any guesses about the animals.",
      ],
      result: "We can’t tell what kind of animal left the prints or how many there were. One could have crossed more than once. Try “Three lines of paw prints cross the muddy riverbank.”",
    },
    friends: {
      title: "Butterflies in April and May",
      format: "research",
      items: ["Did we count butterflies for the same length of time?", "How did our counts change for the same two months?"],
      prompts: [
        "Last year my friend logged 85 butterfly sightings from April through June. This year I logged 52 in April and May. List both counts. Is it fair to say we saw fewer this spring? Which months should we check?",
        "My friend found that 40 of last year’s sightings were in June. Work out the totals for the two months we both counted. How much did the number of sightings change? What can’t we tell about the butterflies?",
      ],
      result: "Last year’s 85 sightings include June. This year’s 52 cover April and May. For those two months we went from 45 to 52, up by 7. That alone can’t tell us if there were more butterflies.",
    },
    faq: ["Can my friend read my Grok notes in Muse?", "We haven’t verified a direct ShareList connection for Muse. Save just the public notes about the tracks. Your friend can copy them from the list into Muse and paste the caption back on the task."],
  },
  "claude-code-and-kiro": {
    lead: "mine",
    intro: "Ask Claude Code when to show a warning if the noon weather report is late. Save the times on your list so Kiro can check when to clear it.",
    mine: {
      title: "Waiting for the noon weather report",
      format: "tasks",
      items: ["Decide when the late notice should appear", "Put the late temperature on the chart"],
      prompts: [
        "My weather page should show a warning when the noon report is five minutes late. If it still hasn’t come in, what should people see at 12:04 pm and at 12:05 pm?",
        "The noon temperature came in at 12:08 pm. What should happen to the warning? How late was the report? The chart uses the time we took the temperature, so where does this reading go?",
      ],
      result: "At 12:04 pm the page says “Waiting.” At 12:05 pm it says “Late.” Clear the warning at 12:08 pm, note the eight-minute delay and put the temperature at noon on the chart.",
    },
    friends: {
      title: "Finding photos of the moon",
      format: "tasks",
      items: ["Clean up the labels on a sky photo", "Find photos labeled moon"],
      prompts: [
        "My friend labeled a photo “moon, moonrise, thin cloud, Moon”. Make a list with each label just once. Treat Moon and moon as the same word and keep thin cloud together.",
        "The first photo has the labels we just cleaned up. A second has only “moonrise” and a third only “thin cloud”. I’m looking for the whole label “moon”. Which photos should I see, and why?",
      ],
      result: "Keep “moon”, “moonrise” and “thin cloud” on the first photo. Only that photo has the whole label “moon”. The second has a longer word and the third has no moon label.",
    },
    faq: ["Does my friend need my Claude Code project to check the late notice in Kiro?", "No. Put the times and the words you want on the list. Your friend can try them in Kiro without your files. If Kiro can’t sign in, they can paste the answer back on the list themselves."],
  },
} satisfies PairBatch;
