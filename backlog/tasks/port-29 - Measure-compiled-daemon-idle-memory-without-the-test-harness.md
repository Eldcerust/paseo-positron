---
id: PORT-29
title: Measure compiled daemon idle memory without the test harness
status: Done
assignee: []
created_date: '2027-01-01T18:53:24Z'
updated_date: '2027-01-01T18:57:45Z'
field_updated_at:
  status: '2027-01-01T18:57:45.189Z'
  content: '2027-01-01T18:57:45.189Z'
labels: []
dependencies: []
ordinal: 29000
workflow_history:
  - at: '2027-01-01T18:53:24Z'
    status: In Progress
  - at: '2027-01-01T18:57:45Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Use a disposable home and ephemeral port with built server code and separate client
- [x] #2 Measure settled RSS, CPU and first response after idle, comparing Bun memory settings
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Ran the compiled server with real registry, separate client, disposable home and work directory, relay and model downloads disabled for 60 seconds each. Default vs --smol median last-five RSS was 170.1 vs 169.6 MiB. Health after idle took 1.58 vs 3.74 ms in these individual runs. CPU settled near 0.2% of one core. The difference is insufficient to adopt --smol. Found that built-in service sockets prevent the one-shot trim, tracked in PORT-32.
<!-- SECTION:FINAL_SUMMARY:END -->
