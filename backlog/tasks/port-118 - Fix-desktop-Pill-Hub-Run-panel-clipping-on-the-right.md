---
id: PORT-118
title: Fix desktop Pill Hub Run panel clipping on the right
status: In Progress
assignee: []
created_date: '2027-01-02T10:57:16Z'
updated_date: '2027-01-02T11:38:07Z'
field_updated_at:
  status: '2027-01-02T11:29:19.374Z'
  content: '2027-01-02T11:38:07.532Z'
labels: []
dependencies: []
priority: high
type: bug
ordinal: 118000
workflow_history:
  - at: '2027-01-02T10:57:16Z'
    status: To Do
  - at: '2027-01-02T11:29:19Z'
    from: To Do
    status: In Progress
  - at: '2027-01-02T11:38:07Z'
    checked: {ac: [3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Desktop screenshot 7be2cadc at 533 by 476 shows a fully visible Tools tab strip but the command input, Run button, three switches and explanatory text extend beyond the right content boundary. Open Tools, select Run and narrow the window. Separate from iOS search and keyboard overlap in PORT-115.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 At the reported viewport and wider sizes, the command field, Run button and all three switches are fully visible and reachable. Help text wraps within the panel.
- [ ] #2 Measure content and container bounds after resize and tab changes. Verify light and dark themes without executing commands or changing stored automation settings.
- [x] #3 Reproduce the reported dark-theme case in the packaged desktop app with the original host plugins. Record build identity and before/after bounds or screenshots with the command field focused. A Chromium fixture alone is insufficient.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Compared getpaseo/paseo a0566afb0 menu, popover and registry using the Positron web adapters. The same host clients requested 420px in a 392px container. Scoped the width limit to Pill Hub and verified that all switch ancestors fit in the Chromium desktop fixture with Export, Links and Run. Check desktop package on macOS before closing.

Reopened after desktop retest. Screenshot 2ea05607 (1320 × 940 capture, dark theme) shows the focused command field, Run button, all three switch thumbs and help text cut off at the same right boundary. Export, Links and Run are present. The earlier Chromium fixture passed but did not establish a packaged desktop fix. Confirm the running executable and UI bundle revision and inspect computed panel bounds in the desktop WebView.

The running /Applications build reports 7a6d52e02 dirty and lacks the width rule. Retested that packaged UI and clean e79680851 against the same isolated host through their own Elysia servers in macOS WKWebView. Command focused, all three switches went from 15 px outside to 13 px inside. The resized run also fit. See docs/performance/build29/webkit.jsonl. Keep open for actual installed app confirmation. Linux x64 archive has the same exported UI, verified CLI, launcher, PTY and UI host. No Linux graphical test yet.
<!-- SECTION:NOTES:END -->
