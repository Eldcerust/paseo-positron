---
id: PORT-50
title: Measure long conversation rendering costs
status: Done
assignee: []
created_date: '2027-01-02T06:07:33Z'
updated_date: '2027-01-02T06:12:46Z'
field_updated_at:
  status: '2027-01-02T06:12:46.905Z'
  content: '2027-01-02T06:12:46.905Z'
labels: []
dependencies: []
ordinal: 50000
workflow_history:
  - at: '2027-01-02T06:07:33Z'
    status: To Do
  - at: '2027-01-02T06:12:46Z'
    from: To Do
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Isolated full dependency checkout, Vitest, median of 40 discard responses with 100, 1000 and 10000 positioned assistant rows and zero outstanding requests. Reducer cost 0.053/0.207/2.116 ms. Mounted indexing was discarded. This isolates CPU before rendering, no device FPS claim.
<!-- SECTION:FINAL_SUMMARY:END -->
