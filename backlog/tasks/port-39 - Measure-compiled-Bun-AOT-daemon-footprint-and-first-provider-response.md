---
id: PORT-39
title: Measure compiled Bun AOT daemon footprint and first provider response
status: Done
assignee: []
created_date: '2027-01-01T19:14:20Z'
updated_date: '2027-01-01T19:17:25Z'
field_updated_at:
  status: '2027-01-01T19:17:25.155Z'
  content: '2027-01-01T19:17:25.155Z'
labels: []
dependencies: []
ordinal: 39000
workflow_history:
  - at: '2027-01-01T19:14:20Z'
    status: In Progress
  - at: '2027-01-01T19:17:25Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Run compiled bootstrap and compare CPU, resident pages and physical footprint with an identical JavaScript fixture
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Bun 1.5 macOS arm64 isolated temporary dist stage, PASEO_AOT_BUILD=1 validators, rebaseModuleUrl, bun compile --production --trim --aot-allow-code-from-disk. Direct bootstrap pair twice JS 148.5/149.4 vs AOT 63.3/63.1 MiB physical footprint. Same 16081-byte provider response length. AOT CPU to first health 186/263 ms. New benchmark-daemon-worker.mjs separately ran daemon-worker.js via Bun and via dedicated AOT wrapper. Supervisor IPC ready 948 vs 158 ms, same 11 provider IDs, pre/post idle HTTP health and graceful shutdown passed. 15s JS worker 210.9 MiB footprint and 333.7 MiB ps RSS, AOT worker 63.8 MiB footprint twice and 128.4/128.6 MiB ps RSS. No complete desktop or multi-role distribution built. Native AOT already used by build-bun.ts. Not attributable to HTTP migration.
<!-- SECTION:FINAL_SUMMARY:END -->
