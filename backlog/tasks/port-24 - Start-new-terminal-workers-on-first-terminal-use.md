---
id: PORT-24
title: Start new terminal workers on first terminal use
status: Done
assignee: []
created_date: '2027-01-01T18:44:52Z'
updated_date: '2027-01-01T18:47:21Z'
field_updated_at:
  status: '2027-01-01T18:47:21.776Z'
  content: '2027-01-01T18:47:21.776Z'
labels: []
dependencies: []
ordinal: 24000
workflow_history:
  - at: '2027-01-01T18:44:52Z'
    status: In Progress
  - at: '2027-01-01T18:47:21Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Measure idle worker memory and first terminal cost
- [x] #2 Preserve startup adoption of existing terminals and test concurrent initial creation
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Eager startup allocated a separate 47.2 to 47.9 MiB worker at idle. Lazy startup had no worker until use. First terminal requests took 183 and 203 ms lazy vs 111 and 543 ms eager in these four local runs. The default now adopts existing workers but defers a new worker until first use. Removed the startup wait for explicit background prewarming. All six bootstrap worker checks passed, including simultaneous creation and adoption. The isolated supervisor stale-record shutdown check passed.
<!-- SECTION:FINAL_SUMMARY:END -->
