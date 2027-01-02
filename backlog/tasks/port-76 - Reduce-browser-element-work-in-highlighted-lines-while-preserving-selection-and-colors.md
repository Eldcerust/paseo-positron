---
id: PORT-76
title: >-
  Reduce browser element work in highlighted lines while preserving selection
  and colors
status: Done
assignee: []
created_date: '2027-01-02T07:55:28Z'
updated_date: '2027-01-02T07:58:03Z'
field_updated_at:
  status: '2027-01-02T07:58:03.858Z'
  content: '2027-01-02T07:58:03.858Z'
labels: []
dependencies: []
ordinal: 76000
workflow_history:
  - at: '2027-01-02T07:55:28Z'
    status: In Progress
  - at: '2027-01-02T07:58:03Z'
    from: In Progress
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Web uses styled spans and raw text inside the selectable code surface. Native path unchanged. Paired development Chromium replay averaged 467.1 to 216 ms and 971 to 611 DOM elements. 139 browser tests, isolated typecheck and targeted lint and format passed.
<!-- SECTION:FINAL_SUMMARY:END -->
