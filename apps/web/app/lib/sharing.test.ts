import assert from "node:assert/strict";
import test from "node:test";
import { CLIENT_IDS, CONNECTIONS, installLink } from "./connections.ts";
import { buildSample } from "./samples.ts";
import type { Persona } from "./personas.ts";
import { appGuide, appSlug } from "./share-paths.ts";
import { APP_IDS, connectionFor, isNamedApp, setupPath, SHARE_APPS, type Choice } from "./sharing-apps.server.ts";
import { EXAMPLE_IDS, EXAMPLES } from "./sharing-examples.server.ts";
import { GUIDES, HUB } from "./sharing-guides.server.ts";
import { buildRoles, DIRECTORY, examplePlan, handoffQuestion, planForExample, planPath, readPlan } from "./sharing.server.ts";

const mcp = "https://mcp.sharelist.app/mcp";

test("every named client has one editorial guide, an example, provider links and an honest status", () => {
  assert.equal(APP_IDS.length, 25);
  assert.deepEqual(Object.keys(GUIDES).sort(), [...APP_IDS].sort());
  assert.deepEqual(DIRECTORY.map((a) => a.href), APP_IDS.map(appGuide));
  for (const id of CLIENT_IDS) assert.equal(isNamedApp(id), !["other", "msgblast"].includes(id));
  for (const id of APP_IDS) {
    const a = SHARE_APPS[id];
    assert.match(id, /^[a-z]+(?:-[a-z]+)*$/);
    assert.ok(a.links.length && a.setup.length > 50, id);
    for (const [label, href] of a.links) {
      const url = new URL(href);
      assert.equal(url.protocol, "https:");
      assert.ok(label && !url.username && !url.password && !href.includes("wk_"), id);
      assert.ok(url.pathname !== "/" || a.manual || url.origin === "https://copilotstudio.microsoft.com", id);
    }
    assert.equal(setupPath(id), `/connect?app=${appSlug(id)}#steps`);
    assert.ok(isNamedApp(GUIDES[id].partner) || GUIDES[id].partner === "none");
    if (!Object.hasOwn(CONNECTIONS, id) || a.manual) assert.equal(a.status, "unchecked", id);
    const plan = readPlan(new URLSearchParams(), id);
    assert.equal(plan.you, id);
    assert.equal(plan.list, GUIDES[id].example);
    assert.equal(plan.with, GUIDES[id].partner);
  }
  const seen = new Set<string>();
  for (const { title, answer, questions } of [HUB, ...Object.values(GUIDES)]) {
    assert.ok(`${title} · ShareList`.length <= 60 && answer.length >= 105 && answer.length <= 155, title);
    assert.ok(questions.length >= 2);
    for (const [q, a] of questions) assert.ok(q.endsWith("?") && a.length >= 60 && a.length <= 280, q);
    for (const line of [title, answer, ...questions.flat()]) {
      assert.ok(!seen.has(line), line);
      seen.add(line);
    }
  }
});

test("all ordered app pairs, same-app pairs and browser or generic combinations round trip in both modes", () => {
  const choices: Choice[] = [...APP_IDS, "none", "other"];
  for (const you of choices) for (const partner of choices) for (const mode of ["friends", "mine"] as const) {
    const plan = { you, with: partner, mode, third: "skip", list: "trip" } as const;
    const url = new URL(planPath(plan), "https://sharelist.app");
    assert.equal(url.pathname, "/share");
    assert.equal(url.hash, "#plan");
    assert.deepEqual(readPlan(url.searchParams), plan);
    const roles = buildRoles(plan, "Friday train for three", "research", mcp);
    assert.equal(roles.length, 2);
    const answer = handoffQuestion(plan, "Friday train for three");
    for (const app of roles) if (app.app) assert.ok(answer.q.includes(app.app.name));
    assert.ok(answer.q.endsWith("?") && answer.a.length < 330);
    assert.notEqual(roles[0].job, roles[1].job);
    assert.equal(roles[1].sameApp, you === partner && you !== "none" && !connectionFor(you)?.manual);
    for (const [i, id] of [you, partner].entries()) {
      assert.equal(roles[i].id, id);
      assert.equal(roles[i].app?.name, connectionFor(id)?.name);
      if (connectionFor(id)?.manual || id === "none" || id === "wabi") assert.equal(roles[i].prompt, null);
      else assert.match(roles[i].prompt!, /Friday train for three/);
    }
  }
});

test("only public choices enter a plan link or a desktop install link", () => {
  for (const input of ["constructor", "__proto__", "toString", "wk_private", "lst_private", "msgblast", "x@private.example", "//example.com/a"]) {
    assert.equal(isNamedApp(input), false);
    const query = new URLSearchParams({ you: input, with: input, third: input, mode: input, list: input, key: input });
    assert.deepEqual(readPlan(query), examplePlan("brunch"));
    assert.ok(!planPath(readPlan(query)).includes(input));
  }
  assert.equal(readPlan(new URLSearchParams("you=grok"), "codex").you, "codex");
  assert.equal(installLink("cursor", mcp)!.label, "Add to Grok Build");
  const cursor = new URL(installLink("cursor", mcp)!.href);
  assert.equal(cursor.protocol, "cursor:");
  assert.deepEqual(JSON.parse(atob(cursor.searchParams.get("config")!)), { url: mcp });
  const goose = new URL(installLink("goose", mcp)!.href);
  assert.equal(goose.protocol, "goose:");
  assert.equal(goose.searchParams.get("url"), mcp);
  assert.equal(goose.searchParams.get("type"), "streamable_http");
  const kiro = new URL(installLink("kiro", mcp)!.href);
  assert.equal(kiro.origin, "https://kiro.dev");
  assert.deepEqual(JSON.parse(kiro.searchParams.get("config")!), { url: mcp });
  const wrapper = new URL(installLink("github-copilot", mcp)!.href);
  assert.equal(wrapper.origin + wrapper.pathname, "https://vscode.dev/redirect");
  const review = new URL(wrapper.searchParams.get("url")!);
  assert.equal(review.protocol + review.pathname, "vscode:mcp/install");
  assert.deepEqual(JSON.parse(decodeURIComponent(review.search.slice(1))), { name: "sharelist", type: "http", url: mcp });
  assert.equal(installLink("grok-bot", mcp), null);
});

test("each preset points to an indexed, usable sample and has different work for all three people", async () => {
  for (const id of EXAMPLE_IDS) {
    const data = EXAMPLES[id];
    const page: Persona = (await import(`../../content/personas/${data.slug}.ts`)).default;
    assert.ok(page.index && page.howTo);
    assert.equal(page.slug, data.slug);
    const format = page.opens ?? "shopping";
    const plan = examplePlan(id);
    const link = planForExample(data.slug)!;
    assert.deepEqual(readPlan(new URL(link.href, "https://sharelist.app").searchParams), plan);
    assert.deepEqual(link.apps.map((a) => a.id), [...new Set(data.apps)].filter(isNamedApp));
    const roles = buildRoles({ ...plan, third: "other" }, page.lists[format].title, format, mcp);
    assert.equal(roles.length, 3);
    assert.equal(new Set(roles.map((r) => r.job)).size, 3);
    if (page.group !== "sharing") continue;
    for (const list of Object.values(page.lists)) {
      const { items } = buildSample(list);
      const entries = items.flatMap((it) => it.entries);
      for (const { author } of entries) {
        assert.ok(author.kind === "agent" && author.owner_handle !== "sample-owner", page.slug);
        assert.match(author.agent_id, /^agt_s\d+_[a-z]+$/);
      }
      if (id === "seats" && list.format === "research") {
        const authors = entries.map((e) => e.author).filter((a) => a.kind === "agent");
        assert.equal(new Set(authors.map((a) => a.name)).size, 1);
        assert.equal(new Set(authors.map((a) => a.agent_id)).size, 2);
      }
    }
  }
});
