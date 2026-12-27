import type { PairBatch } from "../../app/lib/pair-content.ts";

export default {
  "codex-and-grok": {
    intro: "Save a stamp preview rule from Codex on a shared list. Try a long shop name in Grok and add the shorter wording if it fits.",
    mine: {
      title: "Custom stamp preview",
      format: "tasks",
      items: ["Check the lettering limit", "Fit both words on the stamp"],
      prompts: [
        "A stamp holds ten characters including spaces and symbols. Count “MOON & MOSS” and decide whether to enable the order button.",
        "Keep both words in full. Replace the middle section with a single symbol for “and” and give the new character count.",
      ],
      result: "The original takes 11 characters, so the button stays disabled. “MOON&MOSS” fits with one character to spare.",
    },
    friends: {
      title: "Matching mug sets",
      format: "research",
      items: ["How many two-tone sets can we display?", "Can we still sell a blue mug on its own?"],
      prompts: [
        "Pair one blue mug with one white mug per set. We have seven blue and five white. Find the most complete sets we can display.",
        "Protect the full display and reserve one blue mug for a photo. Work out how many blue singles can go on the shelf.",
      ],
      result: "Five complete sets use all the white mugs. Of the two blue mugs left, one goes to the photographer and one can go on the shelf.",
    },
    faq: ["How can I get the shorter name back to Codex if Grok won’t sign in?", "Copy the exact lettering from Grok into the stamp task yourself. Ask Codex to count the saved characters, including the ampersand. ShareList hasn’t verified Grok sign-in or posting."],
  },
  "claude-code-and-jetbrains": {
    intro: "Use a list to share a Claude Code import example. Check it in JetBrains AI Assistant and enter the expected bin labels by hand.",
    mine: {
      title: "Stockroom bin labels",
      format: "tasks",
      items: ["Trace the missing zeros", "Specify a label import check"],
      prompts: [
        "An importer turns the bin codes 007 and 7 into numbers before printing. Explain why a picker sees the same label on two bins.",
        "Design one import test that preserves both bin codes exactly while still treating the quantity 03 as a number.",
      ],
      result: "Numeric conversion collapses both labels to 7. The test should expect two text codes, “007” and “7”, and a numeric quantity of 3.",
    },
    friends: {
      title: "Fabric by the quarter yard",
      format: "tasks",
      items: ["Define valid fabric cuts", "Review the correction message"],
      prompts: [
        "A fabric counter cuts in quarter yards with a half-yard minimum. Classify requests for 0.25, 0.50 and 0.60 yards.",
        "Write a checkout hint for the last request. Offer the closest valid cut on each side without changing the customer’s choice.",
      ],
      result: "Only 0.50 is valid. The first cut is too short and the last falls between increments. The hint could read “Choose 0.50 or 0.75 yards.”",
    },
    faq: ["Why can Claude Code see the bin task while JetBrains AI Assistant only shows an HTTP setting?", "Claude Code can sign in through /mcp. We couldn’t verify private list sign-in in JetBrains AI Assistant. Give it the sample codes and type the reviewed result into the task."],
  },
  "cline-and-hermes": {
    intro: "Put a dispatch rule from Cline on a list and give Hermes Agent the Friday cutoff to check. Record the answer yourself if needed.",
    mine: {
      title: "Friday dispatch cutoff",
      format: "tasks",
      items: ["Set the cutoff comparison", "Follow the late parcel"],
      prompts: [
        "Orders placed strictly before 2 pm ship that weekday. Write a comparison for the cutoff and classify Friday at 1:59 pm and 2 pm.",
        "Move any order that missed the cutoff to the next dispatch day. Skip weekends and a special Monday closure.",
      ],
      result: "The time must be earlier than 2 pm. The 1:59 pm order ships Friday, while the order placed exactly at 2 pm waits until Tuesday.",
    },
    friends: {
      title: "Used book intake",
      format: "research",
      items: ["Which books belong on the reading shelf?", "Which condition note should a buyer see?"],
      prompts: [
        "Require every page to be present and readable. Atlas has a scuffed cover, Fern lacks page 9 and Plum has ink covering a paragraph. Assume no other flaws.",
        "Write a shelf card for the eligible title using only the intake notes. Mention the flaw and avoid assigning a condition grade.",
      ],
      result: "Fern and Plum fail the reading check. The card for the remaining book reads “Atlas has a scuffed cover. All pages are present and readable.”",
    },
    faq: ["Does signing in through the Hermes CLI also set up Cline for the dispatch list?", "Each app needs its own setup. Open the Hermes Agent authorization link in your browser, then look for Authenticate under Configure in Cline. Both connections are untested with ShareList."],
  },
  "cursor-and-hermes": {
    intro: "Share the mailer dimensions you used in Cursor on a list. Ask Hermes Agent to check a rotated print before you settle on a size.",
    mine: {
      title: "Flat mailer fit",
      format: "research",
      items: ["Will the print fit sideways?", "Is there room for backing board?"],
      prompts: [
        "A mailer has 31 by 22 cm of usable space. Check a 20 by 30 cm print in both orientations without folding it.",
        "The backing board extends 1 cm past every edge of the print. Find the smallest interior dimensions for the backed print in the chosen orientation.",
      ],
      result: "The print fits sideways at 30 by 20 cm. The board brings it to 32 by 22 cm, so the mailer needs one more centimeter of length.",
    },
    friends: {
      title: "Back in stock notices",
      format: "tasks",
      items: ["Identify restocks in the log", "Check the unsubscribe point"],
      prompts: [
        "Stock counts from Monday through Friday are 0, 4, 4, 0, 2. Flag only days when a sold-out item becomes available again.",
        "A shopper wants every restock notice until they unsubscribe on Wednesday evening. Say which of the flagged days should trigger a message for them.",
      ],
      result: "Tuesday and Friday are restocks. The shopper gets just Tuesday’s notice. Wednesday repeats the count and Friday comes after they opted out.",
    },
    faq: ["Can my friend use the Cursor install link to review restocks in Hermes Agent?", "The link opens Cursor. For Hermes Agent, use the CLI with the server URL and --auth oauth. If that untested connection fails, your friend can enter the flagged days in a browser."],
  },
  "codex-and-instinct": {
    intro: "Text Instinct a short wording problem and copy the reply to a shared list. Codex can check the label against the space in your shop layout.",
    mine: {
      title: "Restock alert button",
      format: "tasks",
      items: ["Shorten the alert button", "Count the button text"],
      prompts: [
        "Shorten “Send me an email when this item is back” to a button of at most 18 characters. Keep “email” and the idea of a restock.",
        "Count every letter and space in the proposed button. Give the remaining space under the 18-character limit.",
      ],
      result: "“Email on restock” takes 16 characters, leaving room for two more. It tells shoppers how they’ll hear about new stock.",
    },
    friends: {
      title: "Market pickup tickets",
      format: "tasks",
      items: ["Decode the ticket prefix", "Write the wrong-desk hint"],
      prompts: [
        "Tickets starting with P go to the print desk and C to ceramics. Route C42 and P42 using the full ticket codes.",
        "A shopper with C42 is at the print desk. Write a friendly direction under ten words that includes their full code.",
      ],
      result: "P42 belongs at the print desk. For the other ticket the helper can say “Please take C42 to the ceramics desk.”",
    },
    faq: ["Does Codex need the entire Instinct text thread to check a button?", "Just type the proposed wording and character limit into the task. We couldn’t verify a private connection for Instinct, so keep the text exchange to the public button copy."],
  },
  "cline-and-wabi": {
    intro: "Use a shared list to take a packing slip example from Cline to a friend using Wabi. They can check what a gift recipient would see.",
    mine: {
      title: "Gift packing slip",
      format: "tasks",
      items: ["Choose the gift slip fields", "Handle a blank gift message"],
      prompts: [
        "A gift order contains a bowl, quantity 2, unit price $8 and the note “For your new kitchen”. Draft a slip that hides prices and keeps the note.",
        "Show the same slip if the note contains only spaces. Omit empty headings and keep the item count visible.",
      ],
      result: "The gift slip shows “2 bowls” and “For your new kitchen”. With a blank note, the entire slip reads “2 bowls”. Neither version includes a price.",
    },
    friends: {
      title: "Outdoor price cards",
      format: "shopping",
      items: ["Reusable price cards", "Clips for the card rail"],
      prompts: [
        "Choose cards for nine stalls with a 10 cm slot at each. The options are ten washable 9 cm cards or twelve paper 11 cm cards. We need to reuse them.",
        "Match the chosen cards to clips that grip widths of 8 to 10 cm. Allow one clip per stall plus one spare. Clips come in packs of four.",
      ],
      result: "Get the ten washable cards and three packs of clips. Nine displays leave one spare card and three unused clips.",
    },
    faq: ["Should I paste the Cline configuration into Wabi to check a gift slip?", "In Wabi, use Custom MCP and enter the server URL, leaving the optional API key blank for sign-in. If Cline can’t post, put the sample slip on the task yourself."],
  },
  "cline-and-opencode": {
    intro: "Write a cart example in Cline and save it on a shared list. Use OpenCode to work out what should change when a shopper removes one item.",
    mine: {
      title: "Postcards and posters",
      format: "tasks",
      items: ["Choose the parcel type", "Recalculate after a removal"],
      prompts: [
        "A shop ships cards in envelopes but uses a tube for any cart containing a poster. Give the expected packaging for two cards and one poster.",
        "Remove the poster from that cart. Describe what the packing preview should show and which sign would reveal it kept the old choice.",
      ],
      result: "The mixed cart needs a tube. Once only the two cards remain, the preview should switch to an envelope. A tube still on screen would reveal the bug.",
    },
    friends: {
      title: "Sticker search filters",
      format: "tasks",
      items: ["Set up a narrow search", "Clear the finish filter"],
      prompts: [
        "The catalog has a matte fox, a glossy fox and a matte owl. Give the expected results for a search for “fox” with the matte filter on.",
        "Clear only the finish filter. Name the results and explain which extra sticker would indicate that the search text was also cleared.",
      ],
      result: "The search starts with the matte fox. Both foxes should appear after clearing the finish. Seeing the owl would mean the search for “fox” was lost.",
    },
    faq: ["Cline has the cart task, but OpenCode can’t find it. What can I check?", "Run opencode mcp list and check whether ShareList needs authentication. If so, use opencode mcp auth sharelist and choose the cart list. You can record the expected packaging by hand if sign-in fails."],
  },
  "hark-and-mistral": {
    intro: "Draft a public shelf sign in Hark and put the wording on a list yourself. A friend can use Mistral Vibe to catch an ambiguous claim.",
    mine: {
      title: "Pottery seconds shelf",
      format: "tasks",
      items: ["Explain the lower price", "Check the scope of the sign"],
      prompts: [
        "Draft a short sign for reduced mugs with uneven glaze. The top shelf holds these mugs and the lower shelf holds regular stock.",
        "A shopper reads the sign from across the aisle. Rewrite it in eight words or fewer so the discount clearly applies to just one shelf.",
      ],
      result: "“Reduced mugs with uneven glaze” explains the price. “Top shelf only. Uneven glaze, reduced price.” also tells shoppers where the offer ends.",
    },
    friends: {
      title: "Bookshop window pickup",
      format: "research",
      items: ["Where should a visitor go after six?", "Can we promise pickup at any hour?"],
      prompts: [
        "The bookshop closes at 6 pm. Its side window handles prepaid pickups from 6 to 8 pm. Give directions for a prepaid visitor arriving at 7 pm.",
        "Review the headline “Pick up whenever you like” against those hours. Replace it with a precise evening pickup notice.",
      ],
      result: "At 7 pm the visitor should use the side window. The headline promises too much. A clearer notice is “Prepaid evening pickup at the side window, 6 to 8 pm.”",
    },
    faq: ["Can a friend review my Hark wording if their Vibe workspace hides Connectors?", "Add the Hark draft to the list by hand. Your friend can check the public wording in Mistral Vibe and enter a revision in a browser. A Vibe Work admin may need to add the connector."],
  },
  "kiro-and-openclaw": {
    intro: "Share a stamp card rule from Kiro in a list. A second person can try a tricky redemption in OpenClaw and record the expected balance.",
    mine: {
      title: "Loyalty card rollover",
      format: "tasks",
      items: ["Carry extra stamps forward", "Undo a reward claim"],
      prompts: [
        "A card with seven stamps and no rewards earns three more stamps. One reward costs eight stamps. Calculate the balance after claiming one reward.",
        "The customer cancels that claim before using the reward. Restore the spent stamps and give the final stamp and reward counts.",
      ],
      result: "The claim leaves two stamps and one reward. Undoing it restores all ten stamps and removes the reward, ready for a future visit.",
    },
    friends: {
      title: "Block printing waitlist",
      format: "research",
      items: ["Who gets the last workshop seat?", "What changes when a second seat opens?"],
      prompts: [
        "One seat opens. The first booking on the waitlist is for a pair and the next is for a solo guest. Keep parties together and never skip a booking.",
        "A second seat opens before anyone leaves the queue. Apply the same rules and identify who still needs a seat.",
      ],
      result: "The first seat stays open because the pair comes first. When the second opens, the pair gets both seats and the solo guest stays on the waitlist.",
    },
    faq: ["My friend and I share an OpenClaw installation. Which account should review the Kiro example?", "Set up separate accounts in OpenClaw first. The reviewer should open their own sign-in link and check the selected list. If account ownership is unclear, add the waitlist answer in a browser."],
  },
  "muse-and-muse": {
    intro: "Keep two Muse sessions on the same brief by writing the first decision on a list yourself. You or a friend can use it to plan the next display.",
    mine: {
      title: "Three crates of prints",
      format: "tasks",
      items: ["Arrange the browsing crates", "Give directions from the till"],
      prompts: [
        "Place maps, portraits and landscapes in three crates. Maps must be in the middle and portraits on the left as a shopper faces the display.",
        "Write a direction to the landscapes for a cashier facing the shopper from behind the crates. Use the shopper’s point of view.",
      ],
      result: "Shoppers see portraits, maps and landscapes from left to right. The cashier can say “Look in the crate on your right, next to the maps.”",
    },
    friends: {
      title: "Wrapping the candle tins",
      format: "shopping",
      items: ["Patterned paper bands", "Seals for the band ends"],
      prompts: [
        "Pick paper bands for 18 tins. Each needs 24 cm around plus 2 cm of overlap. Choose between 25 cm and 28 cm bands in packs of ten.",
        "Plan one seal per band we buy, including spare bands. Seals come in sheets of six. Find the fewest sheets and the number of loose seals left.",
      ],
      result: "Two packs of 28 cm bands cover the tins with two bands to spare. Four sheets provide 24 seals, leaving four after all 20 bands have one.",
    },
    faq: ["How do we keep two Muse answers straight when we both work on the wrapping list?", "Each person can enter their own checked answer in ShareList. If you use both Muse sessions yourself, carry the pack count into the second question by hand. We couldn’t verify direct Muse access."],
  },
  "cursor-and-wabi": {
    intro: "Save the shade names from a Cursor design task on a shared list. A friend using Wabi can check whether two similar glazes are easy to tell apart.",
    mine: {
      title: "Glaze selector labels",
      format: "tasks",
      items: ["Distinguish two green glazes", "Describe the selected finish"],
      prompts: [
        "A picker has two buttons called “Green”. Moss is matte and Pine is glossy. Give each a distinct text label that includes its finish.",
        "Write the confirmation line for a bowl in Pine. Make the choice clear to someone who can’t see the swatch.",
      ],
      result: "Use “Moss green, matte” and “Pine green, glossy” on the buttons. The confirmation reads “Bowl in Pine green with a glossy finish.”",
    },
    friends: {
      title: "Market stall move",
      format: "tasks",
      items: ["Update the stall locator", "Check the old location sign"],
      prompts: [
        "The paper shop is moving from tent B4 to indoor booth H2 by the stage. Draft a locator line under 45 characters using only the new location.",
        "Write a sign to leave at the old tent. Include both booth codes and a landmark so someone holding the old map can find the shop.",
      ],
      result: "The locator reads “Paper shop, indoors at H2 by the stage”. At the tent, use “Looking for the paper shop at B4? We moved indoors to H2 by the stage.”",
    },
    faq: ["Do I need Cursor on my phone to check glaze names in Wabi?", "No. Set up Cursor on a computer and save the labels on the task. On your phone, use Wabi’s Custom MCP option to connect to the same list, or review the labels in a browser."],
  },
  "codex-and-codex": {
    intro: "Give two Codex sessions different jobs on one list. Save a sample stock change in the first and ask the second to look for a duplicate deduction.",
    mine: {
      title: "Repeated sale notification",
      format: "tasks",
      items: ["Calculate the stock after one sale", "Replay a duplicate notice"],
      prompts: [
        "Start with 12 sketchbooks. Sale A takes three. Write the expected remaining stock and state which sale identifier to remember.",
        "Process another notice for sale A, then a new sale B for three sketchbooks. Count each sale identifier once and show the stock after each notice.",
      ],
      result: "Sale A leaves nine books. Repeating A leaves nine because it’s already recorded. Sale B has a new identifier and drops the count to six.",
    },
    friends: {
      title: "Shelf label print preview",
      format: "tasks",
      items: ["Map labels onto pages", "Check a page break after deletion"],
      prompts: [
        "A printer fits four labels per page. Lay out labels A through I in alphabetical order and identify the first label on each page.",
        "Remove D and let the remaining labels close the gap. Give the revised page contents and say whether an empty final page belongs in the preview.",
      ],
      result: "The first labels start at A, E and I. After removing D, page one holds A, B, C, E and page two holds F, G, H, I. A third page would be a bug.",
    },
    faq: ["How can I tell whether my friend’s Codex reviewed the page break or I did it in another session?", "Open the people and agents on the list to see who connected each Codex. For two sessions under your own account, distinguish the reviews by recording the labels before and after deletion."],
  },
  "hermes-and-zed": {
    intro: "Use a list to pass a returns example from Hermes Agent to Zed Agent. Compare which items count as sellable before and after inspection.",
    mine: {
      title: "Returns awaiting inspection",
      format: "tasks",
      items: ["Separate returned stock", "Release only approved items"],
      prompts: [
        "Start with six sellable lamps. Two more come back for inspection. Give the physical count and the number the storefront can offer while both wait.",
        "One returned lamp passes and the other needs repairs. Update the counts without adding either lamp to the physical total twice.",
      ],
      result: "The returns bring the physical count to eight. Six lamps can go on sale while the returns wait, then seven after inspection. The eighth stays on the repair bench.",
    },
    friends: {
      title: "Thread color sampler",
      format: "tasks",
      items: ["Group swatches by color code", "Handle an unmarked swatch"],
      prompts: [
        "Two swatches say “Fog” but carry codes 41 and 42. A third says “Mist” with code 41. Group by code and flag any naming conflict.",
        "A fourth swatch says “Fog” with no code. Decide whether it can join an existing group and give a reason for the catalog editor.",
      ],
      result: "Code 41 links Fog and Mist, so its name needs review. Code 42 also says Fog. The unmarked Fog stays separate until someone confirms the code.",
    },
    faq: ["Where do I put the Hermes Agent authorization link in Zed?", "Open that link in your own browser for Hermes Agent. In Zed, add the remote server separately and leave Authorization empty so Zed can request OAuth. ShareList hasn’t tested either connection."],
  },
  "claude-and-cline": {
    intro: "Turn a custom order policy from Claude into a shared checklist. Use Cline to check what the shop should show when a buyer revises a proof.",
    mine: {
      title: "Engraving proof approval",
      format: "tasks",
      items: ["State the engraving rule", "Check a late spelling change"],
      prompts: [
        "Write one rule that permits engraving only when the buyer has approved the exact lettering currently shown in the preview.",
        "The buyer approved “STARDUST” and then edited it to “STAR DUST”. Apply the rule and write the next button label.",
      ],
      result: "Approval belongs to the exact text. Adding a space changes the proof, so engraving waits and the next button reads “Approve revised lettering”.",
    },
    friends: {
      title: "Sold pieces in the gallery",
      format: "research",
      items: ["Should a sold vase stay in search?", "What can a visitor do on its page?"],
      prompts: [
        "The gallery keeps sold work for inspiration but excludes it from shopping results. Place a sold vase in the correct view and name the badge it needs.",
        "Review the vase page actions “Add to cart”, “View similar work” and “Back to gallery”. Keep only actions consistent with its status.",
      ],
      result: "The vase stays in the gallery with a Sold badge and drops out of shopping results. Keep both browsing links and remove Add to cart.",
    },
    faq: ["Can Cline review the engraving rule if my organization manages Claude connectors?", "If an owner needs to enable the Claude connector, add the approved rule to the checklist yourself. You can still give Cline the two sample spellings and record whether a new proof is due."],
  },
  "grok-bot-and-muse": {
    intro: "Keep a market plan on a shared list. Bring a draft from Grok Bot and enter a second opinion from Muse by hand before printing the flyer.",
    mine: {
      title: "Rainy day market flyer",
      format: "tasks",
      items: ["Describe both locations", "Confirm the rainy day venue"],
      prompts: [
        "Write a flyer line for a Sunday market at 10 am in the orchard, moving to the barn if it rains. Both sites use the north gate.",
        "Rain has forced the organizers to move indoors. Rewrite the line with only the final destination, day, time and entrance.",
      ],
      result: "The draft offers the orchard or the barn depending on rain. The final flyer reads “Sunday market in the barn, 10 am. Enter through the north gate.”",
    },
    friends: {
      title: "Badge making counter",
      format: "research",
      items: ["Which designs can we make today?", "What should we offer a star fan?"],
      prompts: [
        "Stars need a gold rim, moons take silver and clouds work with either. Today we only have silver rims. Identify the available designs.",
        "A visitor likes night skies and wants a badge today. Recommend the closest available design and explain the missing option in one sentence.",
      ],
      result: "Moons and clouds are available. A helper could say “We’re out of gold rims for stars, but we can make a silver moon for you today.”",
    },
    faq: ["Do I need the same custom connector in Grok Bot and Muse to share the flyer?", "No. Try Remote HTTPS in the Grok Bot desktop app, or copy its draft to the list if posting fails. Enter the Muse revision yourself because we couldn’t confirm a ShareList server field."],
  },
  "devin-and-kiro": {
    intro: "Place a sample picking route from Devin Desktop on a list. A friend using Kiro can check the order of the bins without opening your stock system.",
    mine: {
      title: "Aisle picking order",
      format: "tasks",
      items: ["Plan a route through two aisles", "Catch the extra walk"],
      prompts: [
        "Both aisles run from bin 1 at the entrance to bin 8 at the back. Visit A2, B1, A8 and B7. Start at the entrance, walk up A and return down B.",
        "Compare the route with a pick list sorted by aisle and then by ascending bin number. Which two stops need to switch so the picker finishes at the entrance?",
      ],
      result: "Pick A2, A8, B7 and B1 in that order. Sorting both aisles the same way would send the picker to B1 before B7, forcing another walk to the back.",
    },
    friends: {
      title: "Product photo import",
      format: "tasks",
      items: ["Match filenames to products", "Identify a duplicate cover"],
      prompts: [
        "In a sample catalog with items P1 and P10, assign P10-front.jpg and P1-front.jpg by matching everything before the first hyphen exactly.",
        "Add P1-cover.jpg. Both “front” and “cover” request the one main image slot. Identify which record needs a human choice and which can import.",
      ],
      result: "Each front image matches its full product code. P1 now has two main image candidates and needs review. P10 can import its front image alone.",
    },
    faq: ["How can my friend check a Devin Desktop preview from Kiro on another computer?", "A local preview address only works on the machine serving it. Put the sample filenames and proposed matches on the task so your friend can compare them in Kiro without running the preview."],
  },
  "claude-and-perplexity": {
    intro: "Share the terms behind a Perplexity finding on a list. Ask Claude to compare them with the market flyer before you choose a stall.",
    mine: {
      title: "Covered market pitches",
      format: "research",
      items: ["Which pitches have a roof?", "Can the covered pitch fit our rack?"],
      prompts: [
        "Check the flyer’s “Sheltered market” claim against the booking sheet’s “Aisle A under cover, aisle B open to the sky”. Cite the wording that settles it.",
        "The covered stalls are 2 m wide. Our rack is 1.6 m wide and we need 0.5 m clear beside it. Decide whether to bring it or a 1.4 m spare.",
      ],
      result: "Only aisle A is listed as “under cover”. The large rack needs 2.1 m with clearance, so take the spare. It leaves 0.6 m free.",
    },
    friends: {
      title: "Packing tape samples",
      format: "research",
      items: ["Which sample meets the tape brief?", "Does its quote cover a second color?"],
      prompts: [
        "We need paper tape at least 45 mm wide. Sample Oak is 48 mm paper, Elm is 40 mm paper and Ash is 50 mm plastic. Compare each with the brief.",
        "The chosen quote says “One ink included. Extra colors quoted separately.” Explain what we still need to know before choosing a two-color logo.",
      ],
      result: "Oak alone meets both requirements. Its quote covers one ink. Ask for the second ink price before committing to the two-color design.",
    },
    faq: ["What should I save from Perplexity so someone using Claude can check a pitch?", "Keep the booking sheet wording and its source beside the flyer claim. Ask Claude to identify which aisle each statement covers. If Perplexity can’t post, enter the excerpts yourself."],
  },
  "claude-and-hark": {
    intro: "Save a counter script from Claude on a list. Try a shopper’s follow-up question in Hark and add the revised instructions by hand.",
    mine: {
      title: "Bring your own jar",
      format: "tasks",
      items: ["Explain how to start a refill", "Answer the missing lid question"],
      prompts: [
        "At a button refill counter, staff weigh an empty jar before shoppers fill it. Write a friendly one-line instruction for first-time visitors.",
        "A shopper asks whether the lid goes on the scale. Staff want it off for both weighings. Revise the instruction to cover the empty and full jar.",
      ],
      result: "Start with “Bring your empty jar to the counter.” The revised sign reads “Keep the lid off when we weigh your empty jar and again when you bring it back full.”",
    },
    friends: {
      title: "Mystery stationery bags",
      format: "research",
      items: ["What can we promise in every bag?", "Can a buyer pick the pen color?"],
      prompts: [
        "Every bag has a pen and a notebook. Some also have stickers. Check whether “Three surprises in every bag” is accurate and suggest a replacement.",
        "Pens come in assorted colors and the bags are sealed at random. Draft an answer for someone who wants a blue pen, preserving the corrected promise.",
      ],
      result: "A pen and notebook are guaranteed, while stickers are a bonus. A helper can say “Every bag has a pen and notebook, but we can’t promise a blue pen.”",
    },
    faq: ["Can I give Hark just the jar question after Claude drafts a longer staff guide?", "Yes. Use only the public counter wording in Hark, then add the checked lid instruction to the task yourself. We couldn’t verify a way to connect Hark directly to a private list."],
  },
} satisfies PairBatch;
