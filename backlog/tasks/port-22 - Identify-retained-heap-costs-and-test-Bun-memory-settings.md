---
id: PORT-22
title: Identify retained heap costs and test Bun memory settings
status: Done
assignee: []
created_date: '2027-01-01T18:41:46Z'
updated_date: '2027-01-01T18:46:00Z'
field_updated_at:
  status: '2027-01-01T18:46:00.936Z'
  content: '2027-01-01T18:46:00.936Z'
labels: []
dependencies: []
ordinal: 22000
workflow_history:
  - at: '2027-01-01T18:41:46Z'
    status: In Progress
  - at: '2027-01-01T18:46:00Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Compare heap snapshots and startup with controlled runtime settings
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Bun heap snapshot after health and forced collection found 1479 module records (20.08 MB), 9.40 MB backing stores and 5.82 MB function code blocks. Forced GC changed RSS by around 1 MiB. A single --smol trial saved around 4 MiB before collection. Leave runtime flags unchanged. Loaded module inspection found 16 outbound validator modules even without a client session, traced to the error import in remote-observation.
<!-- SECTION:FINAL_SUMMARY:END -->
