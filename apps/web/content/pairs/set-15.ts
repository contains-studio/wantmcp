import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "codex-and-grok": {
    lead: "mine",
    intro: "Will your shop name fit on a stamp? Save the size limit in ShareList. Ask Codex to count letters and spaces, then ask Grok to shorten the name.",
    mine: {
      title: "A stamp for our shop",
      format: "tasks",
      items: ["See if the shop name fits", "Try the name without spaces"],
      prompts: [
        "Our stamp has room for ten letters, spaces or symbols in all. Count every part of “MOON & MOSS” and tell me if it fits.",
        "Take out the spaces but keep both words and the & sign. Show how the name would look and count the spots left on the stamp.",
      ],
      result: "“MOON & MOSS” takes 11 spots, one too many. “MOON&MOSS” takes nine, so it fits with room for one more letter.",
    },
    friends: {
      title: "Mugs for the shop window",
      format: "research",
      items: ["How many pairs of mugs can we put in the window?", "Can we sell a blue mug on its own today?"],
      prompts: [
        "We have seven blue mugs and five white ones. Make as many pairs as you can with one mug of each color. Tell us what’s left.",
        "Keep all the pairs in the window. Set one extra blue mug aside for a photo. How many blue mugs can we sell on their own?",
      ],
      result: "We can display five pairs. That leaves two blue mugs, one for the photo and one to sell on its own.",
    },
    faq: ["What if Grok can’t save the shorter shop name?", "Copy the name from Grok and paste it into the stamp task yourself. Ask Codex to count it again, including the & sign. We haven’t tested signing in or saving changes from Grok."],
  },
  "claude-code-and-jetbrains": {
    lead: "mine",
    intro: "Ask Claude Code why two bins got the same label. Put both labels in ShareList and paste in a fix from JetBrains AI Assistant.",
    mine: {
      title: "Two bins marked 7",
      format: "tasks",
      items: ["Find out why the zeros disappeared", "Keep the bin labels as written"],
      prompts: [
        "Two bins are marked 007 and 7. The printer reads both labels as numbers. Explain why both stickers come out as 7.",
        "Tell me how to print the two bin labels so I can tell them apart. The stock count says 03 and should still print as a number.",
      ],
      result: "Reading 007 as a number drops the zeros. Print the bin names as text so the labels say “007” and “7”. The stock count can still say 3.",
    },
    friends: {
      title: "Ordering fabric online",
      format: "tasks",
      items: ["Check which cuts the shop sells", "Help a shopper choose a length"],
      prompts: [
        "The shop cuts fabric in quarter yards. The smallest cut is half a yard. Which orders can we fill for 0.25, 0.50 and 0.60 yards?",
        "Write a short note for the shopper who asked for 0.60 yards. Offer the nearest shorter and longer cuts and let them pick.",
      ],
      result: "We can cut half a yard. A quarter yard is too short, and 0.60 falls between cuts. Try “Would you like 0.50 or 0.75 yards?”",
    },
    faq: ["Can I use the same sign-in for Claude Code and JetBrains AI Assistant?", "Use /mcp in Claude Code to sign in. We couldn’t confirm that JetBrains AI Assistant can open a private list. Give it the sample labels, then paste the fix you like into the task."],
  },
  "cline-and-hermes": {
    lead: "friends",
    intro: "Which used books can you sell? Put the titles Cline picks in ShareList. Your friend can ask Hermes Agent how to describe the wear on each book.",
    mine: {
      title: "Shipping before the long weekend",
      format: "tasks",
      items: ["Check two Friday orders", "Find the next day we can ship"],
      prompts: [
        "We ship orders the same day if they come in before 2 p.m. One came in Friday at 1:59 p.m. and one at 2 p.m. Which one ships Friday?",
        "The shop stays closed all weekend and on Monday. When can we ship the order that missed Friday’s deadline?",
      ],
      result: "The 1:59 p.m. order goes out Friday. The one that came in right at 2 p.m. has to wait until Tuesday.",
    },
    friends: {
      title: "Used books for the sale",
      format: "research",
      items: ["Which book can we put up for sale?", "What should the sign tell buyers about that book?"],
      prompts: [
        "Every page must be there and easy to read. Atlas has a worn cover, Fern is missing page 9 and ink hides a paragraph in Plum. Which book can we sell?",
        "Write a one-line sign for the book we can sell. Mention the wear and tell shoppers whether they can read every page.",
      ],
      result: "Only Atlas has all its pages in good shape. The sign could say “Atlas has a worn cover, but all the pages are here and easy to read.”",
    },
    faq: ["If I sign in to Hermes Agent, does my friend still need to set up Cline?", "Yes. Your friend can look for Authenticate under Configure in Cline. We haven’t tested either app with ShareList, so you can also type the book title and the sign into the list yourselves."],
  },
  "cursor-and-hermes": {
    lead: "mine",
    intro: "Ask Cursor if a print fits in your envelope. Save both sizes in ShareList, then ask Hermes Agent if there’s room for cardboard to protect it.",
    mine: {
      title: "Mailing a print without folding it",
      format: "research",
      items: ["Will the print fit if I turn it sideways?", "What size envelope do I need with the cardboard?"],
      prompts: [
        "My envelope is 13 inches wide and 9 inches tall inside. My print is 8 inches wide and 12 inches tall. Which way should I put it in?",
        "I want to put cardboard behind the print. It sticks out one inch on every side. Give the smallest inside size I need with the print turned the same way.",
      ],
      result: "Turn the print sideways so it’s 12 inches wide and 8 inches tall. It fits on its own. With cardboard, you need at least 14 by 10 inches inside.",
    },
    friends: {
      title: "Emails when candles are back",
      format: "tasks",
      items: ["Find the days we got more candles", "Check which emails the shopper asked for"],
      prompts: [
        "We had no candles Monday, four Tuesday, four Wednesday, none Thursday and two Friday. Which days did we go from sold out to having candles again?",
        "A shopper asked for an email each time we got candles back in stock. They asked to stop on Wednesday night. Which of those days should they hear from us?",
      ],
      result: "We had candles back in stock on Tuesday and Friday. The shopper asked to stop on Wednesday, so they should get only Tuesday’s email.",
    },
    faq: ["Can my friend open Hermes Agent with my Cursor setup link?", "That link opens Cursor. Your friend needs to sign in to Hermes Agent separately. We haven’t tested that connection, so they can also open ShareList in a browser and type in their answer."],
  },
  "codex-and-instinct": {
    lead: "mine",
    intro: "Need a shorter label for a shop button? Save a few words from Codex on your list, ask Instinct if they fit and copy the answer back.",
    mine: {
      title: "A shorter email button",
      format: "tasks",
      items: ["Shorten the words on the button", "Check how much space is left"],
      prompts: [
        "Shorten “Send me an email when this item is back in stock” for a button. Keep the word “email” and use up to 24 characters, counting spaces.",
        "Count the letters, spaces and punctuation on the new button. How much room is left out of 24?",
      ],
      result: "“Email me when it’s back” takes 23 characters, including the spaces and apostrophe. That leaves room for one more.",
    },
    friends: {
      title: "Where to pick up a market order",
      format: "tasks",
      items: ["Match each ticket to a pickup desk", "Point a shopper to the right desk"],
      prompts: [
        "Tickets that start with P go to the print desk. Those that start with C go to the pottery desk. Where should C42 and P42 go?",
        "Someone with C42 is waiting at the print desk. Give them directions in fewer than ten words and include the ticket number.",
      ],
      result: "P42 goes to the print desk. Tell the other shopper “Please take C42 to the pottery desk.”",
    },
    faq: ["Does Codex need to see my whole chat with Instinct?", "No. Ask Instinct about the words on the button, then paste just the label and its size limit into ShareList for Codex. We couldn’t confirm that Instinct can open a private list."],
  },
  "cline-and-wabi": {
    lead: "mine",
    intro: "Will someone see the price when they open your gift? Put a sample packing slip from Cline in ShareList and check it in Wabi.",
    mine: {
      title: "A note inside a gift box",
      format: "tasks",
      items: ["Show what’s in the box without prices", "Leave out a blank gift note"],
      prompts: [
        "The order is for two bowls at $8 each. Write a packing slip that shows how many bowls are in the box and says “For your new kitchen”. Leave out prices.",
        "Show the same slip for a buyer who left the gift note blank. Leave off the space for the note and keep the number of bowls.",
      ],
      result: "The first slip says “2 bowls” and “For your new kitchen”. The second just says “2 bowls”. Neither one shows the price.",
    },
    friends: {
      title: "Price signs for nine stalls",
      format: "shopping",
      items: ["Price cards we can use again", "Clips to hold up the cards"],
      prompts: [
        "We need one card for each of nine stalls, up to 4 inches wide. Choose a pack of ten washable 3-inch cards or twelve 5-inch paper cards. Count the extras.",
        "The clips fit cards 3 to 4 inches wide. Check the fit and count how many packs we need for nine stalls plus one extra clip. Each pack has four clips.",
      ],
      result: "The washable cards fit and leave one spare. Three packs give us 12 clips, enough for all nine stalls with three left over.",
    },
    faq: ["Do I need my friend’s Cline settings to see the list in Wabi?", "No. In Wabi, open Profile, then Connectors and Custom MCP. Choose Connect, paste the ShareList server address and leave the optional API key blank to sign in with your own account."],
  },
  "cline-and-opencode": {
    lead: "friends",
    intro: "Why did an owl show up in a search for fox stickers? Put the results from Cline in ShareList so a friend can check the search with OpenCode.",
    mine: {
      title: "Packing postcards and posters",
      format: "tasks",
      items: ["Pick a tube or an envelope", "Take the poster out of the order"],
      prompts: [
        "We mail postcards in envelopes. Any order with a poster goes in a tube. What should the shop show for two postcards and a poster?",
        "The shopper takes the poster out of the cart. What should the packing picture show now? Tell me how I’d spot a mistake.",
      ],
      result: "The picture should show a tube at first. Once the poster is gone, it should switch to an envelope for the two postcards.",
    },
    friends: {
      title: "Finding fox stickers",
      format: "tasks",
      items: ["Look for a fox that isn’t shiny", "Show all the fox stickers"],
      prompts: [
        "A shop sells a shiny fox, a plain fox and a plain owl. List all three stickers, then say which should appear when we search for “fox” and choose “Plain.”",
        "Turn off “Plain” but keep “fox” in the search box. Which stickers should we see now? What would it mean if the owl showed up?",
      ],
      result: "At first we should see just the plain fox. Then both foxes should appear. If the owl shows up, the shop is ignoring our search for “fox”.",
    },
    faq: ["Why can I see my packing list in Cline but not in OpenCode?", "OpenCode needs its own sign-in. Run opencode mcp list to check the connection. If you need to sign in, run opencode mcp auth sharelist and pick the packing list in your browser."],
  },
  "hark-and-mistral": {
    lead: "friends",
    intro: "Ask Hark where people can pick up books after 6. Copy the answer to your list so a friend can use Mistral Vibe to write a sign for the door.",
    mine: {
      title: "Mugs on sale",
      format: "tasks",
      items: ["Explain why the mugs cost less", "Point shoppers to the right shelf"],
      prompts: [
        "Some mugs cost less because the glaze looks uneven. Write a short shelf sign that tells shoppers why they’re on sale.",
        "Only the mugs on the top shelf cost less. Keep the reason for the sale and add the shelf to the sign in ten words or fewer.",
      ],
      result: "Start with “Mugs on sale due to uneven glaze.” For the full sign, try “Mugs with uneven glaze on sale, top shelf only.”",
    },
    friends: {
      title: "Evening book pickups",
      format: "research",
      items: ["Where do I pick up a book at 7 p.m.?", "Does our sign make it sound like we’re open all night?"],
      prompts: [
        "The store closes at 6 p.m. The side window is open from 6 to 8 p.m. for prepaid orders. Where should I go at 7 p.m. if I’ve already paid?",
        "Our sign says “Pick up whenever you like.” Does that match our hours? Write a better sign with the pickup hours, location and who can use the window.",
      ],
      result: "At 7 p.m., go to the side window. The sign should give the hours. Try “Pick up books you’ve paid for at the side window from 6 to 8 p.m.”",
    },
    faq: ["Can my friend help with a Hark draft if they can’t connect Mistral Vibe?", "Yes. Paste the Hark draft into the shared list by hand. Your friend can copy the public sign into Mistral Vibe, check the new wording and paste it back into ShareList."],
  },
  "kiro-and-openclaw": {
    lead: "friends",
    intro: "A seat just opened in your art class. Save the waiting list rules from Kiro in ShareList so a friend can use OpenClaw to check who gets a spot.",
    mine: {
      title: "Stamps for a free coffee",
      format: "tasks",
      items: ["Trade eight stamps for a free coffee", "Put the stamps back on the card"],
      prompts: [
        "I have seven stamps on my coffee card and earn three more. I trade eight stamps for a free coffee coupon. How many stamps do I have left?",
        "I change my mind before I get the free coffee. I give the coupon back. How many stamps and coupons should I have now?",
      ],
      result: "The trade leaves two stamps and one free coffee coupon. Cancel it and I’m back to ten stamps with no coupon.",
    },
    friends: {
      title: "A spot in printmaking class",
      format: "research",
      items: ["Who gets the first open seat?", "What if one more seat opens up?"],
      prompts: [
        "Two friends are first on the waiting list, followed by one person. We keep groups together and never skip anyone. What should we do if one seat opens?",
        "A second seat opens and everyone is still waiting. Use the same rules to tell us who can join the class and who still has to wait.",
      ],
      result: "We hold the first seat for the pair. When the second seat opens, both friends get in and the next person waits.",
    },
    faq: ["My friend and I use OpenClaw on one computer. Whose account should we use?", "Set up a separate OpenClaw account for each of you. Open your own sign-in link and check the list name. If you can’t tell whose account is open, use ShareList in your browser to add your answer."],
  },
  "muse-and-muse": {
    lead: "friends",
    intro: "Wrapping candle tins with a friend? Paste the number of paper strips from Muse into ShareList. Your friend can ask Muse how many stickers to buy.",
    mine: {
      title: "Prints in three crates",
      format: "tasks",
      items: ["Put the prints in order", "Help a shopper find the landscapes"],
      prompts: [
        "I have three crates of prints. Shoppers should see portraits on their left and maps in the middle. Where do the landscapes go? Give the full order.",
        "I’m behind the crates facing the shopper. Write one sentence I can say to help them find the landscapes. Use left or right as the shopper sees it.",
      ],
      result: "Shoppers see portraits, maps and landscapes from left to right. I can say “Look in the crate on your right, next to the maps.”",
    },
    friends: {
      title: "Wrapping candle tins for the sale",
      format: "shopping",
      items: ["Paper strips for 18 candle tins", "Stickers to hold the paper in place"],
      prompts: [
        "Each tin measures 9 inches around. Allow one more inch so the ends overlap. Should we get 9-inch or 11-inch strips? How many packs of ten do we need for 18 tins?",
        "We need one sticker for every strip we buy, even the spare strips. How many sheets of six stickers should we get? Count any stickers left over.",
      ],
      result: "Get two packs of 11-inch strips. That gives us 20 strips, including two spares. Four sheets give us 24 stickers, so we’ll have four left.",
    },
    faq: ["How can we tell which count came from which Muse chat?", "We couldn’t confirm that Muse can open a private list. Paste the number of strips you’ll buy, including spares, into the first item. Your friend can use that count in their own Muse chat and add the number of stickers to the second item."],
  },
  "cursor-and-wabi": {
    lead: "friends",
    intro: "Moving your market stall? Save the new spot from Cursor in ShareList. A friend can check the list in Wabi and write a sign for your old spot.",
    mine: {
      title: "Two shades of green pottery",
      format: "tasks",
      items: ["Give each green a clear name", "Show which bowl the shopper picked"],
      prompts: [
        "Both buttons in my shop say “Green”. Moss green has no shine and pine green is shiny. Give each button a label that tells shoppers both the shade and the finish.",
        "A shopper picks the pine green bowl. Write a line for the cart that tells them which bowl they chose, even if they can’t see the photo.",
      ],
      result: "Use “Moss green, no shine” and “Pine green, shiny” for the buttons. The cart can say “You chose a pine green bowl with a shiny finish.”",
    },
    friends: {
      title: "Our paper shop moved indoors",
      format: "tasks",
      items: ["List the new spot on the market map", "Write a sign for the old tent"],
      prompts: [
        "Our paper shop is moving from tent B4 to booth H2 inside by the stage. Write a short line for the new map with the shop name and the new spot only.",
        "Write a sign for our old tent, B4. Help people with last week’s map find the new booth. Include both booth numbers and what to look for inside.",
      ],
      result: "The new map can say “Paper shop, indoors at H2 by the stage.” At the tent, put up “Looking for the paper shop at B4? We moved inside to H2 by the stage.”",
    },
    faq: ["Do I need Cursor on my phone to check a sign in Wabi?", "No. Put the sign from Cursor in ShareList on your computer. On your phone, open the same list in Wabi if it’s connected or use ShareList in your browser."],
  },
  "codex-and-codex": {
    lead: "mine",
    intro: "Ask Codex how many sketchbooks are left after a sale. Save the count in ShareList, then use a second chat to check if the shop counted that sale twice.",
    mine: {
      title: "One sale, two emails",
      format: "tasks",
      items: ["Count the sketchbooks left after one order", "Check for a second email about the same sale"],
      prompts: [
        "I had 12 sketchbooks and sold three in order 15. How many are left? Keep the order number with the count.",
        "Another email comes in for order 15, then one for order 16 for three more books. Count each order once. How many books are left after each email?",
      ],
      result: "Order 15 leaves nine sketchbooks. A second email about that order still leaves nine. Order 16 brings the count down to six.",
    },
    friends: {
      title: "Printing shelf labels",
      format: "tasks",
      items: ["Count the sheets for nine labels", "Check the pages after we drop one label"],
      prompts: [
        "We need labels for shelves 1 through 9. Each sheet holds four labels. Show which shelf numbers go on each sheet.",
        "We no longer need a label for shelf 4. Keep the other shelf numbers, fill each sheet in order and tell us how many sheets to print.",
      ],
      result: "We needed three sheets for nine labels. Without label 4, the first sheet holds 1, 2, 3 and 5. The second holds 6 through 9.",
    },
    faq: ["How do I know which Codex answer came from my friend?", "Open the people and agents at the top of the list to see who connected each Codex. Put your name on the first set of shelf numbers and ask your friend to add theirs to the new set."],
  },
  "hermes-and-zed": {
    lead: "mine",
    intro: "Two lamps came back to the shop. Save the lamp count from Hermes Agent in ShareList and ask Zed Agent how many you can sell after you check them.",
    mine: {
      title: "Two lamps came back",
      format: "tasks",
      items: ["Count the lamps in the shop", "Put one lamp back on sale"],
      prompts: [
        "I have six lamps for sale and two more came back today. I have to check both before I can sell them again. How many lamps are here and how many can I sell now?",
        "One lamp that came back works and the other needs a repair. How many can I sell now? Has the total in the shop changed?",
      ],
      result: "I have eight lamps in the shop and can sell six at first. Once I check the two that came back, I can sell seven. The last lamp still needs work.",
    },
    friends: {
      title: "Thread colors with the same name",
      format: "tasks",
      items: ["Sort the thread by the number on the tag", "Check a spool with no number"],
      prompts: [
        "Two spools marked Fog have tags 41 and 42. A spool marked Mist has tag 41. Group the spools by number. Which number has two color names?",
        "We found a fourth spool marked Fog with no number. Can we put it with either group based on its name alone? Tell us why.",
      ],
      result: "Both Fog and Mist use number 41. Fog also comes with 42, so leave the spool with no number on its own until we know which group it goes in.",
    },
    faq: ["Should I paste my Hermes Agent sign-in link into Zed Agent?", "Open that link in your browser for Hermes Agent. In Zed Agent, leave Authorization blank so it can ask you to sign in separately. We haven’t tested either connection."],
  },
  "claude-and-cline": {
    lead: "mine",
    intro: "Ask Claude when a shop can start engraving a gift. Put the rule in ShareList so you can ask Cline what to do if the buyer adds a space to the name.",
    mine: {
      title: "Checking the name on a gift",
      format: "tasks",
      items: ["Get the buyer’s OK before engraving", "Check a change in the name"],
      prompts: [
        "Write a short rule for our gift shop. We can start engraving only after the buyer has seen and approved the exact letters and spaces on the gift.",
        "The buyer approved “STARDUST” and then changed it to “STAR DUST”. Can we start engraving? Write a button label for what the buyer should do next.",
      ],
      result: "The buyer has to approve the exact name. The extra space means we need their OK again. The button could say “Approve new lettering”.",
    },
    friends: {
      title: "A vase that’s already sold",
      format: "research",
      items: ["Where should the sold vase still show up?", "Which buttons should we keep on the vase page?"],
      prompts: [
        "Our gallery shows past work, but the shop shows only pieces people can buy. We sold a vase today. Where should its photo stay and what should the label say?",
        "The vase page has “Add to cart”, “View similar work” and “Back to gallery”. Which buttons still make sense now that the vase has sold?",
      ],
      result: "Keep the photo in the gallery with a “Sold” label and take it out of the shop. Leave “View similar work” and “Back to gallery” on the page.",
    },
    faq: ["Can I still check the gift rule in Cline if my workplace limits Claude?", "Yes. If you can’t connect Claude to ShareList at work, type the shop rule into the task yourself. Give Cline the two sample spellings and save its answer there too."],
  },
  "grok-bot-and-muse": {
    lead: "mine",
    intro: "The market moved into the barn. Put the flyer from Grok Bot in ShareList, then paste in a line from Muse that tells visitors where to go.",
    mine: {
      title: "A rainy Sunday at the market",
      format: "tasks",
      items: ["Write the plan for sun or rain", "Tell visitors the market moved inside"],
      prompts: [
        "Write a short flyer for our Sunday market at 10 a.m. We’ll be in the orchard or in the barn if it rains. Use the north gate for both.",
        "It’s raining and we’ve decided to use the barn. Cut the other location from the flyer and keep the day, time and gate.",
      ],
      result: "The first flyer gives both options. Now we can say “Sunday market in the barn at 10 a.m. Come in through the north gate.”",
    },
    friends: {
      title: "Badges at the craft table",
      format: "research",
      items: ["Which badges can we make with silver rims?", "What can we offer someone who wanted a star?"],
      prompts: [
        "Star badges need a gold rim. Moons need silver, and clouds can use either. We only have silver rims left. What can we make today?",
        "A visitor wants a star because they love the night sky. Suggest another badge we can make now and say why we’re out of stars.",
      ],
      result: "We can make moons and clouds. Try “We’re out of gold rims for stars. Would you like a silver moon instead?”",
    },
    faq: ["How do I get the new flyer from Muse onto the same list as the Grok Bot draft?", "Copy the public flyer into Muse, check the new wording and paste it into ShareList yourself. We couldn’t confirm direct access for Muse. If Grok Bot can’t save the first draft, paste that in too."],
  },
  "devin-and-kiro": {
    lead: "friends",
    intro: "Put the photo names from Devin Desktop in ShareList. Ask a friend to use Kiro to spot which mug has two photos marked as the main one.",
    mine: {
      title: "One trip through the stockroom",
      format: "tasks",
      items: ["Plan the walk down two aisles", "Check for an extra trip to the back"],
      prompts: [
        "Shelf 1 is by the door and shelf 8 is at the back of each aisle. I walk up A and back down B. In what order should I visit A2, B1, A8 and B7?",
        "My paper list says A2, A8, B1, B7. Which two stops should I swap to finish by the door without walking to the back twice?",
      ],
      result: "Go to A2, then A8. On the way back, stop at B7 before B1. Swapping the last two stops saves a walk back down the aisle.",
    },
    friends: {
      title: "Mug photos for the shop",
      format: "tasks",
      items: ["Match each photo to the right mug", "Find the mug with two main photos"],
      prompts: [
        "Our mugs are numbered 1 and 10. We have photos called “Mug 10 front” and “Mug 1 front”. Use the full number to match each photo to a mug.",
        "We find another photo called “Mug 1 cover”. Both “front” and “cover” mean the main photo. Which mug needs us to pick one, and which is ready to go?",
      ],
      result: "“Mug 10 front” goes with mug 10 and is ready to use. Mug 1 has both a front and a cover photo, so we need to choose one.",
    },
    faq: ["Can a friend match photos to mugs in Kiro without my Devin Desktop project?", "Put the mug numbers and file names in the shared task. Your friend can use Kiro to check which names match without opening the project. To pick the best photo, they’ll need to see the pictures."],
  },
  "claude-and-perplexity": {
    lead: "mine",
    intro: "Ask Claude which market stalls have a roof. Save the row and stall size in ShareList, then check with Perplexity if your rack will fit.",
    mine: {
      title: "A covered market stall",
      format: "research",
      items: ["Which stalls will keep us out of the rain?", "Which rack will fit with room to walk past?"],
      prompts: [
        "The flyer calls this a covered market. The map says row A is under a roof and row B is outside with no roof. Which row should we book to stay dry?",
        "Each stall in that row is 8 feet wide. We need 2 feet of clear space beside our rack. Can we take the 7-foot rack or should we pack the 5-foot one?",
      ],
      result: "Book row A for the roof. The wide rack would leave us just one foot to walk past. Take the 5-foot rack and we’ll have three feet free.",
    },
    friends: {
      title: "Our logo on paper tape",
      format: "research",
      items: ["Which tape is wide enough and made of paper?", "Does the price include both colors in our logo?"],
      prompts: [
        "We need paper tape at least 2 inches wide. Oak is 2-inch paper tape, Elm is 1-inch paper tape and Ash is 3-inch plastic tape. Which one works for us?",
        "The seller says “Price includes one ink color. Ask about other colors.” We want a red and blue logo. What do we need to ask before we order?",
      ],
      result: "Oak is the only paper tape wide enough. Its price covers one color, so ask how much it costs to print the logo in both red and blue.",
    },
    faq: ["What should I save from Perplexity so my friend can check a price in Claude?", "Save the seller’s exact words about ink colors along with the price. If Perplexity can’t add them, paste them into the question yourself. Your friend can ask Claude what the price leaves out."],
  },
  "claude-and-hark": {
    lead: "mine",
    intro: "Save a sign from Claude in ShareList. Ask Hark when shoppers should take the lid off a jar, then paste the clearer wording into the second task.",
    mine: {
      title: "Buttons sold by weight",
      format: "tasks",
      items: ["Explain when to weigh the empty jar", "Tell shoppers what to do with the lid"],
      prompts: [
        "We sell buttons by weight. We weigh each shopper’s empty jar before they fill it. Write a friendly sign that tells them where to start.",
        "A shopper asks if the lid goes on the scale. We weigh the jar without its lid both empty and full. Add that detail to the sign.",
      ],
      result: "Start with “Bring your empty jar to the counter.” Add “Leave the lid off when we weigh it, both before and after you fill it with buttons.”",
    },
    friends: {
      title: "Surprise bags at the paper shop",
      format: "research",
      items: ["Does every bag have three gifts inside?", "Can we say the pen will be blue?"],
      prompts: [
        "The sign says “Three surprises in every bag.” Each bag has a pen and a notebook, but only some have stickers. What should the sign say instead?",
        "The bags are sealed and pen colors vary. How should we answer someone who wants a blue pen? Include what they can count on.",
      ],
      result: "The sign can say “A pen and notebook in every bag. Some have stickers too.” Tell the shopper they’ll get a pen, but we can’t promise it’ll be blue.",
    },
    faq: ["Do I have to give Hark the whole staff guide I wrote in Claude?", "No. Copy just the public sign into Hark and ask about the lid. We couldn’t verify a connection for private lists, so paste the wording you like into ShareList by hand."],
  },
} satisfies PairBatch;
