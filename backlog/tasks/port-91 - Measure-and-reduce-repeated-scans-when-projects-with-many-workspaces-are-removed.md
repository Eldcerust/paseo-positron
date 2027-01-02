---
id: PORT-91
title: >-
  Measure and reduce repeated scans when projects with many workspaces are
  removed
status: Done
assignee: []
created_date: '2027-01-02T08:19:25Z'
updated_date: '2027-01-02T08:21:18Z'
field_updated_at:
  status: '2027-01-02T08:21:18.714Z'
  content: '2027-01-02T08:21:18.714Z'
labels: []
dependencies: []
ordinal: 91000
workflow_history:
  - at: '2027-01-02T08:19:25Z'
    status: In Progress
  - at: '2027-01-02T08:21:18Z'
    from: In Progress
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Used Set membership during workspace removal. Median over 11 in-memory service runs at 2500 workspaces fell from about 20.5 to 1.33 ms. At 50 stayed around 0.07 ms. Server typecheck and targeted lint and format passed.
<!-- SECTION:FINAL_SUMMARY:END -->
