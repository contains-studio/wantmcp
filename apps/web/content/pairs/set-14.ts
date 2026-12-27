import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "cursor-and-muse": {
    lead: "friends",
    intro: "Which exit leads to the theater? Save directions from Cursor on a shared list. Your friend can ask Muse for a shorter version and paste it back.",
    mine: {
      title: "Can I rent a bike here?",
      format: "tasks",
      items: ["Write two notes for the bike map", "Change the note when the map stops updating"],
      prompts: [
        "Give me two short notes for a bike rental map. At one stop all the bikes are gone. At the other we don’t know how many bikes are left.",
        "At noon the last bike leaves Oak Street. At 1 pm the map stops getting updates from that stop. Which note should riders see at each time?",
      ],
      result: "At noon, show “No bikes left.” At 1 pm, switch to “Bike count unavailable.” Someone may have returned a bike by then.",
    },
    friends: {
      title: "Getting to the Rose Street theater",
      format: "tasks",
      items: ["Give directions from Rose Square station", "Put the exit letter first"],
      prompts: [
        "Write directions for our friends coming to the show. Both exits at Rose Square station lead to Rose Street. The theater is right across from Exit B.",
        "Our friends might only see the first few words on their phones. Start the directions with the right exit and tell them where to look for the theater.",
      ],
      result: "“Exit B at Rose Square station. The theater is right across Rose Street.” Even a quick glance tells everyone which way to go.",
    },
    faq: ["Does my friend need Cursor to help with the directions?", "No. After your friend accepts the invite, they can copy the public directions into Muse and paste the shorter version into ShareList. We haven’t verified a way to connect Muse directly."],
  },
  "goose-and-instinct": {
    lead: "friends",
    intro: "Pick a spot by the river with Goose and save it on your list. The footbridge is closed, so a friend can ask Instinct for a detour and paste it in.",
    mine: {
      title: "A short sign for the express bus",
      format: "tasks",
      items: ["Fit Harbor Market on the sign", "Make room for bus number 24"],
      prompts: [
        "Our bus sign fits 16 letters, numbers and spaces in all. Shorten “Express to Harbor Market” by using X for Express and dropping “to.”",
        "Put 24 and a space at the front of the sign. If that takes us over 16, use Mkt for Market. Count all the letters, numbers and spaces in the new sign.",
      ],
      result: "“X Harbor Market” fits until we add the bus number. “24 X Harbor Mkt” uses 15 of the 16 spaces on the sign.",
    },
    friends: {
      title: "Meet by the river after our ride",
      format: "research",
      items: ["Which bell is on the east side of the river?", "How can our friends get there from the west side?"],
      prompts: [
        "After our ride, we want to meet on the east side of the river. The bronze bell is on the west side and the glass bell is on the east. Where should we meet?",
        "The footbridge is closed today. Mill Bridge is the only other way across. Write one line telling friends on the west side how to reach the bell we picked.",
      ],
      result: "Meet at the glass bell on the east side. If you’re coming from the west, take Mill Bridge. The footbridge is closed today.",
    },
    faq: ["Can I use the Goose setup link for Instinct too?", "That link only works in Goose Desktop. We haven’t verified a ShareList connection for Instinct. Copy the bridge question into Instinct and paste the directions into the list yourself."],
  },
  "gemini-and-kiro": {
    lead: "mine",
    intro: "Heading home after a late show? Put the train times in order with Gemini CLI and save them on one list. Ask Kiro how long you’ll wait if you miss one.",
    mine: {
      title: "Trains home after the show",
      format: "tasks",
      items: ["List the trains in the order they leave", "Check the wait if the show runs late"],
      prompts: [
        "Put these trains in order for the trip home after Friday’s show. One leaves at 11:50 pm Friday and the other two leave at 1:05 am and 12:15 am Saturday.",
        "If I reach the platform at 11:55 pm Friday, which train can I catch? What if I get there at 12:16 am Saturday? Give the wait each time.",
      ],
      result: "The trains leave at 11:50 pm, 12:15 am and 1:05 am. At 11:55 pm, you’ll wait 20 minutes for the 12:15. At 12:16 am, it’s 49 minutes until the 1:05.",
    },
    friends: {
      title: "A weekend visiting artists’ studios",
      format: "tasks",
      items: ["List the studios open each day", "Pick a day to see both artists"],
      prompts: [
        "The flyer lists Studio 8 twice for Saturday by mistake. It lists studios 8 and 9 for Sunday. Which studios open each day? Leave out the extra Saturday visit.",
        "We only have one afternoon together. Studio 8 closes at 3 pm. Studio 9 opens at 4 pm. Which day lets us see both artists, and who should we visit first?",
      ],
      result: "Only Studio 8 is open Saturday. Both are open Sunday, so let’s visit Studio 8 before 3 pm on Sunday and head to Studio 9 at 4.",
    },
    faq: ["I saved the train times in Kiro. How do I open that list in Gemini CLI?", "Set up ShareList in Gemini CLI too. Once you’ve added the HTTP server, run /mcp auth sharelist and choose the train list when you sign in. If that doesn’t work, copy the times from ShareList."],
  },
  "grok-and-grok-bot": {
    lead: "friends",
    intro: "Put ferry times from Grok on your list for the fair. Your friend can use Grok Bot to see if you can stop for a program before the first lesson.",
    mine: {
      title: "Catching the bus on parade day",
      format: "research",
      items: ["Where do I catch the eastbound 6 at noon?", "When does the bus go back to its usual stop?"],
      prompts: [
        "The parade runs from 11 am to 2 pm. During the parade, bus 6 stops at Pine instead of Oak going east and at Elm instead of Ash going west. Where do I wait at noon to go east? When does it switch back, and to which stop?",
        "I might head east at 1:55 pm or at 2:05 pm. If the parade ends on time, which stop should I use for each bus?",
      ],
      result: "Wait at Pine at noon or 1:55 pm. The eastbound bus goes back to Oak at 2 pm, so use Oak for the 2:05 bus.",
    },
    friends: {
      title: "The first printmaking lesson at the fair",
      format: "research",
      items: ["Which ferry gets us to the fair by 10 am?", "Can we stop for a fair program on the way?"],
      prompts: [
        "Our lesson starts at 10 am. The ferries leave at 9:10 and 9:30 am. The ride takes 18 minutes and the walk to the fair takes 8. When would we get there on each ferry?",
        "Add six minutes to each arrival time to pick up a program. Which ferry still gets us to the lesson by 10 am?",
      ],
      result: "We’d get there at 9:36 or 9:56. With a stop for a program, that’s 9:42 or 10:02. Let’s take the 9:10 ferry so we don’t miss the start.",
    },
    faq: ["If I’ve set up Grok on the web, do I still need to set up Grok Bot?", "Yes. In the Grok Bot desktop app, open Connect apps, choose Add a custom connector, then Remote HTTPS. We haven’t verified sign-in or posting in either app. Check that your ferry times made it onto the list."],
  },
  "claude-and-copilot-studio": {
    lead: "mine",
    intro: "Put a note from Claude about clock tower tickets on your list. Use it in Copilot Studio to help a visitor who missed their time to climb.",
    mine: {
      title: "Tickets for the clock tower",
      format: "tasks",
      items: ["Explain what the ticket covers", "Help someone who missed the 2 pm climb"],
      prompts: [
        "Write a short reply for a visitor. A ticket gets you into the gallery all day and lets you climb the tower once at the time on your ticket. The rooftop concert costs extra.",
        "A visitor missed the 2 pm climb and wants to go up at 3 pm. Tell them what they can still see today and what to ask at the ticket desk. We don’t know if they can switch times.",
      ],
      result: "Your ticket covers one climb at the time shown. Ask the desk if you can switch to 3 pm. You can still visit the gallery all day. The rooftop concert costs extra.",
    },
    friends: {
      title: "Bike parking at the fair",
      format: "tasks",
      items: ["Tell riders what they can do at 6 pm", "Fix the sign at the bike tent"],
      prompts: [
        "At the bike tent, riders can drop off bikes until 5 pm and pick them up until 7 pm. Can I leave a bike at 6 pm? Can my friend pick one up then? Include both closing times in your answer.",
        "Our sign says “Bike parking open until 7 pm.” Use the answer to write a clearer sign that gives both times so late arrivals know what to do.",
      ],
      result: "At 6 pm you can pick up a bike, but it’s too late to leave one. The sign should say “Drop off bikes by 5 pm. Pick them up by 7 pm.”",
    },
    faq: ["Who can see my draft if I add ShareList to a Copilot Studio agent?", "Check who can use the agent and whose account it uses to open lists. If you’re unsure, leave the list out of Copilot Studio and give your friend just the sample reply."],
  },
  "grok-bot-and-perplexity": {
    lead: "mine",
    intro: "Why does one mural have two dates? Ask Grok Bot about both and save the answer on your list. Use Perplexity to write a line for a walking map.",
    mine: {
      title: "Two dates for the Blue Swifts mural",
      format: "research",
      items: ["When did the artist paint Blue Swifts?", "How can the map explain both dates in one line?"],
      prompts: [
        "The artist’s notes say “Blue Swifts, painted at Canal Yard in 1986.” The plaque says “Moved to Ferry Hall in 2004.” What happened in each year? Include both places.",
        "Use those dates and places to write one sentence for our walking map. Give the mural’s name and say where it was painted and where it moved.",
      ],
      result: "Blue Swifts was painted at Canal Yard in 1986 and moved to Ferry Hall in 2004.",
    },
    friends: {
      title: "A walk to the river during repairs",
      format: "research",
      items: ["Which path to the river is open on Sunday?", "Would we save time if we went on Tuesday?"],
      prompts: [
        "We can walk over the hill or take the tunnel under it. The park guide says both paths open daily. A new sign says the tunnel is closed this weekend for repairs. Which path can we take Sunday?",
        "The tunnel opens again Monday. It takes 7 minutes to walk through it and 13 minutes to go over the hill. If we take the tunnel Tuesday, how much time do we save over Sunday’s walk?",
      ],
      result: "We’ll have to walk over the hill on Sunday. The tunnel is open again by Tuesday, so we could get to the river in 7 minutes and save 6 minutes.",
    },
    faq: ["How can I use both mural dates if Grok Bot can’t add them to my list?", "Paste the two dates into ShareList yourself. Say which one came from the artist’s notes and which came from the plaque. If Perplexity can’t open the list, copy both lines into your question."],
  },
  "hark-and-wabi": {
    lead: "mine",
    intro: "Making a scavenger hunt? Ask Hark for a clue and paste it into your list. Open it in Wabi to see if the clue could lead people to the wrong clock.",
    mine: {
      title: "Find the animal above the clock",
      format: "tasks",
      items: ["Write a clue that keeps the animal a surprise", "Help walkers pick the right clock"],
      prompts: [
        "A stone fox sits above the clock at the bakery. Write a short clue about where to look. Mention the clock but keep the shop and the animal a surprise.",
        "The train station also has a fox above its clock. Check the first clue and add a hint about bread so people go to the right place. Don’t name the animal.",
      ],
      result: "“Look above the clock” could lead people to either fox. Try “Look above the clock where they bake fresh bread.”",
    },
    friends: {
      title: "Bringing bread and berries home by bike",
      format: "shopping",
      items: ["A bag for a long loaf", "A box to keep berries from getting crushed"],
      prompts: [
        "Our loaf is 15 inches long and we want to keep it whole. A 14-inch bread bag costs $4 and a 17-inch bag costs $6. Which one fits, and how much of our $11 is left?",
        "The pocket on my bike bag is 6 inches wide. A 5-inch berry box costs $4 and a 7-inch box costs $5. Which one fits in the pocket and leaves us within budget after buying the bread bag?",
      ],
      result: "The 17-inch bread bag costs $6, leaving us $5. The 5-inch berry box fits the pocket and costs $4. That’s $10 in all, with a dollar left.",
    },
    faq: ["Should I put a key from Hark into Wabi when I sign in?", "Leave API key (optional) blank in Wabi and tap Continue to sign in to ShareList. We haven’t verified a direct connection for Hark. Copy just the public clue from Hark into your list."],
  },
  "codex-and-wabi": {
    lead: "friends",
    intro: "Save a note from Codex about what a bike map can show offline. Your friend can open the list in Wabi and point out a bike count that’s a day old.",
    mine: {
      title: "Finding a Sunday bus to the park",
      format: "tasks",
      items: ["Find a Sunday ride to City Park", "See where else I can go on Sunday"],
      prompts: [
        "Bus 4 goes to City Park on Sundays, bus 5 goes there on weekdays and bus 6 goes to the lake every day. List the routes and tell me which bus goes to City Park on Sunday.",
        "I’m open to other places now. Use those routes to list every bus I can take on Sunday and where it goes. Which one should I skip?",
      ],
      result: "Take bus 4 to City Park on Sunday. Bus 6 goes to the lake every day, so that’s another option. Skip bus 5 since it only runs to the park on weekdays.",
    },
    friends: {
      title: "Our bike map without internet",
      format: "tasks",
      items: ["List what works on the saved map", "Fix a bike count from yesterday"],
      prompts: [
        "Our bike map saves paths and places to rent bikes. To find out how many bikes are there now, you need internet. Write a note for riders who open the map offline.",
        "Yesterday we saved a map that says “3 bikes here now.” We’re offline today. What should that line say instead, and what can we still use on the map?",
      ],
      result: "We can still see the paths and rental spots. Replace yesterday’s count with “Connect to the internet to see how many bikes are here.”",
    },
    faq: ["If my friend opens the list in Wabi, can they see the map on my computer?", "No. ShareList lets your friend read the note you saved. Paste the words from the map into the task so your friend can check them without opening the map on your computer."],
  },
  "copilot-studio-and-github-copilot": {
    lead: "mine",
    intro: "Two stops have Union in the name. Save a question from Copilot Studio on one list. Use GitHub Copilot in VS Code to pick the stop from a rider’s reply.",
    mine: {
      title: "Which Union stop does the rider mean?",
      format: "tasks",
      items: ["Ask the rider about their trip", "Find the right stop for a tram ride"],
      prompts: [
        "A rider asks when the next ride leaves Union. Ferries leave from Union Pier and trams leave from Union Park. Write one question that mentions both stops so we know which one they mean.",
        "The rider answers “I’m taking the tram.” Use the question we saved to tell them which stop to look up for departure times and why.",
      ],
      result: "Ask “Do you mean the ferry at Union Pier or the tram at Union Park?” Once they say they’re taking the tram, tell them to look up Union Park.",
    },
    friends: {
      title: "Finding the pie stand at the street fair",
      format: "tasks",
      items: ["Point a visitor to the pie stand", "Update the directions after the pies sell out"],
      prompts: [
        "The fair map lists pies at booth B2 and pottery at booth B20. Write directions for someone looking for pie. Mention what’s at both booths so they don’t mix up the numbers.",
        "The pie stand just sold out and closed for the day. A volunteer wants to tell people to try B20. Use the directions to explain what’s there and suggest a better reply.",
      ],
      result: "The pies were at B2. B20 sells pottery, so it won’t help to send people there. Try “Sorry, the pie stand at B2 sold out for today.”",
    },
    faq: ["Does the VS Code install link set up both Copilots?", "The link is for GitHub Copilot in VS Code. In Copilot Studio, open the agent’s Tools and choose Add a tool. If either app can’t sign in, paste the sample question and reply into your list by hand."],
  },
  "codex-and-muse": {
    lead: "friends",
    intro: "Trams are skipping a stop today. Save a notice from Codex on your list. A friend can ask Muse to make it easier to read aloud and paste the new version in.",
    mine: {
      title: "A walk along the canal and back",
      format: "tasks",
      items: ["Write two lines for the audio tour", "Put the stops in order for the walk back"],
      prompts: [
        "Our canal walk starts at a bridge with a red rail and ends at a mill with a blue door. Write one short line to read aloud at each stop. Name what to look for.",
        "Now we’re walking back from the mill. Put the same lines in the order we’ll need them on the way back. Keep each color with the right stop.",
      ],
      result: "On the way out, say “Look for the red rail on the bridge” and then “Find the mill’s blue door.” On the way back, start with the blue door and end at the red rail.",
    },
    friends: {
      title: "A new tram stop for today",
      format: "tasks",
      items: ["Tell riders about the change", "Write a version for the loudspeaker"],
      prompts: [
        "Trams are skipping Lime Street today. Riders can board at Birch Street instead. Write a short notice for the tram map with both street names.",
        "A friend will read this notice over the loudspeaker. In two short sentences, say where trams won’t stop today and where to catch one instead.",
      ],
      result: "The map can say “Trams skip Lime Street today. Use Birch Street.” For riders listening, try “Trams won’t stop at Lime Street today. Catch your tram at Birch Street instead.”",
    },
    faq: ["How do I use lines from Muse in Codex for the walk back?", "Copy the public tour lines from Muse and paste them into the first task in ShareList. We haven’t verified a direct connection for Muse. In Codex, open that same list and ask for the return trip."],
  },
  "grok-and-instinct": {
    lead: "mine",
    intro: "Ask Grok when to meet for the lantern parade. Save the time on your list, then give Instinct the public details and paste a short reminder back in.",
    mine: {
      title: "Meeting up for the lantern parade",
      format: "tasks",
      items: ["Work out when to meet at the red arch", "Write a reminder for the group"],
      prompts: [
        "The lantern parade starts at 7 pm. It takes 10 minutes to walk from the red arch and we want 15 minutes to find a spot. What’s the latest we can meet at the arch?",
        "Turn that time into a short text I can send. Mention the lantern parade, the red arch and when to meet. Keep it to one line.",
      ],
      result: "We need 25 minutes, so let’s meet at 6:35 pm. I’d send “Lantern parade tonight! Meet at the red arch at 6:35 pm.”",
    },
    friends: {
      title: "A photo game on our block",
      format: "tasks",
      items: ["Find two things with the same shape", "Write a clue for the other team"],
      prompts: [
        "On our block there’s a round air vent, a square tile and a round doorbell. Pick two things with the same shape for a photo game. Say what they have in common.",
        "Write a clue that asks the other team to take a photo of each thing we picked. Hint at the shape and what each thing does. Keep the names a secret.",
      ],
      result: "The vent and the doorbell are both round. Try “Take a picture of two circles on this block. One lets air in and the other rings.”",
    },
    faq: ["Should I copy everyone’s parade plans from Grok into Instinct?", "Keep names and private plans on your list. Give Instinct just the public meeting spot and time, then paste the reminder into ShareList yourself. We haven’t verified a direct link to Instinct."],
  },
  "copilot-studio-and-perplexity": {
    lead: "friends",
    intro: "Add gallery hours from Copilot Studio to a shared list. A friend can use Perplexity to check if the print room opens in time for a visit before dinner.",
    mine: {
      title: "A weekend tram ride to the airport",
      format: "research",
      items: ["Can I take the airport tram with a weekend pass?", "How far can I ride on line 8 with my pass?"],
      prompts: [
        "An ad for the weekend pass says “Every tram all weekend.” The ticket says it only covers rides inside the city and leaves out the airport. Does the pass cover my whole trip to the airport?",
        "I’m taking line 8 from town to the airport. Glassworks is the last stop inside the city. Use the ticket rules to tell me the last stop my pass covers.",
      ],
      result: "The pass only covers the part of the ride inside the city. You can ride line 8 as far as Glassworks on the pass. It won’t cover the rest of the trip to the airport.",
    },
    friends: {
      title: "Can we see the prints before dinner?",
      format: "research",
      items: ["Do the gallery and the print room open together?", "What can we see if we leave at 5:45 pm?"],
      prompts: [
        "A poster says gallery night starts at 5 pm. The door to the print room says “Entry and demos start at 6 pm.” What time can we get into each place?",
        "My friend says we can see the prints at 5 pm. We need to leave for dinner at 5:45 pm. Based on those opening times, what can we do before we leave?",
      ],
      result: "We can go to the gallery at 5 pm, but the print room opens at 6. We’ll miss the prints by 15 minutes if we leave at 5:45.",
    },
    faq: ["How do we check the opening times if we use different accounts?", "Put the words from the poster and the door on the same list. Your friend can accept the invite with their own account. If Perplexity can’t open the list, your friend can paste both notes into the question."],
  },
  "claude-code-and-grok": {
    lead: "mine",
    intro: "Which platform is right? Ask Claude Code to check two train notices. Save the answer on your list so you can ask Grok to write a note for riders.",
    mine: {
      title: "A new platform for the train to Flint",
      format: "tasks",
      items: ["Check when the station sent each notice", "Tell riders where to catch the train"],
      prompts: [
        "At 8:18 the station said the 8:40 to Flint would leave from platform 2. At 8:21 it said platform 5. My phone got the older notice last. Which notice should I follow? Note the train time and both platforms.",
        "Write a one-line note for people waiting at the old platform. Include the train time, the town and both platform numbers so riders know where to go.",
      ],
      result: "The station switched from platform 2 to 5 at 8:21. Tell riders “The 8:40 to Flint now leaves from platform 5 instead of platform 2.”",
    },
    friends: {
      title: "Three courtyards on our garden tour",
      format: "tasks",
      items: ["Check which courtyard we missed", "See if we’ve finished the tour"],
      prompts: [
        "Our tour has three courtyards called Fern, Tile and Sun. We’ve been to Fern, then Tile, then Fern again. How many different courtyards have we seen? Which one is left?",
        "We just walked through Sun. Check it against the places we still had to see. Can we head home now, or did we miss a courtyard?",
      ],
      result: "Going back to Fern still leaves us at two courtyards. Sun was the last one on our list. Now we’ve seen all three and can head home.",
    },
    faq: ["Can my friend use Grok to check a note I wrote in Claude Code?", "Yes. Save the note on the shared task first. If Grok doesn’t offer sign-in, your friend can copy the public train notice into Grok and paste the edits back into ShareList."],
  },
  "grok-and-perplexity": {
    lead: "mine",
    intro: "Is a bike day pass worth it? Save the cost of one ride from Grok on your list. Ask Perplexity if a second ride makes the pass a better deal.",
    mine: {
      title: "A bike ride before and after lunch",
      format: "research",
      items: ["Which shop costs less for a 25-minute ride?", "Is the day pass worth it if I ride again?"],
      prompts: [
        "Birch charges $2 to unlock a bike and 10 cents a minute. Clay charges $7 for a day pass with as many rides as I want, each up to 30 minutes. What would a 25-minute ride cost at each shop? Include the rates.",
        "I’ll return the bike and rent another for 20 minutes after lunch. Birch charges the unlock fee again. Use the rates from the first ride to work out both daily totals and how much I’d save with the cheaper one.",
      ],
      result: "For one ride, Birch costs $4.50 and Clay costs $7. The second ride adds $4 at Birch, bringing it to $8.50. Clay stays at $7, so the day pass saves $1.50.",
    },
    friends: {
      title: "A garden tour in Spanish",
      format: "research",
      items: ["Where can we listen to the guide in Spanish?", "Can we still visit all three stops in Spanish?"],
      prompts: [
        "The garden says it has a Spanish guide. The recordings for Pond and Arbor come in English and Spanish. Meadow has English only. At which stops can we listen in Spanish?",
        "We found a printed copy of the Meadow guide in Spanish. Plan a visit to all three stops in Spanish. Tell us when to listen and when to read.",
      ],
      result: "We can listen in Spanish at Pond and Arbor. At Meadow, we can read the guide in Spanish while we look around. That covers all three stops.",
    },
    faq: ["What prices should my friend save from Perplexity so I can check them in Grok?", "Ask for the fee to unlock each bike, the cost per minute and the time limit on each ride with a day pass. Save the pass price too. If Grok can’t open the list, copy those numbers into your question."],
  },
  "cline-and-zed": {
    lead: "friends",
    intro: "Can you grab tacos between bands? Save the show times from Cline on your list. A friend can use Zed Agent to see if you’ll make it back in time.",
    mine: {
      title: "Somewhere to lock my bike by the tram",
      format: "tasks",
      items: ["Look for a bike rack out of the rain", "Find the rack closest to the tram"],
      prompts: [
        "The bike rack at Arch has a roof but is a long walk from the tram. The one at Pier is by the tram and has no roof. Is there a covered rack near the tram? List both options.",
        "I’d rather stay close to the tram, even if my bike gets wet. Which rack should I pick? On the map, I checked “Covered” and “Near tram.” Which box should I uncheck?",
      ],
      result: "There’s no covered rack near the tram. Uncheck “Covered” and leave “Near tram” on to find the rack at Pier. The one at Arch has a roof if you don’t mind the walk.",
    },
    friends: {
      title: "Two bands on the Oak stage",
      format: "tasks",
      items: ["Find the break between bands", "See if there’s time for tacos"],
      prompts: [
        "Duo plays on the Oak stage from 2 to 2:35 pm. The Brass Cats start at 3 pm on the same stage. When is the break and how much time do we have between bands?",
        "The taco stand is a 5-minute walk each way and it takes 10 minutes to get the food. If we leave when Duo finishes, when can we get back to Oak? How long before the next band starts?",
      ],
      result: "We have 25 minutes between bands. Leave at 2:35 pm and we’ll be back with tacos by 2:55. That gives us 5 minutes to find a spot before the 3 pm show.",
    },
    faq: ["Can my friend open the band schedule in Zed Agent if I use Cline?", "Your friend can accept your ShareList invite and try signing in from Zed Agent with their own account. If Zed can’t open the list, they can copy the break times and add the taco plan by hand."],
  },
  "devin-and-hark": {
    lead: "mine",
    intro: "How far do you climb on a hilly bike ride? Save the math from Devin Desktop on your list. Ask Hark for a plain explanation and paste it beside the numbers.",
    mine: {
      title: "Two hills on our bike ride",
      format: "tasks",
      items: ["Add up both uphill stretches", "Explain the climb to other riders"],
      prompts: [
        "Our ride starts 20 feet above sea level. We climb to 65 feet, drop to 40 and climb to 50. How many feet do we climb in all? How much higher is the finish than the start?",
        "The trail sign only says “Finish 30 feet above the start.” Use the two uphill stretches to explain why we’ll climb more than that. Give me a short note for the ride.",
      ],
      result: "We climb 45 feet on the first hill and 10 on the next. That’s 55 feet of climbing. We go downhill in between, so we finish just 30 feet above where we started.",
    },
    friends: {
      title: "Audio guides for two sculptures",
      format: "tasks",
      items: ["Name each Play button", "Show how to pause the Heron guide"],
      prompts: [
        "Both buttons on our sculpture map say Play. One plays a guide to the Heron sculpture and the other plays the Shell guide. Give each button a short name so visitors know which one to choose.",
        "A visitor starts the Heron guide. They can now tap the same button to pause it. Use the names we picked to show what both buttons should say while Heron plays.",
      ],
      result: "Start with “Play Heron guide” and “Play Shell guide.” While the Heron guide plays, change its button to “Pause Heron guide.” Leave the Shell button alone.",
    },
    faq: ["Does my friend need the whole sculpture map to check the buttons in Hark?", "The public button names and what they do are enough. Your friend can copy those into Hark and paste the edits into your list. We haven’t verified a direct ShareList connection for Hark."],
  },
  "chatgpt-and-cline": {
    lead: "mine",
    intro: "Use ChatGPT to pick shapes for a fair map. Save what they mean on your list. Ask Cline where to print the guide so it’s easy to see when the map folds.",
    mine: {
      title: "A pocket map for the street fair",
      format: "tasks",
      items: ["Pick shapes for food, music and restrooms", "Make the map easy to read when folded"],
      prompts: [
        "We’re printing a street fair map in black and white. Use a circle, a square and a triangle for food, music and restrooms. Make a map key that tells people what each shape means.",
        "The map folds in half. Both sides have all three shapes and people may only see one half at a time. Where should we print the key? Give the full key so we can use it on the map.",
      ],
      result: "Put the same key on both halves so people can read the map without unfolding it. A circle means food, a square means music and a triangle means restrooms.",
    },
    friends: {
      title: "A mural quiz for the art walk",
      format: "tasks",
      items: ["Decide which mural names count", "Give a hint to someone who’s close"],
      prompts: [
        "Our mural shows one kite. It’s called “The Silver Kite.” We’ll also accept “Silver Kite” and we don’t care about capital letters. Should “silver kite” earn a stamp? Explain why.",
        "Another visitor wrote “Silver Kites.” Use the first answer to decide if that counts. If it doesn’t, offer a hint that lets them try again without giving away the name.",
      ],
      result: "“silver kite” earns a stamp. It’s fine to leave off “The” and use small letters. “Silver Kites” adds an extra kite, so I’d ask “How many kites do you see?”",
    },
    faq: ["I saved the map key in ChatGPT. Why can’t I find it in Cline?", "Check that the key is on your ShareList task. A reply in ChatGPT alone won’t show up in Cline. In Cline, open Remote Servers and look for Authenticate under Configure. If that fails, paste the key in yourself."],
  },
  "cline-and-mistral": {
    lead: "mine",
    intro: "Put a French bus announcement from Cline on your list. Ask Mistral Vibe to check if the whole stop name fits on the sign.",
    mine: {
      title: "A French sign for the next bus stop",
      format: "tasks",
      items: ["Say the next stop in French", "Check that Bridge Park fits on the sign"],
      prompts: [
        "How would I say “Next stop, Bridge Park” in French? Keep the name Bridge Park in English so riders can match it to the sign at the stop.",
        "Our bus sign has room for 28 letters and spaces in all. Write the French line without punctuation. Count each letter and space, including the full name Bridge Park. Will it fit?",
      ],
      result: "Use “Prochain arrêt Bridge Park” on the sign. It takes 26 letters and spaces, so we have room for the full stop name.",
    },
    friends: {
      title: "Two streets with Pins in the name",
      format: "tasks",
      items: ["Find the street even without the accent", "Tell the two street names apart"],
      prompts: [
        "The map lists Allée des Pins and Rue des Pins. I typed “allee des pins” without the accent. Show my friend both street names as they appear on the map and point out which one I meant.",
        "My friend only remembers the word “Pins.” Which of those streets could it be? What word should we look for at the start of the sign to reach the one I meant?",
      ],
      result: "You meant Allée des Pins. Both Allée des Pins and Rue des Pins have “Pins” in the name. Look for “Allée” at the start of the sign to pick the right street.",
    },
    faq: ["Can I set up Mistral Vibe for a friend with the Add Server button in Cline?", "That button only sets up Cline. A Vibe Work admin can add ShareList in Connectors on the web. If that option is missing, your friend can paste the street names into Mistral Vibe and add the answer to the list by hand."],
  },
} satisfies PairBatch;
