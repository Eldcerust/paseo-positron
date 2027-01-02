---
id: PORT-92
title: Research registry scans across project mutation subscribers
status: Done
assignee: []
created_date: '2027-01-02T08:23:50Z'
updated_date: '2027-01-02T08:25:23Z'
field_updated_at:
  status: '2027-01-02T08:25:23.214Z'
  content: '2027-01-02T08:25:23.214Z'
labels: []
dependencies: []
ordinal: 92000
workflow_history:
  - at: '2027-01-02T08:23:50Z'
    status: In Progress
  - at: '2027-01-02T08:25:23Z'
    from: In Progress
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Two live subscribers reproduced two listActive calls per project removal. Cold registry reads parse all records, warm reads allocate an array.
<!-- SECTION:FINAL_SUMMARY:END -->
