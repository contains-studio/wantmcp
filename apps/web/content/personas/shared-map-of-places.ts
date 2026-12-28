import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "shared-map-of-places",
  order: 74,
  group: "events",
  opens: "tasks",
  title: "How to make a shared map of places to visit",
  description:
    "Make a private map with friends. Add places to visit, see which one’s closest and check off each stop. Try a walk around Washington, DC.",
  h1: "Make a shared map with friends",
  intro: "Meeting at the Washington Monument in the morning? Pin it on the group map. Friends joining after lunch can add a second meeting spot at the King memorial.",
  label: "Shared map of places",
  card: "Five DC landmarks to explore together",
  index: true,
  howTo: {
    questions: [
      {
        q: "How do I make a map that friends can add to?",
        a: "On a task list, open Settings, then Layout and theme. Choose Map and save. In the Share menu, choose Share with a person and invite friends by email. Once they join, they can add pins with Find a place.",
      },
      {
        q: "Can I save a place before I know its address?",
        a: "Yes. In Find a place, type a name and choose “Add … without a place” to save it under Not on the map yet. Tap Find next to the name when you’re ready to add a pin.",
      },
      {
        q: "How can I find the closest stop on our map?",
        a: "Choose My location and let ShareList use your location. It lists the stops you haven’t visited yet, closest first. That’s distance in a straight line. Open a stop and tap Directions for the route.",
      },
      {
        q: "Can we see which places we’ve already visited?",
        a: "Yes. Check off each stop as you go. Everyone can open Been there to see the places you’ve visited. Want to go back? Open the place and choose Not been yet.",
      },
    ],
    prompt:
      "Open “A day in Washington, DC” in ShareList. Group nearby pins into two short walks, one before lunch and one after. Where should we meet for each walk? Tell me which paths you couldn’t check. Leave the pins as they are.",
    related: ["group-trip-planning-list", "group-packing-list", "community-event-volunteer-plan"],
  },
  lists: {
    tasks: {
      format: "tasks",
      title: "A day in Washington, DC",
      description: "The pins show real landmarks. This simple map doesn’t show the walking routes.",
      look: "map",
      // National Park Service directions at nps.gov/{park}/planyourvisit/directions.htm
      // in park order wamo, vive, mlkm, frde, thje. Distances are straight lines between pins.
      items: [
        {
          want: "Washington Monument",
          details: "Meet outside for a group photo before the walk.",
          place: { name: "Washington Monument", address: "2 15th St NW, Washington, DC", lat: 38.889463, lng: -77.035237 },
        },
        {
          want: "Vietnam Veterans Memorial",
          details: "Leave time for everyone to walk along the Wall at their own pace.",
          place: { name: "Vietnam Veterans Memorial", address: "5 Henry Bacon Dr NW, Washington, DC", lat: 38.891112, lng: -77.047626 },
        },
        {
          want: "Martin Luther King, Jr. Memorial",
          details: "If you’re joining us after lunch, meet us here.",
          place: { name: "Martin Luther King, Jr. Memorial", address: "1850 West Basin Dr SW, Washington, DC", lat: 38.886298, lng: -77.044415 },
        },
        {
          want: "Franklin Delano Roosevelt Memorial",
          details: "Visit right after the King memorial. The two pins are about 1,000 feet apart in a straight line.",
          place: { name: "Franklin Delano Roosevelt Memorial", address: "400 West Basin Dr SW, Washington, DC", lat: 38.883625, lng: -77.043868 },
        },
        {
          want: "Thomas Jefferson Memorial",
          details: "Let’s finish here if we have time for one more stop around the Tidal Basin.",
          place: { name: "Thomas Jefferson Memorial", address: "16 East Basin Dr SW, Washington, DC", lat: 38.881387, lng: -77.036508 },
        },
      ],
    },
    research: {
      format: "research",
      title: "How should we split up the walk?",
      look: "doc",
      items: [
        {
          want: "Which two pins are closest together?",
          accepted: 0,
          updates: [
            {
              title: "The King and Roosevelt memorials",
              body: "Of the ten pairs I checked, these two are closest. They’re about 1,000 feet apart in a straight line. The walk may be longer, so check the route before you set a time.",
              by: "Claude",
            },
          ],
        },
        {
          want: "Where can friends join us after lunch?",
          updates: [
            { title: "Meet at the King memorial after lunch", body: "Your note on the King memorial pin says to meet there after lunch. Pick a time before the morning group starts walking.", by: "ChatGPT" },
          ],
        },
        { want: "Will any paths around the Tidal Basin be closed when we visit?", details: "Check the latest park notices. Share a link to any closures along our route." },
      ],
    },
    shopping: {
      format: "shopping",
      title: "What to carry on the walk",
      look: "sheet",
      items: [
        {
          want: "A portable phone charger to share",
          details: "Ask which charging cables everyone needs.",
          products: [
            { title: "Pocket battery, 10,000 mAh", store: "Harbor Electronics", price: "24.00", by: "ChatGPT", note: "Bring a cable." },
            { title: "Slim battery with built-in USB-C cable", store: "Switchyard", price: "29.50", by: "Claude" },
          ],
        },
        {
          want: "A small backpack with two water bottle pockets",
          products: [{ title: "Foldaway daypack, 16 liters", store: "Lakeside Outfitters", price: "22.00", by: "Claude" }],
        },
        {
          want: "Pocket sketchbooks for four",
          products: [{ title: "Four unlined field notebooks", store: "Maple Street Paper", price: "12.00", by: "ChatGPT" }],
        },
      ],
    },
  },
} satisfies Persona;
