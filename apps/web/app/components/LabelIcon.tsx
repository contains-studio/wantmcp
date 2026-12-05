import type { ReactNode } from "react";

export type LabelIconName =
  | "stethoscope"
  | "users"
  | "wallet"
  | "home"
  | "heart"
  | "briefcase"
  | "plane"
  | "check"
  | "sparkles"
  | "gift"
  | "calendar"
  | "tag"
  | "phone"
  | "cart"
  | "star"
  | "clock";

const PATHS: Record<LabelIconName, ReactNode> = {
  stethoscope: (
    <>
      <path d="M4.5 2.5v3.25a3.25 3.25 0 0 0 6.5 0V2.5" />
      <path d="M3.5 2.5h1.5M10.5 2.5H12" />
      <path d="M7.75 9v1.75a2.75 2.75 0 0 0 5.5 0V9.25" />
      <circle cx="13.25" cy="8" r="1.25" />
    </>
  ),
  users: (
    <>
      <circle cx="6" cy="5.25" r="2.25" />
      <path d="M2 13c0-2.1 1.8-3.5 4-3.5s4 1.4 4 3.5" />
      <circle cx="11.25" cy="6" r="1.65" />
      <path d="M11.25 9.75c1.55 0 2.75.95 2.75 2.5" />
    </>
  ),
  wallet: (
    <>
      <rect x="2" y="4" width="12" height="9" rx="1.75" />
      <path d="M2 6.5h12" />
      <path d="M10.5 9.5h2" />
    </>
  ),
  home: (
    <>
      <path d="M2.25 7.5 8 2.75l5.75 4.75" />
      <path d="M3.75 6.75v6a1 1 0 0 0 1 1h6.5a1 1 0 0 0 1-1v-6" />
      <path d="M6.5 13.75V9.75h3v4" />
    </>
  ),
  heart: (
    <path d="M8 13.25s-5.25-3.2-5.25-6.65a2.85 2.85 0 0 1 5.25-1.55 2.85 2.85 0 0 1 5.25 1.55c0 3.45-5.25 6.65-5.25 6.65Z" />
  ),
  briefcase: (
    <>
      <rect x="2" y="5" width="12" height="8.25" rx="1.5" />
      <path d="M5.75 5V3.75a1 1 0 0 1 1-1h2.5a1 1 0 0 1 1 1V5" />
      <path d="M2 8.75h12" />
    </>
  ),
  plane: (
    <path d="M13.5 2.5 9.6 13.5 7.5 9 3 6.9 13.5 2.5Zm0 0-6 6.5" />
  ),
  check: (
    <>
      <circle cx="8" cy="8" r="5.75" />
      <path d="m5.5 8.1 1.7 1.7 3.4-3.6" />
    </>
  ),
  sparkles: (
    <>
      <path d="M8 2.25 9.2 6.2 13.25 7.5 9.2 8.8 8 12.75 6.8 8.8 2.75 7.5 6.8 6.2 8 2.25Z" />
      <path d="M12.5 2.25v2M11.5 3.25h2" />
    </>
  ),
  gift: (
    <>
      <rect x="2.5" y="6.25" width="11" height="7" rx="1.25" />
      <path d="M2 4.5h12v1.75H2zM8 4.5v8.75" />
      <path d="M8 4.5c-.4-1.3-1.4-2-2.25-1.75-.75.22-.9 1.15-.25 1.75H8Zm0 0c.4-1.3 1.4-2 2.25-1.75.75.22.9 1.15.25 1.75H8Z" />
    </>
  ),
  calendar: (
    <>
      <rect x="2.25" y="3.5" width="11.5" height="10" rx="1.5" />
      <path d="M5.25 2v2.5M10.75 2v2.5M2.25 6.75h11.5" />
    </>
  ),
  tag: (
    <>
      <path d="M2.5 8.2V3.5a1 1 0 0 1 1-1h4.7l5.3 5.3a1.1 1.1 0 0 1 0 1.55l-4.15 4.15a1.1 1.1 0 0 1-1.55 0L2.5 8.2Z" />
      <circle cx="5.75" cy="5.75" r="0.85" fill="currentColor" stroke="none" />
    </>
  ),
  phone: (
    <path d="M4.2 2.5h2.2l1 2.75-1.35 1a8.5 8.5 0 0 0 3.7 3.7l1-1.35 2.75 1v2.2a1.25 1.25 0 0 1-1.3 1.25C6.8 13.05 2.95 9.2 2.95 3.8A1.25 1.25 0 0 1 4.2 2.5Z" />
  ),
  cart: (
    <>
      <path d="M2 3h1.8l1.4 6.5h6.9l1.4-4.75H4.5" />
      <circle cx="6" cy="12.5" r="1" />
      <circle cx="11.5" cy="12.5" r="1" />
    </>
  ),
  star: (
    <path d="m8 2.25 1.75 3.55 3.9.57-2.82 2.75.67 3.88L8 11.15 4.5 13l.67-3.88L2.35 6.37l3.9-.57L8 2.25Z" />
  ),
  clock: (
    <>
      <circle cx="8" cy="8" r="5.75" />
      <path d="M8 4.75V8l2.25 1.5" />
    </>
  ),
};

const RULES: Array<[RegExp, LabelIconName]> = [
  [/\b(health|medical|doctor|dentist|vet|fitness|gym|wellness|clinic)\b/i, "stethoscope"],
  [/\b(kids?|family|children|parent|school|team|friends?|people)\b/i, "users"],
  [/\b(financ(e|es|ial)|money|budget|bills?|tax(es)?|bank|pay)\b/i, "wallet"],
  [/\b(home|house|apartment|chores?|cleaning|garden|yard|repair)\b/i, "home"],
  [/\b(personal|self|life|love|wellbeing|care)\b/i, "heart"],
  [/\b(work|office|job|career|client|project|business|admin)\b/i, "briefcase"],
  [/\b(travel|trip|flight|vacation|holiday|pack(ing)?)\b/i, "plane"],
  [/\b(to\s?do|tasks?|general|misc|checklist|done)\b/i, "check"],
  [/\b(idea|ideas|creative|magic|ai|agent|fun|hobby)\b/i, "sparkles"],
  [/\b(gift|gifts|birthday|party|present|celebrat)\b/i, "gift"],
  [/\b(calendar|event|events|schedule|meeting|appointment)\b/i, "calendar"],
  [/\b(call|calls|phone|contact|follow[\s-]?up|reach)\b/i, "phone"],
  [/\b(shop|shopping|errand|errands|grocer(y|ies)|buy|store)\b/i, "cart"],
  [/\b(star|starred|favorite|focus|goal|goals|important|top)\b/i, "star"],
  [/\b(someday|later|waiting|remind|time|routine|weekly)\b/i, "clock"],
];

/** Deterministic client-side icon mapping for a label name. */
export function labelIconFor(name: string): LabelIconName {
  const cleaned = name.trim();
  for (const [pattern, icon] of RULES) {
    if (pattern.test(cleaned)) return icon;
  }
  return "tag";
}

export function LabelIcon({
  name,
  label,
  size = 16,
  className = "",
}: {
  name?: LabelIconName;
  /** Optional label text to infer the icon from when `name` is omitted. */
  label?: string;
  size?: number;
  className?: string;
}) {
  const iconName = name ?? (label ? labelIconFor(label) : "tag");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {PATHS[iconName]}
    </svg>
  );
}
