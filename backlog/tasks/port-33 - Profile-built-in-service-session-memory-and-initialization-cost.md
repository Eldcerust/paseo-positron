---
id: PORT-33
title: Profile built-in service session memory and initialization cost
status: Done
assignee: []
created_date: '2027-01-01T18:58:23Z'
updated_date: '2027-01-01T19:03:54Z'
field_updated_at:
  status: '2027-01-01T19:03:54.478Z'
  content: '2027-01-01T19:03:54.478Z'
labels: []
dependencies: []
ordinal: 33000
workflow_history:
  - at: '2027-01-01T18:58:23Z'
    status: In Progress
  - at: '2027-01-01T19:03:54Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Measure compiled daemon with built-in plugins enabled and disabled under identical conditions
- [x] #2 Trace significant retained allocations and test improvements without removing service functionality
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Built Bun 1.5.0 with services 152.3/151.5 MiB vs 128/127.4 without. Snapshots showed 6.4 MB more ModuleRecord and all generated batches. Bun now loads batches on demand with cached references. Prototype 143.2/143.5 MiB, compiled 141.8 MiB, same 16081 byte snapshot. 338 validator identities verified, 62 protocol tests passed. Same envelope, tags, defaults and pruning for old clients and daemons. With messages preloaded validation import ~44 to 4 ms, first incomplete clipboard update ~5 to 11 ms. Standalone cold client can pay ~97 ms on first session instead of import.
<!-- SECTION:FINAL_SUMMARY:END -->
