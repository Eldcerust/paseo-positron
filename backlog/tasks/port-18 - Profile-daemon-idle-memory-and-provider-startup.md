---
id: PORT-18
title: Profile daemon idle memory and provider startup
status: Done
assignee: []
created_date: '2027-01-01T16:56:12Z'
updated_date: '2027-01-01T17:17:20Z'
field_updated_at:
  status: '2027-01-01T17:17:20.023Z'
  content: '2027-01-01T17:17:20.023Z'
labels: []
dependencies: []
ordinal: 18000
workflow_history:
  - at: '2027-01-01T16:56:12Z'
    status: To Do
  - at: '2027-01-01T17:15:10Z'
    from: To Do
    status: In Progress
  - at: '2027-01-01T17:17:20Z'
    from: In Progress
    status: Done
    checked: {ac: [1]}
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Measure startup to health, first provider request and settled RSS with identical configuration before deferring initialization
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Three fresh process pairs with identical test providers and a 3866-byte provider snapshot. Median Bun 1.5 vs Node 24 with tsx from script entry to health was 739 vs 2749 ms including source loading. After imports it was 215 vs 292 ms. The first provider snapshot took 28.2 vs 17.0 ms. Median RSS over seconds 11 to 15 after disconnect by run was 150, 151, 152 MiB for Bun and 63, 63, 163 MiB for Node. Node RSS varied sharply on macOS. These are isolated test daemon measurements without live CLI calls. No evidence here to justify deferring provider initialization or estimating packaged app startup.
<!-- SECTION:FINAL_SUMMARY:END -->
