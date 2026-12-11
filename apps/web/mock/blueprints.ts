/**
 * Curated miniapp blueprints for the mock API (SPEC 34 Phase 3).
 * Dark-gated behind `user.routines?.blueprints === true`.
 */
import type { MiniappBlueprint, MiniappBlueprintSummary } from "../app/lib/types.ts";

export const MOCK_BLUEPRINTS: readonly MiniappBlueprint[] = [
  {
    slug: "apartment-hunt",
    version: 1,
    source: "curated",
    visibility: "public",
    name: "Apartment Hunt",
    tagline: "Compare rentals by rent, move-in date, commute, and tour stage on a board.",
    format: "tasks",
    theme: "board",
    group_by: "stage",
    reactions: ["Tour", "Maybe", "Pass"],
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
    source: "curated",
    visibility: "public",
    name: "Vendor Quotes",
    tagline: "Collect bids side by side with pricing, lead times, and quote expiry dates.",
    format: "tasks",
    theme: "sheet",
    group_by: null,
    reactions: ["Shortlist", "Backup", "Skip"],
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
    source: "curated",
    visibility: "public",
    name: "Price Watch",
    tagline: "Track target prices across stores with instant field-match alerts and optional web search.",
    format: "shopping",
    theme: "tracker",
    group_by: null,
    reactions: ["Buy now", "Wait", "Skip"],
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
    source: "curated",
    visibility: "public",
    name: "Job Pipeline",
    tagline: "Organize roles by interview stage, compensation, location, and application deadlines.",
    format: "tasks",
    theme: "board",
    group_by: "stage",
    reactions: ["Apply", "Maybe", "Pass"],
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
  {
    slug: "deep-research",
    version: 1,
    source: "curated",
    visibility: "public",
    name: "Deep Research",
    tagline: "Work through open questions with confidence ratings, cited sources, and crisp takeaways in a document.",
    format: "research",
    theme: "doc",
    group_by: null,
    reactions: ["Solid", "Need source", "Outdated"],
    fields: [
      { key: "stage", type: "choice", options: ["Question", "Investigating", "Verified", "Decided"] },
      { key: "confidence", type: "choice", options: ["Low", "Medium", "High"] },
      { key: "source_url", type: "link" },
      { key: "key_takeaway", type: "text" },
    ],
    routines: [
      {
        kind: "agent_check",
        name: "Check open research questions",
        schedule: { every: "week", interval: 1, days: ["wed"], time: "09:00" },
        settings: {
          agent_id: "any",
          prices_older_than_days: null,
          stuck_after_days: 5,
          instruction: "Verify claims with primary sources, update confidence, and summarize key takeaways.",
          stateful: true,
        },
      },
      {
        kind: "weekly_summary",
        name: "Weekly research digest",
        schedule: { every: "week", interval: 1, days: ["fri"], time: "17:00" },
        settings: {},
      },
    ],
    skill_starter: {
      title: "How I run deep research",
      description: "Whenever you investigate questions or synthesize sources for me",
      body_template: [
        "Prefer primary sources, peer-reviewed papers, or official documentation over blog summaries.",
        "",
        "Always note the publication date and call out disagreements between credible sources.",
        "",
        "Keep key_takeaway to one concrete sentence I can act on.",
      ].join("\n"),
    },
    seed_items: [
      {
        text: "Does an air-to-water heat pump pay back faster than air-to-air?",
        details: "Comparing 15-year operating costs in a cold climate with existing radiators.",
        fields: {
          stage: "Verified",
          confidence: "High",
          source_url: "https://research.example.org/heat-pump-payback",
          key_takeaway: "Air-to-air is 35% cheaper upfront unless keeping hydronic radiators.",
        },
      },
      {
        text: "Which home battery chemistries hold capacity best after 3,000 cycles?",
        details: "Focus on LFP vs NMC in unheated garages.",
        fields: {
          stage: "Investigating",
          confidence: "Medium",
          source_url: "https://research.example.org/lfp-cycle-life",
          key_takeaway: "LFP retains >80% capacity past 3,500 cycles but needs cold-weather heating.",
        },
      },
    ],
  },
  {
    slug: "trip-planner",
    version: 1,
    source: "curated",
    visibility: "public",
    name: "Trip Planner",
    tagline: "Organize flights, stays, and activities by booking stage with estimated costs and booking deadlines.",
    format: "tasks",
    theme: "board",
    group_by: "booked",
    reactions: ["Must do", "Maybe", "Skip"],
    fields: [
      { key: "category", type: "choice", options: ["Flight", "Stay", "Activity", "Transit", "Food"] },
      { key: "est_cost", type: "number" },
      { key: "book_by", type: "date" },
      { key: "booked", type: "choice", options: ["Idea", "Researching", "Shortlisted", "Booked"] },
      { key: "link", type: "link" },
    ],
    routines: [
      {
        kind: "agent_check",
        name: "Check availability and fares weekly",
        schedule: { every: "week", interval: 1, days: ["tue"], time: "09:00" },
        settings: {
          agent_id: "any",
          prices_older_than_days: null,
          stuck_after_days: 5,
          instruction: "Check whether shortlisted stays and activities still have availability and flag price jumps.",
          stateful: true,
        },
      },
      {
        kind: "due_reminders",
        name: "Remind me before booking deadlines",
        schedule: null,
        settings: { lead_days: [1, 7], overdue: "once" },
      },
    ],
    skill_starter: {
      title: "How I plan trips",
      description: "Whenever you research flights, stays, or itineraries for me",
      body_template: [
        "Prefer nonstop flights or single layovers under 2 hours.",
        "",
        "Stays should be walkable to transit with free cancellation until at least 7 days before check-in.",
        "",
        "Include estimated per-person cost in USD.",
      ].join("\n"),
    },
    seed_items: [
      {
        text: "Direct flight SFO to KIX",
        details: "Window seat, carry-on included.",
        fields: {
          category: "Flight",
          est_cost: 920,
          book_by: "2027-02-10",
          booked: "Shortlisted",
          link: "https://travel.example.com/sfo-kix",
        },
      },
      {
        text: "Machiyado boutique stay in Kyoto",
        details: "4 nights near Karasuma Oike station.",
        fields: {
          category: "Stay",
          est_cost: 760,
          book_by: "2027-02-15",
          booked: "Booked",
          link: "https://travel.example.com/kyoto-stay",
        },
      },
    ],
  },
  {
    slug: "gift-guide",
    version: 1,
    source: "curated",
    visibility: "public",
    name: "Gift Guide",
    tagline: "Keep gift ideas, budgets, recipients, and occasion dates organized from idea to wrapped.",
    format: "shopping",
    theme: "board",
    group_by: "stage",
    reactions: ["Love it", "Backup", "Skip"],
    fields: [
      { key: "stage", type: "choice", options: ["Idea", "Shortlisted", "Ordered", "Wrapped"] },
      { key: "budget", type: "number" },
      { key: "recipient", type: "choice", options: ["Partner", "Family", "Friend", "Coworker"] },
      { key: "occasion_date", type: "date" },
      { key: "store_link", type: "link" },
    ],
    routines: [
      {
        kind: "agent_check",
        name: "Check stock and shipping cutoffs",
        schedule: { every: "week", interval: 1, days: ["mon"], time: "09:00" },
        settings: {
          agent_id: "any",
          prices_older_than_days: 7,
          stuck_after_days: 7,
          instruction: "Check stock and delivery windows before upcoming occasion dates.",
          stateful: true,
        },
      },
      {
        kind: "due_reminders",
        name: "Remind me before occasion dates",
        schedule: null,
        settings: { lead_days: [3, 14], overdue: "once" },
      },
      {
        kind: "exa_search",
        name: "Search the web for gift ideas",
        schedule: { every: "week", interval: 1, days: ["thu"], time: "09:00" },
        settings: {},
        default_paused: true,
      },
    ],
    skill_starter: {
      title: "How I pick gifts",
      description: "Whenever you brainstorm or source gifts for me",
      body_template: [
        "Favor practical, well-crafted everyday objects from independent makers.",
        "",
        "Avoid novelty gadgets and generic gift baskets.",
        "",
        "Always check shipping times so gifts arrive at least 3 days before the occasion.",
      ].join("\n"),
    },
    seed_items: [
      {
        text: "Japanese pour-over coffee kettle",
        details: "Matte black gooseneck, stovetop compatible.",
        fields: {
          stage: "Shortlisted",
          budget: 85,
          recipient: "Partner",
          occasion_date: "2027-02-14",
          store_link: "https://shop.example.com/pour-over-kettle",
        },
      },
      {
        text: "Merino wool throw blanket",
        details: "Oatmeal or forest green, machine washable.",
        fields: {
          stage: "Idea",
          budget: 140,
          recipient: "Family",
          occasion_date: "2027-03-08",
          store_link: "https://shop.example.com/merino-throw",
        },
      },
    ],
  },
  {
    slug: "reading-list",
    version: 1,
    source: "curated",
    visibility: "public",
    name: "Reading List",
    tagline: "Queue books, papers, and podcasts with media type, status, who recommended it, and ratings.",
    format: "research",
    theme: "sheet",
    group_by: "status_stage",
    reactions: ["Must read", "Liked", "Pass"],
    fields: [
      { key: "media_type", type: "choice", options: ["Book", "Article", "Paper", "Podcast", "Video"] },
      { key: "status_stage", type: "choice", options: ["Queued", "Reading", "Finished", "Notes Saved"] },
      { key: "recommended_by", type: "text" },
      { key: "rating", type: "number" },
      { key: "source_link", type: "link" },
    ],
    routines: [
      {
        kind: "weekly_summary",
        name: "Weekly reading recap",
        schedule: { every: "week", interval: 1, days: ["sun"], time: "18:00" },
        settings: {},
      },
      {
        kind: "agent_check",
        name: "Enrich queued reading items",
        schedule: { every: "week", interval: 1, days: ["thu"], time: "09:00" },
        settings: {
          agent_id: "any",
          prices_older_than_days: null,
          stuck_after_days: 14,
          instruction: "Add concise summaries and verify source links for newly queued books, papers, and articles.",
          stateful: true,
        },
      },
    ],
    skill_starter: {
      title: "How I curate my reading list",
      description: "Whenever you add or summarize books, articles, or papers for me",
      body_template: [
        "Include estimated reading time or page count in details.",
        "",
        "Highlight the central thesis in 2 sentences without spoiling narrative books.",
      ].join("\n"),
    },
    seed_items: [
      {
        text: "The Timeless Way of Building",
        details: "Christopher Alexander on pattern languages in architecture and design.",
        fields: {
          media_type: "Book",
          status_stage: "Reading",
          recommended_by: "Maya",
          rating: 5,
          source_link: "https://books.example.org/timeless-way",
        },
      },
      {
        text: "Local-First Software: You Own Your Data",
        details: "Ink & Switch essay on CRDTs and offline-first collaboration.",
        fields: {
          media_type: "Paper",
          status_stage: "Queued",
          recommended_by: "Sam",
          rating: 4,
          source_link: "https://papers.example.org/local-first",
        },
      },
    ],
  },
  {
    slug: "appointments",
    version: 1,
    source: "curated",
    visibility: "public",
    name: "Appointments",
    tagline: "Keep appointments, follow-ups, calls, and errands organized with 7-day and 2-day reminders for appointments.",
    format: "tasks",
    theme: "board",
    group_by: "type",
    reactions: ["Confirmed", "Reschedule", "Cancel"],
    fields: [
      { key: "type", type: "choice", options: ["Appointment", "Follow-up", "Call", "Errand"] },
      { key: "booking_link", type: "link" },
    ],
    routines: [
      {
        kind: "due_reminders",
        name: "Remind me before appointments",
        schedule: null,
        settings: {
          lead_days: [7, 2],
          overdue: "once",
          field_trigger: {
            all: [{ field: "type", op: "is", value: "Appointment" }],
          },
        },
      },
    ],
    seed_items: [
      {
        text: "Dentist 6-month cleaning",
        details: "Bring updated insurance card; 24h cancellation policy.",
        fields: {
          type: "Appointment",
          booking_link: "https://clinic.example.com/appointments/dentist",
        },
      },
      {
        text: "Send lab results to primary care doctor",
        details: "Upload PDF through patient portal after bloodwork.",
        fields: {
          type: "Follow-up",
          booking_link: "https://clinic.example.com/portal",
        },
      },
    ],
  },
  {
    slug: "places",
    version: 1,
    source: "curated",
    visibility: "public",
    name: "Places",
    tagline: "Restaurants to try, sights for a trip, shops to visit, on a map. Tick each off once you've been.",
    format: "tasks",
    theme: "map",
    group_by: null,
    reactions: ["Must go", "Maybe", "Skip"],
    fields: [
      { key: "kind", type: "choice", options: ["Eat", "Drink", "See", "Shop", "Stay"] },
      { key: "book_by", type: "date" },
      { key: "link", type: "link" },
    ],
    routines: [
      {
        kind: "agent_check",
        name: "Check places to book before their book-by dates",
        schedule: { every: "week", interval: 1, days: ["tue", "fri"], time: "09:00" },
        settings: {
          agent_id: "any",
          stateful: true,
          prices_older_than_days: null,
          stuck_after_days: 7,
          field_trigger: {
            all: [{ field: "book_by", op: "within_days", days: 5 }],
          },
          wake_on: "both",
        },
      },
      {
        kind: "due_reminders",
        name: "Remind me to book places by their book-by dates",
        schedule: null,
        settings: { lead_days: [7, 3, 0], overdue: "once" },
      },
    ],
    skill_starter: {
      title: "How I keep my places",
      description: "Give every place its point on the map, book nothing without asking, and keep private lists private.",
      body_template: [
        "# How I keep my places",
        "",
        "- **Point on the map:** Send `place` with the name, the address, and `lat`/`lng` you found yourself. The Want MCP never looks addresses up.",
        "- **Kind and booking:** Set `kind` (`Eat`, `Drink`, `See`, `Shop`, `Stay`); for a place that needs a booking, set `book_by` and the `link`.",
        "- **Booking boundary:** Never reserve, book or buy anything without asking via `ask_owner`.",
      ].join("\n"),
    },
    seed_items: [
      {
        text: "A small place for dinner the locals like",
        details: "Example place: ask your agent to add real ones with their address and point on the map.",
        fields: { kind: "Eat" },
      },
      {
        text: "The view from the old town walls",
        details: "Example place: tick it off once you've been.",
        fields: { kind: "See" },
      },
    ],
  },
];

export function blueprintSummary(bp: MiniappBlueprint): MiniappBlueprintSummary {
  return {
    slug: bp.slug,
    version: bp.version,
    name: bp.name,
    tagline: bp.tagline,
    format: bp.format,
    theme: bp.theme,
    group_by: bp.group_by,
    reactions: bp.reactions ? [...bp.reactions] : null,
    field_count: bp.fields.length,
    routine_count: bp.routines.length,
    has_skill_starter: Boolean(bp.skill_starter),
    seed_item_count: bp.seed_items?.length ?? 0,
    ...(bp.source ? { source: bp.source } : {}),
    ...(bp.visibility ? { visibility: bp.visibility } : {}),
    ...(bp.owner_handle !== undefined ? { owner_handle: bp.owner_handle } : {}),
    ...(bp.mine !== undefined ? { mine: bp.mine } : {}),
    ...(bp.install_count !== undefined ? { install_count: bp.install_count } : {}),
  };
}

export function findBlueprint(slug: string): MiniappBlueprint | undefined {
  return MOCK_BLUEPRINTS.find((bp) => bp.slug === slug);
}

/** Whether a blueprint has at least one routine that sends notices (and therefore requires `follow`). */
export function blueprintNeedsFollow(bp: Pick<MiniappBlueprint, "routines">): boolean {
  return bp.routines.some((r) => r.kind !== "exa_search" && r.kind !== "restock" && r.kind !== "list_changes");
}
