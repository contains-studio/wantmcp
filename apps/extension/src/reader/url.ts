/** Page addresses without the tracking that shops and newsletters add; only https addresses are offered. */

const TRACKING = /^(utm_[a-z_]+|gclid|gclsrc|dclid|gbraid|wbraid|fbclid|msclkid|yclid|mc_cid|mc_eid|igshid|srsltid|_ga|_gl|_hsenc|_hsmi|mkt_tok|oly_anon_id|oly_enc_id|vero_id|ref|ref_|pd_rd_[a-z]+|pf_rd_[a-z]+)$/i;

/** The address without tracking parameters and without its fragment; "" when it isn't an https address. */
export function cleanUrl(raw: string, base?: string): string {
  let u: URL;
  try {
    u = new URL(raw.trim(), base);
  } catch {
    return "";
  }
  if (u.protocol !== "https:") return "";
  for (const k of [...u.searchParams.keys()]) if (TRACKING.test(k)) u.searchParams.delete(k);
  u.hash = "";
  return u.toString().replace(/\?$/, "");
}

/** An https image address, resolved against the page; "" for anything else (data:, http:, blob:). */
export function imageUrl(raw: string | null | undefined, base: string): string {
  if (!raw) return "";
  try {
    const u = new URL(raw.trim(), base);
    return u.protocol === "https:" ? u.toString() : "";
  } catch {
    return "";
  }
}

/**
 * One key per photo, whatever size was asked for: the address without its size and format parameters, and without the
 * size suffixes image hosts add ("_800x", "-300x300", "@2x"). The same photo as a thumbnail and full size is kept once.
 */
const SIZING = /^(w|h|width|height|wid|hei|size|sz|fit|crop|q|qlt|quality|fmt|format|auto|dpr|v|resize|scale|op_sharpen|imwidth)$/i;
export function photoKey(url: string): string {
  try {
    const u = new URL(url);
    for (const k of [...u.searchParams.keys()]) if (SIZING.test(k)) u.searchParams.delete(k);
    u.searchParams.sort();
    const path = u.pathname.replace(/([_-]\d{2,4}x\d{0,4}|@\dx)(?=\.\w+$)/i, "");
    return `${u.host}${path}?${u.searchParams}`.toLowerCase();
  } catch {
    return url;
  }
}

/** The site's own name from its address: "www.brightline.example" → "brightline.example". */
export function siteOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}
