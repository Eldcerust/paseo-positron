---
id: PORT-51
title: Adjust conversation rendering based on profile
status: Done
assignee: []
created_date: '2027-01-02T06:07:34Z'
updated_date: '2027-01-02T06:12:47Z'
field_updated_at:
  status: '2027-01-02T06:12:47.962Z'
  content: '2027-01-02T06:12:47.962Z'
labels: []
dependencies: []
ordinal: 51000
workflow_history:
  - at: '2027-01-02T06:07:34Z'
    status: To Do
  - at: '2027-01-02T06:12:47Z'
    from: To Do
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Bypass row projection only on discard with no outstanding sends. Same 40-sample scenario 0.013/0.002/0.002 ms. Keep cursor, metrics, retirement and acknowledgment processing intact. All 230 reducer tests passed in full dependency snapshot. Main partial install lacks diff.
<!-- SECTION:FINAL_SUMMARY:END -->
