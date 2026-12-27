# ShareList guides and analytics

These captures show the local production build of [bc280fb](https://github.com/contains-studio/wantmcp/commit/bc280fb91147b02b61c88d3c026143566beaac60) using Chrome, the mock ShareList API and a test-only web stream. All account and list details are synthetic. No email was sent and no provider was connected.

## Video

[Watch the 28-second walkthrough](guide-walkthrough.mp4)

A signed-in test user allows analytics, picks Cursor and Codex, copies instructions for a friend, copies a personal prompt, creates a private example and turns analytics off. The browser recording uses real-time playback. Google requests were intercepted locally. The recording shows the website. It excludes Google’s reporting UI.

## Screenshots

The paired views are 1380 by 940 and 390 by 844 CSS pixels. The single workflow captures are 1280 by 850.

| Surface | Desktop | Phone |
| --- | --- | --- |
| Optional analytics | [Desktop](shots/desktop-choice.png) | [Phone](shots/phone-choice.png) |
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

The storage and session captures simulate a full storage quota and an expired login on the local mock API. The sign-in form keeps the selected pair, order and friend example in its return address.

The walkthrough shows [agent selection](shots/choose-apps.png), [friend instructions](shots/friend-copy.png), [a personal prompt](shots/personal-copy.png) and [the private result](shots/private-result.png). The optional analytics setting is shown [enabled](shots/analytics-on.png) and [disabled](shots/analytics-off.png).
