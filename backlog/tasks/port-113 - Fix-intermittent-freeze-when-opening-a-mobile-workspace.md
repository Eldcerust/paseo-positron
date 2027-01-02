---
id: PORT-113
title: Fix intermittent freeze when opening a mobile workspace
status: In Progress
assignee: []
created_date: '2027-01-02T09:11:50Z'
updated_date: '2027-01-02T13:09:07Z'
field_updated_at:
  content: '2027-01-02T13:09:07.371Z'
labels:
  - mobile
  - performance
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

Build 26. Positron uses a WebView, so the native cover preparation never ran on its direct route. Compact WebViews now prepare cold timelines before navigation, using the existing owner and deferred release. Preparation skips the current workspace. The switch tests passed 13 cases and the app type check passed.

Production web exports in mobile Chromium, 390 × 844, 4× CPU throttling, local test daemon, mock 65-turn chat, three fresh profiles per version. The shell bridge was simulated at tap time. Times are milliseconds from pointer down. Visibility uses Playwright polling on the target message. Warm returns may reuse the retained screen.

| Measurement | Build 25 | Build 26 |
| --- | --- | --- |
| First timeline request | 490, 519, 521 | 434, 390, 399 |
| First visible target | 830, 880, 854 | 774, 726, 729 |
| Return to target | 330, 347, 311 | 282, 285, 282 |
| Long task at timeline response | 249, 276, 245 | 193, 181, 189 |

The prefetch-only trial had a median first visible target of 834 ms. Build 26 also reduces the initial mount under PORT-111. The intermittent 3–5 second freeze did not reproduce here. Native device and slow-link checks remain open.

Three synthetic runs per version showed cold median 854 to 729 ms. The device freeze remains unconfirmed. See docs/performance/build27/README.md for recorded traces.

Skip cloning rows with no matching plugin and allocate projected arrays only for changed output. 2,500 synthetic unmatched rows took 1.640 ms before and 0.0895 ms after. See docs/performance/timeline-projection. This does not explain the full 3–5 second delay. Device navigation and request timing still pending.
<!-- SECTION:NOTES:END -->
