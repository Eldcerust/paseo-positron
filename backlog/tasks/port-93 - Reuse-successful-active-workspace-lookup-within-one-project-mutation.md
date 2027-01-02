---
id: PORT-93
title: Reuse successful active workspace lookup within one project mutation
status: Done
assignee: []
created_date: '2027-01-02T08:24:18Z'
updated_date: '2027-01-02T08:25:23Z'
field_updated_at:
  status: '2027-01-02T08:25:23.990Z'
  content: '2027-01-02T08:25:23.990Z'
labels: []
dependencies: []
ordinal: 93000
workflow_history:
  - at: '2027-01-02T08:24:18Z'
    status: In Progress
  - at: '2027-01-02T08:25:23Z'
    from: In Progress
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Share project IDs for one mutation within a session. Verified two scans become one, zero without subscribers, retry on failure, fresh lookup per mutation and isolated removal history. Four tests, typecheck, lint and format passed.
<!-- SECTION:FINAL_SUMMARY:END -->
