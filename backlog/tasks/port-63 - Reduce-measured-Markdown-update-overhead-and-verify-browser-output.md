---
id: PORT-63
title: Reduce measured Markdown update overhead and verify browser output
status: Done
assignee: []
created_date: '2027-01-02T07:36:24Z'
updated_date: '2027-01-02T07:41:20Z'
field_updated_at:
  status: '2027-01-02T07:41:20.079Z'
  content: '2027-01-02T07:41:20.079Z'
labels: []
dependencies: []
ordinal: 63000
workflow_history:
  - at: '2027-01-02T07:36:24Z'
    status: To Do
  - at: '2027-01-02T07:39:57Z'
    from: To Do
    status: In Progress
  - at: '2027-01-02T07:41:20Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Visit sorted math spans once per parsed chunk and preserve split output across adjacent closed and unfinished equations
- [x] #2 Check streaming tests and rendered browser output
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
One forward cursor replaces repeated span scans. All 65 streaming tests passed with original timeouts on retry after an initial timeout. Eight temporary Chromium checks passed including multiple rendered equations. Targeted formatting and lint passed.
<!-- SECTION:FINAL_SUMMARY:END -->
