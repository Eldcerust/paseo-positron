---
id: PORT-68
title: >-
  Measure rendered code block updates and locate remaining repeated work after
  splitting
status: Done
assignee: []
created_date: '2027-01-02T07:45:06Z'
updated_date: '2027-01-02T07:47:14Z'
field_updated_at:
  status: '2027-01-02T07:47:14.816Z'
  content: '2027-01-02T07:47:14.816Z'
labels: []
dependencies: []
ordinal: 68000
workflow_history:
  - at: '2027-01-02T07:45:06Z'
    status: To Do
  - at: '2027-01-02T07:45:27Z'
    from: To Do
    status: In Progress
  - at: '2027-01-02T07:47:14Z'
    from: In Progress
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Rendered 150 line appends after 1000 lines in Chromium. Median 266.5 ms across six JS and text cases. Isolated source preparation took 23 ms, stabilization 2 ms. Found repeated table regex on pipe-free text.
<!-- SECTION:FINAL_SUMMARY:END -->
