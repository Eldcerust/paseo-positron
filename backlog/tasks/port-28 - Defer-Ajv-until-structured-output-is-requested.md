---
id: PORT-28
title: Defer Ajv until structured output is requested
status: Done
assignee: []
created_date: '2027-01-01T18:52:40Z'
updated_date: '2027-01-01T18:53:24Z'
field_updated_at:
  status: '2027-01-01T18:53:24.011Z'
  content: '2027-01-01T18:53:24.011Z'
labels: []
dependencies: []
ordinal: 28000
workflow_history:
  - at: '2027-01-01T18:52:40Z'
    status: In Progress
  - at: '2027-01-01T18:53:24Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Pass cold-boot dependency and schema validation tests without changing validation semantics
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Shared the existing compiler between OpenCode validation paths, resolving Ajv on first synchronous compilation. The process-level cold boot probe now guards against loading client outbound validators too. Node passed 11 lazy dependency tests. Node and Bun each passed 64 schema and 19 OpenCode tests. Server typecheck passed.
<!-- SECTION:FINAL_SUMMARY:END -->
