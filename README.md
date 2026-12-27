# ShareList guides and analytics

These captures show the local production build of [95e6c79](https://github.com/contains-studio/wantmcp/commit/95e6c797aabd0aae0be9ee7014d7f4508402dc88) using Chrome, the mock ShareList API and a test-only web stream. All account and list details are synthetic. No email was sent and no provider was connected.

## Video

[Watch the 30-second walkthrough](guide-walkthrough.mp4)

A signed-in test user allows analytics, picks Cursor and Codex, copies instructions for a friend, copies a personal prompt, creates a private example and turns analytics off. The browser recording uses real-time playback. Google requests were intercepted locally. The recording shows the website. It excludes Google’s reporting UI.

[Watch the 8-second list sort](sorting.mp4)

The second capture delays the local JavaScript file to show how the sort control stays in place while the page loads. The seeded list then switches from the cheapest to the highest price. Both recordings play in real time.

## Screenshots

The paired views are 1380 by 940 and 390 by 844 CSS pixels. Sorting uses a 1280 by 900 desktop viewport. The single guide workflow captures are 1280 by 850.

| Surface | Desktop | Phone |
| --- | --- | --- |
| Bottom cookie overlay | [Desktop](shots/desktop-choice.png) | [Phone](shots/phone-choice.png) |
| All 325 pairs | [Desktop](shots/desktop-directory.png) | [Phone](shots/phone-directory.png) |
| Three-person planner | [Desktop](shots/desktop-planner.png) | [Phone](shots/phone-planner.png) |
| Claude Code setup | [Desktop](shots/desktop-app.png) | [Phone](shots/phone-app.png) |
| Codex and Cursor | [Desktop](shots/desktop-pair.png) | [Phone](shots/phone-pair.png) |
| With a friend | [Desktop](shots/desktop-friends.png) | [Phone](shots/phone-friends.png) |
| Personal example | [Desktop](shots/desktop-own.png) | [Phone](shots/phone-own.png) |
| Two Claude sessions | [Desktop](shots/desktop-same.png) | [Phone](shots/phone-same.png) |
| Manual and installable apps | [Desktop](shots/desktop-setup.png) | [Phone](shots/phone-setup.png) |
| Planning a trip with friends and AI | [Desktop](shots/desktop-article.png) | [Phone](shots/phone-article.png) |
| Shared grocery list | [Desktop](shots/desktop-example.png) | [Phone](shots/phone-example.png) |
| Privacy and withdrawal | [Desktop](shots/desktop-privacy.png) | [Phone](shots/phone-privacy.png) |
| Storage error | [Desktop](shots/desktop-storage.png) | [Phone](shots/phone-storage.png) |
| Starting with an expired session | [Desktop](shots/desktop-expired-start.png) | [Phone](shots/phone-expired-start.png) |
| Return to sign-in | [Desktop](shots/desktop-expired-recovery.png) | [Phone](shots/phone-expired-recovery.png) |
| Solo example first | [Desktop](shots/desktop-solo-first.png) | [Phone](shots/phone-solo-first.png) |
| Two gift budgets | [Desktop](shots/desktop-team-gift.png) | [Phone](shots/phone-team-gift.png) |
| Choosing a task app | [Desktop](shots/desktop-compare.png) | [Phone](shots/phone-compare.png) |
| Codex connection steps | [Desktop](shots/desktop-codex-setup.png) | [Phone](shots/phone-codex-setup.png) |
| Cookie overlay in dark mode | [Desktop](shots/desktop-dark-choice.png) | [Phone](shots/phone-dark-choice.png) |
| Sort while scripts load | [Desktop](shots/desktop-loading.png) | [Phone](shots/phone-loading.png) |
| Sort by highest price | [Desktop](shots/desktop-sorted.png) | [Phone](shots/phone-sorted.png) |

The Codex and Cursor example shows who can book the last seat in a class. The two Claude chats start with a spelling quiz. In that guide, the personal example comes first unless the visitor follows a friend’s link.

The storage and session captures simulate a full storage quota and an expired login on the local mock API. The sign-in form keeps the selected pair, order and friend example in its return address.

The walkthrough shows [agent selection](shots/choose-apps.png), [friend instructions](shots/friend-copy.png), [a personal prompt](shots/personal-copy.png) and [the private result](shots/private-result.png). The optional analytics setting is shown [enabled](shots/analytics-on.png) and [disabled](shots/analytics-off.png).
