---
id: PORT-36
title: Measure retained memory of protocol schemas on Bun
status: Done
assignee: []
created_date: '2027-01-01T19:07:12Z'
updated_date: '2027-01-01T19:07:59Z'
field_updated_at:
  status: '2027-01-01T19:07:59.061Z'
  content: '2027-01-01T19:07:59.061Z'
labels: []
dependencies: []
ordinal: 36000
workflow_history:
  - at: '2027-01-01T19:07:12Z'
    status: In Progress
  - at: '2027-01-01T19:07:59Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Quantify retained module cost and evaluate reductions without altering validation
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Fresh Bun after shrink: Zod 21 MiB, protocol messages 42 MiB, server messages reexports same schemas. Shared primitive prototype 39 MiB with 12 vs 16 MiB heap. Avoid thousands of changes and schema identity risks for 3 MiB. Session dependency graph is larger.
<!-- SECTION:FINAL_SUMMARY:END -->
