---
id: PORT-139
title: Fill older chat history before scrolling
status: In Progress
assignee: []
created_date: '2027-01-02T18:55:30Z'
labels: [chat, desktop, mobile, performance, release]
dependencies: []
ordinal: 139000
workflow_history:
  - at: '2027-01-02T18:55:30Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Older messages can leave a gap above the latest reply until the reader scrolls upward. Show available history while host sync is pending and prepare nearby cached messages before the first upward scroll.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Fill from cached messages on compact and wide layouts without waiting for sync or a wheel event.
- [x] #2 Prepare nearby local history when cards shrink. Keep the latest reply anchored and wait for sync before fetching remote history.
- [ ] #3 Verify packages for desktop, CLI, Android and both iOS variants and publish separate candidates.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
A short reply with 20 earlier cached rows made zero local reveal requests while sync was pending. The web viewport now treats the next local page separately from a host fetch. While following the latest reply it asks for up to one additional screen of cached history, in whole pages. Remote pagination keeps its existing readiness and size limits.
<!-- SECTION:NOTES:END -->
