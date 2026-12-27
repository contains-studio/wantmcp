/**
 * The /for pages each have three sample lists. Some add first-party instructions or a guide
 * comparing products with links to the sources.
 */
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { test } from "node:test";
import { UK_SPELLINGS } from "./spelling.ts";
import { guideParts, guidePlain, guideSources, isPersonaFile, personaPath, relatedPersonas, type Persona } from "./personas.ts";
import { CHECKED, SRC } from "./sources.ts";
import { buildSample, type SampleListSpec } from "./samples.ts";

const DIR = new URL("../../content/personas/", import.meta.url);
const files = readdirSync(DIR).filter(isPersonaFile);
const personas: Persona[] = await Promise.all(files.map(async (f) => (await import(new URL(f, DIR).href)).default as Persona));

/** Real retailers, brands and marketplaces: never paired with an invented price (matched as whole words). */
const DENY = [
  "amazon", "walmart", "target.com", "best buy", "bestbuy", "costco", "home depot", "lowe's", "ikea", "wayfair", "etsy", "ebay",
  "apple store", "apple watch", "airpods", "iphone", "ipad", "macbook", "samsung", "sony", "playstation", "xbox", "nintendo", "dyson",
  "kitchenaid", "lg", "bose", "kohl's", "macy's", "newegg", "chewy", "instacart", "sam's club", "trader joe's", "whole foods",
  "staples", "office depot", "rei", "nordstrom", "zara", "h&m", "uniqlo", "nike", "adidas", "lego", "vitamix", "instant pot",
  "roomba", "peloton",
].map((w) => new RegExp(`(^|[^a-z])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`, "i"));
/** UK-only words ("flat" only in its apartment sense), and the site's list of British spellings (spelling.ts). */
const UK = [
  /£/, /\bGBP\b/, /\bflatmates?\b/i, /\b(new|small|rented|shared|moving|one-bed|two-bed|student) flat\b/i, /\b3-bed\b/i, /\bsemi-detached\b/i,
  /removal (firm|compan)/i, /\bpostcode/i, /\borganis/i, /\bnappies\b/i, /\btrainers\b/i,
  /\bmum\b/i, /\bholiday let/i, /\bcouncil tax/i, /\bjumper\b/i, /\bfortnight/i, /\bhoover\b/i,
  ...UK_SPELLINGS.map(([re]) => re),
];

const texts = (l: SampleListSpec): string[] => [
  l.title,
  l.description ?? "",
  ...l.items.flatMap((i) => [i.want, i.details ?? "", i.doneNote ?? "", ...(i.products ?? []).flatMap((p) => [p.title, p.store, p.note ?? "", p.coupon ?? ""]), ...(i.updates ?? []).flatMap((u) => [u.title, u.body, ...(u.links ?? [])])]),
];
const pageTexts = (p: Persona) => [
  p.title, p.description, p.h1, p.intro, p.label, ...texts(p.lists.shopping), ...texts(p.lists.tasks), ...texts(p.lists.research),
  ...(p.howTo ? [p.howTo.prompt, ...p.howTo.questions.flatMap(({ q, a }) => [q, a])] : []),
];

test("each page has one slug filename and a distinct position", () => {
  assert.equal(isPersonaFile("my-list 2.ts"), false);
  for (const [i, p] of personas.entries()) assert.equal(`${p.slug}.ts`, files[i]);
  assert.deepEqual(personas.map((p) => p.order).sort((a, b) => a - b), personas.map((_, i) => i + 1));
});

test("slugs, titles, headings and descriptions are unique", () => {
  for (const key of ["slug", "title", "h1", "description"] as const) {
    const seen = new Set(personas.map((p) => p[key].toLowerCase()));
    assert.equal(seen.size, personas.length, `duplicate ${key}`);
  }
  for (const p of personas) assert.match(p.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
});

test("titles and meta descriptions are within length", () => {
  for (const p of personas) {
    assert.ok(p.title.length >= 25 && p.title.length <= 60, `${p.slug}: title is ${p.title.length} characters`);
    assert.ok(p.description.length >= 110 && p.description.length <= 160, `${p.slug}: description is ${p.description.length} characters`);
    assert.ok(p.intro.length <= 220, `${p.slug}: intro is ${p.intro.length} characters`);
  }
});

test("three lists, one per format, each with at least three wants", () => {
  for (const p of personas) {
    for (const f of ["shopping", "tasks", "research"] as const) {
      const l = p.lists[f];
      assert.equal(l.format, f, `${p.slug}: ${f} list has format ${l.format}`);
      assert.ok(l.items.length >= 3, `${p.slug}: ${f} list has ${l.items.length} wants`);
    }
    assert.ok(p.lists.shopping.items.some((i) => (i.products ?? []).length > 0), `${p.slug}: no products`);
  }
});

test("every price is a plain US dollar amount", () => {
  for (const p of personas)
    for (const item of p.lists.shopping.items)
      for (const pr of item.products ?? []) for (const v of [pr.price, pr.was, ...(pr.earlier ?? [])].filter(Boolean)) assert.match(v!, /^\d+(\.\d{2})?$/, `${p.slug}: price ${v}`);
});

test("no UK terms, no real retailers or brands, links only to example domains", () => {
  for (const p of personas) {
    for (const t of pageTexts(p)) {
      for (const re of UK) assert.doesNotMatch(t, re, `${p.slug}: "${t}"`);
      for (const d of DENY) assert.doesNotMatch(t, d, `${p.slug}: names a real brand in "${t}"`);
    }
    for (const l of [p.lists.shopping, p.lists.tasks, p.lists.research])
      for (const i of l.items) for (const u of i.updates ?? []) for (const href of u.links ?? []) assert.match(href, /^https:\/\/example\.(com|org)(\/|$)/, `${p.slug}: link ${href}`);
  }
});

test("no promises the product can't keep", () => {
  const BAD = [/we('ll| will)? (watch|alert|notify|track)/i, /\bautomatically (track|check|watch|update|re-?check)/i, /notif(y|ies) you/i, /\balerts? you\b/i, /guests? can (claim|mark|reserve)/i, /\bwe buy\b/i];
  for (const p of personas) for (const t of [p.title, p.description, p.h1, p.intro]) for (const re of BAD) assert.doesNotMatch(t, re, `${p.slug}: "${t}"`);
});

test("every list names a current layout (no retired Cards, no occasion without a layout)", () => {
  const LAYOUTS = ["sheet", "today", "agenda", "calendar", "map", "planner", "doc", "board", "sections", "heat", "tracker", "gallery"];
  // Offered occasions only (Valentine's Day and Halloween are out of season).
  const OCCASIONS = ["black-friday", "cyber-monday", "chanukah", "christmas", "kwanzaa", "new-year", "birthday"];
  for (const p of personas)
    for (const l of [p.lists.shopping, p.lists.tasks, p.lists.research]) {
      if (!l.look) continue;
      const [t, o] = l.look.split("--");
      assert.ok(LAYOUTS.includes(t), `${p.slug}: layout "${t}"`);
      if (o) assert.ok(OCCASIONS.includes(o), `${p.slug}: occasion "${o}"`);
    }
});

test("69 pages are indexed and the 18 held pages stay out", () => {
  assert.equal(personas.filter((p) => p.index).length, 69);
  assert.equal(personas.filter((p) => !p.index).length, 18);
});

test("first-party examples have short, distinct answers, usable prompts and three editorial links", () => {
  const pages = personas.filter((p) => p.howTo);
  assert.equal(pages.length, 16);
  const seen = new Set<string>();
  for (const p of pages) {
    const { questions, prompt, related } = p.howTo!;
    assert.ok(p.index && !p.guide, p.slug);
    assert.ok(`${p.title} · ShareList`.length <= 60 && p.description.length <= 155 && p.intro.length <= 170, p.slug);
    assert.ok(prompt.trim() && prompt.length <= 250 && questions.length === 4, p.slug);
    for (const { q, a } of questions) {
      const answer = guidePlain(a);
      assert.ok(q.endsWith("?") && q.length <= 70 && answer.trim() && answer.length <= 220, `${p.slug}: ${q}`);
      for (const part of guideParts(a)) {
        if (part.href) assert.match(part.href, /^\/(?!\/)/, `${p.slug}: instructions must link to a page on this site`);
      }
      for (const line of [q, answer]) {
        assert.ok(!seen.has(line), `repeated: ${line}`);
        seen.add(line);
      }
    }
    assert.equal(new Set(related).size, 3);
    assert.deepEqual(relatedPersonas(p, personas).map((r) => r.slug), related, p.slug);
  }
});

test("related links reach every indexed page and never surface held pages", () => {
  const pages = personas.filter((p) => p.index).sort((a, b) => a.order - b.order);
  const reached = new Set<string>();
  for (const p of pages) {
    const links = relatedPersonas(p, personas);
    assert.equal(new Set(links).size, p.guide ? 4 : 3, p.slug);
    for (const link of links) {
      assert.ok(link.index && link.slug !== p.slug, p.slug);
      reached.add(link.slug);
    }
  }
  assert.deepEqual(reached, new Set(pages.map((p) => p.slug)));
});

test("the stock comparison shows different availability for the same size at two stores", () => {
  const p = personas.find((p) => p.slug === "back-in-stock-alerts")!;
  const { items } = buildSample(p.lists.shopping);
  assert.deepEqual(items[0].entries.map((e) => e.current_price?.in_stock), [true, false]);
});

const guides = personas.filter((p) => p.guide);
const guideTexts = (p: Persona) => p.guide!.sections.flatMap((s) => [s.a ?? "", ...(s.rows ?? []).map(([, line]) => line)]).filter(Boolean);

test("five guides, each at its own address, with a browser title of at most 60 characters and a description of at most 155", () => {
  assert.deepEqual(
    guides.map(personaPath).sort(),
    ["/compare", "/compare/todoist", "/for/task-board-for-ai-agents", "/for/to-do-list-for-claude", "/for/track-prices-with-chatgpt-or-claude"],
  );
  assert.equal(new Set(personas.map(personaPath)).size, personas.length, "two pages share an address");
  for (const p of guides) {
    const title = p.title.includes("ShareList") ? p.title : `${p.title} · ShareList`;
    assert.ok(title.length <= 60, `${p.slug}: browser title is ${title.length} characters`);
    assert.ok(p.description.length <= 155, `${p.slug}: description is ${p.description.length} characters`);
    assert.ok(p.intro.length <= 100, `${p.slug}: intro is ${p.intro.length} characters`);
    assert.ok(p.index, `${p.slug}: a guide is indexed`);
  }
});

test("a guide is short: answers of two or three lines, rows of a few words and one line", () => {
  for (const p of guides) {
    const g = p.guide!;
    assert.ok(g.sections.length >= 4 && g.sections.length <= 7, `${p.slug}: ${g.sections.length} sections`);
    assert.equal(new Set(g.sections.map((s) => s.q)).size, g.sections.length, `${p.slug}: a heading is used twice`);
    for (const s of g.sections) {
      assert.ok(s.q.length <= 48, `${p.slug}: heading "${s.q}" is ${s.q.length} characters`);
      assert.ok(s.a || s.rows, `${p.slug}: "${s.q}" has no answer`);
      if (s.a) assert.ok(guidePlain(s.a).length <= 150, `${p.slug}: the answer to "${s.q}" is ${guidePlain(s.a).length} characters`);
      assert.ok((s.rows ?? []).length <= 4, `${p.slug}: "${s.q}" has ${(s.rows ?? []).length} rows`);
      for (const [lead, line] of s.rows ?? []) {
        assert.ok(lead.length <= 44, `${p.slug}: row "${lead}" is ${lead.length} characters`);
        assert.ok(guidePlain(line).length <= 130, `${p.slug}: row "${lead}" runs to ${guidePlain(line).length} characters`);
      }
    }
    for (const a of [g.action, g.next.primary, g.next.secondary]) if (a) assert.match(a.to, /^\/(app\/new|connect(\?app=[a-z-]+)?)$/, `${p.slug}: button to ${a.to}`);
  }
});

test("a guide says when the other tool is the better choice, and never the words we must not use", () => {
  // "Use Todoist when", "Use something else when", "When is a price tracker the better choice?"
  for (const p of guides) assert.ok(p.guide!.sections.some((s) => /^Use (?!ShareList).+ when$|the better choice\?$/.test(s.q)), `${p.slug}: no "use the other tool when" part`);
  const BAD = [/\bthe only\b/i, /\bwe (watch|track|alert|notify)\b/i, /\bprice drop alerts?\b/i, /\bcoming soon\b/i, /\bbetter than\b/i, /\bunlike\b/i];
  for (const p of guides) for (const t of [p.title, p.description, p.h1, p.intro, ...p.guide!.sections.map((s) => s.q), ...guideTexts(p).map(guidePlain)]) for (const re of BAD) assert.doesNotMatch(t, re, `${p.slug}: "${t}"`);
});

test("every link in a guide is a page of ours or a source checked on the day the guide says", () => {
  const known = new Set<string>(Object.values(SRC));
  const ours = new Set(["/connect", "/connect?app=claude", "/themes/board", ...personas.filter((p) => p.index).map(personaPath)]);
  const used = new Set<string>();
  for (const p of guides) {
    assert.equal(p.guide!.checked, CHECKED);
    assert.match(CHECKED, /^\d{1,2} [A-Z][a-z]{2} 20\d\d$/);
    for (const t of guideTexts(p))
      for (const part of guideParts(t)) {
        if (!part.href) {
          // No link left half-written.
          assert.doesNotMatch(part.text, /[\[\]]|\]\(/, `${p.slug}: "${part.text}"`);
          continue;
        }
        if (part.href.startsWith("/")) assert.ok(ours.has(part.href), `${p.slug}: no page at ${part.href}`);
        else {
          assert.ok(known.has(part.href), `${p.slug}: ${part.href} is not in sources.ts`);
          used.add(part.href);
        }
      }
    assert.ok(guideSources(p.guide!).length >= 3, `${p.slug}: ${guideSources(p.guide!).length} sources`);
  }
  // A source nobody cites has nothing to keep true.
  assert.deepEqual([...known].filter((u) => !used.has(u)), []);
});

test("every page in the index has a home-page card line: short, concrete, not its label again, each its own", () => {
  const indexed = personas.filter((p) => p.index);
  for (const p of indexed) {
    assert.ok(p.card, `${p.slug}: card`);
    assert.ok(p.card!.length <= 48, `${p.slug}: card is ${p.card!.length} characters`);
    assert.notEqual(p.card!.toLowerCase(), p.label.toLowerCase(), p.slug);
    assert.ok(!/[.!]$/.test(p.card!), `${p.slug}: a card line is a phrase, not a sentence`);
  }
  assert.equal(new Set(indexed.map((p) => p.card)).size, indexed.length);
});
