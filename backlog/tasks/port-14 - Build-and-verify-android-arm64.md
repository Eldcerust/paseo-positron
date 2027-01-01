---
id: PORT-14
title: Build and verify android-arm64
status: Done
assignee: []
created_date: '2027-01-01T16:33:39Z'
updated_date: '2027-01-01T16:50:22Z'
field_updated_at:
  status: '2027-01-01T16:50:22.144Z'
  content: '2027-01-01T16:50:22.144Z'
labels:
  - targets
dependencies: []
references:
  - scripts/build-target.ts
ordinal: 14000
workflow_history:
  - at: '2027-01-01T16:33:39Z'
    status: In Progress
  - at: '2027-01-01T16:50:22Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Produce a distribution for android-arm64
- [x] #2 Verify packaged binary architecture and archive integrity
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Gradle release APK verified with apksigner v2 and v3, arm64-v8a only. ZIP and SHA-256 passed. No physical device test.
<!-- SECTION:FINAL_SUMMARY:END -->
