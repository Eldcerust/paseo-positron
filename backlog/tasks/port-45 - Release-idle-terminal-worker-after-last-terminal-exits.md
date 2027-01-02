---
id: PORT-45
title: Release idle terminal worker after last terminal exits
status: Done
assignee: []
created_date: '2027-01-01T19:37:13Z'
updated_date: '2027-01-01T19:46:09Z'
field_updated_at:
  status: '2027-01-01T19:46:09.890Z'
  content: '2027-01-01T19:46:09.890Z'
labels: []
dependencies: []
ordinal: 45000
workflow_history:
  - at: '2027-01-01T19:37:13Z'
    status: In Progress
  - at: '2027-01-01T19:46:09Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Measure post-close memory, preserve live terminals and avoid races during retirement and reopen
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Lazy terminal workers retire after 30 seconds empty. Recovery, pending creates, requests, live terminals and draining workers defer retirement. Real native PTY after 35 seconds closed went from daemon 64.5 plus worker 23.1 MiB to daemon 64.6 alone. Reopen 59 ms warm vs 136 ms cold. Final desktop archive daemon 63.9 MiB idle, first terminal 125 ms, still listed after 35 seconds, 65.0 MiB alone 35 seconds after close, reopened in 114 ms. Same provider inventory. Worker manager 73 passed 1 skipped, pool 8 passed, bootstrap 6 passed. Shortened test socket paths for Darwin. Server types, targeted lint, formatting, relocated CLI and restart smoke, desktop signature and both checksums passed. See dist/daemon-memory-darwin-arm64.json.
<!-- SECTION:FINAL_SUMMARY:END -->
