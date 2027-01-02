---
id: PORT-85
title: >-
  Compare quoted and listed fence indentation with renderer and plugin parsing
  semantics
status: Done
assignee: []
created_date: '2027-01-02T08:10:56Z'
updated_date: '2027-01-02T08:13:00Z'
field_updated_at:
  status: '2027-01-02T08:13:00.742Z'
  content: '2027-01-02T08:13:00.742Z'
labels: []
dependencies: []
ordinal: 85000
workflow_history:
  - at: '2027-01-02T08:10:56Z'
    status: To Do
  - at: '2027-01-02T08:11:12Z'
    from: To Do
    status: In Progress
  - at: '2027-01-02T08:13:00Z'
    from: In Progress
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
126 of 560 nested fence cases differed from plugin parser. A newly opened quote consumed the full indent after the marker. Existing quotes and ordinary lists matched.
<!-- SECTION:FINAL_SUMMARY:END -->
