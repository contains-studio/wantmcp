/**
 * SPEC 31 (owner, 29 Nov 2026: every owner's name shows): a list's owners in a few words. "a", "a and b", "a, b and 1
 * other", "a, b and 3 others". Without owner_handles (owners dark, or an older API), the one owner as today.
 */
export function ownersText(list: { owner_handle: string; owner_handles?: string[] }): string {
  const all = list.owner_handles?.length ? list.owner_handles : [list.owner_handle];
  if (all.length <= 2) return all.join(" and ");
  const rest = all.length - 2;
  return `${all[0]}, ${all[1]} and ${rest} ${rest === 1 ? "other" : "others"}`;
}
