# Test audit, 28 November 2026

What each test suite protects, what it costs, and what can go. Written for the question "the suite feels
bloated: what is necessary and what can be safely removed?"

## The answer in short

The web end-to-end suite is slow, but it is not full of dead tests. Of 375 tests, 8 could be removed, merged or
moved to a unit test with proof that something else still fails for the same bug; that is done on this branch
and saves 15 seconds. A further 9 tests and 6 duplicate phone runs could go with a yes from the owner, because
they sit in areas that must not be weakened without one. Nearly everything else is the only test of its
behavior.

The time is in a few places, not spread thin:

- Twelve tests take a fifth of the suite. One file, the interactive essay, takes a sixth of it.
- Five files take 40%.
- Most of what can be saved comes from making heavy tests cheaper while keeping every assertion (about 2¼
  minutes of 17), not from deleting tests (about 1 minute).

Two things matter more than the time:

- **Tests that share the mock's seeded data cannot be retried and depend on file order.** Run a second time
  against the same mock, 30 tests in 12 files fail and 12 more never start. CI retries failures once, so for
  these a retry cannot pass. This is why a new file or a removed one can turn an unrelated test red.
- **Three protections are thinner than they look.** The WebKit check at phone width never runs in CI. The
  accessibility pass over "every layout" leaves out Gallery and runs in light mode only. Two checks that would
  catch privacy and accessibility regressions (`check:private`, `check:a11y`) are run by nothing.

## How this was measured

- **Counts and times**: the green run of the "CI" workflow on `main` at `fdc8213` (28 Nov, 16:40 UTC), read
  per test from the logs of its six `e2e` jobs. 62 files, 375 tests, 396 runs (375 on desktop, 21 again on the
  phone project), 3 skipped, 1,035 seconds of tests. `main` has gained two files since (`terms`,
  `search-verification`) and one test in `settings-agents`; they are listed without times.
- **Flakiness**: the last 24 finished "CI" runs on `main` and `web-formats` (27 and 28 Nov). Two retries, both
  the same race in the sign-in helper (fixed in `3adeb0d`); no test failed twice. Two red runs reported on
  28 Nov outside that window came from the causes described under "Not safe to retry".
- **Local time**: the six shards, run one after another as CI splits them, took 9.7 minutes of tests here, on
  a machine that was also running two other Playwright suites. Thirty minutes and timeouts come from several
  suites running at once, each with one worker, plus 45-second timeouts whenever a shared fixture has been used
  up. Run side by side on six ports, the same six shards finished in 2.6 minutes (see the last section).
- **After the changes**: every shard was run as CI splits it, on this branch rebased on `main` at `0a27da1`:
  389 passed, 2 skipped by design, none failed.
- **History**: `git log -S` on the title of every test proposed for removal or merging, and the comments in
  the test. What was found is in the tables.
- **Proof**: for 11 of the tests proposed, the behavior was broken on purpose with a one-line change (14
  breaks in all) and the test that is supposed to still cover it was run. Every one failed as it should. See
  "Proofs".
- **Retry safety**: the 19 files that touch seeded data were run twice in a row against one mock
  (`--repeat-each=2`), which is what a retry in CI meets.

## The web end-to-end suite

### Where the time goes

| Share of 1,035s | What |
| --- | --- |
| 17% (172s) | `explorations`: the essay, its exhibits and the looks |
| 7% (77s) | `review-fixes`, of which 61s is seven "occasion art" tests |
| 5% each | `routines-kinds`, `looks`, `routines` |
| 3% (31s) | one test in `round7`: 30 wants typed into a form before measuring |
| 7% (75s) | the 21 tests that run a second time on the phone project |
| about 5% | signing in through the page, 188 times |

### Every file

Times are CI seconds summed over the file's runs. "Protected" means it is on the list of things that must not
be weakened without the owner's yes. "Rename" means the file is named after a review round and its tests
belong in files named for what they protect; nothing else is wrong with it.

| File | Protects | Tests (desktop + phone) | CI seconds | Verdict | Note |
| --- | --- | --- | --- | --- | --- |
| `a11y` | axe (WCAG 2.2 AA) on the public pages, a list in seven layouts, /app and a list; look tiles stay whole links without scripts | 4 + 1 | 37.4 | Keep | Protected. Gallery is not in its layout list and it runs in light mode only (see "Gaps"). |
| `agent-invites` | Sharing says which agent sent an invitation and lets the owner cancel it; addresses wrap on a phone | 2 | 4.4 | Keep / Fix | Cancels a seeded invitation: fails on a second run against the same mock (seen). |
| `agent-scope` | An all-lists agent says so; removing it here keeps the others; someone else's agent gets no "everywhere" | 1 | 2.2 | Keep | Who may do what. |
| `app-home` | /app: questions first, list cards, delete from the menu, a new list is private, who can write, share links | 6 | 10.3 | Keep / Fix (applied) | Took in `round8`'s pill check. Its clipboard read now waits for its own copy. |
| `appearance` | Light or dark follows the device; the account setting; the old toggle's cookie still works | 3 | 6.5 | Keep | |
| `audit-fixes` | Bug audit of 27 Nov: plain error sentences, an expired session, an unknown cookie cleared, Sign in first on a list's 404 | 5 | 6.4 | Keep | Named bugs. |
| `auth-and-lists` | Sign in and out; make each kind of list; a private list is the same 404 as a missing one | 5 + 4 | 20.1 | Keep | Protected (privacy). On desktop the three "create a list" tests repeat what 69 `createList` calls do; kept, because they are also the phone runs and the plainest statement of the behavior. |
| `checklist-gallery` | Checklist: tick, Undo, the Done fold, untick; visitors cannot tick; Gallery's pin board; the start button on a preview | 8 | 35.0 | Move down 1 (applied) | The research variant is now a unit test of the format's words: a research list ticks through the same code as a tasks list. Took in the essay file's Checklist test with its 24px and 44px checks. |
| `claim-work` | The claim page shows the work: a product and price on the first phone screen, statuses, 20 wants, a hand-over | 4 | 2.6 | Keep | |
| `claim` | Keeping a list an agent started: headers, sign-up, expired and used links, hand-over, /llms.txt and /agents.txt | 8 | 11.2 | Keep | The /llms.txt wording could be a unit test of the function that writes it. It costs 0.2s here, so it stays. |
| `clean-eyes-b1` | Review of 25 Nov, batch 1: Privacy and Terms wording, a failed report, icons, phone list rows, bottom sheets, the claim page | 8 | 10.3 | Keep / Rename | Its Privacy and Terms test now overlaps `terms`. |
| `clean-eyes-b2` | Review batch 2: /app naming and nav marks, "+ Add" focus, the blue add button, no Open pill, an opened done task, the phone meta line, 44px controls | 7 | 14.1 | Keep / Fix / Rename | "Connect one" is asserted only `if` the link exists, after a click whose failure is swallowed: the test cannot fail if the link disappears. The link is there today, so the `if` can simply go. |
| `clean-eyes-b2-looks` | Review batch 2, looks: a holiday tile to its preview, sign-in names the occasion, a /for task page, share tags, Board and Sections on a phone | 7 + 3 | 14.0 | Keep / Rename | Its first test walks the same path as tests in `looks-retired` and `review-fixes` (see "Waiting for a yes"). |
| `clean-eyes-b3` | Review batch 3: the agent card's facts, the country guess, hand-over beside Delete, Activity in plain sentences | 5 | 8.8 | Merge 1 (applied) / Rename | The Skills starter test is now part of `skills`. |
| `connect-key` | /connect/key: the plain key for apps, never in the address, noindex, a cleaned label, without JavaScript | 7 | 14.3 | Keep | Reads the clipboard by polling: safe. |
| `connect-links` | msgblast's steps and note; every app's section links to its own site | 2 | 8.5 | Move down 1 | The second test loads 15 pages (6.3s) to check a table of links. A unit test over the table and one rendered page say the same. The table is inside the route file, so this needs a small change to the app and is not applied. |
| `connect-list` | /connect: the list picker, one app at a time, key apps, what each app's check covers | 6 | 8.8 | Keep | |
| `details-and-errors` | The details prompt after adding; a client-side 404 reports nothing | 2 | 3.5 | Keep | |
| `developers` | /developers: the guide as a page and as Markdown, tabs, copy, folds, without JavaScript, phone | 8 | 4.8 | Remove 1, Fix (applied) | The /connect/key redirect test repeated `connect-key`. Its clipboard read now waits for its own copy. |
| `explorations` | The interactive essay and its exhibits; and, since that redesign, the looks themselves: titles keep their row, no name is cut, WebKit at phone width | 16 + 3 | 171.5 | Keep / Fix | See "The essay file". |
| `feedback` | Feedback: three kinds, the limit, held until accepted and never shown to visitors, the status page, robots.txt | 14 | 14.0 | Keep / Fix | Privacy. One assertion sits under `if (await card.count())`. One test fails on a second run (seen). |
| `header` | The header is one line; the hero has one action and the words to copy | 2 + 2 | 8.5 | Keep | Owner's sentence. Reads the clipboard after the page says "Copied", which is set after the copy: safe. |
| `home-sharing` | Home: "Share a list" follows the three kinds; no sideways scroll | 2 + 1 | 3.8 | Keep | |
| `login-code` | The code sends itself at six digits, once; paste; five digits; a wrong code; a scripted value; without JavaScript | 6 | 7.2 | Keep | Its no-JavaScript test repeats what eight other no-JavaScript tests do on their way in (see "Waiting for a yes"). |
| `looks` | List settings, Look: preview, Keep, Save, keyboard, without JavaScript, the phone picker, Heat's gradient, axe in four states | 11 + 3 | 54.1 | Keep | Three phone tests set 390px themselves, so they run twice at the same width (see "Waiting for a yes"). |
| `looks-retired` | Old Cards links redirect; a season tile leads to a gift list; out-of-season occasions redirect | 3 | 14.0 | Keep / Fix | What is offered is already in `looks.test.ts`; the redirects need the server. Seven page loads could be seven requests (7s). |
| `marquee` | The "Works with" row drifts on every device, with reduced motion too; pauses on keyboard focus; its order | 5 + 2 | 15.9 | Keep / Fix | Reduced motion, owner's decision. Two skips are by design (touch only, keyboard only). Four fixed 1.5s waits could poll (3s). |
| `no-js-prg` | Without JavaScript a reload or back and forward never repeats a change | 2 | 2.4 | Keep | Named bug (27 Nov). |
| `og` | Share images render; a private list gets the generic one; markup in a title is drawn as text | 5 | 5.5 | Keep | Privacy. |
| `optin` | "Email me about new features": ticked by default, not for the EU, EEA, UK and Switzerland; never changed by signing in | 9 | 11.7 | Move down 1 (applied) | The GB case is `consent.test.ts`'s (nine countries); DE still proves the visitor's country reaches the box and the stored choice. One step runs under an `if`. |
| `personas` | /for: the index, three sample pages, noindex pages, an unknown one, start with a sample | 7 + 1 | 7.9 | Keep | Took in `round3`'s one-line /for test (applied). |
| `previews` | Home previews are pictures at three widths: nothing scrolls inside | 3 | 4.0 | Keep | |
| `review-fixes` | A done box is visibly ticked; occasion art never covers the header (seven layouts); invite errors; price history; "you"; a gift list is private | 13 | 77.3 | Keep / Fix / Rename | 61s in seven art tests: each reloads the list for each of two widths, 98 loads. Resizing the open page keeps every assertion (about 25s). |
| `round3` | Typed addresses, the 404's next steps, sign-in titles, unsubscribe, settings order, the three kinds on home | 9 | 17.1 | Merge 1 (applied) / Rename | |
| `round4` | Agent marks, deleting a list, the account page, starting from a look, a private list's 404, an empty want | 7 | 18.4 | Keep / Rename | Its private-404 test is contained in `audit-fixes` (see "Waiting for a yes"). |
| `round5` | A bought want is one line; a Sheet row opens in place | 2 | 2.6 | Keep / Rename | Both unique. They belong in `sheet`. |
| `round6` | New list on a phone, Share says who can open it, visibility choices, /connect's next sentence | 4 | 7.4 | Keep / Rename | |
| `round7` | A link that cannot be checked says so; nothing scrolls sideways at 320px with a 140-character title and 30 wants | 3 | 35.8 | Keep / Fix | Protected. 27 of its 31s go on typing 30 wants into the form; posting them keeps the test as it is. |
| `round8` | Coupons only where there is one, even radios, the phone header, the footer on one row | 5 | 7.7 | Merge 1 (applied) / Rename | |
| `routines` | Routines: hidden until switched on; the tab and cards; Run now, live; the privacy page byte for byte; empty states; without JavaScript | 20 | 53.9 | Keep / Fix | Protected. Its serial group is not safe to retry and three later tests need what earlier ones left. A 13s test sleeps 1.1s per list because the mock's clock has whole seconds. |
| `routines-account` | Keys, the credit line, Notifications, Time zone | 4 | 15.0 | Keep | Fresh accounts only: safe to retry. |
| `routines-asks` | History under a card; the email's Pause and Keep pages, which never act on opening | 6 | 5.3 | Keep / Fix | One test needs the test before it; the file needs to run before `routines` (it says so). Three fail on a second run. |
| `routines-history` | History for each of seven kinds says what started the run and how it went | 9 | 14.8 | Merge | Seven tests, one table, seven sign-ins: one test with seven steps saves 6s. Not applied: the routines files are changing today. |
| `routines-kinds` | New routine: the kinds offered, each with its settings and the follow choice; email choices; unknown kinds | 13 | 54.6 | Keep / Fix | Five tests make routines on seeded lists and fail on a second run (seen). |
| `routines-notices` | For you: notices by list; Open marks seen; Dismiss; never off the site | 2 | 4.2 | Keep / Fix | Uses up seeded notices: fails on a second run (seen). |
| `routines-recipients` | Also send to: states, the private-list warning, the ask and stop pages, never the asker's email | 7 | 15.3 | Keep / Fix | Privacy. Its serial group uses up seeded links: the first test fails on a retry (seen). |
| `routines-suggestions` | A routine's suggestions shown as things, a stranger's as text; guides; Reject these; a promoted find | 6 | 11.0 | Keep / Fix | Uses up seeded suggestions: four fail on a second run (seen). Needs to run before `routines`. |
| `routines-urls` | Saved URLs: states, the handshake, the secret shown once; changes sent to a URL | 5 | 14.8 | Keep / Fix | Names are unique per run since `3adeb0d`. See "Not safe to retry" for what is left. |
| `search-verification` | The two search engine ownership tags in the home page's head | 1 | new | Keep | Protected. Added after the measured run. |
| `season` | The season band's tiles by date, with an injected clock; no band after the season | 6 | 7.2 | Keep | Protected. `season.test.ts` holds the same dates; this proves the clock reaches the page. |
| `settings` | Make a key and remove the agent; invite, accept, remove a member | 2 | 6.6 | Keep | |
| `settings-agents` | Settings, Agents: the owner sees all, a member their own; the empty state; without JavaScript | 4 (5 now) | 8.2 | Keep | Who may see what. |
| `share-agent` | Share with an agent: nothing made until the press, the key shown once and never in the address; menus agree; a key never used | 9 | 18.5 | Keep | Its clipboard read was made to poll in `0a27da1`. |
| `share-invite` | "Share list" with its ring, held still under reduced motion, gone once shared | 4 | 9.4 | Keep | Reduced motion. |
| `sheet` | The Sheet: photos, sizes, long notes, phone rows, sorting, "Lowest verified" | 8 | 14.2 | Keep | |
| `sheet-fit` | The Sheet fits at four widths: no sideways scroll | 4 | 2.6 | Keep | Protected. |
| `signin` | Too many codes; the attempt in a cookie; sign-in never leaves the site | 6 | 6.6 | Keep | Four hostile `next` values, each a full sign-in; `url.test.ts` holds 14 (see "Waiting for a yes"). |
| `skill` | The skill as a file, a ZIP and a version; /llms.txt; /connect's remember step, with axe | 5 + 1 | 8.7 | Keep | |
| `skills` | Skills: first run, edit, off, delete, the cap of 20, the phone editor, private | 6 | 12.3 | Keep | Took in `clean-eyes-b3`'s starter test (applied). |
| `start-ways` | Home's one way in, robots.txt, /connect for agents, the kept-list line, account agent keys, the hand-over link | 8 | 10.9 | Remove 1 (applied) / Fix / Rename | Its last test repeated two others. Another removes a seeded agent key and fails on a second run (seen). |
| `stylesheet-guard` | A missing stylesheet reloads the page once, never in a loop | 3 | 4.5 | Keep | Named deploy bug. Its waits are the test. |
| `terms` | The Routines section of the terms, dated and said on the page | 1 | new | Keep | Owner's sentences. Added after the measured run. |
| `traffic` | The owner's traffic page; others get a 404; a real visit is counted, our own checks never | 4 | 10.2 | Keep | Who may see what. |
| `work` | Working a list: answers, suggestions, a refused tick, questions, claims, remove, done with a note, bought | 8 | 16.6 | Keep / Fix | Every test changes the seeded demo lists; all eight fail on a second run (seen). It is last by name, which is the only reason nothing reads those lists after it. |

### The essay file

`explorations.spec.ts` is 172 seconds, a sixth of the suite, and holds two different things.

Four of its tests (five before this branch) are not about the essay. They are the only tests that every look
keeps a title at 60% of its row at phone width, that no name is cut, that the adopted looks load the right
stylesheets, and the one WebKit run. They should move to a file named for the looks, unchanged.

The rest tests one published page very thoroughly:

| Test | CI seconds | Finding |
| --- | --- | --- |
| axe on the essay, the index and every exhibit, light and dark | 51.4 | 56 page audits in one test. Keep: it is the only dark-mode axe pass over the looks and the only axe pass over Gallery. It would be clearer as two tests (light, dark), which also lets shards share it. |
| every look has its words and its live pair (runs twice) | 19.0 + 18.3 | The test sets 390 by 844 itself, so the desktop project and the phone project both run it at phone width. The phone project's run is the truer one (touch, a phone's user agent). |
| a phone holds a few live pages; first screen (each runs twice) | 11.4 + 9.6 | Same. |
| a frame that has not drawn offers a link after eight seconds | 12.8 | Waits eight real seconds. Playwright's clock can jump them (about 8s saved). |
| without JavaScript the essay reads start to finish | 10.8 | Keep. |
| the six adopted looks are the product | 3.1 | Loads every look a second time with `?look=next`, a flag from the exploration that no longer exists, to show it changes nothing. Those eight loads can go. |
| the same in WebKit, as on an iPhone | skipped | **Never runs in CI**: CI installs Chromium only, and the test skips itself when WebKit is missing. It runs on a machine that has WebKit (4.6s here). |

### Applied on this branch

Each is one commit. The test named in "Still covered by" was run against a deliberate break (see "Proofs").

| Removed | Kind | Still covered by | History |
| --- | --- | --- | --- |
| `developers`: "the guide's key link is the real /connect/key page" | Remove | `connect-key`: "signed out: sign in comes back to the step", the same redirect with a stricter check | Added with SPEC 24 (`22f871d`), no bug named |
| `clean-eyes-b3`: "Skills: a starter's text is an example, and Save waits" | Merge | `skills`: "first run", which already checked the empty box, the example and the disabled Save; it now also types and clears | Clean-eyes review, batch 3 (`9aed00f`), item D1; `skills` names D1 too |
| `round8`: "'Something else…' is one more pill" | Merge | `app-home`: "/app: questions first", same card, one more line | Round 8 (`afdeb53`), no bug named |
| `round3`: "/for index: Start a list top and bottom" | Merge | `personas`: "the /for index links to persona pages", one more line (now on the phone too) | Round 3, no bug named |
| `start-ways`: "an agent's list with nothing done" | Remove | The card after a reload: `review-fixes`: "a list nobody has worked on". The blue add button beside it (review H5): `clean-eyes-b2`: "a new list: … the add button is the blue one" | Its title describes a line that no longer exists; what it asserted is in the two tests named |
| `explorations`: "the Checklist ticks and unticks on a real list" | Merge | `checklist-gallery`: "Checklist on a tasks list" (and on a shopping list), which now carry its 24px circle, 44px target and round shape checks | Added with the looks redesign (`ce54346`) |
| `checklist-gallery`: "Checklist on a research list" | Move down | New `app/lib/formats.test.ts` (the words "answered" and "Answered"); the tick itself by the tasks variant: a research list posts the same `set-status` form | Owner's request of 26 Nov (`f6f5938`): boxes to check off. Both remaining variants keep it |
| `optin`: "a visitor from GB starts unticked" | Move down | `consent.test.ts` (GB and eight more); `optin`: "a visitor from DE" proves the country reaches the box | Owner's decision of 25 Nov (`e9f1ad8`); the rule is unchanged |

Also applied, because the changed file order makes it matter: the two tests that read the clipboard once,
straight after a click (`app-home`, `developers`), now wait for their own text, as `share-agent` does since
`0a27da1`.

### Waiting for a yes

These are redundant or cheaper another way, but each touches something that must not be weakened without the
owner saying so. None is applied.

| Change | Saves | Why it needs a yes |
| --- | --- | --- |
| Run the essay's three phone tests in the phone project only | 28.6s | Phone width and sideways scroll. The phone project's run stays; the desktop project's copy at the same 390px goes. |
| The same for the three phone tests in `looks` | 9.0s | 44px targets. |
| `signin`: four hostile `next` values to one, the rest in `url.test.ts` (which has them, bar `/%0A/`, to be added) | 3.1s | Added by a security fix ("strict next", `68510aa`). |
| `season`: four dates to two; `season.test.ts` has all of them | 2.6s | The season band's dates are named as protected. |
| `login-code`: "without JavaScript the button still signs in" | 0.5s | Works without JavaScript. Eight other no-JavaScript tests sign in the same way first. |
| `round4`: "a private list's 404 offers to sign in and come back" | 0.5s | Privacy. `audit-fixes` asserts the same link, its place and its style, on an address that does not exist; it could loop over both. |
| One path from a season tile to a gift list instead of three (`looks-retired`, `review-fixes`, `clean-eyes-b2-looks`) | about 4s | One of the three asserts the gift list is private. The home page is also changing on another branch. |
| Drop the `?look=next` loads in `explorations` | about 2s | They sit inside a no-JavaScript test. |

### Fixes that keep every assertion

| Change | Saves in CI |
| --- | --- |
| Sign in by two requests in the helper, not through the page (188 calls). Sign-in through the page stays tested in `auth-and-lists`, `login-code`, `optin`, `signin`, `claim` and `no-js-prg`. Measured here: 0.17s a call | about 50s |
| `review-fixes` art tests: resize the open page instead of loading it again for the second width | about 25s |
| `round7`: post the 30 wants instead of typing them | about 24s |
| `explorations`: jump the eight-second wait with Playwright's clock | about 8s |
| `routines`: "seven lists" sleeps 1.1s per list for the mock's whole-second clock; give the mock milliseconds | about 8s |
| `looks-retired`: check the seven redirects by request | about 7s |
| `routines-history`: seven kinds in one test | about 6s |
| `connect-links`: the links table as a unit test | about 5s |
| `marquee`: poll for movement instead of four fixed waits | about 3s |

### Not safe to retry, or dependent on order

The mock keeps its state for a whole run, and CI retries a failed test once (a serial group from its first
test). A test that uses up a seeded fixture therefore cannot pass on a retry, and a test that reads what
another file left behind breaks when the files are split differently. Both happened on 28 Nov.

Run twice against one mock, the first pass of 133 tests was green; the second had **30 failures and 12 that
did not run**:

| File | Fails the second time | Because |
| --- | --- | --- |
| `work` | 8 of 8 | Promotes, rejects, answers, releases, removes and buys seeded items |
| `routines-kinds` | 5 of 13 | Makes routines on seeded lists; each agent or want can have only one |
| `routines-suggestions` | 4 of 6 | Keeps, dismisses, rejects and promotes seeded suggestions |
| `routines` | 3, and its serial group stops | Renames, reschedules, pauses and deletes one seeded routine |
| `routines-asks` | 3 of 6 | Reads the routine that `routines` deletes |
| `routines-recipients` | 1, and its serial group stops | Seeded ask and stop links are used once |
| `routines-urls` | 1, and its serial group stops | Its last test resumes the URL its first test expects stopped (still so after `3adeb0d`; see below) |
| `routines-history`, `routines-notices`, `agent-invites`, `feedback`, `start-ways` | 1 each | A seeded row is opened, dismissed, cancelled, accepted or removed |

**Serial groups.** There are three. A retried group starts again at its first test.

| Group | Safe to retry? |
| --- | --- |
| `routines`: "on: the Routines tab and cards" | No. Its first test reads the schedule and status its second test changes, and its fifth test deletes a routine its first test lists. |
| `routines-recipients`: "other addresses" | No. Its first test expects two seeded addresses in states its second and third tests change for good. |
| `routines-urls`: "URLs" | Partly. Names are unique per run since `3adeb0d`, so a retry no longer meets its own rows. But its last test resumes a stopped URL, and its first test asserts that URL is stopped: run twice on `0a27da1`, the second pass failed at its first test (seen). A retry passes only if the first failure came before the last test. |

**Order between files.** These rely on running before or after another file, which holds only while both
land in the same shard in name order: `routines-asks` and `routines-suggestions` before `routines` (both say
so); `routines-history` before `routines` (which deletes the routine one of its tests reads); everything that
reads the demo lists before `work`. In `routines-asks`, "coming back to a used link" needs the test above it
to have just run, without being in a serial group.

**Clipboard.** The browser's clipboard outlives a test, and a copy is asynchronous. Every test that reads it:

| Test | Reads | State |
| --- | --- | --- |
| `share-agent`: the press creates one key and copies the prompt | by polling | Fixed in `0a27da1` |
| `connect-key`: three tests | by polling | Safe |
| `header`: the words to give an agent copy on a tap | once, after the page says "Copied" (set after the copy) | Safe |
| `app-home`: share links carry `?ref=share` | once, straight after the click | Fixed on this branch |
| `developers`: copy gives the code as the guide has it | once, straight after the click | Fixed on this branch |

**The fix for the first two kinds** is one piece of test plumbing rather than a patch per file: the mock
already has a reset (`resetMockStore`, behind `POST /__reset`), but nothing in the web app can reach it. A
route that exists only when `API_BASE_URL=mock` and calls it, used in a `beforeAll` of every file that changes
seeded data, makes each of those files independent of the others and makes a retried group start clean. The
alternative taken so far, loosening an assertion so that it passes in either state, makes the test weaker each
time.

### Gaps

Found while reading; none is caused by the suite's size.

- **WebKit at phone width does not run in CI.** `explorations`: "the same in WebKit" skips where WebKit is
  not installed, and CI installs Chromium only. On 25 Nov a row broke only with Reduce Motion on an iPhone.
  Installing WebKit on one shard costs about half a minute.
- **"A list page in every layout has no accessibility violations" lists seven layouts.** Gallery was added on
  26 Nov and is not in it. The page is checked in light mode only. The essay's sweep covers both for now, by
  way of its exhibit frames.
- **`check:a11y` and `check:private` are not run by `pnpm check` or by CI.** The first is the axe pass at
  phone and desktop, light and dark, signed out and in; the second checks what an owner, a member, a stranger
  and a visitor can reach on a private list. Both need a running dev server, which the e2e job already has.
- **Assertions that cannot fail.** `clean-eyes-b2` ("Connect one"), `feedback` (the card after the reports)
  and `optin` (the invite link) each assert under an `if` that silently skips when the thing is missing.
- **`check:developers` and `check:skill` compare with the live server**, so the `check` job goes red when
  the server's text changes, whatever the commit holds. That is their purpose; it is worth knowing when
  reading a red run.

### Proofs

Each row: the behavior was broken with one line, the covering test was run, and it failed. The break was then
reverted.

| # | Test proposed to go | The break | The test that caught it | Result |
| --- | --- | --- | --- | --- |
| 1 | `developers`: key link redirect | /connect/key, signed out, redirects to `/login` with no `next` | `connect-key`: signed out comes back to the step | Failed: got `/login` |
| 2 | `clean-eyes-b3`: Skills starter | Save is enabled with nothing written | `skills`: first run | Failed: Save was enabled |
| 3 | `round8`: the pill | "Something else…" on /app is a plain link | `app-home`: questions first | Failed: class was `link` |
| 4 | `start-ways`: nothing done (button) | The add button is quiet beside the agent card | `clean-eyes-b2`: the add button is the blue one | Failed: class was `btn-quiet` |
| 5 | `start-ways`: nothing done (card) | The agent card is hidden once a list has wants | `review-fixes`: a list nobody has worked on | Failed: heading not found |
| 6 | `explorations`: Checklist (size) | The Checklist's tick is drawn at 20px | `checklist-gallery`: Checklist on a tasks list | Failed: 20, expected 24 |
| 7 | `explorations`: Checklist (untick) | Unticking posts "done" again | `checklist-gallery`: Checklist on a tasks list | Failed: the box never came back |
| 8 | `checklist-gallery`: research | A research list's word is "done" | `formats.test.ts` | Failed, two tests |
| 9 | `optin`: GB | GB is left out of the countries | `consent.test.ts` | Failed |
| 10 | `optin`: GB (wiring) | The visitor's country header is ignored | `optin`: a visitor from DE | Failed: the box was ticked |
| 11 | `signin`: three of four `next` values (not applied) | `safeNext` returns what it is given | `url.test.ts`, and `signin` with `//evil.example` | Both failed |
| 12 | `login-code`: no-JavaScript sign-in (not applied) | The Sign in button is disabled | `no-js-prg`: both tests | Failed: both timed out |
| 13 | `round4`: private 404 link (not applied) | The 404's Sign in link drops `next` | `audit-fixes`: Sign in back to it comes first | Failed: got `/login` |
| 14 | `explorations`: desktop copy of a phone test (not applied) | The essay's bar reads "Usual list" | `explorations`: first screen, phone project only | Failed |

Proof 3 first passed: the break had gone into the list page's copy of the control, which /app does not use.
It was repeated on /app's own. The list page's "Something else…" has no test of its style; it was not
covered before either.

## Unit tests

27 files, 88 tests before this branch (91 after), half a second. `node --test` over `app/lib/*.test.ts` and
`mock/*.test.ts`.

Nothing to remove. They are where the cheap copies of several e2e checks already live (`season`, `url`,
`consent`, `looks`, `exhibits`, `brands`), which is what makes the "move down" rows above possible. Five test
the mock itself against shapes the web relies on. `spelling.test.ts` and `personas.test.ts` are protected and
untouched.

Worth adding when the matching e2e test is next touched: the links table of /connect, the text of /llms.txt,
and the routes that redirect (`redirects.ts`), all of which are data or pure functions tested today by loading
pages.

## Static checks

`pnpm check` runs typecheck, the unit tests, `check:contrast`, `check:contract`, `check:skill` and
`check:developers` in about 11 seconds. All are kept as they are; the three that compare the web with the
real server are protected. `check:a11y` and `check:private` exist and are run by nothing (see "Gaps").

## Server suite

Private repository, described here in general terms only. About 150 files and 930 tests in about half a
minute. It tests most behaviors twice on purpose, once at the service layer and once through the MCP tools;
the privacy tests are in both layers and should stay in both. No skipped tests, no duplicate titles, nothing
found that tests a feature that is gone. A dozen files are named after review rounds, as on the web; their
tests are specific and current. Nothing to remove. The tests that hold a feature hidden before its launch
should go only when the switch itself is removed from the code.

## Production checks

Private repository, in general terms only. Fifteen scripts run by hand after a server deploy. Three findings,
with detail in the report to the owner's orchestrator rather than here:

- Some scripts print a failure but still exit with success, so a runner that trusts exit codes would miss it.
- Several walk the same flow at two layers and each make and delete their own list; sharing a list would use
  less of the test account's daily allowance.
- The signed-in page check does not yet open the pages added since it was written.

## After the recommendations

| | Today | This branch | With every row above |
| --- | --- | --- | --- |
| Spec files | 62 (64 on `main` now) | 62 (64) | the same, or about 55 once round-named files are re-homed |
| e2e tests | 375 | 367 | about 350 |
| Runs (desktop + phone) | 396 | 388 | about 370 |
| CI test time | 17.3 min | 17.0 min | about 14 min |
| Slowest of six CI shards | 3.7 min | 3.7 min | about 3 min; five shards would do |
| Local, six shards one after another | 9.7 min (measured, busy machine) | the same | about 8 min |
| Local, six shards side by side | 2.6 min (measured) | the same | about 2 min |
| Tests that fail on a retry | 30, and 12 that do not run | the same | 0 with the mock reset |

## The five changes that buy the most

1. **A reset for the mock, called by every file that changes seeded data.** Buys no time. It ends the class of
   failure seen twice on 28 Nov, lets a retry pass, and stops each new file from disturbing the others. It
   also removes the reason to loosen assertions.
2. **Make the heaviest tests cheaper without touching what they assert**: sign in by request, resize instead of
   reloading in the art tests, post the 30 wants, jump the eight-second wait. About 1¾ minutes of 17.
3. **Run local shards side by side.** No test changes. Measured here: 2.6 minutes for the whole suite against
   9.7 one after another. It needs three things the config nearly has: a port per shard (`E2E_PORT`, already
   there), an output folder per shard (`--output`), and dev servers started a few seconds apart. Started
   together, three of six failed to start because the local Workers runtime locks its database while it
   starts; eight seconds apart, all six ran and passed. A `test:e2e:local` script can do all three.
4. **Decide the essay file.** Run its phone tests once, and move the four tests about the looks into their own
   file. About 30 seconds, and the looks' protection stops depending on an essay's test file.
5. **Close the three gaps**: WebKit in CI, Gallery and dark mode in the accessibility pass, `check:private`
   and `check:a11y` run by something. This adds about a minute and is the part of this audit most likely to
   catch a real bug.

After those, re-home the tests in round-named files (`round3` to `round8`, `clean-eyes-*`, `review-fixes`,
`audit-fixes`, `start-ways`) into files named for what they protect, in one mechanical commit when no other
branch is editing `e2e/`. It saves no time; it is what lets the next person see that a behavior already has a
test.
