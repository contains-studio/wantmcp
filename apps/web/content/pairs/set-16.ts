import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "devin-and-wabi": {
    lead: "friends",
    intro: "Making zippered bags for the craft fair? Put the zipper price from Devin Desktop on your shared list. A friend can open it in Wabi and pick the lining.",
    mine: {
      title: "Tags for the pottery table",
      format: "tasks",
      items: ["Fit the bowl name on two lines", "Leave space for the potter’s name"],
      prompts: [
        "Put “Blue cereal bowl” on a tag with two lines. Each line fits 12 letters and spaces. Keep each word whole.",
        "Now the potter wants “Made by Jo” on the second line. Shorten the bowl name so it fits on the first line. Keep the color.",
      ],
      result: "Put “Blue” above “cereal bowl” on the tag. To give Jo credit, print “Blue bowl” on the first line and “Made by Jo” below it.",
    },
    friends: {
      title: "Supplies for two zipper bags",
      format: "shopping",
      items: ["Two navy zippers", "Striped fabric for the lining"],
      prompts: [
        "We need two navy zippers for our bags. They cost $3 each or $8 for four. Pick the cheaper way to get two and tell me what’s left of our $11.",
        "Can we cover both linings with the money left? Each needs a 20 by 30 cm piece. We can buy one 40 by 30 cm piece for $5 or two ready-cut pieces for $3 each.",
      ],
      result: "Two single zippers cost $6. Spend the last $5 on the big piece of fabric and cut it in half. That gives us a lining for each bag.",
    },
    faq: ["Does my friend need a key from Devin Desktop to see our prices in Wabi?", "No. Once your friend joins the list, they can leave the key blank in Wabi’s Custom MCP screen and tap Continue to sign in. If Devin Desktop can’t save the zipper price, type it into ShareList yourself."],
  },
  "cursor-and-jetbrains": {
    lead: "mine",
    intro: "Save a sewing measurement from Cursor on a shared list. Check it in JetBrains AI Assistant and paste the answer back before you cut the fabric.",
    mine: {
      title: "Two ways to write inches",
      format: "tasks",
      items: ["Check the two hem widths", "Fix a missing mark on the pattern"],
      prompts: [
        "My sewing pattern says to fold up 1 1/2 inches. The video says 1.5 inches. Tell me if that’s the same fold and write it in words.",
        "The printed copy says 11/2 inches because a space is missing. Show where to put the space and write a clearer label for the fold.",
      ],
      result: "Both call for a fold of one and a half inches. Put a space after the first 1 in “11/2” or print “Fold up 1.5 inches” to make it easy to read.",
    },
    friends: {
      title: "Printing a weaving pattern",
      format: "research",
      items: ["Which stripes look the same in black and white?", "How can we tell the gray stripes apart?"],
      prompts: [
        "Our scarf has red, cream and green stripes, from left to right. Red and green both print gray, and cream prints white. Which stripes could we mix up?",
        "Use the first letter of each color to label just the stripes that look alike. Tell my friend what to write on the left and right stripes.",
      ],
      result: "The two outside stripes both look gray. Write R on the left for red and G on the right for green. The white stripe in the middle is cream.",
    },
    faq: ["Can I use the Cursor install link to add ShareList to JetBrains AI Assistant?", "That link opens Cursor. We couldn’t confirm access to private lists in JetBrains AI Assistant. Paste just the sample measurements there, then copy the answer into the task yourself."],
  },
  "devin-and-hermes": {
    lead: "mine",
    intro: "Who gets the sewing machine if someone cancels? Save the signup order from Devin Desktop on one list and work out who’s next with Hermes Agent.",
    mine: {
      title: "A turn at the sewing machine",
      format: "tasks",
      items: ["Find out who gets the machine first", "Update the line after two people drop out"],
      prompts: [
        "Our club has one sewing machine free on Saturday. Bea signed up first, then Ana, then Cal. Give the spot to the first person and put the rest in line.",
        "Ana takes her name off the list. Later, Bea cancels. Tell me who gets Saturday’s spot after each change and who’s still waiting.",
      ],
      result: "Bea gets Saturday, with Ana and Cal in line. When Ana drops out, Cal is next. Once Bea cancels, Cal gets the machine and no one is left waiting.",
    },
    friends: {
      title: "A missing stripe in a scarf",
      format: "research",
      items: ["What color goes in the faded row?", "Where did the stripes get out of order?"],
      prompts: [
        "Three rows repeat down a scarf. The first three are gold, blue, blue. The next three are gold, a faded row, then blue. What color should we use for the faded row?",
        "My friend’s next three rows are blue, gold, blue. Which two rows should we swap to match the scarf?",
      ],
      result: "Fill the faded row with blue. Swap the first two rows in your friend’s section so it goes gold, blue, blue like the rest of the scarf.",
    },
    faq: ["If I sign in through Hermes Agent, can Devin Desktop see who’s waiting?", "Devin Desktop needs its own sign-in. In Devin Local, open Customize, then MCPs and This computer. If either app can’t open the list, add the signup order in ShareList yourself."],
  },
  "grok-bot-and-kiro": {
    lead: "friends",
    intro: "Draft a studio cleanup note in Grok Bot. Put it on a shared list so a friend can use Kiro to spell out which basket to empty.",
    mine: {
      title: "Searching for a pearl button",
      format: "tasks",
      items: ["Help shoppers find both names", "Check which items turn up"],
      prompts: [
        "Our shop calls the same button finish “pearl” and “mother of pearl.” Write a rule that helps shoppers find either name while keeping buttons and beads separate.",
        "Use that rule for a search for “pearl button.” We sell a mother of pearl button, a pearl bead and a brass button. Which should show up and why?",
      ],
      result: "Show just the mother of pearl button. “Pearl” matches its finish, and the shopper wants a button. Skip the bead and the button made of brass.",
    },
    friends: {
      title: "Two baskets on one shelf",
      format: "tasks",
      items: ["Write a reminder for shelf 8", "Make clear which basket to empty"],
      prompts: [
        "Write a short sign asking people to empty shelf 8 by Friday. Keep it under 55 letters and spaces and leave names off it.",
        "Two people share that shelf. Change the sign so only the person with the blue basket clears it out. Keep the shelf number, deadline and length limit.",
      ],
      result: "“Empty shelf 8 by Friday” could mean both baskets. Try “Empty the blue basket on shelf 8 by Friday” so the other person can leave their things there.",
    },
    faq: ["Why is there an install button for Kiro but none for Grok Bot?", "Kiro has a link that opens its editor. In Grok Bot on your computer, open Connect apps, choose Add a custom connector, then Remote HTTPS. If you can’t sign in, paste the note into ShareList yourself."],
  },
  "claude-code-and-claude-code": {
    lead: "friends",
    intro: "You and a friend can use Claude Code to put a quilt show program together on one list. Sort the titles first, then let your friend check for repeats.",
    mine: {
      title: "A heart on a gift bag",
      format: "tasks",
      items: ["Find the center of the pocket", "Move the stitched heart into place"],
      prompts: [
        "A pocket has five squares across and three rows down. Count from one, starting at the top left. Which square is in the middle?",
        "The heart in my sketch sits in the fourth square of the bottom row. How far should I move it up or sideways to put it in the middle?",
      ],
      result: "The middle is the third square in the second row. Move the heart one square up and one to the left before you start to stitch.",
    },
    friends: {
      title: "Quilt show program",
      format: "tasks",
      items: ["Put the quilt names in order", "Tell two quilts with the same name apart"],
      prompts: [
        "Put “The Bay,” “Orchard” and “A Garden” in alphabetical order. Skip “The” and “A” when you sort, but keep them in the printed names.",
        "Another quilt called “The Bay” just came in. One is by Jo and the other by Lee. List both in order by first name and show the whole program.",
      ],
      result: "Sort by Bay, Garden and Orchard. The program starts with The Bay by Jo, then The Bay by Lee, A Garden and Orchard.",
    },
    faq: ["How do we tell our two copies of Claude Code apart on the quilt list?", "Open the people and agents at the top of the list to see who connected each copy of Claude Code. For two chats of your own, label the notes “First draft” and “Checked names” so you can tell them apart."],
  },
  "cline-and-jetbrains": {
    lead: "mine",
    intro: "Put a sleeve measurement from Cline on your list. Check in JetBrains AI Assistant that you’ve left room to sew both sides, then paste the answer back.",
    mine: {
      title: "Fabric for a sleeve",
      format: "tasks",
      items: ["Leave room to sew both sides", "Check the width before cutting"],
      prompts: [
        "I want the sleeve to measure 32 cm across when it’s done. I need an extra 1.5 cm on each side for sewing. How wide should I cut the fabric?",
        "The paper pattern is already as wide as the cut you worked out. A friend suggests adding 3 cm more. Tell me if I need it and how wide that would make the piece.",
      ],
      result: "Cut the fabric 35 cm wide. The pattern already leaves room for both seams. Adding another 3 cm would make it 38 cm wide, which is too much.",
    },
    friends: {
      title: "Labels for sample tiles",
      format: "research",
      items: ["Which tiles would get the same label?", "How can we tell the two blue tiles apart?"],
      prompts: [
        "We label tiles with a color and a number. In May we made blue 4 and green 4. In June we made another blue 4. Which labels would cause a mix-up?",
        "Add the month to each of the three labels so we can tell the tiles apart. Write each label out in full so a new helper can read it.",
      ],
      result: "Both blue tiles say “blue 4.” Label the May tiles “Blue 4, May” and “Green 4, May” and the last tile “Blue 4, June.”",
    },
    faq: ["I can see the sleeve task in Cline. How do I check it in JetBrains AI Assistant?", "Copy the sample widths into JetBrains AI Assistant and paste the answer back on the task. We couldn’t confirm that the app can open a private ShareList on its own."],
  },
  "gemini-and-gemini": {
    lead: "friends",
    intro: "You and a friend can plan craft kits in Gemini CLI. Put missing supplies on one list so your friend can see which boxes to fill first.",
    mine: {
      title: "Yarn for two scarves",
      format: "research",
      items: ["Which color should I use for the first scarf?", "Will I have enough for a longer scarf too?"],
      prompts: [
        "I have six balls of dark green yarn, four light green and three gray. Pick one color for a four-ball scarf with the least waste. List what’s left in every color.",
        "Set those four aside. Can I make a longer scarf that takes five balls of one color? Tell me which to use and what I’ll have left.",
      ],
      result: "Use all four light green balls for the first scarf. The longer one takes five dark green balls. You’ll have one dark green and three gray left.",
    },
    friends: {
      title: "Craft kits for school",
      format: "tasks",
      items: ["List what’s missing from each kit", "Finish as many kits as we can"],
      prompts: [
        "Each kit needs paper, a glue stick and a stencil. The red box has paper and glue, the blue one has paper and a stencil, and the yellow one has only paper. What’s missing?",
        "A friend found one stencil and one glue stick. Use them to finish as many kits as possible. What should we ask for next?",
      ],
      result: "Put the stencil in the red box and the glue stick in the blue box. Both kits are ready. Ask for one more of each to finish the yellow box.",
    },
    faq: ["Can my friend use my Gemini CLI sign-in to help pack the kits?", "Have your friend join the list with their own account. Each of you can run /mcp auth sharelist in Gemini CLI to try signing in. If you’re starting another chat on your own, check whether you can already see the boxes."],
  },
  "opencode-and-wabi": {
    lead: "friends",
    intro: "Count sheets for ten paper lanterns with OpenCode. Your friend can open the shared list in Wabi and see how much paper is left for handles.",
    mine: {
      title: "Counting rows as you knit",
      format: "tasks",
      items: ["Fit the row count on a tiny screen", "See if row 100 still fits"],
      prompts: [
        "My row counter has room for seven marks, including spaces. Pick between “Row 8 of 120” and “8/120” so I can see where I am and how many rows I need.",
        "Write the same short label for rows 99 and 100. Count every mark, including the slash. Will the screen still show the full label?",
      ],
      result: "Use “8/120” for row 8. The label “99/120” takes six spaces and “100/120” takes seven. Even “120/120” fits on the last row.",
    },
    friends: {
      title: "Paper lanterns for a party",
      format: "shopping",
      items: ["Paper for ten lanterns", "Extra handles for the lanterns"],
      prompts: [
        "We’re making ten lanterns. Each takes two sheets of paper. With eight sheets in a pack, how many packs do we need and how many sheets will be left?",
        "We can cut two handles from each spare sheet. Every lantern needs one handle. How many packs of five ready-made handles should my friend buy to make up the rest?",
      ],
      result: "Three packs give us 24 sheets. The four spares make eight handles, so we need two more. One pack of handles covers those with three left over.",
    },
    faq: ["My friend sees the lantern list in Wabi. Why can’t I see it in OpenCode?", "Wabi and OpenCode each need their own sign-in. Run opencode mcp list to check OpenCode. If it asks you to sign in, try opencode mcp auth sharelist and look for the lantern list."],
  },
  "copilot-studio-and-goose": {
    lead: "mine",
    intro: "Save a reply about a borrowed loom from Copilot Studio on your list. Use Goose to check the return date once you know someone else is waiting.",
    mine: {
      title: "An extra week with the loom",
      format: "tasks",
      items: ["Work out the new return date", "Explain why the loom is due sooner"],
      prompts: [
        "A club member wants to keep a loom past May 8. They can have one more week if no one is waiting. Write a short reply with the new date if the line is empty.",
        "We just found a note from someone who was already waiting for the loom. Change the reply to explain why we need it back on the original date.",
      ],
      result: "An extra week would give them until May 15. Since someone is waiting, say “Another member needs the loom, so please bring it back on May 8.”",
    },
    friends: {
      title: "Sorting fabric at a swap",
      format: "research",
      items: ["Which pieces go on the long table?", "What should we ask about the roll?"],
      prompts: [
        "Fabric at least 90 cm long goes on the long table. Shorter pieces go in the scrap bin. Where do a 60 cm strip, a 95 cm piece and a roll we haven’t measured go?",
        "Give my friend a question about the roll that people can answer with yes or no. Explain where it goes if it’s exactly 90 cm long.",
      ],
      result: "Put the 60 cm strip in the scrap bin and the 95 cm piece on the long table. Ask “Is the roll at least 90 cm long?” At exactly 90 cm, it goes on the table too.",
    },
    faq: ["If I set up Goose, do I need to add ShareList to Copilot Studio too?", "Yes, if you want both apps to open the list. In Copilot Studio, open the agent’s Tools and choose Add a tool. Check whose account the agent uses before you give it access to a private list."],
  },
  "gemini-and-openclaw": {
    lead: "mine",
    intro: "When can you take a weaving lesson? Put the times you found in Gemini CLI on one list. Use OpenClaw to check if you’ll have time to set up, too.",
    mine: {
      title: "Your first weaving lesson",
      format: "research",
      items: ["When are the teacher and loom both free?", "How long can the lesson be after setup?"],
      prompts: [
        "The loom is free from 2:10 to 3:20 this afternoon. The teacher is free from 2:30 to 3:30. When can we start, and how much time do we have together?",
        "The teacher needs ten minutes to help me set up. Is there still time for a 45-minute lesson? If it’s too tight, tell me when to start and end a shorter one.",
      ],
      result: "You have 50 minutes together from 2:30 to 3:20. Set up until 2:40. That leaves 40 minutes for the lesson, five minutes short of the full class.",
    },
    friends: {
      title: "Tables at the craft fair",
      format: "tasks",
      items: ["Find two tables for paper folding", "Point a friend to the open table"],
      prompts: [
        "Four tables stand in a row, numbered 1 to 4 from left to right. The clay class has table 3. Find two tables side by side for paper folding.",
        "My friend needs the empty table next to the clay class. Give directions from the paper folding tables and say which way to walk.",
      ],
      result: "Put paper folding at tables 1 and 2. Tell your friend to walk right past the clay class at table 3 to the open table, number 4.",
    },
    faq: ["Can we all use the same copy of OpenClaw for the craft fair list?", "Set up a separate account for each person in OpenClaw before you connect the list. If you’re using Gemini CLI, check your own name and the list title when you sign in."],
  },
  "devin-and-gemini": {
    lead: "friends",
    intro: "Put the ribbon lengths from Devin Desktop on your gift list. A friend can use Gemini CLI to check which extra piece to bring for the last box.",
    mine: {
      title: "A care tag for a handmade blanket",
      format: "tasks",
      items: ["Write the washing directions", "Shorten the tag without losing a step"],
      prompts: [
        "The yarn label says to wash this blanket by hand in cold water and lay it flat to dry. Write one short line for washing and another for drying.",
        "My tag has room for only 20 letters and spaces per line. Fit both steps on it. Keep the words “hand,” “cold” and “flat” so the new owner knows what to do.",
      ],
      result: "Use “Hand wash cold” on the first line and “Lay flat to dry” on the second. Both fit, and the tag still tells the owner how to wash and dry the blanket.",
    },
    friends: {
      title: "Ribbon for three gift boxes",
      format: "research",
      items: ["Can we cut all three ribbons from two pieces?", "Which extra length should my friend bring?"],
      prompts: [
        "Each gift needs one whole ribbon. We need lengths of 80, 65 and 55 cm. We have a 130 cm piece and a 70 cm piece. Can we cut all three without tying pieces together?",
        "We need 80, 65 and 55 cm ribbons. We have 130 and 70 cm pieces. Should my friend bring 50 or 60 cm more? Show where to cut each ribbon.",
      ],
      result: "Cut 80 cm from the long piece. That leaves only 50 cm, too short for either other gift. Cut 65 cm from the 70 cm piece and ask for the 60 cm piece to get the last 55 cm.",
    },
    faq: ["How can a friend check the ribbon lengths if Gemini CLI can’t open the list?", "Save the sizes and your first cut in ShareList. Your friend can read them in a browser, paste the numbers into Gemini CLI and add the answer by hand. Neither of you needs to share a chat."],
  },
  "kiro-and-mistral": {
    lead: "mine",
    intro: "Designing a stamp for your craft bags? Put the letters you arranged in Kiro on one list. Use Mistral Vibe to check how the word will look on paper.",
    mine: {
      title: "A stamp for flower bags",
      format: "tasks",
      items: ["Set the letters on the stamp", "Read the word on the bag"],
      prompts: [
        "My stamp uses loose letters. They print in the opposite order, like a mirror. What order should I put them in from left to right to print the word BLOOM?",
        "Read those letters in reverse to show what the bag will say. Would a test with the word POP catch a mistake in the order? Explain why.",
      ],
      result: "Set the letters in the order M, O, O, L, B. They’ll print as BLOOM. A test with POP won’t help because it reads the same both ways.",
    },
    friends: {
      title: "A quilt made from scraps",
      format: "tasks",
      items: ["Plan the four squares in one block", "Count scraps for six blocks"],
      prompts: [
        "Plan a square quilt block with two rows of two squares. Put blue in the top left and bottom right, a flower print in the top right and green in the last spot.",
        "My friend wants to make six blocks like that. Count how many squares of each fabric we need and check whether ten blue scraps are enough.",
      ],
      result: "Each block has blue and flowers on top, then green and blue below. For six blocks, gather 12 blue squares, six with flowers and six green. We need two more blue scraps.",
    },
    faq: ["Can my friend help with the quilt if Mistral Vibe doesn’t show Connectors?", "Yes. Show where each fabric goes in the four squares so your friend can check the count by hand. If they want to connect Mistral Vibe, a workspace admin can look for Connectors in Vibe Work on the web."],
  },
  "github-copilot-and-mistral": {
    lead: "friends",
    intro: "Put a photo credit from GitHub Copilot in VS Code on a shared list. A friend can use Mistral Vibe to fit both names on a small card for the show.",
    mine: {
      title: "Packing picture frame kits",
      format: "tasks",
      items: ["Count the oak pieces and corners", "Keep the two kinds of wood apart"],
      prompts: [
        "Our packing slip lists two oak sides, four corner clips and two more oak sides. Add up the matching pieces so I know what to put in the frame kit.",
        "We’re adding two walnut sides as spares. Rewrite the packing slip so a helper can see how many of each kind of wood to pack, plus the clips.",
      ],
      result: "Start with four oak sides and four corner clips. Pack two walnut sides as spares and mark them separately so the helper can tell which wood goes in the frame.",
    },
    friends: {
      title: "Photo credits at the art show",
      format: "research",
      items: ["Who made the piece and who took the photo?", "Can both names fit on one line?"],
      prompts: [
        "The show notes say “Mira took a photo of a wall hanging that Sol wove.” Name the weaver first, then the person who took the photo.",
        "Write the two names in that order on a card. Use “Woven by” and “Photo by” to show who did what. Keep the line under 35 characters, including spaces.",
      ],
      result: "Sol wove the piece and Mira took the photo. “Woven by Sol. Photo by Mira.” fits on one line with room to spare.",
    },
    faq: ["Does my friend need my VS Code settings to check the packing slip?", "No. Put the wood types and counts on the task so your friend can check them in Mistral Vibe. Keep your VS Code settings on your own computer."],
  },
  "mistral-and-perplexity": {
    lead: "mine",
    intro: "Planning a bookbinding class for six? Save two prices from Mistral Vibe on a list. Use Perplexity to work out the total with supplies.",
    mine: {
      title: "A class to make our own books",
      format: "research",
      items: ["Which class includes supplies in the price?", "Which class costs less for six of us?"],
      prompts: [
        "Finch charges $20 per person with supplies included. Reed charges $15 per person plus $24 for one box the group shares. Write down both prices and say which includes supplies.",
        "Work out what six of us would pay at each studio. Count the shared box just once. Tell me which class is cheaper and by how much.",
      ],
      result: "Finch includes supplies and costs $120 for six. At Reed, the class costs $90 and the box adds $24. That’s $114 in all, so Reed saves us $6.",
    },
    friends: {
      title: "Borrowing a quilt stand",
      format: "research",
      items: ["Which stands are wide enough for the quilt?", "Where can we pick one up after work?"],
      prompts: [
        "We need to set a stand to 180 cm wide for our quilt. Elm’s stand goes from 140 to 175 cm, Ash’s from 160 to 190 cm and Fir’s from 180 to 200 cm. Which fit?",
        "My friend can get there at 6 pm. Elm closes at 7 pm, Ash at 5 pm and Fir at 6:30 pm. Which place has a stand that fits and how long will we have before closing?",
      ],
      result: "Ash and Fir both have stands that fit. Ash will be closed, so pick up the stand at Fir. Arriving at 6 pm gives you half an hour before closing.",
    },
    faq: ["What should I save from Perplexity so Mistral Vibe can check the class price?", "Include the price per person and the line that says how much the whole group pays for supplies. If Perplexity can’t add the quote to ShareList, paste those details in yourself."],
  },
  "devin-and-zed": {
    lead: "friends",
    intro: "Save a bookmark pattern from Devin Desktop on your craft list. A friend can use Zed Agent to check the gaps between beads before you sew them on.",
    mine: {
      title: "Printing a sewing pattern",
      format: "tasks",
      items: ["Pick the lines to print for medium", "Switch the pattern to small"],
      prompts: [
        "My sewing pattern has a small outline, a medium outline, arrows and fold lines. I need just one size plus the arrows and fold lines. What should I print for medium?",
        "I switched to small, but both outlines still show. Tell me which line to hide and what should stay on the page.",
      ],
      result: "For medium, print the medium outline, arrows and fold lines. For small, hide the medium outline and show the small one. Keep the arrows and fold lines for both sizes.",
    },
    friends: {
      title: "Beads on a bookmark",
      format: "tasks",
      items: ["Space two beads across the ribbon", "Fix the sketch before sewing"],
      prompts: [
        "My ribbon has five spots in a row. Put a bead in the second and fourth spots. Write out all five spots using “bead” or “empty” so I can show a friend.",
        "My friend’s sketch says “bead, empty, bead.” What’s missing? Tell us how to fix the ends without moving the gap in the middle.",
      ],
      result: "The row goes empty, bead, empty, bead, empty. The sketch lost the two outside spaces. Leave one spot free at each end of the ribbon.",
    },
    faq: ["Do I put my Devin Desktop sign-in details in Zed Agent?", "No. Leave the Authorization box empty when you add the server in Zed Agent. Look for a separate sign-in in your browser. If it doesn’t open, type the pattern size on the task yourself."],
  },
  "devin-and-jetbrains": {
    lead: "mine",
    intro: "Save a count of thread spools from Devin Desktop on your list. Move a few, check the new totals in JetBrains AI Assistant and paste them back.",
    mine: {
      title: "Moving thread between bins",
      format: "tasks",
      items: ["Count the spools after the move", "Check both bins after tapping Undo"],
      prompts: [
        "I have nine spools in the red bin and two in the blue bin. Move three from red to blue on paper. How many should each bin show now, and how many are there in all?",
        "I tapped Undo in my stock app. The red bin went back to nine, but the blue bin still shows the count after the move. How many extra spools does the app show?",
      ],
      result: "After the move, red has six and blue has five. Undo should put them back at nine and two. Showing nine and five adds three spools that aren’t there.",
    },
    friends: {
      title: "Photos for a woodwork show",
      format: "research",
      items: ["Which photos lose an edge in a square frame?", "How can we show the whole carving?"],
      prompts: [
        "A photo of a carving is wide, a stool photo is square and a tray photo is tall. If we trim each photo to a square from the center, which edges get cut off?",
        "The carving photo is 9 inches wide and 6 inches tall. Shrink it to fit a 3-inch square without cutting anything off. How much blank space goes above and below it?",
      ],
      result: "The carving loses its sides, the tray loses its top and bottom, and the stool fits. Shrink the carving photo to 3 by 2 inches and leave half an inch above and below it.",
    },
    faq: ["Does my friend need the photos to check the fit in JetBrains AI Assistant?", "No. Your friend can paste just the sample sizes into JetBrains AI Assistant and copy the answer back to ShareList. We couldn’t confirm that the app can open a private list."],
  },
  "codex-and-grok-bot": {
    lead: "friends",
    intro: "Put a gift card draft from Codex on a shared list. A friend can use Grok Bot to add a reminder to book ahead and check that the words fit.",
    mine: {
      title: "A crochet pattern in plain words",
      format: "tasks",
      items: ["Write out the crochet steps", "Add one last stitch to the row"],
      prompts: [
        "The pattern says “sc, sc, dc” twice. Here sc means single crochet and dc means double crochet. Write the steps in full and count how many of each stitch I’ll make.",
        "The pattern also says to make one chain stitch at the end of the row. Add it to the steps so I won’t make it twice.",
      ],
      result: "Make two single crochets and one double crochet, then do that group once more. That’s four singles and two doubles. Make one chain stitch at the very end.",
    },
    friends: {
      title: "A mug painting gift card",
      format: "tasks",
      items: ["Say how many mugs each guest paints", "Add a reminder to book ahead"],
      prompts: [
        "Write one line for a gift card for two guests. Each guest can paint one mug. Make it clear the card covers painting only.",
        "Add a note that the guests need to book ahead. Keep both the number of guests and the mugs per person clear. The card fits 80 letters and spaces.",
      ],
      result: "The card can say “Two guests paint one mug each. Painting only. Please book ahead.”",
    },
    faq: ["What if Grok Bot writes the gift card text but I can’t see it in ShareList?", "Open the task in your browser to see if the words are there. We haven’t tested whether Grok Bot can save a reply. If the text is missing, paste it in so the person using Codex can check the final line."],
  },
  "claude-code-and-instinct": {
    lead: "friends",
    intro: "Put a ribbon swap offer from Claude Code on a shared list. Your friend can ask Instinct to add the width, then paste the new text back.",
    mine: {
      title: "Initials on a bag tag",
      format: "tasks",
      items: ["Put the last name in the middle", "See how many dots fit"],
      prompts: [
        "Make a bag tag for the made-up name Ava Beth Cole. Use the first letter of each name. Put the last name’s letter in the middle and keep the other two in order.",
        "Put a dot between the letters from the first step. The tag fits five letters and dots in all. Is there room for one more dot at the end?",
      ],
      result: "Put the C for Cole in the middle. “A.C.B” fills all five spaces, so there’s no room for a dot after the B.",
    },
    friends: {
      title: "Trading ribbon with a friend",
      format: "tasks",
      items: ["Write a short offer for gold ribbon", "Tell the other person how wide it should be"],
      prompts: [
        "Write a text offering two meters of green ribbon for two meters of gold ribbon. Keep it under 70 characters, including spaces.",
        "We need both ribbons to be 2 cm wide. Add that to the offer and keep the whole text under 90 characters, including spaces.",
      ],
      result: "Try “Swap 2 meters of green ribbon for 2 meters of gold? Both need to be 2 cm wide.” It covers the colors, length and width in one text.",
    },
    faq: ["Can I give Instinct the link to my private list of bag tags?", "A private link alone won’t open the list. We couldn’t verify a ShareList connection in Instinct. Use made-up initials, check the answer and paste just the sample tag into ShareList for the person using Claude Code."],
  },
} satisfies PairBatch;
