/**
 * Prices as shops write them: "$1,299.00", "1.299,00 €", "CHF 1'299.–", "649". Empty rather than guessed: a currency
 * comes only from an ISO code, a sign that means one currency, or "$"/"¥" with a page language that says which.
 */

/** ISO 4217 codes we accept when a page writes one out. */
const CODES = new Set(
  "USD EUR GBP CAD AUD NZD JPY CNY INR CHF SEK NOK DKK PLN CZK HUF RON BGN TRY ILS AED SAR ZAR BRL MXN ARS CLP COP PEN SGD HKD TWD KRW THB VND PHP IDR MYR".split(" "),
);

/** Signs that mean one currency wherever they appear. Longer first, so "US$" wins over "$". */
const SIGNS: Array<[string, string]> = [
  ["US$", "USD"], ["CA$", "CAD"], ["C$", "CAD"], ["A$", "AUD"], ["AU$", "AUD"], ["NZ$", "NZD"], ["HK$", "HKD"], ["S$", "SGD"],
  ["R$", "BRL"], ["zł", "PLN"], ["Kč", "CZK"], ["£", "GBP"], ["€", "EUR"], ["₹", "INR"], ["₩", "KRW"], ["₺", "TRY"],
  ["₪", "ILS"], ["₫", "VND"], ["฿", "THB"], ["₱", "PHP"],
];

/** "$" by the page's region: only where it is the local dollar. */
const DOLLAR_BY_REGION: Record<string, string> = { US: "USD", CA: "CAD", AU: "AUD", NZ: "NZD", SG: "SGD", HK: "HKD", MX: "MXN" };
const YEN_BY_REGION: Record<string, string> = { JP: "JPY", CN: "CNY" };

/** The region of a language tag ("en-GB" → "GB"); "" when it has none. */
export function regionOf(lang: string): string {
  const m = /^[a-z]{2,3}[-_]([a-z]{2})\b/i.exec(lang.trim());
  return m ? m[1].toUpperCase() : "";
}

/** The currency a price's text names, or "" when it doesn't say clearly. */
export function currencyIn(text: string, lang = ""): string {
  const code = /\b([A-Z]{3})\b/.exec(text);
  if (code && CODES.has(code[1])) return code[1];
  for (const [sign, cur] of SIGNS) if (text.includes(sign)) return cur;
  const region = regionOf(lang);
  if (text.includes("$")) return DOLLAR_BY_REGION[region] ?? "";
  if (text.includes("¥") || text.includes("￥")) return YEN_BY_REGION[region] ?? "";
  return "";
}

/**
 * The amount in a price's text as a decimal string with a "." ("1299.00", "649"), or "" when there is no number.
 * The last "." or "," is the decimal point when both appear; one alone is a decimal point unless exactly three digits
 * follow it (then it groups thousands).
 */
export function amountIn(text: string): string {
  const m = /\d[\d.,'’\s  ]*/.exec(text);
  if (!m) return "";
  let s = m[0].replace(/[\s  '’]/g, "").replace(/[.,]+$/, "");
  const dot = s.lastIndexOf(".");
  const comma = s.lastIndexOf(",");
  if (dot >= 0 && comma >= 0) {
    const dec = dot > comma ? "." : ",";
    const group = dec === "." ? "," : ".";
    s = s.split(group).join("").replace(dec, ".");
  } else if (dot >= 0 || comma >= 0) {
    const sep = dot >= 0 ? "." : ",";
    const parts = s.split(sep);
    const last = parts[parts.length - 1];
    if (parts.length > 2 || last.length === 3) s = parts.join("");
    else s = parts.join(".");
  }
  if (!/^\d+(\.\d+)?$/.test(s)) return "";
  return s.replace(/^0+(?=\d)/, "");
}

/** A structured-data price (schema.org says "." is the decimal point; some shops send a number). */
export function structuredAmount(v: unknown): string {
  if (typeof v === "number" && Number.isFinite(v) && v >= 0) return String(v);
  if (typeof v !== "string") return "";
  const t = v.trim();
  if (/^\d+(\.\d+)?$/.test(t)) return t;
  return amountIn(t);
}
