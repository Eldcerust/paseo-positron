---
id: PORT-21
title: Compare Express and Elysia idle memory on Bun
status: Done
assignee: []
created_date: '2027-01-01T18:41:24Z'
updated_date: '2027-01-01T18:46:00Z'
field_updated_at:
  status: '2027-01-01T18:46:00.864Z'
  content: '2027-01-01T18:46:00.864Z'
labels: []
dependencies: []
ordinal: 21000
workflow_history:
  - at: '2027-01-01T18:41:24Z'
    status: In Progress
  - at: '2027-01-01T18:46:00Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Measure paired runs with identical providers and report memory variation
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Fresh Bun 1.5.0 processes, temporary homes, fixed test providers and 15 one-second samples after disconnect. With the client in process, three runs gave median RSS 146.38 MiB Express vs 149.92 Elysia. With the client isolated, last-five-sample medians were 143.58 and 142.92 MiB Express vs 148.94 and 145.33 MiB Elysia. All snapshots were 3866 bytes. No demonstrated framework memory saving.
<!-- SECTION:FINAL_SUMMARY:END -->
