---
id: PORT-26
title: Measure the idle effect of Bun bundling before packaging changes
status: Done
assignee: []
created_date: '2027-01-01T18:48:15Z'
updated_date: '2027-01-01T18:49:35Z'
field_updated_at:
  status: '2027-01-01T18:49:35.001Z'
  content: '2027-01-01T18:49:35.001Z'
labels: []
dependencies: []
ordinal: 26000
workflow_history:
  - at: '2027-01-01T18:48:15Z'
    status: In Progress
  - at: '2027-01-01T18:49:35Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Compare source and bundled fixtures, verify runtime resource resolution and identify safe options for the daemon
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Bun source fixture was about 133 MiB after health. A minified server bundle with external packages reached 122 MiB and bundling most dependencies gave 121 MiB. Both required manual relocation of OpenCode bridge artifacts and the daemon has other paths relative to import.meta.url. Avoid shipping that bundle until all resources and dynamic provider imports are verified. A separate Bun.shrink trial is tracked next.
<!-- SECTION:FINAL_SUMMARY:END -->
