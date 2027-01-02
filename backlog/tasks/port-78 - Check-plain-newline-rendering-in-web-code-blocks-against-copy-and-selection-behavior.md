---
id: PORT-78
title: >-
  Check plain newline rendering in web code blocks against copy and selection
  behavior
status: Done
assignee: []
created_date: '2027-01-02T07:59:09Z'
updated_date: '2027-01-02T08:00:44Z'
field_updated_at:
  status: '2027-01-02T08:00:44.915Z'
  content: '2027-01-02T08:00:44.915Z'
labels: []
dependencies: []
ordinal: 78000
workflow_history:
  - at: '2027-01-02T07:59:09Z'
    status: In Progress
  - at: '2027-01-02T08:00:44Z'
    from: In Progress
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Use raw newline text on web. 500-line replay fell from 876 to 519 ms, 5011 to 4512 elements. Three highlight and 90 selection browser checks passed including partial copy across actual token nodes. Isolated typecheck, lint and formatting passed.
<!-- SECTION:FINAL_SUMMARY:END -->
