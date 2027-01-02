---
id: PORT-106
title: >-
  Measure and reduce repeated timestamp parsing in cold workspace refresh
  sorting
status: Done
assignee: []
created_date: '2027-01-02T08:33:53Z'
updated_date: '2027-01-02T08:35:06Z'
field_updated_at:
  status: '2027-01-02T08:35:06.683Z'
  content: '2027-01-02T08:35:06.683Z'
labels: []
dependencies: []
ordinal: 106000
workflow_history:
  - at: '2027-01-02T08:33:53Z'
    status: In Progress
  - at: '2027-01-02T08:35:06Z'
    from: In Progress
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Compute activity once per row for queues of 64 or more. Combined 500-row cold planner dropped from 926–958 to 191–258 us. All 1000 generated plans matched. 32 tests, types, lint, diff and format checks passed.
<!-- SECTION:FINAL_SUMMARY:END -->
