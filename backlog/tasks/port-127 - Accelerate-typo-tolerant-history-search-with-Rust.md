---
id: PORT-127
title: Accelerate typo tolerant history search with Rust
status: Done
assignee: []
created_date: '2027-01-02T13:40:55Z'
updated_date: '2027-01-02T14:22:58Z'
field_updated_at:
  status: '2027-01-02T13:53:52.052Z'
  content: '2027-01-02T14:22:58.168Z'
labels:
  - rust
  - performance
dependencies: []
priority: high
ordinal: 127000
workflow_history:
  - at: '2027-01-02T13:40:55Z'
    status: To Do
  - at: '2027-01-02T13:44:23Z'
    from: To Do
    status: In Progress
  - at: '2027-01-02T13:53:52Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Port the word edit-distance loop in text-match.ts while preserving UTF-16 matches and ranking.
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
Previously matchFuzzy and hasFuzzyMatch ran JS edit distance on each eligible word. rust/positron/src/search.rs now uses three bounded byte rows. TS preserves transposition-only policy, fields and tier priority. The 56 shared matcher and 15 history tests passed per mode. Search over 8,231 titles took 5.87 to 5.79 ms and peak RSS was 47.78 to 45.27 MiB. See rust/positron/README.md for the prior source revision, new algorithms, comparison protocol, limits and rollback. Bun and Node matched in 6107 comparison cases each.

PORT-131 enabled all five ports by default after the initial opt-in implementation. See rust/positron/PLATFORMS.md for target checks and rust/positron/README.md for the updated memory results and per-port rollback.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented opt-in history matching. Timing was close and needs larger corpus measurements before default activation.
<!-- SECTION:FINAL_SUMMARY:END -->
