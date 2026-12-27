import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "codex-and-zed": {
    lead: "friends",
    intro: "Save two groups’ garden cart bookings in ShareList. Ask Codex if the times overlap and Zed Agent when to fit in a quick rinse.",
    mine: {
      title: "Seeds for the school garden",
      format: "tasks",
      items: ["Count the seeds for each class", "Check what’s left in the drawer"],
      prompts: [
        "Our garden club has two classes of 12 kids. Each child gets 3 pea seeds and 2 bean seeds. How many of each kind do we need per class?",
        "Use the count for one class to plan for both. We have 80 pea seeds and 40 bean seeds in the drawer. Tell me what to buy and what we’ll have left.",
      ],
      result: "Each class needs 36 peas and 24 beans. For both classes we need 72 peas and 48 beans. Buy 8 more bean seeds and we’ll have 8 pea seeds to spare.",
    },
    friends: {
      title: "Sharing the compost cart",
      format: "research",
      items: ["Can the second group start at noon?", "When can they start if we rinse the cart first?"],
      prompts: [
        "One group needs the cart from 11 am to noon and the next from noon to 1 pm. Can both use it for a full hour if the first group hands it right over?",
        "Now leave ten minutes to rinse the cart after the first group returns it. Find the earliest hour the second group can book.",
      ],
      result: "Both groups can use the cart for an hour if they meet at noon. With time to rinse it, the second group gets the cart from 12:10 to 1:10 pm.",
    },
    faq: ["Codex can see our cart bookings. How can my friend check them in Zed Agent?", "Have your friend open the list in their browser first. When adding ShareList in Zed, leave Authorization blank and look for a sign-in prompt. If that doesn’t work, they can copy the two times into Zed Agent."],
  },
  "github-copilot-and-hark": {
    lead: "friends",
    intro: "Plan a walk in ShareList with a friend. Draft directions in GitHub Copilot in VS Code, then have your friend use Hark to write a sign for the last turn.",
    mine: {
      title: "Returning empty flowerpots",
      format: "tasks",
      items: ["Label the shelf and crate", "Add a note for broken pots"],
      prompts: [
        "People bring old pots back to the garden shop. Clay pots go on the shelf and plastic pots go in the crate. Write a short sign for each spot.",
        "The shop takes only pots it can use again. Write one line for both signs asking people to take cracked pots home.",
      ],
      result: "Put “Clay pots here” on the shelf and “Plastic pots here” on the crate. Add “Please take cracked pots home” to both signs.",
    },
    friends: {
      title: "A new way to the apple trees",
      format: "tasks",
      items: ["Write directions from the gate", "Make a sign for the shed"],
      prompts: [
        "The arch into the orchard is closed. Tell walkers how to get to the apple trees from the gate. They need to pass the pond and turn left at the shed.",
        "Some people join the walk at the pond. Write a sign for the last turn in those directions. Include the destination in seven words or fewer.",
      ],
      result: "From the gate, walk past the pond and turn left at the shed. A sign there can say “Turn left for the apple trees.”",
    },
    faq: ["Does my friend need VS Code to help with the orchard signs?", "No. They can copy the public directions from the list into Hark and paste the finished sign back into ShareList. We haven’t confirmed that Hark can open a private list."],
  },
  "goose-and-kiro": {
    lead: "mine",
    intro: "Plan a garden class with Goose and Kiro. Keep the waitlist in ShareList so you can check who gets the next seat if someone cancels.",
    mine: {
      title: "Garden class waitlist",
      format: "research",
      items: ["Which group can take the two open seats?", "Who gets the next three seats?"],
      prompts: [
        "A group of three signed up first, then a pair, then one person. We have two seats. Offer them to the first group that fits without splitting anyone up.",
        "That group accepts. A cancellation frees up three more seats. Keep everyone else in the order they signed up. Who gets in and who still has to wait?",
      ],
      result: "The pair gets the first two seats. The group of three is still first in line and gets the next three. The person who signed up alone is still waiting.",
    },
    friends: {
      title: "Pea seeds at the library",
      format: "tasks",
      items: ["Check a receipt that came in twice", "Count a second bag of seeds"],
      prompts: [
        "We had eight seed packets on the shelf. A gardener returned four in a bag. We got two copies of receipt 7 for that bag. How many packets are on the shelf?",
        "A second gardener brings back four more packets with receipt 8. Find the new total and explain how the receipt number tells us this is a new return.",
      ],
      result: "Receipt 7 brings us to 12 packets, even with two copies. Receipt 8 is for a different bag, so we add four more. We now have 16 packets.",
    },
    faq: ["I used Add to Goose. Should my friend click that button too?", "If your friend uses Kiro, they should choose Add to Kiro on their computer. We haven’t tested either app with ShareList yet. You can both open the list in a browser to check the receipt numbers."],
  },
  "claude-and-devin": {
    lead: "mine",
    intro: "Ask Claude how much shelf space your flower boxes need. Save the measurements in ShareList and use Devin Desktop to see if a narrower shelf will work.",
    mine: {
      title: "Flower boxes on the balcony",
      format: "tasks",
      items: ["Measure a row of three boxes", "Check the smaller shelf"],
      prompts: [
        "How wide a shelf do I need for three flower boxes, each 12 inches wide? Leave an inch between boxes. They can sit right at the ends of the shelf.",
        "One shelf is 38 inches wide and the other is 37. Use the spacing above to tell me how many of the three boxes fit on each.",
      ],
      result: "The boxes take up 36 inches and the two gaps add 2 more. All three fit on the 38-inch shelf. Only two fit on the 37-inch shelf.",
    },
    friends: {
      title: "A garden tour by phone",
      format: "research",
      items: ["Where should visitors see a Play button?", "What if the recording won’t play?"],
      prompts: [
        "The pond tour has a story to read or hear. The rose garden has text only. Where should we show Play and Read buttons on the phone tour?",
        "A visitor taps Play at the pond, but the recording won’t load. Write a short message that tells them how to finish the stop using the other button.",
      ],
      result: "Show Play and Read at the pond and just Read at the rose garden. If the recording fails, say “We can’t play this right now. Tap Read for the same story.”",
    },
    faq: ["I saved our tour in ShareList with Claude. Where does my friend look in Devin Desktop?", "Your friend can open the list in a browser first. To try connecting Devin Desktop, open the Agents window in Devin Local and look under Customize, MCPs, then This computer. We haven’t tested this connection yet."],
  },
  "muse-and-zed": {
    lead: "friends",
    intro: "Copy a garden sign from Muse into ShareList. A friend can use Zed Agent to check what the sign should say when it’s too late to come in.",
    mine: {
      title: "One plant with two names",
      format: "tasks",
      items: ["Put both names on the seed label", "Check a search for rocket"],
      prompts: [
        "Our seed catalog calls the same salad leaf Rocket and Arugula. Write one label so shoppers who know either name can find it.",
        "The catalog also has a flower called Skyrocket. Which plants should a search for “rocket” find if we accept either full name on the label and ignore capitals?",
      ],
      result: "Use “Rocket (Arugula)” on the label. Searching for rocket finds the salad leaf. Skyrocket is a different name, so the flower stays out.",
    },
    friends: {
      title: "Closing time at the garden gate",
      format: "tasks",
      items: ["Explain when the last visitors can enter", "Change the sign as the garden closes"],
      prompts: [
        "Write a short sign for the garden gate. We stop letting people in at 5:30 pm. People already inside can stay until 6 pm.",
        "Use those hours to write what the sign should say at 5:29 pm, at 5:30 pm and at 6 pm. Make it clear when people can still leave but can’t come in.",
      ],
      result: "At 5:29, show “Enter before 5:30. Please leave by 6.” At 5:30, switch to “Exit only until 6.” At 6, show “Closed.”",
    },
    faq: ["Can I share just the sign I made in Muse?", "Yes. Copy the finished sign into the task yourself. We haven’t confirmed that Muse can open ShareList. If Zed Agent can’t read the list, your friend can paste the sign into their own chat."],
  },
  "chatgpt-and-instinct": {
    lead: "mine",
    intro: "Ask ChatGPT for a plant swap sign. Save it in ShareList, ask Instinct if a plant is still on hold after noon and copy the answer back to the list.",
    mine: {
      title: "Plants with blue clips",
      format: "tasks",
      items: ["Explain the blue clips", "Answer a visitor at 12:15"],
      prompts: [
        "Write a sign for a plant swap. Anyone can take a plant from 10 am unless it has a blue clip. We’re saving those plants for club members until noon.",
        "At 12:15 pm a visitor who isn’t a member wants a plant that still has a blue clip. Use the sign to answer them in one sentence.",
      ],
      result: "Use “Free plants from 10 am. Plants with blue clips are for members only until noon.” At 12:15, anyone can take a plant with a blue clip.",
    },
    friends: {
      title: "Making cards with leaf prints",
      format: "shopping",
      items: ["Blank cards for 14 guests", "Ink pads in two colors"],
      prompts: [
        "Each of our 14 guests will make two cards. A pack of 10 costs $4 and a pack of 16 costs $7. Find the cheapest way to buy enough cards.",
        "We have $20 for cards and ink together. After buying the cards, can we afford two $5 ink pads or an $8 set with both colors?",
      ],
      result: "Three packs of 10 cost $12 and leave two spare cards. We have $8 left, just enough for the set with both colors.",
    },
    faq: ["Will my friend see the price Instinct gave me for the ink pads?", "Copy the price from Instinct into the shopping list yourself. We haven’t confirmed that Instinct can post it for you. Your friend can then use ChatGPT to check the total."],
  },
  "instinct-and-muse": {
    lead: "mine",
    intro: "Ask Instinct for a tag for plants with missing labels. Copy it into ShareList, then use Muse to pick the right table for them at the swap.",
    mine: {
      title: "The tray with no labels",
      format: "tasks",
      items: ["Ask for help naming the plants", "Choose a table for the tray"],
      prompts: [
        "Someone brought a tray of seedlings and lost the labels. Write a tag asking visitors to help us name the plants. Use six words or fewer.",
        "Pick a table for the tray with that tag. Plants on the swap table need a name. The show table is for plants people have questions about.",
      ],
      result: "The tag could say “Do you recognize these seedlings?” Put the tray on the show table until someone can name the plants.",
    },
    friends: {
      title: "Picking up pots in the courtyard",
      format: "research",
      items: ["When can we take the first load?", "Can we make a second trip at 9:45?"],
      prompts: [
        "We have to load our cart inside the courtyard, which opens at 9:20 am. Loading takes two minutes. Can we leave at 9:15, 9:30 or 9:45? Pick the earliest time.",
        "Our first trip takes 12 minutes there and back. If we leave at the time you picked, can we load the cart again in time for the 9:45 trip?",
      ],
      result: "Take the first load at 9:30. The cart gets back at 9:42 and we can load it again by 9:44. That leaves a minute to spare.",
    },
    faq: ["Who puts the pickup times on the list if we use Instinct and Muse?", "You can paste the first pickup time from Instinct into ShareList. Your friend can give Muse that time and the trip length, then add the second answer. We haven’t confirmed that either app can open a private list."],
  },
  "goose-and-hermes": {
    lead: "mine",
    intro: "Did we count Saturday’s apples twice? Put the basket count from Goose in ShareList and ask Hermes Agent to check the total for the week.",
    mine: {
      title: "Apples for the week",
      format: "research",
      items: ["How many baskets came in before Saturday?", "What total goes in the club newsletter?"],
      prompts: [
        "We picked 46 baskets of apples from Monday through Saturday. That includes 11 on Saturday. How many did we pick from Monday through Friday?",
        "We picked six more baskets on Sunday. Use the weekday count and both weekend days to work out the full week’s total. Show how you counted Saturday once.",
      ],
      result: "We picked 35 baskets on weekdays, 11 on Saturday and 6 on Sunday. That’s 52 baskets for the newsletter. Saturday was already part of the first 46.",
    },
    friends: {
      title: "A rake on hold",
      format: "tasks",
      items: ["Find the first pickup deadline", "Check who can take the rake at 3:07"],
      prompts: [
        "The tool shed sets a rake aside for 45 minutes starting at 2:20 pm. When does that hold end? Can the first person still pick it up at 3:04?",
        "Nobody comes for the rake before that deadline. The next person gets 45 minutes starting then. Who can take the rake at 3:07, and how long do they have?",
      ],
      result: "The first person can pick it up at 3:04. Their hold ends at 3:05. At 3:07 it’s the next person’s turn, with 43 minutes left until 3:50.",
    },
    faq: ["Should I send my Hermes Agent sign-in link to the friend who uses Goose?", "Keep your sign-in link private. Your friend can try connecting through Extensions in Goose Desktop. If they can’t sign in, they can still add the pickup deadline in their browser."],
  },
  "cline-and-muse": {
    lead: "mine",
    intro: "Only two places fit on your phone’s garden map. Save the first two from Cline on a list. Ask Muse to name the button that shows the rest.",
    mine: {
      title: "A garden map for phones",
      format: "tasks",
      items: ["Pick the two places visitors see first", "Name the button that shows the rest"],
      prompts: [
        "The map has room for two names. Pick from Fountain, East Exit, Restrooms and Rose Walk. Give visitors a way out and a place to use the bathroom.",
        "Write a button that tells visitors how many more places they can see. Which names should appear when they tap it?",
      ],
      result: "Show East Exit and Restrooms first. Tapping “Show 2 more places” brings up Fountain and Rose Walk.",
    },
    friends: {
      title: "A planter class for two",
      format: "research",
      items: ["How do we say one booking covers two people?", "What should the button say when we’re full?"],
      prompts: [
        "Two people share a table and make one planter together. Replace the signup button “Join” with a short label that tells a couple how many tables to book.",
        "All the tables are taken. Write a new button for couples who want to wait for a table together. Make it clear that they don’t have a spot yet.",
      ],
      result: "Use “Book one table for two” while there’s room. Once the class fills up, switch to “Join the waitlist for a table for two.”",
    },
    faq: ["I have the map names in Muse. Why can’t Cline see them?", "Copy the place names from Muse to the list first. We haven’t verified a ShareList connection for Muse. If Cline still can’t open the list, look for Authenticate under Configure in Cline."],
  },
  "instinct-and-perplexity": {
    lead: "mine",
    intro: "Ask Instinct what each seed costs in two different packs. Paste the prices into your list, then use Perplexity to pick the best deal for 70 seeds.",
    mine: {
      title: "Pea seeds for the club",
      format: "research",
      items: ["Which pack costs less per seed?", "Which pack should we buy for 70 seeds?"],
      prompts: [
        "One store sells 30 pea seeds for $3. Another sells 50 for $4.50. How many cents does each seed cost at each store?",
        "Which store costs less if we need at least 70 seeds and buy whole packs from one store? If the prices tie, pick the one with fewer seeds left over.",
      ],
      result: "The big pack costs 9 cents per seed and the small one costs 10 cents. Either order costs $9. Buy three small packs to have 20 seeds left over instead of 30.",
    },
    friends: {
      title: "The gate to the meadow",
      format: "research",
      items: ["Which gate do we use this weekend?", "Which way should we point people from the tram?"],
      prompts: [
        "The printed map says “North Gate open daily.” A newer sign says “This weekend only, use Mill Gate.” Which gate should we tell visitors to use on Saturday?",
        "Write a short sign for people getting off the tram this weekend. North Gate is straight ahead. To reach Mill Gate, walk past the mural and turn left.",
      ],
      result: "Use Mill Gate on Saturday. The sign at the tram stop could read “This weekend, walk past the mural and turn left for Mill Gate.”",
    },
    faq: ["What should I save from Perplexity so my friend can check the seed prices?", "Put each store’s name, price, pack size and a link to the offer on the list. Your friend can copy the prices and sizes into Instinct and paste back the total. We haven’t confirmed that Instinct can update the list."],
  },
  "claude-code-and-muse": {
    lead: "mine",
    intro: "Use Claude Code to draft a label for a seed packet and save it in ShareList. Ask Muse if the label makes sense, then paste the edit back into the list.",
    mine: {
      title: "Labels for the seed swap",
      format: "tasks",
      items: ["Write a label for the bean seeds", "Make it clear what the number means"],
      prompts: [
        "We’re packing 24 Blue Ribbon bean seeds. Write a label with the variety and plant on the first line and just the number on the second.",
        "A visitor thinks the number on the label is a price. Rewrite the label so it’s clear how many seeds are in the packet and that they’re free.",
      ],
      result: "The first label says “Blue Ribbon beans” with “24” below. To clear up the price question, use “Free Blue Ribbon beans. 24 seeds per packet.”",
    },
    friends: {
      title: "The greenhouse tour moved",
      format: "tasks",
      items: ["Put the new day in the email subject", "Fit the news on a phone"],
      prompts: [
        "The greenhouse tour moved to Friday. Rewrite the email subject “Garden club news for May” to lead with the change and keep the month at the end.",
        "A phone shows just the first 30 characters, including spaces. Shorten the subject so readers can see the tour, the new day and the month. You can use Fri.",
      ],
      result: "With “The greenhouse tour moved to Friday in May” only the F of Friday fits on the phone. “Greenhouse tour now Fri. (May)” fits in 30 characters.",
    },
    faq: ["If I already use Claude, do I have to add ShareList again in Claude Code?", "Try /mcp in Claude Code first. You might already see ShareList if you use the same Claude account. Have your friend paste the public email subject from Muse into the list so you can check its length."],
  },
  "hark-and-zed": {
    lead: "mine",
    intro: "Copy two rain chart labels from Hark into ShareList. Use Zed Agent to check how a day you missed affects the average for your garden.",
    mine: {
      title: "Rain in the club garden",
      format: "tasks",
      items: ["Tell a dry day from a missed day", "Find the average for the days we checked"],
      prompts: [
        "Give me two short labels for our rain chart. One means we checked and found no rain. The other means nobody looked at the gauge that day.",
        "We measured 0 mm on Monday and 6 mm on Wednesday. Nobody checked on Tuesday. Which days count toward the average, and what should the chart show?",
      ],
      result: "Mark Monday “0 mm” and Tuesday “No reading.” Count Monday and Wednesday only. The average for those two days is 3 mm.",
    },
    friends: {
      title: "Room on the plant swap table",
      format: "research",
      items: ["Which trays should we put out first?", "How much room will we have after the swap?"],
      prompts: [
        "Our table is 100 cm wide. The fern tray is 55 cm wide, mint 40 cm and moss 35 cm. Can we fit all three side by side? If not, pick the pair that fills the most space.",
        "When the smaller of those two trays empties, replace it with the tray we left out. Which plants are on the table now, and how much space is left?",
      ],
      result: "All three need 130 cm. Start with ferns and mint, which take up 95 cm. After we swap mint for moss, the ferns and moss leave 10 cm free.",
    },
    faq: ["How do I show a friend using Zed Agent that our rain chart is off?", "Paste the example from Hark into ShareList and add the average your chart shows. Your friend can check whether the chart counted Tuesday as a dry day. We haven’t verified a direct connection for Hark."],
  },
  "opencode-and-zed": {
    lead: "mine",
    intro: "Save a garden plan from OpenCode in ShareList. Ask Zed Agent where the herbs should be if you move two plants on the map and tap Undo once.",
    mine: {
      title: "Moving herbs on a garden map",
      format: "tasks",
      items: ["Move the mint and sage", "Check what Undo should put back"],
      prompts: [
        "My garden map has mint by the gate, sage by the fence and an empty pot by the door. Move the mint to the door, then move the sage to the gate. What’s empty now?",
        "I tap Undo once to take back only the last move. Where should the herbs be? Tell me how I’d know if the map put everything back where it started.",
      ],
      result: "After both moves, the spot by the fence is empty. Undo puts the sage back by the fence and leaves the mint by the door. If the mint goes back to the gate, both moves were undone.",
    },
    friends: {
      title: "Two rose gardens on one map",
      format: "tasks",
      items: ["Tell the two rose gardens apart", "Update one entrance after a move"],
      prompts: [
        "Two parks each have a spot called Rose Garden. One is in Lake Park and the other is in Oak Park. Write a short map label for each using the park name.",
        "The Lake Park entrance moved from the pond to the bridge. Oak Park visitors still enter at the fountain. Add the right directions to both labels.",
      ],
      result: "Keep the park names in both labels. Show “Lake Park Rose Garden, enter at the bridge” and “Oak Park Rose Garden, enter at the fountain.”",
    },
    faq: ["OpenCode has our garden plan. How can I tell if Zed Agent has the same one?", "Open the task in ShareList and check where the mint starts. Ask Zed Agent to find that detail on the same task. If it can’t open the list, paste the starting plan into Zed Agent yourself."],
  },
  "mistral-and-zed": {
    lead: "mine",
    intro: "Save the dates for a garden light show in ShareList with help from Mistral Vibe. Use Zed Agent to check how it should appear on a calendar.",
    mine: {
      title: "Four nights of garden lights",
      format: "research",
      items: ["Which dates should we mark on the calendar?", "How many shows should a search turn up?"],
      prompts: [
        "The garden’s Winter Lights show runs every night from December 30 through January 2. Which dates should we mark in each month?",
        "A visitor searches for Winter Lights across both months. We list each show once with all its dates together. How many results should they see, and what dates belong there?",
      ],
      result: "Mark December 30 and 31, then January 1 and 2. A search should show one result for Winter Lights with all four nights listed together.",
    },
    friends: {
      title: "Weekend shifts at the gate",
      format: "tasks",
      items: ["Split the gate shifts", "Find cover for Sunday morning"],
      prompts: [
        "The garden needs a helper each morning and afternoon on Saturday and Sunday. Jo can work mornings and Lee can work afternoons. Make a plan for all four shifts.",
        "Jo can’t make it on Sunday. Kim can cover one morning. Show the new weekend plan and say which shifts stay the same.",
      ],
      result: "Jo takes both mornings and Lee takes both afternoons. With the change, Jo still works Saturday morning, Kim covers Sunday morning and Lee keeps both afternoons.",
    },
    faq: ["I used Le Chat and can’t find our calendar. Can my friend still check it in Zed Agent?", "Yes. Le Chat is now Mistral Vibe. You may need a Vibe Work admin to connect ShareList, but you can paste the four dates into the list yourself and your friend can try them in Zed Agent."],
  },
  "kiro-and-muse": {
    lead: "mine",
    intro: "Write a seed packing checklist in Kiro and save it in ShareList. Ask Muse what to do if a helper skips a step, then paste the tip into the list.",
    mine: {
      title: "Packing seeds for the swap",
      format: "tasks",
      items: ["Write the steps for a new helper", "Fix a missed label"],
      prompts: [
        "Make a short checklist for packing seeds. Write the plant name on the envelope first. Count ten seeds, pour them in and seal the envelope.",
        "A new helper has counted ten bean seeds, but the envelope is still blank. Use the checklist to tell them what to do before they pour the seeds in.",
      ],
      result: "Write the plant name, count ten seeds, fill the envelope and seal it. If you counted first, write “Beans” on the empty envelope before you fill it.",
    },
    friends: {
      title: "New signs for the garden trail",
      format: "shopping",
      items: ["Signs for nine stops", "Clips to hold up the signs"],
      prompts: [
        "Each of our nine trail stops has a frame for a sign up to 8 cm wide. Should we get a pack of twelve 9 cm signs or ten 7 cm signs? How many will we have left?",
        "Each sign we hang needs two clips. We can buy bags of six or bags of ten. Stick to one size and tell me how many bags to get so we have the fewest spare clips.",
      ],
      result: "Get the ten smaller signs. All nine frames will have a sign and we’ll have one spare. Three bags of six give us exactly 18 clips for the trail.",
    },
    faq: ["Can my friend check the Kiro checklist on a phone while packing seeds?", "Yes. Your friend can open the list in a browser, copy the packing steps into Muse and add the tip by hand. The Add to Kiro button is for a computer with Kiro installed."],
  },
  "github-copilot-and-github-copilot": {
    lead: "friends",
    intro: "You and a friend can check a compost stamp card in separate chats with GitHub Copilot in VS Code. Keep the stamp count in ShareList so you both see it.",
    mine: {
      title: "Name badges for garden day",
      format: "tasks",
      items: ["Check the name before printing", "Find the team without typing an accent"],
      prompts: [
        "Someone typed two spaces before and after the name “Café Garden” on a team badge. Show how the name should look with only those extra spaces removed.",
        "A helper searches for “cafe garden” without the accent or capitals. How can we help them find that team but still print the name as the team spells it?",
      ],
      result: "Print “Café Garden” on the badge. For searches, use a lowercase copy of the name without the accent. That way, volunteers can find the team by typing “cafe garden”.",
    },
    friends: {
      title: "Free compost with a stamp card",
      format: "research",
      items: ["How many bags can I get with 11 stamps?", "What will four more stamps get me?"],
      prompts: [
        "I get a free bag of compost for every five stamps. My card has 11 stamps. How many bags can I take today, and how many stamps will I have left?",
        "I take all the bags I can today and earn four new stamps on my next visit. Can I get another bag then? How many stamps will be left if I do?",
      ],
      result: "Take two bags today and keep one stamp. Four more stamps bring you to five, just enough for another bag. That uses up all your stamps.",
    },
    faq: ["If we both use GitHub Copilot in VS Code, do we share a sign-in?", "No. Each person signs in with their own account and chooses the same list. If you’re using two chats on your own, check that both can find the Café Garden badge. You can also paste the answer into the list yourself."],
  },
  "gemini-and-muse": {
    lead: "mine",
    intro: "Save a title for your pond photo from Gemini CLI on a list. Ask Muse for a file name you haven’t used yet and paste it back into the list.",
    mine: {
      title: "A new pond photo",
      format: "tasks",
      items: ["Give the lily photo a title", "Find a file name we haven’t used"],
      prompts: [
        "Give a photo of a red lily by a pond a three-word title. Use the color first, then the flower and then the place.",
        "Make a file name from the title using lowercase letters and hyphens. We already have red-lily-pond.jpg and red-lily-pond-2.jpg. What should we call the next photo?",
      ],
      result: "Use “Red Lily Pond” as the title. Save the new photo as red-lily-pond-3.jpg so the two older photos keep their names.",
    },
    friends: {
      title: "A pocket guide to the seed fair",
      format: "tasks",
      items: ["Name the group giving the demo", "Fit the name on a small page"],
      prompts: [
        "Write two lines for our seed fair poster. First say that visitors can see how to save seeds. Then name the hosts, Eastside Garden Collective.",
        "The pocket guide has room for 22 characters per line, including spaces. Keep the same two lines but shorten them as needed. The hosts also go by “Eastside Garden”.",
      ],
      result: "Put “How to save seeds” above “Eastside Garden Collective” on the poster. The pocket guide can keep the first line and use “Eastside Garden” on the second.",
    },
    faq: ["Can I use Gemini chat to work with a title my friend chose in Muse?", "The setup here is for Gemini CLI. Ask your friend to paste the title from Muse into ShareList. If you use Gemini chat, copy the public title into your chat and add the new file name to the list yourself."],
  },
  "chatgpt-and-grok": {
    lead: "mine",
    intro: "Plan a garden walk in ChatGPT and save the times in ShareList. Ask Grok how long you can stop at the pond and still get into the greenhouse.",
    mine: {
      title: "Getting to the greenhouse on time",
      format: "research",
      items: ["How long can we stay at the pond?", "What if we leave ten minutes late?"],
      prompts: [
        "We start at 2:10 pm. It takes 12 minutes to walk to the pond and 8 more to reach the greenhouse. The greenhouse lets the last visitors in at 2:50 pm. How long can we stop at the pond?",
        "Now we start at 2:20 pm and want to get to the greenhouse five minutes before the last entry. Keep the same walk. How much time do we have at the pond?",
      ],
      result: "Leaving at 2:10 gives us 20 minutes at the pond. If we leave at 2:20 and want to arrive by 2:45, we can stop for five minutes.",
    },
    friends: {
      title: "A garden treasure hunt",
      format: "tasks",
      items: ["Write a clue for the right bench", "Make the clue work without color"],
      prompts: [
        "Write a clue that leads to the blue bench under the arch. There’s another blue bench by the pond and a green bench under the arch.",
        "Give players a way to find the same bench without using colors. It’s the only bench with a leaf carved into it. The arch is easy to see from the entrance.",
      ],
      result: "Start with “Find the blue bench under the arch.” To skip the color clue, try “Look under the arch for the bench with a carved leaf.”",
    },
    faq: ["My friend planned the walk in ChatGPT. Why can’t I see it in Grok?", "Ask your friend to save the walking times in ShareList. Sharing the list doesn’t share the ChatGPT conversation. If Grok won’t sign in, copy the times into Grok and paste the new plan back into the list."],
  },
} satisfies PairBatch;
