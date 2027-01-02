---
id: PORT-58
title: Compare platform performance regression coverage
status: Done
assignee: []
created_date: '2027-01-02T06:07:47Z'
updated_date: '2027-01-02T06:15:39Z'
field_updated_at:
  status: '2027-01-02T06:15:39.282Z'
  content: '2027-01-02T06:15:39.282Z'
labels: []
dependencies: []
ordinal: 58000
workflow_history:
  - at: '2027-01-02T06:07:47Z'
    status: To Do
  - at: '2027-01-02T06:15:39Z'
    from: To Do
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Bun 1.5 and Node 24.21 on macOS arm64 both delivered ordered benchmark bursts with matching byte counts. Native heap and JS heap counters are incomparable. OS coverage requires actual target devices. Avoid hard wall-clock assertions.
<!-- SECTION:FINAL_SUMMARY:END -->
