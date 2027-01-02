---
id: PORT-74
title: Memoize syntax lines by rendered token text and style while preserving edits
status: Done
assignee: []
created_date: '2027-01-02T07:52:24Z'
updated_date: '2027-01-02T07:53:51Z'
field_updated_at:
  status: '2027-01-02T07:53:51.662Z'
  content: '2027-01-02T07:53:51.662Z'
labels: []
dependencies: []
ordinal: 74000
workflow_history:
  - at: '2027-01-02T07:52:24Z'
    status: In Progress
  - at: '2027-01-02T07:53:51Z'
    from: In Progress
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Compare token text and style per line. 60 appends rendered 900 tokens, down from 27450. Median synchronous Chromium time 589 to 474.6 ms over three instrumented runs each. 48 browser tests passed including multiline recoloring, plus app typecheck and targeted format and lint.
<!-- SECTION:FINAL_SUMMARY:END -->
