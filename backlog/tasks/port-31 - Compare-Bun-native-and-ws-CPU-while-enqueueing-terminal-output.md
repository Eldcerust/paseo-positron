---
id: PORT-31
title: Compare Bun native and ws CPU while enqueueing terminal output
status: Done
assignee: []
created_date: '2027-01-01T18:56:24Z'
updated_date: '2027-01-01T18:56:42Z'
field_updated_at:
  status: '2027-01-01T18:56:42.520Z'
  content: '2027-01-01T18:56:42.520Z'
labels: []
dependencies: []
ordinal: 31000
workflow_history:
  - at: '2027-01-01T18:56:24Z'
    status: In Progress
  - at: '2027-01-01T18:56:42Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Measure CPU for ordered frame bursts separately from the receive and parse phase
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Across four fresh Bun processes with 10 measured samples each, median CPU for synchronously queueing 512 ordered 16 KiB terminal frames was 2.882 ms ws and 2.917 ms direct Bun. Individual run medians overlapped. Median end-to-end throughput was 1172 vs 1226 MiB/s. This excludes receive callbacks and later drain work from CPU timing. Retain the existing transport as no reliable producer CPU benefit emerged.
<!-- SECTION:FINAL_SUMMARY:END -->
