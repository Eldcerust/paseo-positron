---
id: PORT-134
title: Recover missing history when the cached chat contains only the latest exchange
status: Done
assignee: []
created_date: '2027-01-02T15:55:43Z'
updated_date: '2027-01-02T16:02:48Z'
field_updated_at:
  status: '2027-01-02T16:02:48.741Z'
  content: '2027-01-02T16:02:48.741Z'
labels: []
dependencies: []
ordinal: 134000
workflow_history:
  - at: '2027-01-02T15:55:43Z'
    status: In Progress
  - at: '2027-01-02T16:02:48Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The last sequence can be current even if earlier rows are missing locally. Revalidate suspect cached history with the daemon and preserve newer live rows.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Reproduce a current cursor hiding earlier messages and handle both cache readers
- [x] #2 Preserve the current-cursor shortcut for complete and paginated history without a refetch loop
- [x] #3 Verify live arrivals, reconnect and timeline regression tests
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Reproduced the bug with the host holding rows 1–4 and a cache holding only rows 3–4. The client trusted the matching end cursor and requested zero pages. The new tests verify one bounded tail read, including when the stored range incorrectly starts at 1. They cover both cache readers, no duplicate live messages, reconnect, and the fast path for valid complete and paginated chats. A separate regression test reproduced the loss of hasOlder on an initial forward page. A reload test also failed on the unchanged baseline because its mock discarded liveHead. Updated the mock to persist live rows like the real cache. Verification in an isolated checkout with matching dependencies passed 623 tests across eight suites, app typecheck and the mobile web export. Verified all three entry scripts exist. Targeted lint and git diff --check passed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The client now displays suspect cached rows while it verifies history with the host in viewed-timeline-sync.ts. The first forward page retains older-message availability in session-stream-reducers.ts. Recovery requires the paired host to have the history. Verification excludes the remote AMDBOX chat and native devices. This fix is pending release.
<!-- SECTION:FINAL_SUMMARY:END -->
