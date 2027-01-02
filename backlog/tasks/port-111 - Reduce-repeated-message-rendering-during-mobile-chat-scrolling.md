---
id: PORT-111
title: Reduce repeated message rendering during mobile chat scrolling
status: To Do
assignee: []
created_date: '2027-01-02T09:08:48Z'
labels: [mobile, performance]
dependencies: []
priority: high
ordinal: 111000
workflow_history:
  - at: '2027-01-02T09:08:48Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Scrolling up and down through the same chat can make every message appear to render again. Revisit the same rows in long idle and streaming chats on iOS and Android. Distinguish React commits, virtualized remounts and WebView repaints before choosing a fix.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Capture per-message render and mount counts and frame times over repeated passes with text, code and tool history.
- [ ] #2 Verify unchanged visible messages avoid redundant work and returning rows display without flashes, jumps or stale content.
- [ ] #3 Compare before and after on both platforms and preserve bounded memory, scroll position and live updates.
<!-- AC:END -->

## Investigation notes

Start in `packages/app/src/agent-stream/strategy-web.tsx`. Compare the virtual history rows (overscan 8) with the mounted history and live head. Track stable message IDs through each range change and profile `stream-row.tsx`.
