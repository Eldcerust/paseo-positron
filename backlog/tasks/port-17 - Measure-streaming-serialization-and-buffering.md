---
id: PORT-17
title: Measure streaming serialization and buffering
status: Done
assignee: []
created_date: '2027-01-01T16:56:12Z'
updated_date: '2027-01-01T17:17:41Z'
field_updated_at:
  status: '2027-01-01T17:17:41.389Z'
  content: '2027-01-01T17:17:41.389Z'
labels: []
dependencies: []
ordinal: 17000
workflow_history:
  - at: '2027-01-01T16:56:12Z'
    status: To Do
  - at: '2027-01-01T17:15:10Z'
    from: To Do
    status: In Progress
  - at: '2027-01-01T17:17:41Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Profile allocations and queue sizes during the same agent and terminal replay on each runtime
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Run packages/server/scripts/benchmark-daemon-ws.mjs --profile via Bun or node --import tsx. Each runtime validated ordered delivery of 4096 agent messages (9087914 bytes) and 512 terminal frames (8389632 bytes). Median peak queues after warmup were 8.16 MiB on both for agent traffic, 5.93 MiB Bun and 7.53 MiB Node for terminal. Node sampled heap growth was 25.18 MiB agent and 1.17 MiB terminal with 8 MiB external growth for terminal. Bun mimalloc gross allocations during send were 53.87 and 23.76 MiB respectively. Gross allocator totals and sampled live heap changes are different metrics. This burst holds the event loop until enqueue completes. It measures pressure and does not reproduce human typing.
<!-- SECTION:FINAL_SUMMARY:END -->
