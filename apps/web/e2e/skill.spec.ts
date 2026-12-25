import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { resetMock } from "./helpers";
import { createHash } from "node:crypto";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

const INSTALL = "npx skills add https://sharelist.app/skill.zip -g";
const MEMORY = "When I talk about things I want, my wish list or gift ideas, use ShareList.";

test("the skill is served as a file, a ZIP and a version", async ({ request }) => {
  for (const path of ["/skill.md", "/SKILL.md"]) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
    expect(res.headers()["content-type"]).toContain("text/markdown");
    const body = await res.text();
    expect(body.startsWith("---\nname: sharelist\n")).toBe(true);
    expect(body).toContain("get_updates");
  }
  const zip = await request.get("/skills/sharelist.zip");
  expect(zip.status()).toBe(200);
  expect(zip.headers()["content-type"]).toBe("application/zip");
  const bytes = await zip.body();
  const alias = await request.get("/skill.zip", { maxRedirects: 0 });
  expect(alias.status()).toBe(200);
  expect((await alias.body()).equals(bytes)).toBe(true);
  expect(bytes.subarray(0, 4).toString("hex")).toBe("504b0304");
  expect(bytes.includes(Buffer.from("sharelist/SKILL.md"))).toBe(true);
  expect(bytes.includes(Buffer.from("sharelist/reference/shop-a-want-list.md"))).toBe(true);

  const v = await (await request.get("/skill.json")).json();
  expect(v.name).toBe("sharelist");
  expect(v.version).toMatch(/^\d+\.\d+\.\d+$/);
  expect(v.sha256).toMatch(/^[0-9a-f]{64}$/);
  expect(v.install).toBe(INSTALL);
});

test("/llms.txt tells an agent to install the skill and say so", async ({ request }) => {
  const body = await (await request.get("/llms.txt")).text();
  expect(body).toContain(INSTALL);
  expect(body).toContain("/skill.md as sharelist/SKILL.md");
  expect(body).toContain("Tell your person you did.");
  // The same line the skill's first-time step gives the person: problems go to the team, with a status link.
  expect(body).toContain("Tell your person they can just say so, and you will send it to the team that builds ShareList with send_feedback.");
  expect(body).toContain("It returns a status link they can open to see what happens to it.");
});

test("/connect: each app's way to remember next time, after its steps", async ({ page }) => {
  await page.goto("/connect?app=claude-code");
  const steps = page.locator("#steps");
  await expect(steps.getByText("So it remembers next time:")).toBeVisible();
  await expect(steps.getByText(INSTALL, { exact: true })).toBeVisible();
  await expect(steps.getByRole("button", { name: "Copy the skill install command" })).toBeVisible();
  // The copy-paste prompt carries the same step.
  await steps.getByText("Show all").first().click();
  await expect(steps.locator("pre").filter({ hasText: "If you can install skills" }).first()).toContainText(INSTALL);

  await page.goto("/connect?app=claude");
  const zip = page.locator("#steps").getByRole("link", { name: "download our skill" });
  await expect(zip).toHaveAttribute("href", "/skills/sharelist.zip");
  await expect(page.locator("#steps").getByText("Customize › Skills › + › Upload a skill")).toBeVisible();

  await page.goto("/connect?app=chatgpt");
  await expect(page.locator("#steps").getByText(`“${MEMORY}”`)).toBeVisible();
  await expect(page.locator("#steps").getByRole("button", { name: "Copy the line for memory" })).toBeVisible();
});

test("/connect with the remember step has no accessibility violations @phone", async ({ page }) => {
  for (const app of ["claude-code", "claude", "chatgpt"]) {
    await page.goto(`/connect?app=${app}`);
    const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(result.violations.map((v) => `${v.id}: ${v.help}`), app).toEqual([]);
  }
});

test("every file skill.md links to is served where its link points, and skill.json's hashes check out", async ({ request }) => {
  const md = await (await request.get("/skill.md")).text();
  const links = [...md.matchAll(/\]\((reference\/[^)]+\.md)\)/g)].map((m) => m[1]);
  expect(links.length).toBeGreaterThanOrEqual(3);
  for (const link of links) {
    const res = await request.get(new URL(link, "http://x/skill.md").pathname); // resolved as a browser or agent would
    expect(res.status(), link).toBe(200);
    expect(res.headers()["content-type"]).toContain("text/markdown");
  }
  expect((await request.get("/reference/nope.md")).status()).toBe(404);

  const sha = async (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
  const v = await (await request.get("/skill.json")).json();
  expect(v.zip_sha256).toBe(await sha(await (await request.get("/skills/sharelist.zip")).body()));
  expect(v.skill_md_sha256).toBe(await sha(await (await request.get("/skill.md")).body()));
  expect(v.sha256_of).toMatch(/skills-lock\.json/);
});
