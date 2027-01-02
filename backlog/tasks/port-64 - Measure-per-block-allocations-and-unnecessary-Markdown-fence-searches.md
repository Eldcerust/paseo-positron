---
id: PORT-64
title: Measure per-block allocations and unnecessary Markdown fence searches
status: Done
assignee: []
created_date: '2027-01-02T07:41:21Z'
updated_date: '2027-01-02T07:42:17Z'
field_updated_at:
  status: '2027-01-02T07:42:17.804Z'
  content: '2027-01-02T07:42:17.805Z'
labels: []
dependencies: []
ordinal: 64000
workflow_history:
  - at: '2027-01-02T07:41:21Z'
    status: To Do
  - at: '2027-01-02T07:41:37Z'
    from: To Do
    status: In Progress
  - at: '2027-01-02T07:42:17Z'
    from: In Progress
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Each range copied an array and searched descendants even with zero registered languages. Chromium production parser tree with 1,000 top-level blocks, 200 splits per batch, three batches per variant. Median 20 to 13 ms empty and 20 to 16 ms registered. Excludes parsing and rendering.
<!-- SECTION:FINAL_SUMMARY:END -->
