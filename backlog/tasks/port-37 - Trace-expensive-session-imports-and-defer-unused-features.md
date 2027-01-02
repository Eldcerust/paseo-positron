---
id: PORT-37
title: Trace expensive session imports and defer unused features
status: Done
assignee: []
created_date: '2027-01-01T19:07:59Z'
updated_date: '2027-01-01T19:12:03Z'
field_updated_at:
  status: '2027-01-01T19:12:03.899Z'
  content: '2027-01-01T19:12:03.899Z'
labels: []
dependencies: []
ordinal: 37000
workflow_history:
  - at: '2027-01-01T19:07:59Z'
    status: In Progress
  - at: '2027-01-01T19:12:03Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Identify high-cost imports and verify candidate changes against idle and feature tests
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Lazy OpenCode v1 selection keeps 25 modules, 4235 objects and 15 SDK module files (included in 25) out of bootstrap. Three matched imports vs forced eager showed 102 vs 103-104 MiB and median 432 vs 469 ms CPU. Built idle after provider request 139.9 MiB before final shutdown ownership guard, 16081-byte snapshot. Runtime, recovery, full access and lazy boot tests 63 passed. Updated stale helper exit message assertions after reproducing on baseline. Diagnostic-only callers leave shared manager running. Server typecheck passed. Workspace typecheck has unrelated missing modules and type errors.
<!-- SECTION:FINAL_SUMMARY:END -->
