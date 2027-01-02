---
id: PORT-30
title: Trace sustained CPU after real provider discovery
status: Done
assignee: []
created_date: '2027-01-01T18:54:25Z'
updated_date: '2027-01-01T18:56:02Z'
field_updated_at:
  status: '2027-01-01T18:56:02.346Z'
  content: '2027-01-01T18:56:02.346Z'
labels: []
dependencies: []
ordinal: 30000
workflow_history:
  - at: '2027-01-01T18:54:25Z'
    status: In Progress
  - at: '2027-01-01T18:56:02Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Identify the hot path in a compiled daemon and verify a fix or explain transient work with a longer sample
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Bun CPU profiling showed file streaming and model catalog activity. Process inspection identified writes to the temporary Sherpa Parakeet speech model archive and extraction directory. A 60-second fresh-home run peaked at 29.8% of one core over five seconds, then settled at 0.2–0.5% over seconds 31–60. Temporary model files were removed with the disposable home. The benchmark now separates workspace and home and disables speech downloads in built mode. Normal product speech settings remain unchanged.
<!-- SECTION:FINAL_SUMMARY:END -->
