---
id: PORT-97
title: Bypass removal lookup for idle live subscriptions with no relevant state
status: Done
assignee: []
created_date: '2027-01-02T08:27:23Z'
updated_date: '2027-01-02T08:28:22Z'
field_updated_at:
  status: '2027-01-02T08:28:22.577Z'
  content: '2027-01-02T08:28:22.577Z'
labels: []
dependencies: []
ordinal: 97000
workflow_history:
  - at: '2027-01-02T08:27:23Z'
    status: In Progress
  - at: '2027-01-02T08:28:22Z'
    from: In Progress
    status: Done
---

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Skip idle live subscriptions with no history or matching empty project. One scan to zero with fresh empty live subscriptions. Verified bootstrap race, empty projects, retry, eight tests, server types, scoped format and lint.
<!-- SECTION:FINAL_SUMMARY:END -->
