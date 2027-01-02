---
id: PORT-41
title: Compare native AOT Express and Elysia under matched daemon workloads
status: Done
assignee: []
created_date: '2027-01-01T19:23:39Z'
updated_date: '2027-01-01T19:26:07Z'
field_updated_at:
  status: '2027-01-01T19:26:07.870Z'
  content: '2027-01-01T19:26:07.870Z'
labels: []
dependencies: []
ordinal: 41000
workflow_history:
  - at: '2027-01-01T19:23:39Z'
    status: In Progress
  - at: '2027-01-01T19:26:07Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Isolate the router, verify route responses and measure startup, CPU, latency and physical footprint
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Matched native 1.5.0 arm64 builds with same terminal, provider and memory improvements, original Express 4.22.1 handlers vs current Elysia. X/E/E/X order, 15s idle and 100k checked requests per worker via benchmark-daemon-worker.mjs --http. Footprint X 63.6/63.8 vs E 63.8/63.9 MiB. Warm ready 136 ms both. Mixed CPU X 33.44/33.44 vs E 35.62/33.44 us, mixed p95 X .466/.462 vs E .500/.463 ms. Status CPU X 46.25/47.19 vs E 45.94/46.25 us. Health X 16.88/16.88 vs E 18.75/20.94. All 11 providers returned. No demonstrated overall win. Investigate middleware allocations.
<!-- SECTION:FINAL_SUMMARY:END -->
