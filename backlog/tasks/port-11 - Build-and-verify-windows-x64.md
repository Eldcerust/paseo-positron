---
id: PORT-11
title: Build and verify windows-x64
status: Done
assignee: []
created_date: '2027-01-01T16:32:59Z'
updated_date: '2027-01-01T16:48:40Z'
field_updated_at:
  status: '2027-01-01T16:48:40.714Z'
  content: '2027-01-01T16:48:40.714Z'
labels:
  - targets
dependencies: []
references:
  - scripts/build-target.ts
ordinal: 11000
workflow_history:
  - at: '2027-01-01T16:32:59Z'
    status: In Progress
  - at: '2027-01-01T16:48:40Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Produce a distribution for windows-x64
- [x] #2 Verify packaged binary architecture and archive integrity
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Windows x64 PE32+ Tauri shell and standalone Bun runtime report 0.23.3 under Wine. Archive and checksum verified. Native Windows AOT and GUI testing remain unverified.
<!-- SECTION:FINAL_SUMMARY:END -->
