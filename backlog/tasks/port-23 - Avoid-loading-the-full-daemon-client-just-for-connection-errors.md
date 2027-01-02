---
id: PORT-23
title: Avoid loading the full daemon client just for connection errors
status: Done
assignee: []
created_date: '2027-01-01T18:43:13Z'
updated_date: '2027-01-01T18:46:01Z'
field_updated_at:
  status: '2027-01-01T18:46:01.006Z'
  content: '2027-01-01T18:46:01.006Z'
labels: []
dependencies: []
ordinal: 23000
workflow_history:
  - at: '2027-01-01T18:43:13Z'
    status: In Progress
  - at: '2027-01-01T18:46:01Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Keep the error class identity and remote connection behavior intact
- [x] #2 Verify the idle daemon no longer loads client validators
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Exposed the original DaemonConnectionError module under the internal client exports. Comparing the same Elysia fixture before and after, validator module count went from 16 to zero on idle startup. The external-client benchmark retained 137.92 and 135.70 MiB vs 148.94 and 145.33 MiB previously. All 33 host operation tests passed on each runtime.
<!-- SECTION:FINAL_SUMMARY:END -->
