import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "group-packing-list",
  order: 75,
  group: "events",
  opens: "tasks",
  title: "Group camping packing list for a weekend trip",
  description:
    "Share a camping checklist for four. See who's bringing the tent and cooler, track personal gear for each camper and check off what's in the car.",
  h1: "Pack for a group camping trip",
  intro: "Four campers, two cars. Pick one person per tent or cooler, then count a sleeping bag for each camper.",
  label: "Group packing list",
  card: "Two cars, four campers, one cooler",
  index: true,
  howTo: {
    questions: [
      {
        q: "What camping gear can a group share?",
        a: "Start with the tent, stove, cookware, cooler and cleanup supplies. Check how many people the tent sleeps and how many meals you'll cook before you divide up the gear.",
      },
      {
        q: "How do we keep two people from packing the same thing?",
        a: "Invite each camper by email. Whoever takes the cooler opens its task menu and chooses Status, then In progress. ShareList shows their name on the task. Check it off once it's in the car.",
      },
      {
        q: "What should each camper pack separately?",
        a: "Each camper packs a sleeping bag, pad, headlamp, water bottle, clothes and toiletries. Ask everyone to post an update on each personal gear task. Check it off when all four campers have confirmed.",
      },
      {
        q: "How do we split camping gear between two cars?",
        a: "Keep each kit together. Put the tent, poles and stakes in the first car to arrive. Pack the stove with its cookware. Post the car number as an update on each task.",
      },
    ],
    prompt:
      "Review my ShareList checklist “Camping weekend for four” for two nights and two cars. Flag unclaimed shared gear, possible duplicates and personal items short of four. Ask about missing counts. Leave the checklist unchanged.",
    related: ["group-trip-planning-list", "shared-grocery-list", "shared-map-of-places"],
  },
  lists: {
    tasks: {
      format: "tasks",
      title: "Camping weekend for four",
      description: "Two nights, two cars. Check off shared gear when it's loaded and personal gear when all four campers confirm.",
      look: "today",
      items: [
        {
          want: "One tent for four, with poles, stakes and rainfly",
          details: "Load the whole kit in the first car to arrive.",
        },
        {
          want: "One cooler with ice and food for two nights",
          details: "Leave room for Saturday's dinner. Pack this last.",
          updates: [{ title: "Two dinners and a carton of milk need space", body: "I checked our meal plan. The oats, fruit and coffee can go in the dry food bin.", by: "Claude" }],
        },
        {
          want: "One camp stove and cooking kit",
          details: "Keep the fuel, pot, skillet, spatula and can opener together.",
        },
        { want: "One water jug for camp", details: "Check where we can refill it before leaving." },
        { want: "One cleanup kit", details: "Pack a wash bin, sponge, dish towels and trash bags.", status: "done", doneNote: "In the blue bin in the second car." },
        { want: "A sleeping bag and pad per camper", details: "Each person posts an update when both are packed." },
        { want: "A headlamp and water bottle per camper", details: "Count four of each across both cars." },
        { want: "A personal bag per camper", details: "Pack clothes, rain gear, toiletries, a bowl, a mug and a fork." },
      ],
    },
    shopping: {
      format: "shopping",
      title: "Gear we still need for four",
      description: "Check what we can borrow before buying.",
      look: "sheet",
      items: [
        {
          want: "A tent for four for two nights",
          details: "Compare the full weekend rental with the purchase price.",
          products: [
            { title: "Four-person tent, two-night rental", store: "Pine Loop Rentals", price: "38.00", by: "Claude", note: "Poles, stakes and rainfly included." },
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
          want: "How often would we need to camp to make buying the tent cheaper?",
          details: "The tent costs $129 to buy or $38 to rent for a weekend.",
          accepted: 0,
          updates: [
            { title: "Four weekends", body: "Three rentals cost $114. Four cost $152, which is $23 more than buying the tent before taxes or fees.", by: "ChatGPT" },
          ],
        },
        {
          want: "Will four sleeping pads fit across the tent floor?",
          details: "Compare the inside floor width with four 20-inch pads.",
          updates: [
            { title: "We need 80 inches of clear width", body: "Four pads side by side take up 80 inches. Ask the rental shop for the narrowest inside measurement.", by: "Claude" },
          ],
        },
        { want: "Can both cars park at the campsite?", details: "Check the reservation for vehicle limits and the nearest overflow lot." },
      ],
    },
  },
} satisfies Persona;
