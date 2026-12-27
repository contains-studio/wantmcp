import { expect, test } from "@playwright/test";
import { createList, DEMO, freshEmail, resetMock, signIn } from "./helpers";

// Every file starts from the mock's seed, whatever ran before it (and a retry starts clean too).
test.beforeAll(resetMock);

/**
 * SPEC 20 (routines, step 1), the web's part. Ships dark: until the server says routines are visible for a person
 * (GET /me → routines.visible, 20.14), nothing about them shows anywhere. The mock shows them to emails with
 * "routines" in them; routines@example.com has three lists' worth of fixtures (mock/seed-routines.ts).
 */

const RT = "routines@example.com";

test.describe("dark: routines not launched", () => {
  test("no Routines tab, page, section or line anywhere; the site is today's", async ({ page }) => {
    await signIn(page, DEMO);
    await expect(page.getByRole("navigation", { name: "View" }).getByRole("link")).toHaveText(["Lists", /^Needs you/, "Activity"]);
    await page.goto("/app/preferences");
    await expect(page.getByRole("navigation", { name: "View" }).getByRole("link")).toHaveText(["Connect", "Preferences"]);
    const res = await page.goto("/app/routines");
    expect(res?.status()).toBe(404);
    await page.goto("/app/lists/lst_desk2026/settings");
    await expect(page.locator("#routines")).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Settings sections" }).getByText("Routines")).toHaveCount(0);
    await page.goto("/l/lst_desk2026");
    await expect(page.locator("main")).not.toContainText(/routine/i);
    await page.goto("/app");
    await expect(page.locator("main")).not.toContainText(/routine/i);
    await page.goto("/app/account");
    await expect(page.locator("main")).not.toContainText(/routine|Exa key|Notifications|Time zone/i);
    await page.goto("/privacy");
    await expect(page.locator("main")).not.toContainText(/\broutines?\b|\bExa\b/i);
  });
});

test.describe.serial("on: the Routines tab and cards", () => {
  test("every routine, grouped by list: schedule, whose key, the server's status line", async ({ page }) => {
    await signIn(page, RT);
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Agents" }).click();
    await page.getByRole("navigation", { name: "View" }).getByRole("link", { name: "Routines" }).click();
    await expect(page).toHaveURL(/\/app\/routines$/);
    await expect(page.getByRole("heading", { level: 2 })).toHaveText(["Just for you", "Kitchen", "Garden jobs", "Ana's birthday"]);
    const kitchen = page.locator("#routine-rtn_kitchen");
    await expect(kitchen).toContainText("Every Friday at 9:00 · your Exa key");
    // The server's sentence, one line per part (split on " · ").
    const parts = kitchen.locator("p.grid > span");
    await expect(parts.nth(0)).toHaveText(/^Last ran .*: searched 3 wants, 2 suggestions$/);
    await expect(parts.nth(1)).toHaveText(/^Next: /);
    // An agent's name is shown as a name, marked.
    const garden = page.locator("#routine-rtn_garden");
    await expect(garden.getByRole("heading")).toHaveText("“Look for hedge trimming help nearby”");
    await expect(garden).toContainText("named by Claude");
    await expect(page.locator("#routine-rtn_ana")).toContainText("@sam's Exa key");
  });

  test("Run now, Pause, Resume, Rename and Change schedule, each in the server's words", async ({ page }) => {
    await signIn(page, RT);
    await page.goto("/app/routines");
    const card = page.locator("#routine-rtn_kitchen");
    // Live (SPEC 20.14 item 10): waiting, each want in turn, then the outcome; never backwards, each state readable.
    const seen: string[] = [];
    const line = card.locator("[data-run-state] [role=status]");
    await card.getByRole("button", { name: /^Run now/ }).click();
    await expect(line).toBeVisible();
    const deadline = Date.now() + 15_000;
    while (Date.now() < deadline) {
      const t = (await line.textContent().catch(() => null)) ?? "";
      if (t && seen.at(-1) !== t) seen.push(t);
      if (t.startsWith("Done")) break;
      await page.waitForTimeout(80);
    }
    expect(seen[0]).toBe("Waiting to start…");
    // Asked every 1.5 s, a quick want can be passed over; what shows is always in order.
    const searching = seen.filter((t) => t.startsWith("Searching "));
    expect(searching.length).toBeGreaterThan(0);
    expect(searching.every((t) => /^Searching \d of \d wants, including “.+”$/.test(t))).toBe(true);
    expect(searching.map((t) => Number(t.split(" ")[1]))).toEqual([...searching.map((t) => Number(t.split(" ")[1]))].sort());
    expect(seen.at(-1)).toMatch(/^Done: searched \d wants, \d+ suggestions$/);
    await expect(card.getByRole("link", { name: "See them on the list" })).toHaveAttribute("href", "/l/lst_rt_kitchen#sugg-h");
    // Current without a reload: Run now is back with one fewer left today, and History's first row is this run.
    await expect(card).toContainText("2 left today");
    await card.locator("summary", { hasText: /^History/ }).click();
    await expect(card.locator("li").first()).toContainText("Run now by @bright-wren-2207");
    await card.getByRole("button", { name: /^Pause/ }).click();
    await expect(card).toContainText(/Paused by @bright-wren-2207 on/);
    await card.getByRole("button", { name: /^Resume/ }).click();
    await expect(card).toContainText(/Next: /);
    // Renamed where the name is (owner, 29 Nov 2026: edits inline): tap it, type, Enter.
    await expect(card.getByText("Rename")).toHaveCount(0);
    await card.getByRole("heading").getByRole("button").click();
    await card.getByRole("textbox", { name: "Routine name" }).fill("Look for kitchen things");
    await card.getByRole("textbox", { name: "Routine name" }).press("Enter");
    await expect(card.getByRole("heading")).toHaveText("Look for kitchen things");
    await card.getByText("Change schedule").click();
    await card.getByLabel("Period").selectOption("day");
    await card.getByRole("button", { name: "Save schedule" }).click();
    await expect(card).toContainText("Every day at 9:00 · your Exa key");
  });

  test("resuming someone else's stopped routine says it moves to your key, then does", async ({ page }) => {
    await signIn(page, RT);
    await page.goto("/app/lists/lst_rt_ana/settings#routines");
    const card = page.locator("#routine-rtn_ana");
    await expect(card).toContainText("Stopped: @sam's Exa account ran out of credit");
    await card.locator("summary", { hasText: /^Resume/ }).click();
    await expect(card).toContainText("This will run on your Exa key from now on.");
    await card.getByRole("button", { name: /^Resume on my key/ }).click();
    await expect(card).toContainText("Every day at 7:00 · your Exa key");
  });

  test("the list: one quiet line, routine suggestions labelled, Pause this routine, Search again", async ({ page }) => {
    await signIn(page, RT);
    await page.goto("/l/lst_rt_kitchen");
    await expect(page.locator(".list-hero, main").first()).toContainText(/ · your Exa key/);
    // Any of the routine's suggestions (earlier specs promote or reject some fixtures).
    const sugg = page.locator("li.rt-sugg").first();
    await expect(sugg).toContainText("Exa search");
    await expect(sugg).toContainText("your routine");
    await expect(sugg).toContainText("not checked on the store's page");
    await expect(page.getByRole("heading", { name: /^\d+ suggestions/ })).toBeVisible();
    const knife = page.locator("section#itm_rt_knife");
    await expect(knife).toContainText("This routine stopped looking for this: you rejected its last two rounds.");
    await knife.getByRole("button", { name: /^Search again/ }).click();
    // The stop is lifted: the line goes.
    await expect(knife).not.toContainText("This routine stopped looking for this");
    // Once, at the foot of the panel.
    await expect(page.getByRole("button", { name: "Pause this routine" })).toHaveCount(1);
    await page.getByRole("button", { name: "Pause this routine" }).click();
    // Paused: the offer goes from every one of its suggestions.
    await expect(page.getByRole("button", { name: "Pause this routine" })).toHaveCount(0);
    await page.goto("/app/routines");
    await expect(page.locator("#routine-rtn_kitchen")).toContainText(/Paused by @bright-wren-2207/);
  });

  test("For you: what your agent changed, in its words, with Undo", async ({ page }) => {
    await signIn(page, RT);
    await page.goto("/app/activity");
    const forYou = page.getByRole("region", { name: "For you" });
    const line = forYou.getByRole("listitem").filter({ hasText: "Claude made “Look for hedge trimming help nearby” on Garden jobs" });
    await expect(line).toContainText("Claude reported you said: “look for someone to trim the hedge every other Monday”");
    await line.getByRole("button", { name: /^Undo/ }).click();
    await expect(line).toContainText("Undone.");
    await page.goto("/app/routines");
    await expect(page.locator("#routine-rtn_garden")).toHaveCount(0);
  });
});

test("New routine: the Exa notice before confirming; without a key, the way to add one instead", async ({ page }) => {
  await signIn(page, freshEmail("routines-new"));
  const id = await createList(page, { format: "Shopping", title: "Hall cupboard" });
  await page.goto(`/app/lists/${id}/settings#routines`);
  await page.locator("#routines").locator("xpath=ancestor::details[1]").locator("summary", { hasText: "New routine" }).click();
  await page.getByRole("radio", { name: /^Find options/ }).check();
  await expect(page.getByText("The text of every open want on this list, including other people's, goes to your Exa account each time it runs.")).toBeVisible();
  // Said first, before the schedule (a new account has no key), and Make waits for one.
  await expect(page.getByText("It runs on your own Exa key, and you haven't saved one yet.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Add your Exa key" })).toHaveAttribute("href", "/app/account#keys");
  const notice = (await page.getByText("It runs on your own Exa key").boundingBox())!.y;
  expect(notice).toBeLessThan((await page.getByText("Every", { exact: true }).first().boundingBox())!.y);
  await expect(page.getByRole("button", { name: "Make this routine" })).toBeDisabled();
});

test("privacy, once routines are visible: email, other people's addresses, URLs and the Exa key, with their numbers", async ({ page }) => {
  await signIn(page, freshEmail("routines-privacy"));
  await page.goto("/privacy");
  const main = page.locator("main");
  await expect(page.getByRole("heading", { level: 2, name: "Routines" })).toBeVisible();
  await expect(main).toContainText("They come from reminders@sharelist.app");
  await expect(main).toContainText("(a hash, not the address) for 90 days");
  await expect(main).toContainText("We keep a record of each call for 30 days");
  await expect(main).toContainText("Encryption protects your key if our database is copied, not if our hosting account is taken over.");
  await expect(main).toContainText("If you save a URL, we keep it and its signing secret encrypted.");
  // Backups, once, for everything removed or erased (not only the key).
  await expect(main).toContainText("What you remove or we erase (a key, a URL, an address) can stay in our database backups for up to 30 days.");
  await expect(main).not.toContainText("A deleted key can stay in encrypted backups");
  // The account page's "How we keep it" lands on the Exa part.
  await expect(page.locator("#routines-exa")).toContainText("Your Exa key.");
  // Step 1's sentence is gone: routines email more than the two things that need you.
  await expect(main).not.toContainText("We email you about your own routines only");
});

test("privacy without routines: the same page for a signed-in reader as for a stranger, with nothing about routines", async ({ page }) => {
  await page.goto("/privacy");
  const stranger = await page.locator("main").innerHTML();
  await signIn(page, DEMO);
  await page.goto("/privacy");
  expect(await page.locator("main").innerHTML()).toBe(stranger);
  await expect(page.locator("#routines")).toHaveCount(0);
  await expect(page.locator("main")).not.toContainText("reminders@sharelist.app");
});

test("paused for everyone: the page says so", async ({ page }) => {
  await signIn(page, freshEmail("routines-paused"));
  await page.goto("/app/routines");
  await expect(page.getByText("Routines are paused for everyone for now.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "No routines yet" })).toBeVisible();
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("a card's forms work as plain forms (Rename)", async ({ page }) => {
    await signIn(page, RT);
    await page.goto("/app/lists/lst_rt_ana/settings");
    // Without JavaScript the sections start folded.
    await page.locator("summary", { has: page.locator("#routines") }).click();
    const card = page.locator("#routine-rtn_ana");
    await card.getByText("Rename").click();
    await card.getByLabel("Name").fill("Find bird books");
    await card.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page).toHaveURL(/\/app\/lists\/lst_rt_ana\/settings$/);
    // The section is folded again after the redirect (no JavaScript): read the name from the DOM.
    await expect(page.locator("#routine-rtn_ana h3")).toHaveText("Find bird books");
  });
});

test.describe("without JavaScript, the live line", () => {
  test.use({ javaScriptEnabled: false });
  test("Run now says “Running now.” with Check again, which shows how it went", async ({ page }) => {
    await signIn(page, RT);
    await page.goto("/app/routines");
    const card = () => page.locator("#routine-rtn_kitchen");
    // Paused by "Pause this routine" above: resume first (it runs on this person's own key).
    if (await card().getByRole("button", { name: /^Resume/ }).count()) await card().getByRole("button", { name: /^Resume/ }).click();
    await card().getByRole("button", { name: /^Run now/ }).click();
    await expect(card()).toContainText("Running now. Check again");
    await page.waitForTimeout(3500);
    await card().getByRole("link", { name: "Check again" }).click();
    await expect(card()).toContainText(/Last ran .*: searched \d+ wants?/);
  });
});

// Last: it deletes a fixture the tests above use.
test("Delete asks once", async ({ page }) => {
  await signIn(page, RT);
  await page.goto("/app/routines");
  const card = page.locator("#routine-rtn_kitchen");
  await card.locator("summary", { hasText: /^Delete/ }).click();
  await card.getByRole("button", { name: "Yes, delete" }).click();
  await expect(page.locator("#routine-rtn_kitchen")).toHaveCount(0);
});

test.describe("the Routines tab with no routine on a list", () => {
  const intro = "Things your lists do by themselves: watch prices and stock, remind you before due dates, and wake an agent when things change. A routine never changes a list without asking.";

  test("no lists: one way on, to start a list", async ({ page }) => {
    await signIn(page, freshEmail("routines-empty0"));
    await page.goto("/app/routines");
    await expect(page.locator("header p").filter({ hasText: "Things your lists do" })).toHaveText(intro);
    const none = page.getByRole("region", { name: "No routines yet" });
    await expect(none.getByRole("link")).toHaveText(["Start a list"]);
    await expect(none.getByRole("link", { name: "Start a list" })).toHaveAttribute("href", "/app/new");
  });

  test("two lists: each a row straight to its New routine, newest first, with its private marker", async ({ page }) => {
    await signIn(page, freshEmail("routines-empty2"));
    const older = await createList(page, { format: "Shopping", title: "Older list" });
    // The mock's times are whole seconds: a second apart, so "newest first" has an order to keep.
    await page.waitForTimeout(1100);
    const newer = await createList(page, { format: "Tasks", title: "Newer list" });
    await page.goto("/app/routines");
    const none = page.getByRole("region", { name: "No routines on your lists yet" });
    await expect(none).toContainText("Pick a list to add one:");
    const rows = none.getByRole("listitem");
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toContainText("Newer list");
    await expect(rows.nth(0)).toContainText("Private");
    await expect(rows.nth(0).getByRole("link")).toHaveAttribute("href", `/app/lists/${newer}/settings?new=1#routines`);
    await expect(rows.nth(1).getByRole("link")).toHaveAttribute("href", `/app/lists/${older}/settings?new=1#routines`);
    // A full-width row, at least 44px tall.
    const box = (await rows.nth(0).getByRole("link").boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThan((await none.boundingBox())!.width * 0.8);
    await expect(none.getByRole("link", { name: "All your lists" })).toHaveCount(0);
    // It lands on the chooser, open.
    await rows.nth(0).getByRole("link").click();
    await expect(page.getByRole("group", { name: "What should it do?" })).toBeVisible();
  });

  test("seven lists: the five most recent, then All your lists", async ({ page }) => {
    await signIn(page, freshEmail("routines-empty7"));
    for (let i = 1; i <= 7; i++) {
      await createList(page, { format: "Shopping", title: `List ${i}` });
      await page.waitForTimeout(1100);
    }
    await page.goto("/app/routines");
    const none = page.getByRole("region", { name: "No routines on your lists yet" });
    await expect(none.getByRole("listitem")).toHaveText([/List 7/, /List 6/, /List 5/, /List 4/, /List 3/]);
    await expect(none.getByRole("link", { name: "All your lists" })).toHaveAttribute("href", "/app");
  });
});

test.describe("without JavaScript, New routine from the Routines tab", () => {
  test.use({ javaScriptEnabled: false });
  test("?new=1 opens the chooser with nothing chosen", async ({ page }) => {
    await signIn(page, freshEmail("routines-empty-nojs"));
    const id = await createList(page, { format: "Shopping", title: "No script" });
    await page.goto(`/app/lists/${id}/settings?new=1#routines`);
    await expect(page.getByRole("group", { name: "What should it do?" })).toBeVisible();
    await expect(page.locator("input[name=kind]:checked")).toHaveCount(0);
  });
});

test.describe("launched for everyone (the switch on, as after the flip)", () => {
  // Tests only: the mock's routine.visible for everyone (forwarded to the mock, never to the real API).
  test.use({ extraHTTPHeaders: { "x-sharelist-check": "1", "x-sharelist-routines": "launched" } });

  test("a signed-out reader gets /privacy's routines part, dated the day it was written", async ({ page }) => {
    await page.goto("/privacy");
    await expect(page.getByText("Effective 24 November 2026 · updated 27 December 2026")).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Routines" })).toBeVisible();
    await expect(page.locator("main")).toContainText("They come from reminders@sharelist.app");
  });

  test("any new account has the Routines tab, and a new list's settings offer New routine", async ({ page }) => {
    await signIn(page, freshEmail("launch-newbie"));
    await page.goto("/app/routines");
    await expect(page.getByRole("heading", { level: 1, name: "Routines" })).toBeVisible();
    const id = await createList(page, { format: "Shopping", title: "First list" });
    await page.goto(`/app/lists/${id}/settings?new=1#routines`);
    await expect(page.getByRole("group", { name: "What should it do?" })).toBeVisible();
  });
});

test("before the flip, a signed-out reader gets the current privacy policy without the routines section", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByText("Effective 24 November 2026 · updated 27 December 2026")).toBeVisible();
  await expect(page.locator("#routines")).toHaveCount(0);
});
