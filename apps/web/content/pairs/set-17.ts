import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "grok-bot-and-hark": {
    lead: "mine",
    intro: "Ask Grok Bot which bedding the shelter takes. Save the answer on your list. Ask Hark to write a sign for the bin and paste it back into the list.",
    mine: {
      title: "Bedding for shelter dogs",
      format: "tasks",
      items: ["Pick out the bedding we can donate", "Make a sign for the donation bin"],
      prompts: [
        "The shelter takes clean towels and flat sheets only. We have a towel, a fitted sheet and a thick comforter, all clean. Which can we give?",
        "Write a bin sign in 15 words or fewer. Welcome clean towels and flat sheets and ask people to take all other bedding home.",
      ],
      result: "We can give the towel. The sign could say “Clean towels and flat sheets welcome. Please take all other bedding home.”",
    },
    friends: {
      title: "Saturday creek cleanup",
      format: "research",
      items: ["Which side of the creek needs more help?", "Can two teams finish that side by noon?"],
      prompts: [
        "We have four stretches of creek left to clean on the west side. We’ve cleaned three of the eight on the east side. Where should we send more help?",
        "Two teams arrive at 11:15. Each team cleans one stretch in 20 minutes. They work on different stretches. When could they finish the side you picked?",
      ],
      result: "Send both teams east. That side has five stretches left, and the west has four. They can finish four by noon and the last one by 12:15.",
    },
    faq: ["Will Grok Bot see the donation rules I got from Hark?", "The apps don’t share your chats. We haven’t confirmed that Hark can open ShareList, so paste the public rules onto the task yourself. If Grok Bot can’t open it, copy the rules into its chat."],
  },
  "grok-bot-and-grok-bot": {
    lead: "mine",
    intro: "Save the welcome desk shifts in ShareList. Ask Grok Bot when the desk will be empty, then use the same list to try a new schedule in a second chat.",
    mine: {
      title: "Welcome desk shifts",
      format: "tasks",
      items: ["Find out when the desk is empty", "Move the half-hour shift to cover the gap"],
      prompts: [
        "The welcome desk needs someone there from 9 am to noon. Our shifts are 9 to 10:15, 10:30 to noon and 11 to 11:30. When will the desk be empty?",
        "Move only the half-hour shift. Start it ten minutes before the gap so the first volunteer has time to show the next person what to do.",
      ],
      result: "The desk is empty from 10:15 to 10:30. Have the extra volunteer start at 10:05 and stay until 10:35. That gives them time to talk to both helpers.",
    },
    friends: {
      title: "Pet portraits at the fair",
      format: "research",
      items: ["How many pets can the artist draw today?", "Can we book both dogs back to back?"],
      prompts: [
        "An artist draws one pet every 15 minutes from 2 to 4 pm, with a break from 3 to 3:15. List the times people can book.",
        "The first six times are taken. A visitor wants a drawing of each of her two dogs, one right after the other. What can we offer her?",
      ],
      result: "There’s room for seven pets, four before the break and three after. Only 3:45 is left, so the artist can draw one dog today. Ask if the visitor wants that spot.",
    },
    faq: ["How do we know whose Grok Bot is on the list?", "Each of you should try signing in to ShareList with your own account. Open the people and agents at the top of the list to see who connected each Grok Bot. If sign-in fails, add your times in the browser."],
  },
  "hark-and-kiro": {
    lead: "mine",
    intro: "Should a search for “bunny” find a dog named Bunny? Copy the rule from Hark to a shared list. Use Kiro to see which shelter pets it would find.",
    mine: {
      title: "Finding rabbits at the shelter",
      format: "tasks",
      items: ["Explain what a search for “bunny” should find", "Try the search with three pets"],
      prompts: [
        "People search our shelter by the kind of pet they want. Explain how to find rabbits when someone types “bunny”, even in capital letters or with extra spaces. Ignore pet names.",
        "Try the rule with Bun the cat, Bunny the dog and Pip the rabbit. Which pet should appear if someone types “BUNNY” in all caps with spaces around it?",
      ],
      result: "Treat “bunny” as a search for rabbits. Ignore capital letters and extra spaces. Only Pip should come up, even though the dog is named Bunny.",
    },
    friends: {
      title: "Thank-you notes for donors",
      format: "tasks",
      items: ["Pick who gets a card in the mail", "Skip anyone who already got a card"],
      prompts: [
        "We only mail cards to people who ask for one. In this example, Jo asked for a card, Bo chose email and Ali left the question blank. Who gets a card?",
        "The next sign-up sheet lists Jo twice and adds Sam, who also wants a card. Who still needs a card if we already mailed the first set?",
      ],
      result: "Mail Jo a card the first time. The next time, send just one to Sam. Jo’s name appears twice, but Jo already got a card.",
    },
    faq: ["Can a friend help with the search if they use Hark and I use Kiro?", "Yes. Put the three sample pets and the word “bunny” on the task. Your friend can paste the example into Hark and copy the answer back. They don’t need to open your project in Kiro."],
  },
  "goose-and-opencode": {
    lead: "mine",
    intro: "Did we count the same coat twice? Put the tag numbers on a shared list. Ask Goose how to spot repeats and use OpenCode to count each size.",
    mine: {
      title: "Counting donated coats",
      format: "tasks",
      items: ["Decide how to spot a repeat scan", "Count the coats in each size"],
      prompts: [
        "Each donated coat has its own tag number. Two coats can be the same size, and a helper might scan one coat twice. How can we count each coat just once?",
        "Use that rule to count each size. Tag 12 is a medium and got scanned twice. Tag 13 is a medium and tag 14 is a large. Each of those got scanned once.",
      ],
      result: "Count each tag number once. Tags 12 and 13 give us two medium coats. Tag 14 adds one large coat, so we have three coats in all.",
    },
    friends: {
      title: "Borrowing a drill for longer",
      format: "tasks",
      items: ["Find the drill’s latest due date", "Check how long we can keep it"],
      prompts: [
        "A neighbor returned the library drill on May 4. We borrowed it next, and our slip says it’s due May 12. Which date should we use to ask for more time?",
        "The library lets each borrower add one week, just once. Starting from our due date, what happens if we ask for a second week too?",
      ],
      result: "Our drill is due May 12. We can keep it until May 19 if we ask for an extra week. Asking again won’t give us any more time.",
    },
    faq: ["If I signed in to ShareList in OpenCode, why does Goose ask me to sign in again?", "Each app needs its own sign-in. Open Extensions in Goose Desktop and check the ShareList entry. If you can’t sign in there, copy the tag numbers into Goose and add the count to the list yourself."],
  },
  "instinct-and-wabi": {
    lead: "friends",
    intro: "Paste the cost of name tags from Instinct onto a shared list. A friend using Wabi can check if there’s enough of the $19 left for pens.",
    mine: {
      title: "Signs for the shelter tour",
      format: "tasks",
      items: ["Point visitors to the tour entrance", "Show visitors where to go once inside"],
      prompts: [
        "Write a short sign for the shelter gate. Tour groups should use the side door by the mural. Only staff can use the main door.",
        "Write the next sign for people who just came through the tour entrance. They turn left to check in for tours or right to drop off pet supplies.",
      ],
      result: "At the gate, post “Tours start at the side door by the mural. Main door for staff only.” Just inside, add “Tours to the left. Donations to the right.”",
    },
    friends: {
      title: "Name tags for volunteers",
      format: "shopping",
      items: ["Name tags for 22 volunteers", "Pens for both ends of the table"],
      prompts: [
        "We need 22 name tags. A pack of ten costs $6 and loose tags cost $1 each. What’s the cheapest mix of packs and loose tags?",
        "We have $19 for name tags and pens together. After buying the tags, can we afford two pens at $3 each or a pack of two for $5?",
      ],
      result: "Two packs and two loose tags cost $14. That leaves $5 for the two-pack of pens, enough for one pen at each end of the table.",
    },
    faq: ["Do I give Instinct the key that Wabi asks for?", "No. Leave the optional key blank in Wabi and tap Continue to sign in. We couldn’t confirm a way to connect Instinct, so give it just the public directions and paste the sign text back yourself."],
  },
  "cursor-and-instinct": {
    lead: "mine",
    intro: "Ask Cursor which label is too long for your coat drive form. Save it on your list and paste a shorter version from Instinct below it.",
    mine: {
      title: "Labels on the coat drive form",
      format: "tasks",
      items: ["Find the label that’s too long", "Give the long label a shorter name"],
      prompts: [
        "Our form fits 12 characters per label, including spaces. Which label won’t fit out of “Adult coats”, “Kids’ coats” and “Size not marked”?",
        "Replace the label that’s too long. Use 12 characters or fewer, including spaces, and make it clear that these coats have no size tag.",
      ],
      result: "“Size not marked” takes 15 characters. “No size tag” says what’s missing and fits in 11.",
    },
    friends: {
      title: "Saturday garden volunteers",
      format: "tasks",
      items: ["Write a text about Saturday’s shift", "Check who’s coming to the garden"],
      prompts: [
        "Write a text under 70 characters for our garden shift at 8 am on Saturday. Ask people to reply YES to come or PASS to skip.",
        "Use the reply choices in that text to sort “yes”, “Pass” and “maybe”. Ignore capital letters. Which person should we ask again?",
      ],
      result: "“Garden shift Saturday at 8 am. Reply YES to join or PASS to skip.” Count the first person in and the second out. Ask the third whether they can make it.",
    },
    faq: ["Can someone who doesn’t use Cursor help shorten a label on their phone?", "Yes. Your friend can copy the public label and the 12-character limit into Instinct, then paste the new wording on the shared task. You can check the form in Cursor."],
  },
  "claude-code-and-mistral": {
    lead: "mine",
    intro: "Put the repair shop’s closing time and last few appointments on a shared list. Use Claude Code and Mistral Vibe to see which ones leave time to clean up.",
    mine: {
      title: "The last repair of the day",
      format: "research",
      items: ["How late can we start the last repair?", "Which times should we offer online?"],
      prompts: [
        "The repair shop closes at 5 pm. We need 35 minutes to fix a lamp and ten more to clean up. What’s the latest time we can start?",
        "Use that start time to check the booking form. It offers 4:00, 4:15 and 4:30 pm. Which times can we keep if it’s fine to finish cleaning right at 5?",
      ],
      result: "We can start at 4:15, finish the lamp by 4:50 and clean up by 5. Offer 4:00 and 4:15. A 4:30 start would keep us there until 5:15.",
    },
    friends: {
      title: "Bags for the food pantry",
      format: "tasks",
      items: ["Show how many bags have arrived", "Update the count after the last delivery"],
      prompts: [
        "We asked for 50 grocery bags. We have 38 and people promised 15 more. Write a short update that tells volunteers how many we still need today.",
        "All the bags people promised just arrived. Use the first count to write a new update. Say how many bags we have and whether we need more.",
      ],
      result: "At first, say “We have 38 bags and need 12 more. People have offered 15.” Once the bags arrive, say “We have 53 bags, three to spare. We’re all set!”",
    },
    faq: ["Why can I open the list in Claude Code but can’t add it in Mistral Vibe?", "Your workplace may need an admin to add ShareList in Vibe Work on the web. In the meantime, paste the shop hours into Mistral Vibe and put the last start time on the list yourself."],
  },
  "openclaw-and-wabi": {
    lead: "friends",
    intro: "Share a list of rentals for your swap meet booth. Pick a tent with OpenClaw so a friend using Wabi can check which tables fit under it.",
    mine: {
      title: "Picking up donations by van",
      format: "research",
      items: ["Should we pick up books or rugs first?", "Will we make it to the poster desk by closing?"],
      prompts: [
        "Leave at 9 am. The book desk closes at 9:30 and the rug shop at 10. Allow 10 minutes to reach either stop, 10 to load at each and 15 to drive between them. Which comes first? When will we finish at the second stop?",
        "From the last stop on that route, it’s a 12-minute drive to get posters. We need five minutes to load them and must finish by 10. Can we do it?",
      ],
      result: "Pick up books first and finish loading rugs at 9:45. We’d finish the posters at 10:02, two minutes late. Leaving at 8:58 would let us finish at 10.",
    },
    friends: {
      title: "A shady spot at the swap meet",
      format: "shopping",
      items: ["A tent that fits our booth", "Two tables to put under the tent"],
      prompts: [
        "Our booth is 10 feet wide and 12 feet deep. A square tent that’s 10 feet wide costs $28. A 12-foot one costs $34. Which tent fits inside the booth?",
        "We have $45 for the tent and two tables. A 4-foot table costs $8 and a 6-foot table costs $9. How can we fill one side of the tent without going over budget?",
      ],
      result: "Rent the 10-foot tent for $28. Put a 4-foot table and a 6-foot table along one side. The tables cost $17 together, so we spend exactly $45.",
    },
    faq: ["If two drivers share a computer with OpenClaw, should we use the same Wabi account?", "Use your own accounts. OpenClaw can share a sign-in by default, so set up a separate account for each driver before connecting. In Wabi, start from your own Profile and pick the shared list."],
  },
  "codex-and-hark": {
    lead: "mine",
    intro: "Save a short description of a shelter cat from Codex on your list. Ask Hark how to avoid reading it twice and paste the answer back.",
    mine: {
      title: "Describing a shelter cat’s photo",
      format: "tasks",
      items: ["Describe the cat for someone who can’t see the photo", "Avoid reading the same description twice"],
      prompts: [
        "Describe a tabby cat curled up in a yellow basket in 65 characters or less. The cat’s name is already above the photo. Stick to what you can see.",
        "The page shows a small copy of the same photo just for decoration. Our site leaves descriptions blank for these copies. Which photo needs the line you wrote?",
      ],
      result: "Use “A tabby cat curled up in a yellow basket” for the main photo. Leave the small copy’s description blank so a screen reader says it only once.",
    },
    friends: {
      title: "Finding the library bus",
      format: "research",
      items: ["Which stops have “mill” in the name?", "Which stop should show up first?"],
      prompts: [
        "Look for “mill” anywhere in Old Mill, Miller Park, Windmill Hill and Elm Lane. Ignore capital letters. Which stops should appear in a search?",
        "Put any stop that starts with “mill” first. List the other matches in alphabetical order so a visitor can find the right one.",
      ],
      result: "Three stops match. Miller Park goes first because it starts with “mill”. Old Mill comes next, then Windmill Hill. Elm Lane stays off the list.",
    },
    faq: ["Can I get a second opinion in Hark without sharing the shelter photo?", "Yes. Paste just the public description and the 65-character limit into Hark. We couldn’t verify a ShareList connection for Hark, so copy the wording you like back to the task yourself."],
  },
  "grok-and-kiro": {
    lead: "friends",
    intro: "Picking garden workdays? Save the dates from Grok on a shared list so a friend using Kiro can move one date for the festival and keep the rest.",
    mine: {
      title: "Sunday trail closures",
      format: "tasks",
      items: ["Write a notice for the east bridge", "Check which paths are closed at noon"],
      prompts: [
        "The east footbridge closes for painting Sunday at 9 am and reopens at noon. Write a short map notice and say when to take it down.",
        "The west gate also closes on Sunday, from 11:30 am until 1 pm. Use the bridge notice to work out which warnings belong on the map at 11:59 am and noon.",
      ],
      result: "Use “East footbridge closed for painting Sunday from 9 am to noon.” Both warnings belong on the map at 11:59. At noon, keep just the west gate warning.",
    },
    friends: {
      title: "June garden workdays",
      format: "tasks",
      items: ["Pick every other Saturday in June", "Move one workday for the festival"],
      prompts: [
        "In our sample calendar, June 1 is a Saturday. We’ll work in the garden that day and every other Saturday after that. List the June dates.",
        "The festival takes over the garden on our second workday. Move just that one to the next day, Sunday. Which dates should we tell the volunteers?",
      ],
      result: "We planned for June 1, 15 and 29. Switch June 15 to Sunday, June 16. The new dates are June 1, 16 and 29.",
    },
    faq: ["Grok won’t let me sign in to ShareList. Can a friend still check the bridge notice in Kiro?", "Yes. Open ShareList in your browser and paste the notice and reopening time on the task. Your friend can try signing in from Kiro or copy those two details into the app."],
  },
  "chatgpt-and-github-copilot": {
    lead: "friends",
    intro: "Ask ChatGPT what’s still in the lost and found. Save the list so a friend can use GitHub Copilot in VS Code to check the search for blue items.",
    mine: {
      title: "Hours at the volunteer desk",
      format: "tasks",
      items: ["Take breaks out of each shift", "Add up the hours for the week"],
      prompts: [
        "I worked from 9 am to 10:25 am on Monday and from 1 pm to 2:25 pm on Friday. I took a 15-minute break each time. How many minutes did I work each day?",
        "Add the two days of work and give the answer in hours and minutes. Our weekly form also asks for hours as a number with two decimal places. What should I enter?",
      ],
      result: "You worked 70 minutes each day. That’s 140 minutes for the week, or 2 hours and 20 minutes. Enter 2.33 hours on the form.",
    },
    friends: {
      title: "The lost and found box",
      format: "tasks",
      items: ["Find blue items still in the box", "Update the search after someone takes the scarf"],
      prompts: [
        "Our lost and found has a blue scarf and a red hat. Someone already picked up a blue bag. What should a search for “blue” show if “Unclaimed” is checked?",
        "The blue scarf and blue bag have both been picked up. The red hat is still here. Write a message for the “blue” search with “Unclaimed” checked. What should appear if we uncheck it?",
      ],
      result: "Only the scarf shows at first. After pickup, say “No blue items left to claim.” Uncheck “Unclaimed” to see both the scarf and the bag.",
    },
    faq: ["Does my friend need to join my ChatGPT workspace to check the hours?", "No. Put just the shift times and breaks on the shared task. Your friend can open it in a browser and check the numbers with GitHub Copilot in VS Code."],
  },
  "devin-and-grok-bot": {
    lead: "mine",
    intro: "Who gets the last seats at movie night? Save the seat count from Devin Desktop on a shared list and use Grok Bot to write a note for the door crew.",
    mine: {
      title: "The line at movie night",
      format: "tasks",
      items: ["Count how many people can go in now", "Tell the door crew when to let more people in"],
      prompts: [
        "Our movie room seats 40. At 6:50, 31 people are inside and we’re holding six seats until 6:55. How many people can we let in from the line right now?",
        "Eight people were in line at 6:50. Two guests with reserved seats arrive at 6:53. The others never show up. Use the first count to tell the crew who gets in and when.",
      ],
      result: "Let the first three people in at 6:50. At 6:55, four reserved seats open up. Let in the next four people. There’s no seat for the eighth person yet.",
    },
    friends: {
      title: "Bikes and baskets for neighbors",
      format: "tasks",
      items: ["Show how to count a bike with a basket", "Fix the count when a donor keeps the basket"],
      prompts: [
        "Our donation form has two boxes, Bike and Basket. A neighbor brings a bike with a basket on it. Which boxes should we check so both items count?",
        "The first donor decides to keep the basket. Another neighbor brings just a basket. How should we fix the first form, fill out the second and count the donations?",
      ],
      result: "Check both boxes at first. Then uncheck Basket on the first form and check only Basket on the second. That leaves one bike and one basket.",
    },
    faq: ["Can a friend using Grok Bot see the seating page I’m working on in Devin Desktop?", "If the page only runs on your computer, your friend can’t open it from theirs. Put the seat count and the time you’ll stop holding seats on the list. They can use those details in Grok Bot."],
  },
  "codex-and-copilot-studio": {
    lead: "friends",
    intro: "A volunteer can’t make Tuesday. Save a draft reply from Codex on a shared list so a friend can try a follow-up question in Copilot Studio.",
    mine: {
      title: "Picking up a repaired radio",
      format: "tasks",
      items: ["Find the next time the desk opens", "Answer a customer who wants to come early"],
      prompts: [
        "A radio is ready on Friday at 4:15 pm. The pickup desk opens Friday from 2 to 4 pm and Saturday from 10 am to noon. When can the customer get the radio?",
        "The customer asks, “Can I pick it up at 9:30 on Saturday?” Write a friendly one-sentence reply with the opening and closing times you found.",
      ],
      result: "The radio was ready after the desk closed on Friday. Try “We’re still closed at 9:30, but you can pick up your radio Saturday from 10 am to noon.”",
    },
    friends: {
      title: "Switching a volunteer shift",
      format: "tasks",
      items: ["Ask what to do about Tuesday’s shift", "Find out if Thursday is open"],
      prompts: [
        "A volunteer writes, “I can’t do Tuesday.” We can move the shift to a different day or cancel it. Write one question to find out what they want.",
        "They reply, “Thursday instead, if there’s room.” The schedule team handles changes. What should we ask that team before we take Tuesday off the calendar?",
      ],
      result: "Ask the volunteer, “Would you like to switch days or cancel?” Then ask the schedule team if Thursday has room. Keep Tuesday on the calendar until they confirm.",
    },
    faq: ["Can the helper I set up in Copilot Studio use my Codex sign-in?", "Set up ShareList separately in Copilot Studio. Check whose ShareList account the helper uses and who can ask it questions. If you’re unsure, leave the list disconnected and try the sample replies by hand."],
  },
  "chatgpt-and-jetbrains": {
    lead: "mine",
    intro: "Two cats share one adoption post. Put the cat count from ChatGPT on a shared list, then paste it into JetBrains AI Assistant to check the page totals.",
    mine: {
      title: "Cats looking for homes",
      format: "research",
      items: ["How many cats and adoption posts are there?", "What totals should we show after the pair goes home?"],
      prompts: [
        "Two cats need a home together, so they share one adoption post. Three other cats each have their own post. Write a heading that counts both posts and cats.",
        "A family takes both cats from the shared post. Update the heading after we remove that post. Explain why the two numbers change by different amounts.",
      ],
      result: "Change the heading from “4 posts for 5 cats” to “3 posts for 3 cats” after the adoption. We took down one post, but two cats found a home.",
    },
    friends: {
      title: "Neighborhood cleanup map",
      format: "tasks",
      items: ["Label each street on the cleanup map", "Update the paper map when a crew finishes"],
      prompts: [
        "Oak Street needs a crew. A team is still working on Pine Street. Maple Street is clean. Write short labels so people can read the map without relying on color.",
        "The Pine Street team just finished. Update the three labels for a black-and-white printout and say where a new volunteer should go.",
      ],
      result: "Start with “Oak needs help”, “Pine in progress” and “Maple done”. Change Pine to “Pine done”. Send new volunteers to Oak Street.",
    },
    faq: ["Can JetBrains AI Assistant send the new cat count to a friend using ChatGPT?", "We haven’t confirmed that JetBrains AI Assistant can sign in to a private ShareList. Copy the new heading onto the task yourself so anyone checking the count in ChatGPT can use it."],
  },
  "claude-code-and-wabi": {
    lead: "mine",
    intro: "Ask Claude Code which supplies the shelter needs most. Save the counts on one list. Open it in Wabi to flag the shelf you haven’t counted yet.",
    mine: {
      title: "Supplies the shelter still needs",
      format: "tasks",
      items: ["Put the biggest shortage first", "Show which shelf we haven’t counted yet"],
      prompts: [
        "The shelter needs 20 towels, 6 bowls and 10 blankets. We have 8 towels, no bowls and 14 blankets. List what we still need, starting with the biggest shortage.",
        "We also need 15 leashes in all, but no one’s counted them yet. Add a note to the supply list so donors can tell the difference between an empty shelf and one we haven’t checked.",
      ],
      result: "Ask for 12 towels and 6 bowls. We have enough blankets. Add “We’re still counting leashes. Please check back before you buy any.”",
    },
    friends: {
      title: "Where to go at the pantry",
      format: "tasks",
      items: ["Fit both entrances on the pantry map", "Give directions to someone without the map"],
      prompts: [
        "Shorten “North Hall front desk” and “North Hall rear door” to 16 characters each or less, including spaces. Keep “North Hall” in both labels.",
        "Use the two labels to give directions over the phone. People pick up groceries at the back door and sign up to volunteer at the front desk.",
      ],
      result: "“North Hall front” and “North Hall rear” fit the map. On the phone, say “At North Hall, pick up groceries at the back door or sign up to help at the front desk.”",
    },
    faq: ["How can I tell if Wabi and Claude Code have the same shelter list open?", "Check the list name in Wabi. In Claude Code, use /mcp to check your ShareList connection, then ask what’s on the list. Look for the note about leashes in both places before you change a count."],
  },
  "kiro-and-wabi": {
    lead: "mine",
    intro: "Can you lend a puppet kit with no curtain? Ask Kiro which pieces you need and save them on your list. Use Wabi to check what’s in the next box.",
    mine: {
      title: "Puppet kits at the toy library",
      format: "tasks",
      items: ["Check a kit with no curtain", "Check a box with an extra curtain"],
      prompts: [
        "Each puppet kit needs a stage and three puppets. A curtain is nice to have but optional. Can we lend out a kit with a stage, three puppets and no curtain?",
        "The next box has a stage, two puppets and two curtains. Use the same rule to decide if it’s ready to lend. What could we miss if we just counted all the pieces?",
      ],
      result: "The first kit is ready without a curtain. The second box has five pieces, but it’s short one puppet. Keep it at the desk until we find the third.",
    },
    friends: {
      title: "Spots in the mural class",
      format: "research",
      items: ["Who can take the last two spots?", "Who gets in when three more spots open?"],
      prompts: [
        "A family of three, one painter and two friends are waiting, in that order. We have two spots. If a group won’t fit, keep its place and try the next one. Who gets in?",
        "Three more spots open after that first offer. Include any spots still free. Keep groups together and go back to the front of the line. Who gets in now?",
      ],
      result: "The solo painter gets in first. One spot stays open. When three more open, the family takes three of the four spots. The two friends need one more spot to join together.",
    },
    faq: ["Can someone count puppets in Wabi while I check the form in Kiro?", "Yes. Ask them to put separate counts for stages, puppets and curtains on the shared task in Wabi. If Kiro can’t open the list, copy those three numbers into Kiro to check the form."],
  },
  "grok-bot-and-mistral": {
    lead: "mine",
    intro: "Save the start times from Grok Bot on a shared concert list. Use Mistral Vibe to find four minutes to thank the volunteers before the band plays.",
    mine: {
      title: "Concert in the courtyard",
      format: "tasks",
      items: ["Set a start time for each act", "Find four minutes to thank the volunteers"],
      prompts: [
        "The choir starts at 6 pm and sings for 20 minutes. A duo plays for 15 minutes, then a band plays for 25. Leave five minutes between acts to change equipment. When does each act start and finish?",
        "The host needs four minutes to thank the volunteers before the band starts. They can talk while the crew moves equipment. When should they start so the show still ends at 7:10?",
      ],
      result: "The choir sings from 6 to 6:20, the duo plays from 6:25 to 6:40, and the band plays from 6:45 to 7:10. The host can start at 6:40 and finish at 6:44.",
    },
    friends: {
      title: "Posters and maps for the fair",
      format: "shopping",
      items: ["A poster for each of 18 shops", "Pocket maps for 80 visitors"],
      prompts: [
        "We need one poster for each of 18 shops. The printer charges $2 per poster or $32 for a pack of 20. Which costs less and how many extras will we have?",
        "We have $50 for posters and maps. After paying for the posters, how many 25-map packs can we buy at $6 each? Is that enough for 80 visitors?",
      ],
      result: "Buy 20 posters for $32. That saves $4 and leaves two spares. The last $18 buys three packs of 25 maps, so we’re five maps short.",
    },
    faq: ["Why do I see Connect apps in Grok Bot while my friend sees Connectors in Mistral Vibe?", "Grok Bot uses Connect apps on desktop. Your friend may need an admin to add ShareList under Connectors in Vibe Work on the web. If either sign-in fails, paste the concert times on the list yourself."],
  },
  "jetbrains-and-zed": {
    lead: "mine",
    intro: "Copy the order of four audio clips from JetBrains AI Assistant onto a shared list. Use Zed Agent to spot why the same interview keeps playing.",
    mine: {
      title: "Interviews about the harbor",
      format: "tasks",
      items: ["Put the four clips in order", "Stop the interview from playing twice"],
      prompts: [
        "Our tour needs an intro at the start and credits at the end. Visitors should hear the harbor interview before the ferry story. List the four clips in the order they should play.",
        "After the credits, the player starts the harbor interview again. Use the order you wrote to explain where the tour should end and which link to remove.",
      ],
      result: "Listen for the intro, harbor interview, ferry story and credits, once each. Remove the link from the credits back to the harbor interview so the tour stops there.",
    },
    friends: {
      title: "Names on the community quilt",
      format: "tasks",
      items: ["Count the squares in each pattern", "Give each maker credit for their work"],
      prompts: [
        "Lee made a star and a wave. Pat made another star. For a sign beside the quilt, list each pattern, how many squares use it and who made them.",
        "Lee just added another star. Update the sign with the new counts. Keep the makers’ names under each pattern, but list each person only once per pattern.",
      ],
      result: "We started with two stars and one wave. The sign now reads “Three stars by Lee and Pat. One wave by Lee.” Lee gets credit for both patterns.",
    },
    faq: ["Do I need to copy my JetBrains AI Assistant settings into Zed Agent to share the audio tour?", "No. Copy just the clip names and their order to the shared list. Zed Agent has its own Add Remote Server screen. We haven’t verified private sign-in for either app, so paste the names into Zed Agent if needed."],
  },
} satisfies PairBatch;
