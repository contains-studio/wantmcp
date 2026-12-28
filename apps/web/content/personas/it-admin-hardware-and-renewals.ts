import type { Persona } from "../../app/lib/personas.ts";

export default {
  slug: "it-admin-hardware-and-renewals",
  order: 46,
  group: "work",
  opens: "tasks",
  title: "An IT checklist for equipment and renewals",
  description:
    "Keep laptop prices and software renewals on a private list. Ask your AI assistant to check warranties, find prices and link to the details.",
  h1: "Keep track of laptops and renewals",
  intro: "Keep laptop quotes and license renewal dates on one private list. Ask your AI assistant to check which laptops will be out of warranty by March.",
  label: "IT for a small team",
  card: "Hardware quotes and renewal dates",
  index: true,
  lists: {
    tasks: {
      format: "tasks",
      title: "IT tasks",
      description: "Keep passwords and personal details off this list.",
      look: "tracker",
      items: [
        {
          want: "Inventory laptops out of warranty before the budget meeting",
          status: "in_progress",
          claimedBy: "Codex",
          updates: [
            {
              title: "14 of 62 laptops are out of warranty by March",
              body: "I checked the equipment list you shared. Six laptops are over four years old, so I put them first.",
              by: "Codex",
            },
          ],
        },
        {
          want: "Renew the email filtering license",
          dueInDays: 12,
          details: "Current term ends on the 6th. 75 seats.",
          updates: [{ title: "Renewal quote matches last year's per-seat price", body: "Multi-year term saves about 8%. Waiting on you: one year or three?", by: "Claude" }],
        },
        { want: "Update firmware on the two office switches", status: "done", doneNote: "Done after hours; config backed up first." },
        { want: "Write the new-hire laptop setup checklist for the help desk wiki" },
      ],
    },
    shopping: {
      format: "shopping",
      title: "Hardware to price",
      description: "Private, for budgeting.",
      look: "sheet",
      items: [
        {
          want: "14-inch business laptop, 16 GB RAM, 512 GB SSD, 3-year warranty",
          products: [
            { title: "Workmate 14 G5, 16/512, 3-yr on-site", store: "Corridor Business IT", price: "1029.00", was: "1149.00", earlier: ["1149.00", "1089.00"], by: "Claude" },
            { title: "Fieldbook 14, 16/512, 3-yr depot", store: "Bluestem Technology", price: "949.00", by: "Grok Build", note: "Depot warranty: ship it back for repair." },
          ],
        },
        {
          want: "UPS battery backup for the network closet, 1500 VA rack-mount",
          products: [
            { title: "1500 VA line-interactive UPS, 2U", store: "Tristate Tech Supply", price: "589.00", by: "Codex" },
            { title: "1500 VA rack UPS with network card", store: "Corridor Business IT", price: "712.00", was: "799.00", by: "Gemini" },
          ],
        },
        {
          want: "24-port PoE+ managed switch",
          bought: 1,
          products: [
            { title: "24-port PoE+ L2 managed, 370W", store: "Bluestem Technology", price: "429.99", by: "Claude" },
            { title: "24-port PoE+ smart switch, 250W", store: "Netcraft Supply", price: "349.00", was: "399.00", by: "Grok", coupon: "NET10" },
          ],
        },
      ],
    },
    research: {
      format: "research",
      title: "Advisories and decisions",
      look: "doc",
      items: [
        {
          want: "Does this week's firewall advisory affect our model and firmware version?",
          accepted: 0,
          updates: [
            {
              title: "Yes for our version; fixed in the next point release",
              body: "The advisory lists our model and firmware branch. The vendor's workaround disables the affected remote-access feature.",
              links: ["https://example.com/advisories/fw-2026-11", "https://example.org/release-notes"],
              by: "Claude",
            },
            {
              title: "Only exposed if remote management is on the WAN side",
              body: "Ours is LAN-only per the config notes, which lowers urgency but doesn't remove the need to patch.",
              by: "Grok Build",
            },
          ],
        },
        {
          want: "Which password managers offer a nonprofit discount for 75 seats?",
          status: "in_progress",
          updates: [{ title: "Two of four list nonprofit pricing", body: "Both need proof of status. Discount pages linked.", links: ["https://example.com/nonprofit-pricing"], by: "Gemini" }],
        },
        { want: "Is it worth moving the file server to a cloud drive before the hardware ages out?" },
      ],
    },
  },
} satisfies Persona;
