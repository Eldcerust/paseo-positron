---
id: PORT-61
title: Remove unnecessary live stream history scans with regression tests
status: Done
assignee: []
created_date: '2027-01-02T07:30:53Z'
updated_date: '2027-01-02T07:34:39Z'
field_updated_at:
  status: '2027-01-02T07:34:39.450Z'
  content: '2027-01-02T07:34:39.450Z'
labels: []
dependencies: []
ordinal: 61000
workflow_history:
  - at: '2027-01-02T07:30:53Z'
    status: To Do
  - at: '2027-01-02T07:33:57Z'
    from: To Do
    status: In Progress
  - at: '2027-01-02T07:34:39Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Preserve stream order, mounted anchor updates and absent row skips while reducing history scans.
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Search active rows first, avoid array spreads, memoize only the last tail lookup within a batch keyed by array identity, epoch and anchor. 10k rows and 100 deltas, final medians 0.078 ms visible head, 0.062 ms absent and 0.062 ms ordinary loaded. 449 focused tests in the full dependency snapshot, app typecheck, formatting and targeted lint passed.
<!-- SECTION:FINAL_SUMMARY:END -->
