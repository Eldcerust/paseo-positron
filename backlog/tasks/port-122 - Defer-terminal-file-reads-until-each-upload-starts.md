---
id: PORT-122
title: Defer terminal file reads until each upload starts
status: Done
assignee: []
created_date: '2027-01-02T13:09:18Z'
updated_date: '2027-01-02T13:18:44Z'
field_updated_at:
  status: '2027-01-02T13:18:44.715Z'
  content: '2027-01-02T13:18:44.715Z'
labels:
  - memory
  - app
dependencies: []
priority: high
ordinal: 122000
workflow_history:
  - at: '2027-01-02T13:09:18Z'
    status: To Do
  - at: '2027-01-02T13:15:17Z'
    from: To Do
    status: In Progress
  - at: '2027-01-02T13:18:44Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
pasteFile invokes the reader before the queue advances. A slow first upload can leave every subsequent file buffered. Browser files also reach arrayBuffer before the queue checks size. Queue lazy readers, capture clipboard File handles during the gesture and check File.size against the host limit before reading. Keep the final byte check.

Code locations from static review

- `packages/app/src/components/terminal-pane.tsx:987-1027 pasteFile and handleDroppedFiles`
- `packages/app/src/terminal/file-paste/index.ts:30-76 TerminalFilePasteQueue and 104-110 readTerminalFile`
- `packages/app/src/terminal/drop/terminal-file-drop.ts:45-57 routeTerminalDrop`
- `packages/app/src/terminal/runtime/terminal-emulator-runtime.ts:885-893 filePasteHandler`
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Block the first upload in a ten-file drop and assert only one reader starts. Compare peak ArrayBuffer memory before and after.
- [x] #2 Verify oversized files never call arrayBuffer, cancellation skips queued reads, and order, local paths and unlimited hosts still work.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Blocked ten-file gesture went from ten reads and 80 MiB of new ArrayBuffers to one read and 8 MiB. See docs/performance/memory. File size checked before browser reads and actual bytes checked before upload. App typecheck passed, 70 focused tests passed and 3 skipped.
<!-- SECTION:NOTES:END -->
