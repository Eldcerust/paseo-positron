---
id: PORT-113
title: Fix intermittent freeze when opening a mobile workspace
status: In Progress
updated_date: '2027-01-02T10:03:40Z'
assignee: []
created_date: '2027-01-02T09:11:50Z'
labels: [mobile, performance]
dependencies: []
priority: high
ordinal: 113000
workflow_history:
  - at: '2027-01-02T09:11:50Z'
    status: To Do
  - at: '2027-01-02T09:56:19Z'
    from: To Do
    status: In Progress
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

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
For a workspace without saved layout, prefetch now selects the earliest eligible agent in one pass with the same ID tie-break. Previously it built the full visibility result, sorted all candidates and copied the set to select one ID. Saved-layout navigation is unchanged. 33 agent visibility tests and 12 switch-cover browser tests passed. Compare workspace.switch.press, first_commit_rows, list_ready and cover_off against message fetch timings on devices. No evidence yet that selection alone accounts for the reported 3–5 seconds.

Build 25 candidate. On the Android emulator, switching from verify23 to history showed a loading spinner at the first capture around one second after selection. The 65-turn synthetic chat then loaded. This confirms navigation but does not bound time to messages or rule out stalls.
<!-- SECTION:NOTES:END -->
