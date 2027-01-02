---
id: PORT-123
title: Bound memory during skill sync and rollback
status: Done
assignee: []
created_date: '2027-01-02T13:09:18Z'
updated_date: '2027-01-02T13:19:28Z'
field_updated_at:
  status: '2027-01-02T13:19:28.307Z'
  content: '2027-01-02T13:19:28.307Z'
labels:
  - memory
  - server
dependencies: []
priority: medium
ordinal: 123000
workflow_history:
  - at: '2027-01-02T13:09:18Z'
    status: To Do
  - at: '2027-01-02T13:15:18Z'
    from: To Do
    status: In Progress
  - at: '2027-01-02T13:19:28Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Sync reads entire files for hashing and then holds both copies for comparison. Rollback caches full skill trees in expectedByName. Stream hashes and comparisons with bounded buffers, retain compact metadata and preserve the expected manifest bytes. Use temporary files and atomic replacement for changed content.

Code locations from static review

- `packages/server/src/server/orchestration-skills/internal/sync.ts:27-34 writeFileIfChanged, 77-80 hashFile and 138-164 syncDirectoryFiles`
- `packages/server/src/server/orchestration-skills/internal/transaction.ts:222-236 expectedSyncedFiles, 275-287 mergeMissing, 383-396 undoSyncedDirectory and 416-473 restore`
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Compare peak RSS and external memory for sync and interrupted recovery with many large files across multiple skills. Show retained payload memory stays bounded as skill count rises.
- [x] #2 Test unchanged files, concurrent local edits, missing files, mode conflicts, symlinks and interrupted writes. Preserve rollback safeguards and manifest compatibility.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
64 KiB streaming hashes and atomic copies, shared v1 manifest serialization, digest-only rollback metadata. 24-skill recovery sampled external memory 126.7 to 8.3 MiB. See docs/performance/memory. 138 focused tests passed, one skipped. Server typecheck passed.
<!-- SECTION:NOTES:END -->
