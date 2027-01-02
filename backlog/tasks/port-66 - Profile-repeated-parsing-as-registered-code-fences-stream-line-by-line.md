---
id: PORT-66
title: Profile repeated parsing as registered code fences stream line by line
status: Done
assignee: []
created_date: '2027-01-02T07:42:51Z'
updated_date: '2027-01-02T07:45:04Z'
field_updated_at:
  status: '2027-01-02T07:45:04.317Z'
  content: '2027-01-02T07:45:04.317Z'
labels: []
dependencies: []
ordinal: 66000
workflow_history:
  - at: '2027-01-02T07:42:51Z'
    status: To Do
  - at: '2027-01-02T07:43:04Z'
    from: To Do
    status: In Progress
  - at: '2027-01-02T07:45:04Z'
    from: In Progress
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Chromium line-by-line replay with a nonempty registry repeatedly parsed the entire growing open block. 250 lines took about 155 ms before reuse.
<!-- SECTION:FINAL_SUMMARY:END -->
