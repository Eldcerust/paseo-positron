---
id: PORT-20
title: Run daemon handlers inside the Elysia route lifecycle
status: Done
assignee: []
created_date: '2027-01-01T17:17:41Z'
updated_date: '2027-01-01T17:19:59Z'
field_updated_at:
  status: '2027-01-01T17:19:59.001Z'
  content: '2027-01-01T17:19:59.001Z'
labels: []
dependencies: []
ordinal: 20000
workflow_history:
  - at: '2027-01-01T17:17:41Z'
    status: In Progress
  - at: '2027-01-01T17:19:59Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Remove route selection side table and preserve raw streams, middleware order and unmatched path handling
- [x] #2 Verify nested tunnel, health, auth, streaming and secondary listeners
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Elysia now executes the registered handler chain directly. The Fetch request carries references to the original socket streams, with a wildcard route for middleware fallthrough. Verified 143 tests on each of Bun and Node across nine files and all 37 Linux bootstrap smoke checks. The compiled router returned HTTP 200 on both runtimes. Server build, typecheck and changed source formatting passed. Two pre-existing complexity findings remain in bootstrap.ts.
<!-- SECTION:FINAL_SUMMARY:END -->
