---
id: PORT-126
title: Stream Claude transcript metadata through Rust
status: Done
assignee: []
created_date: '2027-01-02T13:40:54Z'
updated_date: '2027-01-02T14:22:57Z'
field_updated_at:
  status: '2027-01-02T13:53:51.334Z'
  content: '2027-01-02T14:22:57.320Z'
labels:
  - rust
  - performance
dependencies: []
priority: high
ordinal: 126000
workflow_history:
  - at: '2027-01-02T13:40:54Z'
    status: To Do
  - at: '2027-01-02T13:42:10Z'
    from: To Do
    status: In Progress
  - at: '2027-01-02T13:53:51Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Keep the chunk reader and index only sidechain fields in transcript-history.ts. Compare offsets and peak memory.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Document previous and new code, integration and rollback.
- [x] #2 Compare Rust and TypeScript results on representative and boundary inputs.
- [x] #3 Measure performance and record rollout decision.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Keep existing streaming reads. Compare parsed metadata and offsets before enabling Rust.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Previously handleSingleChunkSidechainLine decoded the entire candidate. rust/positron/src/lib.rs now borrows a validated ID range for short records. Existing TS handles ambiguous and split records. Fixed the escaped-key prefilter in both modes. All 28 replay tests passed per mode. Indexing 32,000 synthetic records took 27.64 to 25.52 ms and peak RSS was 43.61 to 43.53 MiB. See rust/positron/README.md for the prior source revision, new algorithms, comparison protocol, limits and rollback. Bun and Node matched in 6107 comparison cases each.

PORT-131 enabled all five ports by default after the initial opt-in implementation. See rust/positron/PLATFORMS.md for target checks and rust/positron/README.md for the updated memory results and per-port rollback.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented opt-in transcript parsing. Memory change was negligible. Keep disabled by default pending production-scale traces.
<!-- SECTION:FINAL_SUMMARY:END -->
