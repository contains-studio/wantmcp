/**
 * WCAG 2.x contrast check for account themes: everything the site draws around the eleven colors of a ThemeDoc.
 * Covers (paper panels, the home page's cover and notebook), status colors, agent tags and danger buttons are worked
 * out here in the web app (app/themes/theme-doc.ts), so they are checked here, for:
 * - the eight built-in palettes, turned into documents
 * - themes made from one color: 72 hues x 4 lightnesses x 3 tints
 * - 600 documents from arbitrary colors, after the resolver has corrected them
 */
import { resolveTheme } from "../mock/theme-resolver.ts";
import { ACCOUNT_PALETTES } from "../app/themes/account.ts";
import { hsl, mix, ratio } from "../app/themes/custom.ts";
import { paletteDoc, themeFromColor, themeTokens } from "../app/themes/theme-doc.ts";
import type { ThemeDoc } from "../app/lib/types.ts";

const docs: Array<[string, ThemeDoc]> = ACCOUNT_PALETTES.map((p) => [`built-in:${p.id}`, paletteDoc(p)]);
for (let h = 0; h < 360; h += 5)
  for (const l of [0.2, 0.45, 0.7, 0.92])
    for (const tint of ["none", "soft", "rich"] as const) {
      const accent = hsl(h, 0.85, l);
      docs.push([`color:${accent} ${tint}`, resolveTheme(themeFromColor(accent, tint)).doc]);
    }
let x = 20261224;
const any = () => `#${((x = (x * 1103515245 + 12345) & 0x7fffffff) % 0xffffff).toString(16).padStart(6, "0")}`;
for (let i = 0; i < 600; i++) {
  const input = { light: { paper: any(), ink: any(), accent: any() }, dark: { paper: any(), ink: any(), accent: any() } };
  docs.push([`random:${JSON.stringify(input)}`, resolveTheme(input).doc]);
}

let checked = 0;
const failures: string[] = [];
for (const [name, doc] of docs)
  for (const mode of ["light", "dark"] as const) {
    const t = themeTokens(doc.colors[mode]) as Record<`--${string}`, string>;
    const pair = (what: string, fg: string, bg: string, need: number) => {
      checked++;
      const r = ratio(fg, bg);
      if (r < need) failures.push(`${name} ${mode}: ${what} ${fg} on ${bg} is ${r.toFixed(2)}, needs ${need}`);
    };
    for (const cover of ["--book-lilac", "--book-mint", "--book-amber", "--book-rose", "--cover-paper"] as const) {
      for (const ink of ["--ink", "--ink-2", "--ink-3", "--want"] as const) pair(`${ink} on ${cover}`, t[ink]!, t[cover]!, 4.5);
      pair(`${cover} edge`, t["--book-edge"]!, t["--paper"]!, 3);
    }
    pair("cover text", t["--cover-ink"]!, t["--cover-paper"]!, 4.5);
    pair("cover links", t["--cover-secondary"]!, t["--cover-paper"]!, 4.5);
    pair("cover button text", t["--cover-button-ink"]!, t["--cover-button"]!, 4.5);
    pair("cover button", t["--cover-button"]!, t["--cover-paper"]!, 3);
    pair("notebook text", t["--notebook-ink"]!, t["--notebook-paper"]!, 4.5);
    for (const bg of ["--paper", "--card", "--sunk"] as const) {
      for (const s of ["--danger", "--deal", "--warn"] as const) pair(`${s} on ${bg}`, t[s]!, t[bg]!, 4.5);
      for (let i = 0; i < 8; i++) pair(`agent ${i} on ${bg}`, t[`--agent-${i}`]!, t[bg]!, 4.5);
    }
    pair("savings badge", t["--deal"]!, t["--deal-soft"]!, 4.5);
    pair("warning badge", t["--warn"]!, t["--warn-soft"]!, 4.5);
    pair("danger button", t["--danger"]!, mix(t["--card"]!, t["--danger"]!, 0.06), 4.5);
    for (const bg of ["--paper", "--card", "--sunk"] as const) pair(`error message on ${bg}`, t["--danger"]!, mix(t[bg]!, t["--danger"]!, 0.1), 4.5);
    pair("quiet button", t["--ink"]!, mix(t["--paper"]!, t["--ink"]!, 0.09), 4.5);
  }

if (failures.length) {
  console.error(failures.slice(0, 40).join("\n"));
  console.error(`\n${failures.length} of ${checked} account theme pairs fail (${docs.length} themes).`);
  process.exit(1);
}
console.log(`Account themes: ${checked} pairs across ${docs.length} themes pass, light and dark.`);
