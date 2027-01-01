---
id: PORT-3
title: Port cross-runtime terminal frames and palette changes
status: Done
assignee: []
created_date: '2027-01-01T16:16:35Z'
labels:
  - terminal
dependencies: []
references:
  - packages/server/src/terminal/terminal-worker-client.test.ts
modified_files:
  - packages/server/src/terminal/terminal-worker-frames.ts
ordinal: 3000
workflow_history:
  - at: '2027-01-01T16:16:35Z'
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Support neutral Node and Bun frames and legacy V8 decoding. Remove obsolete terminal hooks.
<!-- SECTION:DESCRIPTION:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Vitest passed 44 tests across terminal-worker-frames, terminal-palette, terminal-worker-client, terminal-worker-runtime and terminal-worker-pool.
<!-- SECTION:FINAL_SUMMARY:END -->
