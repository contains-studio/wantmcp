/** SPEC 30-era owner request (29 Nov 2026): a task's update is one field, as a comment is. */
/**
 * One text to an update: the first line is the title (cut at a word to 140 characters with "…" when longer, the whole
 * text then kept as the description), the rest the description, and the https addresses in it its links (up to 20,
 * as a writer may post on a task).
 */
export function updateBody(raw: string): { title: string; description: string; links: string[] } | null {
  const text = raw.replace(/\r\n?/g, "\n").trim();
  if (!text) return null;
  const nl = text.indexOf("\n");
  const first = (nl < 0 ? text : text.slice(0, nl)).trim();
  const rest = nl < 0 ? "" : text.slice(nl + 1).trim();
  let title = first;
  let description = rest;
  if (first.length > 140) {
    const cut = first.slice(0, 139);
    const at = cut.lastIndexOf(" ");
    title = `${(at > 60 ? cut.slice(0, at) : cut).trimEnd()}…`;
    description = text;
  }
  const links = [...new Set([...text.matchAll(/https:\/\/[^\s<>"]+/g)].map((m) => m[0].replace(/[.,;:!?)\]'’”]+$/, "")))].slice(0, 20);
  return { title, description, links };
}
