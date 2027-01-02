---
id: PORT-129
title: Accelerate Markdown block scanning with Rust
status: Done
assignee: []
created_date: '2027-01-02T13:40:56Z'
updated_date: '2027-01-02T14:22:59Z'
field_updated_at:
  status: '2027-01-02T13:53:53.570Z'
  content: '2027-01-02T14:22:59.701Z'
labels:
  - rust
  - performance
dependencies: []
priority: medium
ordinal: 129000
workflow_history:
  - at: '2027-01-02T13:40:56Z'
    status: To Do
  - at: '2027-01-02T13:45:26Z'
    from: To Do
    status: In Progress
  - at: '2027-01-02T13:53:53Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Port repeated block scanning work while preserving source positions, line endings and rendering.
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
Previously scanMarkdownSourceFast repeated both delimiter searches. Rust line_ends in rust/positron/src/layout.rs scans once. A first CRLF pair remains on TS after measurement showed a slowdown there. All 49 source tests passed per mode. On 5,400 LF lines ending with a final CR the scan took 3.103 to 0.148 ms. Peak RSS increased from 28.09 to 31.11 MiB. See rust/positron/README.md for the prior source revision, new algorithms, comparison protocol, limits and rollback. Bun and Node matched in 6107 comparison cases each.

PORT-131 enabled all five ports by default after the initial opt-in implementation. See rust/positron/PLATFORMS.md for target checks and rust/positron/README.md for the updated memory results and per-port rollback.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented opt-in markdown scanning for eligible mixed and CR documents. Keep disabled by default until browser and mobile memory checks.
<!-- SECTION:FINAL_SUMMARY:END -->
