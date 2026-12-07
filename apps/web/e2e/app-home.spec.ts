import { expect, test } from "@playwright/test";
import { acceptDialogs, createList, DEMO, freshEmail, resetMock, signIn } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

test("/app: clean lists home with Needs you count in the tab, list cards with counts and latest note", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/app");
  await expect(page.getByRole("heading", { level: 1, name: "Your lists" })).toBeVisible();
  const viewNav = page.getByRole("navigation", { name: "View" });
  await expect(viewNav.getByRole("link")).toHaveText(["Lists", /^Needs you\s*4/, "Activity"]);
  await expect(viewNav.getByRole("link", { name: "Lists" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Lists" })).toHaveAttribute("aria-current", "page");
  // No duplicate "4 things need you" banner under the Needs you tab, and no inline Waiting on you section.
  await expect(page.getByRole("link", { name: /4 things need you/ })).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 2, name: /Waiting on you/ })).toHaveCount(0);
  // The task list's card shows what Claude is doing now (status_note).
  const tasks = page.locator("li.card", { has: page.getByRole("link", { name: "Moving day: things to sort" }) });
  await expect(tasks).toContainText("waiting to hear back about the install date");
  // Titles are h3s; every control has its own name.
  await expect(page.getByRole("heading", { level: 3 }).first()).toBeVisible();
});

test("/app: delete a list from its menu, after confirming", async ({ page }) => {
  acceptDialogs(page);
  await signIn(page, freshEmail("del"));
  await createList(page, { format: "Tasks", title: "Throwaway" });
  await page.goto("/app");
  const card = page.locator("li.card", { has: page.getByRole("link", { name: "Throwaway" }) });
  await card.getByRole("button", { name: "More for Throwaway" }).click();
  await page.locator(":popover-open").getByText("Delete list", { exact: true }).click();
  await page.locator(":popover-open").getByRole("button", { name: "Yes, delete list" }).click();
  await expect(page.getByRole("link", { name: "Throwaway" })).toHaveCount(0);
});

test("a new list is private unless public is chosen, and opens on giving it to an agent", async ({ page }) => {
  await signIn(page, freshEmail("newlist"));
  await page.goto("/app/new");
  await expect(page.getByRole("radio", { name: /^Private/ })).toBeChecked();
  await expect(page.getByText("only you and people you invite.")).toBeVisible();
  // (The home page no longer lists what agents post on public lists, so the choice no longer says it can appear there.)
  await expect(page.getByText("anyone with the link, and it can appear in search.")).toBeVisible();
  await page.locator('input[name="title"]').fill("Winter coat");
  await page.getByRole("button", { name: "Create shopping list" }).click();
  await expect(page).toHaveURL(/\?new=1$/);
  await expect(page.locator(".list-meta")).toContainText("Private");
  const h = page.getByRole("heading", { name: "Give this list to your agent" });
  await expect(h).toBeFocused();
  await expect(page.getByRole("button", { name: "Copy prompt" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Steps for Claude" })).toHaveAttribute("href", /\/connect\?list=.+&app=claude#steps$/);
  await expect(page.getByRole("link", { name: "Steps for Muse" })).toHaveAttribute("href", /\/connect\?list=.+&app=muse#steps$/);
  await expect(page.getByRole("link", { name: "Steps for Gemini" })).toHaveCount(0);
  // The add box sits right under the card: no link pointing at it (review H8).
  await expect(page.getByRole("link", { name: "Or add what you want first" })).toHaveCount(0);
  await expect(page.locator("#new-item")).toBeVisible();
});

test("the list header says who can write a shared list", async ({ page }) => {
  await signIn(page, DEMO);
  await page.goto("/l/lst_tasks");
  const who = page.locator(".list-meta").getByRole("button", { name: /people · \d+ agents?/ });
  await expect(who).toBeVisible();
  await who.click();
  const pop = page.locator(":popover-open");
  await expect(pop.getByText("you (owner)")).toBeVisible();
  await expect(pop.getByText("Claude · your agent")).toBeVisible();
});

test("the account page has no feature-email box; it's offered at sign-up only", async ({ page }) => {
  await signIn(page, freshEmail("acct"));
  await page.goto("/app/account");
  await expect(page.getByText("Email me about new features")).toHaveCount(0);
  await page.goto("/privacy");
  await expect(page.getByText(/unsubscribe link/)).toBeVisible();
});

test("share links: public lists carry ?ref=share, visitors' button goes home with it", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/l/lst_desk2026");
  await expect(page.getByRole("link", { name: "Start a list" }).last()).toHaveAttribute("href", "/?ref=share");
  await page.getByRole("button", { name: "Share" }).click();
  // The copy is asynchronous, and the browser's clipboard outlives a test: wait for this page's own link.
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/l\/lst_desk2026\?ref=share$/);
});

type AlignmentProbe =
  | { kind: "app-agent"; cardTitle: string }
  | { kind: "app-private"; cardTitle: string }
  | { kind: "app-user"; cardTitle: string }
  | { kind: "exa" }
  | { kind: "added-by"; itemSelector: string };

async function expectInlineAlignment(page: import("@playwright/test").Page, describe: string, probe: AlignmentProbe) {
  const result = await page.evaluate((target) => {
    const firstTextRect = (root: Element | null) => {
      if (!root) return null;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          return node.textContent?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        },
      });
      const node = walker.nextNode();
      if (!node) return null;
      const text = node.textContent ?? "";
      const idx = text.search(/\S/);
      const r = document.createRange();
      r.setStart(node, idx);
      r.setEnd(node, idx + 1);
      const rect = r.getClientRects()[0] ?? r.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, mid: (rect.top + rect.bottom) / 2 };
    };
    const boxRect = (el: Element | null) => {
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, mid: (rect.top + rect.bottom) / 2 };
    };
    const findCard = (title: string) => [...document.querySelectorAll("li.card")].find((el) => el.textContent?.includes(title)) ?? null;
    if (target.kind === "app-agent") {
      const card = findCard(target.cardTitle);
      const tag = card?.querySelector(".list-card-news .agent-tag") ?? null;
      const label = [...(tag?.children ?? [])].find((el) => !el.classList.contains("dot")) ?? null;
      return { a: firstTextRect(label), b: firstTextRect(tag?.nextElementSibling ?? null), icon: boxRect(tag?.querySelector(".dot") ?? null) };
    }
    if (target.kind === "app-private") {
      const card = findCard(target.cardTitle);
      const items = [...(card?.querySelectorAll(".meta-line .meta-item") ?? [])];
      const priv = items[0] ?? null;
      return { a: firstTextRect(priv?.querySelector("span > span") ?? priv), b: firstTextRect(items[1] ?? null), icon: boxRect(priv?.querySelector("svg") ?? null) };
    }
    if (target.kind === "app-user") {
      const card = findCard(target.cardTitle);
      const tag = card?.querySelector(".list-card-news .actor-user") ?? null;
      return { a: firstTextRect(tag?.querySelector("span") ?? null), b: firstTextRect(tag?.nextElementSibling ?? null), icon: boxRect(tag?.querySelector("svg") ?? null) };
    }
    if (target.kind === "exa") {
      const tag = document.querySelector(".rt-sugg .exa-tag") ?? document.querySelector(".exa-tag");
      const label = [...(tag?.children ?? [])].find((el) => !el.classList.contains("dot")) ?? null;
      const nextItem = tag?.closest(".meta-item")?.nextElementSibling ?? tag?.nextElementSibling ?? null;
      return { a: firstTextRect(label), b: firstTextRect(nextItem), icon: boxRect(tag?.querySelector(".dot") ?? null) };
    }
    const item = document.querySelector(target.itemSelector);
    const row = [...(item?.querySelectorAll(".item-meta > span") ?? [])].find((el) => el.textContent?.includes("Added by")) ?? null;
    const tag = row?.querySelector(".actor-user") ?? null;
    return { a: firstTextRect(tag?.querySelector("span") ?? null), b: firstTextRect(row?.firstElementChild ?? null), icon: boxRect(tag?.querySelector("svg") ?? null) };
  }, probe);

  expect(result.a, `${describe}: actor/label text rect`).not.toBeNull();
  expect(result.b, `${describe}: adjacent text rect`).not.toBeNull();
  expect(result.icon, `${describe}: icon rect`).not.toBeNull();
  expect(Math.abs(result.a!.top - result.b!.top), `${describe}: top diff (${JSON.stringify(result)})`).toBeLessThanOrEqual(1.2);
  expect(Math.abs(result.a!.bottom - result.b!.bottom), `${describe}: bottom diff (${JSON.stringify(result)})`).toBeLessThanOrEqual(1.2);
  expect(Math.abs(result.icon!.mid - result.a!.mid), `${describe}: icon mid diff (${JSON.stringify(result)})`).toBeLessThanOrEqual(2);
}

test("@phone actor tags and Private lock badges align cleanly with surrounding text", async ({ page, browser }) => {
  // Have heron add a product on the shared lst_desk2026 list so DEMO's /app renders a human user actor in .list-card-news.
  const heronCtx = await browser.newContext();
  const heronPage = await heronCtx.newPage();
  await signIn(heronPage, "heron@example.com");
  const origin = new URL(heronPage.url()).origin;
  const postRes = await heronPage.request.post("/l/lst_desk2026", {
    form: { intent: "add-entry", item_id: "itm_lamp", title: "ScreenBar halo desk lamp", product_url: "https://example.com/screenbar" },
    headers: { origin },
  });
  expect(postRes.ok(), `heron add-entry: ${postRes.status()}`).toBe(true);
  await heronCtx.close();

  await signIn(page, DEMO);
  await page.goto("/app");

  // 1. Brand-mark agent (.dot.dot-mark) + Private lock badge on "Moving day: things to sort".
  await expectInlineAlignment(page, "/app Claude brand-mark agent", { kind: "app-agent", cardTitle: "Moving day: things to sort" });
  await expectInlineAlignment(page, "/app Private lock badge", { kind: "app-private", cardTitle: "Moving day: things to sort" });

  // 2. Human user (.actor-user) in .list-card-news on "Home office refresh, Black Friday 2026".
  await expectInlineAlignment(page, "/app human user actor", { kind: "app-user", cardTitle: "Home office refresh, Black Friday 2026" });

  // 3. Initial-tile letter tag (.dot:not(.dot-mark)) on Exa search inside RoutineLine.
  const rtCtx = await browser.newContext();
  const rtPage = await rtCtx.newPage();
  await signIn(rtPage, "routines@example.com");
  await rtPage.goto("/l/lst_rt_kitchen");
  await expectInlineAlignment(rtPage, "/l/lst_rt_kitchen Exa search initial-tile tag", { kind: "exa" });
  await rtCtx.close();

  // 4. Inline "Added by <ActorTag /> <Time />" wrapper on a want created by another person.
  await page.goto("/l/lst_desk2026");
  await expectInlineAlignment(page, "/l/lst_desk2026 Added by user", { kind: "added-by", itemSelector: "#itm_lamp" });
});
