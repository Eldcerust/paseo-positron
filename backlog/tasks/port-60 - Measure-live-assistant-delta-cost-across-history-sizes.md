---
id: PORT-60
title: Measure live assistant delta cost across history sizes
status: Done
assignee: []
created_date: '2027-01-02T07:30:52Z'
updated_date: '2027-01-02T07:33:56Z'
field_updated_at:
  status: '2027-01-02T07:33:54.492Z'
  content: '2027-01-02T07:33:56.523Z'
labels: []
dependencies: []
ordinal: 60000
workflow_history:
  - at: '2027-01-02T07:30:52Z'
    status: In Progress
  - at: '2027-01-02T07:33:54Z'
    from: In Progress
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Vitest reducer microbenchmark, medians of 21 batches of 100 assistant deltas. At 10k loaded rows, ordinary loaded anchors took 0.065 ms. References to older history took 13.17 ms with a visible head row or 4.55 ms when absent. Full head and tail spread on every unresolved anchor was the avoidable cost. No frame-rate claim.
<!-- SECTION:FINAL_SUMMARY:END -->
