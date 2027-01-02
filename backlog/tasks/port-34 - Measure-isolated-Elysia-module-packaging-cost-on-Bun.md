---
id: PORT-34
title: Measure isolated Elysia module packaging cost on Bun
status: Done
assignee: []
created_date: '2027-01-01T19:03:54Z'
updated_date: '2027-01-01T19:05:45Z'
field_updated_at:
  status: '2027-01-01T19:05:45.102Z'
  content: '2027-01-01T19:05:45.103Z'
labels: []
dependencies: []
ordinal: 34000
workflow_history:
  - at: '2027-01-01T19:03:54Z'
    status: In Progress
  - at: '2027-01-01T19:05:45Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Compare loading Elysia directly with a Bun bundle including TypeBox using identical routes
- [x] #2 Record CPU and memory tradeoffs and adoption decision
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Bun 1.5.0, 327 modules bundled, same health route, four pairs. Isolated RSS 24.1 vs 17.7 MiB, median import + health CPU 68 vs 24 ms. Five alternating built daemon pairs confirmed TypeBox files 249 vs zero, median startup CPU through health 702 vs 668 ms and wall 420 vs 403 ms. Full idle 141.8 vs 142.5 MiB, no measured savings. Keep Elysia and track startup CPU in benchmark. Skip extra packaging step given small startup difference and no packaged native AOT comparison. Standalone Bun trace includes all 15 validator batches with createRequire. Full packaging trace lacks @getpaseo/cli workspace install.
<!-- SECTION:FINAL_SUMMARY:END -->
