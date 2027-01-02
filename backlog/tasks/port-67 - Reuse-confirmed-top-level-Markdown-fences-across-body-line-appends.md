---
id: PORT-67
title: Reuse confirmed top-level Markdown fences across body line appends
status: Done
assignee: []
created_date: '2027-01-02T07:43:22Z'
updated_date: '2027-01-02T07:45:05Z'
field_updated_at:
  status: '2027-01-02T07:45:05.208Z'
  content: '2027-01-02T07:45:05.208Z'
labels: []
dependencies: []
ordinal: 67000
workflow_history:
  - at: '2027-01-02T07:43:22Z'
    status: In Progress
  - at: '2027-01-02T07:45:05Z'
    from: In Progress
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Confirmed top-level fences reuse their split until a possible closer or reset. Median 2 ms for 250 lines. 11880 differential comparisons matched. Passed 67 streaming tests, 45 browser renderer tests, 12 replay cases, formatting and lint.
<!-- SECTION:FINAL_SUMMARY:END -->
