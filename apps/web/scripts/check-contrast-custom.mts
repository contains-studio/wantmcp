/** MOCK: every custom-theme seed (presets, swatches, and 360 hues x 3 tints) through the same AA pairs as check-contrast. */
import { derive, PRESETS, ratio, SWATCHES, type Seed } from "../app/themes/custom.ts";
const P: Array<[string, string, string, number]> = [
  ["ink","paper",4.5],["ink","card",4.5],["ink","sunk",4.5],["ink2","card",4.5],["ink2","paper",4.5],["ink3","card",4.5],["ink3","paper",4.5],
  ["wantInk","want",4.5],["deal","dealSoft",4.5],["deal","card",4.5],["warn","warnSoft",4.5],["danger","card",4.5],["ink","wantSoft",4.5],["want","card",3],
].map(([a,b,n]) => [`${a}/${b}`, a as string, b as string, n as number]);
const seeds: Array<[string, Seed]> = [...PRESETS.map((p) => [p.slug, p.seed] as [string, Seed]), ...SWATCHES.map((s) => [s, { accent: s, tint: "soft" }] as [string, Seed])];
for (let h = 0; h < 360; h += 5) for (const l of ["#", 0.3, 0.5, 0.75, 0.95]) for (const tint of ["none", "soft", "rich"] as const) {
  if (l === "#") continue;
  const c = `hsl(${h},90%,${(l as number) * 100}%)`;
  // hsl -> hex via derive's own math: build a hex through a tiny converter
  const k = (n: number) => (n + h / 30) % 12, a = 0.9 * Math.min(l as number, 1 - (l as number));
  const hex = "#" + [0, 8, 4].map((n) => Math.round(((l as number) - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))) * 255).toString(16).padStart(2, "0")).join("");
  seeds.push([`${c} ${tint}`, { accent: hex, tint }]);
}
let fail = 0;
for (const [name, seed] of seeds) {
  const d = derive(seed);
  for (const m of ["light", "dark"] as const) {
    const p = d[m] as any, a = d.accents[m];
    for (const [label, fg, bg, need] of P) if (ratio(p[fg], p[bg]) < need) { fail++; console.log(`FAIL ${name} ${m} ${label} ${ratio(p[fg], p[bg]).toFixed(2)}`); }
    for (const [label, fg, bg] of [["band", a.bandInk, a.band], ["hot", a.barInk, a.hot], ["cool", a.barInk, a.cool]]) if (ratio(fg, bg) < 4.5) { fail++; console.log(`FAIL ${name} ${m} ${label}`); }
  }
}
console.log(fail ? `${fail} failures` : `All ${seeds.length} seeds pass AA in light and dark (${seeds.length * 34} pairs).`);
process.exit(fail ? 1 : 0);
