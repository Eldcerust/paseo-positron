---
id: PORT-9
title: Check ACP event conversion against upstream provider tests
status: Done
assignee: []
created_date: '2027-01-01T16:18:57Z'
updated_date: '2027-01-01T16:23:24Z'
field_updated_at:
  status: '2027-01-01T16:23:24.251Z'
  content: '2027-01-01T16:23:24.251Z'
labels:
  - plugin
dependencies: []
references:
  - packages/plugin/src/server/acp-internal/connection.ts
  - packages/plugin/src/server/acp.test.ts
ordinal: 9000
workflow_history:
  - at: '2027-01-01T16:18:58Z'
    status: In Progress
  - at: '2027-01-01T16:23:24Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Invalid costs never reach the usage event
- [x] #2 Run the ACP and Grok provider test files
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Kept nonnegative finite USD costs and delivered observers after preceding tool calls. Vitest passed all 349 ACP plugin tests, 230 server ACP agent tests and 106 Grok provider tests.
<!-- SECTION:FINAL_SUMMARY:END -->
