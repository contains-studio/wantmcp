import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "claude-and-goose": {
    lead: "mine",
    intro: "Save your pesto pasta recipe from Claude on a list. Ask Goose how much sauce to stir in and how much to save for the top when you cook for two.",
    mine: {
      title: "Pesto pasta for two or four",
      format: "tasks",
      items: ["Set aside pesto for four servings", "Cut the recipe in half"],
      prompts: [
        "Fix this step for four people. It says to mix all 6 tablespoons of pesto into the pasta, but I need 2 tablespoons to spoon on top.",
        "Use the new step to make enough for two people. How much pesto should I set aside and how much should I mix in?",
      ],
      result: "For four people, save 2 tablespoons for the top and stir in 4. For two, save 1 tablespoon and stir in 2.",
    },
    friends: {
      title: "Picking up peaches by bike",
      format: "research",
      items: ["Which stand can we reach in time?", "What does my friend need to pick up the peaches?"],
      prompts: [
        "We can leave at 9:40 am. It’s a 25-minute ride to either farm stand. Elm sells peaches from 9 to 10 am and Oak from 10 to 11 am. Which one should we choose?",
        "The stand we picked says anyone with the order number can pick up the peaches during sales hours. Tell my friend where to go, when to go and what to bring.",
      ],
      result: "We’ll get there at 10:05 am, just after Elm closes. My friend can take the order number to Oak any time from 10 to 11 am.",
    },
    faq: [
      "Why can I see my recipe in Claude but not in Goose?",
      "Signing in through Claude only connects Claude. Check whether Goose Desktop offers a sign-in under Extensions. If it doesn’t, paste the recipe into Goose and copy the smaller amounts back to your list.",
    ],
  },
  "copilot-studio-and-wabi": {
    lead: "friends",
    intro: "Ask Copilot Studio how many packs of cups to get for 60 lemonades. Put the size and price on a list so a friend can check the cost of lids in Wabi.",
    mine: {
      title: "Swapping vegetables in my farm box",
      format: "tasks",
      items: ["Explain when I can ask for a swap", "Reply to a late request for beets"],
      prompts: [
        "Write a short reply to a customer who wants to swap a vegetable in this week’s box. They can ask for one swap by Tuesday. The farm lets them know on Wednesday if it’s available.",
        "A customer asks on Thursday for beets instead of carrots. Use the same weekly schedule to explain when they can try again. Don’t promise them beets.",
      ],
      result: "You can ask for one swap by Tuesday, and we’ll confirm on Wednesday. It’s too late for this week’s box, but you can ask for beets by next Tuesday.",
    },
    friends: {
      title: "Cups and lids for lemonade",
      format: "shopping",
      items: ["Cups for 60 drinks", "Matching lids for all 60 cups"],
      prompts: [
        "We need 60 cups. A pack of 30 small cups costs $4. A pack of 50 large cups costs $5. Pick one size so we have the fewest cups left over.",
        "Find lids for the cups we picked. A pack of 20 small lids costs $2 and a pack of 20 large lids costs $1.50. What will we spend on cups and lids?",
      ],
      result: "Two packs of small cups give us exactly 60 cups for $8. Three packs of small lids cost $6, so we’ll spend $14 in all.",
    },
    faq: [
      "Does signing in through Wabi give Copilot Studio access to our farm list?",
      "No. Open the agent’s Tools in Copilot Studio and check whose account it would use to open the list. If you’re unsure, leave it disconnected and paste the reply into the list yourself.",
    ],
  },
  "codex-and-hermes": {
    lead: "friends",
    intro: "Put the bakery’s closing time on a shared list. Use Codex to see who can pick up bread, then ask a friend with Hermes Agent where to meet.",
    mine: {
      title: "Oats on my shopping list",
      format: "tasks",
      items: ["Keep the bag size next to the oats", "Check whether one bag is enough"],
      prompts: [
        "Turn “1 bag oats (16 oz)” into a clear shopping list item. I want one bag, and I need to see the size when I’m at the store.",
        "Use the bag size from the first step. I need 6 ounces of oats for cookies and 8 ounces for granola. How many bags should I buy and how much will be left?",
      ],
      result: "Write “Oats, one 16-ounce bag.” The two recipes use 14 ounces, so one bag is enough and I’ll have 2 ounces left.",
    },
    friends: {
      title: "Fresh bread for book club",
      format: "research",
      items: ["Who can get to the bakery before it closes?", "Should we meet at the library or the park?"],
      prompts: [
        "The bakery closes at 5:30 pm. I can leave at 5:05 and bike there in 15 minutes. My friend can leave at 5:15 and needs 20 minutes. Who should go?",
        "Give the person picking up the bread five minutes in the bakery. From there it’s 12 minutes to the library or 18 to the park. My friend can get to either place by 5:35. Where can we meet by 5:40?",
      ],
      result: "I can get to the bakery at 5:20 and leave at 5:25. Let’s meet at the library. I’ll get there at 5:37, and I’d get to the park at 5:43.",
    },
    faq: [
      "Does my friend need to sign in if Codex already shows our bread list?",
      "Yes. Your friend should open the sign-in link from Hermes Agent in their own browser and pick the list they joined. If sign-in fails, they can type the meeting spot into ShareList.",
    ],
  },
  "grok-bot-and-wabi": {
    lead: "friends",
    intro: "Put a picnic plan from Grok Bot on a shared list. If it rains, a friend using Wabi can check where to send everyone and make a sign.",
    mine: {
      title: "Jars for my spice rack",
      format: "shopping",
      items: ["Matching jars for nine spices", "Round labels for the jar lids"],
      prompts: [
        "I need nine matching jars. A box of six with 2-inch lids costs $8. A box of nine with 1½-inch lids costs $13. Which box should I buy and how much will I save?",
        "Use the lid size we picked. I can buy round labels 1 inch or 1¼ inches across. Which leaves at least a quarter inch of space all the way around?",
      ],
      result: "The box of nine costs $13, which saves $3 over two boxes of six. A 1-inch label in the middle of a 1½-inch lid leaves a quarter inch on each side.",
    },
    friends: {
      title: "Picnic plans if it rains",
      format: "tasks",
      items: ["Tell everyone where to meet", "Make a sign for the lawn"],
      prompts: [
        "Write a two-line invite for our picnic on the east lawn at noon. If it rains, we’ll meet under the north pavilion at the same time.",
        "It’s raining. Use the invite to write a sign for anyone who goes to the lawn. Give the new spot and the time in ten words or fewer.",
      ],
      result: "The invite says “Meet on the east lawn at noon. If it rains, meet under the north pavilion.” The sign says “Picnic moved to the north pavilion at noon.”",
    },
    faq: [
      "Do I need to give Grok Bot the key from Wabi?",
      "No, keep your key private. You can leave the key field blank when you sign in to Wabi. If Grok Bot can’t sign in, copy the picnic plan to your list by hand.",
    ],
  },
  "chatgpt-and-openclaw": {
    lead: "mine",
    intro: "Ask ChatGPT how many cups of beans you need for taco night. Save the amount on your list and ask OpenClaw if three cans will cover two more guests.",
    mine: {
      title: "Tacos tonight and rice bowls tomorrow",
      format: "research",
      items: ["How many cups of beans do I need?", "Will three cans cover two extra guests?"],
      prompts: [
        "Three of us will eat two tacos each. Each taco takes ¼ cup of beans. How many cups do I need if I also make two lunch bowls with ½ cup of beans in each?",
        "Two more people are coming for tacos. Keep both lunch bowls. I have three cans with 1½ cups of beans each. Will I have enough?",
      ],
      result: "I need 2½ cups at first and 3½ cups with the extra guests. Three cans give me 4½ cups, so I can save a cup for later.",
    },
    friends: {
      title: "Guess the jam flavor",
      format: "tasks",
      items: ["Hide the jam names from the tasters", "Make a tasting card for each friend"],
      prompts: [
        "We’re asking three friends to guess the jams. Give plum, fig and apricot a letter each so the host can label the jars without giving away the flavors.",
        "Use only the letters on three tasting cards. Each friend should try all three jams, and each should start with a different jam.",
      ],
      result: "The host marks plum A, fig B and apricot C. The tasting cards read “A, B, C” for the first friend, “B, C, A” for the second and “C, A, B” for the third.",
    },
    faq: [
      "How do we keep the jam names a secret when we share the list?",
      "Invite just the hosts to the list. Give tasters only the cards with letters. If both hosts use OpenClaw on the same computer, set up separate accounts before connecting the list.",
    ],
  },
  "goose-and-hark": {
    lead: "mine",
    intro: "Save two names for toast from Goose on your menu list. Ask Hark how to check the number of slices a guest wants and paste the reply into the list.",
    mine: {
      title: "Toast orders at the café",
      format: "tasks",
      items: ["Give each kind of toast a clear name", "Ask how many slices to make"],
      prompts: [
        "Our menu lists “toast” twice. One order comes with two slices of buttered sourdough. The other comes with one slice topped with mushrooms. Give each a clear name.",
        "A guest orders “two toasts, one of each.” Use the new menu names to ask if they want two slices or two full orders.",
      ],
      result: "Call them “Buttered sourdough” and “Mushroom toast.” Ask “Would you like one slice of each, or two slices of buttered sourdough and one mushroom toast?”",
    },
    friends: {
      title: "Sorting aprons after cooking club",
      format: "research",
      items: ["How should we label the apron bins?", "Where should we put an apron marked only “large”?"],
      prompts: [
        "We have small and large adult aprons and large kids’ aprons. Write three short bin labels. Start each with who wears that size.",
        "An apron came back with a faded tag. All we can read is “large.” Which two bins might it go in, and where should we leave it until we know?",
      ],
      result: "Label the bins “Adult small,” “Adult large” and “Kids’ large.” The faded tag could mean either large size, so leave that apron in a pile marked “Check size.”",
    },
    faq: [
      "Can I open my Goose menu in Hark?",
      "We haven’t confirmed that Hark can open a private list. Paste just the public menu into Hark and copy the new names back to the list. Leave customer details out.",
    ],
  },
  "perplexity-and-wabi": {
    lead: "mine",
    intro: "Ask Perplexity when to order a box of vegetables for Saturday. Put the deadline on your list so you can check it in Wabi before you order.",
    mine: {
      title: "Ordering vegetables for Saturday",
      format: "research",
      items: ["When do orders for Saturday close?", "Can I switch from squash to carrots on Friday?"],
      prompts: [
        "The farm’s sign says “Order by Friday.” The fine print says “Order by noon Thursday for Saturday pickup, or by Friday for Sunday pickup.” Which deadline should I use for Saturday?",
        "I already placed my Saturday order. A note says “You can change the pickup name until Friday.” Does that mean I can switch vegetables on Friday too?",
      ],
      result: "Order by noon Thursday for Saturday pickup. The Friday note only mentions who can pick up the box. Ask the farm before you count on getting carrots.",
    },
    friends: {
      title: "Packing lunch for the train",
      format: "shopping",
      items: ["A lunch box that fits my bag", "A sauce cup that fits the lunch box"],
      prompts: [
        "My bag holds a lunch box up to 8½ inches long and 6 inches wide. Which box fits, the 9 by 6 or the 8 by 5? Both are measured in inches.",
        "The 8-inch box has a space 2 inches across for sauce. The $3 cup is 1½ inches across with its lid on. The $2 cup is 2¼ inches across. Which cup fits?",
      ],
      result: "Take the smaller lunch box. It measures 8 by 5 inches. The $3 cup fits inside with its lid on, but the cheaper cup is too wide.",
    },
    faq: [
      "What should I save from Perplexity so my friend can check the deadline in Wabi?",
      "Save the farm’s exact words about Saturday pickup and a link to the page. If Perplexity can’t add them, paste both into ShareList so your friend can check the date in the original notice.",
    ],
  },
  "cursor-and-cursor": {
    lead: "friends",
    intro: "You and a friend can use Cursor to check who gets the last seat in pasta class. Save both requests on one list so you know who asked first.",
    mine: {
      title: "Finding crème brûlée in my recipes",
      format: "tasks",
      items: ["Find the recipe without typing accents", "Keep the original spelling on the printout"],
      prompts: [
        "I want a search for “creme” to find “Crème brûlée.” Describe how to match the words even if I skip the accent or use a capital letter.",
        "Try that idea with a search for “CRÈME.” My recipes are “Crème brûlée,” “Creme pudding” and “Caramel.” Which names should I see when I print the matches?",
      ],
      result: "Ignore accents and capital letters when you search. Print “Crème brûlée” and “Creme pudding” with their original spelling.",
    },
    friends: {
      title: "One spot left in pasta class",
      format: "tasks",
      items: ["Decide what to do when a group won’t fit", "Check who gets the last seat"],
      prompts: [
        "Nine of ten seats are taken. The cooking school handles requests in order and keeps each group together. Explain what to do if the next group is too big.",
        "Two friends ask for seats together. Then one person asks for a seat. Use the school’s rule to write a reply to each and say how many seats are left.",
      ],
      result: "Tell the pair “Sorry, we have just one seat left.” Tell the next person “You’re booked!” All ten seats are now taken.",
    },
    faq: [
      "Do I need a new invite each time I open Cursor?",
      "No. You can open the same list from a new chat with your account. A friend needs their own invite and sign-in, even if they’ve already used Add to Cursor.",
    ],
  },
  "hark-and-instinct": {
    lead: "mine",
    intro: "Ask Hark for short freezer labels and text the names to Instinct to see if they’re easy to tell apart. Copy your picks to the list yourself.",
    mine: {
      title: "Labels for my frozen sauces",
      format: "tasks",
      items: ["Shorten the names on the lids", "Check what I can read in the freezer"],
      prompts: [
        "My labels fit 12 letters and spaces. Shorten “roasted tomato sauce” and “roasted pepper sauce” to fit. Keep the word sauce on both.",
        "When I stack the jars, I can see only the first four letters on each lid. Which letters will I see? Put the flavor first if the two look alike.",
      ],
      result: "“Tomato sauce” and “Pepper sauce” fit. I’ll see “Toma” on one lid and “Pepp” on the other, even with the jars stacked.",
    },
    friends: {
      title: "Cookies for the neighbors",
      format: "research",
      items: ["How many boxes can we fill?", "Can we make a box for one more home?"],
      prompts: [
        "We baked 34 cookies. If we pack four in each gift box, how many full boxes can we give out and how many cookies will be left?",
        "We want to fill one more box with the same 34 cookies. What’s the most we can put in each box if all boxes get the same number of whole cookies? How many will be left?",
      ],
      result: "Eight boxes of four leave two cookies. For nine homes, pack three per box and save the seven extra cookies for the bakers.",
    },
    faq: [
      "Will texting Instinct change the number of cookies on our list?",
      "We haven’t confirmed that Instinct or Hark can open a private list. Text just the number of cookies, without names or addresses. Copy the answer back to the list yourself.",
    ],
  },
  "hermes-and-opencode": {
    lead: "mine",
    intro: "Put a sample receipt from Hermes Agent on your list. Ask OpenCode what the cashier should see if they scan a returned crate twice.",
    mine: {
      title: "Getting my crate deposit back",
      format: "tasks",
      items: ["Show the crate deposit on the receipt", "Check a second scan of the same crate"],
      prompts: [
        "I bought $18 of pears and paid a $4 deposit for the crate. Write a short receipt that shows the two charges and what I paid at checkout.",
        "The shop gives back the deposit when I return the crate. What should the cashier see if they scan my crate twice by mistake? Show the refund for each scan.",
      ],
      result: "The receipt shows $18 for pears and $4 for the crate, or $22 total. The first scan gives me $4 back. The second says “Already refunded” and pays nothing.",
    },
    friends: {
      title: "Soup club pantry shelves",
      format: "research",
      items: ["Which bags and cans go together?", "What names should we put on the shelves?"],
      prompts: [
        "We have a bag of dried garbanzos, a can of chickpeas and a bag of dry chickpeas. Garbanzos and chickpeas are the same bean. How should we sort them if we keep cans on a separate shelf?",
        "Write one label for each group you made. Use both names for the beans so cooks can follow a recipe that calls for either one.",
      ],
      result: "Both bags of dried beans go together. Label that shelf “Dried chickpeas or garbanzos” and the other “Canned chickpeas or garbanzos.”",
    },
    faq: [
      "How do I know if both apps can see my receipt?",
      "Ask OpenCode and Hermes Agent to give you the title of the crate task. If either app can’t open it, paste the sample prices into that app and add its answer to the list yourself.",
    ],
  },
  "chatgpt-and-grok-bot": {
    lead: "mine",
    intro: "Save a taco menu from ChatGPT on your list. If the corn doesn’t arrive, ask Grok Bot to update the menu with the topping you have on hand.",
    mine: {
      title: "Today’s taco board",
      format: "tasks",
      items: ["Write three short taco names", "Replace the missing corn"],
      prompts: [
        "Write a taco menu with one name per line. We serve beans with lime, squash with feta and mushrooms with corn. Use both ingredients and no more than four words per line.",
        "The corn didn’t arrive. Swap in pickled onions and rewrite only the taco name that changed. Keep it to four words or fewer.",
      ],
      result: "Keep “Beans and lime” and “Squash and feta.” Replace “Mushrooms and corn” with “Mushrooms with pickled onions.”",
    },
    friends: {
      title: "Refills at the picnic",
      format: "tasks",
      items: ["Label the two pitchers of lemon water", "Tell a friend how to refill each pitcher"],
      prompts: [
        "One pitcher has still lemon water and the other has sparkling lemon water. Give each a short label that puts the difference first in big letters.",
        "Use those labels to write a refill card. The still water is in a jug and the sparkling water is in cans. Keep each line under eight words.",
      ],
      result: "Label the pitchers “STILL lemon water” and “SPARKLING lemon water.” The card says “Refill STILL from the jug” and “Refill SPARKLING from cans.”",
    },
    faq: [
      "Why can’t Grok Bot see the menu I wrote in ChatGPT?",
      "Chats stay separate. Save the three taco names on the list first. If Grok Bot still can’t open it, paste the names into Grok Bot and copy the new line back to the list.",
    ],
  },
  "claude-and-mistral": {
    lead: "mine",
    intro: "Use Claude to put the recipes and page numbers from your cookbook on one list. Ask Mistral Vibe if readers can find both kinds of griddle cakes.",
    mine: {
      title: "Finding recipes in our cookbook",
      format: "tasks",
      items: ["List the corn cakes under both names", "Add the blueberry recipe"],
      prompts: [
        "“Skillet corn cakes” is on page 14. Some cooks call them griddle cakes. What should the index at the back of the book say under each name?",
        "Now add “Blueberry griddle cakes” on page 32. Rewrite the part under “Griddle cakes” so a reader can find either recipe.",
      ],
      result: "Keep “Skillet corn cakes, 14” under S. Under “Griddle cakes,” list “Blueberry, 32” and “Skillet corn, 14.”",
    },
    friends: {
      title: "Carrying pies to the bake sale",
      format: "shopping",
      items: ["A box that holds two pies side by side", "A mat that covers the bottom of the box"],
      prompts: [
        "We need to put two 10-inch pie tins in one row. One box measures 19 by 12 inches inside and the other measures 21 by 11 inches. Which fits both pies?",
        "The outside of our chosen box is an inch longer and an inch wider than the inside. What’s the smallest mat that fits under the whole box? Sizes are 21 by 12, 22 by 12 and 24 by 16 inches.",
      ],
      result: "Take the box that measures 21 by 11 inches inside. It holds both pies and measures 22 by 12 inches outside, so the 22 by 12 mat fits exactly.",
    },
    faq: [
      "Can I finish the cookbook if I don’t see Connectors in Mistral Vibe?",
      "Yes. Copy the public recipe titles and page numbers into Mistral Vibe, then add the revised index to the list beside the draft from Claude. A work account may need an admin to set up Connectors.",
    ],
  },
  "claude-code-and-cursor": {
    lead: "mine",
    intro: "Save the rice recipe from Claude Code on your list. Ask Cursor how much rice the recipe should show if you change dinner from five people to two.",
    mine: {
      title: "Rice for a smaller dinner",
      format: "tasks",
      items: ["Change the recipe from three servings to five", "Check the rice for two people"],
      prompts: [
        "My recipe uses ¾ cup of rice for three people. How much rice do I need per person, and what should the recipe show when I pick five servings?",
        "Now I’ve changed the recipe to two servings. Use the amount per person you found. How much rice should I see on the printed recipe?",
      ],
      result: "It’s ¼ cup per person. For five people the recipe should show 1¼ cups. When I change it to two, the printout should say ½ cup.",
    },
    friends: {
      title: "Opening recipes without a mouse",
      format: "tasks",
      items: ["Open the stew recipe with the keyboard", "Get back to the right recipe"],
      prompts: [
        "Pressing Tab moves through soup, stew and bread in that order. Enter opens a recipe. If I’m on soup, what keys should I press to open stew?",
        "When I close the recipe, I want to pick up where I left off. Which recipe should be selected? Which one should I reach if I press Tab once more?",
      ],
      result: "Press Tab to get to stew, then Enter to open it. When you close it, stew should still be selected. Press Tab again to reach bread.",
    },
    faq: [
      "Does my friend need my Claude Code settings to check the recipe in Cursor?",
      "No. Your friend can sign in through Cursor with their own account and check the amounts on the shared list. They’ll need separate access to try the recipe app itself.",
    ],
  },
  "claude-code-and-openclaw": {
    lead: "mine",
    intro: "Tell Claude Code when you want a reminder to buy flour. Save the plan on your list and ask OpenClaw if you’d get two alerts before you shop.",
    mine: {
      title: "Time to buy more flour",
      format: "tasks",
      items: ["Decide when I need a flour reminder", "Check what happens after I buy more"],
      prompts: [
        "I start with three bags of flour. I want my pantry app to remind me once when I have fewer than two bags left. Explain when it should be ready to remind me again.",
        "My flour goes from three bags to two, then one, then none. I stock up to four bags and later drop to one. At which points should I get a reminder?",
      ],
      result: "Remind me when I first get down to one bag. Skip the extra alert at zero. Once I have two or more bags again, the next drop to one should give me a fresh reminder.",
    },
    friends: {
      title: "Switching kitchen crews",
      format: "research",
      items: ["When will both crews be in the kitchen?", "Is 5:10 too late for a quick tour?"],
      prompts: [
        "The cooks work from 4 to 5:15 pm. The cleanup crew works from 5 to 6 pm. How much time do both crews have together, and when?",
        "The cooks need eight minutes to show the cleanup crew where things go. Can they start at 5:10? What’s the latest time they can begin and still finish together?",
      ],
      result: "Both crews are there from 5 to 5:15 pm. A tour at 5:10 would end at 5:18, three minutes late. Start by 5:07.",
    },
    faq: [
      "Will writing the flour rule in Claude Code make OpenClaw remind me?",
      "No. Sharing the list doesn’t turn on reminders. You can ask OpenClaw to check your plan using the number of bags in the pantry.",
    ],
  },
  "grok-and-zed": {
    lead: "mine",
    intro: "Save berry prices from Grok on a shared list. Use Zed Agent to check which berries shoppers should see first when blueberries sell out.",
    mine: {
      title: "Berries at the farm stand",
      format: "tasks",
      items: ["Put the berries we can sell first", "Sort the berries after a new delivery"],
      prompts: [
        "Blueberries cost $3 a basket but are sold out. We still have strawberries at $5 and blackberries at $4. List the cheapest berries we can sell first and sold-out fruit last.",
        "Blueberries are back at $4 a basket. Update the list from cheapest to most expensive. If two fruits cost the same, put their names in alphabetical order.",
      ],
      result: "Start with blackberries, then strawberries, then sold-out blueberries. After the delivery, show blackberries first, blueberries second and strawberries last.",
    },
    friends: {
      title: "Giving both bakers credit",
      format: "tasks",
      items: ["Thank the two bakers on the recipe page", "Fit both names on a muffin card"],
      prompts: [
        "Bea wrote the lemon loaf recipe. Ari turned it into muffins. Write one line that gives Bea credit first and tells readers what Ari changed.",
        "Make that line fit on a muffin card with room for 40 letters, spaces and punctuation. Keep both names in order and say who changed the recipe.",
      ],
      result: "Write “Bea created the lemon loaf and Ari turned it into muffins.” On the card, use “Recipe by Bea, adapted by Ari.”",
    },
    faq: [
      "Should I put my Grok sign-in details in the Authorization box in Zed?",
      "Leave Authorization blank so Zed can ask you to sign in. Grok uses its own Connectors page. If either app can’t save your changes, put the new berry prices on the list yourself.",
    ],
  },
  "claude-and-openclaw": {
    lead: "mine",
    intro: "Plan three soup dinners in Claude and save the hosts’ names on one list. When someone needs to switch nights, ask OpenClaw who else can host.",
    mine: {
      title: "Whose turn is soup night?",
      format: "research",
      items: ["Who can host each of our three dinners?", "Can the second host take the last night instead?"],
      prompts: [
        "Give each of us one dinner to host. Jo can do the first or second and prefers the first. Liv can do the first or third. Kit can do the second or third.",
        "The second host now needs the third night. Can the last two hosts trade? If they can’t, find a new plan that still gives everyone one night they can do.",
      ],
      result: "Start with Jo, then Kit, then Liv. Liv can’t take Kit’s second night. If Liv hosts first and Jo hosts second, Kit can take the last night.",
    },
    friends: {
      title: "Renting a cooler for the picnic",
      format: "research",
      items: ["Which cooler costs less once we return it?", "Which cooler can we pick up with $35?"],
      prompts: [
        "One cooler costs $14 to rent plus a $25 deposit. The other costs $19 plus a $10 deposit. Both shops give back the full deposit. How much would the cheaper one save us?",
        "We have $35 when we pick up the cooler. The shop wants the rental fee and the deposit then. Can we get the cheaper cooler? What about the other one?",
      ],
      result: "The $14 rental saves us $5 after the refund, but we’d need $39 at pickup. We can get the $19 cooler for $29 up front.",
    },
    faq: [
      "What if my friend and I use OpenClaw on the same computer?",
      "A shared copy of OpenClaw can use one sign-in for both of you. Set up separate accounts first. Check that the soup list opens under your own name, even if you already use it in Claude.",
    ],
  },
  "grok-bot-and-zed": {
    lead: "friends",
    intro: "Can’t read the price of the berries on your receipt? Save the numbers from Grok Bot on a shared list so a friend can double-check the total in Zed Agent.",
    mine: {
      title: "A Sunday off at the bakery",
      format: "tasks",
      items: ["Mark the bakery closed for one Sunday", "Check the hours for the following Sunday"],
      prompts: [
        "The bakery usually opens Sundays from 8 am to noon. It’s closed for a holiday on Sunday the 7th. What should the calendar show for that day?",
        "Show me both Sundays side by side so I can check the holiday change. We’re back to our regular hours on Sunday the 14th.",
      ],
      result: "Sunday the 7th should say “Closed for the holiday.” Sunday the 14th should say “Open 8 am to noon.”",
    },
    friends: {
      title: "Reading a smudged receipt",
      format: "research",
      items: ["How much did we pay for the berries?", "Should we add the card payment to the total?"],
      prompts: [
        "Our receipt shows $4 for pears and $6 for bread. The berry price is smudged. Those three items cost $17 in all, with no other charges. How much were the berries?",
        "The last line says “CARD 17.00.” Use the three prices to explain what that means and how much we’d count if we added that line too.",
      ],
      result: "The berries cost $7. The card line shows how we paid the $17. Adding it again would make it look like we spent $34.",
    },
    faq: [
      "Can my friend check the bakery hours if Grok Bot won’t sign in?",
      "Yes. Copy the hours from Grok Bot to your list. Your friend can read them in ShareList and paste the two dates and hours into Zed Agent if it can’t open the list either.",
    ],
  },
  "claude-code-and-github-copilot": {
    lead: "friends",
    intro: "Ask Claude Code to note which coffee tastes like almonds. A friend using GitHub Copilot in VS Code can check the note after you sort the list.",
    mine: {
      title: "Grocery names on my order form",
      format: "tasks",
      items: ["Keep the whole peach label together", "Check a second label with a comma"],
      prompts: [
        "My order form has a column for the item and another for how many to buy. Where should I put “Peaches, sliced” and the number 3? Keep the name as it appears on the can.",
        "Add 2 jars labeled “Jam, strawberry” to the order. Show both rows so I can check that the name stays in one column and the number of cans or jars goes in the other.",
      ],
      result: "The first row has “Peaches, sliced” in the item column and 3 in the count column. The next has “Jam, strawberry” and 2. Both commas stay in the item names.",
    },
    friends: {
      title: "Coffee tasting notes",
      format: "tasks",
      items: ["Keep the tasting note with the right coffee", "Check the note when the order changes"],
      prompts: [
        "My coffees are Dawn, Ridge and Lake, in that order. Ridge tastes like toasted almonds. Should I put that note on the second row or tie it to the coffee’s name? I’ll sort the list later.",
        "Move Lake to the top and keep Dawn before Ridge. Which coffee is second now? Explain where the almond note should go and what would happen if it stayed on the second row.",
      ],
      result: "Keep the note with Ridge. When Lake moves to the top, Dawn is second and Ridge is third. Leaving the note on row two would give Dawn the almond flavor by mistake.",
    },
    faq: [
      "Can my friend check my coffee notes without opening my Claude Code project?",
      "Yes. Put the three coffee names and the note on the list for your friend to check in VS Code. If GitHub Copilot can’t read the list, they can paste the example into their own chat.",
    ],
  },
} satisfies PairBatch;
