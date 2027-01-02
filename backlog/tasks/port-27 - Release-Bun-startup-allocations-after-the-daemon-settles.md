---
id: PORT-27
title: Release Bun startup allocations after the daemon settles
status: Done
assignee: []
created_date: '2027-01-01T18:49:35Z'
updated_date: '2027-01-01T18:52:40Z'
field_updated_at:
  status: '2027-01-01T18:52:40.707Z'
  content: '2027-01-01T18:52:40.707Z'
labels: []
dependencies: []
ordinal: 27000
workflow_history:
  - at: '2027-01-01T18:49:35Z'
    status: In Progress
  - at: '2027-01-01T18:52:40Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Measure retained RSS and CPU tradeoff after startup and verify first requests and shutdown
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
One Bun shrink request three seconds after startup, skipped when sockets are active or pending, cancelled on shutdown. Isolated daemon RSS settled at 128.16 MiB vs 139.83 in a control. Total CPU over 15 idle seconds was 224 vs 119 ms, a one-time cost. Active client remained responsive with zero shrink calls. No recurring collection. Server build and typecheck passed.
<!-- SECTION:FINAL_SUMMARY:END -->
