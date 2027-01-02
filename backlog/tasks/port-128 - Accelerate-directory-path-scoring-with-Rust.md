---
id: PORT-128
title: Accelerate directory path scoring with Rust
status: Done
assignee: []
created_date: '2027-01-02T13:40:55Z'
updated_date: '2027-01-02T14:22:58Z'
field_updated_at:
  status: '2027-01-02T13:53:52.766Z'
  content: '2027-01-02T14:22:58.910Z'
labels:
  - rust
  - performance
dependencies: []
priority: high
ordinal: 128000
workflow_history:
  - at: '2027-01-02T13:40:55Z'
    status: To Do
  - at: '2027-01-02T13:44:24Z'
    from: To Do
    status: In Progress
  - at: '2027-01-02T13:53:52Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Port path matching work in text-match.ts used by directory-suggestions.ts and preserve ordering and offsets.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Document previous and new code, integration and rollback.
- [x] #2 Compare Rust and TypeScript results on representative and boundary inputs.
- [x] #3 Measure performance and record rollout decision.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Keep scoring policy in TypeScript, compare bounded Rust kernels with the existing matchers.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Previously matchCompactPath built a JS string and called matchLower. Rust compact_score now scores in place and preserves offsets and spread. Direct matches and final ordering remain in TS. Directory tests passed 69 with 4 skipped per mode. Scoring 11,782 paths took 4.74 to 3.85 ms and peak RSS was 40.11 to 37.83 MiB. See rust/positron/README.md for the prior source revision, new algorithms, comparison protocol, limits and rollback. Bun and Node matched in 6107 comparison cases each.

PORT-131 enabled all five ports by default after the initial opt-in implementation. See rust/positron/PLATFORMS.md for target checks and rust/positron/README.md for the updated memory results and per-port rollback.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented opt-in paths scoring. Best candidate for a limited trial. Confirm end-to-end latency including filesystem work before default activation.
<!-- SECTION:FINAL_SUMMARY:END -->
