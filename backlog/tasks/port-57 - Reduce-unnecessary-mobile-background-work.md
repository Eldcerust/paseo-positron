---
id: PORT-57
title: Reduce unnecessary mobile background work
status: Done
assignee: []
created_date: '2027-01-02T06:07:45Z'
updated_date: '2027-01-02T06:15:38Z'
field_updated_at:
  status: '2027-01-02T06:15:38.337Z'
  content: '2027-01-02T06:15:38.337Z'
labels: []
dependencies: []
ordinal: 57000
workflow_history:
  - at: '2027-01-02T06:07:45Z'
    status: To Do
  - at: '2027-01-02T06:15:38Z'
    from: To Do
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Skip hidden iOS viewport work, resync on visibilitychange and toggle keyboard marker idempotently. Chromium interaction-test.mjs passed hidden and restored layout, zero redundant mutations for 100 identical resize events, tap, long press and scroll. Android insets remain native.
<!-- SECTION:FINAL_SUMMARY:END -->
