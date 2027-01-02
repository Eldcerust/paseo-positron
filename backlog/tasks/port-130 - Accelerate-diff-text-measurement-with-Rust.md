---
id: PORT-130
title: Accelerate diff text measurement with Rust
status: Done
assignee: []
created_date: '2027-01-02T13:40:57Z'
updated_date: '2027-01-02T14:23:00Z'
field_updated_at:
  status: '2027-01-02T13:53:54.270Z'
  content: '2027-01-02T14:23:00.451Z'
labels:
  - rust
  - performance
dependencies: []
priority: medium
ordinal: 130000
workflow_history:
  - at: '2027-01-02T13:40:57Z'
    status: To Do
  - at: '2027-01-02T13:45:27Z'
    from: To Do
    status: In Progress
  - at: '2027-01-02T13:53:54Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Port shaping and width classification work while retaining platform font and glyph measurement.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Document previous and new code, integration and rollback.
- [x] #2 Compare Rust and TypeScript results on representative and boundary inputs.
- [x] #3 Measure performance and record rollout decision.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Use bounded UTF-16 input, preserve layout behavior and compare enabled versus fallback runs.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Previously requiresShaping and cached ASCII measure iterated over each code unit in JS. Rust needs_shaping and width in rust/positron/src/layout.rs process long runs. Font calls, Unicode widths and cold caches retain the original path. All 26 measurement tests passed per mode. Warm ASCII batch time fell from 2.537 to 1.960 ms. Peak RSS rose from 23.80 to 26.44 MiB. See rust/positron/README.md for the prior source revision, new algorithms, comparison protocol, limits and rollback. Bun and Node matched in 6107 comparison cases each.

PORT-131 enabled all five ports by default after the initial opt-in implementation. See rust/positron/PLATFORMS.md for target checks and rust/positron/README.md for the updated memory results and per-port rollback.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented opt-in diff measurement. Keep disabled by default until memory and rendering are verified on target devices.
<!-- SECTION:FINAL_SUMMARY:END -->
