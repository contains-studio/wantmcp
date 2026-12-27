import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "claude-and-goose": {
    intro: "Save a recipe edit from Claude on a shared list. Give Goose the revised steps to check whether a cook can follow them without guessing.",
    mine: {
      title: "The missing spoonful of pesto",
      format: "tasks",
      items: ["Fix the pasta instructions", "Check the smaller batch"],
      prompts: [
        "Rewrite “toss in all the pesto, then spoon some on top.” There are 6 tablespoons in the jar and the topping needs 2 of them.",
        "Halve the revised recipe. Write the two amounts in the order a cook should handle them so there’s still a topping.",
      ],
      result: "For the full batch, reserve 2 tablespoons and toss the pasta with 4. For half a batch, set aside 1 tablespoon first and toss with 2.",
    },
    friends: {
      title: "Peach stand pickup",
      format: "research",
      items: ["Which farm stand fits our bike ride?", "Can a friend collect the peaches instead?"],
      prompts: [
        "Compare a 9 to 10 a.m. pickup at Elm with a 10 to 11 a.m. pickup at Oak. We leave at 9:40 a.m. and need 25 minutes to reach either stand.",
        "Read the selected stand’s rule, “Anyone with the order number may collect.” Work out what to give a friend and when to meet the seller.",
      ],
      result: "We reach Oak at 10:05 a.m., five minutes after Elm closes. A friend can take the order number to Oak between 10 and 11.",
    },
    faq: [
      "Why can Claude see the recipe while Goose only shows an extension?",
      "A Claude connector and a Goose extension sign in separately. Look for remote sign-in in Goose Desktop. If it’s unavailable, give Goose just the recipe text and add the checked amounts yourself.",
    ],
  },
  "copilot-studio-and-wabi": {
    intro: "Use a shared list to review a farm box reply from Copilot Studio. A friend using Wabi can check the wording against the grower’s swap rules.",
    mine: {
      title: "Farm box substitutions",
      format: "tasks",
      items: ["Draft the swap reply", "Handle a late request"],
      prompts: [
        "Draft a one-sentence reply for a produce box. Customers can swap one vegetable through Tuesday. The grower confirms availability on Wednesday.",
        "Adapt the reply for a Thursday request to exchange carrots for beets. Offer the next box as an option without promising beets.",
      ],
      result: "The standard reply allows one swap through Tuesday. For Thursday, use “Swaps have closed for this box. Request beets for next week by Tuesday and the grower will confirm availability Wednesday.”",
    },
    friends: {
      title: "Lemonade counter supplies",
      format: "shopping",
      items: ["Cups for 60 pours", "Lids that fit those cups"],
      prompts: [
        "Cover 60 drinks with the fewest spare cups. Rim A cups come in packs of 30 for $4 and rim B cups in packs of 50 for $5.",
        "Match lids to the chosen rim. Packs of 20 lids cost $2 for rim A or $1.50 for rim B. Total the cups and lids together.",
      ],
      result: "Two packs of rim A cups leave no extras. Three packs of matching lids add $6 to the $8 cup order, for a $14 supply run.",
    },
    faq: [
      "Does a Wabi sign-in cover a Copilot Studio agent?",
      "No. Check the agent’s Tools in Copilot Studio for Model Context Protocol and OAuth discovery. If you can’t tell whose account it uses, keep the box list disconnected and enter the reply by hand.",
    ],
  },
  "codex-and-hermes": {
    intro: "Keep a tricky recipe line and its expected reading on one list. Ask Codex to outline the import rule and Hermes Agent to challenge it with a second line.",
    mine: {
      title: "Recipe import without lost fractions",
      format: "tasks",
      items: ["Separate an amount from a package size", "Preserve a range in the same field"],
      prompts: [
        "Parse “1½ cups oats” and “1 bag oats (16 oz)” into quantity, unit and ingredient. Preserve package details without adding them to the quantity.",
        "Apply the same fields to “2 to 3 cups oats.” Suggest how the importer can keep both endpoints without inventing a single amount.",
      ],
      result: "The first line means 1.5 cups. The next means one bag with a 16 oz note. The range needs a minimum of 2 and a maximum of 3 cups.",
    },
    friends: {
      title: "Bread run before book club",
      format: "research",
      items: ["Who can pick up the bread on time?", "Where should we meet for the handoff?"],
      prompts: [
        "Find who can reach the bakery by 5:30 p.m. One rider leaves at 5:05 with a 15-minute ride. The other leaves at 5:15 and needs 20 minutes.",
        "Allow five minutes at the counter after the first rider arrives. Compare a 12-minute ride to the library and an 18-minute ride to the park for a 5:40 meeting.",
      ],
      result: "The first rider reaches the bakery at 5:20 and the library at 5:37. Meeting at the park would put the handoff three minutes late.",
    },
    faq: [
      "Which browser should I use when the two terminals ask me to sign in?",
      "Open the Codex and Hermes Agent authorization links in your own browser profile. Check the selected list each time. If Hermes Agent can’t sign in, copy the sample recipe line into your session for review.",
    ],
  },
  "grok-bot-and-wabi": {
    intro: "Turn a packing idea from Grok Bot into a list a friend can open alongside Wabi. Match each jar to a label before buying supplies for the spice swap.",
    mine: {
      title: "Spice swap jars",
      format: "shopping",
      items: ["Nine matching spice jars", "Write-on labels for the lids"],
      prompts: [
        "Price whole sets of jars for nine spices. Six jars with 2-inch lids cost $8 and nine with 1½-inch lids cost $13. Pick the cheaper route.",
        "Find a label that leaves a quarter inch clear on each side of the chosen lid. Compare round labels 1 inch and 1¼ inches across.",
      ],
      result: "The nine-jar box costs $13 and saves $3. A centered 1-inch label leaves a quarter inch of the smaller lid showing on each side.",
    },
    friends: {
      title: "Rain plan for the picnic",
      format: "tasks",
      items: ["Write the wet-weather meeting note", "Make a sign for late arrivals"],
      prompts: [
        "Write two short lines for a picnic at noon on the east lawn. If it rains, the group meets under the north pavilion at the same time.",
        "Assume it’s raining. Turn the note into a sign for the empty lawn in ten words or fewer. Keep the time and the exact destination.",
      ],
      result: "The invitation reads “Picnic at noon on the east lawn. If it rains, meet at noon under the north pavilion.” The lawn sign reads “Picnic moved to the north pavilion at noon.”",
    },
    faq: [
      "Should I paste a Wabi key into Grok Bot’s desktop connector?",
      "No. Leave Wabi’s optional key field blank to use its sign-in flow. In Grok Bot, try Remote HTTPS under Connect apps and record your jar choice yourself if posting is unavailable.",
    ],
  },
  "chatgpt-and-openclaw": {
    intro: "Put a dinner plan from ChatGPT on your list. Ask OpenClaw to work through a change in head count so the grocery run still covers tomorrow’s lunch.",
    mine: {
      title: "Tacos tonight, bowls tomorrow",
      format: "research",
      items: ["How much filling should I make?", "What changes if two more people join dinner?"],
      prompts: [
        "Plan for three diners eating two tacos each and two lunch bowls. Each taco uses a quarter cup of beans and each bowl uses half a cup.",
        "Keep both lunches and the same portions. Add two diners, then check the total against three cans that each yield 1½ cups of beans.",
      ],
      result: "Dinner and lunch first need 2½ cups. The extra diners bring it to 3½ cups, leaving 1 cup from the three cans.",
    },
    friends: {
      title: "Blind jam tasting",
      format: "tasks",
      items: ["Assign codes to the three jams", "Balance the order of the samples"],
      prompts: [
        "Give plum, fig and apricot the letters A through C in reverse alphabetical order by fruit. Write a private guide for the friend serving samples.",
        "Make a card using just the letters. Plan three tasting orders so each jam appears first, second and third exactly once across the group.",
      ],
      result: "The host gets A for plum, B for fig and C for apricot. The tasters get ABC, BCA and CAB, with no flavor names on their cards.",
    },
    faq: [
      "Do tasters need access to our ChatGPT or OpenClaw sessions?",
      "No. Keep the flavor guide on the organizers’ list and hand out just the letter cards. If both organizers share an OpenClaw installation, set up separate sign-ins before connecting.",
    ],
  },
  "goose-and-hark": {
    intro: "Write a public menu question in Hark and add your answer to the list by hand. Use Goose to check what happens when two orders look almost identical.",
    mine: {
      title: "Two kinds of toast",
      format: "tasks",
      items: ["Clarify the breakfast menu", "Check an ambiguous order"],
      prompts: [
        "Rename two items both called “toast.” One is two slices of sourdough with butter. The other is a single slice with mushrooms. Keep each name under five words.",
        "Read the order “two toasts, one plain” against the new names. Write a single follow-up question that confirms both items and the number of slices.",
      ],
      result: "Use “Buttered sourdough pair” and “Mushroom toast.” Ask “Do you mean two buttered slices and one mushroom toast, three slices in all?”",
    },
    friends: {
      title: "Cooking club apron bins",
      format: "research",
      items: ["Which bin labels would keep sizes distinct?", "Where does an apron with a faded tag go?"],
      prompts: [
        "Suggest short bin names for adult small, adult large and youth large aprons. Keep the age group legible even when only the first word shows.",
        "Use the bin scheme to place an apron marked only “large.” Explain what is missing and name a temporary bin for a helper sorting returns.",
      ],
      result: "The bins read Adult small, Adult large and Youth large. A faded “large” tag could fit either group, so it goes in Check size.",
    },
    faq: [
      "Can Hark read a menu I saved through Goose?",
      "ShareList hasn’t verified a custom server screen in Hark. Give Hark just the public menu text and enter the revision yourself. Check the Goose Desktop extension separately before asking it to save an order.",
    ],
  },
  "perplexity-and-wabi": {
    intro: "Save a market rule you checked in Perplexity on the list. A friend with Wabi can compare that rule with the checkout note before committing to a pickup.",
    mine: {
      title: "Saturday produce box cutoff",
      format: "research",
      items: ["Which deadline applies to a Saturday box?", "Can I still change the contents on Friday?"],
      prompts: [
        "Compare the banner “Orders close Friday” with the pickup table “Saturday boxes close Thursday at noon. Sunday boxes close Friday.” Quote the line that applies.",
        "Review the separate note “Existing orders may change pickup names until Friday.” Decide whether this also allows a swap from squash to carrots.",
      ],
      result: "The Saturday order closes Thursday at noon. Friday’s exception covers the pickup name. A vegetable swap still needs the seller’s confirmation.",
    },
    friends: {
      title: "Lunch boxes for the train",
      format: "shopping",
      items: ["A lunch box that fits the day bag", "A sauce cup for the inside compartment"],
      prompts: [
        "Choose between a 9 by 6 inch box with a 2-inch compartment and an 8 by 5 inch box with a 1¾-inch compartment. The bag opening is 8½ by 6 inches.",
        "Compare a $3 cup measuring 1½ inches across including its lid with a $2 cup measuring 1⅞ inches. Find the cheaper one that fits inside the selected box.",
      ],
      result: "The 8 by 5 inch box slips into the bag. Only the $3 cup fits its 1¾-inch compartment with the lid on.",
    },
    faq: [
      "What should a friend using Wabi see beside a Perplexity citation?",
      "Include the quoted deadline and the pickup day, so your friend can check the source in context. If the Perplexity remote connector can’t post, add those details in ShareList yourself.",
    ],
  },
  "cursor-and-cursor": {
    intro: "Use a ShareList task to carry a recipe search rule into a second Cursor session. A friend can check the same examples from their own editor.",
    mine: {
      title: "Recipe search with accents",
      format: "tasks",
      items: ["Define matching for recipe titles", "Protect the printed recipe name"],
      prompts: [
        "Design a case-insensitive search for “creme” that also matches “Crème brûlée.” Explain which text to normalize and which version to store.",
        "Use that rule on “CRÈME” and the titles “Crème brûlée,” “Creme pudding” and “Caramel.” Give the exact names that should appear on the print page.",
      ],
      result: "Normalize a copy for matching. The print page should show “Crème brûlée” and “Creme pudding” with the original accents and capitalization intact.",
    },
    friends: {
      title: "Last seat in pasta class",
      format: "tasks",
      items: ["Describe the final-seat rule", "Check a pair and a solo booking"],
      prompts: [
        "Define booking rules for a 10-seat pasta class with nine confirmed seats. Process parties in arrival order and give each party all its requested seats or none.",
        "Trace a request for two seats followed immediately by one for a single seat. Give each party a clear message and state the final count.",
      ],
      result: "The pair sees “Only one seat left” and reserves nothing. The solo cook sees “One seat confirmed” and brings the class to ten.",
    },
    faq: [
      "Do two Cursor sessions need two ShareList invitations?",
      "For your own sessions, check that both can see the same task under your account. A friend needs a separate invitation and their own sign-in. The Add to Cursor link only starts server setup.",
    ],
  },
  "hark-and-instinct": {
    intro: "Use Hark for a short label idea and text Instinct a public example to check. Type the wording you choose into the shared list for the kitchen crew.",
    mine: {
      title: "Tiny freezer labels",
      format: "tasks",
      items: ["Shorten the two sauce names", "Make the labels easy to tell apart"],
      prompts: [
        "Fit “roasted tomato sauce” and “roasted pepper sauce” on separate labels of 12 characters each. Keep the word sauce.",
        "Check the labels with only the first four letters showing. Suggest an order for the words that keeps the flavors distinct.",
      ],
      result: "“Tomato sauce” and “Pepper sauce” each take 12 characters. Even with only “Toma” and “Pepp” visible, the two jars are easy to distinguish.",
    },
    friends: {
      title: "Boxing cookies for the block",
      format: "research",
      items: ["How many full boxes can we give out?", "Can we include one more neighbor?"],
      prompts: [
        "Divide 34 cookies into gift boxes of four. Count full boxes and loose cookies.",
        "Use the same cookies to reach one more home with equal whole-cookie portions. Maximize the cookies per home and count the extras.",
      ],
      result: "Eight boxes of four leave two cookies. To reach nine homes, give each three cookies and keep seven for the helpers.",
    },
    faq: [
      "Can we update the cookie count by texting Instinct?",
      "Text Instinct the count without any recipient details, then enter the answer in ShareList by hand. Do the same with Hark. Neither private connection has been verified.",
    ],
  },
  "hermes-and-opencode": {
    intro: "Keep a sample market receipt on a shared list. Ask Hermes Agent to trace a crate deposit and OpenCode to spot a duplicate refund.",
    mine: {
      title: "Returnable crate receipts",
      format: "tasks",
      items: ["Separate produce from the crate deposit", "Guard against a second refund"],
      prompts: [
        "Sketch receipt lines for $18 of pears and a refundable $4 crate. Show what the shopper pays now and what counts as produce sales.",
        "Trace two return scans for the same crate number on that receipt. Limit refunds to the deposit paid and describe the message on the second scan.",
      ],
      result: "The shopper pays $22. Produce sales stay at $18, the first return gives back $4 and the second scan shows “Deposit already returned.”",
    },
    friends: {
      title: "Soup club pantry names",
      format: "research",
      items: ["Which entries describe the same ingredient?", "Which name should appear on the shelf?"],
      prompts: [
        "Use the club’s glossary, where garbanzo means chickpea. Group “dried garbanzos,” “canned chickpeas” and “dry chickpeas” by storage form.",
        "Turn the groups into two shelf labels. Begin with the storage form and include both names so a helper using either recipe can find the right bin.",
      ],
      result: "Dried garbanzos and dry chickpeas share a bin. The labels read “Dry chickpeas (garbanzos)” and “Canned chickpeas (garbanzos).”",
    },
    faq: [
      "How do I tell which terminal can reach the crate task?",
      "Check OpenCode with opencode mcp list. In Hermes Agent, look for the OAuth link and review the account in your browser. Ask each session for the task title before relying on either to write.",
    ],
  },
  "chatgpt-and-grok-bot": {
    intro: "Put a menu draft from ChatGPT on a shared list. Give Grok Bot a delivery change so a friend knows which taco description to update before printing.",
    mine: {
      title: "Three tacos on the chalkboard",
      format: "tasks",
      items: ["Write short menu lines for three tacos", "Correct the menu after a delivery change"],
      prompts: [
        "Name three tacos in four words each or fewer. Pair beans with lime, squash with feta and mushrooms with corn. Include both ingredients on each line.",
        "Revise only the affected menu line. The corn delivery fell through and the kitchen can offer pickled onions in its place. Keep the word limit.",
      ],
      result: "“Bean and lime” and “Squash and feta” stay on the board. The third line becomes “Mushrooms with pickled onions.”",
    },
    friends: {
      title: "Picnic drink dispensers",
      format: "tasks",
      items: ["Name the drinks without relying on color", "Write the refill instructions"],
      prompts: [
        "Label two similar pitchers for a table. One has still lemon water and the other has sparkling lemon water. Put the difference first in large type.",
        "Use those labels in a note for a volunteer. The still refill is in a jug and the sparkling refill is in cans. Keep each instruction under eight words.",
      ],
      result: "The labels start with STILL and SPARKLING. The refill card reads “STILL lemon water from the jug” and “SPARKLING lemon water from cans.”",
    },
    faq: [
      "Where should I look if Grok Bot can’t find my ChatGPT menu?",
      "Save the menu lines on the task first. Check Connect apps in Grok Bot on desktop, where custom connectors use Remote HTTPS. If sign-in fails, paste the public wording and enter the correction yourself.",
    ],
  },
  "claude-and-mistral": {
    intro: "Use Claude to draft a cookbook index and Mistral Vibe to try a reader’s search. Keep the recipe title and alternate names together on the list.",
    mine: {
      title: "A neighborhood cookbook index",
      format: "tasks",
      items: ["Cross-reference two names for one recipe", "Keep a similar title separate"],
      prompts: [
        "Index “Skillet corn cakes” on page 14 for readers who also call this dish “griddle cakes.” Keep the printed title as the main entry.",
        "Add “Blueberry griddle cakes” from page 32. Adjust the alternate entry so a search for griddle cakes leads readers to both dishes.",
      ],
      result: "The corn cakes keep their page 14 entry. Under Griddle cakes, readers get two choices, blueberry on page 32 and skillet corn on page 14.",
    },
    friends: {
      title: "Pie carriers for the bake sale",
      format: "shopping",
      items: ["A carrier for two pie tins", "A mat under the carrier"],
      prompts: [
        "Choose a rectangular carrier for two 10-inch tins side by side in one straight row. Compare inside dimensions of 19 by 12 inches and 21 by 11 inches.",
        "Add an inch each to the carrier’s inside length and width. Pick the smallest mat that covers the base from 21 by 12, 22 by 12 and 24 by 16 inches.",
      ],
      result: "The longer carrier fits both tins in one row. Its base measures 22 by 12 inches, so the middle mat covers it exactly.",
    },
    faq: [
      "Can I finish the index if my Mistral Vibe workspace hides Connectors?",
      "Yes. Ask your admin about the Vibe Work web connector, or give Mistral Vibe just the public titles and page numbers. Type the checked cross-reference into the task beside the Claude draft.",
    ],
  },
  "claude-code-and-cursor": {
    intro: "Save a recipe scaling bug on a ShareList task. Use Claude Code to propose a fix and Cursor to check what the printed card should say after two edits.",
    mine: {
      title: "Recipe card portion controls",
      format: "tasks",
      items: ["Scale from the original recipe", "Check a second serving change"],
      prompts: [
        "Describe how a serving control should scale ¾ cup of rice for three people to five servings. Keep the original amount available for later changes.",
        "Now switch from five servings to two. Predict the displayed amount and explain what would go wrong if the five-serving amount were treated as the original.",
      ],
      result: "Five portions need 1¼ cups and two need ½ cup. Reusing 1¼ cups as the three-person base would incorrectly show ⅚ cup for two.",
    },
    friends: {
      title: "Recipe box keyboard review",
      format: "tasks",
      items: ["Set a keyboard rule for opening a recipe", "Check where focus lands after closing"],
      prompts: [
        "Write a keyboard walkthrough for cards in tab order, soup, stew and bread. Start on soup. Opening stew should put focus on its heading.",
        "Continue the walkthrough after someone closes the recipe. The list still has the same three cards. Name the return target and the next card in tab order.",
      ],
      result: "Press Tab from soup to reach stew and Enter to open it with focus on the heading. Closing the recipe should return focus to stew, with bread next when the reviewer presses Tab.",
    },
    faq: [
      "Should I share my Claude Code settings file with the person testing the recipe box in Cursor?",
      "No. Check ShareList with /mcp in Claude Code. In Cursor, review the server address on the install screen and sign in separately to use the same recipe task.",
    ],
  },
  "claude-code-and-openclaw": {
    intro: "Put a pantry rule and stock counts on one list. Use Claude Code to outline when to reorder and OpenClaw to check for repeat warnings.",
    mine: {
      title: "Flour bin reminders",
      format: "tasks",
      items: ["Specify the flour reminder threshold", "Trace a restock and a second dip"],
      prompts: [
        "Draft a pantry app rule that warns once when flour drops below two bags. It should wait for stock to recover before warning again. Start with three bags.",
        "Apply the rule to successive counts of 2, 1, 0, 4 and 1 bags. Identify the readings that deserve a warning and the one that resets it.",
      ],
      result: "The second and fifth readings trigger warnings. Reaching zero adds no new warning, and the delivery that raises stock to four resets the rule.",
    },
    friends: {
      title: "Staggered kitchen shifts",
      format: "research",
      items: ["When does the prep crew overlap with cleanup?", "Can we move the handoff ten minutes later?"],
      prompts: [
        "Find the shared window for a prep crew working 4 to 5:15 p.m. and a cleanup crew arriving at 5 p.m. Assume cleanup stays until 6.",
        "Allow eight minutes to walk through the kitchen. Check a start ten minutes after the overlap begins, then find the latest workable start.",
      ],
      result: "The crews overlap for 15 minutes. A 5:10 start runs three minutes over, so the walk-through must begin by 5:07 p.m.",
    },
    faq: [
      "Will adding the pantry rule in Claude Code start an OpenClaw reminder?",
      "No. The task describes a pantry app you’re designing. OpenClaw needs its own connection under Settings and MCP, plus a separate request to review the sample counts.",
    ],
  },
  "grok-and-zed": {
    intro: "Turn a market stall idea from Grok into a short list of display rules. Give Zed Agent a sold-out example to check where each basket belongs on screen.",
    mine: {
      title: "Sorting the berry stand",
      format: "tasks",
      items: ["Put available fruit first", "Resolve a tie after restocking"],
      prompts: [
        "List available baskets first, cheapest first within each group. Blueberries are sold out at $3. Strawberries cost $5 and blackberries cost $4, both in stock.",
        "Reorder the baskets after blueberries return at $4. Break equal-price ties alphabetically and keep all three names visible.",
      ],
      result: "Blackberries lead, followed by strawberries and sold-out blueberries. After restocking, blackberries still lead, with blueberries second and strawberries third.",
    },
    friends: {
      title: "Recipe credits for the club",
      format: "tasks",
      items: ["Draft a two-person recipe credit", "Check the compact page byline"],
      prompts: [
        "Credit Bea for the original lemon loaf and Ari for adapting it to muffins. Keep the original cook first and make both roles clear.",
        "Shorten that credit to 40 characters or fewer for a narrow card. Preserve the order, the names and the distinction between recipe and adaptation.",
      ],
      result: "The page reads “Original lemon loaf by Bea, adapted for muffins by Ari.” The narrow card reads “Recipe by Bea, adapted by Ari.”",
    },
    faq: [
      "Should I fill in Zed’s Authorization field with my Grok sign-in?",
      "No. Leave Authorization empty when adding the remote server in Zed so it can request OAuth. Check Grok’s web Connectors separately and enter the basket order yourself if either app can’t post.",
    ],
  },
  "claude-and-openclaw": {
    intro: "Save a cooking club rotation from Claude on the list. Use the same names and rules in OpenClaw to check who can cover a missed turn without a repeat.",
    mine: {
      title: "Soup club host rotation",
      format: "research",
      items: ["Who can host the first three dinners?", "Can we swap the second and third hosts?"],
      prompts: [
        "Plan three dinners with no repeat hosts. Jo can host the first or second and prefers the first. Liv can do the first or third, Kit the second or third.",
        "Check a request from the second host to trade with the third. If a direct swap fails, rearrange all three hosts so the requester gets the third dinner.",
      ],
      result: "Jo hosts first, Kit second and Liv third. Liv can’t take Kit’s second dinner. A three-way trade works if Liv takes the first, Jo the second and Kit the third.",
    },
    friends: {
      title: "Picnic cooler rental",
      format: "research",
      items: ["Which quote costs less after the refund?", "Can we cover pickup with $35?"],
      prompts: [
        "Compare a $14 cooler with a $25 refundable deposit against a $19 cooler with a $10 refundable deposit. Assume both deposits come back in full.",
        "Recheck the cheaper rental against a $35 pickup budget. Include the deposit due at pickup and find an option that works without borrowing.",
      ],
      result: "The $14 cooler saves $5 overall but needs $39 at pickup. The $19 rental needs just $29 up front and fits the budget.",
    },
    faq: [
      "Could someone else’s OpenClaw session use my cooking club sign-in?",
      "A shared OpenClaw setup can reuse one sign-in. Configure separate accounts or installations, then check the list title in each session. Keep your Claude connector tied to your own account.",
    ],
  },
  "grok-bot-and-zed": {
    intro: "Keep bakery hours on a list so Grok Bot and Zed Agent can work from the same dates. A friend can flag an exception before you publish the calendar.",
    mine: {
      title: "Bakery holiday calendar",
      format: "tasks",
      items: ["Define the holiday exception", "Preview the next two Sundays"],
      prompts: [
        "Write a calendar rule for a bakery normally open Sundays from 8 a.m. to noon. A dated closure takes priority over weekly hours, even when entered earlier.",
        "Use two consecutive Sundays, the 7th and 14th. A closure covers the 7th only. Draft what the customer should see beside each date.",
      ],
      result: "The dated closure wins on the 7th, which displays “Closed.” The 14th returns to the usual 8 a.m. to noon hours.",
    },
    friends: {
      title: "A smudged market receipt",
      format: "research",
      items: ["Which amount belongs to the berries?", "Should we count the last line as another item?"],
      prompts: [
        "Reconcile a receipt for pears at $4, berries with a smudged price and bread at $6. The three items total $17 with no other charges.",
        "Read the final line “CARD 17.00” against the item total. Explain how to classify it and what the total would look like if we counted it twice.",
      ],
      result: "The berries account for $7. CARD records the $17 payment, so adding it to the groceries would double the total to $34.",
    },
    faq: [
      "How can we compare the calendar if Grok Bot never offers sign-in?",
      "Give Grok Bot the two public dates and write its proposed hours on the task yourself. A friend can use those dates in Zed Agent even if its remote server connection is also unavailable.",
    ],
  },
  "claude-code-and-github-copilot": {
    intro: "Put a grocery export example on one list for Claude Code and GitHub Copilot in VS Code. A friend can review the saved rows without opening your project.",
    mine: {
      title: "Grocery export with commas",
      format: "tasks",
      items: ["Keep a product name in one CSV field", "Check a quote inside the name"],
      prompts: [
        "Write one CSV row for the name “Peaches, sliced” and quantity 3. Enclose names containing commas in double quotes. Leave the quantity unquoted.",
        "Write a row for 2 jars of Jam “Gold” using straight quotes around Gold in the data. Quote the product field and double any quotes inside it.",
      ],
      result: "The peaches row has two fields despite the comma. In the jam row, each quote around Gold is doubled inside the name field, and 2 stays in the quantity column.",
    },
    friends: {
      title: "Tasting notes after a reorder",
      format: "tasks",
      items: ["Attach a note to the correct coffee", "Remove the first row and recheck the note"],
      prompts: [
        "Compare saving a note by row number versus a stable coffee ID. The rows are Dawn, Ridge and Lake. The second coffee gets the note “toasted almond.”",
        "Move Lake to the top, keeping the other two in order. Then remove Lake. Identify which coffee has the note at each step under both approaches.",
      ],
      result: "The stable ID keeps the note on Ridge throughout. A fixed second-row note jumps to Dawn when Lake moves up and returns to Ridge only after Lake is removed.",
    },
    faq: [
      "Does a friend using GitHub Copilot need my Claude Code settings?",
      "No. A friend can add the HTTP server in their own VS Code configuration, review trust and sign in if offered. Share the sample export on the task and leave personal configuration out of the project.",
    ],
  },
} satisfies PairBatch;
