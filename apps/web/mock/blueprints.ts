/**
 * Curated miniapp blueprints for the mock API (SPEC 34 Phase 3).
 * Dark-gated behind `user.routines?.blueprints === true`.
 */
import type { MiniappBlueprint, MiniappBlueprintSummary } from "../app/lib/types.ts";

export const MOCK_BLUEPRINTS: readonly MiniappBlueprint[] = [
  {
    slug: "apartment-hunt",
    version: 1,
    name: "Apartment Hunt",
    tagline: "Compare rentals by rent, move-in date, commute, and tour stage on a board.",
    format: "tasks",
    theme: "board",
    group_by: "stage",
    reactions: ["Tour", "Maybe", "Pass"],
    field_count: 6,
    routine_count: 2,
    has_skill_starter: true,
    seed_item_count: 2,
    fields: [
      { key: "rent", type: "number" },
      { key: "stage", type: "choice", options: ["New", "Touring", "Applied", "Shortlist", "Rejected"] },
      { key: "move_in", type: "date" },
      { key: "commute_min", type: "number" },
      { key: "sqft", type: "number" },
      { key: "listing", type: "link" },
    ],
    routines: [
      {
        kind: "agent_check",
        name: "Check apartment listings weekly",
        schedule: { every: "week", interval: 1, days: ["fri"], time: "09:00" },
        settings: {
          agent_id: "any",
          prices_older_than_days: null,
          stuck_after_days: 5,
          instruction: "Check if open listings are still available, note rent drops, and fill in missing commute or square footage.",
          stateful: true,
        },
      },
      {
        kind: "due_reminders",
        name: "Remind me before tour and application deadlines",
        schedule: null,
        settings: { lead_days: [1, 3], overdue: "once" },
      },
    ],
    skill_starter: {
      title: "How I hunt for apartments",
      description: "Whenever you search for or compare apartments for me",
      body_template: [
        "Budget: up to $2,800/month including utilities.",
        "",
        "Must-haves: in-unit laundry, natural light, under 30 minutes to transit.",
        "",
        "Dealbreakers: ground-floor street-facing units, broker fees over 1 month, no dishwasher.",
        "",
        "Always check whether the listing is still active and note any hidden parking or pet fees.",
      ].join("\n"),
    },
    seed_items: [
      {
        text: "Maple St 2BR corner unit",
        details: "South-facing living room, in-unit washer/dryer, 6 min walk to station.",
        fields: {
          rent: 2650,
          stage: "Touring",
          move_in: "2027-01-15",
          commute_min: 22,
          sqft: 920,
          listing: "https://apartments.example.com/maple-st-2br",
        },
      },
      {
        text: "Parkside 1BR + den",
        details: "Renovated kitchen, bike storage, quiet courtyard view.",
        fields: {
          rent: 2450,
          stage: "New",
          move_in: "2027-02-01",
          commute_min: 18,
          sqft: 780,
          listing: "https://apartments.example.com/parkside-1br",
        },
      },
    ],
  },
  {
    slug: "vendor-quotes",
    version: 1,
    name: "Vendor Quotes",
    tagline: "Collect bids side by side with pricing, lead times, and quote expiry dates.",
    format: "tasks",
    theme: "sheet",
    group_by: null,
    reactions: ["Shortlist", "Backup", "Skip"],
    field_count: 5,
    routine_count: 2,
    has_skill_starter: true,
    seed_item_count: 2,
    fields: [
      { key: "quote", type: "number" },
      { key: "stage", type: "choice", options: ["Requested", "Received", "Negotiating", "Selected"] },
      { key: "lead_days", type: "number" },
      { key: "valid_until", type: "date" },
      { key: "website", type: "link" },
    ],
    routines: [
      {
        kind: "agent_check",
        name: "Follow up on pending vendor quotes",
        schedule: { every: "week", interval: 1, days: ["tue"], time: "09:00" },
        settings: {
          agent_id: "any",
          prices_older_than_days: null,
          stuck_after_days: 4,
          instruction: "Flag quotes missing pricing or lead time, and check if any quote is about to expire.",
          stateful: true,
        },
      },
      {
        kind: "due_reminders",
        name: "Remind me before quotes expire",
        schedule: null,
        settings: { lead_days: [1, 7], overdue: "once" },
      },
    ],
    skill_starter: {
      title: "How I compare vendor quotes",
      description: "Whenever you gather or compare vendor quotes for me",
      body_template: [
        "Always normalize quotes to include delivery, installation, and taxes.",
        "",
        "Prefer licensed, insured vendors with at least 2 years of warranty.",
        "",
        "Flag any quote that requires more than 30% upfront deposit or expires within 7 days.",
      ].join("\n"),
    },
    seed_items: [
      {
        text: "Northside HVAC heat pump install",
        details: "Includes electrical panel check and 10-year parts warranty.",
        fields: {
          quote: 11800,
          stage: "Received",
          lead_days: 14,
          valid_until: "2027-01-10",
          website: "https://northside-hvac.example.com",
        },
      },
      {
        text: "Summit Comfort Systems",
        details: "Waiting on itemized labor breakdown.",
        fields: {
          quote: 10950,
          stage: "Requested",
          lead_days: 21,
          valid_until: "2027-01-20",
          website: "https://summit-comfort.example.com",
        },
      },
    ],
  },
  {
    slug: "price-watch",
    version: 1,
    name: "Price Watch",
    tagline: "Track target prices across stores with instant field-match alerts and optional web search.",
    format: "shopping",
    theme: "tracker",
    group_by: null,
    reactions: ["Buy now", "Wait", "Skip"],
    field_count: 5,
    routine_count: 3,
    has_skill_starter: true,
    seed_item_count: 2,
    fields: [
      { key: "target_price", type: "number" },
      { key: "current_price", type: "number" },
      { key: "store", type: "choice", options: ["Direct", "Amazon", "Best Buy", "REI", "Other"] },
      { key: "checked_on", type: "date" },
      { key: "product_page", type: "link" },
    ],
    routines: [
      {
        kind: "agent_check",
        name: "Recheck watched prices",
        schedule: { every: "week", interval: 1, days: ["mon", "thu"], time: "09:00" },
        settings: {
          agent_id: "any",
          prices_older_than_days: 3,
          stuck_after_days: 7,
          instruction: "Verify prices directly on authorized retailer pages and update current_price and checked_on.",
          stateful: true,
        },
      },
      {
        kind: "field_watch",
        name: "Alert when a watched item drops under $250",
        schedule: null,
        settings: {
          trigger: {
            all: [{ field: "current_price", op: "lte", value: 250 }],
            cooldown_hours: 24,
          },
          asking: true,
          urgency_hint: "at_once",
        },
      },
      {
        kind: "exa_search",
        name: "Search the web for better deals",
        schedule: { every: "week", interval: 1, days: ["wed"], time: "09:00" },
        settings: {},
        default_paused: true,
      },
    ],
    skill_starter: {
      title: "How I watch prices",
      description: "Whenever you check prices or deals for me",
      body_template: [
        "Only count prices from authorized retailers; skip refurbished, open-box, and third-party marketplace sellers.",
        "",
        "Include shipping cost when comparing against my target price.",
        "",
        "Note whether a discount requires a coupon code or membership.",
      ].join("\n"),
    },
    seed_items: [
      {
        text: "Noise-cancelling travel headphones",
        details: "Midnight or silver, new in box.",
        fields: {
          target_price: 249,
          current_price: 299,
          store: "Best Buy",
          checked_on: "2026-11-29",
          product_page: "https://shop.example.com/headphones",
        },
      },
      {
        text: "27-inch 4K USB-C monitor",
        details: "Matte IPS panel with 65W+ power delivery.",
        fields: {
          target_price: 380,
          current_price: 429,
          store: "Direct",
          checked_on: "2026-11-29",
          product_page: "https://shop.example.com/monitor-27",
        },
      },
    ],
  },
  {
    slug: "job-pipeline",
    version: 1,
    name: "Job Pipeline",
    tagline: "Organize roles by interview stage, compensation, location, and application deadlines.",
    format: "tasks",
    theme: "board",
    group_by: "stage",
    reactions: ["Apply", "Maybe", "Pass"],
    field_count: 6,
    routine_count: 2,
    has_skill_starter: true,
    seed_item_count: 2,
    fields: [
      { key: "comp", type: "number" },
      { key: "stage", type: "choice", options: ["Saved", "Applied", "Interview", "Offer", "Passed"] },
      { key: "deadline", type: "date" },
      { key: "location", type: "choice", options: ["Remote", "Hybrid", "On-site"] },
      { key: "role_link", type: "link" },
      { key: "referral", type: "choice", options: ["Yes", "No"] },
    ],
    routines: [
      {
        kind: "agent_check",
        name: "Check open roles and follow-ups",
        schedule: { every: "week", interval: 1, days: ["thu"], time: "09:00" },
        settings: {
          agent_id: "any",
          prices_older_than_days: null,
          stuck_after_days: 7,
          instruction: "Check whether saved roles are still open and flag applications with no update for over a week.",
          stateful: true,
        },
      },
      {
        kind: "due_reminders",
        name: "Remind me before application deadlines",
        schedule: null,
        settings: { lead_days: [1, 3], overdue: "once" },
      },
    ],
    skill_starter: {
      title: "How I evaluate job openings",
      description: "Whenever you research roles or track job applications for me",
      body_template: [
        "Target roles: Senior or Staff Product Engineer, remote or hybrid.",
        "",
        "Base compensation floor: $185,000. Prefer small to mid-sized product teams.",
        "",
        "Summarize the team's tech stack, reporting line, and any recent product launches before I apply.",
      ].join("\n"),
    },
    seed_items: [
      {
        text: "Staff Product Engineer at Northstar",
        details: "Small core team building collaborative workflow tools.",
        fields: {
          comp: 210000,
          stage: "Interview",
          deadline: "2027-01-12",
          location: "Remote",
          role_link: "https://jobs.example.com/northstar-staff-eng",
          referral: "Yes",
        },
      },
      {
        text: "Senior Full-Stack Engineer at Harbor",
        details: "TypeScript and Postgres stack; hybrid 2 days/week.",
        fields: {
          comp: 195000,
          stage: "Saved",
          deadline: "2027-01-20",
          location: "Hybrid",
          role_link: "https://jobs.example.com/harbor-senior-fs",
          referral: "No",
        },
      },
    ],
  },
];

export function blueprintSummary(bp: MiniappBlueprint): MiniappBlueprintSummary {
  const { fields: _f, routines: _r, skill_starter: _s, seed_items: _i, ...summary } = bp;
  return summary;
}

export function findBlueprint(slug: string): MiniappBlueprint | undefined {
  return MOCK_BLUEPRINTS.find((bp) => bp.slug === slug);
}

/** Whether a blueprint has at least one routine that sends notices (and therefore requires `follow`). */
export function blueprintNeedsFollow(bp: Pick<MiniappBlueprint, "routines">): boolean {
  return bp.routines.some((r) => r.kind !== "exa_search" && r.kind !== "restock" && r.kind !== "list_changes");
}
