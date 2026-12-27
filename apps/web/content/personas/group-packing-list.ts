import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "group-packing-list",
  order: 75,
  group: "events",
  opens: "tasks",
  title: "Group camping packing list for a weekend trip",
  description:
    "Share a camping checklist for four. See who’s bringing the tent and cooler, check that everyone has a sleeping bag and mark what’s in each car.",
  h1: "Pack for a group camping trip",
  intro: "You’re taking two cars to the campsite. Use one list to see who’s bringing the cooler, which car has the tent and whether all four of you packed a sleeping bag.",
  label: "Group packing list",
  card: "Two cars, four campers, one cooler",
  index: true,
  howTo: {
    questions: [
      {
        q: "What camping gear can a group share?",
        a: "You can share a tent, stove, pots, cooler and cleanup supplies. Check how many people fit in the tent and how many meals you’ll cook before you decide who brings what.",
      },
      {
        q: "How do we keep two people from packing the same thing?",
        a: "Invite everyone by email. If you’re bringing the cooler, open its task menu and choose Status, then In progress. Everyone can see your name next to the cooler. Check it off when it’s in the car.",
      },
      {
        q: "What should each camper pack separately?",
        a: "Pack your own sleeping bag, pad, headlamp, water bottle, clothes and toiletries. Add a note to each task when you’ve packed yours. Wait for all four people to say they’re packed before checking it off.",
      },
      {
        q: "How do we split camping gear between two cars?",
        a: "Put the tent, poles and stakes in the car that’ll get there first. Keep the stove and pans together. On each task, say which car has the gear. A quick “Stove’s in the blue car” works.",
      },
    ],
    prompt:
      "Read “Camping weekend for four” in ShareList. We’re taking two cars for two nights. What still needs a volunteer? Are we bringing anything twice? Is there enough gear for all four of us? Ask if a count is missing. Don’t change the list.",
    related: ["group-trip-planning-list", "shared-grocery-list", "shared-map-of-places"],
  },
  lists: {
    tasks: {
      format: "tasks",
      title: "Camping weekend for four",
      description: "We’re going for two nights in two cars. Check off the tent when it’s in the car. Check off sleeping bags once all four of us have packed one.",
      look: "today",
      items: [
        {
          want: "A tent for four with poles, stakes and a rain cover",
          details: "Pack all the pieces in the car that’ll get there first.",
        },
        {
          want: "One cooler with ice and food for two nights",
          details: "Leave room for Saturday’s dinner. Pack the cooler last.",
          updates: [{ title: "Save room for two dinners and a carton of milk", body: "The oats, fruit and coffee from our meal plan can go in the dry food bin.", by: "Claude" }],
        },
        {
          want: "A camp stove, pots and utensils",
          details: "Keep the fuel, pot, skillet, spatula and can opener together.",
        },
        { want: "One water jug for camp", details: "Check where we can refill it before leaving." },
        { want: "Supplies for washing up", details: "Pack a wash bin, sponge, dish towels and trash bags.", status: "done", doneNote: "In the blue bin in the second car." },
        { want: "Four sleeping bags and four sleeping pads", details: "Let everyone know when you’ve packed both of yours." },
        { want: "A headlamp and a water bottle for each of us", details: "Count four of each across both cars." },
        { want: "A bag with your own things", details: "Pack clothes, rain gear, toiletries, a bowl, a mug and a fork." },
      ],
    },
    shopping: {
      format: "shopping",
      title: "Camping gear we still need",
      description: "Check what we can borrow before buying.",
      look: "sheet",
      items: [
        {
          want: "A four-person tent for the weekend",
          details: "Which costs less, renting for two nights or buying the tent?",
          products: [
            { title: "Four-person tent, two-night rental", store: "Pine Loop Rentals", price: "38.00", by: "Claude", note: "Includes poles, stakes and a rain cover." },
            { title: "Four-person dome tent", store: "Trailhead Outfitters", price: "129.00", by: "ChatGPT" },
          ],
        },
        {
          want: "Two more headlamps",
          details: "We already have two.",
          products: [
            { title: "Headlamp set, two lights", store: "Northway Supply", price: "21.00", by: "Claude" },
            { title: "Two rechargeable headlamps", store: "Lakeside Outfitters", price: "32.00", by: "ChatGPT" },
          ],
        },
        {
          want: "One water jug with a spout",
          products: [{ title: "Collapsible camp jug, 5 gallons", store: "Northway Supply", price: "15.00", by: "Claude" }],
        },
      ],
    },
    research: {
      format: "research",
      title: "Before we load the cars",
      look: "doc",
      items: [
        {
          want: "After how many weekends is it cheaper to buy the tent?",
          details: "The tent costs $129 to buy or $38 to rent for a weekend.",
          accepted: 0,
          updates: [
            { title: "Four weekends", body: "Three rentals cost $114. Four cost $152. By the fourth weekend, buying the $129 tent saves $23 before taxes and fees.", by: "ChatGPT" },
          ],
        },
        {
          want: "Will four sleeping pads fit across the tent floor?",
          details: "Each pad is 20 inches wide. Can all four of us sleep side by side?",
          updates: [
            { title: "The tent needs to be at least 80 inches wide inside", body: "Four pads side by side take up 80 inches. Ask the rental shop how wide the tent floor is at its narrowest point.", by: "Claude" },
          ],
        },
        { want: "Can both cars park at the campsite?", details: "Check how many cars the site allows and where else we can park." },
      ],
    },
  },
} satisfies Persona;
