---
id: PORT-44
title: Compare original and optimized packaged daemon including terminal subprocesses
status: Done
assignee: []
created_date: '2027-01-01T19:32:54Z'
updated_date: '2027-01-01T19:37:00Z'
field_updated_at:
  status: '2027-01-01T19:37:00.093Z'
  content: '2027-01-01T19:37:00.093Z'
labels: []
dependencies: []
ordinal: 44000
workflow_history:
  - at: '2027-01-01T19:32:54Z'
    status: In Progress
  - at: '2027-01-01T19:37:00Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Verify matched native build inputs, health, provider lists, child memory and startup behavior
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Clean original 7a6d52e02 and local builds used identical native build metadata except dirty flag (Bun 1.5.0+9749a871a macOS arm64). Each used its own locked dependencies. Alternating original/current/current/original. Original daemon footprint 64.1/64.7 MiB plus idle terminal 19.3/19.3. Current 63.7/63.9 and zero terminal workers. Summed process footprint 83.7 to 63.8 MiB mean (-23.8%). Daemon-only ps RSS about 131 MiB for both. First terminal 70/69 vs 134/117 ms, workspace creation excluded. All four returned identical 11-provider inventories, created one active terminal worker, killed terminal and shut down gracefully. Rechecked 71 focused tests, 338 validators in regular and native generation, server types and both archive checksums. Use benchmark-daemon-worker.mjs --terminal with absolute binary and worker script paths. Results in dist/daemon-memory-darwin-arm64.json.
<!-- SECTION:FINAL_SUMMARY:END -->
