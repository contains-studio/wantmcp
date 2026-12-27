import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "shared-map-of-places",
  order: 74,
  group: "events",
  opens: "tasks",
  title: "How to make a shared map of places to visit",
  description:
    "Make a private map with friends. Pin places to visit, find the closest stop and keep a record of where you've been. Try five stops in Washington, DC.",
  h1: "Make a shared map with friends",
  intro: "Start with five pins in Washington, DC. Invite friends to add stops and check off places as you go.",
  label: "Shared map of places",
  card: "Five DC landmarks to explore together",
  index: true,
  howTo: {
    questions: [
      {
        q: "How do I make a map that friends can add to?",
        a: "In your task list settings, open Layout and theme, select Map and save. Choose Share with a person in the Share menu. Invite friends by email so they can join and add pins with Find a place.",
      },
      {
        q: "Can I save a place before I know its address?",
        a: "Yes. In Find a place, type a name and choose “Add … without a place.” It stays under Not on the map yet. Choose Find on that row to add the location later.",
      },
      {
        q: "Which of my saved places is closest?",
        a: "Choose My location and allow location access. ShareList sorts the pins you still want to visit by straight-line distance. Open a place and choose Directions for the route.",
      },
      {
        q: "How do I keep track of places I've visited?",
        a: "Check off a stop to move it into Been there. The group can reopen that section to see past stops. If you want to go back, open the place and choose Not been yet.",
      },
    ],
    prompt:
      "Use the pins on my ShareList map “A day in Washington, DC” to suggest two short walks. Group nearby stops, give each walk a meeting point and flag any paths you couldn't verify. Leave the pins as they are.",
    related: ["group-trip-planning-list", "group-packing-list", "community-event-volunteer-plan"],
  },
  lists: {
    tasks: {
      format: "tasks",
      title: "A day in Washington, DC",
      description: "The pins mark real landmarks on a sketch map.",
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
          details: "Meet here after lunch if you're joining for the second half.",
          place: { name: "Martin Luther King, Jr. Memorial", address: "1850 West Basin Dr SW, Washington, DC", lat: 38.886298, lng: -77.044415 },
        },
        {
          want: "Franklin Delano Roosevelt Memorial",
          details: "Pair this with the King memorial. Their pins are about 1,000 feet apart.",
          place: { name: "Franklin Delano Roosevelt Memorial", address: "400 West Basin Dr SW, Washington, DC", lat: 38.883625, lng: -77.043868 },
        },
        {
          want: "Thomas Jefferson Memorial",
          details: "Our last stop if we have time for one more around the Tidal Basin.",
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
              body: "I compared all ten pairs of pins. These two are about 1,000 feet apart in a straight line. Check the walking route before setting a meeting time.",
              by: "Claude",
            },
          ],
        },
        {
          want: "Where can late arrivals join us?",
          updates: [
            { title: "Meet at the King memorial after lunch", body: "The note on that pin makes it our afternoon meeting point. Agree on a time before the morning group sets out.", by: "ChatGPT" },
          ],
        },
        { want: "Are there any path closures around the Tidal Basin on our dates?", details: "Check current park notices and link to the affected section." },
      ],
    },
    shopping: {
      format: "shopping",
      title: "What to carry on the walk",
      look: "sheet",
      items: [
        {
          want: "One small power bank for the group",
          details: "Check which cables everyone uses.",
          products: [
            { title: "Pocket battery, 10,000 mAh", store: "Harbor Electronics", price: "24.00", by: "ChatGPT", note: "Bring a cable." },
            { title: "Slim battery with built-in USB-C cable", store: "Switchyard", price: "29.50", by: "Claude" },
          ],
        },
        {
          want: "A daypack with two bottle pockets",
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
