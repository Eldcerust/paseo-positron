---
id: PORT-40
title: Verify multi-role Positron AOT daemon memory in packaged build
status: Done
assignee: []
created_date: '2027-01-01T19:17:42Z'
updated_date: '2027-01-01T19:23:23Z'
field_updated_at:
  status: '2027-01-01T19:23:23.330Z'
  content: '2027-01-01T19:23:23.330Z'
labels: []
dependencies: []
ordinal: 40000
workflow_history:
  - at: '2027-01-01T19:17:42Z'
    status: In Progress
  - at: '2027-01-01T19:23:23Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Build standalone distribution and validate packaged worker footprint with real CLI dispatch
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Isolated current workspace snapshot with locked npm ci and Bun 1.5.0 arm64. Full scripts/build-bun.ts build and scripts/test-bun.ts passed, including all built-ins, directory plugin, UI host and compressed assets, relocation, native terminal retained across daemon restart and shutdown. Packaged dispatcher worker 60s 63.9 MiB footprint, 131.1 MiB ps RSS, 1876 ms ready. Tauri shell built locked release. Reused already built runtime in desktop packaging step. Verified both archive SHA-256 files and extracted local ad hoc signature. Desktop 0.23.3 --version passed. Extracted desktop worker 15s 63.7 MiB footprint, 130.8 MiB RSS, 183 ms ready. Both had 11 providers and passed HTTP and graceful IPC shutdown. No GUI memory measurement. Generated archives in dist. OS resident pages still exceed 100 MiB.
<!-- SECTION:FINAL_SUMMARY:END -->
