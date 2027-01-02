---
id: PORT-135
title: Integrate and verify opt-in shared plugin workers
status: Done
assignee: []
created_date: '2027-01-02T16:09:03Z'
updated_date: '2027-01-02T16:14:07Z'
field_updated_at:
  status: '2027-01-02T16:14:07.402Z'
  content: '2027-01-02T16:14:07.402Z'
labels: []
dependencies: []
ordinal: 135000
workflow_history:
  - at: '2027-01-02T16:09:04Z'
    status: In Progress
  - at: '2027-01-02T16:14:07Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Merge feat/shared-plugin-hosts into main alongside PORT-134. Keep the existing dedicated default and required plugin isolation. Align the worker initialization fast parser with its existing schema.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Verify grouped workers, isolation and recovery in a packaged daemon
- [x] #2 Test valid and malformed worker initialization messages
- [x] #3 Build the Apple Silicon daemon and desktop, export the mobile UI and check chat recovery
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Merged feat/shared-plugin-hosts at 47631ad2c with PORT-134 in d39f5be52. Dedicated workers remain the default. PASEO_SHARED_PLUGIN_HOSTS=pilot selects four eligible plugins. The extended setting selects up to seventeen in three groups. Required plugins stay isolated. Only trusted plugins should share a process. The worker startup parser now validates dataDir and the strict host object, matching the existing schema. The parity test previously accepted invalid requests on the fast path.

Built clean source ac69d2df66dac0d4a2c60a45c6ee1ce6c651fc5f on Apple Silicon. Verified both archive checksums, the ad hoc desktop signature, CLI relocation, daemon startup, plugin installation and terminal retention. In an isolated packaged daemon, two sample plugins shared a PID and a third ran separately. After the first worker exited, both recovered in separate processes and the third kept its PID. The running user daemon was untouched. This test checks process count and recovery, not a measured RAM reduction.

All 804 tests passed across 12 targeted files. The service suite needed its local fixture registry reachable and a completed client build. App and server type checks, lint and formatting on all twelve changed TypeScript files, and mobile web export passed. Repository-wide formatting still reports unrelated files. No native mobile or other desktop targets built for this integration.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Integrated opt-in plugin worker sharing with crash recovery and strict initialization checks. Verified Apple Silicon desktop and daemon packages and kept the existing chat recovery fix.
<!-- SECTION:FINAL_SUMMARY:END -->
