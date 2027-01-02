---
id: PORT-124
title: Read only a bounded daemon log tail on startup failure
status: Done
assignee: []
created_date: '2027-01-02T13:09:18Z'
updated_date: '2027-01-02T13:11:03Z'
field_updated_at:
  status: '2027-01-02T13:11:03.197Z'
  content: '2027-01-02T13:11:03.197Z'
labels:
  - memory
  - server
dependencies: []
priority: low
ordinal: 124000
workflow_history:
  - at: '2027-01-02T13:09:18Z'
    status: To Do
  - at: '2027-01-02T13:09:44Z'
    from: To Do
    status: In Progress
  - at: '2027-01-02T13:11:03Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
When the child exits, the launcher reads and splits the entire log for a 30-line diagnostic. Read backwards in chunks until 30 lines or a byte ceiling, with a truncation marker and UTF-8 safe boundaries.

Code locations from static review

- `packages/server/src/server/daemon-instance.ts:311-327 waitUntilReady`
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Compare bytes read and peak RSS on small and 100 MiB logs. Assert the read ceiling even for a single huge line.
- [x] #2 Test missing logs, trailing newlines and split multibyte characters. Preserve the error code, exit reason and log path.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Reads backward in 4 KiB chunks, capped at 64 KiB. The 100 MiB multiline fixture used 32 KiB of reads and peak RSS fell from 297008 to 72480 KiB. A single 100 MiB line used 64 KiB of reads. See docs/performance/daemon-log-tail. 13 tests passed, 2 skipped on macOS. Focused TypeScript check passed.
<!-- SECTION:NOTES:END -->
