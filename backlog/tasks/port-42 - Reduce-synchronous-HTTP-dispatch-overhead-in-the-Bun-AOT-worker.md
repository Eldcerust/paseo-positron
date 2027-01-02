---
id: PORT-42
title: Reduce synchronous HTTP dispatch overhead in the Bun AOT worker
status: Done
assignee: []
created_date: '2027-01-01T19:26:07Z'
updated_date: '2027-01-01T19:28:24Z'
field_updated_at:
  status: '2027-01-01T19:28:24.392Z'
  content: '2027-01-01T19:28:24.392Z'
labels: []
dependencies: []
ordinal: 42000
workflow_history:
  - at: '2027-01-01T19:26:08Z'
    status: In Progress
  - at: '2027-01-01T19:28:24Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Compare CPU and latency while retaining streams, middleware ordering and asynchronous error handling
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Tried a bodyless shared response and synchronous middleware fast path in an isolated native build. Raw-stream, order, proxy, concurrent body and error tests passed Node and Bun. Six 32k-request batches per route per build showed health CPU 18.75 to 18.125 us and p95 .247 to .240 ms but mixed CPU 33.594 to 34.062 us and p95 .465 to .480 ms. Footprint unchanged. No consistent mixed workload gain so retained current dispatch. Benchmark --http remains available for packaged workers.
<!-- SECTION:FINAL_SUMMARY:END -->
