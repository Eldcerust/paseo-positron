---
id: PORT-6
title: Validate Bun packaging and CLI paths
status: Done
assignee: []
created_date: '2027-01-01T16:16:38Z'
updated_date: '2027-01-01T16:24:27Z'
field_updated_at:
  content: '2027-01-01T16:24:27.351Z'
  status: '2027-01-01T16:24:27.351Z'
labels:
  - bun
dependencies: []
references:
  - scripts/trace-daemon.mjs
  - packages/cli/src/commands/daemon/local-daemon.ts
ordinal: 6000
workflow_history:
  - at: '2027-01-01T16:16:38Z'
    status: In Progress
  - at: '2027-01-01T16:17:56Z'
    checked: {ac: [1]}
  - at: '2027-01-01T16:24:27Z'
    from: In Progress
    status: Done
    checked: {ac: [2]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 CLI typecheck and path tests pass
- [x] #2 The Bun trace contains the host, supervisor, worker and compiled runtime dependencies
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
CLI build and typecheck passed. Vitest passed 8 local daemon tests and 3 terminal path tests. Runtime tracing passed 4 tests with TMPDIR=/private/tmp on macOS.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
CLI typecheck, build, 11 path tests and 4 trace tests passed. PASEO_TRACE_BUN=1 traced 4,168 paths including Elysia, UI host, supervisor, worker, and OpenCode state with no Tauri target files. Optional platform dependency warnings remain.
<!-- SECTION:FINAL_SUMMARY:END -->
