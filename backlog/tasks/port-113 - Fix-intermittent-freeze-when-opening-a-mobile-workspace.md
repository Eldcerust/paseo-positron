---
id: PORT-113
title: Fix intermittent freeze when opening a mobile workspace
status: To Do
assignee: []
created_date: '2027-01-02T09:11:50Z'
labels: [mobile, performance]
dependencies: []
priority: high
ordinal: 113000
workflow_history:
  - at: '2027-01-02T09:11:50Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Tapping a workspace sometimes freezes the app for 3–5 seconds before its messages appear. Test repeated switches between workspaces with short and long histories, including first opens and returns to recently viewed chats. Track separately from typing stalls (PORT-110) and scrolling (PORT-111).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Capture tap, selection feedback, message request, cache or network response and first visible message timings. Correlate stalled frames with these events.
- [ ] #2 Verify selection responds promptly and the UI remains interactive while messages load, including on slow connections.
- [ ] #3 Verify rapid switching shows only the selected workspace's messages and preserves scroll position on return.
- [ ] #4 Record before and after timings across repeated cold and warm opens on iOS and Android and verify the reported freeze no longer occurs.
<!-- AC:END -->
