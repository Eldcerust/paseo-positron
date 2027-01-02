---
id: PORT-82
title: Avoid empty final layout groups after a trailing code newline
status: Done
assignee: []
created_date: '2027-01-02T08:04:36Z'
updated_date: '2027-01-02T08:05:40Z'
field_updated_at:
  status: '2027-01-02T08:05:40.595Z'
  content: '2027-01-02T08:05:40.595Z'
labels: []
dependencies: []
ordinal: 82000
workflow_history:
  - at: '2027-01-02T08:04:36Z'
    status: In Progress
  - at: '2027-01-02T08:05:40Z'
    from: In Progress
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Skip the empty final inline block when a trailing newline already ends the previous group. All 144 Chromium comparisons matched exact visible and selected text, width and height. Four targeted tests and app typecheck, format, lint passed.
<!-- SECTION:FINAL_SUMMARY:END -->
