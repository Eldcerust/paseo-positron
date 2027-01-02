---
id: PORT-121
title: Restore Refined Chat rendering on desktop
status: In Progress
assignee: []
created_date: '2027-01-02T12:11:03Z'
updated_date: '2027-01-02T12:24:22Z'
field_updated_at:
  status: '2027-01-02T12:20:10.595Z'
  content: '2027-01-02T12:24:22.709Z'
labels:
  - desktop
  - macos
dependencies: []
type: bug
ordinal: 121000
workflow_history:
  - at: '2027-01-02T12:11:03Z'
    status: To Do
  - at: '2027-01-02T12:20:10Z'
    from: To Do
    status: In Progress
  - at: '2027-01-02T12:24:22Z'
    checked: {ac: [1]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Refined Chat no longer applies to the current Codex conversation in Paseo Positron on macOS. The plugin is enabled and the daemon reported it ready. Desktop activation and the cause remain unverified. See PORT-114 for the separate iOS report.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Document the affected desktop version, settings and reproduction steps.
- [ ] #2 Verify Refined Chat renders messages and tool cards in existing and new chats after relaunch when configured to handle those rows.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Installed macOS arm64 desktop 0.23.3 (e79680851). Host configuration has refined-chat enabled and daemon logs show plugin scope connections. These do not prove desktop renderer activation. Repro from report: open the existing Codex conversation on that host and compare message and tool rows with Refined Chat enabled. Confirm client-side row settings and renderer registration before testing both the existing and a new chat after relaunch.

Reproduced with Collapse turns, both approved host plugins, and Better Paseo presentation.chatEnabled=true. Better Paseo claimed all three replies and 18 tool rows, hiding 17. Changed only chatEnabled to false through the host settings API with revision checking. All 33 other values matched. Fresh nonpersistent WKWebView using the installed desktop UI and both approved plugins showed Refined Chat transforming 4 prompts, 3 replies, 7 reasoning and 18 tool rows. Observed render calls for all four kinds and Better Paseo registering open-tasks. Still verify a new conversation after desktop relaunch. No plugin code or desktop build change required.
<!-- SECTION:NOTES:END -->
